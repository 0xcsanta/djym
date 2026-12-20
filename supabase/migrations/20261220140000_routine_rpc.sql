-- Routines : enregistrement en un seul appel, et lien séance -> routine plus tolérant.

-- ---------------------------------------------------------------------------
-- save_routine : crée ou remplace une routine avec ses exercices et ses séries cibles.
-- Droits de l'appelant (security invoker) : les règles RLS s'appliquent, chacun n'écrit que
-- ses routines. La limite de 20 routines reste vérifiée par le trigger routines_limit.
-- Les id viennent de l'app (générés sur le téléphone).
-- ---------------------------------------------------------------------------
create or replace function public.save_routine(p jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r_id uuid := (p ->> 'id')::uuid;
  ex jsonb := p -> 'exercises';
begin
  if r_id is null then
    raise exception 'routine_id_missing' using errcode = '22023';
  end if;
  if jsonb_typeof(ex) is distinct from 'array' or jsonb_array_length(ex) = 0 then
    raise exception 'routine_empty' using errcode = '22023';
  end if;
  if jsonb_array_length(ex) > 40 then
    raise exception 'routine_too_large' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(ex) e
    where jsonb_typeof(e -> 'sets') is distinct from 'array' or jsonb_array_length(e -> 'sets') > 30
  ) then
    raise exception 'routine_too_large' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(ex) e
    where not exists (select 1 from public.exercises x where x.id = (e ->> 'exercise_id')::uuid)
  ) then
    raise exception 'exercise_not_found' using errcode = '23503';
  end if;

  update public.routines
  set name = p ->> 'name', notes = nullif(p ->> 'notes', '')
  where id = r_id;

  if not found then
    insert into public.routines (id, name, notes, position)
    values (
      r_id,
      p ->> 'name',
      nullif(p ->> 'notes', ''),
      coalesce((select max(r.position) + 1 from public.routines r where r.user_id = (select auth.uid())), 0)
    );
  end if;

  -- on remplace tout le contenu : plus simple et sûr qu'une comparaison ligne à ligne
  delete from public.routine_exercises where routine_id = r_id;

  insert into public.routine_exercises (id, routine_id, exercise_id, position, rest_seconds, notes)
  select
    (e ->> 'id')::uuid,
    r_id,
    (e ->> 'exercise_id')::uuid,
    (ord - 1)::integer,
    (e ->> 'rest_seconds')::integer,
    nullif(e ->> 'notes', '')
  from jsonb_array_elements(ex) with ordinality as t (e, ord);

  insert into public.routine_sets (
    routine_exercise_id, position, set_type, target_weight_kg, target_reps, target_duration_seconds
  )
  select
    (e ->> 'id')::uuid,
    (sord - 1)::integer,
    coalesce(s ->> 'set_type', 'normal')::public.set_type,
    (s ->> 'target_weight_kg')::numeric,
    (s ->> 'target_reps')::smallint,
    (s ->> 'target_duration_seconds')::integer
  from jsonb_array_elements(ex) as t (e),
       jsonb_array_elements(e -> 'sets') with ordinality as u (s, sord);

  return r_id;
end;
$$;

revoke execute on function public.save_routine(jsonb) from public, anon;
grant execute on function public.save_routine(jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- save_workout : identique, sauf le lien vers la routine, ignoré si elle n'existe plus.
-- ---------------------------------------------------------------------------
create or replace function public.save_workout(p jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  w_id uuid := (p ->> 'id')::uuid;
begin
  if jsonb_typeof(p -> 'exercises') <> 'array' or jsonb_array_length(p -> 'exercises') = 0 then
    raise exception 'workout_empty' using errcode = '22023';
  end if;
  if jsonb_array_length(p -> 'exercises') > 60 then
    raise exception 'workout_too_large' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p -> 'exercises') e
    where jsonb_array_length(e -> 'sets') > 60
  ) then
    raise exception 'workout_too_large' using errcode = '22023';
  end if;
  -- l'exercice doit être visible par l'appelant (bibliothèque ou exercice perso)
  if exists (
    select 1 from jsonb_array_elements(p -> 'exercises') e
    where not exists (select 1 from public.exercises x where x.id = (e ->> 'exercise_id')::uuid)
  ) then
    raise exception 'exercise_not_found' using errcode = '23503';
  end if;

  insert into public.workouts (id, routine_id, name, notes, started_at, ended_at)
  values (
    w_id,
    -- routine supprimée entre-temps (séance gardée hors ligne) : on garde la séance sans le lien
    (select r.id from public.routines r where r.id = nullif(p ->> 'routine_id', '')::uuid),
    p ->> 'name',
    nullif(p ->> 'notes', ''),
    (p ->> 'started_at')::timestamptz,
    (p ->> 'ended_at')::timestamptz
  )
  on conflict (id) do nothing;

  if not found then
    return w_id; -- déjà enregistrée
  end if;

  insert into public.workout_exercises (id, workout_id, exercise_id, position, rest_seconds, notes)
  select
    (e ->> 'id')::uuid,
    w_id,
    (e ->> 'exercise_id')::uuid,
    (ord - 1)::integer,
    (e ->> 'rest_seconds')::integer,
    nullif(e ->> 'notes', '')
  from jsonb_array_elements(p -> 'exercises') with ordinality as t (e, ord);

  insert into public.sets (
    id, workout_exercise_id, position, set_type, weight_kg, reps, rpe,
    duration_seconds, distance_m, completed_at
  )
  select
    (s ->> 'id')::uuid,
    (e ->> 'id')::uuid,
    (sord - 1)::integer,
    coalesce(s ->> 'set_type', 'normal')::public.set_type,
    (s ->> 'weight_kg')::numeric,
    (s ->> 'reps')::smallint,
    (s ->> 'rpe')::numeric,
    (s ->> 'duration_seconds')::integer,
    (s ->> 'distance_m')::numeric,
    (s ->> 'completed_at')::timestamptz
  from jsonb_array_elements(p -> 'exercises') as t (e),
       jsonb_array_elements(e -> 'sets') with ordinality as u (s, sord);

  return w_id;
end;
$$;

revoke execute on function public.save_workout(jsonb) from public, anon;
grant execute on function public.save_workout(jsonb) to authenticated;
