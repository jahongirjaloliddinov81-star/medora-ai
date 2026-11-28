import { z } from "zod";
import { errorResponse, json, limit } from "@/lib/api/http";

/** Manual location search via OpenStreetMap Nominatim. Rate-limited to respect its usage policy. */
const querySchema = z.object({ q: z.string().trim().min(2).max(120) });

export async function GET(req: Request) {
  const limited = limit(req, "geocode", 20);
  if (limited) return limited;
  const parsed = querySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return errorResponse("invalid-input", 400);
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(parsed.data.q)}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "MEDORA-AI/0.1 (location search)", "Accept-Language": "en" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return errorResponse("source-unavailable", 502);
    const data = (await res.json()) as { display_name: string; lat: string; lon: string }[];
    return json({ ok: true, results: data.map((d) => ({ label: d.display_name, lat: Number(d.lat), lon: Number(d.lon) })) });
  } catch {
    return errorResponse("source-unavailable", 502);
  }
}
