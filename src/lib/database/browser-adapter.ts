import type { PersistenceAdapter, Snapshot } from "./types";

const KEY = "medora:v1";

/**
 * Stores the snapshot in this browser's localStorage. Used for demo mode and
 * account-less local use. Data never leaves the device.
 */
export class BrowserAdapter implements PersistenceAdapter {
  readonly kind = "browser" as const;

  async load(): Promise<Snapshot | null> {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Snapshot;
      return parsed && parsed.version === 1 ? parsed : null;
    } catch {
      return null;
    }
  }

  async saveSnapshot(s: Snapshot): Promise<void> {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      // Storage full or blocked (private mode). The app keeps working in memory.
    }
  }

  // Row-level operations are covered by saveSnapshot for the browser adapter.
  async upsert(): Promise<void> {}
  async remove(): Promise<void> {}
  async upsertProfile(): Promise<void> {}
  async removeProfile(): Promise<void> {}
  async savePreferences(): Promise<void> {}

  async clear(): Promise<void> {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }
}
