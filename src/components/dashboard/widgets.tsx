"use client";

import Link from "next/link";
import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BookHeart,
  ClipboardList,
  Droplets,
  MapPin,
  Moon,
  PersonStanding,
  Phone,
  Pill,
  Footprints,
  Siren,
  Smile,
  Sparkles,
  Stethoscope,
  Thermometer,
  Activity,
  Check,
  X,
  MessageSquareText,
} from "lucide-react";
import { useI18n } from "@/lib/localization/i18n";
import { getStore, useActiveProfile, useProfileCollection, useSnapshot } from "@/lib/database/client";
import { getCountry } from "@/config/countries";
import { Card, CardHeader, EmptyState, Badge, Button, LinkButton } from "@/components/ui";
import { RiskBadge } from "@/components/ui/risk";
import { ProfileAvatar } from "@/components/navigation/profile-avatar";
import { AreaMetric, ChartContainer } from "@/components/charts/metric-chart";
import { computeInsights } from "@/features/health-journal/insights";
import { dosesForDay } from "@/features/medication/schedule";
import { formatTemp, tempValue } from "@/lib/utils/units";
import { formatDate, formatTime, toISODate } from "@/lib/utils/date";
import { createId } from "@/lib/utils/id";
import { cn } from "@/lib/utils/cn";
import type { RiskLevel } from "@/types/health";

export function Welcome() {
  const { t } = useI18n();
  const snap = useSnapshot();
  const profile = useActiveProfile();
  const h = new Date().getHours();
  const greeting = h < 12 ? t("dashboard.greeting.morning") : h < 18 ? t("dashboard.greeting.afternoon") : t("dashboard.greeting.evening");
  const isSelf = profile?.relationship === "self";
  const name = snap.account.preferredName || profile?.name || "";
  return (
    <div>
      <h1 className="text-[30px] leading-tight font-semibold md:text-[38px]">
        {greeting}
        {name ? `, ${name}` : ""}
      </h1>
      <p className="mt-2 text-[15px] text-text-2">{isSelf || !profile ? t("dashboard.subtitle") : t("dashboard.subtitleOther", { name: profile.name })}</p>
    </div>
  );
}

const QUICK = [
  { key: "check", href: "/symptoms", icon: PersonStanding, accent: "text-primary" },
  { key: "log", href: "/health/journal?new=1", icon: BookHeart, accent: "text-violet" },
  { key: "ask", href: "/assistant", icon: Sparkles, accent: "text-primary" },
  { key: "medicines", href: "/medicines", icon: Stethoscope, accent: "text-success" },
  { key: "care", href: "/healthcare", icon: MapPin, accent: "text-warning" },
];

export function QuickActions() {
  const { t } = useI18n();
  return (
    <nav aria-label={t("dashboard.quick.title")} className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-5 md:overflow-visible md:px-0">
      {QUICK.map((q, i) => {
        const Icon = q.icon;
        return (
          <motion.div key={q.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="snap-start">
            <Link href={q.href} className="group flex h-full min-w-[150px] flex-col justify-between gap-6 rounded-[var(--radius-lg)] border border-line bg-surface p-4 transition-colors hover:border-line-strong hover:bg-surface-2 md:min-w-0">
              <span className="flex items-center justify-between">
                <span className={cn("flex size-10 items-center justify-center rounded-xl border border-line bg-surface-2", q.accent)}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <ArrowUpRight className="size-4 text-text-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-text-2" aria-hidden />
              </span>
              <span className="text-[14px] font-medium text-text">{t(`dashboard.quick.${q.key}`)}</span>
            </Link>
          </motion.div>
        );
      })}
    </nav>
  );
}

export function OverviewStats() {
  const { t, intlLocale } = useI18n();
  const snap = useSnapshot();
  const journal = useProfileCollection("journal");
  const assessments = useProfileCollection("assessments");
  const meds = useProfileCollection("medications").filter((m) => m.active);
  const sorted = [...journal].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  const lastTemp = sorted.find((e) => e.temperatureC !== undefined);
  const lastPain = sorted.find((e) => e.painLevel !== undefined);
  const items = [
    { icon: Thermometer, label: t("dashboard.overview.latestTemp"), value: lastTemp ? formatTemp(lastTemp.temperatureC, snap.preferences.units) : "—", sub: lastTemp ? formatDate(lastTemp.recordedAt, intlLocale, { day: "numeric", month: "short" }) : t("dashboard.overview.noTemp"), tone: lastTemp && (lastTemp.temperatureC ?? 0) >= 38 ? "text-warning" : "text-primary" },
    { icon: Activity, label: t("dashboard.overview.latestPain"), value: lastPain ? `${lastPain.painLevel}/10` : "—", sub: lastPain ? formatDate(lastPain.recordedAt, intlLocale, { day: "numeric", month: "short" }) : t("common.notRecorded"), tone: "text-violet" },
    { icon: ClipboardList, label: t("dashboard.overview.assessments"), value: String(assessments.length), sub: assessments[0] ? formatDate(assessments[0].createdAt, intlLocale, { day: "numeric", month: "short" }) : t("common.none"), tone: "text-primary" },
    { icon: Pill, label: t("dashboard.overview.medications"), value: String(meds.length), sub: meds.slice(0, 2).map((m) => m.name).join(", ") || t("common.none"), tone: "text-success" },
  ];
  return (
    <section aria-label={t("dashboard.overview.title")} className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-lg)] border border-line bg-line lg:grid-cols-4">
      {items.map((it) => {
        const Icon = it.icon;
        return (
          <div key={it.label} className="bg-surface p-4 md:p-5">
            <p className="flex items-center gap-2 text-[12px] text-text-3">
              <Icon className={cn("size-3.5", it.tone)} aria-hidden />
              {it.label}
            </p>
            <p className="mt-3 text-[24px] font-semibold tracking-tight text-text md:text-[28px]">{it.value}</p>
            <p className="mt-0.5 truncate text-[12px] text-text-3">{it.sub}</p>
          </div>
        );
      })}
    </section>
  );
}

export function TemperatureCard() {
  const { t, intlLocale } = useI18n();
  const snap = useSnapshot();
  const journal = useProfileCollection("journal");
  const units = snap.preferences.units;
  const data = useMemo(
    () =>
      [...journal]
        .filter((e) => e.temperatureC !== undefined)
        .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt))
        .slice(-10)
        .map((e) => ({ label: formatDate(e.recordedAt, intlLocale, { day: "numeric", month: "short" }), value: tempValue(e.temperatureC!, units) })),
    [journal, intlLocale, units],
  );
  return (
    <ChartContainer title={t("dashboard.tempChart")} note={t("dashboard.tempChartNote")} action={<LinkButton href="/health/journal" variant="ghost" size="sm">{t("common.viewAll")}</LinkButton>}>
      {data.length >= 2 ? (
        <AreaMetric id="dash-temp" data={data} unit={units === "imperial" ? " °F" : " °C"} ariaLabel={t("dashboard.tempChart")} reference={{ y: units === "imperial" ? 100.4 : 38 }} />
      ) : (
        <EmptyState icon={<Thermometer className="size-5" />} title={t("dashboard.overview.noTemp")} description={t("journal.emptyBody")} className="h-full py-6" action={<LinkButton href="/health/journal?new=1" size="sm">{t("journal.add")}</LinkButton>} />
      )}
    </ChartContainer>
  );
}

export function InsightsCard() {
  const { t } = useI18n();
  const journal = useProfileCollection("journal");
  const insights = computeInsights(journal);
  return (
    <Card className="p-5">
      <CardHeader title={t("dashboard.insights.title")} description={t("dashboard.insights.note")} />
      {journal.length === 0 ? (
        <p className="mt-4 text-[14px] text-text-2">{t("dashboard.insights.empty")}</p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {insights.map((i) => (
            <li key={i.key} className="flex items-start gap-3 rounded-xl border border-line bg-bg/50 p-3.5">
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", i.tone === "positive" ? "bg-success" : i.tone === "attention" ? "bg-warning" : "bg-text-3")} aria-hidden />
              <p className="text-[14px] leading-relaxed text-text">{t(`journal.trend.${i.key}`, i.vars)}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function TimelineCard() {
  const { t, intlLocale } = useI18n();
  const journal = useProfileCollection("journal");
  const assessments = useProfileCollection("assessments");
  const logs = useProfileCollection("medicationLogs");
  const meds = useProfileCollection("medications");
  const consults = useProfileCollection("consultations");
  const items = useMemo(() => {
    type Item = { id: string; at: string; icon: typeof BookHeart; title: string; body: string; href: string; risk?: RiskLevel };
    const all: Item[] = [];
    for (const j of journal) {
      const parts: string[] = [];
      if (j.temperatureC !== undefined) parts.push(`${j.temperatureC.toFixed(1)} °C`);
      if (j.painLevel !== undefined) parts.push(`${t("journal.pain")} ${j.painLevel}/10`);
      if (j.symptoms.length) parts.push(j.symptoms.map((s) => t(`symptoms.${s}`)).join(", "));
      all.push({ id: j.id, at: j.recordedAt, icon: BookHeart, title: t("dashboard.timeline.journal"), body: parts.join(" · "), href: "/health/journal" });
    }
    for (const a of assessments) {
      all.push({ id: a.id, at: a.createdAt, icon: ClipboardList, title: t("dashboard.timeline.assessment"), body: a.summary ?? a.input.description, href: "/health/symptoms", risk: a.risk });
    }
    for (const l of logs) {
      const status = t(`medications.${l.status}`).toLowerCase();
      all.push({ id: l.id, at: l.loggedAt, icon: Pill, title: t("dashboard.timeline.medication", { status }), body: meds.find((m) => m.id === l.medicationId)?.name ?? "", href: "/health/medications" });
    }
    for (const c of consults) {
      all.push({ id: c.id, at: c.updatedAt, icon: MessageSquareText, title: t("dashboard.timeline.consult"), body: c.title, href: "/assistant", risk: c.risk });
    }
    return all.sort((x, y) => y.at.localeCompare(x.at)).slice(0, 7);
  }, [journal, assessments, logs, meds, consults, t]);

  return (
    <Card className="p-5">
      <CardHeader title={t("dashboard.timeline.title")} />
      {items.length === 0 ? (
        <p className="mt-4 text-[14px] text-text-2">{t("dashboard.timeline.empty")}</p>
      ) : (
        <ol className="relative mt-5 space-y-1 before:absolute before:top-2 before:bottom-2 before:left-[15px] before:w-px before:bg-line">
          {items.map((it) => {
            const Icon = it.icon;
            return (
              <li key={it.id}>
                <Link href={it.href} className="relative flex gap-4 rounded-xl p-2 transition-colors hover:bg-white/[0.03]">
                  <span className="relative z-10 flex size-[30px] shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-text-2">
                    <Icon className="size-3.5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-medium text-text">{it.title}</span>
                      {it.risk && <RiskBadge level={it.risk} />}
                      <span className="ml-auto text-[12px] text-text-3">
                        {formatDate(it.at, intlLocale, { day: "numeric", month: "short" })} · {formatTime(it.at, intlLocale)}
                      </span>
                    </span>
                    {it.body && <span className="mt-0.5 line-clamp-1 block text-[13px] text-text-2">{it.body}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}

export function RemindersCard() {
  const { t } = useI18n();
  const profile = useActiveProfile();
  const reminders = useProfileCollection("reminders");
  const meds = useProfileCollection("medications");
  const logs = useProfileCollection("medicationLogs");
  const doses = dosesForDay(reminders, meds, logs, new Date());
  const log = (scheduledFor: string, medicationId: string, reminderId: string, status: "taken" | "skipped") => {
    if (!profile) return;
    getStore().upsert("medicationLogs", { id: createId(), profileId: profile.id, medicationId, reminderId, scheduledFor, status, loggedAt: new Date().toISOString() });
  };
  return (
    <Card className="p-5">
      <CardHeader title={t("dashboard.reminders.title")} icon={<Pill className="size-4" />} action={<LinkButton href="/health/medications" variant="ghost" size="sm">{t("dashboard.reminders.manage")}</LinkButton>} />
      {doses.length === 0 ? (
        <p className="mt-4 text-[14px] text-text-2">{t("dashboard.reminders.empty")}</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {doses.map((d) => (
            <li key={d.key} className="flex items-center gap-3 rounded-xl border border-line bg-bg/50 p-3">
              <span className="w-12 font-mono text-[13px] text-text-2">{d.time}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] text-text">{d.medication.name}</span>
                <span className="block truncate text-[12px] text-text-3">{d.medication.doseText}</span>
              </span>
              {d.log ? (
                <Badge tone={d.log.status === "taken" ? "success" : "neutral"}>{t(`dashboard.reminders.${d.log.status}`)}</Badge>
              ) : (
                <span className="flex gap-1">
                  <Button size="sm" variant="subtle" leftIcon={<Check className="size-3.5" />} onClick={() => log(d.scheduledFor, d.medication.id, d.reminder.id, "taken")}>
                    {t("dashboard.reminders.take")}
                  </Button>
                  <Button size="sm" variant="ghost" aria-label={`${t("dashboard.reminders.skip")} ${d.medication.name}`} onClick={() => log(d.scheduledFor, d.medication.id, d.reminder.id, "skipped")}>
                    <X className="size-3.5" />
                  </Button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function WellnessToday() {
  const { t } = useI18n();
  const profile = useActiveProfile();
  const entries = useProfileCollection("wellness");
  const today = toISODate(new Date());
  const entry = entries.find((e) => e.date === today);
  const addWater = () => {
    if (!profile) return;
    getStore().upsert("wellness", entry ? { ...entry, waterMl: entry.waterMl + 250 } : { id: createId(), profileId: profile.id, date: today, waterMl: 250, habits: {} });
  };
  const cells = [
    { icon: Droplets, label: t("dashboard.wellness.water"), value: entry ? `${(entry.waterMl / 1000).toFixed(2)} L` : "—", color: "text-primary" },
    { icon: Moon, label: t("dashboard.wellness.sleep"), value: entry?.sleepHours !== undefined ? `${entry.sleepHours} ${t("common.hours")}` : "—", color: "text-violet" },
    { icon: Footprints, label: t("dashboard.wellness.activity"), value: entry?.movementMinutes !== undefined ? `${entry.movementMinutes} ${t("common.minutes")}` : "—", color: "text-success" },
    { icon: Smile, label: t("dashboard.wellness.mood"), value: entry?.mood ? t(`journal.moods.${entry.mood}`) : "—", color: "text-warning" },
  ];
  return (
    <Card className="p-5">
      <CardHeader title={t("dashboard.wellness.title")} description={t("dashboard.wellness.optional")} />
      <div className="mt-4 grid grid-cols-2 gap-2">
        {cells.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rounded-xl border border-line bg-bg/50 p-3">
              <Icon className={cn("size-4", c.color)} aria-hidden />
              <p className="mt-2 text-[12px] text-text-3">{c.label}</p>
              <p className="text-[15px] font-medium text-text">{c.value}</p>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex gap-2">
        <Button variant="subtle" size="sm" leftIcon={<Droplets className="size-3.5" />} onClick={addWater}>
          {t("wellness.addWater")}
        </Button>
        <LinkButton href="/wellness" variant="ghost" size="sm">
          {t("dashboard.wellness.log")}
        </LinkButton>
      </div>
    </Card>
  );
}

export function SafetyCard() {
  const { t, locale } = useI18n();
  const snap = useSnapshot();
  const country = getCountry(snap.preferences.country);
  return (
    <section aria-labelledby="safety-title" className="relative overflow-hidden rounded-[var(--radius-lg)] border border-emergency/30 bg-gradient-to-b from-emergency/[0.1] to-surface p-5">
      <div className="flex items-center gap-2 text-[#ff8593]">
        <Siren className="size-4" aria-hidden />
        <h2 id="safety-title" className="text-[15px] font-semibold">
          {t("dashboard.safety.title")}
        </h2>
      </div>
      <p className="mt-2 text-[14px] leading-relaxed text-text-2">{t("dashboard.safety.body")}</p>
      <a href={`tel:${country.primaryEmergency.number}`} className="mt-4 flex h-12 items-center justify-center gap-2 rounded-xl bg-emergency text-[16px] font-semibold text-white transition-colors hover:bg-[#ff6b7c]">
        <Phone className="size-4" aria-hidden /> {t("dashboard.safety.call", { number: country.primaryEmergency.number })}
      </a>
      <div className="mt-3 flex items-center justify-between text-[12px] text-text-3">
        <span>{t("dashboard.safety.numberFor", { country: country.name[locale] })}</span>
        <Link href="/emergency" className="text-[#ff8593] hover:underline">
          {t("dashboard.safety.info")}
        </Link>
      </div>
    </section>
  );
}

export function FamilyCard() {
  const { t } = useI18n();
  const snap = useSnapshot();
  return (
    <Card className="p-5">
      <CardHeader title={t("dashboard.family.title")} action={<LinkButton href="/family" variant="ghost" size="sm">{t("dashboard.family.manage")}</LinkButton>} />
      <ul className="mt-4 space-y-1.5">
        {snap.profiles.map((p) => {
          const active = p.id === snap.activeProfileId;
          return (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => getStore().setActiveProfile(p.id)}
                className={cn("flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors", active ? "border-primary/30 bg-primary/[0.06]" : "border-transparent hover:bg-white/[0.03]")}
              >
                <ProfileAvatar profile={p} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] text-text">{p.name}</span>
                  <span className="block text-[12px] text-text-3">{t(`family.relationships.${p.relationship}`)}</span>
                </span>
                {active && <Badge tone="primary">{t("dashboard.family.active")}</Badge>}
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export function LatestAssessment() {
  const { t, intlLocale } = useI18n();
  const assessments = useProfileCollection("assessments");
  const latest = [...assessments].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  if (!latest) return null;
  return (
    <Card className="p-5">
      <CardHeader title={t("dashboard.activeAssessment")} action={<RiskBadge level={latest.risk} />} />
      <p className="mt-3 line-clamp-3 text-[14px] leading-relaxed text-text-2">{latest.summary ?? latest.input.description}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {latest.input.symptoms.slice(0, 4).map((s) => (
          <Badge key={s}>{t(`symptoms.${s}`)}</Badge>
        ))}
      </div>
      <p className="mt-3 text-[12px] text-text-3">{formatDate(latest.createdAt, intlLocale)}</p>
    </Card>
  );
}
