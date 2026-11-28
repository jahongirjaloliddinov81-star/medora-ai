import { z } from "zod";
import { getAIProvider, runAI } from "@/lib/ai";
import { localeSchema } from "@/lib/ai/schemas";
import { errorResponse, json, limit, parseBody, sameOrigin } from "@/lib/api/http";

const bodySchema = z.object({ topic: z.string().min(2).max(200), locale: localeSchema });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return errorResponse("forbidden", 403);
  const limited = limit(req, "ai-explain", 15);
  if (limited) return limited;
  const body = await parseBody(req, bodySchema);
  if (!body.ok) return body.res;
  const ctx = { locale: body.data.locale, profile: {}, ruleRisk: "GREEN" as const };
  return json(await runAI(getAIProvider(), "explainHealthInformation", (p) => p.explainHealthInformation(body.data.topic, ctx), ctx));
}
