import { z } from "zod";
import { getAIProvider, runAI } from "@/lib/ai";
import { chatMessageInputSchema, localeSchema, profileContextSchema } from "@/lib/ai/schemas";
import { errorResponse, json, limit, parseBody, sameOrigin } from "@/lib/api/http";
import { evaluateSafety } from "@/lib/medical-safety";

const bodySchema = z.object({
  messages: z.array(chatMessageInputSchema).min(1).max(40),
  profile: profileContextSchema,
  locale: localeSchema,
});

export async function POST(req: Request) {
  if (!sameOrigin(req)) return errorResponse("forbidden", 403);
  const limited = limit(req, "ai-chat", 20);
  if (limited) return limited;
  const body = await parseBody(req, bodySchema);
  if (!body.ok) return body.res;
  const { messages, profile, locale } = body.data;
  if (messages[messages.length - 1]?.role !== "user") return errorResponse("invalid-input", 400);

  // Safety layer runs first on everything the user has said in this conversation.
  const userText = messages.filter((m) => m.role === "user").map((m) => m.content).join("\n");
  const safety = evaluateSafety({
    text: userText,
    symptoms: [],
    regions: [],
    ageYears: profile.ageYears,
    ageMonths: profile.ageMonths,
    pregnant: profile.pregnant,
  });
  if (safety.emergency) return json({ ok: true, emergency: true, safety });

  const provider = getAIProvider();
  const ctx = { locale, profile, ruleRisk: safety.level };
  const result = await runAI(provider, "chat", (p) => p.chat(messages, ctx), ctx);
  return json({ ...result, emergency: false, safety });
}
