import type { FamilyProfile, JournalEntry, Locale, SymptomAssessment, WellnessEntry } from "@/types/health";
import { daysAgo, toISODate } from "@/lib/utils/date";
import { emptySnapshot, type Snapshot } from "./types";

/**
 * Fictional sample data for demo mode. These are NOT real people or real medical records.
 * Medication doses shown are free-text placeholders the "user" typed, never MEDORA advice.
 */
export function createDemoSnapshot(locale: Locale = "en", now = new Date()): Snapshot {
  const s = emptySnapshot("demo");
  const iso = (d: Date) => d.toISOString();
  const at = (days: number, hour: number) => {
    const d = daysAgo(days, now);
    d.setHours(hour, 15, 0, 0);
    return iso(d);
  };
  const birth = (years: number) => toISODate(new Date(now.getFullYear() - years, 4, 12));

  const me: FamilyProfile = { id: "demo-self", name: "Alex", relationship: "self", birthDate: birth(34), sex: "unspecified", conditions: ["Seasonal allergies"], avatarColor: "#53D8E8", createdAt: at(40, 9) };
  const child: FamilyProfile = { id: "demo-child", name: "Mila", relationship: "child", birthDate: birth(6), sex: "female", conditions: [], avatarColor: "#8A83FF", createdAt: at(40, 9) };
  const parent: FamilyProfile = { id: "demo-parent", name: "Rustam", relationship: "parent", birthDate: birth(67), sex: "male", conditions: ["High blood pressure"], avatarColor: "#39C99B", createdAt: at(40, 9) };

  s.account = { preferredName: "Alex" };
  s.preferences = {
    locale,
    country: "UZ",
    units: "metric",
    onboarded: true,
    consent: { storeHealthData: true, aiProcessing: true, updatedAt: iso(now) },
  };
  s.profiles = [me, child, parent];
  s.activeProfileId = me.id;

  s.data.allergies = [
    { id: "demo-al-1", profileId: me.id, substance: "Penicillin", reaction: "Hives", severity: "moderate" },
    { id: "demo-al-2", profileId: parent.id, substance: "NSAIDs", reaction: "Stomach upset", severity: "mild" },
  ];
  s.data.contacts = [{ id: "demo-ec-1", profileId: me.id, name: "Sample contact", phone: "+000 00 000 00 00", relation: "Partner" }];

  s.data.medications = [
    { id: "demo-med-1", profileId: me.id, name: "Vitamin D (sample)", activeIngredients: ["cholecalciferol"], doseText: "As written on my label", instructions: "With breakfast", startDate: toISODate(daysAgo(30, now)), active: true, createdAt: at(30, 9) },
    { id: "demo-med-2", profileId: parent.id, name: "Blood pressure medicine (sample)", activeIngredients: ["amlodipine"], doseText: "As prescribed by Dr. Sample", prescribedBy: "Family doctor", startDate: toISODate(daysAgo(200, now)), active: true, createdAt: at(200, 9) },
  ];
  s.data.reminders = [
    { id: "demo-rem-1", profileId: me.id, medicationId: "demo-med-1", times: ["08:30"], days: [], enabled: true },
    { id: "demo-rem-2", profileId: parent.id, medicationId: "demo-med-2", times: ["09:00"], days: [], enabled: true },
  ];
  s.data.medicationLogs = [1, 2, 3, 4].map((d) => ({
    id: `demo-log-${d}`,
    profileId: me.id,
    medicationId: "demo-med-1",
    reminderId: "demo-rem-1",
    scheduledFor: at(d, 8),
    status: d === 3 ? ("skipped" as const) : ("taken" as const),
    loggedAt: at(d, 9),
  }));

  const journal: JournalEntry[] = [
    { days: 9, temp: 36.7, pain: 2, sym: ["headache"], mood: 4, sleep: 7.5, act: 40, note: "Light headache after a long screen day." },
    { days: 7, temp: 36.8, pain: 4, sym: ["headache", "fatigue"], mood: 3, sleep: 6, act: 20, note: "Headache worse in the afternoon." },
    { days: 6, temp: 37.4, pain: 5, sym: ["headache", "sore-throat"], mood: 2, sleep: 5.5, act: 10, note: "Sore throat started." },
    { days: 5, temp: 37.9, pain: 5, sym: ["headache", "sore-throat", "fever"], mood: 2, sleep: 6.5, act: 0 },
    { days: 4, temp: 37.6, pain: 4, sym: ["sore-throat", "fatigue"], mood: 3, sleep: 8, act: 10 },
    { days: 3, temp: 37.1, pain: 3, sym: ["fatigue"], mood: 3, sleep: 8, act: 20 },
    { days: 2, temp: 36.9, pain: 2, sym: ["fatigue"], mood: 4, sleep: 7.5, act: 30, note: "Feeling better." },
    { days: 1, temp: 36.7, pain: 1, sym: [], mood: 4, sleep: 7, act: 45 },
  ].map((e, i) => ({
    id: `demo-j-${i}`,
    profileId: me.id,
    recordedAt: at(e.days, 20),
    temperatureC: e.temp,
    painLevel: e.pain,
    symptoms: e.sym,
    mood: e.mood as JournalEntry["mood"],
    sleepHours: e.sleep,
    activityMinutes: e.act,
    notes: e.note,
  }));
  const childJournal: JournalEntry[] = [
    { id: "demo-jc-1", profileId: child.id, recordedAt: at(3, 19), temperatureC: 37.8, symptoms: ["cough"], painLevel: 1, mood: 3, notes: "Mild cough after school." },
    { id: "demo-jc-2", profileId: child.id, recordedAt: at(2, 19), temperatureC: 37.2, symptoms: ["cough"], painLevel: 0, mood: 4 },
  ];
  s.data.journal = [...journal, ...childJournal];

  const wellness: WellnessEntry[] = [6, 5, 4, 3, 2, 1, 0].map((d, i) => ({
    id: `demo-w-${d}`,
    profileId: me.id,
    date: toISODate(daysAgo(d, now)),
    waterMl: [1500, 1250, 1750, 2000, 1500, 2250, 1000][i] ?? 1500,
    sleepHours: [6, 5.5, 6.5, 8, 8, 7.5, 7][i],
    movementMinutes: [20, 10, 0, 10, 20, 30, 15][i],
    mood: ([3, 2, 2, 3, 3, 4, 4] as const)[i],
    habits: { stretch: i % 2 === 0, outdoors: i > 3, screenBreak: i % 3 !== 0 },
  }));
  s.data.wellness = wellness;

  const assessments: SymptomAssessment[] = [
    {
      id: "demo-as-1",
      profileId: me.id,
      createdAt: at(5, 21),
      input: {
        regions: [{ regionId: "front-neck", sensation: "pain", intensity: 4, painType: "burning", frequency: "constant" }],
        symptoms: ["sore-throat", "fever", "headache"],
        description: "Sore throat and a mild temperature since yesterday.",
        onset: "gradual",
        trend: "same",
        severity: "moderate",
        pattern: "constant",
        durationHours: 30,
        answers: { breathing: "no", temperature: "38-39" },
      },
      risk: "GREEN",
      reasons: ["no-warning-signs"],
      summary: "Demo record: sore throat with mild fever for about a day, no warning signs reported.",
      nextSteps: ["Monitor symptoms for 24–48 hours", "See a doctor if it gets worse or lasts more than a few days"],
      source: "demo",
    },
    {
      id: "demo-as-2",
      profileId: child.id,
      createdAt: at(3, 19),
      input: {
        regions: [],
        symptoms: ["cough", "fever"],
        description: "Cough and slightly raised temperature.",
        onset: "gradual",
        trend: "improving",
        severity: "mild",
        pattern: "intermittent",
        durationHours: 20,
        answers: { breathing: "no" },
      },
      risk: "YELLOW",
      reasons: ["child-fever"],
      summary: "Demo record: child with cough and raised temperature. Professional advice recommended.",
      nextSteps: ["Contact the family doctor or paediatric service for advice"],
      source: "demo",
    },
  ];
  s.data.assessments = assessments;
  return s;
}
