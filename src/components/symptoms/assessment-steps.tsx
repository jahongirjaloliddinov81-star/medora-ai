"use client";

import type { AssessmentInput } from "@/types/health";
import { SYMPTOM_IDS } from "@/config/symptoms";
import { useI18n } from "@/lib/localization/i18n";
import { ChipToggle, Field, Input, Segmented, Textarea, Badge } from "@/components/ui";
import { VoiceInput } from "@/components/consultation/voice-input";
import type { InterviewQuestion } from "@/features/symptom-assessment/interview";
import type { FollowUpQuestions } from "@/lib/ai/schemas";
import { Sparkles } from "lucide-react";

export function SymptomsStep({ input, onToggle }: { input: AssessmentInput; onToggle: (id: string) => void }) {
  const { t } = useI18n();
  return (
    <div>
      <h2 className="text-[22px] font-semibold">{t("assessment.symptomsTitle")}</h2>
      <p className="mt-1 text-[14px] text-text-2">{t("assessment.symptomsHint")}</p>
      <div className="mt-6 flex flex-wrap gap-2.5">
        {SYMPTOM_IDS.map((s) => (
          <ChipToggle key={s} selected={input.symptoms.includes(s)} onClick={() => onToggle(s)} tone={s === "breathing-difficulty" || s === "chest-pain" ? "danger" : "primary"}>
            {t(`symptoms.${s}`)}
          </ChipToggle>
        ))}
      </div>
    </div>
  );
}

export function DescribeStep({ input, onChange }: { input: AssessmentInput; onChange: (text: string) => void }) {
  const { t } = useI18n();
  return (
    <div>
      <h2 className="text-[22px] font-semibold">{t("assessment.describeTitle")}</h2>
      <p className="mt-1 text-[14px] text-text-2">{t("assessment.describeHint")}</p>
      <label htmlFor="describe" className="sr-only">
        {t("assessment.describeTitle")}
      </label>
      <Textarea id="describe" value={input.description} onChange={(e) => onChange(e.target.value)} placeholder={t("assessment.describePlaceholder")} className="mt-6 min-h-[160px] text-[15px]" maxLength={4000} />
      <div className="mt-2 flex items-center justify-between">
        <VoiceInput onTranscript={(text) => onChange(input.description ? `${input.description.trim()} ${text}` : text)} />
        <span className="text-[12px] text-text-3">{input.description.length}/4000</span>
      </div>
    </div>
  );
}

export function DetailsStep({ input, started, onStarted, onPatch, severityTouched }: { input: AssessmentInput; started?: string; onStarted: (v: string) => void; onPatch: (p: Partial<AssessmentInput>) => void; severityTouched: boolean }) {
  const { t } = useI18n();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[22px] font-semibold">{t("assessment.detailsTitle")}</h2>
      </div>
      <Field label={t("assessment.started")}>
        <Segmented
          label={t("assessment.started")}
          value={started}
          onChange={onStarted}
          options={(["today", "yesterday", "days", "week", "longer"] as const).map((v) => ({ value: v, label: t(`assessment.startedOptions.${v}`) }))}
        />
      </Field>
      <Field label={t("assessment.onset")}>
        <Segmented<AssessmentInput["onset"]> label={t("assessment.onset")} value={input.onset} onChange={(v) => onPatch({ onset: v })} options={(["sudden", "gradual", "unknown"] as const).map((v) => ({ value: v, label: t(`assessment.onsetOptions.${v}`) }))} />
      </Field>
      <Field label={t("assessment.trend")}>
        <Segmented<AssessmentInput["trend"]> label={t("assessment.trend")} value={input.trend} onChange={(v) => onPatch({ trend: v })} options={(["improving", "same", "worsening", "unknown"] as const).map((v) => ({ value: v, label: t(`assessment.trendOptions.${v}`) }))} />
      </Field>
      <Field label={t("assessment.severity")} hint={!severityTouched ? t("common.required") : undefined}>
        <Segmented<AssessmentInput["severity"]>
          label={t("assessment.severity")}
          value={severityTouched ? input.severity : undefined}
          onChange={(v) => onPatch({ severity: v })}
          options={(["mild", "moderate", "severe"] as const).map((v) => ({ value: v, label: t(`assessment.severityOptions.${v}`) }))}
        />
      </Field>
      <Field label={t("assessment.pattern")}>
        <Segmented<AssessmentInput["pattern"]> label={t("assessment.pattern")} value={input.pattern} onChange={(v) => onPatch({ pattern: v })} options={(["constant", "intermittent", "unknown"] as const).map((v) => ({ value: v, label: t(`assessment.patternOptions.${v}`) }))} />
      </Field>
      <Field label={t("assessment.triggers")} htmlFor="triggers" optional optionalLabel={t("common.optional")}>
        <Input id="triggers" value={input.triggers ?? ""} onChange={(e) => onPatch({ triggers: e.target.value })} placeholder={t("assessment.triggersPlaceholder")} maxLength={500} />
      </Field>
    </div>
  );
}

export function QuestionsStep({ input, questions, onAnswer, aiQuestions, aiLoading, aiDemo }: {
  input: AssessmentInput;
  questions: InterviewQuestion[];
  onAnswer: (qid: string, value: string) => void;
  aiQuestions?: FollowUpQuestions["questions"];
  aiLoading?: boolean;
  aiDemo?: boolean;
}) {
  const { t } = useI18n();
  return (
    <div>
      <h2 className="text-[22px] font-semibold">{t("assessment.questionsTitle")}</h2>
      <p className="mt-1 text-[14px] text-text-2">{t("assessment.questionsHint")}</p>
      {questions.length === 0 && !aiQuestions?.length && !aiLoading ? (
        <p className="mt-6 text-[14px] text-text-3">{t("assessment.noQuestions")}</p>
      ) : (
        <ol className="mt-6 space-y-4">
          {questions.map((q, i) => (
            <li key={q.id} className="rounded-[var(--radius-lg)] border border-line bg-bg/50 p-4">
              <p className="text-[15px] font-medium text-text">
                <span className="mr-2 font-mono text-[12px] text-text-3">{String(i + 1).padStart(2, "0")}</span>
                {t(`interview.${q.id}.q`)}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {q.options.map((o) => (
                  <ChipToggle key={o.value} selected={input.answers[q.id] === o.value} onClick={() => onAnswer(q.id, o.value)}>
                    {t(`interview.${q.id}.${o.value}`)}
                  </ChipToggle>
                ))}
              </div>
            </li>
          ))}
          {aiQuestions?.map((q) => (
            <li key={`ai-${q.id}`} className="rounded-[var(--radius-lg)] border border-violet/25 bg-violet/[0.04] p-4">
              <div className="mb-2 flex items-center gap-2">
                <Badge tone="violet">
                  <Sparkles className="size-3" aria-hidden /> {aiDemo ? t("assistant.demoBadge") : t("assessment.aiGenerated")}
                </Badge>
              </div>
              <p className="text-[15px] font-medium text-text">{q.text}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {q.options.map((o) => (
                  <ChipToggle key={o} selected={input.answers[`ai:${q.id}`] === o} onClick={() => onAnswer(`ai:${q.id}`, o)}>
                    {o}
                  </ChipToggle>
                ))}
              </div>
            </li>
          ))}
          {aiLoading && <li className="skeleton h-24 rounded-[var(--radius-lg)]" aria-hidden />}
        </ol>
      )}
    </div>
  );
}
