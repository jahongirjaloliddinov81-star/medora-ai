-- Security hardening (applied after 20261128000000_init.sql).

-- 1. Functions: pin search_path (Supabase advisor: function_search_path_mutable).
alter function public.set_updated_at() set search_path = '';

-- 2. owns_profile() is SECURITY DEFINER: only signed-in users may call it.
--    Functions are executable by PUBLIC by default, so revoking from anon alone is not enough.
revoke execute on function public.owns_profile(uuid) from public, anon;
grant execute on function public.owns_profile(uuid) to authenticated;

-- The sign-up trigger function must never be callable through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- 3. Signed-out visitors (anon) get no table access, now or for tables added later —
--    even though the project grants API access to new tables automatically.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke all on all functions in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon, public;

-- 4. Consent records are an audit trail: users may add and read, never edit or delete.
--    (Only SELECT and INSERT policies exist; make the grants match.)
revoke update, delete on public.consent_records from authenticated;
