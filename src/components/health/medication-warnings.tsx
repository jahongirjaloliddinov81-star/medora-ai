"use client";

import type { MedicationWarning } from "@/lib/medical-safety";
import { useI18n } from "@/lib/localization/i18n";
import { Alert } from "@/components/ui";

export function MedicationWarnings({ warnings }: { warnings: MedicationWarning[] }) {
  const { t } = useI18n();
  const important = warnings.filter((w) => w.severity !== "info");
  const info = warnings.filter((w) => w.severity === "info");
  return (
    <div className="space-y-2" aria-label={t("medications.warnings.title")}>
      {important.map((w, i) => (
        <Alert key={`${w.kind}-${i}`} tone={w.severity === "high" ? "danger" : "warning"}>
          {t(`medications.warnings.${w.kind}`, { subject: w.subject ?? "", related: w.relatedMedication ?? "" })}
        </Alert>
      ))}
      {info.length > 0 && (
        <ul className="space-y-1 pl-1 text-[12px] text-text-3">
          {info.map((w, i) => (
            <li key={`${w.kind}-${i}`}>• {t(`medications.warnings.${w.kind}`)}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
