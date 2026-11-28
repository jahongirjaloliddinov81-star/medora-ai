/**
 * Health education articles. Short summaries written for MEDORA from the listed public
 * sources. Every article lists its sources; links were checked on `linksCheckedAt`.
 * They have not yet been reviewed by a clinician — the UI states this.
 */

export type ArticleCategory = "symptoms" | "firstAid" | "sleep" | "hydration" | "activity" | "nutrition" | "mental" | "prevention" | "seekCare";

export interface ArticleSource {
  title: string;
  organization: string;
  url: string;
}

export interface Article {
  slug: string;
  category: ArticleCategory;
  title: string;
  summary: string;
  minutes: number;
  sections: { heading: string; points: string[] }[];
  sources: ArticleSource[];
  linksCheckedAt: string;
}

const CHECKED = "2026-11-28";

export const ARTICLES: Article[] = [
  {
    slug: "fever",
    category: "symptoms",
    title: "Fever: what it is and when to get help",
    summary: "A high temperature is usually the body fighting an infection. Know the signs that need prompt medical attention — especially in babies.",
    minutes: 3,
    sections: [
      { heading: "What counts as a high temperature", points: ["A temperature of 38 °C or above is generally considered a high temperature (fever).", "You may feel hot to touch on the chest or back, or feel shivery."] },
      { heading: "General self-care", points: ["Rest and drink plenty of fluids to avoid dehydration.", "Wear light clothing and keep the room comfortable.", "Record your temperature in the Health Journal so you can see how it changes."] },
      {
        heading: "Babies and children — get advice promptly",
        points: ["A baby under 3 months with a temperature of 38 °C or higher needs urgent medical advice.", "A baby aged 3–6 months with a temperature of 39 °C or higher should be checked by a healthcare professional.", "Any child who seems very unwell, is hard to wake, or has a rash that does not fade under a glass needs urgent help."],
      },
      { heading: "Seek urgent help if", points: ["A high temperature comes with a stiff neck, a rash that does not fade, confusion, or difficulty breathing.", "The fever lasts more than a few days or keeps getting worse."] },
    ],
    sources: [
      { title: "High temperature (fever) in adults", organization: "NHS", url: "https://www.nhs.uk/conditions/fever-in-adults/" },
      { title: "High temperature (fever) in children", organization: "NHS", url: "https://www.nhs.uk/conditions/fever-in-children/" },
    ],
    linksCheckedAt: CHECKED,
  },
  {
    slug: "stroke-fast",
    category: "firstAid",
    title: "Recognising a stroke: think FAST",
    summary: "A stroke is a medical emergency. Recognising the signs quickly and calling emergency services saves lives.",
    minutes: 2,
    sections: [
      { heading: "FAST", points: ["Face — the face may have dropped on one side; the person may not be able to smile.", "Arms — they may not be able to lift both arms and keep them there.", "Speech — speech may be slurred or garbled, or they may not be able to talk.", "Time — call emergency services immediately if you see any of these signs."] },
      { heading: "Other possible signs", points: ["Sudden weakness or numbness on one side of the body.", "Sudden loss of vision or blurred vision.", "Sudden confusion, dizziness or a severe headache."] },
      { heading: "What to do", points: ["Call your local emergency number straight away — do not wait to see if symptoms improve.", "Note the time symptoms started; responders will ask."] },
    ],
    sources: [{ title: "Stroke — Symptoms", organization: "NHS", url: "https://www.nhs.uk/conditions/stroke/symptoms/" }],
    linksCheckedAt: CHECKED,
  },
  {
    slug: "better-sleep",
    category: "sleep",
    title: "Simple habits for better sleep",
    summary: "Regular routines and a calm environment help most people sleep better.",
    minutes: 3,
    sections: [
      { heading: "Keep a routine", points: ["Go to bed and wake up at similar times every day, including weekends.", "Wind down before bed with something relaxing, such as reading or a warm bath."] },
      { heading: "Set up your space", points: ["Keep the bedroom dark, quiet and cool.", "Put screens away for a while before bed."] },
      { heading: "During the day", points: ["Regular physical activity can help you sleep.", "Avoid large meals, caffeine and alcohol close to bedtime."] },
      { heading: "When to talk to a professional", points: ["If poor sleep lasts for weeks or affects your daily life, speak to a doctor."] },
    ],
    sources: [
      { title: "How to get to sleep", organization: "NHS", url: "https://www.nhs.uk/live-well/sleep-and-tiredness/how-to-get-to-sleep/" },
      { title: "Sleep — Every Mind Matters", organization: "NHS", url: "https://www.nhs.uk/every-mind-matters/mental-health-issues/sleep/" },
    ],
    linksCheckedAt: CHECKED,
  },
  {
    slug: "hydration",
    category: "hydration",
    title: "Staying hydrated",
    summary: "Most people get enough fluid by drinking regularly through the day. Needs rise in hot weather, during exercise and when unwell.",
    minutes: 2,
    sections: [
      { heading: "How much", points: ["UK guidance suggests aiming for about 6 to 8 cups or glasses of fluid a day.", "Water, lower-fat milk and sugar-free drinks, including tea and coffee, all count."] },
      { heading: "When you may need more", points: ["In hot weather, when you are physically active, or when you have a fever, vomiting or diarrhoea."] },
      { heading: "Safe water", points: ["Where tap water may not be safe, use safely managed drinking water sources."] },
    ],
    sources: [
      { title: "Water, drinks and your health", organization: "NHS", url: "https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/water-drinks-nutrition/" },
      { title: "Drinking-water — Fact sheet", organization: "World Health Organization", url: "https://www.who.int/news-room/fact-sheets/detail/drinking-water" },
    ],
    linksCheckedAt: CHECKED,
  },
  {
    slug: "physical-activity",
    category: "activity",
    title: "How much physical activity do adults need?",
    summary: "Any activity is better than none. WHO recommends a weekly mix of aerobic and muscle-strengthening activity for adults.",
    minutes: 2,
    sections: [
      { heading: "WHO recommendations for adults (18–64)", points: ["At least 150–300 minutes of moderate-intensity aerobic activity a week, or 75–150 minutes of vigorous activity, or a combination.", "Muscle-strengthening activities on 2 or more days a week.", "Reduce long periods of sitting."] },
      { heading: "Getting started", points: ["Start small and build up gradually.", "If you have a health condition or new symptoms during exercise, check with a healthcare professional."] },
    ],
    sources: [{ title: "Physical activity — Fact sheet", organization: "World Health Organization", url: "https://www.who.int/news-room/fact-sheets/detail/physical-activity" }],
    linksCheckedAt: CHECKED,
  },
  {
    slug: "healthy-diet",
    category: "nutrition",
    title: "Basics of a healthy diet",
    summary: "Plenty of fruit and vegetables, less salt and less free sugar are core WHO recommendations.",
    minutes: 2,
    sections: [
      { heading: "WHO guidance for adults", points: ["Eat at least 400 g (about five portions) of fruit and vegetables a day.", "Keep salt intake below 5 g a day.", "Limit free sugars to less than 10% of total energy intake."] },
      { heading: "Everyday tips", points: ["Choose whole grains, legumes and nuts.", "Prefer water over sugary drinks."] },
    ],
    sources: [{ title: "Healthy diet — Fact sheet", organization: "World Health Organization", url: "https://www.who.int/news-room/fact-sheets/detail/healthy-diet" }],
    linksCheckedAt: CHECKED,
  },
  {
    slug: "mental-wellbeing",
    category: "mental",
    title: "Looking after your mental well-being",
    summary: "Small, regular actions — connecting with others, staying active and sleeping well — support mental health.",
    minutes: 3,
    sections: [
      { heading: "Everyday actions", points: ["Stay connected with people you trust and talk about how you feel.", "Be physically active and keep a regular sleep pattern.", "Try relaxation or breathing exercises when you feel stressed."] },
      { heading: "When to get help", points: ["If low mood or anxiety lasts for weeks or affects daily life, speak to a doctor.", "If you are thinking about harming yourself, contact emergency services or someone you trust immediately."] },
    ],
    sources: [{ title: "Every Mind Matters", organization: "NHS", url: "https://www.nhs.uk/every-mind-matters/" }],
    linksCheckedAt: CHECKED,
  },
  {
    slug: "handwashing",
    category: "prevention",
    title: "Handwashing: a simple way to prevent infection",
    summary: "Washing your hands properly is one of the easiest ways to reduce the spread of germs.",
    minutes: 2,
    sections: [
      { heading: "How", points: ["Wet your hands, apply soap and rub all surfaces, including between fingers and under nails.", "Wash for at least 20 seconds — about as long as singing “Happy Birthday” twice.", "Rinse and dry thoroughly."] },
      { heading: "When", points: ["Before eating or preparing food, after using the toilet, after coughing or sneezing, and after caring for someone who is unwell."] },
    ],
    sources: [{ title: "How to wash your hands", organization: "NHS", url: "https://www.nhs.uk/live-well/best-way-to-wash-your-hands/" }],
    linksCheckedAt: CHECKED,
  },
  {
    slug: "when-to-call-emergency",
    category: "seekCare",
    title: "When to call emergency services",
    summary: "Some symptoms need immediate help. If in doubt, call your local emergency number.",
    minutes: 3,
    sections: [
      {
        heading: "Call emergency services for",
        points: [
          "Signs of a heart attack, such as chest pain, pressure, heaviness or tightness.",
          "Signs of a stroke (face drooping, arm weakness, speech problems).",
          "Severe difficulty breathing, or someone who is unconscious or unresponsive.",
          "Heavy bleeding that will not stop, or a serious injury.",
          "A seizure (fit), especially a first one or one that does not stop.",
          "Sudden, rapid swelling of the lips, mouth, throat or tongue.",
          "Sudden confusion, or thoughts of suicide or self-harm.",
        ],
      },
      { heading: "In MEDORA", points: ["MEDORA checks for these warning signs before any other guidance and shows your country’s emergency number. It never calls for you."] },
    ],
    sources: [
      { title: "When to call 999", organization: "NHS", url: "https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/" },
      { title: "Recognizing medical emergencies", organization: "MedlinePlus (U.S. National Library of Medicine)", url: "https://medlineplus.gov/ency/article/001927.htm" },
    ],
    linksCheckedAt: CHECKED,
  },
];

export function getArticle(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}
