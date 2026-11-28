"use client";

import { useState } from "react";
import Link from "next/link";
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip as RTooltip } from "recharts";
import { ArrowRight, Check, Eye, FileDown, Globe2, Lock, Pill, ShieldAlert, Siren, Users } from "lucide-react";
import { useI18n } from "@/lib/localization/i18n";
import { BodyMap2D } from "@/components/anatomy/body-map-2d";
import { COUNTRY_LIST } from "@/config/countries";
import { LinkButton } from "@/components/ui";
import { Logo } from "@/components/brand/logo";
import { useSnapshot } from "@/lib/database/client";
import { Eyebrow, Reveal } from "./sections";
import { cn } from "@/lib/utils/cn";

export function AnatomyPreview() {
  const { t } = useI18n();
  const [selected, setSelected] = useState<string[]>(["left-temple"]);
  const [view, setView] = useState<"front" | "back">("front");
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  return (
    <section className="py-20 md:py-28">
      <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-4 md:px-8 lg:grid-cols-2">
        <Reveal className="order-2 lg:order-1">
          <div className="relative mx-auto flex h-[520px] max-w-[420px] items-center justify-center rounded-[var(--radius-xl)] border border-line bg-surface/50 p-6">
            <div className="bg-grid absolute inset-0 rounded-[var(--radius-xl)] opacity-60" aria-hidden />
            <div className="absolute top-4 left-4 z-10 inline-flex rounded-xl border border-line bg-bg/70 p-1 text-[12px]">
              {(["front", "back"] as const).map((v) => (
                <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn("rounded-lg px-3 py-1", view === v ? "bg-surface-3 text-text" : "text-text-3")}>
                  {t(`anatomy.${v}`)}
                </button>
              ))}
            </div>
            <BodyMap2D view={view} selected={selected} onToggle={toggle} labelFor={(id) => t(`regions.${id}`)} className="relative max-h-full" />
            <div className="absolute right-4 bottom-4 left-4 z-10 flex flex-wrap gap-1.5">
              {selected.map((id) => (
                <span key={id} className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[12px] text-primary">
                  {t(`regions.${id}`)}
                </span>
              ))}
            </div>
          </div>
        </Reveal>
        <Reveal className="order-1 lg:order-2">
          <Eyebrow>{t("landing.anatomy.eyebrow")}</Eyebrow>
          <h2 className="text-[32px] leading-[1.1] font-semibold md:text-[44px]">{t("landing.anatomy.title")}</h2>
          <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-text-2">{t("landing.anatomy.body")}</p>
          <ul className="mt-8 space-y-3">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex items-center gap-3 text-[15px] text-text">
                <span className="flex size-6 items-center justify-center rounded-full bg-primary/12 text-primary">
                  <Check className="size-3.5" aria-hidden />
                </span>
                {t(`landing.anatomy.bullets.${i}`)}
              </li>
            ))}
          </ul>
          <LinkButton href="/symptoms" size="lg" variant="secondary" className="mt-10" rightIcon={<ArrowRight className="size-4" />}>
            {t("landing.anatomy.cta")}
          </LinkButton>
        </Reveal>
      </div>
    </section>
  );
}

const DEMO_TEMPS = [
  { d: "Mon", v: 36.8 },
  { d: "Tue", v: 37.4 },
  { d: "Wed", v: 37.9 },
  { d: "Thu", v: 37.6 },
  { d: "Fri", v: 37.1 },
  { d: "Sat", v: 36.9 },
  { d: "Sun", v: 36.7 },
];

export function TrackingPreview() {
  const { t } = useI18n();
  return (
    <section className="relative overflow-hidden border-y border-line bg-surface/30 py-20 md:py-28">
      <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-4 md:px-8 lg:grid-cols-[1fr_1.2fr]">
        <Reveal>
          <Eyebrow>{t("landing.tracking.eyebrow")}</Eyebrow>
          <h2 className="text-[32px] leading-[1.1] font-semibold md:text-[44px]">{t("landing.tracking.title")}</h2>
          <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-text-2">{t("landing.tracking.body")}</p>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="rounded-[var(--radius-xl)] border border-line bg-bg/70 p-5 shadow-card md:p-7">
            <div className="flex items-center justify-between">
              <p className="text-[13px] text-text-2">{t("landing.tracking.chartLabel")}</p>
              <span className="rounded-full border border-violet/30 bg-violet/10 px-2 py-0.5 text-[11px] text-[#b3aeff]">{t("common.demoData")}</span>
            </div>
            <div className="mt-4 h-56" role="img" aria-label={t("landing.tracking.chartLabel")}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={DEMO_TEMPS} margin={{ top: 10, right: 6, bottom: 0, left: -18 }}>
                  <defs>
                    <linearGradient id="lt" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#53D8E8" stopOpacity={0.35} />
                      <stop offset="1" stopColor="#53D8E8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="d" tick={{ fill: "#6f7b8f", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[36, 38.5]} tick={{ fill: "#6f7b8f", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <RTooltip contentStyle={{ background: "#1B2535", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, color: "#F4F7FC" }} formatter={(v) => [`${v} °C`, ""]} />
                  <Area type="monotone" dataKey="v" stroke="#53D8E8" strokeWidth={2.2} fill="url(#lt)" dot={{ r: 3, fill: "#080B12", stroke: "#53D8E8", strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-line bg-surface/80 p-4">
              <span className="mt-0.5 size-2 shrink-0 rounded-full bg-success" aria-hidden />
              <p className="text-[14px] text-text">{t("landing.tracking.insight")}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function SafetySection() {
  const { t } = useI18n();
  return (
    <section id="safety" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto max-w-[1240px] px-4 md:px-8">
        <div className="grid gap-6 lg:grid-cols-5">
          <Reveal className="lg:col-span-3">
            <div className="h-full rounded-[var(--radius-xl)] border border-line bg-surface p-6 md:p-10">
              <Eyebrow>{t("landing.meds.eyebrow")}</Eyebrow>
              <h2 className="text-[30px] leading-[1.1] font-semibold md:text-[40px]">{t("landing.meds.title")}</h2>
              <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-text-2">{t("landing.meds.body")}</p>
              <div className="mt-8 grid gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-warning/30 bg-warning/[0.06] p-4">
                  <p className="flex items-center gap-2 text-[14px] font-semibold text-warning">
                    <ShieldAlert className="size-4" aria-hidden /> {t("landing.meds.warn")}
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-text-2">{t("landing.meds.warnBody")}</p>
                </div>
                <div className="rounded-xl border border-line bg-bg/60 p-4">
                  <p className="flex items-center gap-2 text-[14px] font-semibold text-text">
                    <Pill className="size-4 text-primary" aria-hidden /> {t("medicines.title")}
                  </p>
                  <div className="mt-3 space-y-2 text-[12px]">
                    <p className="flex items-center gap-2 text-success">
                      <Check className="size-3.5" aria-hidden /> {t("landing.meds.verified")}
                    </p>
                    <p className="flex items-center gap-2 text-text-3">
                      <Eye className="size-3.5" aria-hidden /> {t("landing.meds.unverified")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
          <Reveal className="lg:col-span-2" delay={0.1}>
            <div className="relative h-full overflow-hidden rounded-[var(--radius-xl)] border-2 border-emergency/50 bg-[#1a0a10] p-6 md:p-8">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-emergency/20 to-transparent" aria-hidden />
              <span className="relative inline-flex items-center gap-2 rounded-full bg-emergency px-2.5 py-1 text-[11px] font-bold tracking-[0.12em] text-white uppercase">
                <Siren className="size-3.5" aria-hidden /> {t("nav.emergency")}
              </span>
              <p className="relative mt-5 text-[24px] leading-tight font-bold text-white">{t("emergency.title")}</p>
              <p className="relative mt-3 text-[14px] leading-relaxed text-[#ffd6db]">{t("landing.how.steps.s2.body")}</p>
              <div className="relative mt-6 flex h-14 items-center justify-center rounded-xl bg-emergency text-[18px] font-bold text-white">{t("emergency.call", { number: "103" })}</div>
              <p className="relative mt-2 text-center text-[11px] text-[#ffb3bc]">{t("emergency.callNote")}</p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function GlobalSection() {
  const { t, locale } = useI18n();
  return (
    <section className="border-y border-line bg-surface/30 py-20 md:py-28">
      <div className="mx-auto max-w-[1240px] px-4 md:px-8">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
          <Reveal>
            <Eyebrow>{t("landing.global.eyebrow")}</Eyebrow>
            <h2 className="text-[32px] leading-[1.1] font-semibold md:text-[44px]">{t("landing.global.title")}</h2>
            <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-text-2">{t("landing.global.body")}</p>
            <Globe2 className="mt-10 size-10 text-primary/60" aria-hidden />
          </Reveal>
          <Reveal delay={0.1}>
            <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-lg)] border border-line bg-bg/60">
              {COUNTRY_LIST.map((c) => (
                <li key={c.code} className="flex items-center gap-4 px-5 py-4">
                  <span className="w-9 font-mono text-[13px] text-text-3">{c.code}</span>
                  <span className="flex-1 text-[15px] text-text">{c.name[locale]}</span>
                  <span className="text-[12px] text-text-3">{t(`emergency.service.${c.primaryEmergency.service}`)}</span>
                  <span className="min-w-12 rounded-lg border border-emergency/30 bg-emergency/10 px-2.5 py-1 text-center font-mono text-[14px] font-semibold text-[#ff8593]">{c.primaryEmergency.number}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function TrustSection() {
  const { t } = useI18n();
  const items = [
    { k: "i1", icon: Lock },
    { k: "i2", icon: Users },
    { k: "i3", icon: FileDown },
    { k: "i4", icon: Eye },
  ];
  return (
    <section id="privacy" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto max-w-[1240px] px-4 md:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <Eyebrow>{t("landing.trust.eyebrow")}</Eyebrow>
          <h2 className="text-[32px] leading-[1.1] font-semibold md:text-[44px]">{t("landing.trust.title")}</h2>
        </Reveal>
        <div className="mt-14 grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
          {items.map((it, i) => {
            const Icon = it.icon;
            return (
              <Reveal key={it.k} delay={i * 0.08}>
                <Icon className="size-6 text-primary" aria-hidden />
                <h3 className="mt-4 text-[17px] font-semibold">{t(`landing.trust.items.${it.k}.title`)}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-text-2">{t(`landing.trust.items.${it.k}.body`)}</p>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  const { t } = useI18n();
  const snap = useSnapshot();
  return (
    <section className="px-4 pb-20 md:px-8 md:pb-28">
      <Reveal>
        <div className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[var(--radius-xl)] border border-primary/20 bg-surface px-6 py-16 text-center md:py-24">
          <div className="bg-grid absolute inset-0 opacity-70" aria-hidden />
          <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[640px] -translate-x-1/2 rounded-full bg-primary/15 blur-[100px]" aria-hidden />
          <h2 className="relative mx-auto max-w-2xl text-[32px] leading-[1.1] font-semibold md:text-[48px]">{t("landing.cta.title")}</h2>
          <p className="relative mt-5 text-[17px] text-text-2">{t("landing.cta.body")}</p>
          <div className="relative mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <LinkButton href={snap.preferences.onboarded ? "/dashboard" : "/onboarding"} size="xl" rightIcon={<ArrowRight className="size-5" />}>
              {t("landing.cta.primary")}
            </LinkButton>
            <LinkButton href="/signup" size="xl" variant="outline">
              {t("landing.cta.secondary")}
            </LinkButton>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function LandingFooter() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-line py-14">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-4 md:grid-cols-[1.4fr_1fr_1fr] md:px-8">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-text-3">{t("landing.footer.disclaimer")}</p>
        </div>
        <nav aria-label={t("landing.footer.product")}>
          <p className="text-[12px] font-medium tracking-[0.12em] text-text-3 uppercase">{t("landing.footer.product")}</p>
          <ul className="mt-4 space-y-2.5 text-[14px] text-text-2">
            <li><Link href="/symptoms" className="hover:text-text">{t("nav.symptoms")}</Link></li>
            <li><Link href="/assistant" className="hover:text-text">{t("nav.assistant")}</Link></li>
            <li><Link href="/medicines" className="hover:text-text">{t("nav.medicines")}</Link></li>
            <li><Link href="/learn" className="hover:text-text">{t("nav.learn")}</Link></li>
          </ul>
        </nav>
        <nav aria-label={t("landing.footer.company")}>
          <p className="text-[12px] font-medium tracking-[0.12em] text-text-3 uppercase">{t("landing.footer.company")}</p>
          <ul className="mt-4 space-y-2.5 text-[14px] text-text-2">
            <li><Link href="/privacy" className="hover:text-text">{t("nav.privacy")}</Link></li>
            <li><Link href="/emergency" className="hover:text-text">{t("nav.emergency")}</Link></li>
            <li><Link href="/login" className="hover:text-text">{t("nav.signIn")}</Link></li>
          </ul>
        </nav>
      </div>
      <p className="mx-auto mt-12 max-w-[1240px] px-4 text-[12px] text-text-3 md:px-8">© MEDORA AI. {t("landing.footer.rights")}</p>
    </footer>
  );
}
