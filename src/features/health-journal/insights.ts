import type { JournalEntry } from "@/types/health";

/**
 * Neutral, descriptive trend notes from user-recorded journal data.
 * These describe numbers only — they never name a condition.
 */
export interface Insight {
  key: string; // i18n key under journal.trend.*
  vars?: Record<string, number>;
  tone: "neutral" | "positive" | "attention";
}

const byTime = (a: JournalEntry, b: JournalEntry) => a.recordedAt.localeCompare(b.recordedAt);

export function computeInsights(entries: JournalEntry[]): Insight[] {
  const sorted = [...entries].sort(byTime);
  const out: Insight[] = [];

  const temps = sorted.filter((e) => typeof e.temperatureC === "number").map((e) => e.temperatureC as number);
  if (temps.length >= 3) {
    const last3 = temps.slice(-3);
    const prev = temps.slice(0, -3);
    if (last3[0]! > last3[1]! && last3[1]! > last3[2]!) out.push({ key: "tempDown", vars: { n: 3 }, tone: "positive" });
    else if (prev.length > 0 && Math.min(...last3) > Math.max(...prev)) out.push({ key: "tempUp", tone: "attention" });
    else if (Math.max(...last3) - Math.min(...last3) <= 0.3) out.push({ key: "tempSame", tone: "neutral" });
  } else if (temps.length === 2) {
    if (temps[1]! < temps[0]!) out.push({ key: "tempDown", vars: { n: 2 }, tone: "positive" });
  }

  const pains = sorted.filter((e) => typeof e.painLevel === "number").map((e) => e.painLevel as number);
  if (pains.length >= 2) {
    const [a, b] = pains.slice(-2) as [number, number];
    const third = pains.length >= 3 ? pains[pains.length - 3]! : undefined;
    if (b < a) out.push({ key: "painDown", tone: "positive" });
    else if (b > a && (third === undefined || a >= third)) out.push({ key: "painUp", tone: "attention" });
    else if (b === a) out.push({ key: "painSame", tone: "neutral" });
  }

  const sleeps = sorted.filter((e) => typeof e.sleepHours === "number").map((e) => e.sleepHours as number).slice(-5);
  if (sleeps.length >= 3 && sleeps.reduce((s, v) => s + v, 0) / sleeps.length < 6) out.push({ key: "sleepLow", tone: "attention" });

  if (out.length === 0 && sorted.length < 2) out.push({ key: "notEnough", tone: "neutral" });
  return out;
}
