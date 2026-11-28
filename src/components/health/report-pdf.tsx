"use client";

import { Document, Font, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import type { ReportData } from "@/features/health-reports/report-data";

/** PDF rendering of a doctor report. Loaded on demand (dynamic import) to keep bundles small. */

let registered = false;
function registerFonts() {
  if (registered) return;
  Font.register({
    family: "NotoSans",
    fonts: [
      { src: "/fonts/NotoSans-Regular.ttf", fontWeight: 400 },
      { src: "/fonts/NotoSans-Bold.ttf", fontWeight: 700 },
    ],
  });
  registered = true;
}

const s = StyleSheet.create({
  page: { padding: 40, fontFamily: "NotoSans", fontSize: 10, color: "#0f172a", lineHeight: 1.45 },
  eyebrow: { fontSize: 8, color: "#0e7490", letterSpacing: 1.5, textTransform: "uppercase", fontWeight: 700 },
  title: { fontSize: 18, fontWeight: 700, marginTop: 4 },
  meta: { fontSize: 8.5, color: "#64748b", marginTop: 2 },
  header: { borderBottomWidth: 2, borderBottomColor: "#0f172a", paddingBottom: 10, marginBottom: 10 },
  box: { backgroundColor: "#f1f5f9", borderRadius: 6, padding: 10, flexDirection: "row", gap: 20, marginBottom: 6 },
  label: { fontSize: 8, color: "#64748b" },
  section: { marginTop: 12 },
  h2: { fontSize: 9, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: 1, borderBottomWidth: 1, borderBottomColor: "#e2e8f0", paddingBottom: 3, marginBottom: 5 },
  tag: { fontSize: 7, color: "#6d28d9" },
  card: { borderWidth: 1, borderColor: "#e2e8f0", borderRadius: 5, padding: 7, marginBottom: 6 },
  muted: { color: "#94a3b8" },
  footer: { position: "absolute", bottom: 24, left: 40, right: 40, fontSize: 7.5, color: "#64748b", borderTopWidth: 1, borderTopColor: "#e2e8f0", paddingTop: 6 },
});

export interface PdfLabels {
  t: (key: string, vars?: Record<string, string | number>) => string;
  date: (iso: string) => string;
}

function Section({ title, tag, children }: { title: string; tag: string; children: React.ReactNode }) {
  return (
    <View style={s.section} wrap={false}>
      <Text style={s.h2}>
        {title} <Text style={s.tag}>· {tag}</Text>
      </Text>
      {children}
    </View>
  );
}

function ReportPdf({ data, l }: { data: ReportData; l: PdfLabels }) {
  const { t } = l;
  const reported = t("reports.doc.reported");
  const none = <Text style={s.muted}>{t("reports.doc.none")}</Text>;
  return (
    <Document title={data.title} author="MEDORA AI" creator="MEDORA AI">
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <Text style={s.eyebrow}>{t("reports.doc.header")}</Text>
          <Text style={s.title}>{data.title}</Text>
          <Text style={s.meta}>{t("reports.doc.generated", { date: l.date(data.createdAt) })}</Text>
        </View>
        {data.profile && (
          <View style={s.box}>
            <View>
              <Text style={s.label}>{t("family.name")}</Text>
              <Text>{data.profile.name}</Text>
            </View>
            <View>
              <Text style={s.label}>{t("reports.doc.age")}</Text>
              <Text>{data.profile.age ?? "—"}</Text>
            </View>
            <View>
              <Text style={s.label}>{t("reports.doc.sex")}</Text>
              <Text>
                {t(`family.sexes.${data.profile.sex}`)}
                {data.profile.pregnant ? ` · ${t("family.pregnant")}` : ""}
              </Text>
            </View>
          </View>
        )}
        <Section title={t("reports.mainConcern")} tag={reported}>
          {data.mainConcern ? <Text>{data.mainConcern}</Text> : none}
        </Section>
        {data.aiOverview && (
          <Section title={t("reports.aiOverview")} tag={t("reports.doc.aiGenerated")}>
            <Text>{data.aiOverview}</Text>
            <Text style={[s.tag, { marginTop: 3 }]}>{t("reports.aiOverviewNote")}</Text>
          </Section>
        )}
        {data.assessments && (
          <View style={s.section}>
            <Text style={s.h2}>
              {t("reports.doc.timeline")} <Text style={s.tag}>· {reported}</Text>
            </Text>
            {data.assessments.length === 0
              ? none
              : data.assessments.map((a) => (
                  <View key={a.id} style={s.card} wrap={false}>
                    <Text style={s.meta}>
                      {l.date(a.createdAt)} · {t("reports.doc.risk")}: {t(`risk.${a.risk}`)}
                    </Text>
                    {a.input.regions.length > 0 && <Text>{a.input.regions.map((r) => `${t(`regions.${r.regionId}`)} (${r.intensity}/10)`).join("; ")}</Text>}
                    {a.input.symptoms.length > 0 && <Text>{a.input.symptoms.map((x) => t(`symptoms.${x}`)).join(", ")}</Text>}
                    <Text>
                      {t(`assessment.severityOptions.${a.input.severity}`)} · {t(`assessment.trendOptions.${a.input.trend}`)} · {t(`assessment.onsetOptions.${a.input.onset}`)}
                    </Text>
                    {a.input.description ? <Text style={{ color: "#475569" }}>“{a.input.description}”</Text> : null}
                  </View>
                ))}
          </View>
        )}
        {data.allergies && (
          <Section title={t("reports.sections.allergies")} tag={reported}>
            {data.allergies.length ? <Text>{data.allergies.map((a) => `${a.substance}${a.reaction ? ` (${a.reaction})` : ""}`).join(", ")}</Text> : none}
          </Section>
        )}
        {data.medications && (
          <Section title={t("reports.sections.medications")} tag={reported}>
            {data.medications.length ? data.medications.map((m) => <Text key={m.id}>• {m.name} — {m.doseText}{m.instructions ? ` · ${m.instructions}` : ""}</Text>) : none}
          </Section>
        )}
        {data.conditions && (
          <Section title={t("reports.sections.conditions")} tag={reported}>
            {data.conditions.list.length ? <Text>{data.conditions.list.join(", ")}</Text> : none}
            {data.conditions.history ? <Text>{data.conditions.history}</Text> : null}
          </Section>
        )}
        {data.temperatures && (
          <Section title={t("reports.sections.temperature")} tag={reported}>
            {data.temperatures.length ? data.temperatures.map((x) => <Text key={x.at}>{l.date(x.at)} — {x.c.toFixed(1)} °C</Text>) : none}
          </Section>
        )}
        {data.journal && (
          <Section title={t("reports.sections.journal")} tag={reported}>
            {data.journal.length ? data.journal.map((j) => <Text key={j.id}>{l.date(j.recordedAt)}: {j.symptoms.map((x) => t(`symptoms.${x}`)).join(", ")} {j.notes ?? ""}</Text>) : none}
          </Section>
        )}
        <Section title={t("reports.questions")} tag={reported}>
          {data.questions.length ? data.questions.map((q, i) => <Text key={q}>{i + 1}. {q}</Text>) : none}
        </Section>
        {data.notes ? (
          <Section title={t("reports.notes")} tag={reported}>
            <Text>{data.notes}</Text>
          </Section>
        ) : null}
        <Text style={s.footer} fixed>
          {t("reports.doc.disclaimer")}
        </Text>
      </Page>
    </Document>
  );
}

export async function renderReportPdf(data: ReportData, labels: PdfLabels): Promise<Blob> {
  registerFonts();
  return pdf(<ReportPdf data={data} l={labels} />).toBlob();
}
