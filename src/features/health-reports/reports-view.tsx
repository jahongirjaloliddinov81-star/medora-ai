"use client";

import { useMemo, useState } from "react";
import { Download, FileText, Plus, Printer, Share2, Sparkles, Trash2, X } from "lucide-react";
import type { DoctorReport, ReportSection } from "@/types/health";
import { useI18n } from "@/lib/localization/i18n";
import { getStore, useActiveProfile, useProfileCollection, useSnapshot } from "@/lib/database/client";
import { Alert, Badge, Button, Checkbox, EmptyState, Field, IconButton, Input, Modal, PageHeader, Textarea, useToast } from "@/components/ui";
import { ReportDocument } from "@/components/health/report-document";
import { buildReportData, reportDataToText } from "./report-data";
import { buildProfileContext } from "@/features/health-profile/profile-context";
import { postJSON } from "@/lib/api/client";
import type { DoctorReportNarrative } from "@/lib/ai/schemas";
import { formatDate } from "@/lib/utils/date";
import { createId } from "@/lib/utils/id";

const SECTIONS: ReportSection[] = ["profile", "allergies", "medications", "conditions", "assessments", "temperature", "journal"];

function emptyDraft(): DoctorReport {
  return { id: createId(), profileId: "", createdAt: new Date().toISOString(), title: "", mainConcern: "", assessmentIds: [], includeSections: [...SECTIONS], questionsForDoctor: [] };
}

export function ReportsView() {
  const { t, locale, intlLocale } = useI18n();
  const toast = useToast();
  const snap = useSnapshot();
  const profile = useActiveProfile();
  const reports = useProfileCollection("reports");
  const allergies = useProfileCollection("allergies");
  const medications = useProfileCollection("medications");
  const assessments = useProfileCollection("assessments");
  const journal = useProfileCollection("journal");
  const [draft, setDraft] = useState<DoctorReport | null>(() => (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("new") ? { ...emptyDraft(), assessmentIds: [] } : null));
  const [viewing, setViewing] = useState<DoctorReport | null>(null);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState<"pdf" | "ai" | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const src = { profile, allergies, medications, assessments, journal };
  const draftData = useMemo(() => (draft ? buildReportData(draft, src) : null), [draft, src.profile, allergies, medications, assessments, journal]); // eslint-disable-line react-hooks/exhaustive-deps
  const viewData = viewing ? buildReportData(viewing, src) : null;

  const start = () => setDraft({ ...emptyDraft(), assessmentIds: assessments.slice(0, 3).map((a) => a.id) });

  const save = () => {
    if (!draft || !profile) return;
    const report = { ...draft, profileId: profile.id, title: draft.title.trim() || t("reports.doc.header") };
    getStore().upsert("reports", report);
    toast(t("reports.savedMsg"));
    setDraft(null);
    setViewing(report);
  };

  const labels = {
    t,
    date: (iso: string) => formatDate(iso, intlLocale, { day: "numeric", month: "short", year: "numeric" }),
  };

  const makePdf = async (report: DoctorReport) => {
    setBusy("pdf");
    try {
      const { renderReportPdf } = await import("@/components/health/report-pdf");
      return await renderReportPdf(buildReportData(report, src), labels);
    } finally {
      setBusy(null);
    }
  };

  const download = async (report: DoctorReport) => {
    const blob = await makePdf(report);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(report.title || "medora-report").replace(/[^\p{L}\p{N}-]+/gu, "-").slice(0, 60)}.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const share = async (report: DoctorReport) => {
    const blob = await makePdf(report);
    const file = new File([blob], "medora-report.pdf", { type: "application/pdf" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: report.title });
      } catch {
        /* user cancelled */
      }
    } else {
      await download(report);
    }
  };

  const aiOverview = async () => {
    if (!draft || !draftData) return;
    setBusy("ai");
    setAiError(null);
    const r = await postJSON<{ ok: boolean; data?: DoctorReportNarrative; error?: string }>("/api/ai/report", {
      data: reportDataToText(draftData, (k) => t(k)),
      profile: buildProfileContext(profile, allergies, medications, snap.preferences.country),
      locale,
    });
    setBusy(null);
    if (r.ok && r.data.ok && r.data.data) {
      const d = r.data.data;
      setDraft({ ...draft, aiOverview: d.overview, questionsForDoctor: Array.from(new Set([...draft.questionsForDoctor, ...d.questionsToConsider])).slice(0, 12) });
    } else setAiError(r.ok ? (r.data.error ?? "unavailable") : r.error);
  };

  const toggleSection = (s: ReportSection) => draft && setDraft({ ...draft, includeSections: draft.includeSections.includes(s) ? draft.includeSections.filter((x) => x !== s) : [...draft.includeSections, s] });

  return (
    <div className="space-y-6">
      <PageHeader title={t("reports.title")} description={t("reports.subtitle")} actions={<Button leftIcon={<Plus className="size-4" />} onClick={start}>{t("reports.create")}</Button>} />

      {reports.length === 0 ? (
        <EmptyState icon={<FileText className="size-5" />} title={t("reports.empty")} description={t("reports.emptyBody")} action={<Button onClick={start}>{t("reports.create")}</Button>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[...reports]
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .map((r) => (
              <article key={r.id} className="flex flex-col rounded-[var(--radius-lg)] border border-line bg-surface p-5">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 text-warning">
                    <FileText className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-[15px] font-semibold">{r.title}</h2>
                    <p className="text-[12px] text-text-3">{formatDate(r.createdAt, intlLocale)}</p>
                  </div>
                  <IconButton
                    label={t("common.delete")}
                    size="sm"
                    onClick={() => {
                      if (window.confirm(t("common.confirmDelete"))) {
                        getStore().remove("reports", r.id);
                        toast(t("reports.deleted"));
                      }
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </IconButton>
                </div>
                <p className="mt-3 line-clamp-2 flex-1 text-[14px] text-text-2">{r.mainConcern || "—"}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {r.aiOverview && <Badge tone="violet">{t("reports.doc.aiGenerated")}</Badge>}
                  <Badge>{t("reports.include")}: {r.includeSections.length}</Badge>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setViewing(r)}>
                    {t("reports.preview")}
                  </Button>
                  <Button size="sm" variant="ghost" leftIcon={<Download className="size-3.5" />} loading={busy === "pdf"} onClick={() => void download(r)}>
                    PDF
                  </Button>
                </div>
              </article>
            ))}
        </div>
      )}

      {/* Builder */}
      <Modal open={!!draft} onClose={() => setDraft(null)} title={t("reports.builder")} size="lg" footer={<><Button variant="ghost" onClick={() => setDraft(null)}>{t("common.cancel")}</Button><Button onClick={save}>{t("reports.generate")}</Button></>}>
        {draft && draftData && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-5">
              <Field label={t("reports.reportTitle")} htmlFor="r-title">
                <Input id="r-title" value={draft.title} placeholder={t("reports.reportTitlePlaceholder")} onChange={(e) => setDraft({ ...draft, title: e.target.value })} maxLength={160} />
              </Field>
              <Field label={t("reports.mainConcern")} htmlFor="r-concern">
                <Textarea id="r-concern" value={draft.mainConcern} placeholder={t("reports.mainConcernPlaceholder")} onChange={(e) => setDraft({ ...draft, mainConcern: e.target.value })} maxLength={2000} />
              </Field>
              <fieldset>
                <legend className="mb-2 text-[13px] font-medium">{t("reports.include")}</legend>
                <div className="grid grid-cols-2 gap-2.5">
                  {SECTIONS.map((s) => (
                    <Checkbox key={s} checked={draft.includeSections.includes(s)} onChange={() => toggleSection(s)} label={t(`reports.sections.${s}`)} />
                  ))}
                </div>
              </fieldset>
              {draft.includeSections.includes("assessments") && assessments.length > 0 && (
                <fieldset>
                  <legend className="mb-2 text-[13px] font-medium">{t("reports.selectAssessments")}</legend>
                  <div className="space-y-2">
                    {assessments.map((a) => (
                      <Checkbox
                        key={a.id}
                        checked={draft.assessmentIds.includes(a.id)}
                        onChange={(v) => setDraft({ ...draft, assessmentIds: v ? [...draft.assessmentIds, a.id] : draft.assessmentIds.filter((x) => x !== a.id) })}
                        label={`${formatDate(a.createdAt, intlLocale)} · ${t(`risk.${a.risk}`)}`}
                        description={(a.summary ?? a.input.description).slice(0, 90)}
                      />
                    ))}
                  </div>
                </fieldset>
              )}
              <Field label={t("reports.questions")}>
                <div className="flex gap-2">
                  <Input
                    value={question}
                    placeholder={t("reports.questionPlaceholder")}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && question.trim()) {
                        e.preventDefault();
                        setDraft({ ...draft, questionsForDoctor: [...draft.questionsForDoctor, question.trim()] });
                        setQuestion("");
                      }
                    }}
                    maxLength={300}
                  />
                  <Button
                    variant="secondary"
                    aria-label={t("common.add")}
                    onClick={() => {
                      if (!question.trim()) return;
                      setDraft({ ...draft, questionsForDoctor: [...draft.questionsForDoctor, question.trim()] });
                      setQuestion("");
                    }}
                  >
                    <Plus className="size-4" />
                  </Button>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {draft.questionsForDoctor.map((q, i) => (
                    <li key={`${q}-${i}`} className="flex items-start gap-2 rounded-lg border border-line px-3 py-2 text-[13px]">
                      <span className="flex-1">{q}</span>
                      <button type="button" aria-label={t("common.remove")} onClick={() => setDraft({ ...draft, questionsForDoctor: draft.questionsForDoctor.filter((_, j) => j !== i) })} className="text-text-3 hover:text-text">
                        <X className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </Field>
              <Field label={t("reports.notes")} htmlFor="r-notes" optional optionalLabel={t("common.optional")}>
                <Textarea id="r-notes" value={draft.notes ?? ""} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} maxLength={4000} />
              </Field>
              {snap.preferences.consent.aiProcessing && (
                <div className="space-y-2">
                  <Button variant="subtle" leftIcon={<Sparkles className="size-4" />} loading={busy === "ai"} onClick={() => void aiOverview()}>
                    {t("reports.aiOverview")}
                  </Button>
                  <p className="text-[12px] text-text-3">{t("reports.aiOverviewNote")}</p>
                  {aiError && <Alert tone="warning">{t(`assistant.errors.${aiError}`)}</Alert>}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="mb-2 text-[12px] font-medium tracking-[0.08em] text-text-3 uppercase">{t("reports.preview")}</p>
              <div className="max-h-[70vh] overflow-y-auto rounded-2xl border border-line bg-slate-100 p-2">
                <div className="origin-top scale-[0.92]">
                  <ReportDocument data={draftData} />
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Viewer */}
      {viewing && viewData && (
        <div className="fixed inset-0 z-[80] overflow-y-auto bg-black/70 backdrop-blur-sm print:static print:bg-white">
          <div className="no-print sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-line bg-bg/90 px-4 py-3 backdrop-blur">
            <p className="mr-auto truncate text-[14px] font-medium">{viewing.title}</p>
            <Button size="sm" variant="secondary" leftIcon={<Printer className="size-4" />} onClick={() => window.print()}>
              {t("reports.printPage")}
            </Button>
            <Button size="sm" variant="secondary" leftIcon={<Download className="size-4" />} loading={busy === "pdf"} onClick={() => void download(viewing)}>
              {t("reports.downloadPdf")}
            </Button>
            <Button size="sm" variant="secondary" leftIcon={<Share2 className="size-4" />} onClick={() => void share(viewing)}>
              {t("reports.shareReport")}
            </Button>
            <IconButton label={t("common.close")} onClick={() => setViewing(null)}>
              <X className="size-5" />
            </IconButton>
          </div>
          <p className="no-print px-4 pt-3 text-center text-[12px] text-text-3">{t("reports.shareNote")}</p>
          <div className="p-4 md:p-8">
            <ReportDocument data={viewData} />
          </div>
        </div>
      )}
    </div>
  );
}
