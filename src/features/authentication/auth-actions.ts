"use client";

import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/database/supabase-client";
import { getStore } from "@/lib/database/client";
import { SupabaseAdapter } from "@/lib/database/supabase-adapter";
import { BrowserAdapter } from "@/lib/database/browser-adapter";
import { createDemoSnapshot } from "@/lib/database/demo-seed";
import { emptySnapshot } from "@/lib/database/types";
import type { Locale } from "@/types/health";

let attachedUserId: string | null = null;
let attaching: Promise<boolean> | null = null;

export interface AttachResult {
  /** False when the account's data could not be loaded (e.g. offline). */
  loaded: boolean;
  onboarded: boolean;
}

/**
 * Connects the health store to the signed-in user's cloud data and loads it.
 * Every caller (login, code verification, page load, auth events) goes through here,
 * so the same user's data is loaded once, not once per caller.
 */
export async function attachSession(session: Session): Promise<AttachResult> {
  const supabase = getSupabase();
  if (!supabase) return { loaded: false, onboarded: false };
  const store = getStore();
  const userId = session.user.id;
  const sameUser = attachedUserId === userId && store.adapterKind === "supabase";
  if (!sameUser || !attaching || store.status === "error") {
    attachedUserId = userId;
    attaching = store.load(new SupabaseAdapter(supabase, userId, session.user.email));
  }
  const loaded = await attaching;
  const s = store.state;
  return { loaded, onboarded: loaded && s.mode === "cloud" && s.preferences.onboarded && s.profiles.length > 0 };
}

/** After sign-out: forget the account's data on this device and return to local storage. */
export function detachSession(): void {
  attachedUserId = null;
  attaching = null;
  const store = getStore();
  store.setAdapter(new BrowserAdapter());
  store.replace(emptySnapshot());
}

export function startDemo(locale: Locale) {
  // Demo mode never touches the signed-in account; it lives in this browser only.
  attachedUserId = null;
  attaching = null;
  getStore().startDemo(createDemoSnapshot(locale));
}

export const PENDING_EMAIL_KEY = "medora:pending-email";
