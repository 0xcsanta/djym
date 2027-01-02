-- Un exercice perso ne peut être utilisé que par son propriétaire.
--
-- La clé étrangère vérifie que l'exercice existe, pas à qui il est : en passant directement par l'API, un compte
-- pouvait citer l'exercice perso d'un autre (s'il connaissait son identifiant), ce qui bloquait ensuite la
-- suppression de cet exercice et du compte de son propriétaire.

create function private.enforce_exercise_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.exercises e
    where e.id = new.exercise_id and (e.owner_id is null or e.owner_id = new.user_id)
  ) then
    raise exception 'exercise_not_found' using errcode = '23503';
  end if;
  return new;
end;
$$;

revoke execute on function private.enforce_exercise_owner() from public, anon, authenticated;

create trigger routine_exercises_owner
  before insert or update of exercise_id, user_id on public.routine_exercises
  for each row execute function private.enforce_exercise_owner();

create trigger workout_exercises_owner
  before insert or update of exercise_id, user_id on public.workout_exercises
  for each row execute function private.enforce_exercise_owner();
