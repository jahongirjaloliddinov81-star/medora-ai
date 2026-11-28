"use client";

import { useState } from "react";
import { ChevronDown, ExternalLink, FlaskConical, Info, Pill, SearchX, ShieldCheck, ShieldQuestion } from "lucide-react";
import type { CountryCode } from "@/types/health";
import type { MedicineLabel, MedicineSearchResponse } from "@/types/medicine";
import { useI18n } from "@/lib/localization/i18n";
import { useActiveProfile, useProfileCollection, useSnapshot } from "@/lib/database/client";
import { COUNTRIES, COUNTRY_LIST } from "@/config/countries";
import { getJSON } from "@/lib/api/client";
import { checkMedication } from "@/lib/medical-safety";
import { ageFromBirthDate, formatDate } from "@/lib/utils/date";
import { Alert, Badge, Button, Card, EmptyState, ErrorState, PageHeader, SearchInput, Select, Skeleton } from "@/components/ui";
import { MedicationWarnings } from "@/components/health/medication-warnings";
import { cn } from "@/lib/utils/cn";

type Field = "any" | "brand" | "generic" | "ingredient" | "category";
const EXAMPLES = ["ibuprofen", "paracetamol", "cetirizine", "loratadine"];

function LabelSection({ title, text, tone }: { title: string; text?: string; tone?: "warning" | "danger" }) {
  if (!text) return null;
  return (
    <div>
      <h4 className={cn("text-[12px] font-semibold tracking-[0.06em] uppercase", tone === "danger" ? "text-[#ff8593]" : tone === "warning" ? "text-warning" : "text-text-3")}>{title}</h4>
      <p className="mt-1 text-[14px] leading-relaxed whitespace-pre-line text-text-2">{text}</p>
    </div>
  );
}

function MedicineCard({ label, retrievedAt, sourceLabel }: { label: MedicineLabel; retrievedAt?: string; sourceLabel?: string }) {
  const { t, intlLocale } = useI18n();
  const profile = useActiveProfile();
  const meds = useProfileCollection("medications");
  const allergies = useProfileCollection("allergies");
  const [open, setOpen] = useState(false);
  const [showDosage, setShowDosage] = useState(false);
  const [checked, setChecked] = useState(false);
  const name = label.brandNames[0] ?? label.genericNames[0] ?? "—";
  const rx = label.productType?.toLowerCase().includes("prescription");
  const warnings = checked
    ? checkMedication({ name, activeIngredients: label.activeIngredients.length ? label.activeIngredients : label.genericNames }, { existing: meds, allergies, ageYears: ageFromBirthDate(profile?.birthDate), pregnant: profile?.pregnant })
    : [];
  const significant = warnings.filter((w) => w.severity !== "info");

  return (
    <article className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex w-full items-start gap-4 p-5 text-left">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 text-primary">
          <Pill className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-[16px] font-semibold text-text">{name}</span>
            {rx ? <Badge tone="warning">Rx</Badge> : label.productType ? <Badge>{label.productType}</Badge> : null}
          </span>
          <span className="mt-0.5 block truncate text-[13px] text-text-2">{label.genericNames.join(", ")}</span>
          <span className="mt-2 flex flex-wrap gap-1.5">
            {label.activeIngredients.slice(0, 4).map((i) => (
              <Badge key={i} tone="primary">
                {i.toLowerCase()}
              </Badge>
            ))}
            {label.routes.slice(0, 2).map((r) => (
              <Badge key={r}>{r.toLowerCase()}</Badge>
            ))}
          </span>
        </span>
        <ChevronDown className={cn("mt-1 size-5 shrink-0 text-text-3 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="space-y-5 border-t border-line p-5">
          {rx && <Alert tone="warning">{t("medicines.rxNote")}</Alert>}
          <dl className="grid gap-3 text-[13px] sm:grid-cols-2">
            {label.manufacturer && (
              <div>
                <dt className="text-text-3">{t("medicines.manufacturer")}</dt>
                <dd className="text-text">{label.manufacturer}</dd>
              </div>
            )}
            {label.pharmClass.length > 0 && (
              <div>
                <dt className="text-text-3">{t("medicines.category")}</dt>
                <dd className="text-text">{label.pharmClass.join(", ")}</dd>
              </div>
            )}
          </dl>
          <LabelSection title={t("medicines.form")} text={label.forms} />
          <LabelSection title={t("medicines.uses")} text={label.indications} />
          <LabelSection title={t("medicines.warnings")} text={label.warnings} tone="warning" />
          <LabelSection title={t("medicines.doNotUse")} text={label.doNotUse} tone="danger" />
          <LabelSection title={t("medicines.contraindications")} text={label.contraindications} tone="danger" />
          <LabelSection title={t("medicines.sideEffects")} text={label.adverseReactions} />
          <LabelSection title={t("medicines.pregnancy")} text={label.pregnancy} />
          <LabelSection title={t("medicines.pediatric")} text={label.pediatricUse} />
          <LabelSection title={t("medicines.storage")} text={label.storage} />

          {label.dosageOfficial && (
            <div className="rounded-xl border border-line bg-bg/50 p-4">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-text">
                <Info className="size-4 text-warning" aria-hidden /> {t("medicines.dosage")}
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-warning">{t("medicines.dosageNote")}</p>
              {showDosage ? (
                <p className="mt-3 text-[13px] leading-relaxed whitespace-pre-line text-text-2">{label.dosageOfficial}</p>
              ) : (
                <Button size="sm" variant="ghost" className="mt-2" onClick={() => setShowDosage(true)}>
                  {t("medicines.showDosage")}
                </Button>
              )}
            </div>
          )}

          <div className="space-y-3 rounded-xl border border-line p-4">
            <Button size="sm" variant="secondary" leftIcon={<ShieldCheck className="size-4" />} onClick={() => setChecked(true)} disabled={checked}>
              {t("medicines.safetyCheck")}
            </Button>
            {checked && (significant.length ? <MedicationWarnings warnings={warnings} /> : <Alert tone="success">{t("medicines.safetyCheckNone")}</Alert>)}
            <p className="text-[12px] text-text-3">{t("medicines.pharmacistNote")}</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 text-[12px] text-text-3">
            <span>{t("medicines.verifiedSource", { source: sourceLabel ?? "" })}</span>
            {label.labelEffectiveDate && (
              <span>
                {t("medicines.labelDate")}: {formatDate(label.labelEffectiveDate, intlLocale)}
              </span>
            )}
            {retrievedAt && (
              <span>
                {t("medicines.retrieved")}: {formatDate(retrievedAt, intlLocale)}
              </span>
            )}
            <a href={label.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
              {t("medicines.viewSource")} <ExternalLink className="size-3" aria-hidden />
            </a>
          </div>
        </div>
      )}
    </article>
  );
}

export function MedicineExplorer() {
  const { t, locale } = useI18n();
  const snap = useSnapshot();
  const [q, setQ] = useState("");
  const [field, setField] = useState<Field>("any");
  const [country, setCountry] = useState<CountryCode>(snap.preferences.country);
  const [state, setState] = useState<{ status: "idle" | "loading" | "done" | "error"; data?: MedicineSearchResponse; searchedCountry?: CountryCode }>({ status: "idle" });

  const search = async (term = q, c: CountryCode = country) => {
    const query = term.trim();
    if (query.length < 2) return;
    setState({ status: "loading" });
    const r = await getJSON<MedicineSearchResponse>(`/api/medicines?${new URLSearchParams({ q: query, country: c, field })}`);
    if (!r.ok) return setState({ status: "error" });
    setState({ status: "done", data: r.data, searchedCountry: c });
  };

  const data = state.data;
  const searchedConfig = state.searchedCountry ? COUNTRIES[state.searchedCountry] : undefined;

  return (
    <div className="space-y-6">
      <PageHeader title={t("medicines.title")} description={t("medicines.subtitle")} />

      <Card className="p-4 md:p-5">
        <div className="flex flex-col gap-3 lg:flex-row">
          <SearchInput value={q} onChange={setQ} onSubmit={() => void search()} label={t("medicines.searchLabel")} placeholder={t("medicines.searchPlaceholder")} className="flex-1" />
          <div className="grid grid-cols-2 gap-3 lg:w-[380px]">
            <Select aria-label={t("common.filter")} value={field} onChange={(e) => setField(e.target.value as Field)}>
              {(["any", "brand", "generic", "ingredient", "category"] as const).map((f) => (
                <option key={f} value={f}>
                  {t(`medicines.field.${f}`)}
                </option>
              ))}
            </Select>
            <Select aria-label={t("medicines.country")} value={country} onChange={(e) => setCountry(e.target.value as CountryCode)}>
              {COUNTRY_LIST.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name[locale]}
                </option>
              ))}
            </Select>
          </div>
          <Button onClick={() => void search()} disabled={q.trim().length < 2} loading={state.status === "loading"}>
            {t("common.search")}
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-text-3">
          <span>{t("medicines.examples")}:</span>
          {EXAMPLES.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => {
                setQ(e);
                void search(e);
              }}
              className="rounded-full border border-line px-2.5 py-1 text-text-2 hover:border-primary/40 hover:text-text"
            >
              {e}
            </button>
          ))}
        </div>
      </Card>

      {state.status === "idle" && <EmptyState icon={<FlaskConical className="size-5" />} title={t("medicines.startTitle")} description={t("medicines.startBody")} />}
      {state.status === "loading" && (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-28 rounded-[var(--radius-lg)]" />
          ))}
        </div>
      )}
      {state.status === "error" && <ErrorState title={t("errors.title")} description={t("medicines.error")} action={<Button variant="secondary" onClick={() => void search()}>{t("common.retry")}</Button>} />}

      {state.status === "done" && data && !data.verified && searchedConfig && (
        <div className="rounded-[var(--radius-lg)] border border-warning/30 bg-warning/[0.05] p-6">
          <div className="flex items-start gap-4">
            <ShieldQuestion className="mt-0.5 size-6 shrink-0 text-warning" aria-hidden />
            <div>
              <h2 className="text-[17px] font-semibold text-warning">{t("medicines.notVerified")}</h2>
              <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-text-2">{t("medicines.notVerifiedBody", { country: searchedConfig.name[locale] })}</p>
              <Button
                className="mt-4"
                variant="secondary"
                onClick={() => {
                  setCountry("US");
                  void search(q, "US");
                }}
              >
                {t("medicines.verifiedSource", { source: COUNTRIES.US.medicineSource?.label ?? "" })}
              </Button>
            </div>
          </div>
        </div>
      )}

      {state.status === "done" && data?.verified && (
        <section aria-live="polite" className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-text-2">
            <Badge tone="success">
              <ShieldCheck className="size-3" aria-hidden /> {data.source?.label}
            </Badge>
            <span>{data.results.length}</span>
          </div>
          {data.results.length === 0 ? (
            <EmptyState icon={<SearchX className="size-5" />} title={t("medicines.noResults")} description={t("medicines.noResultsBody")} />
          ) : (
            data.results.map((r) => <MedicineCard key={r.id} label={r} retrievedAt={data.retrievedAt} sourceLabel={data.source?.label} />)
          )}
        </section>
      )}
    </div>
  );
}
