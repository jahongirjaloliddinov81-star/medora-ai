export const SYMPTOM_IDS = [
  "pain",
  "fever",
  "headache",
  "dizziness",
  "cough",
  "fatigue",
  "nausea",
  "vomiting",
  "diarrhea",
  "rash",
  "swelling",
  "breathing-difficulty",
  "weakness",
  "sore-throat",
  "chest-pain",
  "other",
] as const;

export type SymptomId = (typeof SYMPTOM_IDS)[number];

export const SENSATIONS = ["pain", "discomfort", "numbness", "itching", "swelling", "other"] as const;
export const PAIN_TYPES = ["sharp", "dull", "burning", "pressure", "pulsating", "cramping", "tingling", "numbness", "other"] as const;
