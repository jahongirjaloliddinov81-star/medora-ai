import { z } from "zod";
import { getServerEnv } from "@/config/env";
import { errorResponse, json, limit, parseBody, sameOrigin } from "@/lib/api/http";
import type { Facility } from "@/types/medicine";

/**
 * Nearby healthcare facilities from OpenStreetMap (Overpass API).
 * Only data present in OSM is returned. Names, phones, websites and opening hours are
 * never invented — missing fields stay missing.
 */

const bodySchema = z.object({
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  radius: z.number().int().min(500).max(15000),
  categories: z.array(z.enum(["hospital", "clinic", "pharmacy", "doctors", "emergency", "dentist"])).min(1).max(6),
});

interface OsmElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function selector(cat: string, around: string): string {
  switch (cat) {
    case "emergency":
      return `nwr["amenity"="hospital"]["emergency"="yes"](${around});nwr["healthcare"="hospital"]["emergency"="yes"](${around});`;
    case "doctors":
      return `nwr["amenity"="doctors"](${around});`;
    default:
      return `nwr["amenity"="${cat}"](${around});nwr["healthcare"="${cat}"](${around});`;
  }
}

const safeUrl = (u?: string) => (u && /^https?:\/\//i.test(u) ? u : undefined);

export async function POST(req: Request) {
  if (!sameOrigin(req)) return errorResponse("forbidden", 403);
  const limited = limit(req, "healthcare", 12);
  if (limited) return limited;
  const body = await parseBody(req, bodySchema);
  if (!body.ok) return body.res;
  const { lat, lon, radius, categories } = body.data;
  const around = `around:${radius},${lat.toFixed(5)},${lon.toFixed(5)}`;
  const query = `[out:json][timeout:20];(${categories.map((c) => selector(c, around)).join("")});out center tags 150;`;

  try {
    const res = await fetch(getServerEnv().overpassUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "MEDORA-AI/0.1 (health facility search)" },
      body: `data=${encodeURIComponent(query)}`,
      signal: AbortSignal.timeout(25_000),
    });
    if (!res.ok) return errorResponse("source-unavailable", 502);
    const data = (await res.json()) as { elements?: OsmElement[] };
    const seen = new Set<string>();
    const facilities: Facility[] = [];
    for (const el of data.elements ?? []) {
      const t = el.tags ?? {};
      const la = el.lat ?? el.center?.lat;
      const lo = el.lon ?? el.center?.lon;
      const id = `${el.type}/${el.id}`;
      if (la === undefined || lo === undefined || seen.has(id)) continue;
      seen.add(id);
      const street = t["addr:street"] ? `${t["addr:street"]} ${t["addr:housenumber"] ?? ""}`.trim() : undefined;
      const address = [street, t["addr:city"]].filter(Boolean).join(", ");
      facilities.push({
        id,
        name: t.name ?? t["name:en"],
        category: t.amenity ?? t.healthcare ?? "clinic",
        lat: la,
        lon: lo,
        emergency: t.emergency === "yes",
        phone: t.phone ?? t["contact:phone"],
        website: safeUrl(t.website ?? t["contact:website"]),
        openingHours: t.opening_hours,
        address: address || undefined,
        osmUrl: `https://www.openstreetmap.org/${id}`,
      });
    }
    return json({ ok: true, facilities, source: "© OpenStreetMap contributors (ODbL)", retrievedAt: new Date().toISOString() });
  } catch {
    return errorResponse("source-unavailable", 502);
  }
}
