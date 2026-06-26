import { useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isCloud } from '@/data/repo';
import { getSupabase } from '@/lib/supabase';
import { PixelIcon } from '@/pixel/PixelIcon';
import SignIn from '@/screens/SignIn';

function Loading() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3">
      <div className="animate-bob">
        <PixelIcon name="sword" size={52} />
      </div>
      <p className="font-display text-[10px] uppercase tracking-widest text-parchment/60">Loading…</p>
    </div>
  );
}

/** In cloud mode, requires a signed-in session. In local mode, a no-op. */
export function AuthGate({ children }: { children: ReactNode }) {
  const cloud = isCloud();
  const [session, setSession] = useState<Session | null | undefined>(cloud ? undefined : null);

  useEffect(() => {
    if (!cloud) return;
    const supa = getSupabase();
    if (!supa) return;
    void supa.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supa.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, [cloud]);

  if (!cloud) return <>{children}</>;
  if (session === undefined) return <Loading />;
  if (!session) return <SignIn />;
  return <>{children}</>;
}
