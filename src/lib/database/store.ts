import type { AccountProfile, FamilyProfile, UserPreferences } from "@/types/health";
import { BrowserAdapter } from "./browser-adapter";
import { COLLECTIONS, emptySnapshot, type CollectionName, type DataMode, type PersistenceAdapter, type ProfileCollections, type Snapshot } from "./types";

type Listener = () => void;
export type StoreStatus = "loading" | "ready" | "error";
/** Cloud write state: `error` means some changes are not saved yet and will be retried. */
export type SyncState = "idle" | "saving" | "error";

type WriteOp = () => Promise<void>;

/** Network-type failures are worth retrying; database rejections (RLS, constraints) are not. */
function isTransient(err: unknown): boolean {
  const e = err as { code?: string; message?: string; status?: number } | null;
  if (!e) return true;
  if (typeof e.status === "number" && e.status >= 500) return true;
  return !e.code || /fetch|network|timeout|load failed/i.test(e.message ?? "");
}

const RETRY_MS = 10_000;

/**
 * In-memory health data store with pluggable persistence.
 * Every profile-scoped read goes through `forProfile`, so records of different
 * family members are never mixed.
 *
 * Cloud writes run one at a time, in the order they were made, so a record never
 * reaches the database before the profile it belongs to. If a write fails because
 * of the network, it and every later write are held and retried in order.
 */
export class HealthStore {
  private snapshot: Snapshot = emptySnapshot();
  private listeners = new Set<Listener>();
  private _status: StoreStatus = "loading";
  private _sync: SyncState = "idle";
  private adapter: PersistenceAdapter;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private loadGen = 0;
  private queue: Promise<void> = Promise.resolve();
  private pending = 0;
  private held: WriteOp[] = [];
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(adapter: PersistenceAdapter) {
    this.adapter = adapter;
  }

  get status(): StoreStatus {
    return this._status;
  }

  get sync(): SyncState {
    return this._sync;
  }

  get adapterKind(): PersistenceAdapter["kind"] {
    return this.adapter.kind;
  }

  get state(): Snapshot {
    return this.snapshot;
  }

  subscribe = (l: Listener): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  getSnapshot = (): Snapshot => this.snapshot;

  /** Loads from the current adapter. */
  async init(): Promise<boolean> {
    return this.load(this.adapter);
  }

  /**
   * Switches to `adapter` and loads its data. Status stays `loading` until the data is
   * in, so pages never act on another source's state. A newer load or `replace`
   * supersedes this one. On failure the status becomes `error` (never "no data").
   */
  async load(adapter: PersistenceAdapter): Promise<boolean> {
    const gen = ++this.loadGen;
    this.adapter = adapter;
    this.dropHeldWrites();
    this._status = "loading";
    this.emit();
    try {
      const loaded = await adapter.load();
      if (gen !== this.loadGen) return false;
      this.snapshot = normalize(loaded ?? emptySnapshot(adapter.kind === "supabase" ? "cloud" : "local"));
      this._status = "ready";
    } catch {
      if (gen !== this.loadGen) return false;
      this._status = "error";
    }
    this.emit();
    return this._status === "ready";
  }

  setAdapter(adapter: PersistenceAdapter): void {
    this.loadGen++;
    this.dropHeldWrites();
    this.adapter = adapter;
  }

  private emit(): void {
    this.listeners.forEach((l) => l());
  }

  // ── Cloud write queue ───────────────────────────────────────────
  private write(op: (a: PersistenceAdapter) => Promise<void>): void {
    const adapter = this.adapter;
    // Browser row operations are no-ops; the whole snapshot is saved instead.
    if (adapter.kind === "browser") return;
    const run: WriteOp = () => op(adapter);
    if (this.held.length) this.held.push(run);
    else this.enqueue(run);
    this.updateSync();
  }

  private enqueue(run: WriteOp): void {
    this.pending++;
    this.queue = this.queue
      .then(async () => {
        // Something earlier failed: keep order by holding this write too.
        if (this.held.length) return void this.held.push(run);
        try {
          await run();
        } catch (err) {
          if (isTransient(err)) {
            this.held.push(run);
            this.scheduleRetry();
          } else {
            console.error("MEDORA: a change was rejected by the database", err);
          }
        }
      })
      .finally(() => {
        this.pending--;
        this.updateSync();
      });
  }

  private updateSync(): void {
    const next: SyncState = this.held.length ? "error" : this.pending ? "saving" : "idle";
    if (next !== this._sync) {
      this._sync = next;
      this.emit();
    }
  }

  private scheduleRetry(): void {
    if (this.retryTimer) return;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.retrySync();
    }, RETRY_MS);
  }

  /** Re-sends held changes in their original order. */
  retrySync(): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    const ops = this.held;
    this.held = [];
    ops.forEach((op) => this.enqueue(op));
    this.updateSync();
  }

  private dropHeldWrites(): void {
    this.held = [];
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;
    this.updateSync();
  }

  private commit(next: Snapshot): void {
    this.snapshot = next;
    this.emit();
    if (this.saveTimer) clearTimeout(this.saveTimer);
    const adapter = this.adapter;
    if (adapter.kind === "browser") {
      this.saveTimer = setTimeout(() => void adapter.saveSnapshot(this.snapshot), 120);
    }
  }

  // ── Session / mode ──────────────────────────────────────────────
  /** Replaces all in-memory state. Cancels any load still in progress. */
  replace(snapshot: Snapshot): void {
    this.loadGen++;
    this._status = "ready";
    this.commit(normalize(snapshot));
    void this.adapter.saveSnapshot(this.snapshot);
  }

  /**
   * Starts demo mode. Demo data always lives in this browser only, even for a
   * signed-in user, so demo actions (like "leave demo", which clears all data)
   * can never touch the account's real cloud records.
   */
  startDemo(snapshot: Snapshot): void {
    this.setAdapter(new BrowserAdapter());
    this.replace({ ...snapshot, mode: "demo" });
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
    this.write((a) => a.upsertProfile(profile));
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
    this.write((a) => a.removeProfile(id));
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
    this.write((a) => a.upsert(collection, row));
  }

  remove(collection: CollectionName, id: string): void {
    const list = this.snapshot.data[collection] as { id: string }[];
    this.commit({ ...this.snapshot, data: { ...this.snapshot.data, [collection]: list.filter((r) => r.id !== id) } });
    this.write((a) => a.remove(collection, id));
  }

  /** Deletes all records of one collection for a profile (privacy centre). */
  clearCollection(collection: CollectionName, profileId: string): void {
    const list = this.snapshot.data[collection] as { id: string; profileId: string }[];
    const removed = list.filter((r) => r.profileId === profileId);
    this.commit({ ...this.snapshot, data: { ...this.snapshot.data, [collection]: list.filter((r) => r.profileId !== profileId) } });
    removed.forEach((r) => this.write((a) => a.remove(collection, r.id)));
  }

  // ── Preferences ─────────────────────────────────────────────────
  updatePreferences(patch: Partial<UserPreferences>): void {
    const preferences = { ...this.snapshot.preferences, ...patch };
    this.commit({ ...this.snapshot, preferences });
    const account = this.snapshot.account;
    this.write((a) => a.savePreferences(preferences, account));
  }

  updateAccount(patch: Partial<AccountProfile>): void {
    const account = { ...this.snapshot.account, ...patch };
    this.commit({ ...this.snapshot, account });
    const preferences = this.snapshot.preferences;
    this.write((a) => a.savePreferences(preferences, account));
  }

  exportData(): string {
    return JSON.stringify({ exportedAt: new Date().toISOString(), app: "MEDORA AI", ...this.snapshot }, null, 2);
  }

  async resetAll(): Promise<void> {
    // Let in-flight saves finish first so none of them re-creates data after the wipe.
    this.dropHeldWrites();
    await this.queue;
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
