-- Index couvrant les clés étrangères composites (signalés par le conseiller de performance)
drop index public.routines_folder_id_idx;
create index routines_folder_id_user_id_idx on public.routines (folder_id, user_id);

drop index public.workouts_routine_id_idx;
create index workouts_routine_id_user_id_idx on public.workouts (routine_id, user_id);
