"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Droplets, Footprints, Minus, Moon, Plus, Smile, Wind } from "lucide-react";
import type { WellnessEntry } from "@/types/health";
import { useI18n } from "@/lib/localization/i18n";
import { getStore, useActiveProfile, useProfileCollection } from "@/lib/database/client";
import { Card, Checkbox, IconButton, Input, PageHeader, Textarea, Badge } from "@/components/ui";
import { BarMetric, ChartContainer } from "@/components/charts/metric-chart";
import { BreathingExercise } from "@/components/wellness/breathing-exercise";
import { daysAgo, formatDate, toISODate } from "@/lib/utils/date";
import { createId } from "@/lib/utils/id";
import { cn } from "@/lib/utils/cn";

const HABITS = ["stretch", "outdoors", "screenBreak", "meal", "journal"] as const;
const WATER_GOAL = 2000;

export function WellnessView() {
  const { t, intlLocale } = useI18n();
  const profile = useActiveProfile();
  const entries = useProfileCollection("wellness");
  const today = toISODate(new Date());
  const entry = entries.find((e) => e.date === today);
  const [note, setNote] = useState(entry?.note ?? "");

  const update = (patch: Partial<WellnessEntry>) => {
    if (!profile) return;
    const base: WellnessEntry = entry ?? { id: createId(), profileId: profile.id, date: today, waterMl: 0, habits: {} };
    getStore().upsert("wellness", { ...base, ...patch });
  };

  const week = useMemo(() => {
    return [6, 5, 4, 3, 2, 1, 0].map((d) => {
      const date = toISODate(daysAgo(d));
      const e = entries.find((x) => x.date === date);
      return { date, label: formatDate(`${date}T12:00:00`, intlLocale, { weekday: "short" }), water: e?.waterMl ?? 0, sleep: e?.sleepHours ?? 0, move: e?.movementMinutes ?? 0 };
    });
  }, [entries, intlLocale]);

  const water = entry?.waterMl ?? 0;
  const pct = Math.min(100, (water / WATER_GOAL) * 100);

  return (
    <div className="space-y-6">
      <PageHeader title={t("wellness.title")} description={t("wellness.subtitle")} actions={<Badge>{t("wellness.noScores")}</Badge>} />

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Hydration — the hero tile */}
        <Card className="relative overflow-hidden p-6 lg:row-span-2">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-primary/20 to-primary/0 transition-[height] duration-700" style={{ height: `${pct}%` }} aria-hidden />
          <div className="relative">
            <p className="flex items-center gap-2 text-[15px] font-semibold">
              <Droplets className="size-4 text-primary" aria-hidden /> {t("wellness.hydration")}
            </p>
            <p className="mt-6 text-[48px] leading-none font-semibold tracking-tight">
              {(water / 1000).toFixed(2)}
              <span className="ml-1 text-[20px] text-text-3">L</span>
            </p>
            <p className="mt-2 text-[13px] text-text-3">{t("wellness.goal", { ml: WATER_GOAL })}</p>
            <div className="mt-8 flex items-center gap-3">
              <IconButton label={t("wellness.removeWater")} variant="outline" size="lg" onClick={() => update({ waterMl: Math.max(0, water - 250) })} disabled={water === 0}>
                <Minus className="size-5" />
              </IconButton>
              <button type="button" onClick={() => update({ waterMl: water + 250 })} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary font-medium text-primary-ink transition-colors hover:bg-primary-strong">
                <Plus className="size-5" aria-hidden /> {t("wellness.addWater")}
              </button>
            </div>
            <div className="mt-8 grid grid-cols-8 gap-1.5" aria-hidden>
              {Array.from({ length: 8 }).map((_, i) => (
                <span key={i} className={cn("h-8 rounded-md border", i < Math.round(water / 250) ? "border-primary/50 bg-primary/40" : "border-line bg-bg/50")} />
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <label htmlFor="w-sleep" className="flex items-center gap-2 text-[15px] font-semibold">
            <Moon className="size-4 text-violet" aria-hidden /> {t("wellness.sleep")}
          </label>
          <div className="mt-4 flex items-center gap-3">
            <Input id="w-sleep" type="number" min={0} max={24} step={0.5} inputMode="decimal" value={entry?.sleepHours ?? ""} placeholder="7.5" onChange={(e) => update({ sleepHours: e.target.value === "" ? undefined : Math.min(24, Math.max(0, Number(e.target.value))) })} className="w-28" />
            <span className="text-[13px] text-text-3">{t("wellness.sleepHours")}</span>
          </div>
        </Card>

        <Card className="p-5">
          <label htmlFor="w-move" className="flex items-center gap-2 text-[15px] font-semibold">
            <Footprints className="size-4 text-success" aria-hidden /> {t("wellness.movement")}
          </label>
          <div className="mt-4 flex items-center gap-3">
            <Input id="w-move" type="number" min={0} max={1440} inputMode="numeric" value={entry?.movementMinutes ?? ""} placeholder="30" onChange={(e) => update({ movementMinutes: e.target.value === "" ? undefined : Math.min(1440, Math.max(0, Math.round(Number(e.target.value)))) })} className="w-28" />
            <span className="text-[13px] text-text-3">{t("wellness.movementMinutes")}</span>
          </div>
        </Card>

        <Card className="p-5">
          <p className="flex items-center gap-2 text-[15px] font-semibold">
            <Smile className="size-4 text-warning" aria-hidden /> {t("wellness.mood")}
          </p>
          <div role="radiogroup" aria-label={t("wellness.mood")} className="mt-4 grid grid-cols-5 gap-1.5">
            {([1, 2, 3, 4, 5] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={entry?.mood === m}
                aria-label={t(`journal.moods.${m}`)}
                title={t(`journal.moods.${m}`)}
                onClick={() => update({ mood: entry?.mood === m ? undefined : m })}
                className={cn("flex h-12 items-center justify-center rounded-xl border transition-colors", entry?.mood === m ? "border-primary/50 bg-primary/12" : "border-line hover:border-line-strong")}
              >
                <span className="h-2 w-6 rounded-full" style={{ background: ["#FF5266", "#FFBF69", "#A3AEC0", "#53D8E8", "#39C99B"][m - 1] }} />
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-[15px] font-semibold">{t("wellness.habits")}</p>
          <div className="mt-4 space-y-3">
            {HABITS.map((h) => (
              <Checkbox key={h} checked={Boolean(entry?.habits[h])} onChange={(v) => update({ habits: { ...(entry?.habits ?? {}), [h]: v } })} label={t(`wellness.habitList.${h}`)} />
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <ChartContainer title={`${t("wellness.hydration")} · ${t("wellness.week")}`} height={200}>
          <BarMetric data={week.map((w) => ({ label: w.label, value: w.water }))} color="#53D8E8" unit=" ml" ariaLabel={t("wellness.hydration")} />
        </ChartContainer>
        <ChartContainer title={`${t("wellness.sleep")} · ${t("wellness.week")}`} height={200}>
          <BarMetric data={week.map((w) => ({ label: w.label, value: w.sleep }))} color="#8A83FF" unit={` ${t("common.hours")}`} ariaLabel={t("wellness.sleep")} domain={[0, 12]} />
        </ChartContainer>
      </div>

      <Card className="p-5">
        <label htmlFor="w-note" className="text-[15px] font-semibold">
          {t("wellness.note")}
        </label>
        <Textarea id="w-note" className="mt-3" value={note} placeholder={t("wellness.notePlaceholder")} onChange={(e) => setNote(e.target.value)} onBlur={() => note !== (entry?.note ?? "") && update({ note: note.trim() || undefined })} maxLength={2000} />
      </Card>

      <section className="rounded-[var(--radius-xl)] border border-line bg-gradient-to-br from-surface-2 to-surface p-6 md:p-8" aria-labelledby="breathing-title">
        <h2 id="breathing-title" className="mb-6 flex items-center gap-2 text-[20px] font-semibold">
          <Wind className="size-5 text-primary" aria-hidden /> {t("wellness.breathing.title")}
        </h2>
        <BreathingExercise />
      </section>

      <Link href="/learn" className="group flex items-center justify-between rounded-[var(--radius-lg)] border border-line bg-surface p-5 transition-colors hover:border-line-strong">
        <span className="text-[15px] font-medium">{t("wellness.learnMore")}</span>
        <ArrowRight className="size-4 text-text-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </div>
  );
}
