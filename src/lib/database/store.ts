import type { AccountProfile, FamilyProfile, UserPreferences } from "@/types/health";
import { COLLECTIONS, emptySnapshot, type CollectionName, type DataMode, type PersistenceAdapter, type ProfileCollections, type Snapshot } from "./types";

type Listener = () => void;
export type StoreStatus = "loading" | "ready";

/**
 * In-memory health data store with pluggable persistence.
 * Every profile-scoped read goes through `forProfile`, so records of different
 * family members are never mixed.
 */
export class HealthStore {
  private snapshot: Snapshot = emptySnapshot();
  private listeners = new Set<Listener>();
  private _status: StoreStatus = "loading";
  private adapter: PersistenceAdapter;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(adapter: PersistenceAdapter) {
    this.adapter = adapter;
  }

  get status(): StoreStatus {
    return this._status;
  }

  get state(): Snapshot {
    return this.snapshot;
  }

  subscribe = (l: Listener): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  getSnapshot = (): Snapshot => this.snapshot;

  async init(): Promise<void> {
    const loaded = await this.adapter.load();
    if (loaded) this.snapshot = normalize(loaded);
    this._status = "ready";
    this.emit();
  }

  setAdapter(adapter: PersistenceAdapter): void {
    this.adapter = adapter;
  }

  private emit(): void {
    this.listeners.forEach((l) => l());
  }

  private commit(next: Snapshot): void {
    this.snapshot = next;
    this.emit();
    if (this.adapter.kind === "browser") {
      if (this.saveTimer) clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(() => void this.adapter.saveSnapshot(this.snapshot), 120);
    }
  }

  // ── Session / mode ──────────────────────────────────────────────
  replace(snapshot: Snapshot): void {
    this.commit(normalize(snapshot));
    void this.adapter.saveSnapshot(this.snapshot);
  }

  get mode(): DataMode {
    return this.snapshot.mode;
  }

  // ── Profiles ────────────────────────────────────────────────────
  get activeProfile(): FamilyProfile | undefined {
    return this.snapshot.profiles.find((p) => p.id === this.snapshot.activeProfileId) ?? this.snapshot.profiles[0];
  }

  setActiveProfile(id: string): void {
    if (!this.snapshot.profiles.some((p) => p.id === id)) return;
    this.commit({ ...this.snapshot, activeProfileId: id });
  }

  upsertProfile(profile: FamilyProfile): void {
    const exists = this.snapshot.profiles.some((p) => p.id === profile.id);
    const profiles = exists ? this.snapshot.profiles.map((p) => (p.id === profile.id ? profile : p)) : [...this.snapshot.profiles, profile];
    this.commit({ ...this.snapshot, profiles, activeProfileId: this.snapshot.activeProfileId ?? profile.id });
    void this.adapter.upsertProfile(profile);
  }

  /** Removes a family profile and every record that belongs to it. */
  removeProfile(id: string): void {
    const target = this.snapshot.profiles.find((p) => p.id === id);
    if (!target || target.relationship === "self") return;
    const data = { ...this.snapshot.data };
    for (const c of COLLECTIONS) {
      (data[c] as { profileId: string }[]) = (data[c] as { profileId: string }[]).filter((r) => r.profileId !== id);
    }
    const profiles = this.snapshot.profiles.filter((p) => p.id !== id);
    const activeProfileId = this.snapshot.activeProfileId === id ? (profiles[0]?.id ?? null) : this.snapshot.activeProfileId;
    this.commit({ ...this.snapshot, profiles, data, activeProfileId });
    void this.adapter.removeProfile(id);
  }

  // ── Profile-scoped collections ─────────────────────────────────
  forProfile<K extends CollectionName>(collection: K, profileId: string | undefined): ProfileCollections[K][] {
    if (!profileId) return [];
    return (this.snapshot.data[collection] as ProfileCollections[K][]).filter((r) => r.profileId === profileId);
  }

  upsert<K extends CollectionName>(collection: K, row: ProfileCollections[K]): void {
    if (!this.snapshot.profiles.some((p) => p.id === row.profileId)) throw new Error("Unknown profile");
    const list = this.snapshot.data[collection] as ProfileCollections[K][];
    const exists = list.some((r) => r.id === row.id);
    const next = exists ? list.map((r) => (r.id === row.id ? row : r)) : [row, ...list];
    this.commit({ ...this.snapshot, data: { ...this.snapshot.data, [collection]: next } });
    void this.adapter.upsert(collection, row);
  }

  remove(collection: CollectionName, id: string): void {
    const list = this.snapshot.data[collection] as { id: string }[];
    this.commit({ ...this.snapshot, data: { ...this.snapshot.data, [collection]: list.filter((r) => r.id !== id) } });
    void this.adapter.remove(collection, id);
  }

  /** Deletes all records of one collection for a profile (privacy centre). */
  clearCollection(collection: CollectionName, profileId: string): void {
    const list = this.snapshot.data[collection] as { id: string; profileId: string }[];
    const removed = list.filter((r) => r.profileId === profileId);
    this.commit({ ...this.snapshot, data: { ...this.snapshot.data, [collection]: list.filter((r) => r.profileId !== profileId) } });
    removed.forEach((r) => void this.adapter.remove(collection, r.id));
  }

  // ── Preferences ─────────────────────────────────────────────────
  updatePreferences(patch: Partial<UserPreferences>): void {
    const preferences = { ...this.snapshot.preferences, ...patch };
    this.commit({ ...this.snapshot, preferences });
    void this.adapter.savePreferences(preferences, this.snapshot.account);
  }

  updateAccount(patch: Partial<AccountProfile>): void {
    const account = { ...this.snapshot.account, ...patch };
    this.commit({ ...this.snapshot, account });
    void this.adapter.savePreferences(this.snapshot.preferences, account);
  }

  exportData(): string {
    return JSON.stringify({ exportedAt: new Date().toISOString(), app: "MEDORA AI", ...this.snapshot }, null, 2);
  }

  async resetAll(): Promise<void> {
    await this.adapter.clear();
    this.commit(emptySnapshot());
  }
}

function normalize(s: Snapshot): Snapshot {
  const base = emptySnapshot(s.mode);
  return {
    ...base,
    ...s,
    preferences: { ...base.preferences, ...s.preferences, consent: { ...base.preferences.consent, ...s.preferences?.consent } },
    data: { ...base.data, ...s.data },
  };
}
