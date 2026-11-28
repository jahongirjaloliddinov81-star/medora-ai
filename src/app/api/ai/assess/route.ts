import { z } from "zod";
import { getAIProvider, runAI } from "@/lib/ai";
import { assessmentInputSchema, localeSchema, profileContextSchema } from "@/lib/ai/schemas";
import { errorResponse, json, limit, parseBody, sameOrigin } from "@/lib/api/http";
import { evaluateSafety } from "@/lib/medical-safety";
import { buildSafetyContext } from "@/features/symptom-assessment/interview";
import type { AssessmentInput } from "@/types/health";

const bodySchema = z.object({ input: assessmentInputSchema, profile: profileContextSchema, locale: localeSchema });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return errorResponse("forbidden", 403);
  const limited = limit(req, "ai-assess", 12);
  if (limited) return limited;
  const body = await parseBody(req, bodySchema);
  if (!body.ok) return body.res;
  const { input, profile, locale } = body.data;

  // Safety is re-evaluated on the server — the client's result is never trusted.
  const birthDate = profile.ageMonths !== undefined ? monthsAgoISO(profile.ageMonths) : profile.ageYears !== undefined ? monthsAgoISO(profile.ageYears * 12) : undefined;
  const safety = evaluateSafety(buildSafetyContext(input as AssessmentInput, { birthDate, sex: profile.sex ?? "unspecified", pregnant: profile.pregnant }), { final: true });
  if (safety.emergency) {
    return json({ ok: true, emergency: true, safety });
  }

  const provider = getAIProvider();
  const ctx = { locale, profile, ruleRisk: safety.level };
  const result = await runAI(provider, "analyzeSymptoms", (p) => p.analyzeSymptoms(input, ctx), ctx);
  return json({ ...result, emergency: false, safety });
}

function monthsAgoISO(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return d.toISOString();
}
