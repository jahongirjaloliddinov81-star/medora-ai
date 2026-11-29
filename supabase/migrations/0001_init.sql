-- MEDORA AI — initial schema
-- Ownership model: every health record belongs to a family_profile, and every
-- family_profile belongs to exactly one auth user (owner_id). Row Level Security
-- enforces that users can only read and write rows of profiles they own.

create extension if not exists "pgcrypto";

-- ───────────────────────── helpers ─────────────────────────
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ───────────────────────── account ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  preferred_name text not null default '' check (char_length(preferred_name) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  locale text not null default 'en' check (locale in ('en', 'uz', 'ru')),
  country text not null default 'UZ' check (country in ('UZ', 'TR', 'KR', 'US', 'GB')),
  units text not null default 'metric' check (units in ('metric', 'imperial')),
  onboarded boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  store_health_data boolean not null,
  ai_processing boolean not null,
  created_at timestamptz not null default now()
);
create index consent_records_user_idx on public.consent_records (user_id, created_at desc);

-- ───────────────────────── family profiles ─────────────────────────
create table public.family_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  relationship text not null check (relationship in ('self', 'child', 'parent', 'grandparent', 'partner', 'other')),
  birth_date date check (birth_date <= current_date),
  sex text not null default 'unspecified' check (sex in ('female', 'male', 'unspecified')),
  pregnant boolean not null default false,
  height_cm numeric(5, 1) check (height_cm between 20 and 260),
  weight_kg numeric(5, 1) check (weight_kg between 0.5 and 400),
  conditions text[] not null default '{}',
  history text check (char_length(history) <= 4000),
  avatar_color text not null default '#53D8E8',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index family_profiles_owner_idx on public.family_profiles (owner_id);
create unique index family_profiles_one_self on public.family_profiles (owner_id) where relationship = 'self';

-- Returns true when the current user owns the given family profile.
create or replace function public.owns_profile(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.family_profiles fp where fp.id = pid and fp.owner_id = auth.uid());
$$;

-- ───────────────────────── health records ─────────────────────────
create table public.allergies (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles (id) on delete cascade,
  substance text not null check (char_length(substance) between 1 and 120),
  reaction text check (char_length(reaction) <= 300),
  severity text not null default 'unknown' check (severity in ('mild', 'moderate', 'severe', 'unknown')),
  created_at timestamptz not null default now()
);
create index allergies_profile_idx on public.allergies (profile_id);

create table public.emergency_contacts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  phone text not null check (char_length(phone) between 3 and 40),
  relation text check (char_length(relation) <= 60),
  created_at timestamptz not null default now()
);
create index emergency_contacts_profile_idx on public.emergency_contacts (profile_id);

create table public.medications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  active_ingredients text[] not null default '{}',
  dose_text text not null check (char_length(dose_text) between 1 and 300), -- entered by the user, never computed
  instructions text check (char_length(instructions) <= 1000),
  prescribed_by text check (char_length(prescribed_by) <= 120),
  start_date date not null,
  end_date date check (end_date is null or end_date >= start_date),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index medications_profile_idx on public.medications (profile_id, active);

create table public.medication_reminders (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles (id) on delete cascade,
  medication_id uuid not null references public.medications (id) on delete cascade,
  times text[] not null check (array_length(times, 1) between 1 and 12),
  days smallint[] not null default '{}',
  enabled boolean not null default true,
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now()
);
create index medication_reminders_profile_idx on public.medication_reminders (profile_id);

create table public.medication_logs (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles (id) on delete cascade,
  medication_id uuid not null references public.medications (id) on delete cascade,
  reminder_id uuid references public.medication_reminders (id) on delete set null,
  scheduled_for timestamptz not null,
  status text not null check (status in ('taken', 'skipped')),
  logged_at timestamptz not null default now()
);
create index medication_logs_profile_idx on public.medication_logs (profile_id, scheduled_for desc);

-- Temperature and pain are stored as columns of a journal entry (one reading per entry).
create table public.health_journal_entries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles (id) on delete cascade,
  recorded_at timestamptz not null,
  temperature_c numeric(4, 1) check (temperature_c between 30 and 45),
  pain_level smallint check (pain_level between 0 and 10),
  symptoms text[] not null default '{}',
  mood smallint check (mood between 1 and 5),
  sleep_hours numeric(4, 1) check (sleep_hours between 0 and 24),
  activity_minutes integer check (activity_minutes between 0 and 1440),
  notes text check (char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index journal_profile_time_idx on public.health_journal_entries (profile_id, recorded_at desc);

create table public.wellness_entries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles (id) on delete cascade,
  date date not null,
  water_ml integer not null default 0 check (water_ml between 0 and 10000),
  sleep_hours numeric(4, 1) check (sleep_hours between 0 and 24),
  movement_minutes integer check (movement_minutes between 0 and 1440),
  mood smallint check (mood between 1 and 5),
  habits jsonb not null default '{}'::jsonb,
  note text check (char_length(note) <= 2000),
  unique (profile_id, date)
);

create table public.symptom_assessments (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles (id) on delete cascade,
  input jsonb not null,            -- structured answers: regions, symptoms, onset, follow-ups
  risk text not null check (risk in ('GREEN', 'YELLOW', 'RED')),
  reasons text[] not null default '{}',
  summary text,
  ai_possibilities text[],
  next_steps text[] not null default '{}',
  source text not null check (source in ('ai', 'demo', 'rules')),
  created_at timestamptz not null default now()
);
create index assessments_profile_idx on public.symptom_assessments (profile_id, created_at desc);

create table public.consultation_sessions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 160),
  risk text check (risk in ('GREEN', 'YELLOW', 'RED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index consultation_sessions_profile_idx on public.consultation_sessions (profile_id, updated_at desc);

create table public.consultation_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.consultation_sessions (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  kind text,
  content text not null check (char_length(content) <= 8000),
  meta jsonb,
  created_at timestamptz not null default now()
);
create index consultation_messages_session_idx on public.consultation_messages (session_id, created_at);

create table public.doctor_reports (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  main_concern text not null default '' check (char_length(main_concern) <= 2000),
  assessment_ids uuid[] not null default '{}',
  include_sections text[] not null default '{}',
  questions_for_doctor text[] not null default '{}',
  notes text check (char_length(notes) <= 4000),
  ai_overview text check (char_length(ai_overview) <= 2000),
  created_at timestamptz not null default now()
);
create index doctor_reports_profile_idx on public.doctor_reports (profile_id, created_at desc);

-- ───────────────────────── triggers ─────────────────────────
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger user_preferences_updated before update on public.user_preferences for each row execute function public.set_updated_at();
create trigger family_profiles_updated before update on public.family_profiles for each row execute function public.set_updated_at();
create trigger medications_updated before update on public.medications for each row execute function public.set_updated_at();
create trigger journal_updated before update on public.health_journal_entries for each row execute function public.set_updated_at();
create trigger consultation_sessions_updated before update on public.consultation_sessions for each row execute function public.set_updated_at();

-- Create the account row automatically on sign-up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, preferred_name) values (new.id, coalesce(new.raw_user_meta_data ->> 'preferred_name', ''));
  insert into public.user_preferences (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ───────────────────────── row level security ─────────────────────────
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.consent_records enable row level security;
alter table public.family_profiles enable row level security;
alter table public.allergies enable row level security;
alter table public.emergency_contacts enable row level security;
alter table public.medications enable row level security;
alter table public.medication_reminders enable row level security;
alter table public.medication_logs enable row level security;
alter table public.health_journal_entries enable row level security;
alter table public.wellness_entries enable row level security;
alter table public.symptom_assessments enable row level security;
alter table public.consultation_sessions enable row level security;
alter table public.consultation_messages enable row level security;
alter table public.doctor_reports enable row level security;

create policy "own account" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own preferences" on public.user_preferences for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own consent read" on public.consent_records for select to authenticated using (user_id = (select auth.uid()));
create policy "own consent insert" on public.consent_records for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own family profiles" on public.family_profiles for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- Profile-scoped tables: access only through a profile the user owns.
do $$
declare t text;
begin
  foreach t in array array[
    'allergies', 'emergency_contacts', 'medications', 'medication_reminders', 'medication_logs',
    'health_journal_entries', 'wellness_entries', 'symptom_assessments', 'consultation_sessions', 'doctor_reports'
  ] loop
    execute format(
      'create policy "owner access" on public.%I for all to authenticated using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));',
      t
    );
  end loop;
end $$;

create policy "owner access" on public.consultation_messages for all to authenticated
  using (exists (select 1 from public.consultation_sessions s where s.id = session_id and public.owns_profile(s.profile_id)))
  with check (exists (select 1 from public.consultation_sessions s where s.id = session_id and public.owns_profile(s.profile_id)));

revoke execute on function public.owns_profile(uuid) from anon;

-- ───────────────────────── API access ─────────────────────────
-- Explicit grants so the Data API works even when "Grant API access to new tables
-- automatically" is off. Row Level Security above still decides which rows each user sees.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;
grant execute on function public.owns_profile(uuid) to authenticated;
