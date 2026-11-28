"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, ArrowRight, BookHeart, Check, MapPin, MousePointerClick, PersonStanding, Pill, ShieldCheck, Sparkles, Users, MessageSquareText, ListChecks } from "lucide-react";
import { useI18n } from "@/lib/localization/i18n";
import { BODY_REGIONS } from "@/config/body-regions";
import { cn } from "@/lib/utils/cn";

export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.65, delay, ease: [0.2, 0.7, 0.2, 1] }} className={className}>
      {children}
    </motion.div>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="mb-4 text-[12px] font-medium tracking-[0.16em] text-primary uppercase">{children}</p>;
}

export function Intro() {
  const { t } = useI18n();
  const regionCount = BODY_REGIONS.length;
  const stats = [
    { v: `${regionCount}`, l: t("landing.intro.stat1") },
    { v: "3", l: t("landing.intro.stat2") },
    { v: "100%", l: t("landing.intro.stat3") },
  ];
  return (
    <section className="relative border-y border-line bg-surface/40 py-20 md:py-28">
      <div className="mx-auto grid max-w-[1240px] gap-12 px-4 md:px-8 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
        <Reveal>
          <Eyebrow>{t("landing.intro.eyebrow")}</Eyebrow>
          <h2 className="text-[32px] leading-[1.1] font-semibold md:text-[44px]">{t("landing.intro.title")}</h2>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-text-2">{t("landing.intro.body")}</p>
        </Reveal>
        <div className="grid grid-cols-3 gap-px self-end overflow-hidden rounded-[var(--radius-lg)] border border-line bg-line">
          {stats.map((s, i) => (
            <Reveal key={s.l} delay={i * 0.08} className="bg-bg p-5 md:p-6">
              <p className="text-[34px] font-semibold tracking-tight text-text md:text-[44px]">{s.v}</p>
              <p className="mt-1 text-[13px] leading-snug text-text-2">{s.l}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const FEATURE_KEYS = ["explorer", "assistant", "journal", "medicines", "care", "family"] as const;
const FEATURE_ICONS = { explorer: PersonStanding, assistant: Sparkles, journal: BookHeart, medicines: Pill, care: MapPin, family: Users };

function FeaturePreview({ k }: { k: (typeof FEATURE_KEYS)[number] }) {
  const { t } = useI18n();
  switch (k) {
    case "assistant":
      return (
        <div className="space-y-3">
          <div className="ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-primary/15 px-4 py-2.5 text-[14px] text-text">{t("assistant.suggestions.0")}</div>
          <div className="max-w-[85%] rounded-2xl rounded-bl-md border border-line bg-surface-2 px-4 py-3 text-[14px] text-text-2">
            {t("interview.headache-before.q")}
            <div className="mt-3 flex gap-2">
              {["yes", "no"].map((o) => (
                <span key={o} className="rounded-full border border-line px-3 py-1 text-[12px] text-text">
                  {t(`interview.headache-before.${o}`)}
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 text-[12px] text-text-3">
            <ShieldCheck className="size-3.5 text-success" aria-hidden /> {t("landing.hero.chipSafetyValue")}
          </div>
        </div>
      );
    case "journal":
      return (
        <div>
          <div className="flex h-36 items-end gap-2">
            {[36.8, 37.4, 37.9, 37.6, 37.1, 36.9, 36.7].map((v, i) => (
              <motion.div key={i} initial={{ height: 0 }} animate={{ height: `${(v - 36) * 50}%` }} transition={{ delay: i * 0.05 }} className={cn("flex-1 rounded-t-md", v >= 37.5 ? "bg-warning/70" : "bg-primary/60")} />
            ))}
          </div>
          <p className="mt-4 text-[13px] text-text-2">{t("landing.tracking.insight")}</p>
        </div>
      );
    case "medicines":
      return (
        <div className="space-y-3">
          <div className="rounded-xl border border-warning/30 bg-warning/[0.06] p-3.5">
            <p className="text-[13px] font-semibold text-warning">{t("landing.meds.warn")}</p>
            <p className="mt-1 text-[13px] text-text-2">{t("landing.meds.warnBody")}</p>
          </div>
          <div className="flex flex-wrap gap-2 text-[12px]">
            <span className="rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-success">{t("landing.meds.verified")}</span>
            <span className="rounded-full border border-line px-2.5 py-1 text-text-2">{t("landing.meds.unverified")}</span>
          </div>
        </div>
      );
    case "care":
      return (
        <div className="relative h-44 overflow-hidden rounded-xl border border-line bg-[#0c1320]">
          <div className="bg-grid absolute inset-0 opacity-80" />
          {[
            [30, 40, true],
            [62, 28, false],
            [48, 66, false],
            [74, 58, false],
            [20, 72, false],
          ].map(([x, y, e], i) => (
            <span key={i} className={cn("absolute size-3 -translate-1/2 rounded-full ring-4", e ? "bg-emergency ring-emergency/20" : "bg-primary ring-primary/20")} style={{ left: `${x}%`, top: `${y}%` }} />
          ))}
          <span className="absolute top-1/2 left-1/2 size-4 -translate-1/2 rounded-full border-2 border-white bg-violet" />
        </div>
      );
    case "family":
      return (
        <div className="space-y-2">
          {[
            ["A", "#53D8E8", t("family.relationships.self")],
            ["M", "#8A83FF", t("family.relationships.child")],
            ["R", "#39C99B", t("family.relationships.parent")],
          ].map(([i, c, r], idx) => (
            <div key={idx} className={cn("flex items-center gap-3 rounded-xl border px-3 py-2.5", idx === 0 ? "border-primary/30 bg-primary/[0.05]" : "border-line")}>
              <span className="flex size-8 items-center justify-center rounded-full text-[13px] font-semibold" style={{ color: c, background: `color-mix(in oklab, ${c} 16%, #101622)` }}>
                {i}
              </span>
              <span className="text-[14px] text-text">{r}</span>
              {idx === 0 && <Check className="ml-auto size-4 text-primary" aria-hidden />}
            </div>
          ))}
          <p className="pt-1 text-[12px] text-text-3">{t("family.separationNote")}</p>
        </div>
      );
    default:
      return (
        <div className="grid grid-cols-2 gap-2">
          {["left-temple", "center-chest", "lower-back", "right-knee"].map((r, i) => (
            <div key={r} className={cn("rounded-xl border px-3 py-2.5 text-[13px]", i === 0 ? "border-primary/40 bg-primary/10 text-primary" : "border-line text-text-2")}>
              {t(`regions.${r}`)}
            </div>
          ))}
          <div className="col-span-2 mt-2">
            <div className="flex justify-between text-[12px] text-text-3">
              <span>{t("anatomy.intensity")}</span>
              <span>4 / 10</span>
            </div>
            <div className="mt-1.5 h-2 rounded-full bg-white/10">
              <div className="h-full w-2/5 rounded-full bg-primary" />
            </div>
          </div>
        </div>
      );
  }
}

export function Features() {
  const { t } = useI18n();
  const [active, setActive] = useState<(typeof FEATURE_KEYS)[number]>("explorer");
  return (
    <section id="features" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto max-w-[1240px] px-4 md:px-8">
        <Reveal className="max-w-2xl">
          <Eyebrow>{t("landing.features.eyebrow")}</Eyebrow>
          <h2 className="text-[32px] leading-[1.1] font-semibold md:text-[44px]">{t("landing.features.title")}</h2>
        </Reveal>
        <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <ul className="space-y-1" role="tablist" aria-label={t("landing.features.eyebrow")}>
            {FEATURE_KEYS.map((k) => {
              const Icon = FEATURE_ICONS[k];
              const on = active === k;
              return (
                <li key={k}>
                  <button
                    role="tab"
                    aria-selected={on}
                    type="button"
                    onClick={() => setActive(k)}
                    onMouseEnter={() => setActive(k)}
                    className={cn("flex w-full items-start gap-4 rounded-2xl border px-4 py-4 text-left transition-colors", on ? "border-line bg-surface" : "border-transparent hover:bg-white/[0.02]")}
                  >
                    <span className={cn("mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border transition-colors", on ? "border-primary/30 bg-primary/10 text-primary" : "border-line text-text-3")}>
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span>
                      <span className={cn("block text-[16px] font-medium", on ? "text-text" : "text-text-2")}>{t(`landing.features.items.${k}.title`)}</span>
                      <span className="mt-1 block text-[14px] leading-relaxed text-text-3">{t(`landing.features.items.${k}.body`)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="relative min-h-[360px] overflow-hidden rounded-[var(--radius-xl)] border border-line bg-gradient-to-b from-surface-2 to-surface p-6 md:p-10" role="tabpanel">
            <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-primary/10 blur-3xl" aria-hidden />
            <AnimatePresence mode="wait">
              <motion.div key={active} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.28 }} className="relative">
                <p className="mb-6 text-[13px] font-medium text-text-3">{t(`landing.features.items.${active}.title`)}</p>
                <FeaturePreview k={active} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  const { t } = useI18n();
  const steps = [
    { k: "s1", icon: MousePointerClick },
    { k: "s2", icon: ShieldCheck },
    { k: "s3", icon: MessageSquareText },
    { k: "s4", icon: ListChecks },
  ];
  return (
    <section id="how" className="relative scroll-mt-20 overflow-hidden border-y border-line bg-surface/30 py-20 md:py-28">
      <div className="mx-auto max-w-[1240px] px-4 md:px-8">
        <Reveal className="max-w-2xl">
          <Eyebrow>{t("landing.how.eyebrow")}</Eyebrow>
          <h2 className="text-[32px] leading-[1.1] font-semibold md:text-[44px]">{t("landing.how.title")}</h2>
        </Reveal>
        <ol className="relative mt-14 grid gap-10 md:grid-cols-4 md:gap-6">
          <div className="absolute top-6 right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-primary/0 via-primary/40 to-primary/0 md:block" aria-hidden />
          {steps.map((s, i) => {
            const Icon = s.icon;
            return (
              <Reveal key={s.k} delay={i * 0.1} className="relative">
                <li className="list-none">
                  <div className={cn("relative z-10 flex size-12 items-center justify-center rounded-2xl border bg-bg", i === 1 ? "border-success/40 text-success" : "border-primary/30 text-primary")}>
                    <Icon className="size-5" aria-hidden />
                  </div>
                  <p className="mt-5 font-mono text-[12px] text-text-3">0{i + 1}</p>
                  <h3 className="mt-1 text-[18px] font-semibold">{t(`landing.how.steps.${s.k}.title`)}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-text-2">{t(`landing.how.steps.${s.k}.body`)}</p>
                </li>
              </Reveal>
            );
          })}
        </ol>
        <Reveal className="mt-12">
          <Link href="/symptoms" className="inline-flex items-center gap-2 text-[15px] font-medium text-primary hover:underline">
            {t("landing.anatomy.cta")} <ArrowRight className="size-4" aria-hidden />
          </Link>
        </Reveal>
      </div>
      <Activity className="pointer-events-none absolute -right-20 -bottom-20 size-[360px] text-white/[0.015]" aria-hidden />
    </section>
  );
}
