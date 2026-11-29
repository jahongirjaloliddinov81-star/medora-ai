"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useI18n } from "@/lib/localization/i18n";
import { useActiveProfile, useSnapshot } from "@/lib/database/client";
import { Badge, Button, Card, Modal, PageHeader } from "@/components/ui";
import { RiskBadge } from "@/components/ui/risk";
import { RegionSelector, SelectedRegions } from "@/components/anatomy/region-selector";
import { RegionDetailPanel } from "@/components/symptoms/region-detail-panel";
import { DescribeStep, DetailsStep, QuestionsStep, SymptomsStep } from "@/components/symptoms/assessment-steps";
import { AssessmentResult } from "@/components/symptoms/assessment-result";
import { EmergencyScreen } from "@/components/emergency/emergency-screen";
import { useMediaQuery } from "@/hooks/use-device";
import { postJSON } from "@/lib/api/client";
import { buildProfileContext } from "@/features/health-profile/profile-context";
import { useProfileCollection } from "@/lib/database/client";
import type { FollowUpQuestions } from "@/lib/ai/schemas";
import { STEPS, useAssessment, type Step } from "./use-assessment";
import { cn } from "@/lib/utils/cn";

export function SymptomExplorer() {
  const { t, locale } = useI18n();
  const profile = useActiveProfile();
  const snap = useSnapshot();
  const allergies = useProfileCollection("allergies");
  const meds = useProfileCollection("medications");
  const a = useAssessment(profile);
  const [focused, setFocused] = useState<string | undefined>();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [dismissedFlags, setDismissedFlags] = useState<string>("");
  const [serverEmergency, setServerEmergency] = useState<string[] | null>(null);
  const [ai, setAi] = useState<{ loading: boolean; questions?: FollowUpQuestions["questions"]; demo?: boolean }>({ loading: false });
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const selectedIds = a.input.regions.map((r) => r.regionId);
  const focusedId = focused && selectedIds.includes(focused) ? focused : selectedIds[selectedIds.length - 1];
  const focusedDetail = a.input.regions.find((r) => r.regionId === focusedId);

  // Emergency override: any RED flag interrupts the flow immediately.
  const flagSignature = a.safety.emergency ? a.safety.reasons.slice().sort().join("|") : "";
  const showEmergency = Boolean(serverEmergency) || (a.safety.emergency && flagSignature !== dismissedFlags);

  useEffect(() => {
    if (showEmergency) window.scrollTo({ top: 0 });
  }, [showEmergency]);

  const onPickRegion = (id: string, structure: string | null) => {
    const adding = !selectedIds.includes(id);
    a.pickRegion(id, structure);
    if (adding || structure) {
      setFocused(id);
      if (!isDesktop) setSheetOpen(true);
    }
  };

  const onToggleRegion = (id: string) => {
    const adding = !selectedIds.includes(id);
    a.toggleRegion(id);
    if (adding) {
      setFocused(id);
      if (!isDesktop) setSheetOpen(true);
    }
  };

  const stepIndex = STEPS.indexOf(a.step);
  const canNext = a.step !== "details" || a.severityTouched;

  const goto = (s: Step) => {
    a.setStep(s);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const next = () => {
    const n = STEPS[stepIndex + 1];
    if (!n) return;
    if (n === "questions" && snap.preferences.consent.aiProcessing && a.safety.level !== "RED") {
      setAi({ loading: true });
      void postJSON<{ ok: boolean; data?: FollowUpQuestions; demo?: boolean }>("/api/ai/followups", {
        input: a.input,
        profile: buildProfileContext(profile, allergies, meds, snap.preferences.country),
        locale,
        ruleRisk: a.safety.level,
      }).then((r) => setAi({ loading: false, questions: r.ok && r.data.ok ? r.data.data?.questions : undefined, demo: r.ok ? r.data.demo : undefined }));
    }
    goto(n);
  };
  const back = () => {
    const p = STEPS[stepIndex - 1];
    if (p) goto(p);
  };

  const onServerEmergency = useCallback((reasons: string[]) => setServerEmergency(reasons), []);

  const restart = () => {
    a.reset();
    setServerEmergency(null);
    setDismissedFlags("");
    setAi({ loading: false });
  };

  const regionPanel = useMemo(
    () =>
      focusedDetail ? (
        <RegionDetailPanel
          detail={focusedDetail}
          onChange={(p) => a.updateRegion(focusedDetail.regionId, p)}
          onRemove={() => {
            a.toggleRegion(focusedDetail.regionId);
            setSheetOpen(false);
          }}
        />
      ) : null,
    [focusedDetail, a],
  );

  if (showEmergency) {
    return (
      <EmergencyScreen
        reasons={serverEmergency ?? a.safety.reasons}
        onBack={() => {
          setDismissedFlags(flagSignature);
          setServerEmergency(null);
          if (a.step === "result") a.setStep("questions");
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("anatomy.title")}
        description={a.step === "regions" ? t("anatomy.subtitle") : undefined}
        actions={
          <div className="flex items-center gap-2">
            {profile && <Badge>{t("assessment.profileNote", { name: profile.name })}</Badge>}
            {a.step !== "regions" && a.step !== "result" && <RiskBadge level={a.safety.level} />}
          </div>
        }
      />

      <ol className="flex gap-1.5 overflow-x-auto pb-1" aria-label={t("assessment.title")}>
        {STEPS.map((s, i) => (
          <li key={s} className="min-w-[88px] flex-1">
            <button
              type="button"
              disabled={i > stepIndex || a.step === "result"}
              onClick={() => goto(s)}
              aria-current={s === a.step ? "step" : undefined}
              className="w-full text-left disabled:cursor-default"
            >
              <span className={cn("block h-1 rounded-full transition-colors", i < stepIndex ? "bg-primary/60" : i === stepIndex ? "bg-primary" : "bg-white/10")} />
              <span className={cn("mt-2 flex items-center gap-1 text-[12px]", i === stepIndex ? "text-text" : "text-text-3")}>
                {i < stepIndex && <Check className="size-3 text-primary" aria-hidden />}
                {t(`assessment.steps.${s}`)}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait">
        <motion.div key={a.step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
          {a.step === "regions" && (
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
              <Card className="p-3 md:p-4">
                <RegionSelector
                  selectedRegions={selectedIds}
                  selectedStructures={a.input.regions.flatMap((r) => r.structures ?? [])}
                  defaultSex={profile?.sex === "female" ? "female" : "male"}
                  onPick={onPickRegion}
                  onToggleRegion={onToggleRegion}
                />
              </Card>
              <div className="space-y-4">
                <Card className="p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-[15px] font-semibold">{t("anatomy.selected")}</h2>
                    {selectedIds.length > 0 && (
                      <Button variant="ghost" size="sm" onClick={() => selectedIds.forEach((id) => a.toggleRegion(id))}>
                        {t("anatomy.clearAll")}
                      </Button>
                    )}
                  </div>
                  <SelectedRegions
                    selected={selectedIds}
                    focused={focusedId}
                    onRemove={a.toggleRegion}
                    onFocus={(id) => {
                      setFocused(id);
                      if (!isDesktop) setSheetOpen(true);
                    }}
                  />
                </Card>
                {isDesktop && regionPanel && <Card className="p-5">{regionPanel}</Card>}
              </div>
            </div>
          )}
          {a.step === "symptoms" && (
            <Card className="p-5 md:p-8">
              <SymptomsStep input={a.input} onToggle={a.toggleSymptom} />
            </Card>
          )}
          {a.step === "describe" && (
            <Card className="p-5 md:p-8">
              <DescribeStep input={a.input} onChange={(text) => a.patch({ description: text })} />
            </Card>
          )}
          {a.step === "details" && (
            <Card className="p-5 md:p-8">
              <DetailsStep input={a.input} started={a.started} onStarted={a.setStartedOption} onPatch={a.patch} severityTouched={a.severityTouched} />
            </Card>
          )}
          {a.step === "questions" && (
            <Card className="p-5 md:p-8">
              <QuestionsStep input={a.input} questions={a.questions} onAnswer={a.answer} aiQuestions={ai.questions} aiLoading={ai.loading} aiDemo={ai.demo} />
            </Card>
          )}
          {a.step === "result" && <AssessmentResult input={a.input} safety={a.safety} profile={profile} onEmergency={onServerEmergency} onRestart={restart} onEdit={() => goto("details")} />}
        </motion.div>
      </AnimatePresence>

      {a.step !== "result" && (
        <div className="sticky bottom-20 z-20 flex items-center justify-between gap-3 rounded-2xl border border-line bg-bg/85 p-3 backdrop-blur-xl lg:bottom-4">
          <Button variant="ghost" leftIcon={<ArrowLeft className="size-4" />} onClick={back} disabled={stepIndex === 0}>
            {t("common.back")}
          </Button>
          <div className="flex items-center gap-2">
            {a.step === "regions" && selectedIds.length === 0 && (
              <Button variant="ghost" onClick={next} className="hidden sm:inline-flex">
                {t("anatomy.skipRegions")}
              </Button>
            )}
            <Button onClick={next} disabled={!canNext} rightIcon={<ArrowRight className="size-4" />}>
              {a.step === "questions" ? t("assessment.analyse") : a.step === "regions" ? t("anatomy.continue") : t("common.continue")}
            </Button>
          </div>
        </div>
      )}

      {!isDesktop && (
        <Modal open={sheetOpen && Boolean(regionPanel)} onClose={() => setSheetOpen(false)} title={focusedId ? t(`regions.${focusedId}`) : ""} footer={<Button onClick={() => setSheetOpen(false)}>{t("common.done")}</Button>}>
          {regionPanel}
        </Modal>
      )}
    </div>
  );
}
