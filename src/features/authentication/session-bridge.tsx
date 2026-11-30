"use client";

import { useEffect } from "react";
import { getSupabase } from "@/lib/database/supabase-client";
import { getStore } from "@/lib/database/client";
import { attachSession, detachSession } from "./auth-actions";

/**
 * Decides where the health store loads from when the app starts:
 * - signed in  → the account's Supabase data (RLS-protected), on every device;
 * - signed out → this browser's storage (local / demo modes).
 * The store stays in `loading` until that choice is made and the data is in, so a
 * signed-in user on a new device is never sent to onboarding by mistake.
 */
export function SupabaseSessionBridge() {
  useEffect(() => {
    const store = getStore();
    const supabase = getSupabase();
    if (!supabase) {
      if (store.status === "loading") void store.init();
      return;
    }

    let cancelled = false;
    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return;
        if (data.session) void attachSession(data.session);
        else if (store.status === "loading") void store.init();
      })
      .catch(() => {
        if (!cancelled && store.status === "loading") void store.init();
      });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      // A signed-in user exploring the demo stays in the demo until they leave it.
      if (event === "SIGNED_IN" && session && store.mode !== "demo") void attachSession(session);
      if (event === "SIGNED_OUT") detachSession();
    });

    // Changes made while offline are re-sent as soon as the connection returns.
    const online = () => store.retrySync();
    window.addEventListener("online", online);

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
      window.removeEventListener("online", online);
    };
  }, []);
  return null;
}
