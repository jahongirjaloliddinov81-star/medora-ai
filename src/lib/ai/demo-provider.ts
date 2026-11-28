import type { Locale } from "@/types/health";
import type { AIProvider, AIRequestContext } from "./provider";
import type {
  AssessmentAnalysis,
  AssessmentInputPayload,
  ChatMessageInput,
  ChatReply,
  DoctorReportNarrative,
  FollowUpQuestions,
  HealthExplanation,
} from "./schemas";

/**
 * Demo provider — used when no AI key is configured.
 * Returns clearly labelled SAMPLE responses assembled from templates. It is not an AI
 * and never claims to assess anyone; the UI shows a "Demo response" badge on every reply.
 */

type Copy = {
  summaryIntro: string;
  noDescription: string;
  possibilityName: string;
  possibilityText: string;
  unknowns: string[];
  selfCare: string[];
  stepsGreen: string[];
  stepsYellow: string[];
  stepsRed: string[];
  seekCareIf: string[];
  chatAsk: string;
  chatFollow: string[];
  chatSummaryReady: string;
  explainTitle: string;
  explainBody: string;
  explainPoints: string[];
  reportOverview: string;
  reportQuestions: string[];
  severity: Record<"mild" | "moderate" | "severe", string>;
  trend: Record<"improving" | "same" | "worsening" | "unknown", string>;
};

const COPY: Record<Locale, Copy> = {
  en: {
    summaryIntro: "Demo summary based on what you entered:",
    noDescription: "No free-text description was given.",
    possibilityName: "Sample possibility (demo)",
    possibilityText: "In demo mode MEDORA does not generate possible explanations. With an AI provider configured, cautious possibilities to discuss with a clinician would appear here.",
    unknowns: ["Results of a physical examination", "Any tests a clinician might order"],
    selfCare: ["Rest and drink fluids regularly.", "Keep a note of how your symptoms change in the Health Journal."],
    stepsGreen: ["Monitor your symptoms over the next 24–48 hours.", "Contact a pharmacist or doctor if you are unsure or symptoms persist."],
    stepsYellow: ["Arrange an appointment with a doctor or clinic soon — ideally within 24 hours.", "Bring your MEDORA report to the appointment."],
    stepsRed: ["Contact emergency services now."],
    seekCareIf: ["Symptoms get worse or new symptoms appear", "You develop difficulty breathing, chest pain, confusion or fainting", "You feel something is seriously wrong"],
    chatAsk: "Thank you. This is a demo response, not an AI assessment. To help organise the information, could you tell me a bit more?",
    chatFollow: ["When did this start?", "Is it getting better, worse, or staying the same?", "How severe is it: mild, moderate or severe?"],
    chatSummaryReady: "Thanks — that is enough to prepare a demo summary. You can review and correct it below. Remember: this is sample content, not medical advice.",
    explainTitle: "Demo explanation",
    explainBody: "This is placeholder educational text shown in demo mode. With an AI provider configured, MEDORA would give a short general explanation here. For verified information, see the Health Education centre and its listed sources.",
    explainPoints: ["Demo content — not medical advice", "Check reliable sources such as national health services"],
    reportOverview: "Demo overview: this section would contain a neutral summary of the user-reported information for a clinician. It is generated from templates in demo mode.",
    reportQuestions: ["What could be causing these symptoms?", "Which warning signs should make me seek urgent care?", "Do I need any tests?"],
    severity: { mild: "mild", moderate: "moderate", severe: "severe" },
    trend: { improving: "improving", same: "unchanged", worsening: "worsening", unknown: "trend unknown" },
  },
  uz: {
    summaryIntro: "Siz kiritgan maʼlumotlar asosidagi demo xulosa:",
    noDescription: "Erkin matnli tavsif berilmagan.",
    possibilityName: "Namuna ehtimol (demo)",
    possibilityText: "Demo rejimida MEDORA ehtimoliy sabablarni yaratmaydi. AI provayder ulanganda, shifokor bilan muhokama qilish uchun ehtiyotkor ehtimollar shu yerda chiqadi.",
    unknowns: ["Shifokor koʻrigi natijalari", "Shifokor tayinlashi mumkin boʻlgan tahlillar"],
    selfCare: ["Dam oling va muntazam suyuqlik iching.", "Belgilaringiz qanday oʻzgarayotganini Sogʻliq kundaligida yozib boring."],
    stepsGreen: ["Keyingi 24–48 soat davomida belgilaringizni kuzating.", "Ishonchingiz komil boʻlmasa yoki belgilar davom etsa, farmatsevt yoki shifokorga murojaat qiling."],
    stepsYellow: ["Tez orada — imkon boʻlsa 24 soat ichida — shifokor yoki klinikaga yoziling.", "MEDORA hisobotingizni qabulga olib boring."],
    stepsRed: ["Hoziroq tez yordam xizmatiga qoʻngʻiroq qiling."],
    seekCareIf: ["Belgilar kuchaysa yoki yangi belgilar paydo boʻlsa", "Nafas qisishi, koʻkrak ogʻrigʻi, chalkashlik yoki hushdan ketish boʻlsa", "Jiddiy muammo borligini his qilsangiz"],
    chatAsk: "Rahmat. Bu demo javob, AI baholash emas. Maʼlumotni tartiblash uchun biroz batafsilroq aytib bera olasizmi?",
    chatFollow: ["Bu qachon boshlandi?", "Yaxshilanyaptimi, yomonlashyaptimi yoki oʻzgarmayaptimi?", "Qanchalik kuchli: yengil, oʻrtacha yoki kuchli?"],
    chatSummaryReady: "Rahmat — demo xulosa tayyorlash uchun bu yetarli. Uni quyida koʻrib chiqib, tuzatishingiz mumkin. Eslatma: bu namuna, tibbiy maslahat emas.",
    explainTitle: "Demo tushuntirish",
    explainBody: "Bu demo rejimida koʻrsatiladigan namuna matn. AI provayder ulanganda MEDORA bu yerda qisqa umumiy tushuntirish beradi. Tasdiqlangan maʼlumot uchun Sogʻliq taʼlimi boʻlimi va undagi manbalarga qarang.",
    explainPoints: ["Demo kontent — tibbiy maslahat emas", "Milliy sogʻliqni saqlash xizmatlari kabi ishonchli manbalarni tekshiring"],
    reportOverview: "Demo sharh: bu boʻlimda shifokor uchun foydalanuvchi bildirgan maʼlumotlarning neytral xulosasi boʻladi. Demo rejimida u shablonlardan tuziladi.",
    reportQuestions: ["Bu belgilarga nima sabab boʻlishi mumkin?", "Qaysi xavfli belgilar paydo boʻlsa, shoshilinch yordamga murojaat qilishim kerak?", "Menga tahlillar kerakmi?"],
    severity: { mild: "yengil", moderate: "oʻrtacha", severe: "kuchli" },
    trend: { improving: "yaxshilanmoqda", same: "oʻzgarmagan", worsening: "yomonlashmoqda", unknown: "dinamika nomaʼlum" },
  },
  ru: {
    summaryIntro: "Демо-сводка на основе введённых вами данных:",
    noDescription: "Текстовое описание не указано.",
    possibilityName: "Пример возможной причины (демо)",
    possibilityText: "В демо-режиме MEDORA не формирует возможные причины. При подключённом AI-провайдере здесь появятся осторожные варианты для обсуждения с врачом.",
    unknowns: ["Результаты осмотра врача", "Анализы, которые может назначить врач"],
    selfCare: ["Отдыхайте и регулярно пейте жидкость.", "Отмечайте изменения симптомов в Дневнике здоровья."],
    stepsGreen: ["Наблюдайте за симптомами в течение 24–48 часов.", "Если сомневаетесь или симптомы не проходят, обратитесь к фармацевту или врачу."],
    stepsYellow: ["Запишитесь к врачу или в клинику в ближайшее время — желательно в течение 24 часов.", "Возьмите с собой отчёт MEDORA."],
    stepsRed: ["Немедленно обратитесь в экстренные службы."],
    seekCareIf: ["Симптомы усиливаются или появляются новые", "Появились затруднённое дыхание, боль в груди, спутанность сознания или обморок", "Вы чувствуете, что происходит что-то серьёзное"],
    chatAsk: "Спасибо. Это демо-ответ, а не оценка AI. Чтобы упорядочить информацию, расскажите, пожалуйста, подробнее:",
    chatFollow: ["Когда это началось?", "Становится лучше, хуже или без изменений?", "Насколько сильно: слабо, умеренно или сильно?"],
    chatSummaryReady: "Спасибо — этого достаточно для демо-сводки. Вы можете проверить и исправить её ниже. Помните: это пример, а не медицинская рекомендация.",
    explainTitle: "Демо-объяснение",
    explainBody: "Это текст-заглушка для демо-режима. При подключённом AI-провайдере MEDORA даст здесь краткое общее объяснение. Проверенную информацию смотрите в разделе «Образование» с указанными источниками.",
    explainPoints: ["Демо-контент — не медицинская рекомендация", "Проверяйте надёжные источники, например национальные службы здравоохранения"],
    reportOverview: "Демо-обзор: здесь будет нейтральная сводка сообщённой пользователем информации для врача. В демо-режиме она формируется из шаблонов.",
    reportQuestions: ["Что может вызывать эти симптомы?", "При каких признаках нужно срочно обращаться за помощью?", "Нужны ли мне анализы?"],
    severity: { mild: "слабые", moderate: "умеренные", severe: "сильные" },
    trend: { improving: "улучшение", same: "без изменений", worsening: "ухудшение", unknown: "динамика неизвестна" },
  },
};

export class DemoProvider implements AIProvider {
  readonly id = "demo" as const;
  readonly isDemo = true;

  async analyzeSymptoms(input: AssessmentInputPayload, ctx: AIRequestContext): Promise<AssessmentAnalysis> {
    const c = COPY[ctx.locale];
    const reported = [
      `${c.severity[input.severity]} · ${c.trend[input.trend]}`,
      ...input.symptoms.map((s) => s.replace(/-/g, " ")),
      ...input.regions.map((r) => `${r.regionId.replace(/-/g, " ")} — ${r.sensation} ${r.intensity}/10`),
    ];
    const steps = ctx.ruleRisk === "RED" ? c.stepsRed : ctx.ruleRisk === "YELLOW" ? c.stepsYellow : c.stepsGreen;
    return {
      summary: `${c.summaryIntro} ${input.description.trim() ? `"${input.description.trim().slice(0, 300)}"` : c.noDescription}`,
      userReported: reported.slice(0, 15),
      possibilities: [{ name: c.possibilityName, explanation: c.possibilityText }],
      unknowns: c.unknowns,
      selfCare: ctx.ruleRisk === "GREEN" ? c.selfCare : [],
      nextSteps: steps,
      seekCareIf: c.seekCareIf,
      suggestedRisk: ctx.ruleRisk,
    };
  }

  summarizeAssessment(input: AssessmentInputPayload, ctx: AIRequestContext) {
    return this.analyzeSymptoms(input, ctx);
  }

  async generateFollowUpQuestions(): Promise<FollowUpQuestions> {
    // The deterministic interview engine already covers follow-up questions in demo mode.
    return { questions: [] };
  }

  async explainHealthInformation(topic: string, ctx: AIRequestContext): Promise<HealthExplanation> {
    const c = COPY[ctx.locale];
    return { title: `${c.explainTitle}: ${topic.slice(0, 100)}`, explanation: c.explainBody, keyPoints: c.explainPoints, whenToSeekCare: c.seekCareIf };
  }

  async generateDoctorReport(_data: string, ctx: AIRequestContext): Promise<DoctorReportNarrative> {
    const c = COPY[ctx.locale];
    return { overview: c.reportOverview, questionsToConsider: c.reportQuestions };
  }

  async chat(messages: ChatMessageInput[], ctx: AIRequestContext): Promise<ChatReply> {
    const c = COPY[ctx.locale];
    const userTurns = messages.filter((m) => m.role === "user").length;
    if (userTurns >= 3) {
      return { reply: c.chatSummaryReady, followUpQuestions: [], suggestedRisk: ctx.ruleRisk, readyToSummarize: true };
    }
    return {
      reply: c.chatAsk,
      followUpQuestions: userTurns === 1 ? c.chatFollow : c.chatFollow.slice(1),
      suggestedRisk: ctx.ruleRisk,
      readyToSummarize: false,
    };
  }
}
