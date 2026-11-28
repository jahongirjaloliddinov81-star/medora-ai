"use client";

import dynamic from "next/dynamic";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { ArrowRight, Languages, ShieldCheck, Lock, Activity, ScanLine } from "lucide-react";
import { LinkButton } from "@/components/ui";
import { useI18n } from "@/lib/localization/i18n";
import { useRenderTier } from "@/hooks/use-device";
import { BodyMap2D } from "@/components/anatomy/body-map-2d";
import { useSnapshot } from "@/lib/database/client";

const HeroCanvas = dynamic(() => import("@/components/anatomy/hero-canvas"), { ssr: false });

function FloatingChip({ className, icon, label, value, tone = "primary", delay = 0 }: { className: string; icon: React.ReactNode; label: string; value: string; tone?: "primary" | "success" | "violet"; delay?: number }) {
  const toneCls = { primary: "text-primary", success: "text-success", violet: "text-[#b3aeff]" }[tone];
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.9 + delay, duration: 0.6 }}
      className={`surface-glass absolute z-10 hidden items-center gap-3 rounded-2xl border border-line px-3.5 py-2.5 shadow-pop md:flex ${className}`}
    >
      <span className={`flex size-8 items-center justify-center rounded-xl border border-line bg-surface-2 ${toneCls}`}>{icon}</span>
      <span>
        <span className="block text-[11px] text-text-3">{label}</span>
        <span className="block text-[13px] font-medium text-text">{value}</span>
      </span>
    </motion.div>
  );
}

export function Hero() {
  const { t } = useI18n();
  const snap = useSnapshot();
  const tier = useRenderTier();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const visualY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const appHref = snap.preferences.onboarded ? "/dashboard" : "/onboarding";

  return (
    <section ref={ref} className="relative overflow-hidden pt-28 pb-16 md:pt-32 md:pb-24">
      <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden />
      <div className="pointer-events-none absolute top-24 right-[-10%] h-[620px] w-[620px] rounded-full bg-primary/10 blur-[140px]" aria-hidden />
      <div className="pointer-events-none absolute bottom-0 left-[-10%] h-[420px] w-[520px] rounded-full bg-violet/10 blur-[140px]" aria-hidden />

      <div className="relative mx-auto grid max-w-[1240px] items-center gap-10 px-4 md:px-8 lg:grid-cols-[1.05fr_1fr]">
        <motion.div style={{ y: textY, opacity: fade }}>
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/[0.06] px-3 py-1 text-[12px] font-medium tracking-[0.12em] text-primary uppercase">
            <span className="size-1.5 animate-pulse rounded-full bg-primary" aria-hidden />
            {t("landing.hero.eyebrow")}
          </motion.p>
          <h1 className="text-[46px] leading-[1.02] font-semibold tracking-[-0.035em] sm:text-[60px] lg:text-[76px]">
            <motion.span initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }} className="block">
              {t("landing.hero.title1")}
            </motion.span>
            <motion.span
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.22 }}
              className="block bg-gradient-to-r from-primary via-[#9fe9f2] to-violet bg-clip-text text-transparent"
            >
              {t("landing.hero.title2")}
            </motion.span>
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4, duration: 0.7 }} className="mt-6 max-w-xl text-[17px] leading-relaxed text-text-2 md:text-[19px]">
            {t("landing.hero.subtitle")}
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }} className="mt-9 flex flex-col gap-3 sm:flex-row">
            <LinkButton href={appHref} size="xl" rightIcon={<ArrowRight className="size-5" />}>
              {t("landing.hero.primary")}
            </LinkButton>
            <LinkButton href="#how" size="xl" variant="outline">
              {t("landing.hero.secondary")}
            </LinkButton>
          </motion.div>
          <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75 }} className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-[13px] text-text-2">
            <li className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-success" aria-hidden /> {t("landing.hero.trust1")}
            </li>
            <li className="flex items-center gap-2">
              <Languages className="size-4 text-primary" aria-hidden /> {t("landing.hero.trust2")}
            </li>
            <li className="flex items-center gap-2">
              <Lock className="size-4 text-violet" aria-hidden /> {t("landing.hero.trust3")}
            </li>
          </motion.ul>
        </motion.div>

        <motion.div style={{ y: visualY }} className="relative mx-auto aspect-[4/5] w-full max-w-[520px]" aria-hidden>
          <div className="absolute inset-[8%] rounded-full border border-primary/10" />
          <div className="absolute inset-[18%] rounded-full border border-dashed border-violet/15" />
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, ease: [0.2, 0.7, 0.2, 1] }} className="absolute inset-0">
            {tier === "full" || tier === "lite" ? (
              <HeroCanvas lite={tier === "lite"} />
            ) : tier === "none" ? (
              <div className="flex h-full items-center justify-center p-10">
                <BodyMap2D view="front" decorative className="max-h-full drop-shadow-[0_0_40px_rgba(83,216,232,0.25)]" />
              </div>
            ) : null}
          </motion.div>
          <FloatingChip className="top-[14%] -left-4" icon={<ScanLine className="size-4" />} label={t("landing.hero.chipRegion")} value={t("landing.hero.chipRegionValue")} />
          <FloatingChip className="top-[46%] -right-6" icon={<Activity className="size-4" />} label={t("landing.hero.chipPain")} value="4 / 10" tone="violet" delay={0.15} />
          <FloatingChip className="bottom-[12%] left-0" icon={<ShieldCheck className="size-4" />} label={t("landing.hero.chipSafety")} value={t("landing.hero.chipSafetyValue")} tone="success" delay={0.3} />
        </motion.div>
      </div>
    </section>
  );
}
