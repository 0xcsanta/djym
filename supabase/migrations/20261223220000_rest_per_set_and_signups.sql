-- 1. Repos propre à une série d'une routine (1 min après la première, 15 s après la deuxième…).
--    null : le repos de l'exercice (routine_exercises.rest_seconds), comme avant.
alter table public.routine_sets
  add column rest_seconds integer check (rest_seconds between 0 and 3600);

-- save_routine : identique, avec rest_seconds dans les séries.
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

  if exists (
    select 1 from jsonb_array_elements(ex) e
    where (e ->> 'superset_group') is not null
      and (e ->> 'superset_group') !~ '^[0-9]{1,2}$'
  ) then
    raise exception 'superset_invalid' using errcode = '22023';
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

  insert into public.routine_exercises (id, routine_id, exercise_id, position, rest_seconds, notes, superset_group)
  select
    (e ->> 'id')::uuid,
    r_id,
    (e ->> 'exercise_id')::uuid,
    (ord - 1)::integer,
    (e ->> 'rest_seconds')::integer,
    nullif(e ->> 'notes', ''),
    (e ->> 'superset_group')::smallint
  from jsonb_array_elements(ex) with ordinality as t (e, ord);

  insert into public.routine_sets (
    routine_exercise_id, position, set_type, target_weight_kg, target_reps, target_duration_seconds, rest_seconds
  )
  select
    (e ->> 'id')::uuid,
    (sord - 1)::integer,
    coalesce(s ->> 'set_type', 'normal')::public.set_type,
    (s ->> 'target_weight_kg')::numeric,
    (s ->> 'target_reps')::smallint,
    (s ->> 'target_duration_seconds')::integer,
    (s ->> 'rest_seconds')::integer
  from jsonb_array_elements(ex) as t (e),
       jsonb_array_elements(e -> 'sets') with ordinality as u (s, sord);

  return r_id;
end;
$$;

-- 2. Page admin : inscriptions par semaine (lundi à dimanche, 12 dernières semaines) et total des comptes.
--    Seulement des nombres, aucun email. Un compte jamais confirmé ne compte pas.
create function public.admin_signups()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  this_week timestamp := date_trunc('week', now() at time zone 'Europe/Paris');
begin
  if not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'total', (select count(*) from auth.users u where u.email_confirmed_at is not null),
    'weeks', (
      select jsonb_agg(jsonb_build_object('week', w.monday::date, 'signups', (
        select count(*) from auth.users u
        where u.email_confirmed_at is not null
          and u.created_at >= w.monday at time zone 'Europe/Paris'
          and u.created_at < (w.monday + interval '7 days') at time zone 'Europe/Paris'
      )) order by w.monday)
      from generate_series(this_week - interval '11 weeks', this_week, interval '1 week') as w (monday)
    )
  );
end;
$$;
revoke execute on function public.admin_signups() from public, anon;
grant execute on function public.admin_signups() to authenticated;
