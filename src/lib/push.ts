/**
 * Notifications web push (rappel des compléments, bilan du lundi).
 * Sur iPhone, elles ne marchent que dans l'app installée sur l'écran d'accueil (iOS 16.4 ou plus).
 * La notification elle-même est affichée par le service worker (public/push-sw.js).
 */
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

export type PushSupport = 'ok' | 'install' | 'unsupported' | 'denied';

const FN = 'push-reminders';

function isIos() {
  return typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandalone() {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches;
}

export function pushSupport(): PushSupport {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return 'unsupported';
  const hasApi = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (isIos() && !isStandalone()) return 'install';
  if (!hasApi) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  return 'ok';
}

function keyBytes(b64url: string): Uint8Array<ArrayBuffer> {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64url.length % 4)) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  const existing = await navigator.serviceWorker.getRegistration();
  if (existing) return navigator.serviceWorker.ready;
  return null;
}

/** Abonnement de ce navigateur, s'il existe. */
export async function currentSubscription(): Promise<PushSubscription | null> {
  if (pushSupport() !== 'ok') return null;
  const reg = await registration();
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/**
 * Demande l'autorisation (à appeler après un appui de l'utilisateur), abonne ce navigateur
 * et l'enregistre pour le compte connecté.
 */
export async function enablePush(): Promise<'ok' | 'denied' | 'error'> {
  if (pushSupport() !== 'ok') return 'error';
  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return 'denied';
    const reg = await registration();
    if (!reg) return 'error';
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const { data, error } = await supabase.functions.invoke<{ key: string }>(`${FN}?op=key`, { method: 'GET' });
      if (error || !data?.key) return 'error';
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(data.key) });
    }
    const { error } = await supabase.rpc('save_push_subscription', { p_endpoint: sub.endpoint });
    return error ? 'error' : 'ok';
  } catch {
    return 'error';
  }
}

/** Désabonne ce navigateur. */
export async function disablePush(): Promise<void> {
  const sub = await currentSubscription().catch(() => null);
  if (!sub) return;
  await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe().catch(() => false);
}

/** Envoie une notification de test vers les appareils du compte. Renvoie le nombre d'envois réussis. */
export async function testPush(): Promise<number> {
  const { data, error } = await supabase.functions.invoke<{ sent: number }>(FN, { method: 'POST', body: { op: 'test' } });
  if (error || !data) return 0;
  return data.sent;
}
