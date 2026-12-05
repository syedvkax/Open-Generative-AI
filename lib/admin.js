import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser, createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

// Who can use /admin:
//   - emails in ADMIN_EMAILS (comma-separated env var) are owners, always;
//   - owners can add more admins in /admin/team with a role:
//       owner   — everything, including team and settings
//       finance — money, affiliates, payouts, promo codes
//       support — users, moderation, covers, models
// Pages declare which roles may open them.

export const ROLES = ['owner', 'finance', 'support'];

function envOwners() {
  return String(process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

// Kept for older code: true for env-listed owners only.
export function isAdmin(user) {
  const email = String(user?.email || '').toLowerCase();
  return Boolean(email) && envOwners().includes(email);
}

export async function getAdminRole(user) {
  const email = String(user?.email || '').toLowerCase();
  if (!email) return null;
  if (envOwners().includes(email)) return 'owner';
  try {
    const { data } = await createAdminClient().from('admin_users').select('role').eq('email', email).maybeSingle();
    return data?.role || null;
  } catch {
    return null;
  }
}

// Two-factor: if the admin has an authenticator app set up, the session must
// have passed it. With ADMIN_MFA_REQUIRED=1, admins without one are sent to
// set it up first.
async function mfaState() {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    return { current: data?.currentLevel, next: data?.nextLevel };
  } catch {
    return { current: null, next: null };
  }
}

// For admin pages. Returns { user, role } or 404s / redirects.
// Anyone who isn't a signed-in admin gets "page not found", so the admin
// area doesn't reveal that it exists or invite sign-ups. Admins sign in on
// the normal /login page first, then open /admin.
export async function requireAdminPage(allowed = ROLES, nextPath = '/admin') {
  const user = await getCurrentUser();
  if (!user) notFound();
  const role = await getAdminRole(user);
  if (!role || !allowed.includes(role)) notFound();

  const mfa = await mfaState();
  if (mfa.next === 'aal2' && mfa.current !== 'aal2') redirect(`/account/security?verify=1&next=${encodeURIComponent(nextPath)}`);
  if (process.env.ADMIN_MFA_REQUIRED === '1' && mfa.next !== 'aal2') redirect(`/account/security?setup=1&next=${encodeURIComponent(nextPath)}`);
  return { user, role, mfaOn: mfa.next === 'aal2' };
}

// For admin server actions. Throws instead of redirecting.
export async function requireAdminAction(allowed = ROLES) {
  const user = await getCurrentUser();
  const role = await getAdminRole(user);
  if (!user || !role || !allowed.includes(role)) throw new Error('Not allowed');
  const mfa = await mfaState();
  if (mfa.next === 'aal2' && mfa.current !== 'aal2') throw new Error('Two-factor check needed');
  if (process.env.ADMIN_MFA_REQUIRED === '1' && mfa.next !== 'aal2') throw new Error('Two-factor setup needed');
  return { user, role };
}

// Every admin change is written here (who, what, on what).
export async function logAdmin(adminEmail, action, target, details) {
  try {
    await createAdminClient().from('admin_audit_log').insert({
      admin_email: adminEmail,
      action,
      target: target ? String(target).slice(0, 300) : null,
      details: details ?? null,
    });
  } catch (error) {
    console.error('[admin] audit log failed', error?.message);
  }
}
