"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { JournalEntry, UnitSystem } from "@/types/health";
import { SYMPTOM_IDS } from "@/config/symptoms";
import { useI18n } from "@/lib/localization/i18n";
import { Alert, Button, ChipToggle, Field, Input, Slider, Textarea } from "@/components/ui";
import { cToF, fToC } from "@/lib/utils/units";
import { toISODate } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";

const optionalNumber = (min: number, max: number) =>
  z
    .string()
    .optional()
    .refine((v) => !v || (!Number.isNaN(Number(v)) && Number(v) >= min && Number(v) <= max));

export function journalSchema(units: UnitSystem) {
  return z.object({
    date: z.string().min(1),
    time: z.string().regex(/^\d{2}:\d{2}$/),
    temperature: units === "imperial" ? optionalNumber(86, 113) : optionalNumber(30, 45),
    pain: z.number().int().min(0).max(10).nullable(),
    symptoms: z.array(z.string()),
    mood: z.number().int().min(1).max(5).nullable(),
    sleep: optionalNumber(0, 24),
    activity: optionalNumber(0, 1440),
    notes: z.string().max(4000).optional(),
  });
}
export type JournalFormValues = z.infer<ReturnType<typeof journalSchema>>;

export function JournalForm({ entry, units, onSubmit, onCancel }: { entry?: JournalEntry; units: UnitSystem; onSubmit: (v: Omit<JournalEntry, "id" | "profileId">) => void; onCancel: () => void }) {
  const { t } = useI18n();
  const now = new Date();
  const recorded = entry ? new Date(entry.recordedAt) : now;
  const form = useForm<JournalFormValues>({
    resolver: zodResolver(journalSchema(units)),
    defaultValues: {
      date: toISODate(recorded),
      time: `${String(recorded.getHours()).padStart(2, "0")}:${String(recorded.getMinutes()).padStart(2, "0")}`,
      temperature: entry?.temperatureC !== undefined ? String(units === "imperial" ? cToF(entry.temperatureC) : entry.temperatureC) : "",
      pain: entry?.painLevel ?? null,
      symptoms: entry?.symptoms ?? [],
      mood: entry?.mood ?? null,
      sleep: entry?.sleepHours !== undefined ? String(entry.sleepHours) : "",
      activity: entry?.activityMinutes !== undefined ? String(entry.activityMinutes) : "",
      notes: entry?.notes ?? "",
    },
  });
  const { errors } = form.formState;
  const tempRaw = form.watch("temperature");
  const tempC = tempRaw ? (units === "imperial" ? fToC(Number(tempRaw)) : Number(tempRaw)) : undefined;

  const submit = form.handleSubmit((v) => {
    const [h, m] = v.time.split(":").map(Number);
    const d = new Date(`${v.date}T00:00:00`);
    d.setHours(h ?? 0, m ?? 0, 0, 0);
    onSubmit({
      recordedAt: d.toISOString(),
      temperatureC: v.temperature ? (units === "imperial" ? fToC(Number(v.temperature)) : Math.round(Number(v.temperature) * 10) / 10) : undefined,
      painLevel: v.pain ?? undefined,
      symptoms: v.symptoms,
      mood: (v.mood ?? undefined) as JournalEntry["mood"],
      sleepHours: v.sleep ? Number(v.sleep) : undefined,
      activityMinutes: v.activity ? Math.round(Number(v.activity)) : undefined,
      notes: v.notes?.trim() || undefined,
    });
  });

  return (
    <form id="journal-form" onSubmit={submit} noValidate className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <Field label={t("journal.date")} htmlFor="j-date">
          <Input id="j-date" type="date" max={toISODate(now)} {...form.register("date")} />
        </Field>
        <Field label={t("journal.time")} htmlFor="j-time">
          <Input id="j-time" type="time" {...form.register("time")} />
        </Field>
      </div>
      <Field
        label={`${t("journal.temperature")} (${units === "imperial" ? "°F" : "°C"})`}
        htmlFor="j-temp"
        optional
        optionalLabel={t("common.optional")}
        error={errors.temperature && (units === "imperial" ? t("journal.validation.tempF") : t("journal.validation.temp"))}
      >
        <Input id="j-temp" inputMode="decimal" placeholder={units === "imperial" ? "98.6" : "36.6"} aria-invalid={!!errors.temperature} {...form.register("temperature")} />
      </Field>
      {tempC !== undefined && tempC >= 40 && !errors.temperature && <Alert tone="warning">{t("journal.tempWarn")}</Alert>}

      <Controller
        control={form.control}
        name="pain"
        render={({ field }) => (
          <Field label={t("journal.pain")} optional optionalLabel={t("common.optional")}>
            <div className="flex items-center gap-4">
              <Slider min={0} max={10} value={field.value ?? 0} onChange={(v) => field.onChange(v)} label={t("journal.pain")} tone="intensity" valueLabel={`${field.value ?? 0}/10`} />
              <span className="w-12 text-right font-mono text-[14px]">{field.value ?? "—"}</span>
              {field.value !== null && (
                <button type="button" className="text-[12px] text-text-3 hover:text-text" onClick={() => field.onChange(null)}>
                  {t("common.clear")}
                </button>
              )}
            </div>
          </Field>
        )}
      />

      <Controller
        control={form.control}
        name="symptoms"
        render={({ field }) => (
          <Field label={t("journal.symptoms")} optional optionalLabel={t("common.optional")}>
            <div className="flex flex-wrap gap-2">
              {SYMPTOM_IDS.filter((s) => s !== "other").map((s) => (
                <ChipToggle key={s} selected={field.value.includes(s)} onClick={() => field.onChange(field.value.includes(s) ? field.value.filter((x) => x !== s) : [...field.value, s])}>
                  {t(`symptoms.${s}`)}
                </ChipToggle>
              ))}
            </div>
          </Field>
        )}
      />

      <Controller
        control={form.control}
        name="mood"
        render={({ field }) => (
          <Field label={t("journal.mood")} optional optionalLabel={t("common.optional")}>
            <div role="radiogroup" aria-label={t("journal.mood")} className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={field.value === m}
                  onClick={() => field.onChange(field.value === m ? null : m)}
                  className={cn("rounded-xl border px-1 py-2.5 text-[12px] transition-colors", field.value === m ? "border-primary/50 bg-primary/12 text-primary" : "border-line text-text-2 hover:border-line-strong")}
                >
                  <span className="mx-auto mb-1 block h-1.5 w-6 rounded-full" style={{ background: ["#FF5266", "#FFBF69", "#A3AEC0", "#53D8E8", "#39C99B"][m - 1] }} aria-hidden />
                  {t(`journal.moods.${m}`)}
                </button>
              ))}
            </div>
          </Field>
        )}
      />

      <div className="grid grid-cols-2 gap-4">
        <Field label={t("journal.sleep")} htmlFor="j-sleep" optional optionalLabel={t("common.optional")} error={errors.sleep && t("journal.validation.sleep")}>
          <Input id="j-sleep" inputMode="decimal" aria-invalid={!!errors.sleep} {...form.register("sleep")} />
        </Field>
        <Field label={t("journal.activity")} htmlFor="j-act" optional optionalLabel={t("common.optional")} error={errors.activity && t("journal.validation.activity")}>
          <Input id="j-act" inputMode="numeric" aria-invalid={!!errors.activity} {...form.register("activity")} />
        </Field>
      </div>
      <Field label={t("journal.notes")} htmlFor="j-notes" optional optionalLabel={t("common.optional")}>
        <Textarea id="j-notes" placeholder={t("journal.notesPlaceholder")} maxLength={4000} {...form.register("notes")} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          {t("common.cancel")}
        </Button>
        <Button type="submit">{t("common.save")}</Button>
      </div>
    </form>
  );
}
