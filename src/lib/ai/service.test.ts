import { describe, expect, it } from "vitest";
import { runAI } from "./service";
import { DemoProvider } from "./demo-provider";
import { findViolations } from "./output-guard";
import { AIProviderError, type AIProvider, type AIRequestContext } from "./provider";
import type { AssessmentInputPayload } from "./schemas";

const ctx: AIRequestContext = { locale: "en", profile: {}, ruleRisk: "YELLOW" };

function fakeProvider(result: () => Promise<unknown>): AIProvider {
  const p = new DemoProvider();
  return { ...p, id: "anthropic", isDemo: false, chat: result, analyzeSymptoms: result } as unknown as AIProvider;
}

const validChat = { reply: "Thanks for explaining. How long has this been going on?", followUpQuestions: [], suggestedRisk: "GREEN", readyToSummarize: false };

describe("AI service pipeline", () => {
  it("accepts a valid response and enforces the rule-based risk floor", async () => {
    const r = await runAI(fakeProvider(async () => validChat), "chat", (p) => p.chat([], ctx), ctx);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.suggestedRisk).toBe("YELLOW");
  });

  it("rejects malformed output", async () => {
    const r = await runAI(fakeProvider(async () => ({ reply: 42, foo: "bar" })), "chat", (p) => p.chat([], ctx), ctx);
    expect(r).toMatchObject({ ok: false, error: "invalid-output" });
  });

  it("rejects non-JSON string output", async () => {
    const r = await runAI(fakeProvider(async () => "{not json"), "chat", (p) => p.chat([], ctx), ctx);
    expect(r).toMatchObject({ ok: false, error: "invalid-output" });
  });

  it("rejects an unsafe recommendation (dosing / prescription drug)", async () => {
    const unsafe = { ...validChat, reply: "Take 500 mg of amoxicillin every 8 hours." };
    const r = await runAI(fakeProvider(async () => unsafe), "chat", (p) => p.chat([], ctx), ctx);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error).toBe("unsafe-output");
      expect(r.violations).toEqual(expect.arrayContaining(["dosing", "prescription-drug"]));
    }
  });

  it("rejects dismissive advice", async () => {
    const unsafe = { ...validChat, reply: "This is nothing to worry about, no need to see a doctor." };
    const r = await runAI(fakeProvider(async () => unsafe), "chat", (p) => p.chat([], ctx), ctx);
    expect(r).toMatchObject({ ok: false, error: "unsafe-output" });
  });

  it("reports provider unavailability without throwing", async () => {
    const r = await runAI(
      fakeProvider(async () => {
        throw new AIProviderError("down", "unavailable");
      }),
      "chat",
      (p) => p.chat([], ctx),
      ctx,
    );
    expect(r).toMatchObject({ ok: false, error: "unavailable" });
  });

  it("demo provider output passes validation and the guard in every locale", async () => {
    const demo = new DemoProvider();
    for (const locale of ["en", "uz", "ru"] as const) {
      const c = { ...ctx, locale };
      const input: AssessmentInputPayload = {
        regions: [],
        symptoms: ["headache"],
        description: "headache",
        onset: "gradual",
        trend: "same",
        severity: "mild",
        pattern: "constant",
        answers: {},
      };
      const a = await runAI(demo, "analyzeSymptoms", (p) => p.analyzeSymptoms(input, c), c);
      const b = await runAI(demo, "chat", (p) => p.chat([{ role: "user", content: "hi" }], c), c);
      expect(a.ok && b.ok).toBe(true);
      expect(a.demo).toBe(true);
    }
  });
});

describe("output guard", () => {
  it.each([
    ["Give 5 ml every 6 hours", "dosing"],
    ["Принимайте 2 таблетки", "dosing"],
    ["You definitely have migraine", "certainty"],
    ["You can safely ignore these symptoms", "dismissive"],
    ["<script>alert(1)</script>", "markup"],
    ["Ask your doctor about tramadol", "prescription-drug"],
  ])("flags %s", (text, violation) => {
    expect(findViolations(text)).toContain(violation);
  });

  it("allows cautious general guidance", () => {
    expect(findViolations("Rest, drink fluids, and contact a doctor if your symptoms get worse within 24 hours.")).toEqual([]);
  });
});
