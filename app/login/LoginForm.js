'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { requestSignInLink } from './actions';

const TURNSTILE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

function safeNext(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/studio';
}

const LINK_ERRORS = {
  link: 'That sign-in link expired or was already used. Please request a new one.',
  suspended: 'This account is paused. Please contact support.',
  closed: 'New sign-ups are paused right now. Please try again later.',
};

// Cloudflare's free "I am human" check. Only shown when a site key is set.
function Turnstile() {
  const box = useRef(null);
  useEffect(() => {
    if (!TURNSTILE_KEY || !box.current) return;
    const render = () => window.turnstile?.render(box.current, { sitekey: TURNSTILE_KEY, theme: 'dark' });
    if (window.turnstile) {
      render();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = render;
    document.head.appendChild(script);
  }, []);
  if (!TURNSTILE_KEY) return null;
  return <div ref={box} className="min-h-[65px]" />;
}

export default function LoginForm() {
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const linkError = LINK_ERRORS[params.get('error')] || '';
  const [state, action, pending] = useActionState(requestSignInLink, null);
  const [googleError, setGoogleError] = useState('');

  async function signInWithGoogle() {
    const { error } = await createClient().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) setGoogleError(error.message);
  }

  const message = state?.message || googleError || linkError;
  const isError = state ? !state.ok : Boolean(googleError || linkError);

  return (
    <main className="min-h-screen bg-[#050505] text-white flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-[#0a0a0a] border border-white/10 rounded-xl p-8 shadow-2xl">
        <h1 className="text-xl font-bold mb-1">Welcome to ThirdIdea</h1>
        <p className="text-white/50 text-sm mb-6">Sign in or create an account. New accounts get free credits to start.</p>

        <button
          type="button"
          onClick={signInWithGoogle}
          className="w-full h-11 rounded-md bg-white text-black font-semibold text-sm hover:bg-white/90 transition-colors"
        >
          Continue with Google
        </button>

        <div className="flex items-center gap-3 my-5 text-white/30 text-xs">
          <span className="flex-1 h-px bg-white/10" />or<span className="flex-1 h-px bg-white/10" />
        </div>

        <form action={action} className="space-y-3">
          <input type="hidden" name="next" value={next} />
          <label className="block text-xs font-semibold text-white/60" htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            className="w-full h-11 rounded-md bg-white/5 border border-white/10 px-3 text-sm outline-none focus:border-[#22d3ee]"
          />
          <Turnstile />
          <button
            type="submit"
            disabled={pending}
            className="w-full h-11 rounded-md bg-[#22d3ee] text-black font-semibold text-sm hover:bg-[#22d3ee]/90 disabled:opacity-60 transition-colors"
          >
            {pending ? 'Sending…' : 'Email me a sign-in link'}
          </button>
        </form>

        {message && (
          <p role={isError ? 'alert' : 'status'} className={`mt-4 text-sm ${isError ? 'text-red-400' : 'text-white/70'}`}>{message}</p>
        )}

        <p className="mt-6 text-xs text-white/30">
          By continuing you agree to our <a href="/terms" className="underline">Terms</a> and <a href="/privacy" className="underline">Privacy Policy</a>.
        </p>
      </div>
    </main>
  );
}
