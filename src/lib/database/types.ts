import type {
  AccountProfile,
  Allergy,
  ConsultationSession,
  DoctorReport,
  EmergencyContact,
  FamilyProfile,
  JournalEntry,
  Medication,
  MedicationLog,
  MedicationReminder,
  SymptomAssessment,
  UserPreferences,
  WellnessEntry,
} from "@/types/health";

/** Collections whose rows belong to one family profile. */
export interface ProfileCollections {
  allergies: Allergy;
  contacts: EmergencyContact;
  medications: Medication;
  reminders: MedicationReminder;
  medicationLogs: MedicationLog;
  journal: JournalEntry;
  wellness: WellnessEntry;
  assessments: SymptomAssessment;
  consultations: ConsultationSession;
  reports: DoctorReport;
}

export type CollectionName = keyof ProfileCollections;

export const COLLECTIONS: CollectionName[] = [
  "allergies",
  "contacts",
  "medications",
  "reminders",
  "medicationLogs",
  "journal",
  "wellness",
  "assessments",
  "consultations",
  "reports",
];

/**
 * `demo`  — sample data, clearly labelled, stored in this browser only.
 * `local` — the user's own data, stored in this browser only (no account).
 * `cloud` — authenticated Supabase account with RLS-protected storage.
 */
export type DataMode = "demo" | "local" | "cloud";

export interface Snapshot {
  version: 1;
  mode: DataMode;
  account: AccountProfile;
  preferences: UserPreferences;
  profiles: FamilyProfile[];
  activeProfileId: string | null;
  data: { [K in CollectionName]: ProfileCollections[K][] };
}

export interface PersistenceAdapter {
  readonly kind: "browser" | "supabase";
  load(): Promise<Snapshot | null>;
  /** Persist a full snapshot (browser) — cloud adapters may ignore it. */
  saveSnapshot(s: Snapshot): Promise<void>;
  upsert<K extends CollectionName>(collection: K, row: ProfileCollections[K]): Promise<void>;
  remove(collection: CollectionName, id: string): Promise<void>;
  upsertProfile(p: FamilyProfile): Promise<void>;
  removeProfile(id: string): Promise<void>;
  savePreferences(p: UserPreferences, account: AccountProfile): Promise<void>;
  clear(): Promise<void>;
}

export function emptySnapshot(mode: DataMode = "local"): Snapshot {
  return {
    version: 1,
    mode,
    account: { preferredName: "" },
    preferences: {
      locale: "en",
      country: "UZ",
      units: "metric",
      onboarded: false,
      consent: { storeHealthData: false, aiProcessing: false, updatedAt: new Date(0).toISOString() },
    },
    profiles: [],
    activeProfileId: null,
    data: {
      allergies: [],
      contacts: [],
      medications: [],
      reminders: [],
      medicationLogs: [],
      journal: [],
      wellness: [],
      assessments: [],
      consultations: [],
      reports: [],
    },
  };
}
