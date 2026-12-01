import 'server-only';

// Admins are listed by email in ADMIN_EMAILS (comma-separated), e.g.
// ADMIN_EMAILS=you@example.com,partner@example.com
export function isAdmin(user) {
  const email = String(user?.email || '').toLowerCase();
  if (!email) return false;
  return String(process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
    .includes(email);
}
