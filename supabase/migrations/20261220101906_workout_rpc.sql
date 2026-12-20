-- Enregistrement d'une séance et historique des exercices.
-- Les deux fonctions tournent avec les droits de l'appelant (security invoker) : les règles RLS
-- s'appliquent comme pour une requête normale, chacun n'écrit et ne lit que ses lignes.

-- ---------------------------------------------------------------------------
-- save_workout : écrit la séance, ses exercices et ses séries en une seule transaction.
-- Les id sont générés par l'app (hors ligne) : si la même séance est renvoyée après une
-- coupure réseau, elle n'est pas dupliquée.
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
    nullif(p ->> 'routine_id', '')::uuid,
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

-- ---------------------------------------------------------------------------
-- exercise_history : pour chaque exercice demandé, les séries de la dernière séance
-- (affichées en « Dernière fois ») et le meilleur 1RM estimé (pour repérer les records).
-- 1RM estimé (Epley) = charge × (1 + reps / 30), la charge seule pour 1 rep.
-- ---------------------------------------------------------------------------
create or replace function public.exercise_history(p_exercise_ids uuid[])
returns table (exercise_id uuid, last_sets jsonb, best_e1rm numeric, best_weight numeric)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    x.id,
    (
      select jsonb_agg(
        jsonb_build_object(
          'set_type', s.set_type,
          'weight_kg', s.weight_kg,
          'reps', s.reps,
          'duration_seconds', s.duration_seconds,
          'distance_m', s.distance_m
        ) order by s.position
      )
      from public.sets s
      where s.workout_exercise_id = (
        select we.id
        from public.workout_exercises we
        join public.workouts w on w.id = we.workout_id
        where we.user_id = (select auth.uid()) and we.exercise_id = x.id
        order by w.started_at desc, we.position
        limit 1
      )
    ),
    (
      select max(case when s.reps = 1 then s.weight_kg else s.weight_kg * (1 + s.reps / 30.0) end)
      from public.sets s
      join public.workout_exercises we on we.id = s.workout_exercise_id
      where we.user_id = (select auth.uid()) and we.exercise_id = x.id
        and s.set_type <> 'warmup' and s.weight_kg > 0 and s.reps between 1 and 30
    ),
    (
      select max(s.weight_kg)
      from public.sets s
      join public.workout_exercises we on we.id = s.workout_exercise_id
      where we.user_id = (select auth.uid()) and we.exercise_id = x.id
        and s.set_type <> 'warmup' and s.reps >= 1
    )
  from unnest(p_exercise_ids[1:100]) as x (id);
$$;

revoke execute on function public.exercise_history(uuid[]) from public, anon;
grant execute on function public.exercise_history(uuid[]) to authenticated;
