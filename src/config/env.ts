import { z } from "zod";

/** Public (browser-safe) configuration. Only NEXT_PUBLIC_* values may appear here. */
const publicSchema = z.object({
  supabaseUrl: z.string().url().optional(),
  supabaseAnonKey: z.string().min(20).optional(),
  mapTileUrl: z.string().default("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"),
  mapAttribution: z.string().default("&copy; OpenStreetMap contributors"),
});

const emptyToUndefined = (v: string | undefined) => (v && v.trim() ? v.trim() : undefined);

export const publicEnv = publicSchema.parse({
  supabaseUrl: emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_URL),
  // The Supabase–Vercel integration may name the public key ANON_KEY or PUBLISHABLE_KEY.
  supabaseAnonKey: emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ?? emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  mapTileUrl: emptyToUndefined(process.env.NEXT_PUBLIC_MAP_TILE_URL),
  mapAttribution: emptyToUndefined(process.env.NEXT_PUBLIC_MAP_ATTRIBUTION),
});

export const isSupabaseConfigured = Boolean(publicEnv.supabaseUrl && publicEnv.supabaseAnonKey);

/** Server-only configuration. Never import this into client components. */
export function getServerEnv() {
  return {
    aiProvider: (process.env.AI_PROVIDER ?? "anthropic").trim(),
    anthropicApiKey: emptyToUndefined(process.env.ANTHROPIC_API_KEY),
    aiModel: emptyToUndefined(process.env.AI_MODEL),
    overpassUrl: emptyToUndefined(process.env.OVERPASS_API_URL) ?? "https://overpass-api.de/api/interpreter",
  };
}
