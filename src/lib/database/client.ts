"use client";

import { useSyncExternalStore } from "react";
import { HealthStore, type StoreStatus, type SyncState } from "./store";
import { BrowserAdapter } from "./browser-adapter";
import { emptySnapshot, type CollectionName, type ProfileCollections, type Snapshot } from "./types";

let store: HealthStore | null = null;
const SERVER_SNAPSHOT = emptySnapshot();

/** Browser singleton. On the server a throwaway empty store is returned. */
export function getStore(): HealthStore {
  if (typeof window === "undefined") return new HealthStore(new BrowserAdapter());
  if (!store) store = new HealthStore(new BrowserAdapter());
  return store;
}

export function useSnapshot(): Snapshot {
  const s = getStore();
  return useSyncExternalStore(s.subscribe, s.getSnapshot, () => SERVER_SNAPSHOT);
}

export function useStoreStatus(): StoreStatus {
  const s = getStore();
  return useSyncExternalStore(
    s.subscribe,
    () => s.status,
    () => "loading" as const,
  );
}

/** Cloud save state, for showing "Saving…" / "Not saved" to the user. */
export function useSyncState(): SyncState {
  const s = getStore();
  return useSyncExternalStore(
    s.subscribe,
    () => s.sync,
    () => "idle" as const,
  );
}

export function useActiveProfile() {
  const snap = useSnapshot();
  return snap.profiles.find((p) => p.id === snap.activeProfileId) ?? snap.profiles[0];
}

/** Records of one collection for the active profile only. */
export function useProfileCollection<K extends CollectionName>(collection: K): ProfileCollections[K][] {
  const snap = useSnapshot();
  const profile = snap.profiles.find((p) => p.id === snap.activeProfileId) ?? snap.profiles[0];
  if (!profile) return [];
  return (snap.data[collection] as ProfileCollections[K][]).filter((r) => r.profileId === profile.id);
}
