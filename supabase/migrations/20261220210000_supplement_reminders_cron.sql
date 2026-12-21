-- Rappels des compléments : toutes les 15 minutes, pg_cron appelle la fonction push-reminders.
-- Le secret partagé est lu dans push_keys au moment de l'appel (jamais écrit en clair ici).
create extension if not exists pg_net;
create extension if not exists pg_cron;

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
    body := '{"op":"cron"}'::jsonb
  );
  $job$
);
