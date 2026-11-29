import { describe, expect, it } from "vitest";
import { z } from "zod";
import { parseBody, sameOrigin } from "./http";

const schema = z.object({ name: z.string().max(20) });
const req = (body: BodyInit, headers: Record<string, string> = { "content-type": "application/json" }) =>
  new Request("https://medora.example/api/test", { method: "POST", body, headers });

describe("API request hardening", () => {
  it("accepts a valid JSON body", async () => {
    const r = await parseBody(req(JSON.stringify({ name: "ok" })), schema);
    expect(r.ok).toBe(true);
  });

  it("rejects non-JSON content types (blocks cross-site form posts)", async () => {
    const r = await parseBody(req("name=x", { "content-type": "application/x-www-form-urlencoded" }), schema);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.res.status).toBe(415);
  });

  it("rejects oversized bodies even without a Content-Length header", async () => {
    const big = new ReadableStream({
      start(c) {
        c.enqueue(new TextEncoder().encode(`{"name":"${"x".repeat(70_000)}"}`));
        c.close();
      },
    });
    const request = new Request("https://medora.example/api/test", { method: "POST", body: big, headers: { "content-type": "application/json" }, duplex: "half" } as RequestInit);
    const r = await parseBody(request, schema);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.res.status).toBe(413);
  });

  it("rejects malformed JSON and schema violations without echoing input", async () => {
    const bad = await parseBody(req("{not json"), schema);
    expect(bad.ok).toBe(false);
    const invalid = await parseBody(req(JSON.stringify({ name: "x".repeat(50) })), schema);
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(await invalid.res.text()).not.toContain("xxxx");
  });

  it("blocks cross-origin browser requests", () => {
    expect(sameOrigin(new Request("https://medora.example/api/x", { headers: { origin: "https://evil.example" } }))).toBe(false);
    expect(sameOrigin(new Request("https://medora.example/api/x", { headers: { origin: "https://medora.example" } }))).toBe(true);
  });
});
