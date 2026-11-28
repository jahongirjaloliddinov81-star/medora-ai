import { z } from "zod";
import { getAIProvider, runAI } from "@/lib/ai";
import { localeSchema, profileContextSchema } from "@/lib/ai/schemas";
import { errorResponse, json, limit, parseBody, sameOrigin } from "@/lib/api/http";

const bodySchema = z.object({ data: z.string().min(10).max(12000), profile: profileContextSchema, locale: localeSchema });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return errorResponse("forbidden", 403);
  const limited = limit(req, "ai-report", 8);
  if (limited) return limited;
  const body = await parseBody(req, bodySchema);
  if (!body.ok) return body.res;
  const ctx = { locale: body.data.locale, profile: body.data.profile, ruleRisk: "GREEN" as const };
  return json(await runAI(getAIProvider(), "generateDoctorReport", (p) => p.generateDoctorReport(body.data.data, ctx), ctx));
}
