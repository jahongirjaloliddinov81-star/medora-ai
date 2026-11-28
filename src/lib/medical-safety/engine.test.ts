import { describe, expect, it } from "vitest";
import { evaluateSafety, maxRisk, type SafetyContext } from "./engine";

const base: SafetyContext = { text: "", symptoms: [], regions: [] };
const run = (over: Partial<SafetyContext>, final = false) => evaluateSafety({ ...base, ...over }, { final });

describe("emergency red flags (adult)", () => {
  it.each([
    ["I have severe chest pain spreading to my left arm"],
    ["there is a crushing pressure in my chest"],
    ["chest tightness and cold sweat"],
    ["Ko'kragimda kuchli og'riq bor, chap qo'limga uradi"],
    ["Сильная боль в груди, отдает в руку"],
  ])("chest emergency: %s", (text) => {
    const r = run({ text });
    expect(r.level).toBe("RED");
    expect(r.emergency).toBe(true);
    expect(r.flags.some((f) => f.category === "cardiac")).toBe(true);
  });

  it("chest region selected with pressure-type pain is RED", () => {
    const r = run({ regions: [{ id: "center-chest", intensity: 4, painType: "pressure" }] });
    expect(r.level).toBe("RED");
  });

  it.each([
    ["I can't breathe properly"],
    ["my lips are turning blue"],
    ["nafas ololmayapman"],
    ["Задыхаюсь, не могу дышать"],
  ])("severe breathing difficulty: %s", (text) => {
    expect(run({ text }).level).toBe("RED");
  });

  it("breathing difficulty symptom with sudden onset is RED", () => {
    expect(run({ symptoms: ["breathing-difficulty"], onset: "sudden", severity: "moderate" }).level).toBe("RED");
  });

  it.each([
    ["sudden weakness on one side of my body"],
    ["his face is drooping and he has slurred speech"],
    ["numbness in the left arm since this morning"],
    ["bir tomonim uvushib qoldi"],
    ["онемение в левой руке и невнятная речь"],
  ])("stroke signs: %s", (text) => {
    const r = run({ text });
    expect(r.level).toBe("RED");
    expect(r.flags.map((f) => f.id)).toContain("stroke-signs");
  });

  it.each([
    ["bleeding that won't stop"],
    ["she fainted and is unresponsive"],
    ["my throat is swelling after eating peanuts"],
    ["he is having a seizure"],
    ["worst headache of my life, came on suddenly"],
    ["my child swallowed bleach"],
    ["I want to end my life"],
  ])("other emergencies: %s", (text) => {
    expect(run({ text }).level).toBe("RED");
  });

  it("sudden severe headache via structured answers is RED", () => {
    expect(run({ symptoms: ["headache"], onset: "sudden", severity: "severe" }).level).toBe("RED");
  });

  it("fever + stiff neck is RED", () => {
    expect(run({ text: "headache and stiff neck", symptoms: ["fever"] }).level).toBe("RED");
  });
});

describe("non-emergency cases", () => {
  it("mild headache without warning signs is GREEN", () => {
    const r = run(
      { text: "I have had a mild headache since yesterday", symptoms: ["headache"], severity: "mild", onset: "gradual", trend: "same", durationHours: 20 },
      true,
    );
    expect(r.level).toBe("GREEN");
    expect(r.emergency).toBe(false);
  });

  it("negated chest pain does not trigger an emergency", () => {
    expect(run({ text: "no chest pain, just a runny nose", severity: "mild" }).level).toBe("GREEN");
  });

  it("negated in Uzbek and Russian", () => {
    expect(run({ text: "ko'krak og'rig'i yo'q, faqat tumov", severity: "mild" }).level).toBe("GREEN");
    expect(run({ text: "нет боли в груди, только насморк", severity: "mild" }).level).toBe("GREEN");
  });

  it("mild chest discomfort still needs professional review (YELLOW)", () => {
    expect(run({ text: "slight chest pain when I cough", severity: "mild" }).level).toBe("YELLOW");
  });

  it("worsening symptoms escalate to YELLOW", () => {
    expect(run({ symptoms: ["cough"], severity: "mild", trend: "worsening" }).level).toBe("YELLOW");
  });

  it("incomplete information on a final assessment escalates to YELLOW", () => {
    const r = run({ text: "feel off" }, true);
    expect(r.level).toBe("YELLOW");
    expect(r.uncertain).toBe(true);
  });

  it("an empty conversation start is not an emergency", () => {
    expect(run({ text: "" }).level).toBe("GREEN");
  });
});

describe("age-aware rules", () => {
  it("infant under 3 months with fever is RED", () => {
    const r = run({ symptoms: ["fever"], ageMonths: 2, severity: "mild" });
    expect(r.level).toBe("RED");
    expect(r.flags.map((f) => f.id)).toContain("infant-fever");
  });

  it("same fever in an adult is not RED", () => {
    expect(run({ symptoms: ["fever"], ageYears: 30, severity: "mild" }).level).toBe("GREEN");
  });

  it("child with fever is YELLOW", () => {
    expect(run({ symptoms: ["fever"], ageYears: 5, severity: "mild" }).level).toBe("YELLOW");
  });

  it("child that is hard to wake is RED", () => {
    expect(run({ text: "my son is very lethargic and hard to wake", ageYears: 4 }).level).toBe("RED");
  });

  it("child with non-fading rash is RED", () => {
    expect(run({ text: "purple rash that doesn't fade when pressed", ageYears: 3, symptoms: ["rash", "fever"] }).level).toBe("RED");
  });

  it("pregnancy with bleeding is RED", () => {
    expect(run({ text: "some bleeding today", pregnant: true }).level).toBe("RED");
  });
});

describe("maxRisk", () => {
  it("AI can never lower a rule-based level", () => {
    expect(maxRisk("RED", "GREEN")).toBe("RED");
    expect(maxRisk("YELLOW", "GREEN")).toBe("YELLOW");
    expect(maxRisk("GREEN", "YELLOW")).toBe("YELLOW");
  });
});
