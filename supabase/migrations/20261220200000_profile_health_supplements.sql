-- Phase 2 : profil de départ, consentement aux données de santé, compléments alimentaires et rappels.
--
-- Données de santé (RGPD art. 9) : sexe, année de naissance, taille, mensurations et compléments.
-- Elles ne sont enregistrées qu'avec un consentement explicite (profiles.health_consent_at),
-- vérifié par la base elle-même. Retirer son accord efface ces données (withdraw_health_consent).

-- ---------------------------------------------------------------------------
-- Profil
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column onboarded_at timestamptz,
  add column terms_accepted_at timestamptz,
  add column health_consent_at timestamptz,
  add column sex text check (sex in ('male', 'female', 'other')),
  add column birth_year smallint check (birth_year between 1900 and 2100),
  add column height_cm numeric(4, 1) check (height_cm between 100 and 250),
  add column experience text check (experience in ('beginner', 'intermediate', 'advanced')),
  add column training_goal text check (training_goal in ('strength', 'hypertrophy', 'endurance')),
  add column days_per_week smallint check (days_per_week between 1 and 7),
  add column equipment text check (equipment in ('gym', 'home', 'bodyweight')),
  add column timezone text check (char_length(timezone) <= 64),
  add column reminders_enabled boolean not null default false,
  add column reminder_time time check (reminder_time between '05:00' and '22:00'),
  add column reminded_on date;

-- Sans consentement, les champs de santé restent vides ; âge minimum 15 ans ; fuseau horaire valide.
create function private.check_profile()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.health_consent_at is null then
    new.sex := null;
    new.birth_year := null;
    new.height_cm := null;
  end if;
  if new.birth_year is not null and new.birth_year > extract(year from now())::int - 15 then
    raise exception 'too_young' using errcode = '22023';
  end if;
  if new.timezone is not null then
    begin
      perform now() at time zone new.timezone;
    exception when others then
      new.timezone := null;
    end;
  end if;
  return new;
end;
$$;

create trigger profiles_check before insert or update on public.profiles
  for each row execute function private.check_profile();

-- ---------------------------------------------------------------------------
-- Mensurations : écrire demande le consentement ; lire et supprimer restent toujours possibles
-- ---------------------------------------------------------------------------
drop policy "body_measurements: les siens" on public.body_measurements;

create policy "body_measurements: lire les siens" on public.body_measurements
  for select to authenticated using (user_id = (select auth.uid()));
create policy "body_measurements: supprimer les siens" on public.body_measurements
  for delete to authenticated using (user_id = (select auth.uid()));
create policy "body_measurements: ajouter avec accord" on public.body_measurements
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.health_consent_at is not null)
  );
create policy "body_measurements: modifier avec accord" on public.body_measurements
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.health_consent_at is not null)
  );

-- ---------------------------------------------------------------------------
-- Compléments
-- ---------------------------------------------------------------------------
create table public.supplements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind ~ '^[a-z_]{1,30}$'),
  name text check (char_length(name) <= 60),
  dose text check (char_length(dose) <= 40),
  time_of_day text not null default 'morning'
    check (time_of_day in ('morning', 'noon', 'evening', 'pre', 'post', 'bedtime')),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index supplements_user_idx on public.supplements (user_id, position);

create table public.supplement_logs (
  supplement_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  taken_on date not null,
  created_at timestamptz not null default now(),
  primary key (supplement_id, taken_on),
  foreign key (supplement_id, user_id) references public.supplements (id, user_id) on delete cascade
);
create index supplement_logs_user_date_idx on public.supplement_logs (user_id, taken_on desc);

create function private.enforce_supplement_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('supplements:' || new.user_id::text));
  if (select count(*) from public.supplements where user_id = new.user_id) >= 20 then
    raise exception 'supplement_limit_reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger supplements_limit before insert on public.supplements
  for each row execute function private.enforce_supplement_limit();

alter table public.supplements enable row level security;
alter table public.supplement_logs enable row level security;

grant select, insert, update, delete on public.supplements, public.supplement_logs to authenticated;

create policy "supplements: lire les siens" on public.supplements
  for select to authenticated using (user_id = (select auth.uid()));
create policy "supplements: supprimer les siens" on public.supplements
  for delete to authenticated using (user_id = (select auth.uid()));
create policy "supplements: ajouter avec accord" on public.supplements
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.health_consent_at is not null)
  );
create policy "supplements: modifier avec accord" on public.supplements
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.health_consent_at is not null)
  );

create policy "supplement_logs: lire les siens" on public.supplement_logs
  for select to authenticated using (user_id = (select auth.uid()));
create policy "supplement_logs: supprimer les siens" on public.supplement_logs
  for delete to authenticated using (user_id = (select auth.uid()));
create policy "supplement_logs: ajouter avec accord" on public.supplement_logs
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and taken_on between current_date - 7 and current_date + 1
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.health_consent_at is not null)
  );

-- Retrait du consentement : on efface les données de santé et on coupe les rappels.
create function public.withdraw_health_consent()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.supplements where user_id = (select auth.uid());
  delete from public.body_measurements where user_id = (select auth.uid());
  update public.profiles
  set health_consent_at = null, reminders_enabled = false
  where id = (select auth.uid());
end;
$$;

revoke execute on function public.withdraw_health_consent() from public, anon;
grant execute on function public.withdraw_health_consent() to authenticated;

-- ---------------------------------------------------------------------------
-- Notifications web push
-- ---------------------------------------------------------------------------
-- Abonnements : seulement vers les services de notification connus (Apple, Google, Mozilla, Microsoft).
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique check (
    char_length(endpoint) <= 1000
    and endpoint ~ '^https://(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/'
  ),
  created_at timestamptz not null default now()
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
grant select, delete on public.push_subscriptions to authenticated;

create policy "push_subscriptions: lire les siens" on public.push_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "push_subscriptions: supprimer les siens" on public.push_subscriptions
  for delete to authenticated using (user_id = (select auth.uid()));

-- Enregistre l'abonnement de ce navigateur pour le compte connecté (le reprend s'il servait à un autre compte).
create function public.save_push_subscription(p_endpoint text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
  if (select count(*) from public.push_subscriptions where user_id = uid) >= 10 then
    delete from public.push_subscriptions
    where id = (select id from public.push_subscriptions where user_id = uid order by created_at limit 1);
  end if;
  insert into public.push_subscriptions (user_id, endpoint) values (uid, p_endpoint);
end;
$$;

revoke execute on function public.save_push_subscription(text) from public, anon;
grant execute on function public.save_push_subscription(text) to authenticated;

-- Clés VAPID (créées par la fonction push-reminders) et secret de la tâche planifiée.
-- Aucune politique : seul le serveur (service role) et la tâche planifiée y ont accès.
create table public.push_keys (
  id smallint primary key default 1 check (id = 1),
  vapid_public text,
  vapid_private_jwk jsonb,
  cron_secret text not null default encode(extensions.gen_random_bytes(32), 'hex')
);
alter table public.push_keys enable row level security;
revoke all on public.push_keys from anon, authenticated;
insert into public.push_keys (id) values (1);

-- Rappels à envoyer maintenant : heure de rappel passée (heure locale), pas encore rappelé aujourd'hui,
-- et au moins un complément pas coché aujourd'hui. Marque les comptes comme rappelés.
-- Réservé au serveur.
create function public.claim_supplement_reminders()
returns table (user_id uuid, endpoint text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  with due as (
    update public.profiles p
    set reminded_on = (now() at time zone p.timezone)::date
    where p.reminders_enabled
      and p.health_consent_at is not null
      and p.reminder_time is not null
      and p.timezone is not null
      and (now() at time zone p.timezone)::time >= p.reminder_time
      and (now() at time zone p.timezone)::time < p.reminder_time + interval '90 minutes'
      and p.reminded_on is distinct from (now() at time zone p.timezone)::date
      and exists (
        select 1 from public.supplements s
        where s.user_id = p.id
          and not exists (
            select 1 from public.supplement_logs l
            where l.supplement_id = s.id and l.taken_on = (now() at time zone p.timezone)::date
          )
      )
    returning p.id
  )
  select ps.user_id, ps.endpoint
  from public.push_subscriptions ps
  join due on due.id = ps.user_id;
end;
$$;

revoke execute on function public.claim_supplement_reminders() from public, anon, authenticated;
grant execute on function public.claim_supplement_reminders() to service_role;
