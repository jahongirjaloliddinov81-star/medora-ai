"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronsUpDown, UserPlus } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { getStore, useSnapshot } from "@/lib/database/client";
import { useI18n } from "@/lib/localization/i18n";
import { cn } from "@/lib/utils/cn";
import { ProfileAvatar } from "./profile-avatar";

export function ProfileSwitcher({ compact }: { compact?: boolean }) {
  const snap = useSnapshot();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = snap.profiles.find((p) => p.id === snap.activeProfileId) ?? snap.profiles[0];

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!active) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t("nav.switchProfile")}: ${active.name}`}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex items-center gap-2.5 rounded-xl border border-line bg-surface/70 text-left transition-colors hover:border-line-strong",
          compact ? "p-1 pr-2" : "w-full p-2 pr-3",
        )}
      >
        <ProfileAvatar profile={active} size={compact ? 28 : 34} />
        {!compact && (
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] text-text-3">{t("nav.viewingAs")}</span>
            <span className="block truncate text-[14px] font-medium text-text">{active.name}</span>
          </span>
        )}
        <ChevronsUpDown className="size-4 text-text-3" aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14 }}
            className={cn("absolute z-50 mt-2 w-64 overflow-hidden rounded-xl border border-line bg-surface-2 p-1.5 shadow-pop", compact ? "right-0" : "left-0")}
          >
            <ul role="listbox" aria-label={t("nav.switchProfile")}>
              {snap.profiles.map((p) => {
                const selected = p.id === active.id;
                return (
                  <li key={p.id}>
                    <button
                      role="option"
                      aria-selected={selected}
                      type="button"
                      onClick={() => {
                        getStore().setActiveProfile(p.id);
                        setOpen(false);
                      }}
                      className={cn("flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors", selected ? "bg-white/[0.05]" : "hover:bg-white/[0.04]")}
                    >
                      <ProfileAvatar profile={p} size={30} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] text-text">{p.name}</span>
                        <span className="block text-[12px] text-text-3">{t(`family.relationships.${p.relationship}`)}</span>
                      </span>
                      {selected && <Check className="size-4 text-primary" aria-hidden />}
                    </button>
                  </li>
                );
              })}
            </ul>
            <Link
              href="/family"
              onClick={() => setOpen(false)}
              className="mt-1 flex items-center gap-2 rounded-lg border-t border-line px-2.5 py-2.5 text-[13px] text-text-2 hover:text-text"
            >
              <UserPlus className="size-4" aria-hidden /> {t("family.add")}
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
