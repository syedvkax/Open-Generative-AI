import 'server-only';
import { createHash } from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';

// The visitor's IP from Vercel's headers.
export function clientIp(headers) {
  const forwarded = headers.get('x-forwarded-for') || '';
  return (forwarded.split(',')[0] || headers.get('x-real-ip') || '').trim() || 'unknown';
}

// IPs are stored only as a salted hash, never in plain form.
export function hashIp(ip) {
  const salt = process.env.IP_HASH_SALT || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || 'thirdidea';
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

// True when allowed. Fails open if the database is unreachable, so a
// database hiccup doesn't lock everyone out.
export async function rateLimit(key, windowSeconds, max) {
  try {
    const { data, error } = await createAdminClient().rpc('hit_rate_limit', {
      p_key: key,
      p_window_seconds: windowSeconds,
      p_max: max,
    });
    if (error) return true;
    return data !== false;
  } catch {
    return true;
  }
}

// Throwaway-inbox services commonly used to farm free credits.
const DISPOSABLE = new Set([
  '10minutemail.com', '10minutemail.net', '20minutemail.com', '33mail.com', 'anonaddy.me', 'burnermail.io',
  'byom.de', 'discard.email', 'dispostable.com', 'dropmail.me', 'emailondeck.com', 'emailfake.com',
  'fakeinbox.com', 'fakemail.net', 'getairmail.com', 'getnada.com', 'guerrillamail.biz', 'guerrillamail.com',
  'guerrillamail.de', 'guerrillamail.info', 'guerrillamail.net', 'guerrillamail.org', 'guerrillamailblock.com',
  'harakirimail.com', 'inboxbear.com', 'inboxkitten.com', 'incognitomail.org', 'jetable.org', 'mail.tm',
  'mail7.io', 'mailcatch.com', 'maildrop.cc', 'mailinator.com', 'mailinator.net', 'mailnesia.com', 'mailnull.com',
  'mailpoof.com', 'mailsac.com', 'mintemail.com', 'moakt.com', 'mohmal.com', 'mvrht.com', 'mytemp.email',
  'nada.email', 'sharklasers.com', 'spam4.me', 'spamgourmet.com', 'spambox.us', 'temp-mail.io', 'temp-mail.org',
  'tempail.com', 'tempinbox.com', 'tempmail.com', 'tempmail.dev', 'tempmail.net', 'tempmail.plus', 'tempmailo.com',
  'tempr.email', 'throwawaymail.com', 'tmail.ws', 'tmpmail.net', 'tmpmail.org', 'trashmail.com', 'trashmail.de',
  'trashmail.net', 'wegwerfmail.de', 'yopmail.com', 'yopmail.fr', 'yopmail.net', 'emailtemp.org', 'cuvox.de',
  'armyspy.com', 'dayrep.com', 'einrot.com', 'fleckens.hu', 'gustr.com', 'jourrapide.com', 'rhyta.com',
  'superrito.com', 'teleworm.us', 'spamdecoy.net', 'mailforspam.com', 'mail-temp.com', 'luxusmail.org',
  'linshiyouxiang.net', 'bccto.me', 'chacuo.net', '1secmail.com', '1secmail.net', '1secmail.org', 'esiix.com',
  'wwjmp.com', 'xojxe.com', 'yoggm.com', 'kzccv.com', 'qiott.com', 'vjuum.com', 'laafd.com', 'txcct.com',
]);

export function emailDomain(email) {
  return String(email || '').toLowerCase().trim().split('@')[1] || '';
}

export function isDisposableEmail(email) {
  const domain = emailDomain(email);
  if (!domain) return false;
  if (DISPOSABLE.has(domain)) return true;
  // Sub-domains of known services (e.g. abc.mailinator.com).
  return [...DISPOSABLE].some((d) => domain.endsWith(`.${d}`));
}

export function isValidEmail(email) {
  return /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(String(email || '').trim());
}
