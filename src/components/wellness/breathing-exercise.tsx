"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Pause, Play } from "lucide-react";
import { useI18n } from "@/lib/localization/i18n";
import { Alert, Button, Segmented } from "@/components/ui";

type Phase = "inhale" | "hold" | "exhale" | "rest";
const PATTERNS = {
  calm: { inhale: 4, hold: 4, exhale: 6, rest: 0 },
  box: { inhale: 4, hold: 4, exhale: 4, rest: 4 },
  relax: { inhale: 4, hold: 7, exhale: 8, rest: 0 },
} as const;
type PatternKey = keyof typeof PATTERNS;

export function BreathingExercise() {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const [pattern, setPattern] = useState<PatternKey>("calm");
  const [running, setRunning] = useState(false);
  const [{ phase, remaining, cycles }, setState] = useState<{ phase: Phase; remaining: number; cycles: number }>({ phase: "inhale", remaining: PATTERNS.calm.inhale, cycles: 0 });
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    const p = PATTERNS[pattern];
    const order: Phase[] = (["inhale", "hold", "exhale", "rest"] as Phase[]).filter((ph) => p[ph] > 0);
    timer.current = window.setInterval(() => {
      setState((st) => {
        if (st.remaining > 1) return { ...st, remaining: st.remaining - 1 };
        const next = order[(order.indexOf(st.phase) + 1) % order.length]!;
        return { phase: next, remaining: p[next], cycles: next === order[0] ? st.cycles + 1 : st.cycles };
      });
    }, 1000);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [running, pattern]);

  const start = () => {
    setState({ phase: "inhale", remaining: PATTERNS[pattern].inhale, cycles: 0 });
    setRunning(true);
  };

  const p = PATTERNS[pattern];
  const scale = !running ? 0.7 : phase === "inhale" || phase === "hold" ? 1 : 0.62;
  const duration = running ? p[phase] : 0.6;

  return (
    <div className="grid items-center gap-8 md:grid-cols-[1fr_1.1fr]">
      <div className="relative mx-auto flex aspect-square w-full max-w-[300px] items-center justify-center">
        <div className="absolute inset-0 rounded-full border border-primary/10" aria-hidden />
        <div className="absolute inset-[12%] rounded-full border border-dashed border-violet/20" aria-hidden />
        <motion.div
          aria-hidden
          className="absolute inset-[14%] rounded-full bg-[radial-gradient(circle_at_35%_30%,rgba(127,230,241,0.55),rgba(83,216,232,0.18)_45%,rgba(138,131,255,0.12)_75%,transparent)] shadow-[0_0_80px_-10px_rgba(83,216,232,0.45)]"
          animate={{ scale: reduce ? 1 : scale }}
          transition={{ duration: reduce ? 0 : duration, ease: "easeInOut" }}
        />
        <div className="relative text-center" aria-live="polite">
          <p className="text-[22px] font-semibold text-text">{running ? t(`wellness.breathing.${phase}`) : t("wellness.breathing.title")}</p>
          {running && <p className="mt-1 font-mono text-[15px] text-text-2">{t("wellness.breathing.seconds", { n: remaining })}</p>}
        </div>
      </div>
      <div className="space-y-5">
        <p className="text-[14px] leading-relaxed text-text-2">{t("wellness.breathing.body")}</p>
        <div>
          <p className="mb-2 text-[13px] font-medium">{t("wellness.breathing.pattern")}</p>
          <Segmented<PatternKey>
            label={t("wellness.breathing.pattern")}
            value={pattern}
            onChange={(v) => {
              setPattern(v);
              setRunning(false);
            }}
            options={(Object.keys(PATTERNS) as PatternKey[]).map((k) => ({ value: k, label: `${PATTERNS[k].inhale}-${PATTERNS[k].hold}-${PATTERNS[k].exhale}${PATTERNS[k].rest ? `-${PATTERNS[k].rest}` : ""}` }))}
          />
        </div>
        <div className="flex items-center gap-4">
          {running ? (
            <Button variant="secondary" leftIcon={<Pause className="size-4" />} onClick={() => setRunning(false)}>
              {t("wellness.breathing.stop")}
            </Button>
          ) : (
            <Button leftIcon={<Play className="size-4" />} onClick={start}>
              {t("wellness.breathing.start")}
            </Button>
          )}
          <span className="text-[13px] text-text-3">{t("wellness.breathing.cycles", { n: cycles })}</span>
        </div>
        <Alert tone="warning">{t("wellness.breathing.warning")}</Alert>
      </div>
    </div>
  );
}
