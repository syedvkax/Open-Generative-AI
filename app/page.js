import Link from 'next/link';
import { getCurrentUser } from '@/lib/supabase/server';
import { PLANS } from '@/lib/billing/plans';

export const dynamic = 'force-dynamic';

const AUDIENCES = [
  {
    title: 'Online stores',
    text: 'Turn a product photo into ad images, UGC-style videos and talking-presenter ads, sized for every platform.',
  },
  {
    title: 'Social media creators',
    text: 'Reels, shorts, carousels and captions from one idea. Keep a steady posting rhythm without a production team.',
  },
  {
    title: 'YouTube creators',
    text: 'Scripts, voiceovers, AI video scenes, thumbnails, and long videos cut into shorts with AI Clipping.',
  },
  {
    title: 'Agencies and teams',
    text: 'One account for many brands, with every major model in one place and one credit balance.',
  },
];

const FEATURES = [
  { title: '600+ AI models', text: 'Flux, Nano Banana, GPT Image, Midjourney, Kling, Veo, Sora, Seedance, Hailuo and more. Pick your favourite for each job.' },
  { title: 'Every studio in one place', text: 'Image, video, audio, lip sync, cinema, marketing ads, AI clipping, motion control and a layers editor.' },
  { title: 'Fair credit pricing', text: 'Cheaper models use fewer credits. Failed generations are refunded automatically.' },
  { title: 'Auto-publish', text: 'Connect Instagram, TikTok, YouTube and more, then schedule or post straight from ThirdIdea.', soon: true },
  { title: 'Autopilot agent', text: 'Give it a topic and a schedule. It plans, creates and posts for you, and learns what works.', soon: true },
  { title: 'Six languages', text: 'English, Arabic, Spanish, French, Russian and Chinese.', soon: true },
];

export default async function HomePage() {
  const user = await getCurrentUser();
  const primaryHref = user ? '/studio' : '/login';
  const primaryLabel = user ? 'Open the studio' : 'Start free — 30 credits';
  const lowestPrice = Math.min(...PLANS.map((p) => p.priceUsd));

  return (
    <main className="min-h-screen bg-[#050505] text-white">
      <header className="max-w-6xl mx-auto flex items-center justify-between px-6 py-5">
        <span className="text-lg font-bold tracking-tight">ThirdIdea</span>
        <nav className="flex items-center gap-6 text-sm text-white/70">
          <Link href="/pricing" className="hover:text-white">Pricing</Link>
          {user ? (
            <Link href="/account" className="hover:text-white">My account</Link>
          ) : (
            <Link href="/login" className="hover:text-white">Sign in</Link>
          )}
          <Link href={primaryHref} className="rounded-md bg-[#22d3ee] px-4 py-2 font-semibold text-black hover:bg-[#22d3ee]/90">
            {user ? 'Studio' : 'Get started'}
          </Link>
        </nav>
      </header>

      <section className="max-w-4xl mx-auto px-6 pt-20 pb-24 text-center">
        <p className="mb-4 text-sm font-semibold text-[#22d3ee]">AI content studio for creators and brands</p>
        <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-tight">
          Give us a topic.<br />Get finished content.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-white/60">
          Create images, videos, voiceovers and ads with the world's best AI models — all in one place,
          paid with one simple credit balance.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href={primaryHref} className="rounded-md bg-[#22d3ee] px-6 py-3 font-semibold text-black hover:bg-[#22d3ee]/90">
            {primaryLabel}
          </Link>
          <Link href="/pricing" className="rounded-md border border-white/15 px-6 py-3 font-semibold hover:bg-white/5">
            See plans from ${lowestPrice}/month
          </Link>
        </div>
        <p className="mt-4 text-xs text-white/40">No card needed to start.</p>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-24">
        <h2 className="text-2xl font-bold mb-8 text-center">Built for</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCES.map((item) => (
            <div key={item.title} className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
              <h3 className="font-bold mb-2">{item.title}</h3>
              <p className="text-sm text-white/60">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-24">
        <h2 className="text-2xl font-bold mb-8 text-center">Everything in one platform</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((item) => (
            <div key={item.title} className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
              <h3 className="font-bold mb-2 flex items-center gap-2">
                {item.title}
                {item.soon && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/60">Coming soon</span>}
              </h3>
              <p className="text-sm text-white/60">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-6 pb-24 text-center">
        <h2 className="text-3xl font-bold">Start creating today</h2>
        <p className="mt-3 text-white/60">Every new account gets 30 free credits — enough for several images.</p>
        <Link href={primaryHref} className="mt-8 inline-block rounded-md bg-[#22d3ee] px-6 py-3 font-semibold text-black hover:bg-[#22d3ee]/90">
          {primaryLabel}
        </Link>
      </section>

      <footer className="border-t border-white/10">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-8 text-sm text-white/40">
          <span>© {new Date().getFullYear()} ThirdIdea</span>
          <nav className="flex gap-6">
            <Link href="/pricing" className="hover:text-white">Pricing</Link>
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
