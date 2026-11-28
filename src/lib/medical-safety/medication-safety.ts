import type { Allergy, Medication } from "@/types/health";

/**
 * Medication safety checks that rely only on information the user recorded plus a small,
 * conservative synonym/class table. MEDORA does NOT invent drug interactions — interaction
 * warnings are only shown when a verified source provides them.
 */

export type MedicationWarningKind = "allergy" | "duplicate-ingredient" | "pediatric" | "pregnancy" | "older-adult" | "verify";

export interface MedicationWarning {
  kind: MedicationWarningKind;
  severity: "high" | "medium" | "info";
  /** Ingredient or allergy that triggered the warning. */
  subject?: string;
  /** Existing medication involved, if any. */
  relatedMedication?: string;
}

// Well-known international non-proprietary name synonyms.
const SYNONYMS: Record<string, string> = {
  acetaminophen: "paracetamol",
  paracetamol: "paracetamol",
  "acetylsalicylic acid": "aspirin",
  aspirin: "aspirin",
  salbutamol: "salbutamol",
  albuterol: "salbutamol",
};

// Allergy classes → member ingredients (conservative, widely documented groupings).
const ALLERGY_CLASSES: Record<string, string[]> = {
  penicillin: ["penicillin", "amoxicillin", "ampicillin", "benzylpenicillin", "phenoxymethylpenicillin", "flucloxacillin", "piperacillin"],
  nsaid: ["ibuprofen", "naproxen", "diclofenac", "aspirin", "ketoprofen", "indometacin", "meloxicam", "celecoxib"],
  sulfonamide: ["sulfamethoxazole", "sulfasalazine", "sulfadiazine"],
};

export function canonicalIngredient(name: string): string {
  const n = name.trim().toLowerCase();
  return SYNONYMS[n] ?? n;
}

function allergyMatches(allergy: string, ingredient: string): boolean {
  const a = canonicalIngredient(allergy);
  const i = canonicalIngredient(ingredient);
  if (a === i || i.includes(a) || a.includes(i)) return true;
  const key = a.replace(/s$/, "").replace(/^nsaids?$/, "nsaid");
  const cls = ALLERGY_CLASSES[key];
  return cls ? cls.includes(i) : false;
}

export interface MedicationCandidate {
  name: string;
  activeIngredients: string[];
}

export interface MedicationCheckContext {
  existing: Medication[];
  allergies: Allergy[];
  ageYears?: number;
  pregnant?: boolean;
  /** Ignore this medication id when checking duplicates (editing an existing record). */
  ignoreId?: string;
}

export function checkMedication(candidate: MedicationCandidate, ctx: MedicationCheckContext): MedicationWarning[] {
  const warnings: MedicationWarning[] = [];
  const ingredients = (candidate.activeIngredients.length ? candidate.activeIngredients : [candidate.name])
    .map(canonicalIngredient)
    .filter(Boolean);

  for (const allergy of ctx.allergies) {
    const hit = ingredients.find((i) => allergyMatches(allergy.substance, i));
    if (hit) warnings.push({ kind: "allergy", severity: "high", subject: allergy.substance });
  }

  for (const med of ctx.existing) {
    if (!med.active || med.id === ctx.ignoreId) continue;
    const existingIngredients = (med.activeIngredients.length ? med.activeIngredients : [med.name]).map(canonicalIngredient);
    const dup = ingredients.find((i) => existingIngredients.includes(i));
    if (dup) warnings.push({ kind: "duplicate-ingredient", severity: "high", subject: dup, relatedMedication: med.name });
  }

  if (ctx.ageYears !== undefined && ctx.ageYears < 18) warnings.push({ kind: "pediatric", severity: "medium" });
  if (ctx.pregnant) warnings.push({ kind: "pregnancy", severity: "medium" });
  if (ctx.ageYears !== undefined && ctx.ageYears >= 65) warnings.push({ kind: "older-adult", severity: "info" });
  warnings.push({ kind: "verify", severity: "info" });
  return warnings;
}
