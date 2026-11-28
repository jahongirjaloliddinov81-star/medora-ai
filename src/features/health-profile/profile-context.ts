import type { Allergy, CountryCode, FamilyProfile, Medication } from "@/types/health";
import type { ProfileContext } from "@/lib/ai/schemas";
import { ageFromBirthDate } from "@/lib/utils/date";

/** Minimal profile context sent with AI requests (only what is relevant for safe guidance). */
export function buildProfileContext(profile: FamilyProfile | undefined, allergies: Allergy[], medications: Medication[], country: CountryCode): ProfileContext {
  if (!profile) return { country };
  const ageYears = ageFromBirthDate(profile.birthDate);
  let ageMonths: number | undefined;
  if (profile.birthDate && ageYears !== undefined && ageYears < 2) {
    const b = new Date(profile.birthDate);
    const n = new Date();
    ageMonths = Math.max(0, (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth());
  }
  return {
    ageYears,
    ageMonths,
    sex: profile.sex,
    pregnant: profile.pregnant || undefined,
    allergies: allergies.map((a) => a.substance).slice(0, 30),
    medications: medications.filter((m) => m.active).map((m) => m.name).slice(0, 30),
    conditions: profile.conditions.slice(0, 30),
    country,
  };
}
