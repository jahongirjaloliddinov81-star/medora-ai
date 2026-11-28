"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardList, MessageSquareText, Trash2 } from "lucide-react";
import type { RiskLevel, SymptomAssessment } from "@/types/health";
import { useI18n } from "@/lib/localization/i18n";
import { getStore, useProfileCollection } from "@/lib/database/client";
import { Badge, Button, Card, EmptyState, LinkButton, Modal, PageHeader, Segmented, useToast } from "@/components/ui";
import { RiskBadge, RiskPanel } from "@/components/ui/risk";
import { formatDate, formatTime } from "@/lib/utils/date";

export function SymptomHistoryView() {
  const { t, intlLocale } = useI18n();
  const toast = useToast();
  const assessments = useProfileCollection("assessments");
  const consultations = useProfileCollection("consultations");
  const [filter, setFilter] = useState<"ALL" | RiskLevel>("ALL");
  const [open, setOpen] = useState<SymptomAssessment | null>(null);

  const list = useMemo(() => [...assessments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).filter((a) => filter === "ALL" || a.risk === filter), [assessments, filter]);

  const remove = (a: SymptomAssessment) => {
    if (!window.confirm(t("history.deleteConfirm"))) return;
    getStore().remove("assessments", a.id);
    setOpen(null);
    toast(t("history.deleted"));
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t("history.title")} description={t("history.subtitle")} actions={<LinkButton href="/symptoms">{t("history.start")}</LinkButton>} />
      <Segmented<"ALL" | RiskLevel>
        label={t("common.filter")}
        value={filter}
        onChange={setFilter}
        options={[
          { value: "ALL", label: t("history.filterRisk") },
          { value: "RED", label: t("risk.RED") },
          { value: "YELLOW", label: t("risk.YELLOW") },
          { value: "GREEN", label: t("risk.GREEN") },
        ]}
      />

      {assessments.length === 0 ? (
        <EmptyState icon={<ClipboardList className="size-5" />} title={t("history.empty")} description={t("history.emptyBody")} action={<LinkButton href="/symptoms">{t("history.start")}</LinkButton>} />
      ) : (
        <ol className="relative space-y-3 before:absolute before:top-3 before:bottom-3 before:left-[11px] before:w-px before:bg-line md:before:left-[13px]">
          {list.map((a) => (
            <li key={a.id} className="relative pl-9 md:pl-11">
              <span
                className={`absolute top-5 left-[5px] size-3.5 rounded-full border-2 border-bg md:left-[7px] ${a.risk === "RED" ? "bg-emergency" : a.risk === "YELLOW" ? "bg-warning" : "bg-success"}`}
                aria-hidden
              />
              <button type="button" onClick={() => setOpen(a)} className="w-full rounded-[var(--radius-lg)] border border-line bg-surface p-4 text-left transition-colors hover:border-line-strong">
                <div className="flex flex-wrap items-center gap-2">
                  <RiskBadge level={a.risk} />
                  {a.source === "demo" && <Badge tone="violet">{t("common.demo")}</Badge>}
                  <span className="ml-auto text-[12px] text-text-3">
                    {formatDate(a.createdAt, intlLocale)} · {formatTime(a.createdAt, intlLocale)}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-[15px] text-text">{a.summary ?? a.input.description ?? "—"}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {a.input.regions.map((r) => (
                    <Badge key={r.regionId} tone="primary">
                      {t(`regions.${r.regionId}`)}
                    </Badge>
                  ))}
                  {a.input.symptoms.map((s) => (
                    <Badge key={s}>{t(`symptoms.${s}`)}</Badge>
                  ))}
                </div>
              </button>
            </li>
          ))}
        </ol>
      )}

      {consultations.length > 0 && (
        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold">
            <MessageSquareText className="size-4 text-text-3" aria-hidden /> {t("history.consultations")}
          </h2>
          <ul className="divide-y divide-line">
            {[...consultations]
              .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
              .map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] text-text">{c.title || "—"}</p>
                    <p className="text-[12px] text-text-3">
                      {formatDate(c.updatedAt, intlLocale)} · {t("history.messages", { n: c.messages.length })}
                    </p>
                  </div>
                  {c.risk && <RiskBadge level={c.risk} />}
                  <Link href="/assistant" className="text-[13px] text-primary hover:underline">
                    {t("common.open")}
                  </Link>
                </li>
              ))}
          </ul>
        </Card>
      )}

      <Modal
        open={!!open}
        onClose={() => setOpen(null)}
        title={t("history.details")}
        description={open ? `${formatDate(open.createdAt, intlLocale)} · ${formatTime(open.createdAt, intlLocale)}` : undefined}
        footer={
          open && (
            <>
              <Button variant="ghost" leftIcon={<Trash2 className="size-4" />} onClick={() => remove(open)}>
                {t("common.delete")}
              </Button>
              <LinkButton href="/health/reports?new=1" variant="secondary">
                {t("assessment.createReport")}
              </LinkButton>
            </>
          )
        }
      >
        {open && (
          <div className="space-y-5">
            <RiskPanel level={open.risk}>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {open.reasons.map((r) => (
                  <li key={r}>
                    <Badge>{t(`safety.reason.${r}`)}</Badge>
                  </li>
                ))}
              </ul>
            </RiskPanel>
            {open.summary && <p className="text-[14px] leading-relaxed text-text-2">{open.summary}</p>}
            <dl className="grid gap-4 text-[14px] sm:grid-cols-2">
              <div>
                <dt className="text-[12px] text-text-3">{t("history.regions")}</dt>
                <dd className="mt-1 text-text">{open.input.regions.map((r) => `${t(`regions.${r.regionId}`)} (${r.intensity}/10)`).join(", ") || "—"}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-text-3">{t("history.symptoms")}</dt>
                <dd className="mt-1 text-text">{open.input.symptoms.map((s) => t(`symptoms.${s}`)).join(", ") || "—"}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-text-3">{t("assessment.severity")}</dt>
                <dd className="mt-1 text-text">{t(`assessment.severityOptions.${open.input.severity}`)}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-text-3">{t("assessment.trend")}</dt>
                <dd className="mt-1 text-text">{t(`assessment.trendOptions.${open.input.trend}`)}</dd>
              </div>
            </dl>
            {open.input.description && <blockquote className="rounded-xl border border-line bg-bg/50 p-3 text-[14px] text-text-2 italic">“{open.input.description}”</blockquote>}
            {open.aiPossibilities && open.aiPossibilities.length > 0 && (
              <div>
                <p className="text-[13px] font-semibold">{t("assessment.possibilities")}</p>
                <p className="text-[12px] text-warning">{t("assessment.possibilitiesNote")}</p>
                <p className="mt-1 text-[14px] text-text-2">{open.aiPossibilities.join(", ")}</p>
              </div>
            )}
            <div>
              <p className="text-[13px] font-semibold">{t("assessment.nextSteps")}</p>
              <ul className="mt-1 list-inside list-disc text-[14px] text-text-2">
                {open.nextSteps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
