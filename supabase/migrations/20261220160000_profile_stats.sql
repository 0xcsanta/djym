-- Totaux affichés sur le profil (depuis la première séance).
-- Droits de l'appelant : chacun ne compte que ses propres séances.
create or replace function public.profile_stats()
returns table (workouts bigint, volume_kg numeric, minutes numeric, first_workout timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    (select count(*) from public.workouts w where w.user_id = (select auth.uid())),
    (
      select coalesce(sum(coalesce(s.weight_kg, 0) * coalesce(s.reps, 0)), 0)
      from public.sets s
      where s.user_id = (select auth.uid()) and s.set_type <> 'warmup'
    ),
    (
      select coalesce(sum(extract(epoch from (w.ended_at - w.started_at)) / 60), 0)
      from public.workouts w
      where w.user_id = (select auth.uid())
    ),
    (select min(w.started_at) from public.workouts w where w.user_id = (select auth.uid()));
$$;

revoke execute on function public.profile_stats() from public, anon;
grant execute on function public.profile_stats() to authenticated;
