"use client";

import { useEffect } from "react";
import { getSupabase } from "@/lib/database/supabase-client";
import { getStore } from "@/lib/database/client";
import { SupabaseAdapter } from "@/lib/database/supabase-adapter";
import { BrowserAdapter } from "@/lib/database/browser-adapter";
import { emptySnapshot } from "@/lib/database/types";

/**
 * Connects the health store to Supabase when a user is signed in.
 * Without Supabase configuration this component does nothing and the app
 * keeps using browser storage (demo / local modes).
 */
export function SupabaseSessionBridge() {
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const store = getStore();

    const attach = async (userId: string, email?: string) => {
      const adapter = new SupabaseAdapter(supabase, userId, email);
      store.setAdapter(adapter);
      try {
        const snap = await adapter.load();
        if (snap) store.replace(snap);
      } catch {
        // Keep the current state; the UI shows data from memory.
      }
    };

    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void attach(data.session.user.id, data.session.user.email);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) void attach(session.user.id, session.user.email);
      if (event === "SIGNED_OUT") {
        store.setAdapter(new BrowserAdapter());
        store.replace(emptySnapshot());
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);
  return null;
}
