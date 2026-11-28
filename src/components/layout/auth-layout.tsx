"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { LanguageSelect } from "@/components/navigation/language-select";
import { BodyMap2D } from "@/components/anatomy/body-map-2d";
import { useI18n } from "@/lib/localization/i18n";

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="relative flex flex-col px-5 py-6 md:px-12">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="MEDORA AI">
            <Logo />
          </Link>
          <LanguageSelect compact />
        </div>
        <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-12">
          <h1 className="text-[30px] leading-tight font-semibold">{title}</h1>
          {subtitle && <p className="mt-2 text-[15px] text-text-2">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-[14px] text-text-2">{footer}</div>}
        </main>
        <p className="text-[12px] leading-relaxed text-text-3">{t("auth.agree")}</p>
      </div>
      <aside className="relative hidden overflow-hidden border-l border-line bg-surface/50 lg:block" aria-hidden>
        <div className="bg-grid absolute inset-0" />
        <div className="absolute top-1/4 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
        <div className="relative flex h-full flex-col items-center justify-center p-12">
          <div className="h-[460px]">
            <BodyMap2D view="front" decorative className="drop-shadow-[0_0_40px_rgba(83,216,232,0.25)]" />
          </div>
          <div className="surface-glass mt-8 flex items-center gap-3 rounded-2xl border border-line px-4 py-3">
            <ShieldCheck className="size-5 text-success" />
            <p className="text-[14px] text-text-2">{t("landing.hero.trust1")}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
