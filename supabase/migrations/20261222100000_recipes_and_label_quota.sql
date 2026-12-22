-- 1. recipes : recettes perso (ingrédients + poids du plat cuit), avec le consentement santé.
-- 2. Quota séparé pour la photo du tableau nutritionnel : 1 réussie par jour et par compte,
--    sans toucher aux 3 analyses de repas.

-- 1. Recettes -------------------------------------------------------------

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  -- [{ name, grams, kcal, protein, carbs, fat }] : poids mis dans le plat, valeurs pour 100 g
  items jsonb not null check (
    case when jsonb_typeof(items) = 'array'
      then jsonb_array_length(items) between 1 and 40 and octet_length(items::text) <= 20000
      else false
    end
  ),
  cooked_grams numeric(7, 1) not null check (cooked_grams > 0 and cooked_grams <= 50000),
  created_at timestamptz not null default now()
);
create index recipes_user_idx on public.recipes (user_id);

-- 100 recettes par compte (garde-fou contre les abus)
create function private.enforce_recipe_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('recipes:' || new.user_id::text));
  if (select count(*) from public.recipes where user_id = new.user_id) >= 100 then
    raise exception 'recipe_limit_reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke execute on function private.enforce_recipe_limit() from public, anon, authenticated;

create trigger recipes_limit before insert on public.recipes
  for each row execute function private.enforce_recipe_limit();

alter table public.recipes enable row level security;
revoke all on public.recipes from anon, authenticated;
grant select, delete on public.recipes to authenticated;
grant insert (name, items, cooked_grams) on public.recipes to authenticated;
grant update (name, items, cooked_grams) on public.recipes to authenticated;

create policy "recipes: lire les siennes" on public.recipes
  for select to authenticated using (user_id = (select auth.uid()));
create policy "recipes: ajouter avec accord" on public.recipes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.health_consent_at is not null)
  );
create policy "recipes: modifier avec accord" on public.recipes
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.health_consent_at is not null)
  );
create policy "recipes: supprimer les siennes" on public.recipes
  for delete to authenticated using (user_id = (select auth.uid()));

-- Retirer son accord efface aussi les recettes.
create or replace function public.withdraw_health_consent()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.supplements where user_id = (select auth.uid());
  delete from public.body_measurements where user_id = (select auth.uid());
  delete from public.meal_entries where user_id = (select auth.uid());
  delete from public.recipes where user_id = (select auth.uid());
  update public.profiles
  set health_consent_at = null, reminders_enabled = false
  where id = (select auth.uid());
end;
$$;

-- 2. Photo du tableau nutritionnel ----------------------------------------

alter table public.ai_photo_usage
  add column label_attempts integer not null default 0,
  add column label_successes integer not null default 0;

-- Réserve un essai : 1 lecture réussie et 3 essais par jour et par compte, 150 essais par jour
-- pour toute l'app. Jour en UTC, comme ai_photo_begin.
create function public.ai_label_begin(p_user uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  u public.ai_photo_usage;
begin
  perform pg_advisory_xact_lock(hashtext('ai_photo:' || p_user::text));
  if (select coalesce(sum(label_attempts), 0) from public.ai_photo_usage where day = current_date) >= 150 then
    return 'global_limit';
  end if;
  insert into public.ai_photo_usage (user_id, day) values (p_user, current_date)
  on conflict (user_id, day) do nothing;
  select * into u from public.ai_photo_usage where user_id = p_user and day = current_date;
  if u.label_successes >= 1 then
    return 'daily_limit';
  end if;
  if u.label_attempts >= 3 then
    return 'attempt_limit';
  end if;
  update public.ai_photo_usage set label_attempts = label_attempts + 1 where user_id = p_user and day = current_date;
  return 'ok';
end;
$$;

-- Compte une lecture réussie ; renvoie le nombre de lectures restantes aujourd'hui.
create function public.ai_label_success(p_user uuid)
returns integer
language sql
security definer
set search_path = ''
as $$
  update public.ai_photo_usage set label_successes = label_successes + 1
  where user_id = p_user and day = current_date
  returning greatest(0, 1 - label_successes);
$$;

revoke execute on function public.ai_label_begin(uuid) from public, anon, authenticated;
revoke execute on function public.ai_label_success(uuid) from public, anon, authenticated;
grant execute on function public.ai_label_begin(uuid) to service_role;
grant execute on function public.ai_label_success(uuid) to service_role;
