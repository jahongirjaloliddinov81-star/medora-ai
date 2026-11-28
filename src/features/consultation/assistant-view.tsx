"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ClipboardList, History, Plus, Save, SendHorizonal, Trash2, PersonStanding, ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/localization/i18n";
import { getStore, useActiveProfile, useProfileCollection, useSnapshot } from "@/lib/database/client";
import { buildProfileContext } from "@/features/health-profile/profile-context";
import { getCountry } from "@/config/countries";
import { Alert, Badge, Button, Card, Field, IconButton, Modal, Segmented, Textarea, useToast } from "@/components/ui";
import { RiskPanel } from "@/components/ui/risk";
import { ChatMessage } from "@/components/consultation/chat-message";
import { VoiceInput } from "@/components/consultation/voice-input";
import { EmergencyScreen } from "@/components/emergency/emergency-screen";
import { AssessmentResult } from "@/components/symptoms/assessment-result";
import { LogoMark } from "@/components/brand/logo";
import { evaluateSafety } from "@/lib/medical-safety";
import { formatDate } from "@/lib/utils/date";
import { useConsultation } from "./use-consultation";
import type { AssessmentInput, ConsultationSession } from "@/types/health";
import { EMPTY_INPUT } from "@/features/symptom-assessment/use-assessment";

export function AssistantView() {
  const { t, m, locale } = useI18n();
  const toast = useToast();
  const snap = useSnapshot();
  const profile = useActiveProfile();
  const allergies = useProfileCollection("allergies");
  const meds = useProfileCollection("medications");
  const sessions = useProfileCollection("consultations");
  const country = getCountry(snap.preferences.country);
  const profileContext = useMemo(() => buildProfileContext(profile, allergies, meds, snap.preferences.country), [profile, allergies, meds, snap.preferences.country]);
  const c = useConsultation({ profile, profileContext, locale, aiAllowed: snap.preferences.consent.aiProcessing });
  const [draft, setDraft] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [summaryInput, setSummaryInput] = useState<AssessmentInput | null>(null);
  const [editable, setEditable] = useState<AssessmentInput>(EMPTY_INPUT);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [c.state.messages.length, c.state.sending]);

  const submit = () => {
    if (!draft.trim()) return;
    void c.send(draft);
    setDraft("");
  };

  const save = () => {
    if (!profile || c.state.messages.length === 0) return;
    const existing = sessions.find((s) => s.id === c.state.id);
    getStore().upsert("consultations", c.toSession(profile.id, existing?.createdAt));
    toast(t("assistant.saved"));
  };

  const openSummary = () => {
    setEditable({ ...EMPTY_INPUT, description: c.userText.slice(0, 4000) });
    setSummaryInput(null);
    setSummaryOpen(true);
  };

  if (c.state.emergencyReasons) {
    return <EmergencyScreen reasons={c.state.emergencyReasons} onBack={c.resumeAfterEmergency} />;
  }

  const empty = c.state.messages.length === 0;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section className="flex min-h-[calc(100dvh-12rem)] flex-col rounded-[var(--radius-xl)] border border-line bg-surface/60" aria-label={t("assistant.title")}>
        <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
          <div className="min-w-0 flex-1">
            <h1 className="text-[17px] font-semibold">{t("assistant.title")}</h1>
            {profile && <p className="text-[12px] text-text-3">{t("assistant.contextFor", { name: profile.name })}</p>}
          </div>
          <IconButton label={t("assistant.history")} variant="outline" size="sm" className="xl:hidden" onClick={() => setHistoryOpen(true)}>
            <History className="size-4" />
          </IconButton>
          <Button size="sm" variant="ghost" leftIcon={<Save className="size-3.5" />} onClick={save} disabled={empty}>
            {t("common.save")}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            leftIcon={<Trash2 className="size-3.5" />}
            disabled={empty}
            onClick={() => {
              if (window.confirm(t("assistant.clearConfirm"))) c.reset();
            }}
          >
            {t("common.clear")}
          </Button>
          <Button size="sm" variant="secondary" leftIcon={<Plus className="size-3.5" />} onClick={c.reset}>
            {t("assistant.newChat")}
          </Button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-6 md:px-6" aria-live="polite">
          {empty ? (
            <div className="mx-auto flex max-w-xl flex-col items-center py-8 text-center">
              <LogoMark className="size-14" />
              <p className="mt-6 text-[18px] leading-relaxed text-text">{t("assistant.welcome", { name: snap.account.preferredName ? `, ${snap.account.preferredName}` : "" })}</p>
              <p className="mt-3 text-[13px] text-text-3">{t("assistant.welcomeNote", { number: country.primaryEmergency.number })}</p>
              {!snap.preferences.consent.aiProcessing && (
                <Alert tone="warning" className="mt-6 text-left">
                  {t("assessment.aiOff")}
                </Alert>
              )}
              <div className="mt-8 grid w-full gap-2 sm:grid-cols-2">
                {m.assistant.suggestions.map((s) => (
                  <button key={s} type="button" onClick={() => void c.send(s)} className="rounded-xl border border-line bg-bg/50 px-4 py-3 text-left text-[14px] text-text-2 transition-colors hover:border-primary/30 hover:text-text">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            c.state.messages.map((msg) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                onPickQuestion={(q) => {
                  setDraft((d) => (d ? d : `${q} `));
                  inputRef.current?.focus();
                }}
              />
            ))
          )}
          {c.state.sending && (
            <div className="flex items-center gap-3 text-[13px] text-text-2" role="status">
              <LogoMark className="size-8" />
              <span className="flex gap-1" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <span key={i} className="size-1.5 animate-bounce rounded-full bg-primary" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </span>
              {t("assistant.thinking")}
            </div>
          )}
          <div ref={endRef} />
        </div>

        {c.state.readyToSummarize && (
          <div className="mx-4 mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/[0.06] px-4 py-3 md:mx-6">
            <p className="text-[14px] text-text">{t("assistant.summarize")}</p>
            <Button size="sm" leftIcon={<ClipboardList className="size-4" />} onClick={openSummary}>
              {t("assistant.summarize")}
            </Button>
          </div>
        )}

        <form
          className="border-t border-line p-3 md:p-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label htmlFor="chat-input" className="sr-only">
            {t("assistant.placeholder")}
          </label>
          <div className="rounded-2xl border border-line bg-bg/70 p-2 focus-within:border-primary/50">
            <Textarea
              ref={inputRef}
              id="chat-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              placeholder={t("assistant.placeholder")}
              maxLength={4000}
              rows={2}
              className="min-h-[52px] resize-none border-0 bg-transparent focus:ring-0"
            />
            <div className="flex items-center justify-between gap-2 px-1">
              <VoiceInput onTranscript={(text) => setDraft((d) => (d ? `${d.trim()} ${text}` : text))} />
              <Button type="submit" disabled={!draft.trim() || c.state.sending} rightIcon={<SendHorizonal className="size-4" />}>
                {t("assistant.send")}
              </Button>
            </div>
          </div>
          <p className="mt-2 text-center text-[11px] text-text-3">{t("common.notMedicalAdvice")}</p>
        </form>
      </section>

      <aside className="space-y-5" aria-label={t("assistant.riskNow")}>
        {!empty && <RiskPanel level={c.state.risk} />}
        <Card className="p-5">
          <p className="flex items-start gap-2 text-[14px] font-semibold">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> {t("assessment.rulesBased")}
          </p>
          <div className="mt-4 space-y-2">
            <Button variant="secondary" className="w-full" leftIcon={<ClipboardList className="size-4" />} onClick={openSummary} disabled={empty}>
              {t("assistant.summarize")}
            </Button>
            <Link href="/symptoms" className="flex h-10 items-center justify-center gap-2 rounded-xl border border-line text-[14px] text-text-2 hover:text-text">
              <PersonStanding className="size-4" aria-hidden /> {t("assistant.openAssessment")}
            </Link>
          </div>
        </Card>
        <div className="hidden xl:block">
          <HistoryList onLoad={c.load} activeId={c.state.id} />
        </div>
      </aside>

      <Modal open={historyOpen} onClose={() => setHistoryOpen(false)} title={t("assistant.history")}>
        <HistoryList
          onLoad={(s) => {
            c.load(s);
            setHistoryOpen(false);
          }}
          activeId={c.state.id}
          bare
        />
      </Modal>

      <Modal open={summaryOpen} onClose={() => setSummaryOpen(false)} title={t("assistant.summarize")} size="lg">
        {summaryInput ? (
          <AssessmentResult
            input={summaryInput}
            safety={evaluateSafety({ text: summaryInput.description, symptoms: [], regions: [], severity: summaryInput.severity, onset: summaryInput.onset, trend: summaryInput.trend, ageYears: profileContext.ageYears, ageMonths: profileContext.ageMonths, pregnant: profileContext.pregnant }, { final: true })}
            profile={profile}
            onEmergency={() => setSummaryOpen(false)}
            onRestart={() => setSummaryInput(null)}
            onEdit={() => setSummaryInput(null)}
          />
        ) : (
          <div className="space-y-5">
            <p className="text-[14px] text-text-2">{t("assessment.correctSummary")}</p>
            <Field label={t("assessment.describeTitle")} htmlFor="sum-desc">
              <Textarea id="sum-desc" value={editable.description} onChange={(e) => setEditable({ ...editable, description: e.target.value })} className="min-h-[140px]" maxLength={4000} />
            </Field>
            <Field label={t("assessment.severity")}>
              <Segmented label={t("assessment.severity")} value={editable.severity} onChange={(v) => setEditable({ ...editable, severity: v })} options={(["mild", "moderate", "severe"] as const).map((v) => ({ value: v, label: t(`assessment.severityOptions.${v}`) }))} />
            </Field>
            <Field label={t("assessment.trend")}>
              <Segmented label={t("assessment.trend")} value={editable.trend} onChange={(v) => setEditable({ ...editable, trend: v })} options={(["improving", "same", "worsening", "unknown"] as const).map((v) => ({ value: v, label: t(`assessment.trendOptions.${v}`) }))} />
            </Field>
            <Field label={t("assessment.onset")}>
              <Segmented label={t("assessment.onset")} value={editable.onset} onChange={(v) => setEditable({ ...editable, onset: v })} options={(["sudden", "gradual", "unknown"] as const).map((v) => ({ value: v, label: t(`assessment.onsetOptions.${v}`) }))} />
            </Field>
            <div className="flex justify-end">
              <Button onClick={() => setSummaryInput(editable)} disabled={editable.description.trim().length < 3}>
                {t("assessment.analyse")}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );

}

function HistoryList({ onLoad, activeId, bare }: { onLoad: (s: ConsultationSession) => void; activeId: string; bare?: boolean }) {
  const { t, intlLocale } = useI18n();
  const sessions = useProfileCollection("consultations");
    const list = [...sessions].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const body = list.length === 0 ? (
      <p className="text-[13px] text-text-3">{t("assistant.noHistory")}</p>
    ) : (
      <ul className="space-y-1.5">
        {list.map((s) => (
          <li key={s.id}>
            <button type="button" onClick={() => onLoad(s)} className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${s.id === activeId ? "border-primary/30 bg-primary/[0.05]" : "border-line hover:bg-white/[0.03]"}`}>
              <span className="line-clamp-1 text-[14px] text-text">{s.title || t("assistant.newChat")}</span>
              <span className="mt-0.5 flex items-center gap-2 text-[12px] text-text-3">
                {formatDate(s.updatedAt, intlLocale)} · {t("history.messages", { n: s.messages.length })}
                {s.risk && s.risk !== "GREEN" && <Badge tone={s.risk === "RED" ? "danger" : "warning"}>{t(`risk.${s.risk}`)}</Badge>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    );
    if (bare) return body;
    return (
      <Card className="p-5">
        <p className="mb-3 flex items-center gap-2 text-[14px] font-semibold">
          <History className="size-4 text-text-3" aria-hidden /> {t("assistant.history")}
        </p>
        {body}
      </Card>
    );
}
