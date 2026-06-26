import { useState } from 'react';
import { Button, Field, TextInput, Panel } from '@/components/ui';
import { PixelIcon } from '@/pixel/PixelIcon';
import { getSupabase } from '@/lib/supabase';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  async function send() {
    const supa = getSupabase();
    if (!supa || !email.trim()) return;
    setLoading(true);
    setErr('');
    const { error } = await supa.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    setLoading(false);
    if (error) setErr(error.message);
    else setSent(true);
  }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-5 px-6 py-10 pad-safe-top pad-safe-bottom">
      <div className="flex flex-col items-center text-center">
        <div className="animate-bob">
          <PixelIcon name="sword" size={60} />
        </div>
        <h1 className="mt-3 font-display text-lg text-gold text-shadow-pixel">Realm of Resolve</h1>
        <p className="mt-2 font-body text-xl text-parchment/70">Sign in to sync your saga across devices.</p>
      </div>

      {sent ? (
        <Panel parchment className="text-center">
          <p className="font-display text-[11px] text-wood-dark">Check your email</p>
          <p className="mt-2 font-body text-lg text-ink/80">
            We sent a magic sign-in link to <b>{email}</b>. Open it on this device.
          </p>
          <Button variant="ghost" className="mt-4" onClick={() => setSent(false)}>
            Use a different email
          </Button>
        </Panel>
      ) : (
        <div className="space-y-3">
          <Field label="Email">
            <TextInput
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </Field>
          {err && <p className="font-body text-base text-hp">{err}</p>}
          <Button variant="gold" full disabled={loading || !email.trim()} onClick={() => void send()}>
            {loading ? 'Sending…' : 'Send magic link'}
          </Button>
          <p className="text-center font-body text-base text-parchment/45">
            No password needed — we email you a one-tap link.
          </p>
        </div>
      )}
    </div>
  );
}
