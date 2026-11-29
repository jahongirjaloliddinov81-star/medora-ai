"use client";

import { Trash2 } from "lucide-react";
import type { PainType, RegionDetail, Sensation } from "@/types/health";
import { PAIN_TYPES, SENSATIONS } from "@/config/symptoms";
import { useI18n } from "@/lib/localization/i18n";
import { ChipToggle, Field, Input, Segmented, Slider, Textarea, Button } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { structureLabel } from "@/lib/anatomy/catalog";

export function RegionDetailPanel({ detail, onChange, onRemove }: { detail: RegionDetail; onChange: (patch: Partial<RegionDetail>) => void; onRemove: () => void }) {
  const { t } = useI18n();
  const id = `rd-${detail.regionId}`;
  const showPainType = detail.sensation === "pain" || detail.sensation === "discomfort" || detail.sensation === "other";
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[17px] font-semibold">{t("anatomy.detailsFor", { region: t(`regions.${detail.regionId}`) })}</h3>
        <Button variant="ghost" size="sm" leftIcon={<Trash2 className="size-3.5" />} onClick={onRemove}>
          {t("anatomy.removeRegion")}
        </Button>
      </div>
      {detail.structures && detail.structures.length > 0 && (
        <div className="-mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[12px] text-text-3">{t("anatomy.structures")}:</span>
          {detail.structures.map((k) => (
            <span key={k} className="rounded-full border border-primary/25 bg-primary/[0.07] px-2.5 py-0.5 text-[12px] text-primary">
              {structureLabel(k)}
            </span>
          ))}
        </div>
      )}

      <Field label={t("anatomy.sensation")}>
        <div className="flex flex-wrap gap-2">
          {SENSATIONS.map((s) => (
            <ChipToggle key={s} selected={detail.sensation === s} onClick={() => onChange({ sensation: s as Sensation })}>
              {t(`anatomy.sensations.${s}`)}
            </ChipToggle>
          ))}
        </div>
      </Field>

      <Field label={t("anatomy.intensity")} htmlFor={`${id}-int`}>
        <div className="flex items-center gap-4">
          <Slider id={`${id}-int`} min={1} max={10} value={detail.intensity} onChange={(v) => onChange({ intensity: v })} label={t("anatomy.intensity")} valueLabel={t("anatomy.intensityValue", { value: detail.intensity })} tone="intensity" />
          <span className={cn("w-14 text-right font-mono text-[15px] font-semibold", detail.intensity >= 8 ? "text-emergency" : detail.intensity >= 5 ? "text-warning" : "text-primary")}>{detail.intensity}/10</span>
        </div>
      </Field>

      {showPainType && (
        <Field label={t("anatomy.painType")}>
          <div className="flex flex-wrap gap-2">
            {PAIN_TYPES.map((p) => (
              <ChipToggle key={p} selected={detail.painType === p} onClick={() => onChange({ painType: detail.painType === p ? undefined : (p as PainType) })}>
                {t(`anatomy.painTypes.${p}`)}
              </ChipToggle>
            ))}
          </div>
        </Field>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("anatomy.duration")} htmlFor={`${id}-dur`} optional optionalLabel={t("common.optional")}>
          <Input id={`${id}-dur`} value={detail.duration ?? ""} placeholder={t("anatomy.durationPlaceholder")} onChange={(e) => onChange({ duration: e.target.value })} maxLength={120} />
        </Field>
        <Field label={t("anatomy.timeOfDay")} htmlFor={`${id}-tod`} optional optionalLabel={t("common.optional")}>
          <Input id={`${id}-tod`} value={detail.timeOfDay ?? ""} placeholder={t("anatomy.timeOfDayPlaceholder")} onChange={(e) => onChange({ timeOfDay: e.target.value })} maxLength={60} />
        </Field>
      </div>

      <Field label={t("anatomy.frequency")}>
        <Segmented<"constant" | "intermittent" | "once">
          size="sm"
          label={t("anatomy.frequency")}
          value={detail.frequency}
          onChange={(v) => onChange({ frequency: v })}
          options={(["constant", "intermittent", "once"] as const).map((f) => ({ value: f, label: t(`anatomy.frequencies.${f}`) }))}
        />
      </Field>

      <Field label={t("anatomy.trigger")} htmlFor={`${id}-trig`} optional optionalLabel={t("common.optional")}>
        <Input id={`${id}-trig`} value={detail.trigger ?? ""} placeholder={t("anatomy.triggerPlaceholder")} onChange={(e) => onChange({ trigger: e.target.value })} maxLength={300} />
      </Field>
      <Field label={t("anatomy.notes")} htmlFor={`${id}-notes`} optional optionalLabel={t("common.optional")}>
        <Textarea id={`${id}-notes`} value={detail.notes ?? ""} onChange={(e) => onChange({ notes: e.target.value })} maxLength={1000} className="min-h-[72px]" />
      </Field>
    </div>
  );
}
