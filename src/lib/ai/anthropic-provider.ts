import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { AIProviderError, type AIProvider, type AIRequestContext } from "./provider";
import { SYSTEM_PROMPT, contextBlock, wrapUserInput } from "./prompts";
import {
  assessmentAnalysisSchema,
  chatReplySchema,
  doctorReportNarrativeSchema,
  followUpQuestionsSchema,
  healthExplanationSchema,
  type AssessmentInputPayload,
  type ChatMessageInput,
} from "./schemas";

const DEFAULT_MODEL = "claude-opus-5-5";

function describeAssessment(input: AssessmentInputPayload): string {
  return JSON.stringify(
    {
      bodyRegions: input.regions,
      symptoms: input.symptoms,
      started: input.startedAt,
      durationHours: input.durationHours,
      onset: input.onset,
      trend: input.trend,
      severity: input.severity,
      pattern: input.pattern,
      triggers: input.triggers,
      followUpAnswers: input.answers,
    },
    null,
    1,
  );
}

export class AnthropicProvider implements AIProvider {
  readonly id = "anthropic" as const;
  readonly isDemo = false;
  private client: Anthropic;
  private model: string;

  constructor(apiKey: string, model?: string) {
    this.client = new Anthropic({ apiKey, timeout: 60_000, maxRetries: 2 });
    this.model = model || DEFAULT_MODEL;
  }

  private async structured<S extends z.ZodType>(
    schema: S,
    ctx: AIRequestContext,
    messages: Anthropic.Beta.Messages.BetaMessageParam[],
    maxTokens = 8000,
  ): Promise<z.infer<S>> {
    try {
      const response = await this.client.beta.messages.parse({
        model: this.model,
        max_tokens: maxTokens,
        // Server-side refusal fallback: if the model declines, the API re-runs the request on a fallback model.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: [
          { type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } },
          { type: "text", text: contextBlock(ctx) },
        ],
        output_config: { effort: "medium", format: betaZodOutputFormat(schema) },
        messages,
      });
      if (response.stop_reason === "refusal") throw new AIProviderError("The AI declined this request.", "refused");
      if (response.stop_reason === "max_tokens" || response.parsed_output == null) {
        throw new AIProviderError("The AI response was incomplete.", "invalid-output");
      }
      return response.parsed_output as z.infer<S>;
    } catch (err) {
      if (err instanceof AIProviderError) throw err;
      if (err instanceof Anthropic.RateLimitError) throw new AIProviderError("The AI service is busy.", "rate-limited");
      if (err instanceof Anthropic.APIError) throw new AIProviderError(`AI service error (${err.status ?? "network"}).`, "unavailable");
      throw new AIProviderError("The AI response could not be read.", "invalid-output");
    }
  }

  analyzeSymptoms(input: AssessmentInputPayload, ctx: AIRequestContext) {
    return this.structured(assessmentAnalysisSchema, ctx, [
      {
        role: "user",
        content: `Analyse this structured symptom assessment and the person's own description. Separate what the user reported from possibilities, list unknowns, give general self-care information only when appropriate, and clear next steps.\n\nStructured data:\n${describeAssessment(input)}\n\nDescription:\n${wrapUserInput(input.description || "(none)")}`,
      },
    ]);
  }

  summarizeAssessment(input: AssessmentInputPayload, ctx: AIRequestContext) {
    return this.analyzeSymptoms(input, ctx);
  }

  generateFollowUpQuestions(input: AssessmentInputPayload, ctx: AIRequestContext) {
    return this.structured(
      followUpQuestionsSchema,
      ctx,
      [
        {
          role: "user",
          content: `Suggest up to 3 short follow-up questions that would most help clarify this situation. Only ask relevant questions that have not been answered already. Provide 2-4 short answer options for each.\n\nStructured data:\n${describeAssessment(input)}\n\nDescription:\n${wrapUserInput(input.description || "(none)")}`,
        },
      ],
      3000,
    );
  }

  explainHealthInformation(topic: string, ctx: AIRequestContext) {
    return this.structured(healthExplanationSchema, ctx, [
      { role: "user", content: `Give a short, general, evidence-informed explanation of this health topic for a layperson:\n${wrapUserInput(topic)}` },
    ]);
  }

  generateDoctorReport(reportData: string, ctx: AIRequestContext) {
    return this.structured(doctorReportNarrativeSchema, ctx, [
      {
        role: "user",
        content: `Write a neutral, factual overview of the user-reported information below for a clinician to read, without diagnosing. Then suggest questions the patient may want to ask.\n\n${wrapUserInput(reportData)}`,
      },
    ]);
  }

  chat(messages: ChatMessageInput[], ctx: AIRequestContext) {
    const history: Anthropic.Beta.Messages.BetaMessageParam[] = messages.map((m) => ({
      role: m.role,
      content: m.role === "user" ? wrapUserInput(m.content) : m.content,
    }));
    return this.structured(chatReplySchema, ctx, history, 6000);
  }
}
