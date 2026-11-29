export type Locale = "en" | "uz" | "ru";
export type CountryCode = "UZ" | "TR" | "KR" | "US" | "GB";
export type UnitSystem = "metric" | "imperial";
export type RiskLevel = "GREEN" | "YELLOW" | "RED";
export type Relationship = "self" | "child" | "parent" | "grandparent" | "partner" | "other";
export type Sex = "female" | "male" | "unspecified";

export interface FamilyProfile {
  id: string;
  name: string;
  relationship: Relationship;
  birthDate?: string;
  sex: Sex;
  pregnant?: boolean;
  heightCm?: number;
  weightKg?: number;
  conditions: string[];
  history?: string;
  avatarColor: string;
  createdAt: string;
}

export interface Allergy {
  id: string;
  profileId: string;
  substance: string;
  reaction?: string;
  severity: "mild" | "moderate" | "severe" | "unknown";
}

export interface EmergencyContact {
  id: string;
  profileId: string;
  name: string;
  phone: string;
  relation?: string;
}

export interface Medication {
  id: string;
  profileId: string;
  name: string;
  activeIngredients: string[];
  /** Dose exactly as entered by the user from their prescription/label. MEDORA never computes this. */
  doseText: string;
  instructions?: string;
  prescribedBy?: string;
  startDate: string;
  endDate?: string;
  active: boolean;
  createdAt: string;
}

export interface MedicationReminder {
  id: string;
  profileId: string;
  medicationId: string;
  times: string[]; // "HH:MM"
  days: number[]; // 0-6, empty = every day
  enabled: boolean;
  notes?: string;
}

export interface MedicationLog {
  id: string;
  profileId: string;
  medicationId: string;
  reminderId?: string;
  scheduledFor: string;
  status: "taken" | "skipped";
  loggedAt: string;
}

export interface JournalEntry {
  id: string;
  profileId: string;
  recordedAt: string;
  temperatureC?: number;
  painLevel?: number; // 0-10
  symptoms: string[];
  mood?: 1 | 2 | 3 | 4 | 5;
  sleepHours?: number;
  activityMinutes?: number;
  notes?: string;
}

export interface WellnessEntry {
  id: string;
  profileId: string;
  date: string; // YYYY-MM-DD
  waterMl: number;
  sleepHours?: number;
  movementMinutes?: number;
  mood?: 1 | 2 | 3 | 4 | 5;
  habits: Record<string, boolean>;
  note?: string;
}

export type Sensation =
  | "pain"
  | "discomfort"
  | "numbness"
  | "itching"
  | "swelling"
  | "other";

export type PainType =
  | "sharp"
  | "dull"
  | "burning"
  | "pressure"
  | "pulsating"
  | "cramping"
  | "tingling"
  | "numbness"
  | "other";

export interface RegionDetail {
  regionId: string;
  /** Anatomical structures picked on the 3D model (Open Anatomy 3D catalog keys). */
  structures?: string[];
  sensation: Sensation;
  intensity: number; // 1-10
  painType?: PainType;
  duration?: string;
  frequency?: "constant" | "intermittent" | "once";
  trigger?: string;
  timeOfDay?: string;
  notes?: string;
}

export type Onset = "sudden" | "gradual" | "unknown";
export type Trend = "improving" | "same" | "worsening" | "unknown";

export interface AssessmentInput {
  regions: RegionDetail[];
  symptoms: string[]; // symptom ids
  description: string;
  startedAt?: string; // human text e.g. "yesterday" or ISO date
  durationHours?: number;
  onset: Onset;
  trend: Trend;
  severity: "mild" | "moderate" | "severe";
  pattern: "constant" | "intermittent" | "unknown";
  triggers?: string;
  answers: Record<string, string>; // follow-up question id -> answer
}

export interface SymptomAssessment {
  id: string;
  profileId: string;
  createdAt: string;
  input: AssessmentInput;
  risk: RiskLevel;
  reasons: string[];
  summary?: string;
  aiPossibilities?: string[];
  nextSteps: string[];
  source: "ai" | "demo" | "rules";
}

export interface ConsultationMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
  kind?: "text" | "questions" | "summary" | "guidance" | "emergency" | "error";
  meta?: Record<string, unknown>;
}

export interface ConsultationSession {
  id: string;
  profileId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  risk?: RiskLevel;
  messages: ConsultationMessage[];
}

export interface DoctorReport {
  id: string;
  profileId: string;
  createdAt: string;
  title: string;
  mainConcern: string;
  assessmentIds: string[];
  includeSections: ReportSection[];
  questionsForDoctor: string[];
  notes?: string;
  /** AI-generated neutral overview (always labelled as AI in the document). */
  aiOverview?: string;
}

export type ReportSection =
  | "profile"
  | "allergies"
  | "medications"
  | "conditions"
  | "assessments"
  | "temperature"
  | "journal";

export interface UserPreferences {
  locale: Locale;
  country: CountryCode;
  units: UnitSystem;
  onboarded: boolean;
  consent: {
    storeHealthData: boolean;
    aiProcessing: boolean;
    updatedAt: string;
  };
}

export interface AccountProfile {
  preferredName: string;
  email?: string;
}
