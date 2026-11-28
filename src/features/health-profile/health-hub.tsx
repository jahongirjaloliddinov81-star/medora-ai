"use client";

import Link from "next/link";
import { ArrowUpRight, BookHeart, ClipboardList, FileText, Pill } from "lucide-react";
import { useI18n } from "@/lib/localization/i18n";
import { useActiveProfile, useProfileCollection } from "@/lib/database/client";
import { PageHeader, Badge } from "@/components/ui";
import { ProfileAvatar } from "@/components/navigation/profile-avatar";
import { ageFromBirthDate } from "@/lib/utils/date";

export function HealthHub() {
  const { t } = useI18n();
  const profile = useActiveProfile();
  const journal = useProfileCollection("journal");
  const assessments = useProfileCollection("assessments");
  const meds = useProfileCollection("medications");
  const reports = useProfileCollection("reports");
  const allergies = useProfileCollection("allergies");
  const age = ageFromBirthDate(profile?.birthDate);

  const tiles = [
    { href: "/health/journal", icon: BookHeart, title: t("nav.journal"), body: t("journal.subtitle"), count: journal.length, accent: "#8A83FF" },
    { href: "/health/symptoms", icon: ClipboardList, title: t("nav.symptomHistory"), body: t("history.subtitle"), count: assessments.length, accent: "#53D8E8" },
    { href: "/health/medications", icon: Pill, title: t("nav.medicationHistory"), body: t("medications.subtitle"), count: meds.filter((m) => m.active).length, accent: "#39C99B" },
    { href: "/health/reports", icon: FileText, title: t("nav.reports"), body: t("reports.subtitle"), count: reports.length, accent: "#FFBF69" },
  ];

  return (
    <div className="space-y-8">
      <PageHeader title={t("nav.myHealth")} />
      {profile && (
        <section className="flex flex-col gap-5 rounded-[var(--radius-xl)] border border-line bg-gradient-to-br from-surface-2 to-surface p-6 md:flex-row md:items-center">
          <ProfileAvatar profile={profile} size={64} />
          <div className="min-w-0 flex-1">
            <p className="text-[22px] font-semibold">{profile.name}</p>
            <p className="mt-1 text-[14px] text-text-2">
              {t(`family.relationships.${profile.relationship}`)}
              {age !== undefined && ` · ${t("family.age", { n: age })}`}
              {profile.sex !== "unspecified" && ` · ${t(`family.sexes.${profile.sex}`)}`}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {allergies.map((a) => (
                <Badge key={a.id} tone="danger">
                  {a.substance}
                </Badge>
              ))}
              {profile.conditions.map((c) => (
                <Badge key={c}>{c}</Badge>
              ))}
            </div>
          </div>
          <Link href="/family" className="text-[14px] text-primary hover:underline">
            {t("family.editProfile")}
          </Link>
        </section>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <Link key={tile.href} href={tile.href} className="group relative overflow-hidden rounded-[var(--radius-lg)] border border-line bg-surface p-6 transition-colors hover:border-line-strong">
              <div className="pointer-events-none absolute -top-16 -right-16 size-40 rounded-full opacity-[0.08] blur-2xl transition-opacity group-hover:opacity-[0.16]" style={{ background: tile.accent }} aria-hidden />
              <div className="flex items-start justify-between">
                <span className="flex size-11 items-center justify-center rounded-xl border border-line bg-surface-2" style={{ color: tile.accent }}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <ArrowUpRight className="size-4 text-text-3 group-hover:text-text-2" aria-hidden />
              </div>
              <p className="mt-6 flex items-baseline gap-3">
                <span className="text-[18px] font-semibold text-text">{tile.title}</span>
                <span className="font-mono text-[13px] text-text-3">{tile.count}</span>
              </p>
              <p className="mt-1.5 text-[14px] leading-relaxed text-text-2">{tile.body}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
