import { describe, expect, it } from "vitest";
import { computeInsights } from "./insights";
import type { JournalEntry } from "@/types/health";

const e = (day: number, over: Partial<JournalEntry>): JournalEntry => ({
  id: `e${day}`,
  profileId: "p",
  recordedAt: `2026-11-${String(day).padStart(2, "0")}T20:00:00.000Z`,
  symptoms: [],
  ...over,
});

describe("journal insights", () => {
  it("describes a decreasing temperature without diagnosing", () => {
    const r = computeInsights([e(1, { temperatureC: 38.2 }), e(2, { temperatureC: 37.6 }), e(3, { temperatureC: 37.0 })]);
    expect(r.map((x) => x.key)).toContain("tempDown");
  });

  it("flags temperatures above previous records for attention", () => {
    const r = computeInsights([e(1, { temperatureC: 36.6 }), e(2, { temperatureC: 36.7 }), e(3, { temperatureC: 37.5 }), e(4, { temperatureC: 37.9 }), e(5, { temperatureC: 37.8 })]);
    expect(r.find((x) => x.key === "tempUp")?.tone).toBe("attention");
  });

  it("reports worsening pain and suggests professional contact via the attention tone", () => {
    const r = computeInsights([e(1, { painLevel: 2 }), e(2, { painLevel: 4 }), e(3, { painLevel: 6 })]);
    expect(r.find((x) => x.key === "painUp")?.tone).toBe("attention");
  });

  it("reports unchanged pain neutrally", () => {
    expect(computeInsights([e(1, { painLevel: 3 }), e(2, { painLevel: 3 })]).map((x) => x.key)).toContain("painSame");
  });

  it("asks for more data when there is too little", () => {
    expect(computeInsights([e(1, { painLevel: 3 })]).map((x) => x.key)).toEqual(["notEnough"]);
  });
});
