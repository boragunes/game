// Web Push client. Fully functional once a VAPID public key + server sender
// exist (wired at deploy, task 10). Degrades gracefully when run locally.

import { getSupabase } from './supabase';

const VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY;
const SUB_KEY = 'rr-push-sub';

export function pushSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    typeof window !== 'undefined' &&
    'PushManager' in window &&
    'Notification' in window
  );
}

function urlBase64ToUint8Array(base64String: string): BufferSource {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const arr = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

export interface EnableResult {
  ok: boolean;
  reason?: 'unsupported' | 'denied' | 'no-vapid' | 'error';
  message: string;
}

export async function enablePush(): Promise<EnableResult> {
  if (!pushSupported()) {
    return { ok: false, reason: 'unsupported', message: 'Notifications need iOS 16.4+ and “Add to Home Screen”.' };
  }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') {
    return { ok: false, reason: 'denied', message: 'Notification permission was denied.' };
  }
  if (!VAPID) {
    // Permission granted but no server keys yet (local build).
    return { ok: true, reason: 'no-vapid', message: 'Notifications allowed. Scheduled reminders activate after cloud setup.' };
  }
  try {
    const reg = await navigator.serviceWorker.ready;
    const existing = await reg.pushManager.getSubscription();
    const sub =
      existing ??
      (await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID),
      }));
    const json = sub.toJSON();
    localStorage.setItem(SUB_KEY, JSON.stringify(json));

    // In cloud mode, store the subscription so the server cron can reach it.
    const supa = getSupabase();
    if (supa && json.endpoint) {
      const { data } = await supa.auth.getUser();
      const uid = data.user?.id;
      if (uid) {
        await supa
          .from('push_subscriptions')
          .upsert(
            { user_id: uid, endpoint: json.endpoint, p256dh: json.keys?.p256dh, auth: json.keys?.auth },
            { onConflict: 'endpoint' },
          );
      }
    }
    return { ok: true, message: 'Reminders enabled!' };
  } catch {
    return { ok: false, reason: 'error', message: 'Could not subscribe to notifications.' };
  }
}

export async function sendTestNotification(): Promise<void> {
  if (!pushSupported() || Notification.permission !== 'granted') return;
  const reg = await navigator.serviceWorker.ready;
  await reg.showNotification('Realm of Resolve', {
    body: 'Notifications are working!',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
  });
}

export function getStoredSubscription(): unknown | null {
  try {
    const raw = localStorage.getItem(SUB_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
