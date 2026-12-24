-- Tableau de bord /admin : tous les chiffres en un appel.
-- Seulement des totaux et des évènements sans nom, sans email et sans identifiant de compte.
-- Remplace admin_signups, gardée le temps que l'ancienne page ne soit plus en ligne.

-- Totaux entre deux jours inclus, heure de Paris.
-- active : personnes ayant fait une séance dans djym (pas un import) ou noté un repas.
create function private.admin_numbers(p_from date, p_to date)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with span as (
    select p_from::timestamp at time zone 'Europe/Paris' as a,
           (p_to + 1)::timestamp at time zone 'Europe/Paris' as b
  )
  select jsonb_build_object(
    'signups', (select count(*) from auth.users u where u.email_confirmed_at is not null and u.created_at >= a and u.created_at < b),
    'workouts', (select count(*) from public.workouts w where w.source is null and w.started_at >= a and w.started_at < b),
    'active', (
      select count(*) from (
        select w.user_id from public.workouts w where w.source is null and w.started_at >= a and w.started_at < b
        union
        select m.user_id from public.meal_entries m where m.created_at >= a and m.created_at < b
      ) people
    ),
    'clicks', (select coalesce(sum(c.clicks), 0) from private.invite_clicks c where c.day between p_from and p_to),
    'ai', (select coalesce(sum(i.attempts + i.label_attempts), 0) from public.ai_photo_usage i where i.day between p_from and p_to)
  )
  from span;
$$;
revoke execute on function private.admin_numbers(date, date) from public, anon, authenticated;

-- Séances faites dans djym, du lundi au dimanche.
create function private.admin_weekdays(p_from date, p_to date)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_agg(coalesce(n.total, 0) order by d.day)
  from generate_series(1, 7) as d (day)
  left join (
    select extract(isodow from w.started_at at time zone 'Europe/Paris')::integer as day, count(*) as total
    from public.workouts w
    where w.source is null
      and w.started_at >= p_from::timestamp at time zone 'Europe/Paris'
      and w.started_at < (p_to + 1)::timestamp at time zone 'Europe/Paris'
    group by 1
  ) n on n.day = d.day;
$$;
revoke execute on function private.admin_weekdays(date, date) from public, anon, authenticated;

create function public.admin_dashboard()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Europe/Paris')::date;
  this_month date := date_trunc('month', now() at time zone 'Europe/Paris')::date;
  first_day constant date := date '2000-01-01';
begin
  if not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'accounts', (select count(*) from auth.users u where u.email_confirmed_at is not null),
    'windows', jsonb_build_object(
      'week', jsonb_build_object(
        'now', private.admin_numbers(today - 6, today),
        'before', private.admin_numbers(today - 13, today - 7),
        'weekdays', private.admin_weekdays(today - 6, today)),
      'month', jsonb_build_object(
        'now', private.admin_numbers(today - 29, today),
        'before', private.admin_numbers(today - 59, today - 30),
        'weekdays', private.admin_weekdays(today - 29, today)),
      'total', jsonb_build_object(
        'now', private.admin_numbers(first_day, today),
        'before', null,
        'weekdays', private.admin_weekdays(first_day, today))
    ),
    'days', (
      select jsonb_agg(private.admin_numbers(d.day, d.day) || jsonb_build_object('start', d.day) order by d.day)
      from (select today - n as day from generate_series(0, 29) as n) d
    ),
    'months', (
      select jsonb_agg(
        private.admin_numbers(m.first, (m.first + interval '1 month')::date - 1) || jsonb_build_object('start', m.first)
        order by m.first)
      from (select (this_month - make_interval(months => n))::date as first from generate_series(0, 11) as n) m
    ),
    -- parcours : compte créé, profil rempli, une séance, trois séances
    'funnel', (
      select jsonb_build_object(
        'accounts', count(*),
        'onboarded', count(*) filter (where p.onboarded_at is not null),
        'first', count(*) filter (where done.total >= 1),
        'third', count(*) filter (where done.total >= 3))
      from auth.users u
      left join public.profiles p on p.id = u.id
      left join (
        select w.user_id, count(*) as total from public.workouts w where w.source is null group by w.user_id
      ) done on done.user_id = u.id
      where u.email_confirmed_at is not null
    ),
    'recent', (
      select coalesce(jsonb_agg(jsonb_build_object('kind', e.kind, 'at', e.at) order by e.at desc), '[]'::jsonb)
      from (
        select x.kind, x.at from (
          select 'signup' as kind, u.created_at as at from auth.users u where u.email_confirmed_at is not null
          union all
          select 'onboarded', p.onboarded_at from public.profiles p where p.onboarded_at is not null
          union all
          select 'first', min(w.created_at) from public.workouts w where w.source is null group by w.user_id
          union all
          select 'feedback', f.created_at from public.feedback f
        ) x
        order by x.at desc
        limit 6
      ) e
    ),
    'feedback', jsonb_build_object(
      'average', (select round(avg(f.rating), 1) from public.feedback f),
      'ratings', (
        select jsonb_agg((select count(*) from public.feedback f where f.rating = r.stars) order by r.stars)
        from generate_series(1, 5) as r (stars)
      ),
      'messages', (
        select coalesce(jsonb_agg(jsonb_build_object('rating', f.rating, 'message', f.message, 'workouts', f.workouts, 'at', f.created_at)
          order by f.created_at desc), '[]'::jsonb)
        from (select * from public.feedback order by created_at desc limit 50) f
      )
    ),
    -- chaque répartition : valeur et nombre de comptes ; null = pas répondu
    'people', (
      select jsonb_object_agg(g.field, g.list) from (
        select c.field, jsonb_agg(jsonb_build_object('key', c.value, 'count', c.total) order by c.total desc, c.value) as list
        from (
          select v.field, v.value, count(*) as total
          from auth.users u
          left join public.profiles p on p.id = u.id
          cross join lateral (values
            ('provider', u.raw_app_meta_data ->> 'provider'),
            ('language', p.language),
            ('equipment', p.equipment),
            ('experience', p.experience)
          ) as v (field, value)
          where u.email_confirmed_at is not null
          group by v.field, v.value
        ) c
        group by c.field
      ) g
    )
  );
end;
$$;
revoke execute on function public.admin_dashboard() from public, anon;
grant execute on function public.admin_dashboard() to authenticated;
