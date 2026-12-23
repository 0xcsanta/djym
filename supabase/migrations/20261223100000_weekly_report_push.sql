-- Notification du lundi matin : « ton bilan de la semaine est prêt ».
alter table public.profiles
  add column report_push boolean not null default false,
  add column report_pushed_on date;

-- La notification part toujours vide. Le téléphone demande ensuite au serveur ce qu'elle annonce :
-- 'supplements', 'report', ou les deux si elles tombent en même temps.
alter table public.push_subscriptions
  add column kinds text[] not null default '{supplements}';

-- Comptes à prévenir maintenant : lundi entre 8 h et 9 h 30 chez eux, pas encore prévenus, et au moins une
-- séance la semaine passée. Marque les comptes comme prévenus. Réservé au serveur.
create function public.claim_weekly_reports()
returns table (user_id uuid, endpoint text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  with due as (
    update public.profiles p
    set report_pushed_on = (now() at time zone p.timezone)::date
    where p.report_push
      and p.timezone is not null
      and extract(isodow from now() at time zone p.timezone) = 1
      and (now() at time zone p.timezone)::time >= time '08:00'
      and (now() at time zone p.timezone)::time < time '09:30'
      and p.report_pushed_on is distinct from (now() at time zone p.timezone)::date
      and exists (
        select 1 from public.workouts w
        where w.user_id = p.id
          and w.started_at >= (((now() at time zone p.timezone)::date - 7)::timestamp at time zone p.timezone)
          and w.started_at < ((now() at time zone p.timezone)::date::timestamp at time zone p.timezone)
      )
    returning p.id
  )
  select ps.user_id, ps.endpoint
  from public.push_subscriptions ps
  join due on due.id = ps.user_id;
end;
$$;

revoke execute on function public.claim_weekly_reports() from public, anon, authenticated;
grant execute on function public.claim_weekly_reports() to service_role;
