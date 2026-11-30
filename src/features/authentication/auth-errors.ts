/** Maps a Supabase sign-up error to a message key the user can act on. */
export function signupErrorKey(err: { status?: number; code?: string; message?: string }): string {
  const msg = err.message ?? "";
  if (err.status === 429 || /rate limit/i.test(msg) || err.code?.includes("rate_limit")) return "auth.errors.rateLimited";
  if (/sending .*email|confirmation email|smtp/i.test(msg)) return "auth.errors.emailSendFailed";
  return "auth.errors.generic";
}
