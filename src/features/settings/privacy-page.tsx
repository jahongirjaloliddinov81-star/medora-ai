"use client";

import { LandingHeader } from "@/components/landing/landing-header";
import { LandingFooter } from "@/components/landing/previews";
import { LinkButton } from "@/components/ui";
import { useI18n } from "@/lib/localization/i18n";
import { PrivacyExplainer } from "./privacy-content";

export function PrivacyPage() {
  const { t } = useI18n();
  return (
    <div className="min-h-dvh">
      <LandingHeader />
      <main className="mx-auto max-w-[1000px] px-4 pt-28 pb-20 md:px-8">
        <p className="mb-3 text-[12px] font-medium tracking-[0.16em] text-primary uppercase">{t("nav.privacy")}</p>
        <h1 className="text-[34px] leading-tight font-semibold md:text-[46px]">{t("privacy.title")}</h1>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-text-2">{t("privacy.intro")}</p>
        <div className="mt-10">
          <PrivacyExplainer />
        </div>
        <div className="mt-10 rounded-[var(--radius-lg)] border border-line bg-surface p-6">
          <h2 className="text-[17px] font-semibold">{t("privacy.controls")}</h2>
          <p className="mt-2 text-[14px] text-text-2">
            {t("privacy.exportBody")} {t("privacy.deleteAllBody")}
          </p>
          <LinkButton href="/settings#privacy" className="mt-4" variant="secondary">
            {t("settings.tabs.privacy")}
          </LinkButton>
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
