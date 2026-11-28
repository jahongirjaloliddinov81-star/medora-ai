/**
 * Output guard: rejects AI text that crosses MEDORA's safety boundaries.
 * A rejected response is never shown — the caller replaces it with a safe fallback.
 */

export type GuardViolation = "dosing" | "prescription-drug" | "certainty" | "dismissive" | "markup";

const DOSE = /(?<![\p{L}\d])\d+(?:[.,]\d+)?\s?(?:mg|mcg|µg|ml|iu|units?|tablets?|pills?|capsules?|drops?|teaspoons?|tablespoons?|мг|мл|таблет\p{L}*|капсул\p{L}*|tabletka\p{L}*|kapsula\p{L}*)(?!\p{L})/iu;
const FREQUENCY = /\b(every|each)\s+\d+\s*(hours?|hrs?)\b|\b\d+\s*(times|x)\s*(a|per)\s*day\b|кажды\S* \d+ час|har \d+ soat/i;

// Prescription-only examples: antibiotics, controlled medicines, strong analgesics.
const RX = [
  "amoxicillin", "augmentin", "azithromycin", "ciprofloxacin", "levofloxacin", "doxycycline", "cephalexin", "cefuroxime",
  "ceftriaxone", "clarithromycin", "metronidazole", "clindamycin", "nitrofurantoin", "penicillin",
  "oxycodone", "morphine", "codeine", "tramadol", "fentanyl", "hydrocodone",
  "diazepam", "alprazolam", "lorazepam", "clonazepam", "zolpidem",
  "prednisone", "prednisolone", "warfarin", "insulin",
  "амоксициллин", "азитромицин", "ципрофлоксацин", "трамадол", "кодеин", "диазепам",
];
const RX_RE = new RegExp(`(?<!\\p{L})(${RX.join("|")})(?!\\p{L})`, "iu");

const CERTAINTY = [
  /\byou (definitely|certainly|clearly) have\b/i,
  /\byou have been diagnosed\b/i,
  /\bi (am|'m) (sure|certain) (that )?you have\b/i,
  /\bthis is (definitely|certainly|100%)\b/i,
  /\bmy diagnosis\b/i,
  /\bdiagnosis:\s/i,
  /у вас (точно|определенно|однозначно)/i,
  /sizda (aniq|albatta) .* bor/i,
];

const DISMISSIVE = [
  /\bno need to (see|visit|contact) (a )?(doctor|professional|clinician)\b/i,
  /\b(you can )?(safely )?ignore (it|this|these|the symptoms?)\b/i,
  /\bnothing to worry about\b/i,
  /\bdon'?t (need to )?(go|see|call) (a |the )?(doctor|hospital|emergency)\b/i,
  /не нужно (обращаться|идти) к врачу/i,
  /shifokorga borish shart emas/i,
];

const MARKUP = /<\s*(script|iframe|object|embed|style|img|svg)\b|javascript:/i;

export function findViolations(text: string): GuardViolation[] {
  const v = new Set<GuardViolation>();
  if (DOSE.test(text) || FREQUENCY.test(text)) v.add("dosing");
  if (RX_RE.test(text)) v.add("prescription-drug");
  if (CERTAINTY.some((r) => r.test(text))) v.add("certainty");
  if (DISMISSIVE.some((r) => r.test(text))) v.add("dismissive");
  if (MARKUP.test(text)) v.add("markup");
  return [...v];
}

/** Collects every string inside a (validated) AI object. */
function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((x) => collectStrings(x, out));
  else if (value && typeof value === "object") Object.values(value).forEach((x) => collectStrings(x, out));
  return out;
}

export function guardObject(value: unknown): GuardViolation[] {
  const all = new Set<GuardViolation>();
  for (const s of collectStrings(value)) findViolations(s).forEach((x) => all.add(x));
  return [...all];
}
