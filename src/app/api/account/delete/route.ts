import { createClient } from "@supabase/supabase-js";
import { errorResponse, json, limit, sameOrigin } from "@/lib/api/http";
import { publicEnv } from "@/config/env";

/**
 * Deletes the signed-in user's auth account. Health data is removed by the
 * ON DELETE CASCADE constraints. Requires SUPABASE_SERVICE_ROLE_KEY (server only).
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return errorResponse("forbidden", 403);
  const limited = limit(req, "account-delete", 3);
  if (limited) return limited;
  // Legacy service-role key or the newer `sb_secret_…` key — both have admin rights.
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || process.env.SUPABASE_SECRET_KEY?.trim();
  if (!publicEnv.supabaseUrl || !publicEnv.supabaseAnonKey || !serviceKey) return errorResponse("not-configured", 501);
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return errorResponse("unauthorized", 401);

  const anon = createClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, { auth: { persistSession: false } });
  const { data, error } = await anon.auth.getUser(token);
  if (error || !data.user) return errorResponse("unauthorized", 401);

  const admin = createClient(publicEnv.supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { error: delError } = await admin.auth.admin.deleteUser(data.user.id);
  if (delError) return errorResponse("delete-failed", 500);
  return json({ ok: true });
}
