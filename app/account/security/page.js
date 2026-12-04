import { Suspense } from 'react';
import Link from 'next/link';
import SecurityClient from './SecurityClient';

export const metadata = { title: 'Two-factor sign-in' };
export const dynamic = 'force-dynamic';

export default function SecurityPage() {
  return (
    <main className="min-h-screen bg-[#050505] text-white px-4 py-16">
      <div className="max-w-md mx-auto">
        <Link href="/account" className="text-sm text-white/60 hover:text-white">← My account</Link>
        <h1 className="text-2xl font-bold mt-6 mb-2">Two-factor sign-in</h1>
        <p className="text-sm text-white/50 mb-8">Protect your account with a 6-digit code from an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password, Authy).</p>
        <Suspense fallback={null}><SecurityClient /></Suspense>
      </div>
    </main>
  );
}
