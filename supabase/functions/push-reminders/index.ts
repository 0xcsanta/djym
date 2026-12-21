// Notifications web push de djym (rappel des compléments).
//
// GET  ?op=key        -> clé publique VAPID (crée la paire de clés au premier appel)
// POST {op: "test"}   -> notification de test vers les appareils de la personne connectée (jeton requis)
// POST {op: "cron"}   -> rappels du moment, appelé toutes les 15 min par pg_cron (en-tête x-cron-secret)
//
// Les notifications partent sans contenu : le service worker de l'app affiche un texte fixe.
// Pas de chiffrement de contenu à gérer, et rien de personnel ne transite par Apple ou Google.
// Les clés privées restent dans la base (table push_keys, lisible seulement par le serveur).
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const textB64url = (s: string) => b64url(new TextEncoder().encode(s));

type Keys = { publicKey: string; privateKey: CryptoKey };

async function loadKeys(): Promise<Keys | null> {
  const { data, error } = await admin.from('push_keys').select('vapid_public, vapid_private_jwk').eq('id', 1).single();
  if (error || !data) return null;
  let pub: string | null = data.vapid_public;
  let jwk: JsonWebKey | null = data.vapid_private_jwk;
  if (!pub || !jwk) {
    const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
      'sign',
      'verify',
    ])) as CryptoKeyPair;
    const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
    const newPub = b64url(raw);
    const newJwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
    // une seule création, même si deux appels arrivent en même temps
    await admin.from('push_keys').update({ vapid_public: newPub, vapid_private_jwk: newJwk }).eq('id', 1).is('vapid_public', null);
    const again = await admin.from('push_keys').select('vapid_public, vapid_private_jwk').eq('id', 1).single();
    if (again.error || !again.data?.vapid_public) return null;
    pub = again.data.vapid_public;
    jwk = again.data.vapid_private_jwk;
  }
  const privateKey = await crypto.subtle.importKey('jwk', jwk!, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return { publicKey: pub!, privateKey };
}

async function vapidJwt(audience: string, key: CryptoKey): Promise<string> {
  const header = textB64url(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const payload = textB64url(
    JSON.stringify({ aud: audience, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://djym.app' }),
  );
  const data = new TextEncoder().encode(`${header}.${payload}`);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, data));
  return `${header}.${payload}.${b64url(sig)}`;
}

/** Envoie une notification vide. Renvoie false si l'abonnement n'existe plus (à supprimer). */
async function sendPush(endpoint: string, keys: Keys): Promise<'ok' | 'gone' | 'error'> {
  const audience = new URL(endpoint).origin;
  const jwt = await vapidJwt(audience, keys.privateKey);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `vapid t=${jwt}, k=${keys.publicKey}`,
        TTL: '10800',
        Urgency: 'normal',
      },
      body: new Uint8Array(0),
    });
    await res.body?.cancel();
    if (res.status === 404 || res.status === 410) return 'gone';
    if (!res.ok) {
      console.error('push failed', res.status, audience);
      return 'error';
    }
    return 'ok';
  } catch (e) {
    console.error('push error', audience, (e as Error).message);
    return 'error';
  }
}

async function deliver(endpoints: string[], keys: Keys) {
  let sent = 0;
  const gone: string[] = [];
  for (const endpoint of endpoints) {
    const r = await sendPush(endpoint, keys);
    if (r === 'ok') sent += 1;
    if (r === 'gone') gone.push(endpoint);
  }
  if (gone.length) await admin.from('push_subscriptions').delete().in('endpoint', gone);
  return sent;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const url = new URL(req.url);

  if (req.method === 'GET' && url.searchParams.get('op') === 'key') {
    const keys = await loadKeys();
    if (!keys) return json({ error: 'keys_unavailable' }, 500);
    return json({ key: keys.publicKey });
  }

  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  const body = await req.json().catch(() => ({}));

  if (body?.op === 'cron') {
    const secret = req.headers.get('x-cron-secret');
    const { data } = await admin.from('push_keys').select('cron_secret').eq('id', 1).single();
    if (!secret || !data || secret !== data.cron_secret) return json({ error: 'unauthorized' }, 401);
    const { data: due, error } = await admin.rpc('claim_supplement_reminders');
    if (error) {
      console.error('claim failed', error.message);
      return json({ error: 'claim_failed' }, 500);
    }
    const rows = (due ?? []) as { endpoint: string }[];
    if (!rows.length) return json({ sent: 0 });
    const keys = await loadKeys();
    if (!keys) return json({ error: 'keys_unavailable' }, 500);
    return json({ sent: await deliver(rows.map((r) => r.endpoint), keys) });
  }

  if (body?.op === 'test') {
    const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
    if (!token) return json({ error: 'unauthorized' }, 401);
    const { data: user, error } = await admin.auth.getUser(token);
    if (error || !user.user) return json({ error: 'unauthorized' }, 401);
    const { data: subs } = await admin.from('push_subscriptions').select('endpoint').eq('user_id', user.user.id).limit(10);
    const keys = await loadKeys();
    if (!keys) return json({ error: 'keys_unavailable' }, 500);
    return json({ sent: await deliver((subs ?? []).map((s) => s.endpoint), keys) });
  }

  return json({ error: 'bad_request' }, 400);
});
