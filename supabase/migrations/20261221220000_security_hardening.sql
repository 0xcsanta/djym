-- Durcissement sécurité (audit du 2026-12-21).
--
-- 1. Droits : les tables créées après le schéma initial avaient gardé les droits par défaut de Supabase
--    (anon pouvait tout faire en théorie, bloqué seulement par l'absence de politique RLS).
--    On retire tout à anon (l'app n'a rien à lire sans compte) et les droits jamais utilisés
--    (TRUNCATE, REFERENCES, TRIGGER) au rôle authenticated. Même chose pour les futures tables.
-- 2. Plafonds anti-abus : un compte malveillant ne peut plus remplir la base en boucle
--    (séances, séries, exercices perso, dossiers, mensurations). Les limites sont très larges :
--    une vraie utilisation ne les atteint jamais.

-- 1. Droits ---------------------------------------------------------------

revoke all on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;

alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public
  revoke truncate, references, trigger on tables from authenticated;

-- 2. Plafonds -------------------------------------------------------------

-- Séances : 50 enregistrées par 24 h et 10 000 au total par compte.
create function private.enforce_workout_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('workouts:' || new.user_id::text));
  if (select count(*) from public.workouts
      where user_id = new.user_id and created_at > now() - interval '24 hours') >= 50 then
    raise exception 'workout_rate_limited' using errcode = 'P0001';
  end if;
  if (select count(*) from public.workouts where user_id = new.user_id) >= 10000 then
    raise exception 'workout_limit_reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger workouts_limit
  before insert on public.workouts
  for each row execute function private.enforce_workout_limit();

-- Exercices par séance : 60.
create function private.enforce_workout_exercise_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.workout_exercises
      where workout_id = new.workout_id and user_id = new.user_id) >= 60 then
    raise exception 'workout_exercise_limit_reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger workout_exercises_limit
  before insert on public.workout_exercises
  for each row execute function private.enforce_workout_exercise_limit();

-- Séries par exercice de séance : 60.
create function private.enforce_set_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.sets
      where workout_exercise_id = new.workout_exercise_id and user_id = new.user_id) >= 60 then
    raise exception 'set_limit_reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger sets_limit
  before insert on public.sets
  for each row execute function private.enforce_set_limit();

-- Exercices par routine : 60.
create function private.enforce_routine_exercise_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.routine_exercises
      where routine_id = new.routine_id and user_id = new.user_id) >= 60 then
    raise exception 'routine_exercise_limit_reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger routine_exercises_limit
  before insert on public.routine_exercises
  for each row execute function private.enforce_routine_exercise_limit();

-- Séries par exercice de routine : 60.
create function private.enforce_routine_set_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.routine_sets
      where routine_exercise_id = new.routine_exercise_id and user_id = new.user_id) >= 60 then
    raise exception 'routine_set_limit_reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger routine_sets_limit
  before insert on public.routine_sets
  for each row execute function private.enforce_routine_set_limit();

-- Exercices perso : 300 par compte. Dossiers de routines : 50. Mensurations : 5 000.
create function private.enforce_owned_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  n int;
begin
  if tg_table_name = 'exercises' then
    if new.owner_id is null then
      return new; -- bibliothèque commune, insérée par les migrations
    end if;
    perform pg_advisory_xact_lock(hashtext('exercises:' || new.owner_id::text));
    select count(*) into n from public.exercises where owner_id = new.owner_id;
    if n >= 300 then
      raise exception 'exercise_limit_reached' using errcode = 'P0001';
    end if;
  elsif tg_table_name = 'routine_folders' then
    perform pg_advisory_xact_lock(hashtext('routine_folders:' || new.user_id::text));
    select count(*) into n from public.routine_folders where user_id = new.user_id;
    if n >= 50 then
      raise exception 'folder_limit_reached' using errcode = 'P0001';
    end if;
  elsif tg_table_name = 'body_measurements' then
    perform pg_advisory_xact_lock(hashtext('body_measurements:' || new.user_id::text));
    select count(*) into n from public.body_measurements where user_id = new.user_id;
    if n >= 5000 then
      raise exception 'measurement_limit_reached' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

create trigger exercises_limit
  before insert on public.exercises
  for each row execute function private.enforce_owned_limit();
create trigger routine_folders_limit
  before insert on public.routine_folders
  for each row execute function private.enforce_owned_limit();
create trigger body_measurements_limit
  before insert on public.body_measurements
  for each row execute function private.enforce_owned_limit();

revoke execute on function
  private.enforce_workout_limit(),
  private.enforce_workout_exercise_limit(),
  private.enforce_set_limit(),
  private.enforce_routine_exercise_limit(),
  private.enforce_routine_set_limit(),
  private.enforce_owned_limit()
from public, anon, authenticated;
