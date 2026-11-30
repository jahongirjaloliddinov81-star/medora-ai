import type { SupabaseClient } from "@supabase/supabase-js";
import type { AccountProfile, ConsultationSession, FamilyProfile, UserPreferences } from "@/types/health";
import { emptySnapshot, type CollectionName, type PersistenceAdapter, type ProfileCollections, type Snapshot } from "./types";

/**
 * Supabase persistence. All access goes through the user's session, so Row Level
 * Security (see supabase/migrations/20261128000000_init.sql) enforces ownership on the server.
 * The service-role key is never used here.
 */

type Row = Record<string, unknown>;

const TABLE: Record<CollectionName, string> = {
  allergies: "allergies",
  contacts: "emergency_contacts",
  medications: "medications",
  reminders: "medication_reminders",
  medicationLogs: "medication_logs",
  journal: "health_journal_entries",
  wellness: "wellness_entries",
  assessments: "symptom_assessments",
  consultations: "consultation_sessions",
  reports: "doctor_reports",
};

// camelCase field ↔ snake_case column, per collection. Unlisted fields map 1:1.
const FIELDS: Partial<Record<CollectionName, Record<string, string>>> = {
  allergies: { profileId: "profile_id" },
  contacts: { profileId: "profile_id" },
  medications: { profileId: "profile_id", activeIngredients: "active_ingredients", doseText: "dose_text", prescribedBy: "prescribed_by", startDate: "start_date", endDate: "end_date", createdAt: "created_at" },
  reminders: { profileId: "profile_id", medicationId: "medication_id" },
  medicationLogs: { profileId: "profile_id", medicationId: "medication_id", reminderId: "reminder_id", scheduledFor: "scheduled_for", loggedAt: "logged_at" },
  journal: { profileId: "profile_id", recordedAt: "recorded_at", temperatureC: "temperature_c", painLevel: "pain_level", sleepHours: "sleep_hours", activityMinutes: "activity_minutes" },
  wellness: { profileId: "profile_id", waterMl: "water_ml", sleepHours: "sleep_hours", movementMinutes: "movement_minutes" },
  assessments: { profileId: "profile_id", createdAt: "created_at", aiPossibilities: "ai_possibilities", nextSteps: "next_steps" },
  consultations: { profileId: "profile_id", createdAt: "created_at", updatedAt: "updated_at" },
  reports: { profileId: "profile_id", createdAt: "created_at", mainConcern: "main_concern", assessmentIds: "assessment_ids", includeSections: "include_sections", questionsForDoctor: "questions_for_doctor", aiOverview: "ai_overview" },
};

function toRow(collection: CollectionName, obj: Row): Row {
  const map = FIELDS[collection] ?? {};
  const out: Row = {};
  for (const [k, v] of Object.entries(obj)) {
    if (collection === "consultations" && k === "messages") continue;
    out[map[k] ?? k] = v === undefined ? null : v;
  }
  return out;
}

function fromRow<T>(collection: CollectionName, row: Row): T {
  const map = FIELDS[collection] ?? {};
  const inverse = Object.fromEntries(Object.entries(map).map(([a, b]) => [b, a]));
  const out: Row = {};
  for (const [k, v] of Object.entries(row)) {
    if (v === null) continue;
    out[inverse[k] ?? k] = typeof v === "string" && /^\d+(\.\d+)?$/.test(v) && /temperature|sleep|height|weight/.test(k) ? Number(v) : v;
  }
  return out as T;
}

function profileToRow(p: FamilyProfile, ownerId: string): Row {
  return {
    id: p.id,
    owner_id: ownerId,
    name: p.name,
    relationship: p.relationship,
    birth_date: p.birthDate ?? null,
    sex: p.sex,
    pregnant: p.pregnant ?? false,
    height_cm: p.heightCm ?? null,
    weight_kg: p.weightKg ?? null,
    conditions: p.conditions,
    history: p.history ?? null,
    avatar_color: p.avatarColor,
  };
}

function rowToProfile(r: Row): FamilyProfile {
  return {
    id: String(r.id),
    name: String(r.name),
    relationship: r.relationship as FamilyProfile["relationship"],
    birthDate: (r.birth_date as string | null) ?? undefined,
    sex: r.sex as FamilyProfile["sex"],
    pregnant: Boolean(r.pregnant),
    heightCm: r.height_cm != null ? Number(r.height_cm) : undefined,
    weightKg: r.weight_kg != null ? Number(r.weight_kg) : undefined,
    conditions: (r.conditions as string[]) ?? [],
    history: (r.history as string | null) ?? undefined,
    avatarColor: String(r.avatar_color ?? "#53D8E8"),
    createdAt: String(r.created_at),
  };
}

export class SupabaseAdapter implements PersistenceAdapter {
  readonly kind = "supabase" as const;

  constructor(
    private client: SupabaseClient,
    private userId: string,
    private email?: string,
  ) {}

  async load(): Promise<Snapshot | null> {
    const s = emptySnapshot("cloud");
    const [accountRes, prefsRes, consentRes, profilesRes] = await Promise.all([
      this.client.from("profiles").select("*").eq("id", this.userId).maybeSingle(),
      this.client.from("user_preferences").select("*").eq("user_id", this.userId).maybeSingle(),
      this.client.from("consent_records").select("*").eq("user_id", this.userId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      this.client.from("family_profiles").select("*").order("created_at"),
    ]);
    // A failed read must never look like "this account has no data".
    for (const r of [accountRes, prefsRes, consentRes, profilesRes]) if (r.error) throw r.error;
    const account = accountRes.data;
    const prefs = prefsRes.data;
    const consent = consentRes.data;
    const profiles = profilesRes.data;
    s.account = { preferredName: (account?.preferred_name as string) ?? "", email: this.email };
    if (prefs) {
      s.preferences = {
        locale: prefs.locale,
        country: prefs.country,
        units: prefs.units,
        onboarded: prefs.onboarded,
        consent: consent
          ? { storeHealthData: consent.store_health_data, aiProcessing: consent.ai_processing, updatedAt: consent.created_at }
          : s.preferences.consent,
      };
    }
    this.lastConsentAt = s.preferences.consent.updatedAt;
    s.profiles = (profiles ?? []).map(rowToProfile);
    s.activeProfileId = s.profiles.find((p) => p.relationship === "self")?.id ?? s.profiles[0]?.id ?? null;

    const entries = await Promise.all(
      (Object.keys(TABLE) as CollectionName[]).map(async (c) => {
        const { data, error } = await this.client.from(TABLE[c]).select("*");
        if (error) throw error;
        return [c, (data ?? []).map((r) => fromRow(c, r as Row))] as const;
      }),
    );
    for (const [c, rows] of entries) (s.data[c] as unknown[]) = rows;

    // Consultation messages live in their own table.
    if (s.data.consultations.length) {
      const { data: msgs, error } = await this.client.from("consultation_messages").select("*").order("created_at");
      if (error) throw error;
      const bySession = new Map<string, ConsultationSession["messages"]>();
      for (const m of msgs ?? []) {
        const list = bySession.get(m.session_id) ?? [];
        list.push({ id: m.id, role: m.role, content: m.content, kind: m.kind ?? undefined, meta: m.meta ?? undefined, createdAt: m.created_at });
        bySession.set(m.session_id, list);
      }
      s.data.consultations = s.data.consultations.map((c) => ({ ...c, messages: bySession.get(c.id) ?? [] }));
    }
    return s;
  }

  async saveSnapshot(): Promise<void> {
    /* Row-level writes are used instead. */
  }

  async upsert<K extends CollectionName>(collection: K, row: ProfileCollections[K]): Promise<void> {
    const { error } = await this.client.from(TABLE[collection]).upsert(toRow(collection, row as unknown as Row));
    if (error) throw error;
    if (collection === "consultations") {
      const session = row as unknown as ConsultationSession;
      const del = await this.client.from("consultation_messages").delete().eq("session_id", session.id);
      if (del.error) throw del.error;
      if (session.messages.length) {
        const { error: insErr } = await this.client.from("consultation_messages").insert(
          session.messages.map((m) => ({ id: m.id, session_id: session.id, role: m.role, kind: m.kind ?? null, content: m.content, meta: m.meta ?? null, created_at: m.createdAt })),
        );
        if (insErr) throw insErr;
      }
    }
  }

  async remove(collection: CollectionName, id: string): Promise<void> {
    const { error } = await this.client.from(TABLE[collection]).delete().eq("id", id);
    if (error) throw error;
  }

  async upsertProfile(p: FamilyProfile): Promise<void> {
    const { error } = await this.client.from("family_profiles").upsert(profileToRow(p, this.userId));
    if (error) throw error;
  }

  async removeProfile(id: string): Promise<void> {
    const { error } = await this.client.from("family_profiles").delete().eq("id", id);
    if (error) throw error;
  }

  private lastConsentAt: string | null = null;

  async savePreferences(p: UserPreferences, account: AccountProfile): Promise<void> {
    if (this.lastConsentAt !== null && this.lastConsentAt !== p.consent.updatedAt) await this.recordConsent(p.consent.storeHealthData, p.consent.aiProcessing);
    this.lastConsentAt = p.consent.updatedAt;
    const results = await Promise.all([
      this.client.from("user_preferences").upsert({ user_id: this.userId, locale: p.locale, country: p.country, units: p.units, onboarded: p.onboarded }),
      this.client.from("profiles").upsert({ id: this.userId, preferred_name: account.preferredName }),
    ]);
    for (const r of results) if (r.error) throw r.error;
  }

  async recordConsent(storeHealthData: boolean, aiProcessing: boolean): Promise<void> {
    const { error } = await this.client.from("consent_records").insert({ user_id: this.userId, store_health_data: storeHealthData, ai_processing: aiProcessing });
    if (error) throw error;
  }

  async clear(): Promise<void> {
    // Deleting family profiles cascades to every health record.
    const { error } = await this.client.from("family_profiles").delete().eq("owner_id", this.userId);
    if (error) throw error;
  }
}
