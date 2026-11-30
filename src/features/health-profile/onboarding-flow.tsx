"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Database, Info, Plus, ShieldCheck, Sparkles, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button, Card, Checkbox, Field, Input, Segmented, Select, Switch, Badge, Spinner, useToast } from "@/components/ui";
import { LanguageSelect } from "@/components/navigation/language-select";
import { LoadFailedScreen } from "@/components/layout/app-shell";
import { useI18n, LOCALES } from "@/lib/localization/i18n";
import { getStore, useSnapshot, useStoreStatus } from "@/lib/database/client";
import { startDemo as startDemoMode } from "@/features/authentication/auth-actions";
import { COUNTRY_LIST } from "@/config/countries";
import { createId } from "@/lib/utils/id";
import { cn } from "@/lib/utils/cn";
import type { CountryCode, FamilyProfile, Locale, Sex, UnitSystem } from "@/types/health";

const basicsSchema = z.object({
  name: z.string().trim().min(1).max(80),
  birthDate: z
    .string()
    .optional()
    .refine((v) => !v || (!Number.isNaN(Date.parse(v)) && new Date(v) <= new Date()), "birth"),
  sex: z.enum(["female", "male", "unspecified"]),
  country: z.enum(["UZ", "TR", "KR", "US", "GB"]),
  units: z.enum(["metric", "imperial"]),
});
type Basics = z.infer<typeof basicsSchema>;

function TagInput({ label, why, placeholder, values, onChange }: { label: string; why: string; placeholder: string; values: string[]; onChange: (v: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const { t } = useI18n();
  const add = () => {
    const v = draft.trim();
    if (v && !values.includes(v)) onChange([...values, v].slice(0, 20));
    setDraft("");
  };
  return (
    <Field label={label} hint={why} optional optionalLabel={t("common.optional")}>
      <div className="flex gap-2">
        <Input
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button variant="secondary" onClick={add} aria-label={`${t("common.add")} ${label}`} leftIcon={<Plus className="size-4" />}>
          {t("common.add")}
        </Button>
      </div>
      {values.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {values.map((v) => (
            <li key={v} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 py-1 pr-1.5 pl-3 text-[13px]">
              {v}
              <button type="button" aria-label={`${t("common.remove")} ${v}`} onClick={() => onChange(values.filter((x) => x !== v))} className="rounded-full p-0.5 text-text-3 hover:text-text">
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}

export function OnboardingFlow() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const snap = useSnapshot();
  const status = useStoreStatus();
  const [step, setStep] = useState<"choose" | "basics" | "health" | "consent">("choose");
  const [basics, setBasics] = useState<Basics | null>(null);
  const [allergies, setAllergies] = useState<string[]>([]);
  const [medications, setMedications] = useState<string[]>([]);
  const [conditions, setConditions] = useState<string[]>([]);
  const [pregnant, setPregnant] = useState(false);
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [consentStore, setConsentStore] = useState(true);
  const [consentAi, setConsentAi] = useState(false);
  const [ack, setAck] = useState(false);

  const form = useForm<Basics>({
    resolver: zodResolver(basicsSchema),
    defaultValues: { name: snap.account.preferredName || "", sex: "unspecified", country: snap.preferences.country, units: "metric" },
  });

  const startDemo = () => {
    startDemoMode(locale);
    router.replace("/dashboard");
  };

  const finish = () => {
    if (!basics || !ack) return;
    const store = getStore();
    const now = new Date().toISOString();
    const profile: FamilyProfile = {
      id: createId(),
      name: basics.name,
      relationship: "self",
      birthDate: basics.birthDate || undefined,
      sex: basics.sex,
      pregnant: basics.sex === "female" ? pregnant : false,
      conditions,
      avatarColor: "#53D8E8",
      createdAt: now,
    };
    if (snap.mode === "demo") store.replace({ ...snap, mode: "local", profiles: [], activeProfileId: null, data: { ...snap.data, allergies: [], contacts: [], medications: [], reminders: [], medicationLogs: [], journal: [], wellness: [], assessments: [], consultations: [], reports: [] } });
    store.updateAccount({ preferredName: basics.name });
    store.upsertProfile(profile);
    store.setActiveProfile(profile.id);
    allergies.forEach((a) => store.upsert("allergies", { id: createId(), profileId: profile.id, substance: a, severity: "unknown" }));
    medications.forEach((m) =>
      store.upsert("medications", {
        id: createId(),
        profileId: profile.id,
        name: m,
        activeIngredients: [m.toLowerCase()],
        doseText: "—",
        startDate: now.slice(0, 10),
        active: true,
        createdAt: now,
      }),
    );
    if (contactName.trim() && contactPhone.trim()) store.upsert("contacts", { id: createId(), profileId: profile.id, name: contactName.trim(), phone: contactPhone.trim() });
    store.updatePreferences({
      country: basics.country as CountryCode,
      units: basics.units as UnitSystem,
      onboarded: true,
      consent: { storeHealthData: consentStore, aiProcessing: consentAi, updatedAt: now },
    });
    toast(t("common.saved"));
    router.replace("/dashboard");
  };

  const stepIndex = { choose: -1, basics: 0, health: 1, consent: 2 }[step];
  const sexWatch = form.watch("sex");

  // A signed-in account that is already set up (e.g. opened on a new device) goes
  // straight to its dashboard instead of creating a second profile.
  const alreadySetUp = status === "ready" && snap.mode === "cloud" && snap.preferences.onboarded && snap.profiles.length > 0;
  useEffect(() => {
    if (alreadySetUp) router.replace("/dashboard");
  }, [alreadySetUp, router]);

  if (status === "error") return <LoadFailedScreen />;
  if (status !== "ready" || alreadySetUp) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner label={t("common.loading")} />
      </div>
    );
  }

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[820px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" aria-hidden />
      <div className="relative mx-auto flex max-w-2xl flex-col px-4 py-8 md:py-14">
        <div className="mb-10 flex items-center justify-between">
          <Logo />
          <LanguageSelect compact />
        </div>

        <h1 className="text-[30px] leading-tight font-semibold md:text-[38px]">{t("onboarding.title")}</h1>
        <p className="mt-2 text-[15px] text-text-2">{t("onboarding.subtitle")}</p>

        {stepIndex >= 0 && (
          <ol className="mt-8 flex gap-2" aria-label="Progress">
            {(["basics", "health", "consent"] as const).map((s, i) => (
              <li key={s} className="flex-1">
                <div className={cn("h-1 rounded-full transition-colors", i <= stepIndex ? "bg-primary" : "bg-white/10")} />
                <span className={cn("mt-2 block text-[12px]", i === stepIndex ? "text-text" : "text-text-3")} aria-current={i === stepIndex ? "step" : undefined}>
                  {t(`onboarding.steps.${s}`)}
                </span>
              </li>
            ))}
          </ol>
        )}

        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }} className="mt-8">
            {step === "choose" && (
              <div>
                <h2 className="mb-4 text-lg font-semibold">{t("onboarding.choose.title")}</h2>
                <div className="grid gap-3 md:grid-cols-2">
                  {snap.mode !== "cloud" && (
                  <button type="button" onClick={startDemo} className="group rounded-[var(--radius-lg)] border border-violet/30 bg-violet/[0.06] p-5 text-left transition-colors hover:border-violet/50">
                    <Sparkles className="mb-4 size-6 text-violet" aria-hidden />
                    <p className="font-semibold">{t("onboarding.choose.demo")}</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-text-2">{t("onboarding.choose.demoBody")}</p>
                    <Badge tone="violet" className="mt-4">{t("common.demo")}</Badge>
                  </button>
                  )}
                  <button type="button" onClick={() => setStep("basics")} className="group rounded-[var(--radius-lg)] border border-line bg-surface p-5 text-left transition-colors hover:border-primary/40">
                    <Database className="mb-4 size-6 text-primary" aria-hidden />
                    <p className="font-semibold">{t("onboarding.choose.fresh")}</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-text-2">{t("onboarding.choose.freshBody")}</p>
                    <Badge className="mt-4">{t("common.localMode")}</Badge>
                  </button>
                </div>
              </div>
            )}

            {step === "basics" && (
              <form
                noValidate
                onSubmit={form.handleSubmit((v) => {
                  setBasics(v);
                  setStep("health");
                })}
              >
                <Card className="space-y-5 p-5 md:p-6">
                  <Field label={t("onboarding.basics.name")} htmlFor="ob-name" error={form.formState.errors.name && t("auth.errors.nameRequired")}>
                    <Input id="ob-name" autoComplete="given-name" aria-invalid={!!form.formState.errors.name} {...form.register("name")} />
                  </Field>
                  <Field label={t("onboarding.basics.birthDate")} htmlFor="ob-birth" hint={t("onboarding.basics.birthDateWhy")} optional optionalLabel={t("common.optional")} error={form.formState.errors.birthDate && t("family.validation.birth")}>
                    <Input id="ob-birth" type="date" max={new Date().toISOString().slice(0, 10)} {...form.register("birthDate")} />
                  </Field>
                  <Field label={t("onboarding.basics.sex")} hint={t("onboarding.basics.sexWhy")} optional optionalLabel={t("common.optional")}>
                    <Segmented<Sex>
                      label={t("onboarding.basics.sex")}
                      value={sexWatch}
                      onChange={(v) => form.setValue("sex", v)}
                      options={(["female", "male", "unspecified"] as const).map((s) => ({ value: s, label: t(`family.sexes.${s}`) }))}
                    />
                  </Field>
                  <div className="grid gap-5 md:grid-cols-2">
                    <Field label={t("onboarding.basics.country")} htmlFor="ob-country" hint={t("onboarding.basics.countryWhy")}>
                      <Select id="ob-country" {...form.register("country")}>
                        {COUNTRY_LIST.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name[locale]}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label={t("onboarding.basics.language")} htmlFor="ob-lang">
                      <Select id="ob-lang" value={locale} onChange={(e) => getStore().updatePreferences({ locale: e.target.value as Locale })}>
                        {LOCALES.map((l) => (
                          <option key={l.code} value={l.code}>
                            {l.label}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                  <Field label={t("onboarding.basics.units")}>
                    <Segmented<UnitSystem>
                      label={t("onboarding.basics.units")}
                      value={form.watch("units")}
                      onChange={(v) => form.setValue("units", v)}
                      options={[
                        { value: "metric", label: t("onboarding.basics.metric") },
                        { value: "imperial", label: t("onboarding.basics.imperial") },
                      ]}
                    />
                  </Field>
                </Card>
                <div className="mt-6 flex justify-between">
                  <Button variant="ghost" leftIcon={<ArrowLeft className="size-4" />} onClick={() => setStep("choose")}>
                    {t("common.back")}
                  </Button>
                  <Button type="submit" rightIcon={<ArrowRight className="size-4" />}>
                    {t("common.continue")}
                  </Button>
                </div>
              </form>
            )}

            {step === "health" && (
              <div>
                <Card className="space-y-6 p-5 md:p-6">
                  <TagInput label={t("onboarding.health.allergies")} why={t("onboarding.health.allergiesWhy")} placeholder={t("onboarding.health.allergyPlaceholder")} values={allergies} onChange={setAllergies} />
                  <TagInput label={t("onboarding.health.medications")} why={t("onboarding.health.medicationsWhy")} placeholder={t("onboarding.health.medicationPlaceholder")} values={medications} onChange={setMedications} />
                  <TagInput label={t("onboarding.health.conditions")} why={t("onboarding.health.conditionsWhy")} placeholder={t("onboarding.health.conditionPlaceholder")} values={conditions} onChange={setConditions} />
                  {basics?.sex === "female" && <Checkbox checked={pregnant} onChange={setPregnant} label={t("onboarding.health.pregnant")} />}
                  <Field label={t("onboarding.health.contact")} optional optionalLabel={t("common.optional")}>
                    <div className="grid gap-2 md:grid-cols-2">
                      <Input aria-label={t("onboarding.health.contactName")} placeholder={t("onboarding.health.contactName")} value={contactName} onChange={(e) => setContactName(e.target.value)} />
                      <Input aria-label={t("onboarding.health.contactPhone")} placeholder={t("onboarding.health.contactPhone")} type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
                    </div>
                  </Field>
                </Card>
                <div className="mt-6 flex justify-between">
                  <Button variant="ghost" leftIcon={<ArrowLeft className="size-4" />} onClick={() => setStep("basics")}>
                    {t("common.back")}
                  </Button>
                  <div className="flex gap-2">
                    <Button variant="ghost" onClick={() => setStep("consent")}>
                      {t("common.skipForNow")}
                    </Button>
                    <Button rightIcon={<ArrowRight className="size-4" />} onClick={() => setStep("consent")}>
                      {t("common.continue")}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {step === "consent" && (
              <div>
                <Card className="space-y-5 p-5 md:p-6">
                  <div className="flex items-center gap-2 text-primary">
                    <ShieldCheck className="size-5" aria-hidden />
                    <h2 className="font-semibold text-text">{t("onboarding.consent.title")}</h2>
                  </div>
                  <Switch checked={consentStore} onChange={setConsentStore} label={t("onboarding.consent.store")} description={t("onboarding.consent.storeBody")} />
                  <Switch checked={consentAi} onChange={setConsentAi} label={t("onboarding.consent.ai")} description={t("onboarding.consent.aiBody")} />
                  <div className="rounded-xl border border-line bg-bg/60 p-4">
                    <Checkbox checked={ack} onChange={setAck} label={t("onboarding.consent.disclaimer")} />
                  </div>
                  {!consentStore && (
                    <p className="flex items-start gap-2 text-[12px] text-warning">
                      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                      {t("onboarding.consent.storeBody")}
                    </p>
                  )}
                </Card>
                <div className="mt-6 flex justify-between">
                  <Button variant="ghost" leftIcon={<ArrowLeft className="size-4" />} onClick={() => setStep("health")}>
                    {t("common.back")}
                  </Button>
                  <Button disabled={!ack} onClick={finish}>
                    {t("onboarding.consent.finish")}
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
