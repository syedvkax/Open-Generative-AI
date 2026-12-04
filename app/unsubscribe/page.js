import { createAdminClient } from '@/lib/supabase/admin';

export const metadata = { title: 'Unsubscribe', robots: { index: false } };
export const dynamic = 'force-dynamic';

// One click from a marketing email: no sign-in needed, the link carries a
// private token for that person.
export default async function UnsubscribePage({ searchParams }) {
  const params = (await searchParams) || {};
  const token = String(params.t || '');
  let ok = false;
  if (/^[0-9a-f-]{36}$/i.test(token)) {
    const { data } = await createAdminClient().from('profiles').update({ marketing_opt_in: false }).eq('unsubscribe_token', token).select('id').maybeSingle();
    ok = Boolean(data);
  }
  return (
    <main className="min-h-screen bg-[#050505] text-white flex items-center justify-center px-4">
      <div className="max-w-sm text-center space-y-3">
        <h1 className="text-xl font-bold">{ok ? 'You are unsubscribed' : 'Link not recognised'}</h1>
        <p className="text-sm text-white/60">{ok ? 'You will no longer get news and offers from ThirdIdea. Account emails like receipts still arrive.' : 'This unsubscribe link is not valid. You can turn emails off on your account page.'}</p>
        <a href="/account" className="inline-block text-sm text-[#22d3ee] hover:underline">My account</a>
      </div>
    </main>
  );
}
