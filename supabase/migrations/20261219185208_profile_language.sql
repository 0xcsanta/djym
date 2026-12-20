-- Le profil reprend la langue envoyée à l'inscription (options.data.language), français par défaut
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, language)
  values (
    new.id,
    case when new.raw_user_meta_data ->> 'language' = 'en' then 'en' else 'fr' end
  );
  return new;
end;
$$;

revoke execute on function private.handle_new_user() from public, anon, authenticated;
