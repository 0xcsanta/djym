-- Groupes musculaires plus fins, pour des rapports de répartition plus précis
alter type public.muscle_group add value if not exists 'lats' after 'back';
alter type public.muscle_group add value if not exists 'traps' after 'lats';
alter type public.muscle_group add value if not exists 'lower_back' after 'traps';
alter type public.muscle_group add value if not exists 'adductors' after 'glutes';
alter type public.muscle_group add value if not exists 'abductors' after 'adductors';
alter type public.muscle_group add value if not exists 'neck' after 'calves';
