"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { LanguageSelect } from "@/components/navigation/language-select";
import { LinkButton, IconButton } from "@/components/ui";
import { useI18n } from "@/lib/localization/i18n";
import { useSnapshot } from "@/lib/database/client";
import { cn } from "@/lib/utils/cn";

export function LandingHeader() {
  const { t } = useI18n();
  const snap = useSnapshot();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const links = [
    { href: "#features", label: t("landing.nav.features") },
    { href: "#how", label: t("landing.nav.how") },
    { href: "#safety", label: t("landing.nav.safety") },
    { href: "#privacy", label: t("landing.nav.privacy") },
  ];
  const appHref = snap.preferences.onboarded ? "/dashboard" : "/onboarding";
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-all duration-300", scrolled ? "border-b border-line bg-bg/80 backdrop-blur-xl" : "border-b border-transparent")}>
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-6 px-4 md:px-8">
        <Link href="/" aria-label="MEDORA AI">
          <Logo />
        </Link>
        <nav aria-label="Primary" className="ml-6 hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-[14px] text-text-2 transition-colors hover:text-text">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex-1" />
        <LanguageSelect compact className="hidden sm:inline-flex" />
        <Link href="/login" className="hidden px-2 text-[14px] text-text-2 hover:text-text sm:inline">
          {t("nav.signIn")}
        </Link>
        <LinkButton href={appHref} size="sm" className="hidden sm:inline-flex">
          {t("nav.openApp")}
        </LinkButton>
        <IconButton label={t("nav.menu")} className="md:hidden" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </IconButton>
      </div>
      {open && (
        <div className="border-t border-line bg-bg/95 px-4 py-4 backdrop-blur-xl md:hidden">
          <nav aria-label="Mobile" className="flex flex-col">
            {links.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-lg px-2 py-3 text-[15px] text-text-2">
                {l.label}
              </a>
            ))}
          </nav>
          <div className="mt-3 flex items-center gap-2">
            <LanguageSelect compact />
            <LinkButton href="/login" variant="outline" size="sm">
              {t("nav.signIn")}
            </LinkButton>
            <LinkButton href={appHref} size="sm">
              {t("nav.openApp")}
            </LinkButton>
          </div>
        </div>
      )}
    </header>
  );
}
