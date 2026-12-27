-- 1. Compléments avec des protéines (whey, gainer…) : cochés, ils comptent dans le journal du jour.
-- 2. Table Ciqual : les calories de l'alcool manquaient pour 25 boissons.
-- 3. match_foods : retrouve plusieurs aliments d'un coup, pour les repas écrits en toutes lettres.

-- 1. Compléments ------------------------------------------------------------

alter table public.supplements
  add column protein numeric(5, 1) check (protein >= 0 and protein <= 200),
  add column kcal numeric(6, 1) check (kcal >= 0 and kcal <= 2000);
comment on column public.supplements.protein is 'Protéines par prise (g). Null : le complément ne compte pas dans les repas.';

-- Whey déjà ajoutée avec une dose en grammes : une poudre courante contient 80 % de protéines et 400 kcal pour 100 g.
update public.supplements s
set protein = round(d.g * 0.8, 1), kcal = round(d.g * 4, 1)
from (
  select id, replace((regexp_match(dose, '^\s*(\d{1,3}(?:[.,]\d)?)\s*g', 'i'))[1], ',', '.')::numeric as g
  from public.supplements
  where kind = 'whey'
) d
where d.id = s.id and d.g between 5 and 200;

-- Ligne du journal créée par un complément coché. Supprimer le complément garde les repas passés.
alter table public.meal_entries
  add column supplement_id uuid,
  add constraint meal_entries_supplement_fk foreign key (supplement_id, user_id)
    references public.supplements (id, user_id) on delete set null (supplement_id);
create unique index meal_entries_supplement_day_idx on public.meal_entries (supplement_id, eaten_on) where supplement_id is not null;
create index meal_entries_supplement_fk_idx on public.meal_entries (supplement_id, user_id);

-- Écrit la ligne du journal d'un complément pour un jour. Appelée seulement par les deux déclencheurs ci-dessous.
create function private.log_supplement_meal(p_supplement uuid, p_user uuid, p_day date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.meal_entries (user_id, eaten_on, meal, name, kcal, protein, carbs, fat, source, supplement_id)
  select
    s.user_id,
    p_day,
    case s.time_of_day when 'morning' then 'breakfast' when 'noon' then 'lunch' when 'evening' then 'dinner' else 'snack' end,
    left(coalesce(nullif(btrim(s.name), ''), initcap(replace(s.kind, '_', ' '))), 120),
    coalesce(s.kcal, s.protein * 4, 0),
    coalesce(s.protein, 0),
    0,
    0,
    'manual',
    s.id
  from public.supplements s
  where s.id = p_supplement and s.user_id = p_user and (s.protein > 0 or s.kcal > 0)
  on conflict do nothing;
exception
  when raise_exception then
    -- journal plein (150 lignes) : la case reste cochée quand même
    null;
end;
$$;
revoke execute on function private.log_supplement_meal(uuid, uuid, date) from public, anon, authenticated;

-- Cocher ajoute la ligne, décocher l'enlève.
create function private.supplement_log_meal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.log_supplement_meal(new.supplement_id, new.user_id, new.taken_on);
    return new;
  end if;
  -- complément supprimé (et non décoché) : ce qui a été mangé reste dans le journal
  if exists (select 1 from public.supplements s where s.id = old.supplement_id) then
    delete from public.meal_entries e
    where e.supplement_id = old.supplement_id and e.user_id = old.user_id and e.eaten_on = old.taken_on;
  end if;
  return old;
end;
$$;
revoke execute on function private.supplement_log_meal() from public, anon, authenticated;

create trigger supplement_logs_meal after insert or delete on public.supplement_logs
  for each row execute function private.supplement_log_meal();

-- Valeurs corrigées après avoir coché : la ligne du jour suit. Les jours d'avant ne changent pas.
create function private.supplement_changed_meal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date;
begin
  select max(l.taken_on) into v_day
  from public.supplement_logs l
  where l.supplement_id = new.id and l.user_id = new.user_id and l.taken_on >= current_date - 1;
  if v_day is null then
    return new;
  end if;
  delete from public.meal_entries e where e.supplement_id = new.id and e.user_id = new.user_id and e.eaten_on = v_day;
  perform private.log_supplement_meal(new.id, new.user_id, v_day);
  return new;
end;
$$;
revoke execute on function private.supplement_changed_meal() from public, anon, authenticated;

create trigger supplements_changed_meal after update of protein, kcal, name, time_of_day on public.supplements
  for each row
  when (old.protein is distinct from new.protein or old.kcal is distinct from new.kcal
    or old.name is distinct from new.name or old.time_of_day is distinct from new.time_of_day)
  execute function private.supplement_changed_meal();

-- 2. Calories de l'alcool ---------------------------------------------------
-- Énergie absente de la table Ciqual pour ces boissons : elle avait été recalculée avec les seuls glucides, protéines et
-- lipides. On ajoute l'alcool (g pour 100 g, table Ciqual 2020) × 7 kcal.
update public.foods f
set kcal = round((4 * coalesce(f.protein, 0) + 4 * coalesce(f.carbs, 0) + 9 * coalesce(f.fat, 0) + 7 * a.alcohol)::numeric, 1)
from (values
  (1006, 15.2), (1007, 13.1), (1012, 9.9), (1013, 14.6), (1017, 6.32), (1018, 8.69), (1019, 9.1), (1022, 12.1),
  (5000, 3.19), (5001, 3.57), (5002, 6.0), (5003, 3.21), (5006, 3.72), (5008, 2.23), (5010, 5.13), (5011, 4.6),
  (5020, 3.64), (5100, 5.41), (5201, 9.9), (5207, 9.9), (5209, 8.9), (5210, 10.1), (5215, 7.75), (5216, 9.3)
) as a (code, alcohol)
where f.code = a.code;
-- calvados : aucune valeur dans la table, on prend celles de l'eau-de-vie
update public.foods c set kcal = e.kcal, carbs = e.carbs from public.foods e where c.code = 1024 and e.code = 1001;

-- 3. Recherche de plusieurs aliments ----------------------------------------
-- names : mots simplifiés par l'app (minuscules, sans accents, au singulier). Pour chaque nom, les aliments qui
-- contiennent tous les mots ; sinon on enlève le dernier mot, et ainsi de suite (missing = nombre de mots enlevés).
-- Rien du tout : le nom le plus ressemblant, pour les fautes de frappe.
create function public.match_foods(names text[], lim integer default 6)
returns table (
  idx integer, missing integer, code integer, name_fr text, name_en text,
  kcal numeric, protein numeric, carbs numeric, fat numeric
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_name text;
  v_words text[];
  v_count integer;
  v_hit boolean;
  v_lim integer := least(greatest(coalesce(lim, 6), 1), 10);
  -- produits qu'on ne propose pas en premier, sauf si la personne les nomme
  v_special constant text := '\m(bebe|nourrisson|deshydrate|poudre|allege|preleve|edulcorant|vegetal|vegetale|sans sel|sans sucre|seche|farci|farcie)';
begin
  for i in 1 .. least(coalesce(array_length(names, 1), 0), 20) loop
    v_name := left(coalesce(names[i], ''), 80);
    select array_agg(w.w order by w.n) into v_words
    from (
      select t.w, t.n from regexp_split_to_table(v_name, '[^a-z0-9]+') with ordinality as t (w, n)
      where t.w <> '' order by t.n limit 6
    ) w;
    v_count := coalesce(array_length(v_words, 1), 0);
    v_hit := false;
    for n in reverse v_count .. 1 loop
      return query
        select i, v_count - n, f.code, f.name_fr, f.name_en, f.kcal, f.protein, f.carbs, f.fat
        from public.foods f
        where f.search like '%' || v_words[1] || '%'
          and (select bool_and(f.search ~ ('\m' || w)) from unnest(v_words[1 : n]) w)
        order by
          (f.search ~ ('(^|\| )' || v_words[1])) desc,
          (f.search ~ v_special and v_name !~ v_special),
          (f.search ~ '(aliment moyen|sans precision)') desc,
          char_length(f.name_fr),
          f.code
        limit v_lim;
      -- « found » ne survit pas à la boucle, d'où v_hit
      v_hit := found;
      exit when v_hit;
    end loop;
    if not v_hit and char_length(v_name) >= 4 then
      return query
        select i, v_count, f.code, f.name_fr, f.name_en, f.kcal, f.protein, f.carbs, f.fat
        from public.foods f
        where extensions.word_similarity(v_name, f.search) >= 0.55
        order by extensions.word_similarity(v_name, f.search) desc, (f.search ~ v_special), char_length(f.name_fr), f.code
        limit v_lim;
    end if;
  end loop;
end;
$$;
revoke execute on function public.match_foods(text[], integer) from public, anon;
grant execute on function public.match_foods(text[], integer) to authenticated, service_role;
