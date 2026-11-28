import type { RiskLevel } from "@/types/health";
import { findFlags, type FlagHit, type SafetyContext } from "./red-flags";

export interface SafetyResult {
  level: RiskLevel;
  emergency: boolean;
  flags: FlagHit[];
  /** i18n keys under `safety.reason.*` explaining the level. */
  reasons: string[];
  /** True when there is too little information to judge; the UI must say so. */
  uncertain: boolean;
}

export interface EvaluateOptions {
  /** Final assessment: incomplete information escalates to YELLOW. */
  final?: boolean;
}

/**
 * Independent safety evaluation. Pure and deterministic. Runs before any AI call.
 * AI output can never lower the level returned here.
 */
export function evaluateSafety(ctx: SafetyContext, opts: EvaluateOptions = {}): SafetyResult {
  const flags = findFlags(ctx);
  const red = flags.filter((f) => f.level === "RED");
  const yellow = flags.filter((f) => f.level === "YELLOW");

  const hasInfo = ctx.text.trim().length >= 3 || ctx.symptoms.length > 0 || ctx.regions.length > 0;
  const uncertain = !hasInfo || (opts.final === true && ctx.severity === undefined);

  if (red.length > 0) {
    return { level: "RED", emergency: true, flags, reasons: red.map((f) => f.id), uncertain: false };
  }
  if (yellow.length > 0) {
    return { level: "YELLOW", emergency: false, flags, reasons: yellow.map((f) => f.id), uncertain };
  }
  if (opts.final && uncertain) {
    return { level: "YELLOW", emergency: false, flags, reasons: ["incomplete-information"], uncertain: true };
  }
  return { level: "GREEN", emergency: false, flags, reasons: hasInfo ? ["no-warning-signs"] : [], uncertain };
}

const ORDER: Record<RiskLevel, number> = { GREEN: 0, YELLOW: 1, RED: 2 };

/** Combine a rule-based level with any other suggested level — the higher always wins. */
export function maxRisk(...levels: (RiskLevel | undefined)[]): RiskLevel {
  return levels.reduce<RiskLevel>((acc, l) => (l && ORDER[l] > ORDER[acc] ? l : acc), "GREEN");
}

export type { SafetyContext, FlagHit };
