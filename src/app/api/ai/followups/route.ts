import { z } from "zod";
import { getAIProvider, runAI } from "@/lib/ai";
import { assessmentInputSchema, localeSchema, profileContextSchema } from "@/lib/ai/schemas";
import { errorResponse, json, limit, parseBody, sameOrigin } from "@/lib/api/http";

const bodySchema = z.object({
  input: assessmentInputSchema,
  profile: profileContextSchema,
  locale: localeSchema,
  ruleRisk: z.enum(["GREEN", "YELLOW", "RED"]),
});

export async function POST(req: Request) {
  if (!sameOrigin(req)) return errorResponse("forbidden", 403);
  const limited = limit(req, "ai-followups", 15);
  if (limited) return limited;
  const body = await parseBody(req, bodySchema);
  if (!body.ok) return body.res;
  const { input, profile, locale, ruleRisk } = body.data;
  if (ruleRisk === "RED") return json({ ok: true, data: { questions: [] }, demo: false });
  const provider = getAIProvider();
  const ctx = { locale, profile, ruleRisk };
  return json(await runAI(provider, "generateFollowUpQuestions", (p) => p.generateFollowUpQuestions(input, ctx), ctx));
}
