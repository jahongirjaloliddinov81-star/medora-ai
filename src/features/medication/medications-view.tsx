"use client";

import { useMemo, useState } from "react";
import { Bell, BellOff, Check, Clock, Pencil, Pill, Plus, Trash2, X } from "lucide-react";
import type { Medication, MedicationReminder } from "@/types/health";
import { useI18n } from "@/lib/localization/i18n";
import { getStore, useActiveProfile, useProfileCollection } from "@/lib/database/client";
import { Alert, Badge, Button, Card, EmptyState, IconButton, Modal, PageHeader, Tabs, useToast } from "@/components/ui";
import { MedicationForm, type MedicationFormResult } from "@/components/health/medication-form";
import { formatDate, formatTime, toISODate } from "@/lib/utils/date";
import { createId } from "@/lib/utils/id";
import { dosesForDay } from "./schedule";
import { useNotificationPermission } from "./use-reminder-notifications";

type Tab = "current" | "past" | "log";

function MedCard({ m, rem, onEdit, onRemove }: { m: Medication; rem?: MedicationReminder; onEdit: () => void; onRemove: () => void }) {
  const { t, intlLocale } = useI18n();
    return (
      <article className="rounded-[var(--radius-lg)] border border-line bg-surface p-5">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 text-success">
            <Pill className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[16px] font-semibold text-text">{m.name}</h3>
            {m.activeIngredients.length > 0 && <p className="text-[12px] text-text-3">{m.activeIngredients.join(", ")}</p>}
            <p className="mt-2 text-[14px] text-text">{m.doseText}</p>
            {m.instructions && <p className="mt-0.5 text-[13px] text-text-2">{m.instructions}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-text-3">
              <span>
                {formatDate(m.startDate, intlLocale)}
                {m.endDate ? ` – ${formatDate(m.endDate, intlLocale)}` : ""}
              </span>
              {m.prescribedBy && <span>· {m.prescribedBy}</span>}
              {rem && (
                <Badge tone={rem.enabled ? "primary" : "neutral"}>
                  {rem.enabled ? <Bell className="size-3" aria-hidden /> : <BellOff className="size-3" aria-hidden />}
                  {rem.times.join(", ")}
                </Badge>
              )}
            </div>
          </div>
          <div className="flex gap-1">
            <IconButton
              label={t("common.edit")}
              size="sm"
              onClick={onEdit}
            >
              <Pencil className="size-3.5" />
            </IconButton>
            <IconButton label={t("common.delete")} size="sm" onClick={onRemove}>
              <Trash2 className="size-3.5" />
            </IconButton>
          </div>
        </div>
      </article>
    );
  };



export function MedicationsView() {
  const { t, intlLocale } = useI18n();
  const toast = useToast();
  const profile = useActiveProfile();
  const meds = useProfileCollection("medications");
  const reminders = useProfileCollection("reminders");
  const logs = useProfileCollection("medicationLogs");
  const [tab, setTab] = useState<Tab>("current");
  const [editing, setEditing] = useState<Medication | null>(null);
  const [open, setOpen] = useState(false);
  const notif = useNotificationPermission();

  const today = dosesForDay(reminders, meds, logs, new Date());
  const current = meds.filter((m) => m.active && (!m.endDate || m.endDate >= toISODate(new Date())));
  const past = meds.filter((m) => !current.includes(m));
  const sortedLogs = useMemo(() => [...logs].sort((a, b) => b.scheduledFor.localeCompare(a.scheduledFor)), [logs]);

  const save = (r: MedicationFormResult) => {
    if (!profile) return;
    const store = getStore();
    const id = editing?.id ?? createId();
    store.upsert("medications", { id, profileId: profile.id, createdAt: editing?.createdAt ?? new Date().toISOString(), ...r.medication });
    const existing = reminders.find((x) => x.medicationId === id);
    if (r.reminder) store.upsert("reminders", { id: existing?.id ?? createId(), profileId: profile.id, medicationId: id, times: r.reminder.times, days: [], enabled: r.reminder.enabled });
    else if (existing) store.remove("reminders", existing.id);
    toast(t("medications.savedMsg"));
    setOpen(false);
    setEditing(null);
  };

  const remove = (m: Medication) => {
    if (!window.confirm(t("common.confirmDelete"))) return;
    const store = getStore();
    reminders.filter((r) => r.medicationId === m.id).forEach((r) => store.remove("reminders", r.id));
    store.remove("medications", m.id);
    toast(t("medications.deleted"));
  };

  const log = (medicationId: string, reminderId: string, scheduledFor: string, status: "taken" | "skipped") => {
    if (!profile) return;
    getStore().upsert("medicationLogs", { id: createId(), profileId: profile.id, medicationId, reminderId, scheduledFor, status, loggedAt: new Date().toISOString() });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("medications.title")}
        description={t("medications.subtitle")}
        actions={
          <Button
            leftIcon={<Plus className="size-4" />}
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            {t("medications.add")}
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          <Tabs<Tab>
            label={t("medications.title")}
            value={tab}
            onChange={setTab}
            tabs={[
              { value: "current", label: t("medications.tabs.current"), count: current.length },
              { value: "past", label: t("medications.tabs.past"), count: past.length },
              { value: "log", label: t("medications.tabs.log"), count: logs.length },
            ]}
          />
          {tab !== "log" && (tab === "current" ? current : past).length === 0 && (
            <EmptyState icon={<Pill className="size-5" />} title={t("medications.empty")} description={t("medications.emptyBody")} action={<Button onClick={() => setOpen(true)}>{t("medications.add")}</Button>} />
          )}
          {tab === "current" && current.map((m) => <MedCard key={m.id} m={m} rem={reminders.find((r) => r.medicationId === m.id)} onEdit={() => { setEditing(m); setOpen(true); }} onRemove={() => remove(m)} />)}
          {tab === "past" && past.map((m) => <MedCard key={m.id} m={m} rem={reminders.find((r) => r.medicationId === m.id)} onEdit={() => { setEditing(m); setOpen(true); }} onRemove={() => remove(m)} />)}
          {tab === "log" &&
            (sortedLogs.length === 0 ? (
              <p className="text-[14px] text-text-3">{t("medications.logEmpty")}</p>
            ) : (
              <Card className="divide-y divide-line">
                {sortedLogs.map((l) => (
                  <div key={l.id} className="flex items-center gap-3 px-5 py-3">
                    {l.status === "taken" ? <Check className="size-4 text-success" aria-hidden /> : <X className="size-4 text-text-3" aria-hidden />}
                    <span className="min-w-0 flex-1 truncate text-[14px] text-text">{meds.find((m) => m.id === l.medicationId)?.name ?? "—"}</span>
                    <span className="text-[12px] text-text-3">
                      {formatDate(l.scheduledFor, intlLocale, { day: "numeric", month: "short" })} · {formatTime(l.scheduledFor, intlLocale)}
                    </span>
                    <Badge tone={l.status === "taken" ? "success" : "neutral"}>{t(`medications.${l.status}`)}</Badge>
                  </div>
                ))}
              </Card>
            ))}
        </div>

        <aside className="space-y-5">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold">
              <Clock className="size-4 text-primary" aria-hidden /> {t("dashboard.reminders.title")}
            </h2>
            {today.length === 0 ? (
              <p className="mt-3 text-[14px] text-text-2">{t("dashboard.reminders.empty")}</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {today.map((d) => (
                  <li key={d.key} className="rounded-xl border border-line bg-bg/50 p-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[13px] text-text-2">{d.time}</span>
                      <span className="min-w-0 flex-1 truncate text-[14px] text-text">{d.medication.name}</span>
                    </div>
                    <p className="mt-1 text-[12px] text-text-3">{d.medication.doseText}</p>
                    <div className="mt-2 flex gap-2">
                      {d.log ? (
                        <Badge tone={d.log.status === "taken" ? "success" : "neutral"}>{t(`medications.${d.log.status}`)}</Badge>
                      ) : (
                        <>
                          <Button size="sm" variant="subtle" onClick={() => log(d.medication.id, d.reminder.id, d.scheduledFor, "taken")}>
                            {t("medications.markTaken")}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => log(d.medication.id, d.reminder.id, d.scheduledFor, "skipped")}>
                            {t("medications.markSkipped")}
                          </Button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-[12px] leading-relaxed text-text-3">{t("medications.missedNote")}</p>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold">
              <Bell className="size-4 text-violet" aria-hidden /> {t("medications.notifications.title")}
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-text-2">{t("medications.notifications.body")}</p>
            <div className="mt-4">
              {notif.status === "granted" ? (
                <Alert tone="success">{t("medications.notifications.enabled")}</Alert>
              ) : notif.status === "denied" ? (
                <Alert tone="warning">{t("medications.notifications.denied")}</Alert>
              ) : notif.status === "unsupported" ? (
                <Alert tone="warning">{t("medications.notifications.unsupported")}</Alert>
              ) : (
                <Button variant="secondary" onClick={notif.request} leftIcon={<Bell className="size-4" />}>
                  {t("medications.notifications.enable")}
                </Button>
              )}
            </div>
          </Card>
        </aside>
      </div>

      <Modal
        open={open}
        onClose={() => {
          setOpen(false);
          setEditing(null);
        }}
        title={editing ? t("medications.editMed") : t("medications.add")}
      >
        <MedicationForm
          key={editing?.id ?? "new"}
          medication={editing ?? undefined}
          reminder={editing ? reminders.find((r) => r.medicationId === editing.id) : undefined}
          onSubmit={save}
          onCancel={() => {
            setOpen(false);
            setEditing(null);
          }}
        />
      </Modal>
    </div>
  );
}
