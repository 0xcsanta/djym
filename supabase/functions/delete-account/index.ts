// Suppression de compte (RGPD, et obligatoire pour l'App Store).
// Seule la personne connectée peut supprimer son propre compte : l'identité vient de son jeton,
// jamais d'un paramètre envoyé par l'app. Toutes ses données (séances, routines, mensurations,
// exercices perso, profil) partent avec le compte grâce aux « on delete cascade » du schéma.
// Les fichiers (photo de profil) ne sont pas liés au compte en base : on les efface d'abord.
// La clé admin (service role) n'existe que côté serveur, dans les variables de la fonction.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'unauthorized' }, 401);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return json({ error: 'unauthorized' }, 401);

  const uid = data.user.id;
  const avatars = admin.storage.from('avatars');
  const { data: files, error: listError } = await avatars.list(uid, { limit: 1000 });
  if (listError) {
    console.error('delete-account list failed', listError.message);
    return json({ error: 'delete_failed' }, 500);
  }
  if (files.length) {
    const { error: rmError } = await avatars.remove(files.map((f) => `${uid}/${f.name}`));
    if (rmError) {
      console.error('delete-account storage failed', rmError.message);
      return json({ error: 'delete_failed' }, 500);
    }
  }

  const { error: delError } = await admin.auth.admin.deleteUser(uid);
  if (delError) {
    console.error('delete-account failed', delError.message);
    return json({ error: 'delete_failed' }, 500);
  }
  return json({ ok: true });
});
