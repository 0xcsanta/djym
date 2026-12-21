-- Journal alimentaire : suppression d'une ligne par son auteur, et effacement du journal
-- au retrait du consentement santé. (Appliquée séparément : demande une confirmation.)

grant delete on public.meal_entries to authenticated;

create policy "meal_entries: supprimer les siens" on public.meal_entries
  for delete to authenticated using (user_id = (select auth.uid()));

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
  update public.profiles
  set health_consent_at = null, reminders_enabled = false
  where id = (select auth.uid());
end;
$$;
