"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { ChevronDown, LogOut, Menu, Siren } from "lucide-react";
import { NAV_ITEMS, MOBILE_NAV, type NavItem } from "@/config/navigation";
import { Logo } from "@/components/brand/logo";
import { ProfileSwitcher } from "@/components/navigation/profile-switcher";
import { LanguageSelect } from "@/components/navigation/language-select";
import { Button, Drawer, IconButton } from "@/components/ui";
import { Alert, Badge, Spinner } from "@/components/ui/primitives";
import { useI18n } from "@/lib/localization/i18n";
import { getStore, useSnapshot, useStoreStatus, useSyncState } from "@/lib/database/client";
import { getSupabase } from "@/lib/database/supabase-client";
import { getCountry } from "@/config/countries";
import { cn } from "@/lib/utils/cn";
import { ReminderNotifier } from "@/features/medication/use-reminder-notifications";

function isActive(pathname: string, href: string) {
  return pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
}

function NavLink({ item, pathname, depth = 0, onNavigate }: { item: NavItem; pathname: string; depth?: number; onNavigate?: () => void }) {
  const { t } = useI18n();
  const active = isActive(pathname, item.href) && !item.children;
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] transition-colors",
        depth > 0 && "py-1.5 pl-9 text-[13.5px]",
        active ? "text-text" : "text-text-2 hover:bg-white/[0.035] hover:text-text",
      )}
    >
      {active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl border border-line bg-white/[0.05]" transition={{ type: "spring", damping: 30, stiffness: 380 }} />}
      {active && <span className="absolute top-1/2 left-0 h-4 w-[3px] -translate-y-1/2 rounded-full bg-primary" aria-hidden />}
      <Icon className={cn("relative size-[18px] shrink-0", active ? "text-primary" : "text-text-3 group-hover:text-text-2", depth > 0 && "size-4")} aria-hidden />
      <span className="relative truncate">{t(`nav.${item.key}`)}</span>
    </Link>
  );
}

function NavGroup({ item, pathname, onNavigate }: { item: NavItem; pathname: string; onNavigate?: () => void }) {
  const { t } = useI18n();
  const within = pathname.startsWith(item.href);
  const [manual, setManual] = useState<boolean | null>(null);
  const open = manual ?? within;
  const setOpen = (fn: (v: boolean) => boolean) => setManual(fn(open));
  const Icon = item.icon;
  return (
    <div>
      <div className="flex items-center">
        <Link
          href={item.href}
          onClick={onNavigate}
          aria-current={pathname === item.href ? "page" : undefined}
          className={cn("flex flex-1 items-center gap-3 rounded-xl px-3 py-2 text-[14px] transition-colors", within ? "text-text" : "text-text-2 hover:bg-white/[0.035] hover:text-text")}
        >
          <Icon className={cn("size-[18px]", within ? "text-primary" : "text-text-3")} aria-hidden />
          {t(`nav.${item.key}`)}
        </Link>
        <IconButton label={t(`nav.${item.key}`)} size="sm" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </IconButton>
      </div>
      <motion.div initial={false} animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }} className="overflow-hidden">
        <div className="relative mt-0.5 space-y-0.5 before:absolute before:top-1 before:bottom-1 before:left-[21px] before:w-px before:bg-line">
          {item.children!.map((c) => (
            <NavLink key={c.href} item={c} pathname={pathname} depth={1} onNavigate={onNavigate} />
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const snap = useSnapshot();
  const main = NAV_ITEMS.filter((i) => i.key !== "settings");
  const settings = NAV_ITEMS.find((i) => i.key === "settings")!;
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <Link href="/" aria-label="MEDORA AI" onClick={onNavigate}>
          <Logo />
        </Link>
        <ModeBadge mode={snap.mode} />
      </div>
      <div className="px-3 pb-3">
        <ProfileSwitcher />
      </div>
      <nav aria-label="Main" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
        {main.map((item) => (item.children ? <NavGroup key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} /> : <NavLink key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} />))}
      </nav>
      <div className="space-y-2 border-t border-line px-3 py-3">
        <NavLink item={settings} pathname={pathname} onNavigate={onNavigate} />
        <Link
          href="/emergency"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl border border-emergency/25 bg-emergency/[0.07] px-3 py-2 text-[14px] font-medium text-[#ff8593] transition-colors hover:bg-emergency/[0.12]"
        >
          <Siren className="size-[18px]" aria-hidden /> {t("nav.emergency")}
        </Link>
      </div>
    </div>
  );
}

function ModeBadge({ mode }: { mode: string }) {
  const { t } = useI18n();
  const sync = useSyncState();
  if (mode === "cloud" && sync === "error")
    return (
      <button type="button" onClick={() => getStore().retrySync()} title={t("common.syncErrorHint")} className="rounded-full focus-visible:outline-2 focus-visible:outline-primary">
        <Badge tone="warning" dot>{t("common.syncError")}</Badge>
      </button>
    );
  if (mode === "cloud" && sync === "saving") return <Badge tone="primary" dot>{t("common.syncSaving")}</Badge>;
  if (mode === "demo") return <Badge tone="violet" dot>{t("common.demo")}</Badge>;
  if (mode === "cloud") return <Badge tone="success" dot>{t("common.cloudMode")}</Badge>;
  return <Badge tone="neutral">{t("common.localMode")}</Badge>;
}

/** Shown when a signed-in account's data could not be loaded (never treated as "no data"). */
export function LoadFailedScreen() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <Alert tone="warning" title={t("common.loadFailedTitle")} className="max-w-md">
        <p>{t("common.loadFailedBody")}</p>
        <Button className="mt-3" size="sm" onClick={() => window.location.reload()}>
          {t("common.retry")}
        </Button>
      </Alert>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const status = useStoreStatus();
  const snap = useSnapshot();
  const { t } = useI18n();
  const [drawer, setDrawer] = useState(false);
  const country = getCountry(snap.preferences.country);

  useEffect(() => {
    if (status === "ready" && !snap.preferences.onboarded) router.replace("/onboarding");
  }, [status, snap.preferences.onboarded, router]);

  if (status === "error") return <LoadFailedScreen />;

  if (status !== "ready" || !snap.preferences.onboarded) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner label={t("common.loading")} />
      </div>
    );
  }

  const signOut = async () => {
    await getSupabase()?.auth.signOut();
    router.push("/");
  };

  return (
    <div className="min-h-dvh bg-bg">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-ink">
        {t("nav.skipToContent")}
      </a>

      <ReminderNotifier />
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[272px] border-r border-line bg-surface/60 backdrop-blur-xl lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      <Drawer open={drawer} onClose={() => setDrawer(false)} label={t("nav.menu")}>
        <SidebarContent onNavigate={() => setDrawer(false)} />
      </Drawer>

      <div className="lg:pl-[272px]">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-bg/75 px-4 backdrop-blur-xl md:px-8">
          <IconButton label={t("nav.menu")} className="lg:hidden" onClick={() => setDrawer(true)}>
            <Menu className="size-5" />
          </IconButton>
          <Link href="/dashboard" className="lg:hidden" aria-label="MEDORA AI">
            <Logo compact />
          </Link>
          <div className="flex-1" />
          {snap.mode === "demo" && (
            <span className="hidden text-[12px] text-text-3 md:inline">{t("settings.modes.demo")}</span>
          )}
          <LanguageSelect compact />
          <a
            href={`tel:${country.primaryEmergency.number}`}
            className="hidden h-9 items-center gap-2 rounded-xl border border-emergency/30 bg-emergency/[0.08] px-3 text-[13px] font-semibold text-[#ff8593] transition-colors hover:bg-emergency/15 sm:inline-flex"
            aria-label={t("emergency.call", { number: country.primaryEmergency.number })}
          >
            <Siren className="size-4" aria-hidden /> {country.primaryEmergency.number}
          </a>
          <div className="lg:hidden">
            <ProfileSwitcher compact />
          </div>
          {snap.mode === "cloud" && (
            <IconButton label={t("nav.signOut")} onClick={signOut}>
              <LogOut className="size-4" />
            </IconButton>
          )}
        </header>

        <main id="main" className="mx-auto w-full max-w-[1320px] px-4 pt-6 pb-28 md:px-8 md:pt-8 lg:pb-12">
          {children}
        </main>
        <footer className="mx-auto max-w-[1320px] px-4 pb-24 text-[12px] leading-relaxed text-text-3 md:px-8 lg:pb-8">{t("common.notMedicalAdvice")}</footer>
      </div>

      {/* Mobile bottom navigation */}
      <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {MOBILE_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={cn("flex min-h-14 flex-col items-center justify-center gap-1 text-[11px]", active ? "text-primary" : "text-text-3")}>
                <Icon className="size-5" aria-hidden />
                <span className="max-w-full truncate px-1">{t(`nav.${item.key}`)}</span>
              </Link>
            );
          })}
          <button type="button" onClick={() => setDrawer(true)} className="flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] text-text-3">
            <Menu className="size-5" aria-hidden />
            {t("nav.more")}
          </button>
        </div>
      </nav>
    </div>
  );
}
