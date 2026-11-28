import { describe, expect, it } from "vitest";
import { checkMedication } from "./medication-safety";
import type { Allergy, Medication } from "@/types/health";

const med = (over: Partial<Medication>): Medication => ({
  id: "m1",
  profileId: "p1",
  name: "Panadol",
  activeIngredients: ["paracetamol"],
  doseText: "as prescribed",
  startDate: "2026-11-01",
  active: true,
  createdAt: "2026-11-01",
  ...over,
});
const allergy = (substance: string): Allergy => ({ id: "a1", profileId: "p1", substance, severity: "severe" });

describe("medication safety", () => {
  it("warns about duplicate active ingredient using synonyms", () => {
    const w = checkMedication({ name: "Tylenol", activeIngredients: ["acetaminophen"] }, { existing: [med({})], allergies: [] });
    expect(w.find((x) => x.kind === "duplicate-ingredient")).toMatchObject({ subject: "paracetamol", relatedMedication: "Panadol" });
  });

  it("ignores inactive medications", () => {
    const w = checkMedication({ name: "Tylenol", activeIngredients: ["acetaminophen"] }, { existing: [med({ active: false })], allergies: [] });
    expect(w.some((x) => x.kind === "duplicate-ingredient")).toBe(false);
  });

  it("warns about a recorded allergy, including drug classes", () => {
    const w1 = checkMedication({ name: "Amoxil", activeIngredients: ["amoxicillin"] }, { existing: [], allergies: [allergy("Penicillin")] });
    expect(w1.some((x) => x.kind === "allergy" && x.severity === "high")).toBe(true);
    const w2 = checkMedication({ name: "Nurofen", activeIngredients: ["ibuprofen"] }, { existing: [], allergies: [allergy("NSAIDs")] });
    expect(w2.some((x) => x.kind === "allergy")).toBe(true);
  });

  it("does not raise an allergy warning for unrelated substances", () => {
    const w = checkMedication({ name: "Panadol", activeIngredients: ["paracetamol"] }, { existing: [], allergies: [allergy("penicillin")] });
    expect(w.some((x) => x.kind === "allergy")).toBe(false);
  });

  it("adds paediatric and pregnancy cautions and always asks for verification", () => {
    const w = checkMedication({ name: "X", activeIngredients: ["x"] }, { existing: [], allergies: [], ageYears: 6, pregnant: true });
    expect(w.map((x) => x.kind)).toEqual(expect.arrayContaining(["pediatric", "pregnancy", "verify"]));
  });
});
