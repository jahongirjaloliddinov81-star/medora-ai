import type { Allergy, DoctorReport, FamilyProfile, JournalEntry, Medication, SymptomAssessment } from "@/types/health";
import { ageFromBirthDate } from "@/lib/utils/date";

/** Everything a report can show, already filtered by the sections the user chose. */
export interface ReportData {
  title: string;
  createdAt: string;
  mainConcern: string;
  profile?: { name: string; age?: number; sex: FamilyProfile["sex"]; pregnant?: boolean };
  allergies?: Allergy[];
  medications?: Medication[];
  conditions?: { list: string[]; history?: string };
  assessments?: SymptomAssessment[];
  temperatures?: { at: string; c: number }[];
  journal?: JournalEntry[];
  questions: string[];
  notes?: string;
  aiOverview?: string;
}

export function buildReportData(
  report: Pick<DoctorReport, "title" | "createdAt" | "mainConcern" | "includeSections" | "assessmentIds" | "questionsForDoctor" | "notes" | "aiOverview">,
  src: { profile?: FamilyProfile; allergies: Allergy[]; medications: Medication[]; assessments: SymptomAssessment[]; journal: JournalEntry[] },
): ReportData {
  const has = (s: DoctorReport["includeSections"][number]) => report.includeSections.includes(s);
  const chrono = [...src.journal].sort((a, b) => a.recordedAt.localeCompare(b.recordedAt)).slice(-30);
  return {
    title: report.title,
    createdAt: report.createdAt,
    mainConcern: report.mainConcern,
    profile: has("profile") && src.profile ? { name: src.profile.name, age: ageFromBirthDate(src.profile.birthDate), sex: src.profile.sex, pregnant: src.profile.pregnant } : undefined,
    allergies: has("allergies") ? src.allergies : undefined,
    medications: has("medications") ? src.medications.filter((m) => m.active) : undefined,
    conditions: has("conditions") && src.profile ? { list: src.profile.conditions, history: src.profile.history } : undefined,
    assessments: has("assessments") ? src.assessments.filter((a) => report.assessmentIds.includes(a.id)).sort((a, b) => a.createdAt.localeCompare(b.createdAt)) : undefined,
    temperatures: has("temperature") ? chrono.filter((e) => e.temperatureC !== undefined).map((e) => ({ at: e.recordedAt, c: e.temperatureC! })) : undefined,
    journal: has("journal") ? chrono.filter((e) => e.notes || e.symptoms.length) : undefined,
    questions: report.questionsForDoctor,
    notes: report.notes,
    aiOverview: report.aiOverview,
  };
}

/** Plain-text version of the user-reported data (sent to the AI for the optional overview). */
export function reportDataToText(d: ReportData, label: (key: string) => string): string {
  const lines: string[] = [`Main concern: ${d.mainConcern || "-"}`];
  if (d.profile) lines.push(`Age: ${d.profile.age ?? "unknown"}; sex: ${d.profile.sex}${d.profile.pregnant ? "; pregnant" : ""}`);
  if (d.allergies?.length) lines.push(`Allergies: ${d.allergies.map((a) => a.substance).join(", ")}`);
  if (d.medications?.length) lines.push(`Current medications (user-reported): ${d.medications.map((m) => m.name).join(", ")}`);
  if (d.conditions?.list.length) lines.push(`Conditions: ${d.conditions.list.join(", ")}`);
  for (const a of d.assessments ?? []) {
    lines.push(
      `Assessment ${a.createdAt.slice(0, 10)}: regions ${a.input.regions.map((r) => `${label(`regions.${r.regionId}`)} ${r.intensity}/10`).join(", ") || "-"}; symptoms ${a.input.symptoms.join(", ") || "-"}; severity ${a.input.severity}; trend ${a.input.trend}; description: ${a.input.description}`,
    );
  }
  if (d.temperatures?.length) lines.push(`Temperatures: ${d.temperatures.map((t) => `${t.at.slice(0, 10)} ${t.c}°C`).join("; ")}`);
  if (d.journal?.length) lines.push(`Journal notes: ${d.journal.map((j) => `${j.recordedAt.slice(0, 10)} ${j.notes ?? ""} ${j.symptoms.join(",")}`).join(" | ")}`);
  return lines.join("\n").slice(0, 11000);
}
