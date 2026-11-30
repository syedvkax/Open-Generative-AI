import Link from 'next/link';
import { PLANS, TOPUPS } from '@/lib/billing/plans';
import CheckoutButton from '@/components/billing/CheckoutButton';

export const metadata = { title: 'Pricing — ThirdIdea' };

const buttonClass =
  'w-full h-10 rounded-md text-sm font-semibold transition-colors disabled:opacity-60';

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-[#050505] text-white px-4 py-16">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-10">
          <Link href="/studio" className="text-sm text-white/60 hover:text-white">← Back to studio</Link>
          <Link href="/account" className="text-sm text-white/60 hover:text-white">My account</Link>
        </div>

        <h1 className="text-3xl font-bold mb-2">Plans</h1>
        <p className="text-white/50 mb-10">
          Every model is on every plan. Credits are spent per generation: cheaper models use fewer credits.
          New accounts start with 30 free credits.
        </p>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-16">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-xl border p-6 flex flex-col ${plan.highlight ? 'border-[#22d3ee] bg-[#22d3ee]/5' : 'border-white/10 bg-white/[0.02]'}`}
            >
              {plan.highlight && <span className="text-xs font-semibold text-[#22d3ee] mb-2">Most popular</span>}
              <h2 className="text-lg font-bold">{plan.name}</h2>
              <p className="mt-2 mb-4">
                <span className="text-3xl font-bold">${plan.priceUsd}</span>
                <span className="text-white/50 text-sm"> / month</span>
              </p>
              <ul className="space-y-2 text-sm text-white/70 mb-6 flex-1">
                {plan.features.map((feature) => <li key={feature}>• {feature}</li>)}
              </ul>
              <CheckoutButton
                kind="plan"
                id={plan.id}
                className={`${buttonClass} ${plan.highlight ? 'bg-[#22d3ee] text-black hover:bg-[#22d3ee]/90' : 'bg-white/10 hover:bg-white/20'}`}
              >
                Choose {plan.name}
              </CheckoutButton>
            </div>
          ))}
        </div>

        <h2 className="text-2xl font-bold mb-2">Top-up packs</h2>
        <p className="text-white/50 mb-6">Need more this month? Add credits any time.</p>
        <div className="grid gap-4 md:grid-cols-3">
          {TOPUPS.map((pack) => (
            <div key={pack.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
              <h3 className="font-bold">{pack.name}</h3>
              <p className="text-2xl font-bold my-3">${pack.priceUsd}</p>
              <CheckoutButton kind="topup" id={pack.id} className={`${buttonClass} bg-white/10 hover:bg-white/20`}>
                Buy {pack.name}
              </CheckoutButton>
            </div>
          ))}
        </div>

        <p className="mt-10 text-xs text-white/40">Prices in US dollars. Sales tax or VAT is added at checkout where it applies.</p>
      </div>
    </main>
  );
}
