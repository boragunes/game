import { useState } from 'react';
import { Button, Field, TextInput, Panel } from '@/components/ui';
import { PixelIcon } from '@/pixel/PixelIcon';
import { getSupabase } from '@/lib/supabase';

// Owner passcode backdoor (single-user convenience).
const OWNER_PASSCODE = '195158';
const OWNER_EMAIL = 'owner@realm-of-resolve.app';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);

  async function ownerLogin() {
    const supa = getSupabase();
    const pw = import.meta.env.VITE_OWNER_PASSWORD;
    if (!supa || !pw) {
      setErr('Owner login is not configured.');
      return;
    }
    setLoading(true);
    setErr('');
    let res = await supa.auth.signInWithPassword({ email: OWNER_EMAIL, password: pw });
    if (res.error) {
      // First time: create the dedicated account, then sign in.
      const up = await supa.auth.signUp({ email: OWNER_EMAIL, password: pw });
      if (up.error) {
        setLoading(false);
        setErr(up.error.message);
        return;
      }
      if (!up.data.session) {
        res = await supa.auth.signInWithPassword({ email: OWNER_EMAIL, password: pw });
        if (res.error) {
          setLoading(false);
          setErr('Turn off "Confirm email" in Supabase, then enter the passcode again.');
          return;
        }
      }
    }
    setLoading(false);
    // success → AuthGate's auth listener swaps to the app (new account → onboarding)
  }

  async function send() {
    if (email.trim() === OWNER_PASSCODE) {
      void ownerLogin();
      return;
    }
    const supa = getSupabase();
    if (!supa || !email.trim()) return;
    setLoading(true);
    setErr('');
    const { error } = await supa.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin, shouldCreateUser: true },
    });
    setLoading(false);
    if (error) setErr(error.message);
    else setSent(true);
  }

  async function verify() {
    const supa = getSupabase();
    if (!supa || !code.trim()) return;
    setVerifying(true);
    setErr('');
    const { error } = await supa.auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: 'email',
    });
    setVerifying(false);
    if (error) setErr(error.message);
    // success → AuthGate's auth listener swaps to the app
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

      {!sent ? (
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
            {loading ? 'Sending…' : 'Send sign-in code'}
          </Button>
          <p className="text-center font-body text-base text-parchment/45">
            We email you a one-time code (and a tap link).
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <Panel parchment className="text-center">
            <p className="font-display text-[11px] text-wood-dark">Check your email</p>
            <p className="mt-2 font-body text-lg text-ink/80">
              Sent to <b>{email}</b>. On a phone, enter the 6-digit code below (most reliable for the home-screen app).
            </p>
          </Panel>

          <Field label="6-digit code">
            <TextInput
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              className="text-center tracking-[0.4em]"
            />
          </Field>
          {err && <p className="font-body text-base text-hp">{err}</p>}
          <Button variant="gold" full disabled={verifying || code.length < 6} onClick={() => void verify()}>
            {verifying ? 'Verifying…' : 'Verify code'}
          </Button>

          <div className="flex items-center justify-between">
            <button onClick={() => { setSent(false); setCode(''); setErr(''); }} className="font-body text-base text-parchment/50 underline">
              Use a different email
            </button>
            <button onClick={() => void send()} className="font-body text-base text-gold underline">
              Resend
            </button>
          </div>
          <p className="text-center font-body text-sm text-parchment/40">
            (Tapping the email link also works in Safari — but the code is best for the installed app.)
          </p>
        </div>
      )}
    </div>
  );
}
