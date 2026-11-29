-- Keep internal SECURITY DEFINER functions out of the public Data API (Supabase advisor 0028/0029).

-- owns_profile() is used only inside RLS policies. Move it to a schema that the API does not expose;
-- policies reference the function by OID, so they keep working.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
alter function public.owns_profile(uuid) set schema private;
revoke execute on function private.owns_profile(uuid) from public, anon;
grant execute on function private.owns_profile(uuid) to authenticated;

-- rls_auto_enable() is created by Supabase's "Enable RLS on new tables automatically" option
-- and runs as an event trigger; nobody needs to call it through the API.
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'rls_auto_enable') then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;
