import { CANONICAL_URL } from '@/lib/site';
import Link from 'next/link';
import LegalPage, { Section } from '@/components/legal/LegalPage';

export const metadata = { title: 'Refund Policy', alternates: { canonical: `${CANONICAL_URL}/refund-policy` } };

// Replace [CONTACT EMAIL] before launch.
const SECTIONS = [
  { id: 'failed', title: 'Failed generations' },
  { id: 'subscriptions', title: 'Subscriptions' },
  { id: 'topups', title: 'Top-up packs' },
  { id: 'errors', title: 'Billing mistakes' },
  { id: 'consumers', title: 'EU and UK customers' },
  { id: 'how', title: 'How to ask for a refund' },
  { id: 'chargebacks', title: 'Chargebacks' },
];

export default function RefundPolicyPage() {
  let n = 0;
  const sec = (id) => ({ id, n: ++n, title: SECTIONS.find((x) => x.id === id).title });
  return (
    <LegalPage path="/refund-policy" title="Refund Policy" updated="3 December 2026" sections={SECTIONS}>
      <p>This policy is part of our <Link href="/terms">Terms of Service</Link>. It explains when you get credits or money back.</p>

      <Section {...sec('failed')}>
        <p>If a generation fails or is blocked before a result is produced, the credits set aside for it go straight back to your balance. You do not need to ask. A result you simply do not like is not a failed generation, because the AI model still did the work.</p>
      </Section>

      <Section {...sec('subscriptions')}>
        <ul>
          <li>You can cancel at any time in your account. Your plan stays active, with its credits, until the end of the period you paid for, and is not charged again.</li>
          <li>If you were charged for a renewal you did not mean to keep and you have not used any credits from that period, ask within 7 days of the charge and we will refund it in full.</li>
          <li>Otherwise, subscription payments for a period that has started are not refunded.</li>
        </ul>
      </Section>

      <Section {...sec('topups')}>
        <p>Unused top-up packs can be refunded within 14 days of purchase if none of their credits have been spent. Once you start using a pack, it cannot be refunded.</p>
      </Section>

      <Section {...sec('errors')}>
        <p>If you were charged twice, charged the wrong amount, or a generation used far more credits than shown because of a fault on our side, tell us and we will correct it with a refund or credits, whichever you prefer.</p>
      </Section>

      <Section {...sec('consumers')}>
        <p>If you live in the EU or UK, you normally have 14 days to cancel an online purchase. Because credits are digital content that you can use straight away, you agree at checkout that this right ends once you start using the credits you bought. Unused purchases are covered by the sections above.</p>
      </Section>

      <Section {...sec('how')}>
        <p>Email [CONTACT EMAIL] from the address on your account with the date and amount of the charge. We reply within 3 business days. Approved refunds go back to the original payment method; your bank may take 5 to 10 business days to show them. The matching credits are removed from your balance.</p>
      </Section>

      <Section {...sec('chargebacks')}>
        <p>Please contact us before disputing a charge with your bank. We can usually fix problems faster. If a chargeback is opened, we may pause the account while it is reviewed.</p>
      </Section>

      <p>Nothing in this policy limits rights you have under the consumer laws where you live.</p>
    </LegalPage>
  );
}
