'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

function safeNext(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/studio';
}

export default function LoginForm() {
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const linkError = params.get('error') === 'link';

  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error
  const [message, setMessage] = useState(linkError ? 'That sign-in link expired or was already used. Please request a new one.' : '');

  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function sendLink(event) {
    event.preventDefault();
    if (!email.trim()) return;
    setStatus('sending');
    setMessage('');
    const { error } = await createClient().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo() },
    });
    if (error) {
      setStatus('error');
      setMessage(error.message);
    } else {
      setStatus('sent');
      setMessage(`We sent a sign-in link to ${email.trim()}. Open it on this device.`);
    }
  }

  async function signInWithGoogle() {
    const { error } = await createClient().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: redirectTo() },
    });
    if (error) {
      setStatus('error');
      setMessage(error.message);
    }
  }

  return (
    <main className="min-h-screen bg-[#050505] text-white flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-[#0a0a0a] border border-white/10 rounded-xl p-8 shadow-2xl">
        <h1 className="text-xl font-bold mb-1">Welcome to ThirdIdea</h1>
        <p className="text-white/50 text-sm mb-6">Sign in or create an account. New accounts get 30 free credits.</p>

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

        <form onSubmit={sendLink} className="space-y-3">
          <label className="block text-xs font-semibold text-white/60" htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full h-11 rounded-md bg-white/5 border border-white/10 px-3 text-sm outline-none focus:border-[#22d3ee]"
          />
          <button
            type="submit"
            disabled={status === 'sending'}
            className="w-full h-11 rounded-md bg-[#22d3ee] text-black font-semibold text-sm hover:bg-[#22d3ee]/90 disabled:opacity-60 transition-colors"
          >
            {status === 'sending' ? 'Sending…' : 'Email me a sign-in link'}
          </button>
        </form>

        {message && (
          <p className={`mt-4 text-sm ${status === 'error' || linkError ? 'text-red-400' : 'text-white/70'}`}>{message}</p>
        )}

        <p className="mt-6 text-xs text-white/30">
          By continuing you agree to our <a href="/terms" className="underline">Terms</a> and <a href="/privacy" className="underline">Privacy Policy</a>.
        </p>
      </div>
    </main>
  );
}
