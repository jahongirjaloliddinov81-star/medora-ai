"use client";

import { useEffect, useRef, useState } from "react";
import { ClipboardCheck, FileText, MapPin, RotateCcw, Save, Sparkles, UserRound, HelpCircle, ListChecks, HeartPulse, AlertTriangle, Pencil } from "lucide-react";
import type { AssessmentInput, FamilyProfile, RiskLevel } from "@/types/health";
import type { AssessmentAnalysis } from "@/lib/ai/schemas";
import type { SafetyResult } from "@/lib/medical-safety";
import { useI18n } from "@/lib/localization/i18n";
import { Alert, Badge, Button, Card, LinkButton, Skeleton, useToast } from "@/components/ui";
import { RiskPanel } from "@/components/ui/risk";
import { postJSON } from "@/lib/api/client";
import { getStore, useProfileCollection, useSnapshot } from "@/lib/database/client";
import { buildProfileContext } from "@/features/health-profile/profile-context";
import { maxRisk } from "@/lib/medical-safety";
import { createId } from "@/lib/utils/id";

interface AssessResponse {
  ok: boolean;
  emergency: boolean;
  safety: SafetyResult;
  data?: AssessmentAnalysis;
  demo?: boolean;
  error?: string;
}

function Section({ icon, title, tag, children }: { icon: React.ReactNode; title: string; tag?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-[var(--radius-lg)] border border-line bg-surface p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-text-3">{icon}</span>
        <h3 className="text-[15px] font-semibold">{title}</h3>
        {tag && <span className="ml-auto">{tag}</span>}
      </div>
      {children}
    </section>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((s, i) => (
        <li key={i} className="flex gap-2.5 text-[14px] leading-relaxed text-text-2">
          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-text-3" aria-hidden />
          {s}
        </li>
      ))}
    </ul>
  );
}

export function AssessmentResult({ input, safety, profile, onEmergency, onRestart, onEdit }: {
  input: AssessmentInput;
  safety: SafetyResult;
  profile?: FamilyProfile;
  onEmergency: (reasons: string[]) => void;
  onRestart: () => void;
  onEdit: () => void;
}) {
  const { t, locale } = useI18n();
  const toast = useToast();
  const snap = useSnapshot();
  const allergies = useProfileCollection("allergies");
  const meds = useProfileCollection("medications");
  const aiAllowedInit = snap.preferences.consent.aiProcessing;
  const [loading, setLoading] = useState(aiAllowedInit);
  const [analysis, setAnalysis] = useState<AssessmentAnalysis | null>(null);
  const [demo, setDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [serverSafety, setServerSafety] = useState<SafetyResult | null>(null);
  const aiAllowed = snap.preferences.consent.aiProcessing;
  const ran = useRef(false);

  const [payload] = useState(() => ({ input, profile: buildProfileContext(profile, allergies, meds, snap.preferences.country), locale }));

  useEffect(() => {
    if (ran.current || !aiAllowed) return;
    ran.current = true;
    void postJSON<AssessResponse>("/api/ai/assess", payload).then((r) => {
      setLoading(false);
      if (!r.ok) return setError(r.error);
      if (r.data.emergency) return onEmergency(r.data.safety.reasons);
      setServerSafety(r.data.safety);
      if (r.data.ok && r.data.data) {
        setAnalysis(r.data.data);
        setDemo(Boolean(r.data.demo));
      } else setError(r.data.error ?? "unavailable");
    });
  }, [aiAllowed, payload, onEmergency]);

  const level: RiskLevel = maxRisk(safety.level, serverSafety?.level, analysis?.suggestedRisk);
  const reasons = Array.from(new Set([...(serverSafety?.reasons ?? []), ...safety.reasons]));

  const save = () => {
    if (!profile) return;
    const id = createId();
    getStore().upsert("assessments", {
      id,
      profileId: profile.id,
      createdAt: new Date().toISOString(),
      input,
      risk: level,
      reasons,
      summary: analysis?.summary,
      aiPossibilities: analysis?.possibilities.map((p) => p.name),
      nextSteps: analysis?.nextSteps ?? [t(`risk.${level}_desc`)],
      source: analysis ? (demo ? "demo" : "ai") : "rules",
    });
    setSaved(id);
    toast(t("assessment.saved"));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[24px] font-semibold">{t("assessment.resultTitle")}</h2>
          {profile && <p className="mt-1 text-[13px] text-text-3">{t("assessment.profileNote", { name: profile.name })}</p>}
        </div>
        {demo && <Badge tone="violet">{t("assessment.demoResponse")}</Badge>}
      </div>

      <RiskPanel level={level} uncertain={safety.uncertain}>
        {reasons.length > 0 && (
          <div className="mt-4">
            <p className="text-[12px] font-medium tracking-[0.08em] text-text-3 uppercase">{t("assessment.reasons")}</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {reasons.map((r) => (
                <li key={r}>
                  <Badge>{t(`safety.reason.${r}`)}</Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="mt-3 text-[12px] text-text-3">{t("assessment.rulesBased")}</p>
      </RiskPanel>

      {error && <Alert tone="warning" title={t("assessment.aiUnavailable")}>{t(`assistant.errors.${error}`) !== `assistant.errors.${error}` ? t(`assistant.errors.${error}`) : null}</Alert>}

      <div className="grid gap-5 lg:grid-cols-2">
        <Section icon={<UserRound className="size-4" />} title={t("assessment.youReported")} tag={<Badge>{t("assessment.userReported")}</Badge>}>
          <ul className="space-y-2 text-[14px] text-text-2">
            {input.regions.map((r) => (
              <li key={r.regionId} className="flex flex-wrap items-center gap-2">
                <span className="text-text">{t(`regions.${r.regionId}`)}</span>
                <span>· {t(`anatomy.sensations.${r.sensation}`)}</span>
                {r.painType && <span>· {t(`anatomy.painTypes.${r.painType}`)}</span>}
                <span className="font-mono text-[12px]">{r.intensity}/10</span>
              </li>
            ))}
            {input.symptoms.length > 0 && <li>{input.symptoms.map((s) => t(`symptoms.${s}`)).join(", ")}</li>}
            <li>
              {t(`assessment.severityOptions.${input.severity}`)} · {t(`assessment.trendOptions.${input.trend}`)} · {t(`assessment.onsetOptions.${input.onset}`)}
            </li>
            {input.description && <li className="rounded-xl border border-line bg-bg/50 p-3 italic">“{input.description}”</li>}
          </ul>
        </Section>

        <Section icon={<ListChecks className="size-4" />} title={t("assessment.nextSteps")} tag={<Badge tone={analysis ? "violet" : "success"}>{analysis ? t("assessment.aiGenerated") : t("assessment.verifiedInfo")}</Badge>}>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-9/12" />
              <Skeleton className="h-4 w-10/12" />
            </div>
          ) : (
            <Bullets items={analysis?.nextSteps ?? [t(`risk.${level}_desc`)]} />
          )}
        </Section>
      </div>

      {loading && (
        <Card className="flex items-center gap-3 p-5 text-[14px] text-text-2">
          <Sparkles className="size-4 animate-pulse text-violet" aria-hidden /> {t("assessment.analysing")}
        </Card>
      )}

      {analysis && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Section icon={<ClipboardCheck className="size-4" />} title={t("assessment.summaryTitle")} tag={<Badge tone="violet">{t("assessment.aiGenerated")}</Badge>}>
            <p className="text-[14px] leading-relaxed text-text-2">{analysis.summary}</p>
          </Section>
          {analysis.possibilities.length > 0 && (
            <Section icon={<HeartPulse className="size-4" />} title={t("assessment.possibilities")} tag={<Badge tone="violet">{t("assessment.aiGenerated")}</Badge>}>
              <p className="mb-3 text-[12px] text-warning">{t("assessment.possibilitiesNote")}</p>
              <ul className="space-y-3">
                {analysis.possibilities.map((p) => (
                  <li key={p.name}>
                    <p className="text-[14px] font-medium text-text">{p.name}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-text-2">{p.explanation}</p>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {analysis.unknowns.length > 0 && (
            <Section icon={<HelpCircle className="size-4" />} title={t("assessment.unknowns")}>
              <Bullets items={analysis.unknowns} />
            </Section>
          )}
          {analysis.selfCare.length > 0 && level === "GREEN" && (
            <Section icon={<HeartPulse className="size-4" />} title={t("assessment.selfCare")} tag={<Badge tone="violet">{t("assessment.aiGenerated")}</Badge>}>
              <Bullets items={analysis.selfCare} />
            </Section>
          )}
          {analysis.seekCareIf.length > 0 && (
            <Section icon={<AlertTriangle className="size-4 text-warning" />} title={t("assessment.seekCareIf")}>
              <Bullets items={analysis.seekCareIf} />
            </Section>
          )}
        </div>
      )}

      <p className="text-[13px] text-text-3">{t("assessment.correctSummary")}</p>
      <div className="flex flex-wrap gap-2">
        <Button leftIcon={<Save className="size-4" />} onClick={save} disabled={!!saved || loading}>
          {saved ? t("common.saved") : t("assessment.save")}
        </Button>
        <Button variant="secondary" leftIcon={<Pencil className="size-4" />} onClick={onEdit}>
          {t("assessment.editAnswers")}
        </Button>
        <LinkButton href="/health/reports?new=1" variant="secondary" leftIcon={<FileText className="size-4" />}>
          {t("assessment.createReport")}
        </LinkButton>
        <LinkButton href="/healthcare" variant="secondary" leftIcon={<MapPin className="size-4" />}>
          {t("assessment.findCare")}
        </LinkButton>
        <Button variant="ghost" leftIcon={<RotateCcw className="size-4" />} onClick={onRestart}>
          {t("assessment.newAssessment")}
        </Button>
      </div>
    </div>
  );
}
