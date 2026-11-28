import type { Medication, MedicationLog, MedicationReminder } from "@/types/health";

export interface ScheduledDose {
  key: string;
  reminder: MedicationReminder;
  medication: Medication;
  time: string; // HH:MM
  scheduledFor: string; // ISO
  log?: MedicationLog;
}

/** Doses scheduled for a given day from the user's own reminders. */
export function dosesForDay(reminders: MedicationReminder[], meds: Medication[], logs: MedicationLog[], day: Date): ScheduledDose[] {
  const out: ScheduledDose[] = [];
  const weekday = day.getDay();
  const dayStr = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
  for (const r of reminders) {
    if (!r.enabled) continue;
    if (r.days.length > 0 && !r.days.includes(weekday)) continue;
    const med = meds.find((m) => m.id === r.medicationId);
    if (!med || !med.active) continue;
    if (med.startDate > dayStr || (med.endDate && med.endDate < dayStr)) continue;
    for (const time of r.times) {
      const [h, m] = time.split(":").map(Number);
      const at = new Date(day);
      at.setHours(h ?? 0, m ?? 0, 0, 0);
      const scheduledFor = at.toISOString();
      const log = logs.find((l) => l.reminderId === r.id && Math.abs(new Date(l.scheduledFor).getTime() - at.getTime()) < 60_000);
      out.push({ key: `${r.id}-${time}`, reminder: r, medication: med, time, scheduledFor, log });
    }
  }
  return out.sort((a, b) => a.time.localeCompare(b.time));
}
