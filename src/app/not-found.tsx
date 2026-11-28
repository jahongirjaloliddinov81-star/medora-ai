"use client";

import { Compass } from "lucide-react";
import { LinkButton } from "@/components/ui";
import { Logo } from "@/components/brand/logo";
import { useI18n } from "@/lib/localization/i18n";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 text-center">
      <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden />
      <Logo className="relative mb-12" />
      <Compass className="relative size-10 text-primary" aria-hidden />
      <h1 className="relative mt-6 text-[32px] font-semibold">{t("errors.notFound")}</h1>
      <p className="relative mt-2 max-w-md text-[15px] text-text-2">{t("errors.notFoundBody")}</p>
      <div className="relative mt-8 flex gap-2">
        <LinkButton href="/dashboard">{t("errors.goHome")}</LinkButton>
        <LinkButton href="/emergency" variant="outline">
          {t("nav.emergency")}
        </LinkButton>
      </div>
    </main>
  );
}
