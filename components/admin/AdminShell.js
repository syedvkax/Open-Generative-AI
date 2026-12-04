import Link from 'next/link';

// Which admin pages each role can open.
export const ADMIN_NAV = [
  { href: '/admin', label: 'Overview', roles: ['owner', 'finance', 'support'] },
  { href: '/admin/users', label: 'Users', roles: ['owner', 'support'] },
  { href: '/admin/models', label: 'Models', roles: ['owner', 'support'] },
  { href: '/admin/covers', label: 'Covers', roles: ['owner', 'support'] },
  { href: '/admin/moderation', label: 'Moderation', roles: ['owner', 'support'] },
  { href: '/admin/money', label: 'Money', roles: ['owner', 'finance'] },
  { href: '/admin/affiliates', label: 'Affiliates', roles: ['owner', 'finance'] },
  { href: '/admin/codes', label: 'Gift codes', roles: ['owner', 'finance'] },
  { href: '/admin/email', label: 'Email', roles: ['owner'] },
  { href: '/admin/settings', label: 'Site settings', roles: ['owner'] },
  { href: '/admin/team', label: 'Team', roles: ['owner'] },
  { href: '/admin/audit', label: 'Action log', roles: ['owner'] },
];

export const rolesFor = (href) => ADMIN_NAV.find((n) => n.href === href)?.roles || ['owner'];

export default function AdminShell({ role, active, title, subtitle, message, mfaOn, children }) {
  return (
    <div className="min-h-screen bg-[#050505] text-white flex">
      <aside className="hidden md:flex w-56 shrink-0 flex-col border-r border-white/10 bg-white/[0.02] p-4 gap-1 sticky top-0 h-screen overflow-y-auto">
        <Link href="/" className="text-lg font-bold px-3 py-2 mb-3">ThirdIdea <span className="text-xs text-white/40 font-normal">admin</span></Link>
        {ADMIN_NAV.filter((n) => n.roles.includes(role)).map((n) => (
          <Link key={n.href} href={n.href}
            className={`rounded-md px-3 py-2 text-sm ${active === n.href ? 'bg-[#7c5cff]/20 text-white' : 'text-white/60 hover:text-white hover:bg-white/5'}`}>
            {n.label}
          </Link>
        ))}
        <div className="mt-auto pt-4 text-xs text-white/40 px-3 space-y-1">
          <p>Role: <span className="text-white/70 capitalize">{role}</span></p>
          {!mfaOn && <Link href="/account/security?next=/admin" className="block text-amber-300 hover:underline">Turn on two-factor</Link>}
          <Link href="/studio" className="block hover:text-white">Open studio</Link>
        </div>
      </aside>
      <main className="flex-1 min-w-0 px-6 py-8 md:px-10">
        <nav className="md:hidden flex gap-2 overflow-x-auto pb-3 mb-4 text-sm">
          {ADMIN_NAV.filter((n) => n.roles.includes(role)).map((n) => (
            <Link key={n.href} href={n.href} className={`shrink-0 rounded-md px-3 py-1.5 ${active === n.href ? 'bg-[#7c5cff]/25' : 'bg-white/5 text-white/60'}`}>{n.label}</Link>
          ))}
        </nav>
        <div className="max-w-6xl">
          <h1 className="text-2xl font-bold">{title}</h1>
          {subtitle && <p className="text-sm text-white/50 mt-1">{subtitle}</p>}
          {message && <p className="mt-4 rounded-md border border-[#22d3ee]/30 bg-[#22d3ee]/10 px-4 py-3 text-sm">{message}</p>}
          <div className="mt-6 space-y-8">{children}</div>
        </div>
      </main>
    </div>
  );
}

// Small shared pieces.
export const btn = 'inline-flex items-center justify-center h-9 rounded-md px-3 text-sm font-semibold disabled:opacity-40';
export const btnPrimary = `${btn} bg-[#22d3ee] text-black hover:bg-[#22d3ee]/90`;
export const btnGhost = `${btn} bg-white/10 hover:bg-white/15`;
export const btnDanger = `${btn} bg-red-500/20 text-red-300 hover:bg-red-500/30`;
export const input = 'h-9 rounded-md border border-white/10 bg-white/5 px-3 text-sm text-white placeholder:text-white/30';
export const card = 'rounded-xl border border-white/10 bg-white/[0.02] p-5';

export function Stat({ label, value, hint }) {
  return (
    <div className={card}>
      <p className="text-xs text-white/50">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-white/40">{hint}</p>}
    </div>
  );
}
