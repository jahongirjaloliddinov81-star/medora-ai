import type { Locale } from "@/types/health";
import type {
  AssessmentAnalysis,
  AssessmentInputPayload,
  ChatMessageInput,
  ChatReply,
  DoctorReportNarrative,
  FollowUpQuestions,
  HealthExplanation,
  ProfileContext,
} from "./schemas";

export interface AIRequestContext {
  locale: Locale;
  profile: ProfileContext;
  /** Rule-based risk computed BEFORE the AI call. The AI must not go below it. */
  ruleRisk: "GREEN" | "YELLOW" | "RED";
}

/**
 * Provider-independent AI interface. Implementations live server-side only.
 * Every method returns data that the service validates with zod and the output guard.
 */
export interface AIProvider {
  readonly id: "anthropic" | "demo";
  readonly isDemo: boolean;
  analyzeSymptoms(input: AssessmentInputPayload, ctx: AIRequestContext): Promise<unknown>;
  generateFollowUpQuestions(input: AssessmentInputPayload, ctx: AIRequestContext): Promise<unknown>;
  summarizeAssessment(input: AssessmentInputPayload, ctx: AIRequestContext): Promise<unknown>;
  explainHealthInformation(topic: string, ctx: AIRequestContext): Promise<unknown>;
  generateDoctorReport(reportData: string, ctx: AIRequestContext): Promise<unknown>;
  chat(messages: ChatMessageInput[], ctx: AIRequestContext): Promise<unknown>;
}

export type AIResultMap = {
  analyzeSymptoms: AssessmentAnalysis;
  generateFollowUpQuestions: FollowUpQuestions;
  summarizeAssessment: AssessmentAnalysis;
  explainHealthInformation: HealthExplanation;
  generateDoctorReport: DoctorReportNarrative;
  chat: ChatReply;
};

export class AIProviderError extends Error {
  constructor(
    message: string,
    readonly code: "unavailable" | "refused" | "invalid-output" | "unsafe-output" | "rate-limited",
  ) {
    super(message);
    this.name = "AIProviderError";
  }
}
