-- djym : schéma initial
-- Toutes les charges sont stockées en kg ; la conversion en lb se fait dans l'app.
-- Chaque table porte user_id : les règles RLS restent simples et rapides, et des clés
-- étrangères composites (id, user_id) empêchent de rattacher une ligne au parent d'un autre.

create schema if not exists private;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.set_type as enum ('warmup', 'normal', 'drop', 'failure');

create type public.equipment as enum (
  'barbell', 'dumbbell', 'machine', 'cable', 'kettlebell', 'bodyweight', 'band', 'other'
);

create type public.muscle_group as enum (
  'chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms', 'abs',
  'quadriceps', 'hamstrings', 'glutes', 'calves', 'full_body', 'cardio', 'other'
);

create type public.tracking_type as enum ('weight_reps', 'reps', 'duration', 'distance_duration');

-- ---------------------------------------------------------------------------
-- Profils (un par compte, créé automatiquement à l'inscription)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 50),
  weight_unit text not null default 'kg' check (weight_unit in ('kg', 'lb')),
  language text not null default 'fr' check (language in ('fr', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

revoke execute on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Exercices : bibliothèque commune (owner_id null) + exercices perso
-- ---------------------------------------------------------------------------
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete cascade,
  slug text unique,
  name_fr text not null check (char_length(name_fr) between 1 and 80),
  name_en text not null check (char_length(name_en) between 1 and 80),
  primary_muscle public.muscle_group not null,
  secondary_muscles public.muscle_group[] not null default '{}',
  equipment public.equipment not null,
  tracking public.tracking_type not null default 'weight_reps',
  image_path text,
  created_at timestamptz not null default now(),
  -- la bibliothèque a un slug, les exercices perso n'en ont pas
  constraint exercises_slug_only_for_library check ((owner_id is null) = (slug is not null))
);

create index exercises_owner_id_idx on public.exercises (owner_id);

-- ---------------------------------------------------------------------------
-- Routines (20 max par utilisateur) et dossiers
-- ---------------------------------------------------------------------------
create table public.routine_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 50),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create index routine_folders_user_id_idx on public.routine_folders (user_id);

create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  folder_id uuid,
  name text not null check (char_length(name) between 1 and 80),
  notes text check (char_length(notes) <= 1000),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (folder_id, user_id) references public.routine_folders (id, user_id)
    on delete set null (folder_id)
);

create index routines_user_id_idx on public.routines (user_id);
create index routines_folder_id_idx on public.routines (folder_id);

create function private.enforce_routine_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- verrou par utilisateur : deux créations simultanées ne peuvent pas dépasser la limite
  perform pg_advisory_xact_lock(hashtext('routines:' || new.user_id::text));
  if (select count(*) from public.routines where user_id = new.user_id) >= 20 then
    raise exception 'routine_limit_reached'
      using errcode = 'P0001', hint = 'Maximum 20 routines par utilisateur.';
  end if;
  return new;
end;
$$;

create trigger routines_limit
  before insert on public.routines
  for each row execute function private.enforce_routine_limit();

create table public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  routine_id uuid not null,
  exercise_id uuid not null references public.exercises (id),
  position integer not null default 0,
  rest_seconds integer check (rest_seconds between 0 and 3600),
  superset_group smallint,
  notes text check (char_length(notes) <= 500),
  unique (id, user_id),
  foreign key (routine_id, user_id) references public.routines (id, user_id) on delete cascade
);

create index routine_exercises_routine_id_idx on public.routine_exercises (routine_id, user_id);
create index routine_exercises_exercise_id_idx on public.routine_exercises (exercise_id);
create index routine_exercises_user_id_idx on public.routine_exercises (user_id);

create table public.routine_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  routine_exercise_id uuid not null,
  position integer not null default 0,
  set_type public.set_type not null default 'normal',
  target_weight_kg numeric(6, 2) check (target_weight_kg >= 0),
  target_reps smallint check (target_reps between 0 and 1000),
  target_duration_seconds integer check (target_duration_seconds >= 0),
  foreign key (routine_exercise_id, user_id)
    references public.routine_exercises (id, user_id) on delete cascade
);

create index routine_sets_routine_exercise_id_idx on public.routine_sets (routine_exercise_id, user_id);
create index routine_sets_user_id_idx on public.routine_sets (user_id);

-- ---------------------------------------------------------------------------
-- Séances terminées
-- L'id est généré par le téléphone : une séance envoyée deux fois (réseau coupé,
-- nouvel essai) n'est enregistrée qu'une fois.
-- ---------------------------------------------------------------------------
create table public.workouts (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  routine_id uuid,
  name text not null check (char_length(name) between 1 and 80),
  notes text check (char_length(notes) <= 2000),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  check (ended_at >= started_at),
  foreign key (routine_id, user_id) references public.routines (id, user_id)
    on delete set null (routine_id)
);

create index workouts_user_started_idx on public.workouts (user_id, started_at desc);
create index workouts_routine_id_idx on public.workouts (routine_id);

create table public.workout_exercises (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  workout_id uuid not null,
  exercise_id uuid not null references public.exercises (id),
  position integer not null default 0,
  rest_seconds integer check (rest_seconds between 0 and 3600),
  superset_group smallint,
  notes text check (char_length(notes) <= 500),
  unique (id, user_id),
  foreign key (workout_id, user_id) references public.workouts (id, user_id) on delete cascade
);

create index workout_exercises_workout_id_idx on public.workout_exercises (workout_id, user_id);
-- historique et graphiques d'un exercice pour un utilisateur
create index workout_exercises_user_exercise_idx on public.workout_exercises (user_id, exercise_id);
create index workout_exercises_exercise_id_idx on public.workout_exercises (exercise_id);

create table public.sets (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  workout_exercise_id uuid not null,
  position integer not null default 0,
  set_type public.set_type not null default 'normal',
  weight_kg numeric(6, 2) check (weight_kg >= 0),
  reps smallint check (reps between 0 and 1000),
  rpe numeric(3, 1) check (rpe between 1 and 10),
  duration_seconds integer check (duration_seconds >= 0),
  distance_m numeric(8, 1) check (distance_m >= 0),
  completed_at timestamptz,
  foreign key (workout_exercise_id, user_id)
    references public.workout_exercises (id, user_id) on delete cascade
);

create index sets_workout_exercise_id_idx on public.sets (workout_exercise_id, user_id);
create index sets_user_id_idx on public.sets (user_id);

-- ---------------------------------------------------------------------------
-- Mensurations
-- ---------------------------------------------------------------------------
create table public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  measured_on date not null default current_date,
  weight_kg numeric(5, 2) check (weight_kg > 0),
  body_fat_pct numeric(4, 1) check (body_fat_pct between 0 and 100),
  waist_cm numeric(5, 1) check (waist_cm > 0),
  chest_cm numeric(5, 1) check (chest_cm > 0),
  arm_cm numeric(5, 1) check (arm_cm > 0),
  thigh_cm numeric(5, 1) check (thigh_cm > 0),
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now()
);

create index body_measurements_user_date_idx on public.body_measurements (user_id, measured_on desc);

-- ---------------------------------------------------------------------------
-- updated_at automatique
-- ---------------------------------------------------------------------------
create function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();
create trigger routines_touch before update on public.routines
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Droits d'accès : rien pour les visiteurs non connectés, le nécessaire pour les comptes
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated;

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on
  public.exercises, public.routine_folders, public.routines, public.routine_exercises,
  public.routine_sets, public.workouts, public.workout_exercises, public.sets,
  public.body_measurements
to authenticated;

-- ---------------------------------------------------------------------------
-- RLS : chacun ne voit et ne modifie que ses lignes
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.exercises enable row level security;
alter table public.routine_folders enable row level security;
alter table public.routines enable row level security;
alter table public.routine_exercises enable row level security;
alter table public.routine_sets enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.sets enable row level security;
alter table public.body_measurements enable row level security;

create policy "profiles: lire le sien" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: modifier le sien" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- la bibliothèque est lisible par tous les comptes ; les exercices perso par leur auteur
create policy "exercises: lire bibliothèque et les siens" on public.exercises
  for select to authenticated using (owner_id is null or owner_id = (select auth.uid()));
create policy "exercises: créer les siens" on public.exercises
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "exercises: modifier les siens" on public.exercises
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "exercises: supprimer les siens" on public.exercises
  for delete to authenticated using (owner_id = (select auth.uid()));

-- même règle pour toutes les tables qui portent user_id
do $$
declare
  t text;
begin
  foreach t in array array[
    'routine_folders', 'routines', 'routine_exercises', 'routine_sets',
    'workouts', 'workout_exercises', 'sets', 'body_measurements'
  ] loop
    execute format(
      'create policy "%1$s: les siens" on public.%1$I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',
      t);
  end loop;
end;
$$;
