-- Import de l'historique depuis Hevy ou Strong.
--
-- * workouts.source : null = séance faite dans djym, sinon l'app d'où elle vient.
--   Sert à compter à part et à pouvoir retirer un import d'un coup.
-- * Le plafond de 50 séances par 24 h ne vise que les séances faites dans djym ; un import a le sien
--   (3 000 par 24 h). Le total de 10 000 séances par compte ne change pas.
-- * Seule import_workouts peut marquer une séance comme importée : la source vient d'un réglage posé
--   le temps de l'appel, jamais de ce que l'app envoie directement dans la table.

alter table public.workouts
  add column source text check (source in ('hevy', 'strong'));

-- retrouver (ou retirer) les séances importées d'un compte
create index workouts_user_source_idx on public.workouts (user_id, source) where source is not null;

create or replace function private.enforce_workout_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  total integer;
  recent integer;
begin
  perform pg_advisory_xact_lock(hashtext('workouts:' || new.user_id::text));
  new.source := nullif(current_setting('djym.import_source', true), '');
  new.created_at := now(); -- jamais la date envoyée par l'app : elle sert au plafond

  select
    count(*),
    count(*) filter (
      where w.created_at > now() - interval '24 hours'
        and (w.source is null) = (new.source is null)
    )
  into total, recent
  from public.workouts w
  where w.user_id = new.user_id;

  if recent >= (case when new.source is null then 50 else 3000 end) then
    raise exception 'workout_rate_limited' using errcode = 'P0001';
  end if;
  if total >= 10000 then
    raise exception 'workout_limit_reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- La source et la date d'enregistrement ne changent plus après coup (sinon le plafond se contourne).
create function private.lock_workout_origin()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.source := old.source;
  new.created_at := old.created_at;
  return new;
end;
$$;

create trigger workouts_lock_origin
  before update on public.workouts
  for each row execute function private.lock_workout_origin();

-- Enregistre un lot de séances importées, au même format que save_workout.
-- Une séance déjà importée est ignorée (même identifiant) : relancer un import ne crée pas de double.
-- Renvoie le nombre de séances ajoutées. Tout le lot passe, ou rien.
create function public.import_workouts(p_source text, p_workouts jsonb)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  before_count integer;
  after_count integer;
  w jsonb;
begin
  if uid is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
  if p_source is null or p_source not in ('hevy', 'strong') then
    raise exception 'source_invalid' using errcode = '22023';
  end if;
  if jsonb_typeof(p_workouts) is distinct from 'array' or jsonb_array_length(p_workouts) not between 1 and 25 then
    raise exception 'import_batch_invalid' using errcode = '22023';
  end if;
  if (
    select coalesce(sum(jsonb_array_length(e -> 'sets')), 0)
    from jsonb_array_elements(p_workouts) x, jsonb_array_elements(x -> 'exercises') e
  ) > 3000 then
    raise exception 'import_batch_invalid' using errcode = '22023';
  end if;
  -- très au-dessus d'un vrai historique : évite de remplir la base avec des imports fabriqués
  if (select count(*) from public.sets s where s.user_id = uid) > 200000 then
    raise exception 'import_limit_reached' using errcode = 'P0001';
  end if;

  select count(*) into before_count from public.workouts where user_id = uid;
  perform set_config('djym.import_source', p_source, true);
  for w in select value from jsonb_array_elements(p_workouts) loop
    perform public.save_workout(w);
  end loop;
  perform set_config('djym.import_source', '', true);
  select count(*) into after_count from public.workouts where user_id = uid;
  return after_count - before_count;
end;
$$;

revoke execute on function public.import_workouts(text, jsonb) from public, anon;
grant execute on function public.import_workouts(text, jsonb) to authenticated;
