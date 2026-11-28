"use client";

import { OctagonAlert, ShieldAlert, ShieldCheck } from "lucide-react";
import type { RiskLevel } from "@/types/health";
import { useI18n } from "@/lib/localization/i18n";
import { cn } from "@/lib/utils/cn";
import { Badge } from "./primitives";

export const RISK_TONE = { GREEN: "success", YELLOW: "warning", RED: "danger" } as const;
export const RISK_ICON = { GREEN: ShieldCheck, YELLOW: ShieldAlert, RED: OctagonAlert } as const;

export function RiskBadge({ level, className }: { level: RiskLevel; className?: string }) {
  const { t } = useI18n();
  const Icon = RISK_ICON[level];
  return (
    <Badge tone={RISK_TONE[level]} className={className}>
      <Icon className="size-3" aria-hidden />
      {t(`risk.${level}`)}
    </Badge>
  );
}

export function RiskPanel({ level, uncertain, className, children }: { level: RiskLevel; uncertain?: boolean; className?: string; children?: React.ReactNode }) {
  const { t } = useI18n();
  const Icon = RISK_ICON[level];
  const c = {
    GREEN: "border-success/30 bg-success/[0.06]",
    YELLOW: "border-warning/35 bg-warning/[0.07]",
    RED: "border-emergency/45 bg-emergency/[0.09]",
  }[level];
  const ic = { GREEN: "text-success", YELLOW: "text-warning", RED: "text-emergency" }[level];
  return (
    <div className={cn("rounded-[var(--radius-lg)] border p-5", c, className)}>
      <div className="flex items-start gap-4">
        <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-2xl border border-current/20 bg-bg/40", ic)}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className={cn("text-[18px] font-semibold", ic)}>{t(`risk.${level}`)}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-text-2">{t(`risk.${level}_desc`)}</p>
          {uncertain && <p className="mt-2 text-[13px] text-text-3">{t("risk.uncertain")}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}

export function DemoBadge({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <Badge tone="violet" dot>
      {label ?? t("common.demo")}
    </Badge>
  );
}
