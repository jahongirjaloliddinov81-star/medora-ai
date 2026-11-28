"use client";

import { useEffect, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { I18nProvider } from "@/lib/localization/i18n";
import { getStore, useSnapshot } from "@/lib/database/client";
import { ToastProvider } from "@/components/ui/overlay";
import { SupabaseSessionBridge } from "@/features/authentication/session-bridge";

export function AppProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    const s = getStore();
    if (s.status === "loading") void s.init();
  }, []);
  const snap = useSnapshot();

  return (
    <MotionConfig reducedMotion="user">
      <I18nProvider locale={snap.preferences.locale}>
        <ToastProvider>
          <SupabaseSessionBridge />
          {children}
        </ToastProvider>
      </I18nProvider>
    </MotionConfig>
  );
}
