import { beforeEach, describe, expect, it } from "vitest";
import { HealthStore } from "./store";
import { BrowserAdapter } from "./browser-adapter";
import { createDemoSnapshot } from "./demo-seed";

describe("HealthStore profile separation", () => {
  let store: HealthStore;

  beforeEach(async () => {
    window.localStorage.clear();
    store = new HealthStore(new BrowserAdapter());
    await store.init();
    store.replace(createDemoSnapshot("en", new Date("2026-11-28T12:00:00Z")));
  });

  it("returns only the selected profile's records", () => {
    const mine = store.forProfile("journal", "demo-self");
    const child = store.forProfile("journal", "demo-child");
    expect(mine.length).toBeGreaterThan(0);
    expect(child.length).toBeGreaterThan(0);
    expect(mine.every((r) => r.profileId === "demo-self")).toBe(true);
    expect(child.every((r) => r.profileId === "demo-child")).toBe(true);
  });

  it("returns nothing when no profile is given", () => {
    expect(store.forProfile("medications", undefined)).toEqual([]);
  });

  it("switching profiles changes the active profile", () => {
    store.setActiveProfile("demo-child");
    expect(store.activeProfile?.id).toBe("demo-child");
    store.setActiveProfile("does-not-exist");
    expect(store.activeProfile?.id).toBe("demo-child");
  });

  it("rejects rows for unknown profiles", () => {
    expect(() =>
      store.upsert("allergies", { id: "x", profileId: "intruder", substance: "x", severity: "unknown" }),
    ).toThrow();
  });

  it("removing a family profile deletes only its records", () => {
    const before = store.forProfile("journal", "demo-self").length;
    store.removeProfile("demo-child");
    expect(store.forProfile("journal", "demo-child")).toEqual([]);
    expect(store.forProfile("assessments", "demo-child")).toEqual([]);
    expect(store.forProfile("journal", "demo-self").length).toBe(before);
  });

  it("never removes the account owner's own profile", () => {
    store.removeProfile("demo-self");
    expect(store.state.profiles.some((p) => p.id === "demo-self")).toBe(true);
  });

  it("clearCollection only affects one profile", () => {
    store.clearCollection("journal", "demo-self");
    expect(store.forProfile("journal", "demo-self")).toEqual([]);
    expect(store.forProfile("journal", "demo-child").length).toBeGreaterThan(0);
  });
});
