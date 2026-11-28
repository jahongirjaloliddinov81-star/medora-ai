import type { UnitSystem } from "@/types/health";

export const cToF = (c: number) => Math.round((c * 9) / 5 * 10 + 320) / 10;
export const fToC = (f: number) => Math.round(((f - 32) * 5) / 9 * 10) / 10;

export function formatTemp(c: number | undefined, units: UnitSystem): string {
  if (c === undefined) return "—";
  return units === "imperial" ? `${cToF(c).toFixed(1)} °F` : `${c.toFixed(1)} °C`;
}

export function tempValue(c: number, units: UnitSystem): number {
  return units === "imperial" ? cToF(c) : c;
}
