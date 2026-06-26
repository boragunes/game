/**
 * Vercel Cron function — sends the daily "log your day" push reminder.
 *
 * Activates once these env vars are set in the Vercel project (see task 10):
 *   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:you@example.com)
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 * Until then it safely no-ops. Schedule is defined in vercel.json (daily).
 *
 * This file lives outside /src and is built by Vercel, not Vite/tsc.
 */
import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';

type Req = { headers: Record<string, string | undefined> };
type Res = {
  status: (code: number) => Res;
  json: (body: unknown) => void;
};

export default async function handler(req: Req, res: Res) {
  const {
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY,
    VAPID_SUBJECT,
    SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
    CRON_SECRET,
  } = process.env as Record<string, string | undefined>;

  // Optional shared-secret guard (Vercel Cron can send Authorization: Bearer <CRON_SECRET>).
  if (CRON_SECRET) {
    const auth = req.headers['authorization'] || req.headers['Authorization'];
    if (auth !== `Bearer ${CRON_SECRET}`) {
      return res.status(401).json({ error: 'unauthorized' });
    }
  }

  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    return res.status(200).json({ skipped: 'missing VAPID keys' });
  }
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(200).json({ skipped: 'missing Supabase config' });
  }

  webpush.setVapidDetails(VAPID_SUBJECT || 'mailto:hello@example.com', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  const supa = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const { data: subs, error } = await supa.from('push_subscriptions').select('endpoint, p256dh, auth');
  if (error) return res.status(500).json({ error: error.message });

  const payload = JSON.stringify({
    title: 'Realm of Resolve',
    body: 'Your hero awaits — log your day and keep the streak alive! ⚔️',
    url: '/',
    tag: 'rr-daily',
  });

  let sent = 0;
  let removed = 0;
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        payload,
      );
      sent++;
    } catch (e: unknown) {
      const code = (e as { statusCode?: number })?.statusCode;
      if (code === 404 || code === 410) {
        await supa.from('push_subscriptions').delete().eq('endpoint', s.endpoint);
        removed++;
      }
    }
  }

  return res.status(200).json({ sent, removed });
}
