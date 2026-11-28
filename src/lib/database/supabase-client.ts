"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, publicEnv } from "@/config/env";

let client: SupabaseClient | null = null;

/** Browser Supabase client using the public anon key. Returns null when not configured. */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) client = createBrowserClient(publicEnv.supabaseUrl!, publicEnv.supabaseAnonKey!);
  return client;
}
