"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, LogOut, RefreshCcw, Trash2 } from "lucide-react";
import type { CountryCode, Locale, UnitSystem } from "@/types/health";
import { useI18n, LOCALES } from "@/lib/localization/i18n";
import { getStore, useActiveProfile, useSnapshot } from "@/lib/database/client";
import { getSupabase } from "@/lib/database/supabase-client";
import { COUNTRY_LIST } from "@/config/countries";
import { Alert, Badge, Button, Card, Field, Input, Modal, PageHeader, Segmented, Select, Switch, Tabs, useToast } from "@/components/ui";
import { PrivacyExplainer } from "./privacy-content";
import { getJSON } from "@/lib/api/client";
import { formatDate } from "@/lib/utils/date";
import type { CollectionName } from "@/lib/database/types";

type Tab = "profile" | "preferences" | "privacy" | "account";

function ControlRow({ title, body, action }: { title: string; body: string; action: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-[14px] font-medium text-text">{title}</p>
        <p className="mt-0.5 text-[13px] text-text-3">{body}</p>
      </div>
      <div className="shrink-0">{action}</div>
    </div>
  );
}

export function SettingsView() {
  const { t, intlLocale } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const snap = useSnapshot();
  const profile = useActiveProfile();
  const [tab, setTab] = useState<Tab>(() => (typeof window !== "undefined" && window.location.hash === "#privacy" ? "privacy" : "profile"));
  const [name, setName] = useState(snap.account.preferredName);
  const [ai, setAi] = useState<{ provider: string; demo: boolean } | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const store = getStore();
  const consent = snap.preferences.consent;

  useEffect(() => {
    void getJSON<{ provider: string; demo: boolean }>("/api/ai/status").then((r) => r.ok && setAi(r.data));
  }, []);

  const exportData = () => {
    const blob = new Blob([store.exportData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medora-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast(t("privacy.exported"));
  };

  const deleteRecords = () => {
    if (!profile || !window.confirm(t("common.confirmDelete"))) return;
    (["journal", "assessments", "medications", "reminders", "medicationLogs", "reports", "wellness", "consultations"] as CollectionName[]).forEach((c) => store.clearCollection(c, profile.id));
    toast(t("privacy.deleted", { name: profile.name }));
  };

  const clearConsult = () => {
    if (!profile || !window.confirm(t("common.confirmDelete"))) return;
    store.clearCollection("consultations", profile.id);
    toast(t("privacy.cleared"));
  };

  const deleteAll = async () => {
    const supabase = getSupabase();
    const token = snap.mode === "cloud" ? (await supabase?.auth.getSession())?.data.session?.access_token : undefined;
    // Removes every profile and record (RLS-protected delete in cloud mode).
    await store.resetAll();
    if (token) {
      const res = await fetch("/api/account/delete", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) toast(t("settings.account.deleteManual"), "info");
    }
    await supabase?.auth.signOut();
    setDeleteOpen(false);
    router.replace("/");
  };

  const setConsent = (patch: Partial<typeof consent>) => store.updatePreferences({ consent: { ...consent, ...patch, updatedAt: new Date().toISOString() } });

  return (
    <div className="space-y-6">
      <PageHeader title={t("settings.title")} description={t("settings.subtitle")} />
      <Tabs<Tab>
        label={t("settings.title")}
        value={tab}
        onChange={setTab}
        tabs={(["profile", "preferences", "privacy", "account"] as const).map((v) => ({ value: v, label: t(`settings.tabs.${v}`) }))}
      />

      {tab === "profile" && (
        <Card className="max-w-2xl space-y-5 p-5 md:p-6">
          <Field label={t("settings.preferredName")} htmlFor="s-name">
            <div className="flex gap-2">
              <Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
              <Button
                onClick={() => {
                  store.updateAccount({ preferredName: name.trim() });
                  toast(t("settings.savedMsg"));
                }}
              >
                {t("common.save")}
              </Button>
            </div>
          </Field>
          <p className="text-[13px] text-text-3">
            {t("family.editProfile")}:{" "}
            <a href="/family" className="text-primary hover:underline">
              {t("nav.family")}
            </a>
          </p>
        </Card>
      )}

      {tab === "preferences" && (
        <Card className="max-w-2xl space-y-6 p-5 md:p-6">
          <Field label={t("settings.language")} htmlFor="s-lang">
            <Select id="s-lang" value={snap.preferences.locale} onChange={(e) => store.updatePreferences({ locale: e.target.value as Locale })}>
              {LOCALES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("settings.country")} htmlFor="s-country" hint={t("onboarding.basics.countryWhy")}>
            <Select id="s-country" value={snap.preferences.country} onChange={(e) => store.updatePreferences({ country: e.target.value as CountryCode })}>
              {COUNTRY_LIST.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name[snap.preferences.locale]} · {c.primaryEmergency.number}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("settings.units")}>
            <Segmented<UnitSystem>
              label={t("settings.units")}
              value={snap.preferences.units}
              onChange={(v) => store.updatePreferences({ units: v })}
              options={[
                { value: "metric", label: t("onboarding.basics.metric") },
                { value: "imperial", label: t("onboarding.basics.imperial") },
              ]}
            />
          </Field>
        </Card>
      )}

      {tab === "privacy" && (
        <div className="space-y-6">
          <p className="max-w-3xl text-[15px] leading-relaxed text-text-2">{t("privacy.intro")}</p>
          <PrivacyExplainer />
          <Card className="p-5 md:p-6">
            <h2 className="text-[16px] font-semibold">{t("privacy.consent")}</h2>
            <p className="mt-1 text-[12px] text-text-3">{t("privacy.consentUpdated", { date: formatDate(consent.updatedAt, intlLocale) })}</p>
            <div className="mt-4 space-y-4">
              <Switch checked={consent.storeHealthData} onChange={(v) => setConsent({ storeHealthData: v })} label={t("privacy.consentStore")} description={t("onboarding.consent.storeBody")} />
              <Switch checked={consent.aiProcessing} onChange={(v) => setConsent({ aiProcessing: v })} label={t("privacy.consentAi")} description={t("onboarding.consent.aiBody")} />
            </div>
          </Card>
          <Card className="divide-y divide-line px-5 md:px-6">
            <h2 className="py-4 text-[16px] font-semibold">{t("privacy.controls")}</h2>
            <ControlRow title={t("privacy.export")} body={t("privacy.exportBody")} action={<Button variant="secondary" leftIcon={<Download className="size-4" />} onClick={exportData}>{t("privacy.export")}</Button>} />
            <ControlRow title={t("privacy.clearConsult")} body={t("privacy.clearConsultBody")} action={<Button variant="secondary" onClick={clearConsult}>{t("common.clear")}</Button>} />
            <ControlRow title={t("privacy.deleteRecords")} body={t("privacy.deleteRecordsBody")} action={<Button variant="outline" leftIcon={<Trash2 className="size-4" />} onClick={deleteRecords}>{t("common.delete")}</Button>} />
            <ControlRow title={t("privacy.deleteAll")} body={t("privacy.deleteAllBody")} action={<Button variant="danger" onClick={() => setDeleteOpen(true)}>{t("privacy.deleteAll")}</Button>} />
          </Card>
        </div>
      )}

      {tab === "account" && (
        <div className="max-w-2xl space-y-5">
          <Card className="p-5 md:p-6">
            <p className="text-[13px] text-text-3">{t("settings.dataMode")}</p>
            <div className="mt-2 flex items-start gap-3">
              <Badge tone={snap.mode === "demo" ? "violet" : snap.mode === "cloud" ? "success" : "neutral"}>{snap.mode === "demo" ? t("common.demo") : snap.mode === "cloud" ? t("common.cloudMode") : t("common.localMode")}</Badge>
              <p className="text-[14px] text-text-2">{t(`settings.modes.${snap.mode}`)}</p>
            </div>
            {snap.mode === "demo" && (
              <div className="mt-5 rounded-xl border border-line p-4">
                <p className="text-[14px] font-medium">{t("settings.leaveDemo")}</p>
                <p className="mt-0.5 text-[13px] text-text-3">{t("settings.leaveDemoBody")}</p>
                <Button
                  className="mt-3"
                  variant="secondary"
                  leftIcon={<RefreshCcw className="size-4" />}
                  onClick={async () => {
                    await store.resetAll();
                    router.replace("/onboarding");
                  }}
                >
                  {t("settings.leaveDemo")}
                </Button>
              </div>
            )}
          </Card>
          <Card className="p-5 md:p-6">
            <p className="text-[13px] text-text-3">{t("settings.aiStatus")}</p>
            <p className="mt-1 text-[15px] text-text">{ai ? (ai.demo ? t("settings.aiDemo") : `${t("settings.aiLive")} · ${ai.provider}`) : t("common.loading")}</p>
          </Card>
          <Card className="p-5 md:p-6">
            <p className="text-[14px] text-text">{snap.account.email ? t("settings.account.signedInAs", { email: snap.account.email }) : t("settings.account.notSignedIn")}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {snap.mode === "cloud" ? (
                <Button
                  variant="secondary"
                  leftIcon={<LogOut className="size-4" />}
                  onClick={async () => {
                    await getSupabase()?.auth.signOut();
                    router.replace("/");
                  }}
                >
                  {t("nav.signOut")}
                </Button>
              ) : (
                <Button variant="secondary" onClick={() => router.push("/login")}>
                  {t("nav.signIn")}
                </Button>
              )}
              <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                {t("settings.account.deleteAccount")}
              </Button>
            </div>
          </Card>
        </div>
      )}

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={snap.mode === "cloud" ? t("settings.account.deleteAccount") : t("privacy.deleteAll")}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button variant="danger" disabled={confirmText !== "DELETE"} onClick={() => void deleteAll()}>
              {t("common.delete")}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Alert tone="danger">{snap.mode === "cloud" ? t("settings.account.deleteBody") : t("privacy.deleteAllBody")}</Alert>
          <Field label={t("settings.account.deleteConfirm")} htmlFor="del-confirm">
            <Input id="del-confirm" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
