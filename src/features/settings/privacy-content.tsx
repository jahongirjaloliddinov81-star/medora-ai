"use client";

import { Brain, Database, Eye, LineChart, Timer } from "lucide-react";
import { useI18n } from "@/lib/localization/i18n";

/** Plain-language explanation of what MEDORA stores and why. Shared by Settings and /privacy. */
export function PrivacyExplainer() {
  const { t } = useI18n();
  const items = [
    { k: "what", icon: Database },
    { k: "why", icon: Eye },
    { k: "ai", icon: Brain },
    { k: "retention", icon: Timer },
    { k: "analytics", icon: LineChart },
  ];
  return (
    <div className="grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-line bg-line md:grid-cols-2">
      {items.map(({ k, icon: Icon }) => (
        <section key={k} className="bg-surface p-5">
          <h3 className="flex items-center gap-2 text-[15px] font-semibold">
            <Icon className="size-4 text-primary" aria-hidden /> {t(`privacy.${k}.title`)}
          </h3>
          <p className="mt-2 text-[14px] leading-relaxed text-text-2">{t(`privacy.${k}.body`)}</p>
        </section>
      ))}
    </div>
  );
}
