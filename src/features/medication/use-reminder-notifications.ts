"use client";

import { useCallback, useEffect, useState } from "react";
import { getStore, useSnapshot } from "@/lib/database/client";
import { useI18n } from "@/lib/localization/i18n";
import { dosesForDay } from "./schedule";

type PermissionStatus = "default" | "granted" | "denied" | "unsupported";

function readPermission(): PermissionStatus {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission as PermissionStatus;
}

export function useNotificationPermission() {
  const [status, setStatus] = useState<PermissionStatus>(() => readPermission());
  const request = useCallback(async () => {
    if (!("Notification" in window)) return;
    const result = await Notification.requestPermission();
    setStatus(result as PermissionStatus);
  }, []);
  return { status, request };
}

const NOTIFIED_KEY = "medora:notified";

/**
 * While MEDORA is open, shows a browser notification when one of the user's own reminders
 * is due. It cannot run when the site is closed — the UI says so explicitly.
 */
export function ReminderNotifier() {
  const snap = useSnapshot();
  const { t } = useI18n();

  useEffect(() => {
    if (!("Notification" in window)) return;
    const tick = () => {
      if (Notification.permission !== "granted") return;
      const store = getStore();
      let notified: string[] = [];
      try {
        notified = JSON.parse(sessionStorage.getItem(NOTIFIED_KEY) ?? "[]") as string[];
      } catch {
        notified = [];
      }
      const now = Date.now();
      for (const p of store.state.profiles) {
        const doses = dosesForDay(store.forProfile("reminders", p.id), store.forProfile("medications", p.id), store.forProfile("medicationLogs", p.id), new Date());
        for (const d of doses) {
          const due = new Date(d.scheduledFor).getTime();
          const key = `${d.key}-${d.scheduledFor}`;
          if (!d.log && now >= due && now - due < 15 * 60_000 && !notified.includes(key)) {
            new Notification("MEDORA", { body: t("medications.reminderNotification", { name: `${d.medication.name} (${p.name})`, dose: d.medication.doseText }), tag: key });
            notified.push(key);
          }
        }
      }
      try {
        sessionStorage.setItem(NOTIFIED_KEY, JSON.stringify(notified.slice(-200)));
      } catch {
        /* ignore */
      }
    };
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [snap, t]);

  return null;
}
