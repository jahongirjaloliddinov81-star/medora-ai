import type { AssessmentInput, FamilyProfile } from "@/types/health";
import type { SafetyContext } from "@/lib/medical-safety";
import { ageFromBirthDate } from "@/lib/utils/date";

/**
 * Deterministic adaptive interview. Questions are chosen from the structured
 * assessment state, so they work without any AI provider. Answers can escalate
 * risk through `answerFlags` — they can never lower it.
 * Text lives in i18n: `interview.<id>.q` and `interview.<id>.<option>`.
 */

export interface InterviewOption {
  value: string;
  escalate?: { id: string; level: "YELLOW" | "RED" };
  addSymptom?: string;
  temperatureC?: number;
  pregnant?: boolean;
}

export interface InterviewQuestion {
  id: string;
  options: InterviewOption[];
  when: (s: InterviewState) => boolean;
}

export interface InterviewState {
  input: AssessmentInput;
  ageYears?: number;
  sex?: FamilyProfile["sex"];
}

const has = (s: InterviewState, id: string) => s.input.symptoms.includes(id);
const region = (s: InterviewState, ...ids: string[]) => s.input.regions.some((r) => ids.some((id) => r.regionId.includes(id)));
const yesNo = (yes: Partial<InterviewOption> = {}, no: Partial<InterviewOption> = {}): InterviewOption[] => [
  { value: "yes", ...yes },
  { value: "no", ...no },
];

export const QUESTIONS: InterviewQuestion[] = [
  {
    id: "breathing",
    when: (s) => has(s, "cough") || has(s, "fever") || has(s, "chest-pain") || region(s, "chest") || has(s, "breathing-difficulty"),
    options: [
      { value: "at-rest", escalate: { id: "breathless-at-rest", level: "RED" } },
      { value: "on-exertion", escalate: { id: "breathless-on-exertion", level: "YELLOW" } },
      { value: "no" },
    ],
  },
  {
    id: "chest-exertion",
    when: (s) => has(s, "chest-pain") || region(s, "chest"),
    options: yesNo({ escalate: { id: "exertional-chest-pain", level: "YELLOW" } }),
  },
  {
    id: "fever-check",
    when: (s) => !has(s, "fever") && (has(s, "headache") || has(s, "cough") || has(s, "sore-throat") || has(s, "rash") || has(s, "vomiting") || has(s, "diarrhea") || region(s, "abdomen")),
    options: [{ value: "yes", addSymptom: "fever" }, { value: "no" }, { value: "not-measured" }],
  },
  {
    id: "temperature",
    when: (s) => has(s, "fever") || s.input.answers["fever-check"] === "yes",
    options: [
      { value: "below-38", temperatureC: 37.6 },
      { value: "38-39", temperatureC: 38.5 },
      { value: "39-40", temperatureC: 39.5 },
      { value: "above-40", temperatureC: 40.2, escalate: { id: "very-high-fever", level: "YELLOW" } },
      { value: "not-measured" },
    ],
  },
  {
    id: "vision",
    when: (s) => has(s, "headache") || region(s, "eyes", "forehead", "temple"),
    options: yesNo({ escalate: { id: "headache-vision-changes", level: "YELLOW" } }),
  },
  {
    id: "neck-stiffness",
    when: (s) => has(s, "headache") && (has(s, "fever") || s.input.answers["fever-check"] === "yes"),
    options: yesNo({ escalate: { id: "fever-neck-stiffness", level: "RED" } }),
  },
  {
    id: "headache-before",
    when: (s) => has(s, "headache"),
    options: yesNo({}, { escalate: { id: "new-type-headache", level: "YELLOW" } }),
  },
  {
    id: "fluids",
    when: (s) => has(s, "vomiting") || has(s, "diarrhea"),
    options: yesNo({}, { escalate: { id: "cannot-keep-fluids", level: "YELLOW" } }),
  },
  {
    id: "blood",
    when: (s) => has(s, "vomiting") || has(s, "diarrhea") || has(s, "cough"),
    options: yesNo({ escalate: { id: "blood-reported", level: "RED" } }),
  },
  {
    id: "rash-fade",
    when: (s) => has(s, "rash"),
    options: [
      { value: "yes" },
      { value: "no", escalate: { id: "non-blanching-rash", level: "RED" } },
      { value: "unsure", escalate: { id: "rash-unclear", level: "YELLOW" } },
    ],
  },
  {
    id: "faint",
    when: (s) => has(s, "dizziness") || has(s, "weakness"),
    options: [
      { value: "fainted", escalate: { id: "fainted", level: "RED" } },
      { value: "nearly", escalate: { id: "near-fainting", level: "YELLOW" } },
      { value: "no" },
    ],
  },
  {
    id: "injury",
    when: (s) => region(s, "arm", "elbow", "wrist", "hand", "knee", "ankle", "foot", "thigh", "calf", "hip", "back", "shoulder"),
    options: yesNo({ escalate: { id: "after-injury", level: "YELLOW" } }),
  },
  {
    id: "calf-swelling",
    when: (s) => region(s, "calf") || (has(s, "swelling") && region(s, "leg", "calf", "ankle")),
    options: yesNo({ escalate: { id: "calf-swelling", level: "YELLOW" } }),
  },
  {
    id: "urination",
    when: (s) => region(s, "lower-abdomen", "lower-back"),
    options: yesNo({ escalate: { id: "urinary-symptoms", level: "YELLOW" } }),
  },
  {
    id: "pregnancy",
    when: (s) => s.sex === "female" && (s.ageYears === undefined || (s.ageYears >= 12 && s.ageYears <= 55)) && region(s, "abdomen", "lower-back"),
    options: [{ value: "yes", pregnant: true }, { value: "no" }, { value: "unsure", escalate: { id: "possible-pregnancy", level: "YELLOW" } }],
  },
];

export const MAX_QUESTIONS = 6;

/** Returns the next applicable questions (already answered ones are skipped). */
export function selectQuestions(state: InterviewState): InterviewQuestion[] {
  return QUESTIONS.filter((q) => q.when(state)).slice(0, MAX_QUESTIONS);
}

/** Derives safety-relevant facts from the answers. */
export function applyAnswers(state: InterviewState): Pick<SafetyContext, "answerFlags" | "temperatureC" | "pregnant"> & { extraSymptoms: string[] } {
  const answerFlags: NonNullable<SafetyContext["answerFlags"]> = [];
  const extraSymptoms: string[] = [];
  let temperatureC: number | undefined;
  let pregnant: boolean | undefined;
  for (const q of QUESTIONS) {
    const value = state.input.answers[q.id];
    if (!value) continue;
    const opt = q.options.find((o) => o.value === value);
    if (!opt) continue;
    if (opt.escalate) answerFlags.push(opt.escalate);
    if (opt.addSymptom) extraSymptoms.push(opt.addSymptom);
    if (opt.temperatureC !== undefined) temperatureC = opt.temperatureC;
    if (opt.pregnant) pregnant = true;
  }
  return { answerFlags, extraSymptoms, temperatureC, pregnant };
}

/** Builds the full safety context for an assessment and a profile. */
export function buildSafetyContext(input: AssessmentInput, profile?: Pick<FamilyProfile, "birthDate" | "sex" | "pregnant">): SafetyContext {
  const ageYears = ageFromBirthDate(profile?.birthDate);
  const ageMonths = profile?.birthDate ? monthsSince(profile.birthDate) : undefined;
  const derived = applyAnswers({ input, ageYears, sex: profile?.sex });
  return {
    text: input.description,
    symptoms: [...input.symptoms, ...derived.extraSymptoms],
    regions: input.regions.map((r) => ({ id: r.regionId, intensity: r.intensity, painType: r.painType, sensation: r.sensation })),
    severity: input.severity,
    onset: input.onset,
    trend: input.trend,
    durationHours: input.durationHours,
    ageYears,
    ageMonths,
    pregnant: profile?.pregnant || derived.pregnant,
    temperatureC: derived.temperatureC,
    answerFlags: derived.answerFlags,
  };
}

function monthsSince(iso: string, now = new Date()): number | undefined {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth()) - (now.getDate() < d.getDate() ? 1 : 0);
}
