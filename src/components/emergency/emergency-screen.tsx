"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Copy, HeartHandshake, MapPin, Phone, Share2, Siren } from "lucide-react";
import { useI18n } from "@/lib/localization/i18n";
import { useActiveProfile, useProfileCollection, useSnapshot } from "@/lib/database/client";
import { getCountry } from "@/config/countries";
import { ageFromBirthDate } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";

/**
 * Full-attention emergency guidance. Deliberately static: no entrance animation,
 * high contrast, one obvious primary action. MEDORA never places the call itself.
 */
export function EmergencyScreen({ reasons = [], onBack, backHref, embedded }: { reasons?: string[]; onBack?: () => void; backHref?: string; embedded?: boolean }) {
  const { t, m, intlLocale } = useI18n();
  const snap = useSnapshot();
  const profile = useActiveProfile();
  const allergies = useProfileCollection("allergies");
  const medications = useProfileCollection("medications").filter((m) => m.active);
  const country = getCountry(snap.preferences.country);
  const primary = country.primaryEmergency;
  const [locState, setLocState] = useState<"idle" | "locating" | "denied" | "done">("idle");
  const [copied, setCopied] = useState(false);
  const crisis = reasons.includes("self-harm");
  const age = ageFromBirthDate(profile?.birthDate);

  const shareLocation = () => {
    if (!("geolocation" in navigator)) {
      setLocState("denied");
      return;
    }
    setLocState("locating");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const url = `https://www.openstreetmap.org/?mlat=${pos.coords.latitude.toFixed(5)}&mlon=${pos.coords.longitude.toFixed(5)}#map=17/${pos.coords.latitude.toFixed(5)}/${pos.coords.longitude.toFixed(5)}`;
        const text = `${t("emergency.shareText")} ${url}`;
        setLocState("done");
        try {
          if (navigator.share) await navigator.share({ text });
          else {
            await navigator.clipboard.writeText(text);
            setCopied(true);
          }
        } catch {
          /* user cancelled share sheet */
        }
      },
      () => setLocState("denied"),
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  const verifiedDate = new Intl.DateTimeFormat(intlLocale, { dateStyle: "medium" }).format(new Date(country.emergencyVerifiedAt));

  return (
    <section
      role="alertdialog"
      aria-labelledby="emergency-title"
      aria-describedby="emergency-body"
      className={cn("relative overflow-hidden rounded-[var(--radius-xl)] border-2 border-emergency/70 bg-[#1a0a10]", embedded ? "" : "min-h-[calc(100dvh-10rem)]")}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-emergency/25 to-transparent" aria-hidden />
      <div className="relative mx-auto max-w-3xl px-5 py-8 md:px-10 md:py-12">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-emergency px-3 py-1 text-[12px] font-bold tracking-[0.12em] text-white uppercase">
          <Siren className="size-4" aria-hidden /> {t("nav.emergency")}
        </div>
        <h1 id="emergency-title" className="text-[32px] leading-[1.1] font-bold text-white md:text-[44px]">
          {crisis ? t("emergency.crisisTitle") : t("emergency.title")}
        </h1>
        <p id="emergency-body" className="mt-4 max-w-2xl text-[17px] leading-relaxed text-[#ffd6db] md:text-[19px]">
          {crisis ? t("emergency.crisisBody") : t("emergency.body")}
        </p>

        <a
          href={`tel:${primary.number}`}
          className="mt-8 flex min-h-[72px] w-full items-center justify-center gap-3 rounded-2xl bg-emergency px-6 text-[22px] font-bold text-white shadow-[0_20px_50px_-15px_rgba(255,82,102,0.9)] transition-colors hover:bg-[#ff6b7c] focus-visible:outline-white md:text-[26px]"
        >
          <Phone className="size-7" aria-hidden />
          {t("emergency.call", { number: primary.number })}
        </a>
        <p className="mt-2 text-center text-[13px] text-[#ffb3bc]">
          {t(`emergency.service.${primary.service}`)} · {t("emergency.callNote")}
        </p>

        {country.otherNumbers.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <span className="text-[13px] text-[#ffb3bc]">{t("emergency.otherNumbers")}:</span>
            {country.otherNumbers.map((n) => (
              <a key={n.number} href={`tel:${n.number}`} className="rounded-lg border border-emergency/40 px-3 py-1.5 text-[14px] font-semibold text-white hover:bg-emergency/20">
                {n.number} · {t(`emergency.service.${n.service}`)}
              </a>
            ))}
          </div>
        )}

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <Link href="/healthcare?mode=emergency" className="flex min-h-14 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-4 text-[16px] font-semibold text-white hover:bg-white/10">
            <MapPin className="size-5" aria-hidden /> {t("emergency.findCare")}
          </Link>
          <button type="button" onClick={shareLocation} className="flex min-h-14 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-4 text-[16px] font-semibold text-white hover:bg-white/10">
            {copied ? <Copy className="size-5" aria-hidden /> : <Share2 className="size-5" aria-hidden />}
            {locState === "locating" ? t("emergency.locating") : copied ? t("common.copied") : t("emergency.share")}
          </button>
        </div>
        <p className="mt-2 text-[12px] text-[#ffb3bc]" aria-live="polite">
          {locState === "denied" ? t("emergency.locationDenied") : t("emergency.shareNote")}
        </p>

        {reasons.length > 0 && (
          <div className="mt-8">
            <h2 className="text-[13px] font-semibold tracking-[0.1em] text-[#ffb3bc] uppercase">{t("emergency.reasons")}</h2>
            <ul className="mt-2 space-y-1.5">
              {reasons.map((r) => (
                <li key={r} className="flex items-start gap-2 text-[16px] text-white">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-emergency" aria-hidden />
                  {t(`safety.reason.${r}`)}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[13px] text-[#ffb3bc]">{t("emergency.notConfirmed")}</p>
          </div>
        )}

        {crisis && (
          <div className="mt-8 flex items-start gap-3 rounded-xl border border-white/15 bg-white/[0.05] p-4 text-[15px] text-white">
            <HeartHandshake className="mt-0.5 size-5 shrink-0" aria-hidden />
            {t("emergency.crisisBody")}
          </div>
        )}

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-white/12 bg-black/25 p-4">
            <h2 className="text-[15px] font-semibold text-white">{t("emergency.summary")}</h2>
            <p className="text-[12px] text-[#ffb3bc]">{t("emergency.summaryNote")}</p>
            <dl className="mt-3 space-y-2 text-[14px]">
              <div>
                <dt className="text-[#ffb3bc]">{t("emergency.person")}</dt>
                <dd className="text-white">
                  {profile?.name ?? "—"}
                  {age !== undefined ? ` · ${age} ${t("common.years")}` : ""}
                  {profile?.pregnant ? ` · ${t("family.pregnant")}` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-[#ffb3bc]">{t("emergency.allergies")}</dt>
                <dd className="text-white">{allergies.length ? allergies.map((a) => a.substance).join(", ") : t("reports.doc.none")}</dd>
              </div>
              <div>
                <dt className="text-[#ffb3bc]">{t("emergency.medications")}</dt>
                <dd className="text-white">{medications.length ? medications.map((m) => m.name).join(", ") : t("reports.doc.none")}</dd>
              </div>
            </dl>
          </div>
          <div className="rounded-xl border border-white/12 bg-black/25 p-4">
            <h2 className="text-[15px] font-semibold text-white">{t("emergency.whileWaiting")}</h2>
            <ul className="mt-3 space-y-2 text-[14px] text-white">
              {m.emergency.waitTips.map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-white/60" aria-hidden />
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mt-8 text-[12px] text-[#ffb3bc]">
          {t("emergency.verifiedSource", { date: verifiedDate, source: country.emergencySources.map((s) => s.organization).join("; ") })}
        </p>

        {(onBack || backHref) &&
          (onBack ? (
            <button type="button" onClick={onBack} className="mt-6 inline-flex items-center gap-2 text-[14px] text-[#ffd6db] underline-offset-4 hover:underline">
              <ArrowLeft className="size-4" aria-hidden /> {t("emergency.back")}
            </button>
          ) : (
            <Link href={backHref!} className="mt-6 inline-flex items-center gap-2 text-[14px] text-[#ffd6db] underline-offset-4 hover:underline">
              <ArrowLeft className="size-4" aria-hidden /> {t("emergency.back")}
            </Link>
          ))}
      </div>
    </section>
  );
}

