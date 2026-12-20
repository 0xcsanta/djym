-- Historique d'un exercice pour la page Exercice : une ligne par séance, avec ses séries.
-- Droits de l'appelant (security invoker) : chacun ne voit que ses propres séances.
create or replace function public.exercise_sessions(p_exercise_id uuid, p_limit integer default 100)
returns table (workout_id uuid, workout_name text, started_at timestamptz, sets jsonb)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    w.id,
    w.name,
    w.started_at,
    (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'set_type', s.set_type,
          'weight_kg', s.weight_kg,
          'reps', s.reps,
          'duration_seconds', s.duration_seconds,
          'distance_m', s.distance_m
        ) order by we2.position, s.position
      ), '[]'::jsonb)
      from public.workout_exercises we2
      join public.sets s on s.workout_exercise_id = we2.id
      where we2.workout_id = w.id and we2.exercise_id = p_exercise_id
    )
  from public.workouts w
  where w.user_id = (select auth.uid())
    and exists (
      select 1 from public.workout_exercises we
      where we.workout_id = w.id and we.exercise_id = p_exercise_id
    )
  order by w.started_at desc
  limit least(greatest(coalesce(p_limit, 100), 1), 200);
$$;

revoke execute on function public.exercise_sessions(uuid, integer) from public, anon;
grant execute on function public.exercise_sessions(uuid, integer) to authenticated;
