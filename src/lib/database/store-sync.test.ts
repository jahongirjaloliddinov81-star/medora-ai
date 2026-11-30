import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HealthStore } from "./store";
import { emptySnapshot, type PersistenceAdapter, type Snapshot } from "./types";
import type { FamilyProfile } from "@/types/health";

/** Records every cloud call in order; individual calls can be made to fail or wait. */
class FakeCloud implements PersistenceAdapter {
  readonly kind = "supabase" as const;
  calls: string[] = [];
  failNext: unknown[] = [];
  delayMs = 0;
  loadResult: Snapshot | null | Error = null;
  loadDelayMs = 0;

  async load() {
    if (this.loadDelayMs) await new Promise((r) => setTimeout(r, this.loadDelayMs));
    if (this.loadResult instanceof Error) throw this.loadResult;
    return this.loadResult;
  }
  async saveSnapshot() {}
  private async op(name: string) {
    if (this.delayMs) await new Promise((r) => setTimeout(r, this.delayMs));
    if (this.failNext.length) throw this.failNext.shift();
    this.calls.push(name);
  }
  upsert = vi.fn(async (c: string, row: { id: string }) => this.op(`upsert:${c}:${row.id}`));
  remove = vi.fn(async (c: string, id: string) => this.op(`remove:${c}:${id}`));
  upsertProfile = vi.fn(async (p: FamilyProfile) => this.op(`profile:${p.id}`));
  removeProfile = vi.fn(async (id: string) => this.op(`removeProfile:${id}`));
  savePreferences = vi.fn(async () => this.op("prefs"));
  clear = vi.fn(async () => this.op("clear"));
}

const profile = (id: string): FamilyProfile => ({
  id,
  name: "A",
  relationship: "self",
  sex: "unspecified",
  conditions: [],
  avatarColor: "#000",
  createdAt: "2026-11-30T00:00:00Z",
});

const networkError = { message: "TypeError: Failed to fetch", code: "" };
const rlsError = { message: "new row violates row-level security policy", code: "42501" };

async function settle() {
  // Let the write queue drain (each queued op needs a few microtask turns).
  for (let i = 0; i < 20; i++) await Promise.resolve();
}

describe("HealthStore cloud sync", () => {
  let cloud: FakeCloud;
  let store: HealthStore;

  beforeEach(async () => {
    cloud = new FakeCloud();
    cloud.loadResult = emptySnapshot("cloud");
    store = new HealthStore(cloud);
    await store.init();
  });

  afterEach(() => vi.useRealTimers());

  it("sends writes one at a time, in order, so records never precede their profile", async () => {
    cloud.delayMs = 5;
    store.upsertProfile(profile("p1"));
    store.upsert("allergies", { id: "a1", profileId: "p1", substance: "x", severity: "unknown" });
    store.upsert("medications", { id: "m1", profileId: "p1", name: "m", activeIngredients: [], doseText: "-", startDate: "2026-11-30", active: true, createdAt: "" });
    expect(store.sync).toBe("saving");
    await vi.waitFor(() => expect(store.sync).toBe("idle"));
    expect(cloud.calls).toEqual(["profile:p1", "upsert:allergies:a1", "upsert:medications:m1"]);
  });

  it("holds a write that failed on the network, plus every later one, and retries them in order", async () => {
    cloud.failNext = [networkError];
    store.upsertProfile(profile("p1"));
    store.upsert("allergies", { id: "a1", profileId: "p1", substance: "x", severity: "unknown" });
    await settle();
    expect(store.sync).toBe("error");
    expect(cloud.calls).toEqual([]);

    store.upsert("allergies", { id: "a2", profileId: "p1", substance: "y", severity: "unknown" });
    await settle();
    expect(cloud.calls).toEqual([]);

    store.retrySync();
    await vi.waitFor(() => expect(store.sync).toBe("idle"));
    expect(cloud.calls).toEqual(["profile:p1", "upsert:allergies:a1", "upsert:allergies:a2"]);
  });

  it("retries held writes automatically after a delay", async () => {
    vi.useFakeTimers();
    cloud.failNext = [networkError];
    store.upsertProfile(profile("p1"));
    await vi.advanceTimersByTimeAsync(0);
    expect(store.sync).toBe("error");
    await vi.advanceTimersByTimeAsync(10_000);
    expect(store.sync).toBe("idle");
    expect(cloud.calls).toEqual(["profile:p1"]);
  });

  it("drops a write the database rejects and keeps saving later changes", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    store.upsertProfile(profile("p1"));
    cloud.failNext = [];
    await settle();
    cloud.failNext = [rlsError];
    store.upsert("allergies", { id: "a1", profileId: "p1", substance: "x", severity: "unknown" });
    store.upsert("allergies", { id: "a2", profileId: "p1", substance: "y", severity: "unknown" });
    await settle();
    expect(store.sync).toBe("idle");
    expect(cloud.calls).toEqual(["profile:p1", "upsert:allergies:a2"]);
    expect(err).toHaveBeenCalled();
    err.mockRestore();
  });

  it("a failed load is an error, never an empty account", async () => {
    const other = new FakeCloud();
    other.loadResult = new Error("offline");
    const ok = await store.load(other);
    expect(ok).toBe(false);
    expect(store.status).toBe("error");
  });

  it("a slower, older load cannot overwrite a newer one", async () => {
    const slow = new FakeCloud();
    slow.loadDelayMs = 30;
    slow.loadResult = { ...emptySnapshot("cloud"), account: { preferredName: "old" } };
    const fast = new FakeCloud();
    fast.loadResult = { ...emptySnapshot("cloud"), account: { preferredName: "new" } };
    const first = store.load(slow);
    await store.load(fast);
    await first;
    expect(store.state.account.preferredName).toBe("new");
    expect(store.status).toBe("ready");
  });

  it("demo mode never writes to the cloud account, and leaving it never clears cloud data", async () => {
    store.startDemo({ ...emptySnapshot("demo"), profiles: [profile("demo-self")], activeProfileId: "demo-self" });
    expect(store.adapterKind).toBe("browser");
    store.upsert("allergies", { id: "a1", profileId: "demo-self", substance: "x", severity: "unknown" });
    await store.resetAll();
    await settle();
    expect(cloud.calls).toEqual([]);
    expect(cloud.clear).not.toHaveBeenCalled();
  });

  it("resetAll waits for in-flight saves before wiping", async () => {
    cloud.delayMs = 5;
    store.upsertProfile(profile("p1"));
    await store.resetAll();
    expect(cloud.calls).toEqual(["profile:p1", "clear"]);
  });
});
