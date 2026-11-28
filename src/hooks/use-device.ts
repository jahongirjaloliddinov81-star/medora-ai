"use client";

import { useSyncExternalStore } from "react";

export function supportsWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export type RenderTier = "pending" | "full" | "lite" | "none";

let cachedTier: RenderTier | null = null;

function computeTier(): RenderTier {
  if (cachedTier) return cachedTier;
  if (!supportsWebGL()) return (cachedTier = "none");
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const lowCores = (nav.hardwareConcurrency ?? 8) <= 4;
  const lowMem = (nav.deviceMemory ?? 8) <= 4;
  const saveData = nav.connection?.saveData === true;
  const small = window.matchMedia("(max-width: 640px)").matches;
  cachedTier = saveData || (lowCores && lowMem) ? "none" : small || lowCores ? "lite" : "full";
  return cachedTier;
}

const noopSubscribe = () => () => {};

/** Decides whether to render the full 3D scene or a lighter fallback (client only). */
export function useRenderTier(): RenderTier {
  return useSyncExternalStore(noopSubscribe, computeTier, () => "pending");
}

export function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
