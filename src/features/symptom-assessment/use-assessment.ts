"use client";

import { useCallback, useMemo, useState } from "react";
import type { AssessmentInput, FamilyProfile, PainType, RegionDetail, Sensation } from "@/types/health";
import { evaluateSafety, type SafetyResult } from "@/lib/medical-safety";
import { buildSafetyContext, selectQuestions, type InterviewQuestion } from "./interview";
import { ageFromBirthDate } from "@/lib/utils/date";

export type Step = "regions" | "symptoms" | "describe" | "details" | "questions" | "result";
export const STEPS: Step[] = ["regions", "symptoms", "describe", "details", "questions", "result"];

export const EMPTY_INPUT: AssessmentInput = {
  regions: [],
  symptoms: [],
  description: "",
  onset: "unknown",
  trend: "unknown",
  severity: "mild",
  pattern: "unknown",
  answers: {},
};

const STARTED_TO_HOURS: Record<string, number> = { today: 6, yesterday: 30, days: 96, week: 240, longer: 24 * 21 };

export function newRegionDetail(regionId: string): RegionDetail {
  return { regionId, sensation: "pain" as Sensation, intensity: 4, painType: undefined as PainType | undefined };
}

/**
 * Assessment state + live safety evaluation. Safety re-runs on every change so a red
 * flag interrupts the flow immediately — before any AI call.
 */
export function useAssessment(profile: FamilyProfile | undefined) {
  const [input, setInput] = useState<AssessmentInput>(EMPTY_INPUT);
  const [step, setStep] = useState<Step>("regions");
  const [severityTouched, setSeverityTouched] = useState(false);
  const [started, setStarted] = useState<string | undefined>();

  const safety: SafetyResult = useMemo(
    () => evaluateSafety(buildSafetyContext({ ...input, severity: severityTouched ? input.severity : input.severity }, profile), { final: step === "result" }),
    [input, profile, step, severityTouched],
  );

  const questions: InterviewQuestion[] = useMemo(
    () => selectQuestions({ input, ageYears: ageFromBirthDate(profile?.birthDate), sex: profile?.sex }),
    [input, profile],
  );

  const toggleRegion = useCallback((id: string) => {
    setInput((s) => (s.regions.some((r) => r.regionId === id) ? { ...s, regions: s.regions.filter((r) => r.regionId !== id) } : { ...s, regions: [...s.regions, newRegionDetail(id)] }));
  }, []);

  const updateRegion = useCallback((id: string, patch: Partial<RegionDetail>) => {
    setInput((s) => ({ ...s, regions: s.regions.map((r) => (r.regionId === id ? { ...r, ...patch } : r)) }));
  }, []);

  const toggleSymptom = useCallback((id: string) => {
    setInput((s) => ({ ...s, symptoms: s.symptoms.includes(id) ? s.symptoms.filter((x) => x !== id) : [...s.symptoms, id] }));
  }, []);

  const patch = useCallback((p: Partial<AssessmentInput>) => {
    if (p.severity) setSeverityTouched(true);
    setInput((s) => ({ ...s, ...p }));
  }, []);

  const setStartedOption = useCallback((opt: string) => {
    setStarted(opt);
    setInput((s) => ({ ...s, startedAt: opt, durationHours: STARTED_TO_HOURS[opt] }));
  }, []);

  const answer = useCallback((qid: string, value: string) => {
    setInput((s) => ({ ...s, answers: { ...s.answers, [qid]: value } }));
  }, []);

  const reset = useCallback(() => {
    setInput(EMPTY_INPUT);
    setStep("regions");
    setSeverityTouched(false);
    setStarted(undefined);
  }, []);

  return { input, step, setStep, safety, questions, toggleRegion, updateRegion, toggleSymptom, patch, answer, reset, started, setStartedOption, severityTouched };
}
