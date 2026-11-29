import type { z } from "zod";
import { clientKey, rateLimit } from "./rate-limit";

export function json(data: unknown, init?: number | ResponseInit): Response {
  const opts = typeof init === "number" ? { status: init } : init;
  return Response.json(data, { ...opts, headers: { "Cache-Control": "no-store", ...(opts?.headers ?? {}) } });
}

export function errorResponse(code: string, status: number, extra?: Record<string, unknown>): Response {
  return json({ ok: false, error: code, ...extra }, status);
}

/** Parses and validates a JSON body. Never echoes raw input back in errors. */
export async function parseBody<S extends z.ZodType>(req: Request, schema: S): Promise<{ ok: true; data: z.infer<S> } | { ok: false; res: Response }> {
  const MAX = 64_000;
  if (Number(req.headers.get("content-length") ?? 0) > MAX) return { ok: false, res: errorResponse("payload-too-large", 413) };
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) return { ok: false, res: errorResponse("unsupported-media-type", 415) };
  // Enforce the size limit while reading, so a missing or false Content-Length cannot bypass it.
  let raw = "";
  try {
    const reader = req.body?.getReader();
    const decoder = new TextDecoder();
    let size = 0;
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX) {
        await reader.cancel();
        return { ok: false, res: errorResponse("payload-too-large", 413) };
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  } catch {
    return { ok: false, res: errorResponse("invalid-json", 400) };
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return { ok: false, res: errorResponse("invalid-json", 400) };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return { ok: false, res: errorResponse("invalid-input", 400) };
  return { ok: true, data: parsed.data };
}

export function limit(req: Request, scope: string, max: number, windowMs = 60_000): Response | null {
  const r = rateLimit(`${scope}:${clientKey(req)}`, max, windowMs);
  return r.ok ? null : errorResponse("rate-limited", 429, { retryAfter: r.retryAfter });
}

/** Same-origin check for state-changing API calls (basic CSRF protection). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser clients / same-origin fetch without Origin
  try {
    return new URL(origin).host === new URL(req.url).host;
  } catch {
    return false;
  }
}
