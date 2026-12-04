'use server';

import { headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSettings } from '@/lib/settings';
import { clientIp, hashIp, isDisposableEmail, isValidEmail, rateLimit } from '@/lib/security';

function safeNext(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/studio';
}

// Sends the email sign-in link from the server, after our checks.
export async function requestSignInLink(_previous, formData) {
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const next = safeNext(String(formData.get('next') || ''));
  const captchaToken = String(formData.get('cf-turnstile-response') || '') || undefined;

  if (!isValidEmail(email)) return { ok: false, message: 'Please enter a valid email address.' };
  if (isDisposableEmail(email)) return { ok: false, message: 'Please use a permanent email address. Temporary inboxes are not accepted.' };

  const h = await headers();
  const ipKey = hashIp(clientIp(h));
  const [ipOk, emailOk] = await Promise.all([
    rateLimit(`login-ip:${ipKey}`, 600, 8),
    rateLimit(`login-email:${email}`, 600, 4),
  ]);
  if (!ipOk || !emailOk) return { ok: false, message: 'Too many sign-in attempts. Please wait 10 minutes and try again.' };

  const settings = await getSettings();
  let existing = true;
  if (settings.signups_open === false) {
    const { data } = await createAdminClient().from('profiles').select('id').ilike('email', email).maybeSingle();
    existing = Boolean(data);
    if (!existing) return { ok: false, message: 'New sign-ups are paused right now. Please try again later.' };
  }

  const origin = process.env.NEXT_PUBLIC_SITE_URL && process.env.VERCEL_ENV === 'production'
    ? process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')
    : `${h.get('x-forwarded-proto') || 'https'}://${h.get('x-forwarded-host') || h.get('host')}`;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      captchaToken,
      shouldCreateUser: settings.signups_open !== false,
    },
  });
  if (error) {
    const text = /captcha/i.test(error.message) ? 'Please complete the "I am human" check and try again.' : error.message;
    return { ok: false, message: text };
  }
  return { ok: true, message: `We sent a sign-in link to ${email}. Open it on this device.` };
}
