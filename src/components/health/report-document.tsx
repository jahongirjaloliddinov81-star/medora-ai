"use client";

import type { ReportData } from "@/features/health-reports/report-data";
import { useI18n } from "@/lib/localization/i18n";
import { formatDate, formatTime } from "@/lib/utils/date";

function Section({ title, children, ai, tag }: { title: string; children: React.ReactNode; ai?: boolean; tag: string }) {
  return (
    <section className="mt-6 break-inside-avoid">
      <h2 className="flex items-center gap-2 border-b border-slate-200 pb-1.5 text-[13px] font-semibold tracking-wide text-slate-500 uppercase">
        {title}
        <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium normal-case tracking-normal ${ai ? "bg-violet-100 text-violet-700" : "bg-slate-100 text-slate-600"}`}>{tag}</span>
      </h2>
      <div className="mt-2.5 text-[13.5px] leading-relaxed text-slate-800">{children}</div>
    </section>
  );
}

/** On-screen / printable report. Light theme so it prints cleanly. */
export function ReportDocument({ data }: { data: ReportData }) {
  const { t, intlLocale } = useI18n();
  const none = <span className="text-slate-400">{t("reports.doc.none")}</span>;

  return (
    <article className="print-area mx-auto max-w-[780px] rounded-2xl bg-white p-8 text-slate-900 shadow-pop md:p-12">
      <header className="flex items-start justify-between gap-6 border-b-2 border-slate-900 pb-5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-cyan-700 uppercase">{t("reports.doc.header")}</p>
          <h1 className="mt-1 text-[24px] font-semibold text-slate-900">{data.title}</h1>
          <p className="mt-1 text-[12px] text-slate-500">{t("reports.doc.generated", { date: formatDate(data.createdAt, intlLocale, { dateStyle: "long" }) })}</p>
        </div>
        <div className="text-right text-[11px] font-semibold tracking-[0.14em] text-slate-400">MEDORA AI</div>
      </header>

      {data.profile && (
        <dl className="mt-5 grid grid-cols-3 gap-4 rounded-xl bg-slate-50 p-4 text-[13px]">
          <div>
            <dt className="text-slate-500">{t("family.name")}</dt>
            <dd className="font-medium">{data.profile.name}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{t("reports.doc.age")}</dt>
            <dd className="font-medium">{data.profile.age ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{t("reports.doc.sex")}</dt>
            <dd className="font-medium">
              {t(`family.sexes.${data.profile.sex}`)}
              {data.profile.pregnant ? ` · ${t("family.pregnant")}` : ""}
            </dd>
          </div>
        </dl>
      )}

      <Section title={t("reports.mainConcern")} tag={t("reports.doc.reported")}>{data.mainConcern || none}</Section>

      {data.aiOverview && (
        <Section title={t("reports.aiOverview")} ai tag={t("reports.doc.aiGenerated")}>
          <p>{data.aiOverview}</p>
          <p className="mt-1 text-[11px] text-violet-700">{t("reports.aiOverviewNote")}</p>
        </Section>
      )}

      {data.assessments && (
        <Section title={t("reports.doc.timeline")} tag={t("reports.doc.reported")}>
          {data.assessments.length === 0
            ? none
            : data.assessments.map((a) => (
                <div key={a.id} className="mb-3 rounded-lg border border-slate-200 p-3">
                  <p className="flex justify-between text-[12px] text-slate-500">
                    <span>
                      {formatDate(a.createdAt, intlLocale)} · {formatTime(a.createdAt, intlLocale)}
                    </span>
                    <span>
                      {t("reports.doc.risk")}: {t(`risk.${a.risk}`)}
                    </span>
                  </p>
                  {a.input.regions.length > 0 && (
                    <p className="mt-1">
                      <strong>{t("history.regions")}:</strong> {a.input.regions.map((r) => `${t(`regions.${r.regionId}`)} (${t(`anatomy.sensations.${r.sensation}`).toLowerCase()}${r.painType ? `, ${t(`anatomy.painTypes.${r.painType}`).toLowerCase()}` : ""}, ${r.intensity}/10)`).join("; ")}
                    </p>
                  )}
                  {a.input.symptoms.length > 0 && (
                    <p>
                      <strong>{t("history.symptoms")}:</strong> {a.input.symptoms.map((s) => t(`symptoms.${s}`)).join(", ")}
                    </p>
                  )}
                  <p>
                    {t(`assessment.severityOptions.${a.input.severity}`)} · {t(`assessment.trendOptions.${a.input.trend}`)} · {t(`assessment.onsetOptions.${a.input.onset}`)}
                    {a.input.startedAt ? ` · ${t(`assessment.startedOptions.${a.input.startedAt}`)}` : ""}
                  </p>
                  {a.input.description && <p className="mt-1 italic text-slate-600">“{a.input.description}”</p>}
                </div>
              ))}
        </Section>
      )}

      {data.allergies && <Section title={t("reports.sections.allergies")} tag={t("reports.doc.reported")}>{data.allergies.length ? data.allergies.map((a) => `${a.substance}${a.reaction ? ` (${a.reaction})` : ""}`).join(", ") : none}</Section>}
      {data.medications && (
        <Section title={t("reports.sections.medications")} tag={t("reports.doc.reported")}>
          {data.medications.length ? (
            <ul className="list-inside list-disc">
              {data.medications.map((m) => (
                <li key={m.id}>
                  {m.name} — {m.doseText}
                  {m.instructions ? ` · ${m.instructions}` : ""}
                </li>
              ))}
            </ul>
          ) : (
            none
          )}
        </Section>
      )}
      {data.conditions && (
        <Section title={t("reports.sections.conditions")} tag={t("reports.doc.reported")}>
          {data.conditions.list.length ? data.conditions.list.join(", ") : none}
          {data.conditions.history && <p className="mt-1">{data.conditions.history}</p>}
        </Section>
      )}
      {data.temperatures && (
        <Section title={t("reports.sections.temperature")} tag={t("reports.doc.reported")}>
          {data.temperatures.length ? (
            <table className="w-full text-left text-[12.5px]">
              <tbody>
                {data.temperatures.map((x) => (
                  <tr key={x.at} className="border-b border-slate-100">
                    <td className="py-1 text-slate-500">
                      {formatDate(x.at, intlLocale)} {formatTime(x.at, intlLocale)}
                    </td>
                    <td className={`py-1 text-right font-medium ${x.c >= 38 ? "text-amber-700" : ""}`}>{x.c.toFixed(1)} °C</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            none
          )}
        </Section>
      )}
      {data.journal && (
        <Section title={t("reports.sections.journal")} tag={t("reports.doc.reported")}>
          {data.journal.length
            ? data.journal.map((j) => (
                <p key={j.id} className="mb-1">
                  <span className="text-slate-500">{formatDate(j.recordedAt, intlLocale)}:</span> {j.symptoms.map((s) => t(`symptoms.${s}`)).join(", ")} {j.notes}
                </p>
              ))
            : none}
        </Section>
      )}
      <Section title={t("reports.questions")} tag={t("reports.doc.reported")}>
        {data.questions.length ? (
          <ol className="list-inside list-decimal">
            {data.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        ) : (
          none
        )}
      </Section>
      {data.notes && <Section title={t("reports.notes")} tag={t("reports.doc.reported")}>{data.notes}</Section>}

      <footer className="mt-8 border-t border-slate-200 pt-3 text-[11px] leading-relaxed text-slate-500">{t("reports.doc.disclaimer")}</footer>
    </article>
  );
}
