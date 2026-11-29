import { z } from "zod";

/** Every AI response is validated against one of these schemas before it reaches the UI. */

export const riskSchema = z.enum(["GREEN", "YELLOW", "RED"]);

export const followUpQuestionSchema = z.object({
  id: z.string().min(1).max(64),
  text: z.string().min(3).max(300),
  options: z.array(z.string().min(1).max(80)).max(6),
});

export const followUpQuestionsSchema = z.object({
  questions: z.array(followUpQuestionSchema).max(4),
});

export const possibilitySchema = z.object({
  name: z.string().min(2).max(120),
  explanation: z.string().min(3).max(500),
});

export const assessmentAnalysisSchema = z.object({
  summary: z.string().min(10).max(1200),
  userReported: z.array(z.string().max(300)).max(15),
  possibilities: z.array(possibilitySchema).max(4),
  unknowns: z.array(z.string().max(300)).max(8),
  selfCare: z.array(z.string().max(300)).max(6),
  nextSteps: z.array(z.string().max(300)).min(1).max(6),
  seekCareIf: z.array(z.string().max(300)).max(8),
  suggestedRisk: riskSchema,
});

export const chatReplySchema = z.object({
  reply: z.string().min(1).max(2500),
  followUpQuestions: z.array(z.string().max(300)).max(4),
  suggestedRisk: riskSchema,
  readyToSummarize: z.boolean(),
});

export const healthExplanationSchema = z.object({
  title: z.string().min(2).max(160),
  explanation: z.string().min(10).max(2000),
  keyPoints: z.array(z.string().max(300)).max(6),
  whenToSeekCare: z.array(z.string().max(300)).max(6),
});

export const doctorReportNarrativeSchema = z.object({
  overview: z.string().min(10).max(1500),
  questionsToConsider: z.array(z.string().max(300)).max(6),
});

export type FollowUpQuestions = z.infer<typeof followUpQuestionsSchema>;
export type AssessmentAnalysis = z.infer<typeof assessmentAnalysisSchema>;
export type ChatReply = z.infer<typeof chatReplySchema>;
export type HealthExplanation = z.infer<typeof healthExplanationSchema>;
export type DoctorReportNarrative = z.infer<typeof doctorReportNarrativeSchema>;

// ── Request schemas (API input validation) ──────────────────────────────

const regionInputSchema = z.object({
  regionId: z.string().max(64),
  structures: z.array(z.string().max(64)).max(20).optional(),
  sensation: z.string().max(32),
  intensity: z.number().int().min(1).max(10),
  painType: z.string().max(32).optional(),
  duration: z.string().max(120).optional(),
  frequency: z.string().max(32).optional(),
  trigger: z.string().max(300).optional(),
  timeOfDay: z.string().max(60).optional(),
  notes: z.string().max(1000).optional(),
});

export const assessmentInputSchema = z.object({
  regions: z.array(regionInputSchema).max(30),
  symptoms: z.array(z.string().max(48)).max(30),
  description: z.string().max(4000),
  startedAt: z.string().max(120).optional(),
  durationHours: z.number().min(0).max(24 * 365 * 5).optional(),
  onset: z.enum(["sudden", "gradual", "unknown"]),
  trend: z.enum(["improving", "same", "worsening", "unknown"]),
  severity: z.enum(["mild", "moderate", "severe"]),
  pattern: z.enum(["constant", "intermittent", "unknown"]),
  triggers: z.string().max(500).optional(),
  answers: z.record(z.string().max(64), z.string().max(300)),
});

export const profileContextSchema = z.object({
  ageYears: z.number().int().min(0).max(130).optional(),
  ageMonths: z.number().int().min(0).max(1600).optional(),
  sex: z.enum(["female", "male", "unspecified"]).optional(),
  pregnant: z.boolean().optional(),
  allergies: z.array(z.string().max(120)).max(30).optional(),
  medications: z.array(z.string().max(120)).max(30).optional(),
  conditions: z.array(z.string().max(120)).max(30).optional(),
  country: z.string().max(4).optional(),
});

export const localeSchema = z.enum(["en", "uz", "ru"]);

export const chatMessageInputSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(4000),
});

export type ProfileContext = z.infer<typeof profileContextSchema>;
export type AssessmentInputPayload = z.infer<typeof assessmentInputSchema>;
export type ChatMessageInput = z.infer<typeof chatMessageInputSchema>;
