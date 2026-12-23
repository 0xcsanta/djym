-- Page djym.app/admin : clics sur les liens d'invitation (/i/fr-1…), par phrase.
-- Aucune donnée personnelle : un compteur par jour et par phrase, rien sur la personne qui clique.

create table private.invite_clicks (
  day date not null default (now() at time zone 'Europe/Paris')::date,
  code text not null check (code ~ '^(fr|en)-[1-9]$'),
  clicks integer not null default 1,
  primary key (day, code)
);
alter table private.invite_clicks enable row level security;
revoke all on private.invite_clicks from public, anon, authenticated;

-- Compte admin. La ligne est ajoutée à la main : ce dépôt est public, l'adresse n'y figure pas.
create table private.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table private.admins enable row level security;
revoke all on private.admins from public, anon, authenticated;

-- Ajoute un clic. Appelable sans compte : la personne qui ouvre le lien n'en a pas encore.
create function public.count_invite(p_code text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into private.invite_clicks as c (code)
  select p_code where p_code ~ '^(fr|en)-[1-9]$'
  on conflict (day, code) do update set clicks = c.clicks + 1 where c.clicks < 1000000;
$$;
revoke execute on function public.count_invite(text) from public;
grant execute on function public.count_invite(text) to anon, authenticated;

-- Vrai seulement pour le compte admin, connecté par un code reçu par email il y a moins de 12 h.
-- Une session ouverte avec un mot de passe ou Google ne suffit pas.
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.admins a where a.user_id = (select auth.uid()))
    and exists (
      select 1 from jsonb_array_elements(coalesce((select auth.jwt()) -> 'amr', '[]'::jsonb)) m
      where m ->> 'method' = 'otp'
        and to_timestamp((m ->> 'timestamp')::double precision) > now() - interval '12 hours'
    );
$$;
revoke execute on function private.is_admin() from public, anon, authenticated;

create function public.admin_invite_stats()
returns table (code text, week bigint, month bigint, total bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Europe/Paris')::date;
begin
  if not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select c.code,
      coalesce(sum(c.clicks) filter (where c.day > today - 7), 0)::bigint,
      coalesce(sum(c.clicks) filter (where c.day > today - 30), 0)::bigint,
      sum(c.clicks)::bigint
    from private.invite_clicks c
    group by c.code;
end;
$$;
revoke execute on function public.admin_invite_stats() from public, anon;
grant execute on function public.admin_invite_stats() to authenticated;

-- Demandé par la fonction serveur admin-code avant d'envoyer un code. Jamais accessible depuis l'app.
create function public.admin_email_matches(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.admins a join auth.users u on u.id = a.user_id
    where lower(u.email) = lower(trim(p_email))
  );
$$;
revoke execute on function public.admin_email_matches(text) from public, anon, authenticated;
grant execute on function public.admin_email_matches(text) to service_role;
