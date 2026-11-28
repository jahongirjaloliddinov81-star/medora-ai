"use client";

export type ApiError = "network" | "rate-limited" | "unavailable" | "invalid-output" | "unsafe-output" | "refused" | "invalid-input" | "source-unavailable" | string;

export async function postJSON<T>(url: string, body: unknown, signal?: AbortSignal): Promise<{ ok: true; data: T } | { ok: false; error: ApiError }> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
    const json = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
    if (!res.ok || !json) return { ok: false, error: json?.error ?? (res.status === 429 ? "rate-limited" : "unavailable") };
    return { ok: true, data: json };
  } catch (e) {
    if ((e as Error).name === "AbortError") return { ok: false, error: "aborted" };
    return { ok: false, error: "network" };
  }
}

export async function getJSON<T>(url: string, signal?: AbortSignal): Promise<{ ok: true; data: T } | { ok: false; error: ApiError }> {
  try {
    const res = await fetch(url, { signal });
    const json = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
    if (!res.ok || !json) return { ok: false, error: json?.error ?? "unavailable" };
    return { ok: true, data: json };
  } catch (e) {
    if ((e as Error).name === "AbortError") return { ok: false, error: "aborted" };
    return { ok: false, error: "network" };
  }
}
