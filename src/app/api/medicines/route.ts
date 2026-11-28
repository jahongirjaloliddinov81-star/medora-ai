import { z } from "zod";
import { cacheLife } from "next/cache";
import { errorResponse, json, limit } from "@/lib/api/http";
import { COUNTRIES } from "@/config/countries";
import type { MedicineLabel } from "@/types/medicine";

/**
 * Medicine information proxy. Only verified official sources are queried.
 * Currently: U.S. FDA drug labels via openFDA. Other countries return `verified: false`
 * and the UI shows "Information not verified for this country".
 */

const querySchema = z.object({
  q: z.string().trim().min(2).max(60).regex(/^[\p{L}\p{N} .,'-]+$/u),
  country: z.enum(["UZ", "TR", "KR", "US", "GB"]),
  field: z.enum(["any", "brand", "generic", "ingredient", "category"]).default("any"),
});

type FdaLabel = Record<string, unknown> & { openfda?: Record<string, string[]> };

const clip = (s: string, n = 1800) => (s.length > n ? `${s.slice(0, n).trimEnd()}…` : s);
const first = (v: unknown): string | undefined => (Array.isArray(v) && typeof v[0] === "string" ? clip(v[0]) : undefined);

function mapLabel(l: FdaLabel): MedicineLabel {
  const o = l.openfda ?? {};
  const setId = typeof l.set_id === "string" ? l.set_id : String(l.id ?? "");
  const eff = typeof l.effective_time === "string" ? l.effective_time : undefined;
  return {
    id: String(l.id ?? setId),
    brandNames: o.brand_name ?? [],
    genericNames: o.generic_name ?? [],
    activeIngredients: o.substance_name ?? [],
    manufacturer: o.manufacturer_name?.[0],
    productType: o.product_type?.[0],
    routes: o.route ?? [],
    pharmClass: o.pharm_class_epc ?? [],
    forms: first(l.dosage_forms_and_strengths) ?? first(l.active_ingredient),
    indications: first(l.indications_and_usage) ?? first(l.purpose),
    warnings: first(l.boxed_warning) ?? first(l.warnings) ?? first(l.warnings_and_cautions),
    doNotUse: first(l.do_not_use),
    contraindications: first(l.contraindications),
    adverseReactions: first(l.adverse_reactions),
    pregnancy: first(l.pregnancy) ?? first(l.pregnancy_or_breast_feeding),
    pediatricUse: first(l.pediatric_use),
    storage: first(l.storage_and_handling),
    dosageOfficial: first(l.dosage_and_administration) ?? first(l.directions),
    labelEffectiveDate: eff && eff.length === 8 ? `${eff.slice(0, 4)}-${eff.slice(4, 6)}-${eff.slice(6, 8)}` : undefined,
    sourceUrl: setId
      ? `https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=${encodeURIComponent(setId)}`
      : "https://open.fda.gov/apis/drug/label/",
  };
}

async function searchOpenFda(q: string, field: string): Promise<MedicineLabel[]> {
  "use cache";
  cacheLife("days");
  const term = `"${q.replace(/"/g, "")}"`;
  const fields: Record<string, string[]> = {
    any: ["openfda.brand_name", "openfda.generic_name", "openfda.substance_name"],
    brand: ["openfda.brand_name"],
    generic: ["openfda.generic_name"],
    ingredient: ["openfda.substance_name"],
    category: ["openfda.pharm_class_epc"],
  };
  const search = (fields[field] ?? fields.any).map((f) => `${f}:${encodeURIComponent(term)}`).join("+");
  const res = await fetch(`https://api.fda.gov/drug/label.json?search=${search}&limit=8`, { headers: { Accept: "application/json" } });
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`openFDA ${res.status}`);
  const data = (await res.json()) as { results?: FdaLabel[] };
  return (data.results ?? []).map(mapLabel);
}

export async function GET(req: Request) {
  const limited = limit(req, "medicines", 40);
  if (limited) return limited;
  const parsed = querySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return errorResponse("invalid-input", 400);
  const { q, country, field } = parsed.data;
  const config = COUNTRIES[country];

  if (!config.medicineSource) {
    return json({ ok: true, verified: false, country, results: [] });
  }
  try {
    const results = await searchOpenFda(q.toLowerCase(), field);
    return json({ ok: true, verified: true, country, source: config.medicineSource, results, retrievedAt: new Date().toISOString() });
  } catch {
    return errorResponse("source-unavailable", 502);
  }
}
