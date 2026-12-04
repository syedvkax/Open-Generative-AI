import { CANONICAL_URL } from '@/lib/site';
import Link from 'next/link';
import LegalPage, { Section } from '@/components/legal/LegalPage';

export const metadata = { title: 'Affiliate Program Terms', alternates: { canonical: `${CANONICAL_URL}/affiliate-terms` } };

// Replace [COMPANY LEGAL NAME] and [CONTACT EMAIL] before launch.
const SECTIONS = [
  { id: 'about', title: 'About these terms' },
  { id: 'joining', title: 'Joining' },
  { id: 'links', title: 'Links and tracking' },
  { id: 'commission', title: 'Commission' },
  { id: 'payment', title: 'Payment' },
  { id: 'friends', title: 'Invite-a-friend credits' },
  { id: 'rules', title: 'Promotion rules' },
  { id: 'brand', title: 'Our name and logo' },
  { id: 'tax', title: 'Taxes' },
  { id: 'ending', title: 'Changes and ending' },
  { id: 'general', title: 'General' },
];

export default function AffiliateTermsPage() {
  let n = 0;
  const sec = (id) => ({ id, n: ++n, title: SECTIONS.find((x) => x.id === id).title });
  return (
    <LegalPage path="/affiliate-terms" title="Affiliate Program Terms" updated="4 December 2026" sections={SECTIONS}>
      <Section {...sec('about')}>
        <p>
          These terms are between you and [COMPANY LEGAL NAME], a Wyoming, USA limited liability company
          (&quot;ThirdIdea&quot;, &quot;we&quot;), and cover the ThirdIdea affiliate program and invite-a-friend credits. Our{' '}
          <Link href="/terms">Terms of Service</Link> and <Link href="/privacy">Privacy Policy</Link> also apply. By applying,
          or by sharing an invite link, you accept them.
        </p>
      </Section>

      <Section {...sec('joining')}>
        <ul>
          <li>You must be at least 18 and have a ThirdIdea account. Companies can apply through an authorised person.</li>
          <li>We review applications by hand and may accept or decline any application. We usually look for a real audience of about 1,000 followers or more, or a relevant website, but we decide case by case.</li>
          <li>You are an independent partner, not our employee, agent or representative. You may not make promises or sign agreements for us.</li>
        </ul>
      </Section>

      <Section {...sec('links')}>
        <ul>
          <li>You get a personal link (thirdidea…/?ref=yourname). When someone clicks it, we remember the click for 60 days in their browser. If they click another partner&apos;s link later, the later click counts.</li>
          <li>A person counts as your referral when they create a new ThirdIdea account within those 60 days. Existing accounts, and people who block cookies or switch devices, may not be tracked. Our records decide who referred whom.</li>
          <li>Each person can only be referred once.</li>
        </ul>
      </Section>

      <Section {...sec('commission')}>
        <ul>
          <li>You earn 30% of each payment a referred customer makes for plans and top-up packs, during the 12 months after their first payment. The amount used is what they paid before sales tax, VAT or GST.</li>
          <li>No commission is earned on your own purchases, on accounts you control, or on payments that are refunded, charged back or found to be fraudulent. If a payment is partly refunded, the commission is reduced in proportion.</li>
          <li>If commission was already paid for a payment that is later refunded or charged back, we deduct it from your next payouts.</li>
          <li>Any special rate we agree with you in writing replaces the 30% for the customers it covers.</li>
        </ul>
      </Section>

      <Section {...sec('payment')}>
        <ul>
          <li>Each commission is held for 30 days after the customer&apos;s payment. After that it is ready to pay.</li>
          <li>We pay once a month, in US dollars, by PayPal or Wise to the account in your dashboard, when your ready balance is at least US$50. Smaller balances carry over.</li>
          <li>Fees charged by PayPal, Wise or your bank are yours. Make sure your payout details are correct; we are not responsible for payments sent to the details you gave us.</li>
          <li>We may hold payment while we look into suspected fraud or a breach of these terms.</li>
        </ul>
      </Section>

      <Section {...sec('friends')}>
        <ul>
          <li>Every account has an invite link. When someone who signed up through it makes their first payment, the inviter gets 200 credits and the new customer gets 100 bonus credits. New customers who come through an affiliate link also get the 100 bonus credits; the affiliate earns commission instead of credits.</li>
          <li>Credits have no cash value and follow our Terms of Service. We may remove credits gained by self-referral, fake accounts or other abuse.</li>
        </ul>
      </Section>

      <Section {...sec('rules')}>
        <p>When promoting ThirdIdea you must:</p>
        <ul>
          <li>Clearly tell your audience that you earn a commission from your link, as the US FTC and similar laws require (for example &quot;affiliate link&quot; or #ad).</li>
          <li>Describe ThirdIdea honestly: no false claims about features, prices, results or free offers.</li>
        </ul>
        <p>You must not:</p>
        <ul>
          <li>Use your own link to buy, or create accounts to earn commission or credits.</li>
          <li>Bid on &quot;ThirdIdea&quot; or similar words in search ads, or use our name in domains, app names or social handles.</li>
          <li>Send spam, use pop-ups, cookie stuffing, coupon or cashback sites, or hide your link in ways that track people who did not mean to click it.</li>
          <li>Pretend to be ThirdIdea or offer discounts or support on our behalf.</li>
          <li>Promote ThirdIdea next to content that breaks our Terms of Service, such as sexual content, hate or deepfakes of real people.</li>
        </ul>
        <p>If you break these rules, we may cancel unpaid commission and close your affiliate account.</p>
      </Section>

      <Section {...sec('brand')}>
        <p>While you are an affiliate, you may use the ThirdIdea name and the materials we give you only to promote ThirdIdea, without changing them. This permission ends when you leave the program.</p>
      </Section>

      <Section {...sec('tax')}>
        <p>
          You are responsible for your own taxes. Before your first payout we need a W-9 (US persons) or W-8BEN / W-8BEN-E
          (everyone else). We report payments to the US tax authority where the law requires, for example on Form 1099-NEC for
          US affiliates paid US$2,000 or more in a year (the 2026 threshold).
        </p>
      </Section>

      <Section {...sec('ending')}>
        <ul>
          <li>We may change these terms or the commission rate with at least 30 days&apos; notice by email or in your dashboard. Changes do not affect commission already earned.</li>
          <li>You can leave at any time. We can end your participation at any time; if we do so without a breach on your part, we pay the commission you have earned once it clears.</li>
        </ul>
      </Section>

      <Section {...sec('general')}>
        <p>Our liability under these terms is limited to the commission owed to you. These terms are governed by the laws of Wyoming, USA. Questions: [CONTACT EMAIL]</p>
      </Section>
    </LegalPage>
  );
}
