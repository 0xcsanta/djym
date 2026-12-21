-- Premier appel de la fonction plus long que les 5 s par défaut de pg_net : délai porté à 30 s.
-- pg_net installé dans le schéma extensions (recommandation de sécurité Supabase).
select cron.unschedule('supplement-reminders');
drop extension if exists pg_net;
create extension pg_net with schema extensions;

select cron.schedule(
  'supplement-reminders',
  '*/15 * * * *',
  $job$
  select net.http_post(
    url := 'https://vwthcdkxqaqjgxjlbzyl.supabase.co/functions/v1/push-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select cron_secret from public.push_keys where id = 1)
    ),
    body := '{"op":"cron"}'::jsonb,
    timeout_milliseconds := 30000
  );
  $job$
);
