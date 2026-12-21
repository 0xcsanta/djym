-- Phase 3 : nutrition.
-- foods : table Ciqual 2020 de l'ANSES (licence ouverte Etalab / CC BY 4.0), valeurs pour 100 g.
-- meal_entries : journal alimentaire, avec le consentement santé (comme mensurations et compléments).
-- ai_photo_usage : quota de l'analyse photo par IA (3 réussies par jour, 10 essais, plafond global).

create extension if not exists pg_trgm with schema extensions;

create table public.foods (
  code integer primary key,
  name_fr text not null,
  name_en text,
  grp text,
  -- nom en minuscules sans accents (fr + en), pour la recherche
  search text not null,
  kcal numeric(6, 1) not null,
  protein numeric(6, 2),
  carbs numeric(6, 2),
  sugars numeric(6, 2),
  fat numeric(6, 2),
  sat_fat numeric(6, 2),
  fiber numeric(6, 2),
  salt numeric(6, 3)
);
create index foods_search_trgm on public.foods using gin (search extensions.gin_trgm_ops);

alter table public.foods enable row level security;
grant select on public.foods to authenticated;
create policy "foods: lecture pour tous les comptes" on public.foods for select to authenticated using (true);

-- Recherche : q déjà en minuscules sans accents (fait par l'app). Les noms qui commencent par q d'abord.
create function public.search_foods(q text, lim integer default 30)
returns setof public.foods
language sql
stable
security invoker
set search_path = ''
as $$
  select f.*
  from public.foods f
  where char_length(q) >= 2 and f.search like '%' || q || '%'
  order by (f.search like q || '%') desc, extensions.similarity(f.search, q) desc, char_length(f.name_fr)
  limit least(greatest(lim, 1), 50);
$$;

revoke execute on function public.search_foods(text, integer) from public, anon;
grant execute on function public.search_foods(text, integer) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Journal alimentaire
-- ---------------------------------------------------------------------------
create table public.meal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  eaten_on date not null,
  meal text not null check (meal in ('breakfast', 'lunch', 'dinner', 'snack')),
  name text not null check (char_length(name) between 1 and 120),
  grams numeric(6, 1) check (grams > 0 and grams <= 5000),
  kcal numeric(6, 1) not null check (kcal >= 0 and kcal <= 10000),
  protein numeric(6, 1) check (protein >= 0 and protein <= 1000),
  carbs numeric(6, 1) check (carbs >= 0 and carbs <= 1000),
  fat numeric(6, 1) check (fat >= 0 and fat <= 1000),
  source text not null check (source in ('ciqual', 'off', 'ai', 'manual')),
  food_code integer references public.foods (code) on delete set null,
  barcode text check (barcode ~ '^[0-9]{6,14}$'),
  created_at timestamptz not null default now()
);
create index meal_entries_user_day_idx on public.meal_entries (user_id, eaten_on desc);
create index meal_entries_food_idx on public.meal_entries (food_code);

-- 150 lignes par jour au maximum (garde-fou contre les abus)
create function private.enforce_meal_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.meal_entries where user_id = new.user_id and eaten_on = new.eaten_on) >= 150 then
    raise exception 'meal_limit_reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger meal_entries_limit before insert on public.meal_entries
  for each row execute function private.enforce_meal_limit();

alter table public.meal_entries enable row level security;
grant select, insert, update on public.meal_entries to authenticated;

create policy "meal_entries: lire les siens" on public.meal_entries
  for select to authenticated using (user_id = (select auth.uid()));
create policy "meal_entries: ajouter avec accord" on public.meal_entries
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.health_consent_at is not null)
  );
create policy "meal_entries: modifier avec accord" on public.meal_entries
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.health_consent_at is not null)
  );

-- ---------------------------------------------------------------------------
-- Quota de l'analyse photo par IA (géré par la fonction meal-photo, jamais par l'app)
-- ---------------------------------------------------------------------------
create table public.ai_photo_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  attempts integer not null default 0,
  successes integer not null default 0,
  primary key (user_id, day)
);
alter table public.ai_photo_usage enable row level security;
grant select on public.ai_photo_usage to authenticated;
create policy "ai_photo_usage: lire le sien" on public.ai_photo_usage
  for select to authenticated using (user_id = (select auth.uid()));

-- Réserve un essai : refuse au-delà de 3 analyses réussies ou 10 essais par jour et par compte,
-- ou 400 essais par jour pour toute l'app (protège le budget). Jour en UTC.
create function public.ai_photo_begin(p_user uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  u public.ai_photo_usage;
begin
  perform pg_advisory_xact_lock(hashtext('ai_photo:' || p_user::text));
  if (select coalesce(sum(attempts), 0) from public.ai_photo_usage where day = current_date) >= 400 then
    return 'global_limit';
  end if;
  insert into public.ai_photo_usage (user_id, day) values (p_user, current_date)
  on conflict (user_id, day) do nothing;
  select * into u from public.ai_photo_usage where user_id = p_user and day = current_date;
  if u.successes >= 3 then
    return 'daily_limit';
  end if;
  if u.attempts >= 10 then
    return 'attempt_limit';
  end if;
  update public.ai_photo_usage set attempts = attempts + 1 where user_id = p_user and day = current_date;
  return 'ok';
end;
$$;

-- Compte une analyse réussie ; renvoie le nombre d'analyses restantes aujourd'hui.
create function public.ai_photo_success(p_user uuid)
returns integer
language sql
security definer
set search_path = ''
as $$
  update public.ai_photo_usage set successes = successes + 1
  where user_id = p_user and day = current_date
  returning greatest(0, 3 - successes);
$$;

revoke execute on function public.ai_photo_begin(uuid) from public, anon, authenticated;
revoke execute on function public.ai_photo_success(uuid) from public, anon, authenticated;
grant execute on function public.ai_photo_begin(uuid) to service_role;
grant execute on function public.ai_photo_success(uuid) to service_role;
