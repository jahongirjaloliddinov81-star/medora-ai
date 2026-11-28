"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, X } from "lucide-react";
import type { Medication, MedicationReminder } from "@/types/health";
import { useI18n } from "@/lib/localization/i18n";
import { useActiveProfile, useProfileCollection } from "@/lib/database/client";
import { checkMedication } from "@/lib/medical-safety";
import { ageFromBirthDate, toISODate } from "@/lib/utils/date";
import { Button, Checkbox, Field, Input, Switch, Textarea } from "@/components/ui";
import { MedicationWarnings } from "./medication-warnings";

const schema = z
  .object({
    name: z.string().trim().min(1).max(160),
    ingredients: z.string().max(400),
    doseText: z.string().trim().min(1).max(300),
    instructions: z.string().max(1000).optional(),
    prescribedBy: z.string().max(120).optional(),
    startDate: z.string().min(1),
    endDate: z.string().optional(),
    active: z.boolean(),
  })
  .refine((v) => !v.endDate || v.endDate >= v.startDate, { path: ["endDate"] });
type Values = z.infer<typeof schema>;

export interface MedicationFormResult {
  medication: Omit<Medication, "id" | "profileId" | "createdAt">;
  reminder: { times: string[]; enabled: boolean; notes?: string } | null;
}

export function MedicationForm({ medication, reminder, onSubmit, onCancel }: { medication?: Medication; reminder?: MedicationReminder; onSubmit: (r: MedicationFormResult) => void; onCancel: () => void }) {
  const { t } = useI18n();
  const profile = useActiveProfile();
  const meds = useProfileCollection("medications");
  const allergies = useProfileCollection("allergies");
  const [times, setTimes] = useState<string[]>(reminder?.times ?? []);
  const [timeDraft, setTimeDraft] = useState("08:00");
  const [reminderEnabled, setReminderEnabled] = useState(reminder?.enabled ?? true);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: medication?.name ?? "",
      ingredients: medication?.activeIngredients.join(", ") ?? "",
      doseText: medication?.doseText ?? "",
      instructions: medication?.instructions ?? "",
      prescribedBy: medication?.prescribedBy ?? "",
      startDate: medication?.startDate ?? toISODate(new Date()),
      endDate: medication?.endDate ?? "",
      active: medication?.active ?? true,
    },
  });
  const { errors } = form.formState;
  const name = form.watch("name");
  const ingredientsRaw = form.watch("ingredients");
  const ingredients = ingredientsRaw.split(",").map((s) => s.trim()).filter(Boolean);
  const warnings =
    name.trim().length > 1
      ? checkMedication({ name, activeIngredients: ingredients }, { existing: meds, allergies, ageYears: ageFromBirthDate(profile?.birthDate), pregnant: profile?.pregnant, ignoreId: medication?.id })
      : [];

  const addTime = () => {
    if (/^\d{2}:\d{2}$/.test(timeDraft) && !times.includes(timeDraft)) setTimes([...times, timeDraft].sort().slice(0, 12));
  };

  const submit = form.handleSubmit((v) =>
    onSubmit({
      medication: {
        name: v.name.trim(),
        activeIngredients: ingredients.map((i) => i.toLowerCase()),
        doseText: v.doseText.trim(),
        instructions: v.instructions?.trim() || undefined,
        prescribedBy: v.prescribedBy?.trim() || undefined,
        startDate: v.startDate,
        endDate: v.endDate || undefined,
        active: v.active,
      },
      reminder: times.length ? { times, enabled: reminderEnabled } : null,
    }),
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field label={t("medications.name")} htmlFor="m-name" error={errors.name && t("medications.validation.name")}>
        <Input id="m-name" placeholder={t("medications.namePlaceholder")} aria-invalid={!!errors.name} {...form.register("name")} />
      </Field>
      <Field label={t("medications.ingredients")} htmlFor="m-ing" hint={t("medications.ingredientsHint")}>
        <Input id="m-ing" {...form.register("ingredients")} />
      </Field>
      {warnings.length > 0 && <MedicationWarnings warnings={warnings} />}
      <Field label={t("medications.dose")} htmlFor="m-dose" hint={t("medications.doseHint")} error={errors.doseText && t("medications.validation.dose")}>
        <Input id="m-dose" aria-invalid={!!errors.doseText} {...form.register("doseText")} />
      </Field>
      <Field label={t("medications.instructions")} htmlFor="m-ins" optional optionalLabel={t("common.optional")}>
        <Textarea id="m-ins" className="min-h-[72px]" {...form.register("instructions")} />
      </Field>
      <Field label={t("medications.prescribedBy")} htmlFor="m-by" optional optionalLabel={t("common.optional")}>
        <Input id="m-by" {...form.register("prescribedBy")} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label={t("medications.start")} htmlFor="m-start">
          <Input id="m-start" type="date" {...form.register("startDate")} />
        </Field>
        <Field label={t("medications.end")} htmlFor="m-end" optional optionalLabel={t("common.optional")} error={errors.endDate && t("family.validation.birth")}>
          <Input id="m-end" type="date" {...form.register("endDate")} />
        </Field>
      </div>
      <Checkbox checked={form.watch("active")} onChange={(v) => form.setValue("active", v)} label={t("medications.active")} />

      <fieldset className="space-y-3 rounded-xl border border-line p-4">
        <legend className="px-1 text-[13px] font-medium">{t("medications.reminders")}</legend>
        <div className="flex gap-2">
          <Input type="time" aria-label={t("medications.reminderTimes")} value={timeDraft} onChange={(e) => setTimeDraft(e.target.value)} className="w-36" />
          <Button variant="secondary" leftIcon={<Plus className="size-4" />} onClick={addTime}>
            {t("medications.addTime")}
          </Button>
        </div>
        {times.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {times.map((tm) => (
              <li key={tm} className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 py-1 pr-1.5 pl-3 font-mono text-[13px]">
                {tm}
                <button type="button" aria-label={`${t("common.remove")} ${tm}`} onClick={() => setTimes(times.filter((x) => x !== tm))} className="rounded-full p-0.5 text-text-3 hover:text-text">
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {times.length > 0 && <Switch checked={reminderEnabled} onChange={setReminderEnabled} label={t("medications.enableReminder")} />}
        <p className="text-[12px] text-text-3">{t("medications.missedNote")}</p>
      </fieldset>

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          {t("common.cancel")}
        </Button>
        <Button type="submit">{t("common.save")}</Button>
      </div>
    </form>
  );
}
