"use client";

import { useMemo, useState } from "react";
import { BookHeart, Pencil, Plus, Trash2, Thermometer, Activity, Moon, Footprints } from "lucide-react";
import type { JournalEntry } from "@/types/health";
import { useI18n } from "@/lib/localization/i18n";
import { getStore, useActiveProfile, useProfileCollection, useSnapshot } from "@/lib/database/client";
import { Badge, Button, Card, EmptyState, IconButton, Modal, PageHeader, SearchInput, Select, Tabs, useToast } from "@/components/ui";
import { Calendar } from "@/components/ui/calendar";
import { JournalForm } from "@/components/health/journal-form";
import { AreaMetric, BarMetric, ChartContainer } from "@/components/charts/metric-chart";
import { SYMPTOM_IDS } from "@/config/symptoms";
import { computeInsights } from "./insights";
import { formatDate, formatTime, toISODate } from "@/lib/utils/date";
import { formatTemp, tempValue } from "@/lib/utils/units";
import { createId } from "@/lib/utils/id";

type View = "timeline" | "calendar" | "trends";

function EntryCard({ entry, onEdit, onDelete }: { entry: JournalEntry; onEdit: () => void; onDelete: () => void }) {
  const { t, intlLocale } = useI18n();
  const snap = useSnapshot();
  const metrics = [
    entry.temperatureC !== undefined && { icon: Thermometer, v: formatTemp(entry.temperatureC, snap.preferences.units), warn: entry.temperatureC >= 38 },
    entry.painLevel !== undefined && { icon: Activity, v: `${entry.painLevel}/10`, warn: entry.painLevel >= 7 },
    entry.sleepHours !== undefined && { icon: Moon, v: `${entry.sleepHours} ${t("common.hours")}`, warn: false },
    entry.activityMinutes !== undefined && { icon: Footprints, v: `${entry.activityMinutes} ${t("common.minutes")}`, warn: false },
  ].filter(Boolean) as { icon: typeof Thermometer; v: string; warn: boolean }[];
  return (
    <article className="group rounded-[var(--radius-lg)] border border-line bg-surface p-4 transition-colors hover:border-line-strong">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] text-text-3">
            {formatTime(entry.recordedAt, intlLocale)}
            {entry.mood && <span> · {t(`journal.moods.${entry.mood}`)}</span>}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
            {metrics.map((m, i) => {
              const Icon = m.icon;
              return (
                <span key={i} className={`flex items-center gap-1.5 text-[15px] font-medium ${m.warn ? "text-warning" : "text-text"}`}>
                  <Icon className="size-4 text-text-3" aria-hidden />
                  {m.v}
                </span>
              );
            })}
          </div>
        </div>
        <div className="flex shrink-0 gap-1 opacity-100 md:opacity-0 md:transition-opacity md:group-focus-within:opacity-100 md:group-hover:opacity-100">
          <IconButton label={t("common.edit")} size="sm" onClick={onEdit}>
            <Pencil className="size-3.5" />
          </IconButton>
          <IconButton label={t("common.delete")} size="sm" onClick={onDelete}>
            <Trash2 className="size-3.5" />
          </IconButton>
        </div>
      </div>
      {entry.symptoms.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {entry.symptoms.map((s) => (
            <Badge key={s}>{t(`symptoms.${s}`)}</Badge>
          ))}
        </div>
      )}
      {entry.notes && <p className="mt-3 text-[14px] leading-relaxed text-text-2">{entry.notes}</p>}
    </article>
  );
}

export function JournalView() {
  const { t, intlLocale } = useI18n();
  const toast = useToast();
  const snap = useSnapshot();
  const profile = useActiveProfile();
  const entries = useProfileCollection("journal");
  const units = snap.preferences.units;
  const [view, setView] = useState<View>("timeline");
  const [query, setQuery] = useState("");
  const [symptom, setSymptom] = useState("");
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [formOpen, setFormOpen] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).has("new"));
  const [day, setDay] = useState(() => toISODate(new Date()));

  const sorted = useMemo(() => [...entries].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt)), [entries]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sorted.filter((e) => {
      if (symptom && !e.symptoms.includes(symptom)) return false;
      if (!q) return true;
      const hay = [e.notes ?? "", ...e.symptoms.map((s) => t(`symptoms.${s}`))].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [sorted, query, symptom, t]);

  const groups = useMemo(() => {
    const map = new Map<string, JournalEntry[]>();
    for (const e of filtered) {
      const k = toISODate(new Date(e.recordedAt));
      map.set(k, [...(map.get(k) ?? []), e]);
    }
    return [...map.entries()];
  }, [filtered]);

  const markers = useMemo(() => {
    const m: Record<string, { count: number; tone?: "primary" | "warning" | "danger" }> = {};
    for (const e of entries) {
      const k = toISODate(new Date(e.recordedAt));
      const warn = (e.temperatureC ?? 0) >= 38 || (e.painLevel ?? 0) >= 7;
      m[k] = { count: (m[k]?.count ?? 0) + 1, tone: warn || m[k]?.tone === "warning" ? "warning" : "primary" };
    }
    return m;
  }, [entries]);

  const chrono = useMemo(() => [...entries].sort((a, b) => a.recordedAt.localeCompare(b.recordedAt)).slice(-21), [entries]);
  const label = (e: JournalEntry) => formatDate(e.recordedAt, intlLocale, { day: "numeric", month: "short" });
  const tempData = chrono.filter((e) => e.temperatureC !== undefined).map((e) => ({ label: label(e), value: tempValue(e.temperatureC!, units) }));
  const painData = chrono.filter((e) => e.painLevel !== undefined).map((e) => ({ label: label(e), value: e.painLevel! }));
  const sleepData = chrono.filter((e) => e.sleepHours !== undefined).map((e) => ({ label: label(e), value: e.sleepHours! }));
  const symptomCounts = SYMPTOM_IDS.map((s) => ({ label: t(`symptoms.${s}`), value: entries.filter((e) => e.symptoms.includes(s)).length })).filter((x) => x.value > 0);
  const insights = computeInsights(entries);

  const save = (v: Omit<JournalEntry, "id" | "profileId">) => {
    if (!profile) return;
    getStore().upsert("journal", { id: editing?.id ?? createId(), profileId: profile.id, ...v });
    toast(t("journal.savedMsg"));
    setFormOpen(false);
    setEditing(null);
  };

  const remove = (e: JournalEntry) => {
    if (!window.confirm(t("common.confirmDelete"))) return;
    getStore().remove("journal", e.id);
    toast(t("journal.deleted"));
  };

  const dayEntries = sorted.filter((e) => toISODate(new Date(e.recordedAt)) === day);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("journal.title")}
        description={t("journal.subtitle")}
        actions={
          <Button
            leftIcon={<Plus className="size-4" />}
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            {t("journal.add")}
          </Button>
        }
      />
      <Tabs<View>
        label={t("journal.title")}
        value={view}
        onChange={setView}
        tabs={[
          { value: "timeline", label: t("journal.views.timeline"), count: entries.length },
          { value: "calendar", label: t("journal.views.calendar") },
          { value: "trends", label: t("journal.views.trends") },
        ]}
      />

      {entries.length === 0 ? (
        <EmptyState icon={<BookHeart className="size-5" />} title={t("journal.empty")} description={t("journal.emptyBody")} action={<Button onClick={() => setFormOpen(true)}>{t("journal.add")}</Button>} />
      ) : view === "timeline" ? (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row">
            <SearchInput value={query} onChange={setQuery} label={t("common.search")} placeholder={t("journal.searchPlaceholder")} className="flex-1" />
            <div className="sm:w-56">
              <Select aria-label={t("common.filter")} value={symptom} onChange={(e) => setSymptom(e.target.value)}>
                <option value="">{t("journal.filterSymptom")}</option>
                {SYMPTOM_IDS.map((s) => (
                  <option key={s} value={s}>
                    {t(`symptoms.${s}`)}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          {groups.length === 0 ? (
            <p className="text-[14px] text-text-3">{t("journal.noEntriesDay")}</p>
          ) : (
            groups.map(([d, list]) => (
              <section key={d} aria-label={d}>
                <h2 className="mb-2 text-[13px] font-medium text-text-3">{formatDate(`${d}T12:00:00`, intlLocale, { weekday: "long", day: "numeric", month: "long" })}</h2>
                <div className="grid gap-3 md:grid-cols-2">
                  {list.map((e) => (
                    <EntryCard
                      key={e.id}
                      entry={e}
                      onEdit={() => {
                        setEditing(e);
                        setFormOpen(true);
                      }}
                      onDelete={() => remove(e)}
                    />
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      ) : view === "calendar" ? (
        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          <Calendar locale={intlLocale} markers={markers} selected={day} onSelect={setDay} labels={{ prev: t("common.back"), next: t("common.next") }} />
          <div className="space-y-3">
            <h2 className="text-[15px] font-semibold">{formatDate(`${day}T12:00:00`, intlLocale, { weekday: "long", day: "numeric", month: "long" })}</h2>
            {dayEntries.length === 0 ? (
              <p className="text-[14px] text-text-3">{t("journal.noEntriesDay")}</p>
            ) : (
              dayEntries.map((e) => (
                <EntryCard
                  key={e.id}
                  entry={e}
                  onEdit={() => {
                    setEditing(e);
                    setFormOpen(true);
                  }}
                  onDelete={() => remove(e)}
                />
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <Card className="p-5">
            <p className="text-[13px] text-text-3">{t("journal.chartNote")}</p>
            <ul className="mt-3 space-y-2">
              {insights.map((i) => (
                <li key={i.key} className="flex items-start gap-3 text-[14px] text-text">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${i.tone === "positive" ? "bg-success" : i.tone === "attention" ? "bg-warning" : "bg-text-3"}`} aria-hidden />
                  {t(`journal.trend.${i.key}`, i.vars)}
                </li>
              ))}
            </ul>
          </Card>
          <div className="grid gap-6 lg:grid-cols-2">
            <ChartContainer title={t("journal.charts.temperature")} note={t("journal.chartNote")}>
              {tempData.length >= 2 ? <AreaMetric id="j-temp" data={tempData} unit={units === "imperial" ? " °F" : " °C"} ariaLabel={t("journal.charts.temperature")} reference={{ y: units === "imperial" ? 100.4 : 38 }} /> : <p className="text-[13px] text-text-3">{t("journal.trend.notEnough")}</p>}
            </ChartContainer>
            <ChartContainer title={t("journal.charts.pain")}>
              {painData.length >= 2 ? <AreaMetric id="j-pain" data={painData} color="#8A83FF" unit="/10" domain={[0, 10]} ariaLabel={t("journal.charts.pain")} /> : <p className="text-[13px] text-text-3">{t("journal.trend.notEnough")}</p>}
            </ChartContainer>
            <ChartContainer title={t("journal.charts.sleep")}>
              {sleepData.length >= 2 ? <BarMetric data={sleepData} color="#53D8E8" unit={` ${t("common.hours")}`} ariaLabel={t("journal.charts.sleep")} domain={[0, 12]} /> : <p className="text-[13px] text-text-3">{t("journal.trend.notEnough")}</p>}
            </ChartContainer>
            <ChartContainer title={t("journal.charts.symptoms")}>
              {symptomCounts.length > 0 ? <BarMetric data={symptomCounts} color="#8A83FF" ariaLabel={t("journal.charts.symptoms")} /> : <p className="text-[13px] text-text-3">{t("journal.trend.notEnough")}</p>}
            </ChartContainer>
          </div>
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        title={editing ? t("journal.editEntry") : t("journal.add")}
      >
        <JournalForm
          key={editing?.id ?? "new"}
          entry={editing ?? undefined}
          units={units}
          onSubmit={save}
          onCancel={() => {
            setFormOpen(false);
            setEditing(null);
          }}
        />
      </Modal>
    </div>
  );
}
