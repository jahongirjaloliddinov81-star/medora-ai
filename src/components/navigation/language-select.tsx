"use client";

import { Globe } from "lucide-react";
import { LOCALES, useI18n } from "@/lib/localization/i18n";
import { getStore } from "@/lib/database/client";
import type { Locale } from "@/types/health";
import { cn } from "@/lib/utils/cn";

export function LanguageSelect({ className, compact }: { className?: string; compact?: boolean }) {
  const { locale, t } = useI18n();
  return (
    <label className={cn("relative inline-flex items-center", className)}>
      <span className="sr-only">{t("common.language")}</span>
      <Globe className="pointer-events-none absolute left-2.5 size-4 text-text-3" aria-hidden />
      <select
        value={locale}
        onChange={(e) => getStore().updatePreferences({ locale: e.target.value as Locale })}
        className="h-9 appearance-none rounded-xl border border-line bg-surface/70 pr-3 pl-8 text-[13px] font-medium text-text-2 transition-colors hover:border-line-strong hover:text-text focus:outline-none"
      >
        {LOCALES.map((l) => (
          <option key={l.code} value={l.code}>
            {compact ? l.short : l.label}
          </option>
        ))}
      </select>
    </label>
  );
}
