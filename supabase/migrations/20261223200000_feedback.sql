-- Avis sur djym : une note de 1 à 5, un commentaire ou une fonction à ajouter.
-- Demandé après 3, 10, 50 puis 100 séances, tant que la personne n'a pas répondu.
-- Une seule réponse par compte : user_id est la clé, donc pas de spam possible.
-- Lecture par djym : tableau de bord Supabase, table « feedback ».

create table public.feedback (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  rating smallint check (rating between 1 and 5),
  message text check (char_length(message) between 1 and 1000),
  -- nombre de séances au moment de la demande
  workouts integer not null check (workouts between 0 and 100000),
  created_at timestamptz not null default now(),
  check (rating is not null or message is not null)
);

alter table public.feedback enable row level security;

revoke all on public.feedback from anon, authenticated;
grant select on public.feedback to authenticated;
grant insert (rating, message, workouts) on public.feedback to authenticated;

create policy "feedback: lire le sien" on public.feedback
  for select to authenticated using (user_id = (select auth.uid()));
create policy "feedback: envoyer le sien" on public.feedback
  for insert to authenticated with check (user_id = (select auth.uid()));
