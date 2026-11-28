import type { z } from "zod";
import { maxRisk } from "@/lib/medical-safety";
import { AIProviderError, type AIProvider, type AIRequestContext, type AIResultMap } from "./provider";
import { guardObject, type GuardViolation } from "./output-guard";
import {
  assessmentAnalysisSchema,
  chatReplySchema,
  doctorReportNarrativeSchema,
  followUpQuestionsSchema,
  healthExplanationSchema,
} from "./schemas";

export type AIMethod = keyof AIResultMap;

const SCHEMAS: { [K in AIMethod]: z.ZodType<AIResultMap[K]> } = {
  analyzeSymptoms: assessmentAnalysisSchema,
  summarizeAssessment: assessmentAnalysisSchema,
  generateFollowUpQuestions: followUpQuestionsSchema,
  explainHealthInformation: healthExplanationSchema,
  generateDoctorReport: doctorReportNarrativeSchema,
  chat: chatReplySchema,
};

export type AIServiceResult<K extends AIMethod> =
  | { ok: true; data: AIResultMap[K]; demo: boolean; provider: AIProvider["id"] }
  | { ok: false; error: AIProviderError["code"]; demo: boolean; provider: AIProvider["id"]; violations?: GuardViolation[] };

/**
 * Runs an AI method through the full safety pipeline:
 *   provider call → zod validation → output guard → risk floor (never below rule-based level).
 * Anything that fails a step is discarded and reported as an error so the UI can show a safe fallback.
 */
export async function runAI<K extends AIMethod>(
  provider: AIProvider,
  method: K,
  call: (p: AIProvider) => Promise<unknown>,
  ctx: AIRequestContext,
): Promise<AIServiceResult<K>> {
  const meta = { demo: provider.isDemo, provider: provider.id };
  let raw: unknown;
  try {
    raw = await call(provider);
  } catch (err) {
    const code = err instanceof AIProviderError ? err.code : "unavailable";
    return { ok: false, error: code, ...meta };
  }

  const parsed = SCHEMAS[method].safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid-output", ...meta };

  const violations = guardObject(parsed.data);
  if (violations.length > 0) return { ok: false, error: "unsafe-output", violations, ...meta };

  const data = parsed.data as AIResultMap[K];
  if ("suggestedRisk" in data) {
    (data as { suggestedRisk: "GREEN" | "YELLOW" | "RED" }).suggestedRisk = maxRisk(ctx.ruleRisk, data.suggestedRisk);
  }
  return { ok: true, data, ...meta };
}
