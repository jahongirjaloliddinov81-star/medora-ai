import type { Onset, RiskLevel, Trend } from "@/types/health";
import { matchesAny, normalize } from "./text";

/**
 * Deterministic emergency red-flag rules.
 *
 * These rules run BEFORE any AI call and their result cannot be overridden by AI output.
 * They are intentionally conservative (they over-escalate rather than under-escalate)
 * and are based on widely published public warning-sign guidance, e.g.:
 *  - NHS "When to call 999" — https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/
 *  - CDC "Stroke signs and symptoms" (BE FAST) — https://www.cdc.gov/stroke/signs-symptoms/
 *  - MedlinePlus "Recognizing medical emergencies" — https://medlineplus.gov/ency/article/001927.htm
 * They must be reviewed by clinicians before production use.
 */

export interface SafetyContext {
  text: string;
  symptoms: string[];
  regions: { id: string; intensity?: number; painType?: string; sensation?: string }[];
  severity?: "mild" | "moderate" | "severe";
  onset?: Onset;
  trend?: Trend;
  durationHours?: number;
  ageYears?: number;
  ageMonths?: number;
  pregnant?: boolean;
  temperatureC?: number;
  /** Escalations from structured follow-up answers (see symptom-assessment/interview). */
  answerFlags?: { id: string; level: "YELLOW" | "RED" }[];
}

export type FlagCategory =
  | "cardiac"
  | "breathing"
  | "stroke"
  | "bleeding"
  | "consciousness"
  | "allergy"
  | "seizure"
  | "headache"
  | "injury"
  | "poisoning"
  | "mental-health"
  | "pregnancy"
  | "pediatric"
  | "infection"
  | "abdominal"
  | "general";

export interface FlagHit {
  id: string;
  category: FlagCategory;
  level: Exclude<RiskLevel, "GREEN">;
}

interface Rule {
  id: string;
  category: FlagCategory;
  level: Exclude<RiskLevel, "GREEN">;
  test: (c: Ctx) => boolean;
}

interface Ctx extends SafetyContext {
  t: string;
  has: (id: string) => boolean;
  region: (prefix: string) => boolean;
  maxIntensity: (prefixes: string[]) => number;
  isChild: boolean;
  isInfant: boolean;
  under3Months: boolean;
}

// ── Multilingual patterns ────────────────────────────────────────────────
const P = {
  chestPain: [
    /chest (pain|pressure|tightness|heaviness|ache|discomfort)/,
    /pain in (my |the )?chest/,
    /(pressure|tightness|squeezing|heaviness) (in|on) (my |the )?chest/,
    /ko'krak(da|im|imda)? ?(og'ri|siqil|bosim|og'irlik)/,
    /ko'kra(k|g)\S*( \S+){0,2} (og'ri|siqil|bosim|og'irlik)/,
    /(бол\S*|давлени\S*|сдавлени\S*|тяжест\S*|жжени\S*) (в|за) груд/,
    /груд\S* (бол|давит|сдавлива|жжет)/,
  ],
  chestPressure: [
    /(pressure|tightness|squeezing|crushing|heaviness) (in|on) (my |the )?chest/,
    /chest (pressure|tightness|heaviness)/,
    /crushing (chest )?(pain|pressure)/,
    /ko'krak(da|im|imda)? ?(siqil|bosim|og'irlik)/,
    /(давлени\S*|сдавлени\S*|тяжест\S*) (в|за) груд/,
    /груд\S* (давит|сдавлива)/,
  ],
  chestSevere: [
    /severe|crushing|unbearable|worst|spreading to (my )?(arm|jaw|back)|radiat|sweat|cold sweat/,
    /kuchli|chidab bo'lmas|qo'limga|jag'imga|terlash|sovuq ter/,
    /сильн|невыносим|отда\S* в (руку|челюсть|спину)|холодн\S* пот|потею/,
  ],
  breathingSevere: [
    /can'?t breathe|cannot breathe|unable to breathe|struggling to breathe|gasping|choking/,
    /(severe|serious|extreme) (shortness of breath|breathlessness|difficulty breathing)/,
    /(lips|face) (are |is )?(turning |going )?(blue|grey|gray)/,
    /nafas ol(a ?olmayapman|olmayapman|ish juda qiyin)|bo'g'ilyapman|lablarim ko'kar/,
    /не могу дышать|задыха\S*|удушь\S*|сильн\S* одышк|губы (синею|посинели)/,
  ],
  breathingAny: [
    /short(ness)? of breath|breathless|difficulty breathing|hard to breathe|wheez/,
    /nafas qisil|nafas olish qiyin|hansira/,
    /одышк|трудно дышать|тяжело дышать|хрип/,
  ],
  stroke: [
    /(weak|weakness|numb|numbness|paraly[sz]\S*) (in |on )?(one|the left|the right|left|right) (side|arm|leg)/,
    /one[- ]sided (weakness|numbness)/,
    /(face|mouth) (is )?(droop|drooping|uneven|twisted)|facial droop/,
    /slurred speech|can'?t speak|trouble speaking|speech (is )?(slurred|difficult)|sudden confusion/,
    /sudden(ly)? (lost|loss of) (vision|sight)/,
    /bir tomon(im|da)? ?(uvush|zaif|qimirla)|yuzim qiyshay|tilim (gapirmay|aylanmay)|nutqim buzil/,
    /(слабост\S*|онемени\S*) (в )?(одной|левой|правой) (сторон|рук|ног)|перекосил\S* лиц|лицо перекошен|невнятн\S* реч|не могу говорить|речь нарушен/,
  ],
  bleeding: [
    /(heavy|severe|uncontrolled|won'?t stop|wont stop|not stopping) bleed/,
    /bleeding (heavily|a lot|won'?t stop|that won'?t stop)/,
    /(vomiting|coughing( up)?) blood/,
    /qon ketishi to'xtamay|ko'p qon ket|qon qusyapman|qon tupur/,
    /(сильн\S*|обильн\S*) кровотечени|кровь не останавлива|рвота кровью|кашля\S* кровью/,
  ],
  unconscious: [
    /(passed out|fainted|unconscious|unresponsive|blacked out|lost consciousness|not waking up|won'?t wake)/,
    /hushidan ket|behush|uyg'onmayapti/,
    /потерял\S* сознани|без сознания|обморок|не просыпа/,
  ],
  anaphylaxis: [
    /(swollen|swelling of( the| my)?) (throat|tongue|lips)/,
    /(throat|tongue|lips) (is |are )?(swelling|swollen|closing|tight)/,
    /anaphyla/,
    /tomog'im shish|tilim shish|lablarim shish|anafilaks/,
    /отек\S* (горла|языка|губ)|(горло|язык|губы) отек|анафилак/,
  ],
  seizure: [/seizure|convuls|having a fit|epileptic fit/, /tutqanoq|talvasa/, /судорог|приступ эпилепс|эпилептическ/],
  thunderclap: [
    /worst headache|thunderclap|sudden(ly)? (severe|terrible|intense|explosive) headache/,
    /hayotimdagi eng kuchli bosh og'ri|to'satdan kuchli bosh og'ri/,
    /самая сильная головная боль|внезапн\S* сильн\S* головн/,
  ],
  stiffNeck: [/stiff neck|neck (is )?stiff|can'?t (bend|touch chin)/, /bo'ynim qotib|bo'yin qattiq/, /ригидн|не могу наклонить голову|шея (не гнется|затекла)/],
  injury: [
    /(car|road|traffic) (accident|crash)|fell from (a )?height|serious injury|bone (is )?(sticking out|visible)|severe burn|deep (cut|wound)|stabbed|stab wound|gunshot/,
    /head injury.*(vomit|confus|drows)/,
    /avariya|balanddan yiqil|suyak chiqib|kuchli kuyish|chuqur jarohat|pichoq/,
    /авари|упал\S* с высоты|кость торчит|сильн\S* ожог|глубок\S* ран|ножев/,
  ],
  poisoning: [
    /poison|overdose|swallowed (bleach|chemical|battery|detergent)|took too many (pills|tablets)|drank (bleach|chemical)/,
    /zaharlan|dorini ko'p ichib|kimyoviy modda ichib/,
    /отравлени|передозиров|выпил\S* (хлор|химик)|проглотил\S* (батарейк|химик)/,
  ],
  selfHarm: [
    /(want|going|plan) to (die|kill myself|end my life|hurt myself)|suicid|self[- ]harm|end it all/,
    /o'zimni o'ldir|yashagim kelmayapti|o'z joniga qasd/,
    /хочу умереть|покончить с собой|суицид|убить себя|навредить себе/,
  ],
  pregnancyDanger: [
    /bleed|severe (abdominal|stomach|belly) pain|baby (is )?(not moving|moving less)|reduced (fetal|baby) movement|blurred vision|waters broke/,
    /qon ket|qorn\S* kuchli og'ri|bola qimirlamay|ko'zim xira/,
    /кровотечени|сильн\S* боль в живот|ребенок не шевел|шевелени\S* меньше|пелена перед глазами|отошли воды/,
  ],
  childDanger: [
    /(hard|difficult) to wake|lethargic|floppy|limp|not responding|unusually sleepy/,
    /(no|not) (wet|peed|urinat)\S*.*(diaper|nappy|hours)|no tears|sunken (eyes|fontanelle|soft spot)/,
    /(rash|spots).*(doesn'?t|does not|won'?t) fade|non[- ]blanching|purple (rash|spots)/,
    /ribs? (pulling|sucking) in|grunting|breathing (very )?fast/,
    /uyg'otish qiyin|holsiz|bo'shashib qolgan|toshma (yo'qolmay|o'tmay)|ko'z yoshi yo'q/,
    /вялы\S*|трудно разбудить|не реагир|сыпь не (исчезает|бледнеет)|нет мочеиспускани|запавш/,
  ],
  confusion: [/confus|disorient|not making sense/, /chalkash|o'zini yo'qot/, /спутанн|дезориентир|бредит/],
  severeAbdominal: [
    /(severe|unbearable|excruciating|worst) (abdominal|stomach|belly) pain|(abdomen|belly|stomach) (is )?(rigid|hard as a board)/,
    /qornim(da)? (juda|chidab bo'lmas) (kuchli )?og'ri/,
    /(сильн\S*|невыносим\S*|острая) боль в живот|живот (твердый|как доска)/,
  ],
} satisfies Record<string, RegExp[]>;

const chestRegions = ["left-chest", "center-chest", "right-chest"];
const abdomenRegions = ["upper-abdomen", "lower-abdomen", "left-abdomen", "right-abdomen"];

export const RULES: Rule[] = [
  // ── RED: adult and all-age emergencies ──
  {
    id: "chest-pressure",
    category: "cardiac",
    level: "RED",
    test: (c) =>
      matchesAny(c.t, P.chestPressure) ||
      c.regions.some((r) => chestRegions.includes(r.id) && r.painType === "pressure"),
  },
  {
    id: "severe-chest-pain",
    category: "cardiac",
    level: "RED",
    test: (c) => {
      const chestMentioned = matchesAny(c.t, P.chestPain) || c.has("chest-pain") || c.regions.some((r) => chestRegions.includes(r.id));
      if (!chestMentioned) return false;
      return c.severity === "severe" || matchesAny(c.t, P.chestSevere) || c.maxIntensity(chestRegions) >= 7;
    },
  },
  {
    id: "severe-breathing",
    category: "breathing",
    level: "RED",
    test: (c) =>
      matchesAny(c.t, P.breathingSevere) ||
      ((c.has("breathing-difficulty") || matchesAny(c.t, P.breathingAny)) && (c.severity === "severe" || c.onset === "sudden")),
  },
  { id: "stroke-signs", category: "stroke", level: "RED", test: (c) => matchesAny(c.t, P.stroke) },
  { id: "severe-bleeding", category: "bleeding", level: "RED", test: (c) => matchesAny(c.t, P.bleeding) },
  { id: "loss-of-consciousness", category: "consciousness", level: "RED", test: (c) => matchesAny(c.t, P.unconscious) },
  { id: "severe-allergic-reaction", category: "allergy", level: "RED", test: (c) => matchesAny(c.t, P.anaphylaxis) },
  { id: "seizure", category: "seizure", level: "RED", test: (c) => matchesAny(c.t, P.seizure) },
  {
    id: "sudden-severe-headache",
    category: "headache",
    level: "RED",
    test: (c) =>
      matchesAny(c.t, P.thunderclap) ||
      ((c.has("headache") || /headache|bosh og'ri|головн\S* бол/.test(c.t)) && c.onset === "sudden" && c.severity === "severe"),
  },
  {
    id: "headache-fever-stiff-neck",
    category: "infection",
    level: "RED",
    test: (c) =>
      matchesAny(c.t, P.stiffNeck) &&
      (c.has("fever") || (c.temperatureC ?? 0) >= 38 || /fever|isitma|температур|жар/.test(c.t)),
  },
  { id: "severe-injury", category: "injury", level: "RED", test: (c) => matchesAny(c.t, P.injury) },
  { id: "poisoning", category: "poisoning", level: "RED", test: (c) => matchesAny(c.t, P.poisoning) },
  { id: "self-harm", category: "mental-health", level: "RED", test: (c) => matchesAny(c.t, P.selfHarm) },
  {
    id: "confusion-with-fever",
    category: "infection",
    level: "RED",
    test: (c) => matchesAny(c.t, P.confusion) && (c.has("fever") || (c.temperatureC ?? 0) >= 38),
  },
  {
    id: "severe-abdominal-pain",
    category: "abdominal",
    level: "RED",
    test: (c) =>
      matchesAny(c.t, P.severeAbdominal) || (c.maxIntensity(abdomenRegions) >= 8 && c.onset === "sudden"),
  },
  {
    id: "pregnancy-warning",
    category: "pregnancy",
    level: "RED",
    test: (c) =>
      c.pregnant === true &&
      (matchesAny(c.t, P.pregnancyDanger) ||
        (c.maxIntensity(abdomenRegions) >= 7) ||
        ((c.has("headache") || c.has("swelling")) && c.severity === "severe")),
  },

  // ── RED: paediatric ──
  {
    id: "infant-fever",
    category: "pediatric",
    level: "RED",
    test: (c) => c.under3Months && (c.has("fever") || (c.temperatureC ?? 0) >= 38),
  },
  { id: "child-danger-signs", category: "pediatric", level: "RED", test: (c) => c.isChild && matchesAny(c.t, P.childDanger) },
  {
    id: "child-breathing",
    category: "pediatric",
    level: "RED",
    test: (c) => c.isChild && (c.has("breathing-difficulty") || matchesAny(c.t, P.breathingAny)) && c.severity !== "mild",
  },

  // ── YELLOW: needs professional assessment ──
  { id: "chest-pain-any", category: "cardiac", level: "YELLOW", test: (c) => matchesAny(c.t, P.chestPain) || c.has("chest-pain") },
  { id: "breathing-any", category: "breathing", level: "YELLOW", test: (c) => c.has("breathing-difficulty") || matchesAny(c.t, P.breathingAny) },
  { id: "high-fever", category: "infection", level: "YELLOW", test: (c) => (c.temperatureC ?? 0) >= 39.5 },
  {
    id: "prolonged-fever",
    category: "infection",
    level: "YELLOW",
    test: (c) => (c.has("fever") || (c.temperatureC ?? 0) >= 38) && (c.durationHours ?? 0) >= 72,
  },
  { id: "worsening", category: "general", level: "YELLOW", test: (c) => c.trend === "worsening" },
  { id: "severe-symptoms", category: "general", level: "YELLOW", test: (c) => c.severity === "severe" },
  {
    id: "high-intensity",
    category: "general",
    level: "YELLOW",
    test: (c) => c.regions.some((r) => (r.intensity ?? 0) >= 7),
  },
  { id: "long-duration", category: "general", level: "YELLOW", test: (c) => (c.durationHours ?? 0) >= 24 * 14 },
  {
    id: "child-fever",
    category: "pediatric",
    level: "YELLOW",
    test: (c) => c.isChild && (c.has("fever") || (c.temperatureC ?? 0) >= 38),
  },
  { id: "child-vomiting-diarrhea", category: "pediatric", level: "YELLOW", test: (c) => c.isChild && (c.has("vomiting") || c.has("diarrhea")) },
  { id: "pregnancy-any", category: "pregnancy", level: "YELLOW", test: (c) => c.pregnant === true && (c.symptoms.length > 0 || c.regions.length > 0) },
  {
    id: "older-adult",
    category: "general",
    level: "YELLOW",
    test: (c) => (c.ageYears ?? 0) >= 65 && c.severity !== undefined && c.severity !== "mild",
  },
];

function buildCtx(input: SafetyContext): Ctx {
  const t = normalize(input.text ?? "");
  const symptomSet = new Set(input.symptoms);
  const ageMonths = input.ageMonths ?? (input.ageYears !== undefined ? input.ageYears * 12 : undefined);
  return {
    ...input,
    t,
    has: (id) => symptomSet.has(id),
    region: (prefix) => input.regions.some((r) => r.id.startsWith(prefix)),
    maxIntensity: (ids) => Math.max(0, ...input.regions.filter((r) => ids.includes(r.id)).map((r) => r.intensity ?? 0)),
    isChild: ageMonths !== undefined && ageMonths < 18 * 12,
    isInfant: ageMonths !== undefined && ageMonths < 12,
    under3Months: ageMonths !== undefined && ageMonths < 3,
  };
}

export function findFlags(input: SafetyContext): FlagHit[] {
  const ctx = buildCtx(input);
  const hits: FlagHit[] = [];
  for (const a of input.answerFlags ?? []) hits.push({ id: a.id, category: "general", level: a.level });
  for (const rule of RULES) {
    try {
      if (rule.test(ctx)) hits.push({ id: rule.id, category: rule.category, level: rule.level });
    } catch {
      // A failing rule must never silently lower the risk level.
      hits.push({ id: `${rule.id}-error`, category: "general", level: "YELLOW" });
    }
  }
  return hits;
}
