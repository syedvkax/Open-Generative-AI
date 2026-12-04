import 'server-only';
import { unstable_cache, revalidateTag } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';

// Settings the admin can change without touching code. Anything missing
// from the site_settings table uses these defaults.
export const SETTING_DEFAULTS = {
  signup_credits: 30,                 // free credits for each new account
  signups_open: true,                 // false = only existing users can sign in
  maintenance: false,                 // true = generations paused, banner shown
  maintenance_message: 'We are doing some quick maintenance. Generations are paused for a few minutes.',
  announcement: '',                   // custom text for the top bar (empty = default messages)
  disabled_studios: [],               // e.g. ['cinema', 'clipping']
  friend_referrer_credits: 200,
  new_customer_bonus_credits: 100,
  daily_credit_cap: 5000,             // max credits one account can spend per UTC day
  generations_per_minute: 20,         // per account
  max_free_accounts_per_ip: 2,        // more sign-ups from one network in 24h get no free credits
  banned_words: [],                   // extra words refused in prompts
  cover_budget_usd: 10,               // spend limit for generating website covers
  cover_spent_usd: 0,
  support_email: '',
};

// Admin form fields: label, type and limits for each editable setting.
export const SETTING_FIELDS = [
  { key: 'announcement', label: 'Announcement bar text (empty = default messages)', type: 'text', max: 200 },
  { key: 'signup_credits', label: 'Free credits for new accounts', type: 'int', min: 0, max: 1000 },
  { key: 'signups_open', label: 'New sign-ups allowed', type: 'bool' },
  { key: 'maintenance', label: 'Maintenance mode (pause all generations)', type: 'bool' },
  { key: 'maintenance_message', label: 'Maintenance message', type: 'text', max: 300 },
  { key: 'disabled_studios', label: 'Hidden studios (comma separated: image, video, audio, lipsync, cinema, marketing, clipping, layers, motion-control)', type: 'list', max: 20 },
  { key: 'friend_referrer_credits', label: 'Invite reward: credits to the inviter', type: 'int', min: 0, max: 5000 },
  { key: 'new_customer_bonus_credits', label: 'Invite reward: bonus credits to the new customer', type: 'int', min: 0, max: 5000 },
  { key: 'daily_credit_cap', label: 'Daily spending cap per account (credits)', type: 'int', min: 100, max: 1000000 },
  { key: 'generations_per_minute', label: 'Generations per minute per account', type: 'int', min: 1, max: 600 },
  { key: 'max_free_accounts_per_ip', label: 'Free-credit sign-ups per network per day', type: 'int', min: 1, max: 100 },
  { key: 'banned_words', label: 'Extra banned words in prompts (comma separated)', type: 'list', max: 500 },
  { key: 'cover_budget_usd', label: 'Budget for generating website covers (USD)', type: 'number', min: 0, max: 500 },
  { key: 'support_email', label: 'Support email shown to users', type: 'text', max: 120 },
];

async function loadSettings() {
  try {
    const { data, error } = await createAdminClient().from('site_settings').select('key, value');
    if (error) return {};
    return Object.fromEntries((data || []).map((row) => [row.key, row.value]));
  } catch {
    return {};
  }
}

const cachedSettings = unstable_cache(loadSettings, ['site-settings'], { tags: ['settings'], revalidate: 60 });

export async function getSettings() {
  const stored = await cachedSettings();
  return { ...SETTING_DEFAULTS, ...stored };
}

export async function getSetting(key) {
  return (await getSettings())[key];
}

// Turns a submitted form value into the stored value, or throws.
export function parseSettingValue(field, raw) {
  const text = String(raw ?? '').trim();
  switch (field.type) {
    case 'bool':
      return raw === 'on' || raw === 'true' || raw === true;
    case 'int': {
      const n = Number.parseInt(text, 10);
      if (!Number.isFinite(n) || n < field.min || n > field.max) throw new Error(`${field.label}: enter a whole number from ${field.min} to ${field.max}.`);
      return n;
    }
    case 'number': {
      const n = Number(text);
      if (!Number.isFinite(n) || n < field.min || n > field.max) throw new Error(`${field.label}: enter a number from ${field.min} to ${field.max}.`);
      return Math.round(n * 100) / 100;
    }
    case 'list':
      return text.split(',').map((v) => v.trim().toLowerCase()).filter(Boolean).slice(0, field.max);
    default:
      if (text.length > field.max) throw new Error(`${field.label}: at most ${field.max} characters.`);
      return text;
  }
}

export async function saveSetting(key, value, adminEmail) {
  const { error } = await createAdminClient()
    .from('site_settings')
    .upsert({ key, value, updated_by: adminEmail || null, updated_at: new Date().toISOString() });
  if (error) throw error;
  revalidateTag('settings');
}
