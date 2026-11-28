"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import type { Locale } from "@/types/health";
import { en, type Messages } from "@/messages/en";
import { uz } from "@/messages/uz";
import { ru } from "@/messages/ru";

export const LOCALES: { code: Locale; label: string; short: string; speech: string; intl: string }[] = [
  { code: "uz", label: "Oʻzbekcha", short: "UZ", speech: "uz-UZ", intl: "uz-Latn-UZ" },
  { code: "en", label: "English", short: "EN", speech: "en-US", intl: "en-GB" },
  { code: "ru", label: "Русский", short: "RU", speech: "ru-RU", intl: "ru-RU" },
];

const CATALOGS: Record<Locale, Messages> = { en, uz, ru };

type Vars = Record<string, string | number>;

function lookup(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const part of path.split(".")) {
    if (cur && typeof cur === "object" && part in (cur as Record<string, unknown>)) cur = (cur as Record<string, unknown>)[part];
    else return undefined;
  }
  return cur;
}

function interpolate(s: string, vars?: Vars): string {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
}

export function translate(locale: Locale, key: string, vars?: Vars): string {
  const v = lookup(CATALOGS[locale], key) ?? lookup(en, key);
  if (typeof v === "string") return interpolate(v, vars);
  if (process.env.NODE_ENV !== "production") console.warn(`[i18n] missing key: ${key}`);
  return key;
}

interface I18nValue {
  locale: Locale;
  intlLocale: string;
  speechLocale: string;
  t: (key: string, vars?: Vars) => string;
  /** Raw access for arrays / objects in the catalog. */
  m: Messages;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const t = useCallback((key: string, vars?: Vars) => translate(locale, key, vars), [locale]);
  const meta = LOCALES.find((l) => l.code === locale) ?? LOCALES[1]!;
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const value = useMemo<I18nValue>(() => ({ locale, t, m: CATALOGS[locale], intlLocale: meta.intl, speechLocale: meta.speech }), [locale, t, meta]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
