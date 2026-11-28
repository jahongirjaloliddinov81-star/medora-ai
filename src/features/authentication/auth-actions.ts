"use client";

import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/database/supabase-client";
import { getStore } from "@/lib/database/client";
import { SupabaseAdapter } from "@/lib/database/supabase-adapter";
import { createDemoSnapshot } from "@/lib/database/demo-seed";
import type { Locale } from "@/types/health";

/** Loads the signed-in user's data before navigating, so no stale local data is shown. */
export async function attachSession(session: Session): Promise<{ onboarded: boolean }> {
  const supabase = getSupabase();
  if (!supabase) return { onboarded: false };
  const adapter = new SupabaseAdapter(supabase, session.user.id, session.user.email);
  const store = getStore();
  store.setAdapter(adapter);
  const snap = await adapter.load();
  if (snap) store.replace(snap);
  return { onboarded: Boolean(snap?.preferences.onboarded && snap.profiles.length) };
}

export function startDemo(locale: Locale) {
  getStore().replace(createDemoSnapshot(locale));
}

export const PENDING_EMAIL_KEY = "medora:pending-email";
