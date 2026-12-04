import { CANONICAL_URL } from '@/lib/site';
import Link from 'next/link';
import LegalPage, { Section } from '@/components/legal/LegalPage';

export const metadata = { title: 'Terms of Service', alternates: { canonical: `${CANONICAL_URL}/terms` } };

// Replace [COMPANY LEGAL NAME] and [CONTACT EMAIL] before launch.
const SECTIONS = [
  { id: 'about', title: 'About these terms' },
  { id: 'account', title: 'Your account' },
  { id: 'service', title: 'What the Service does' },
  { id: 'credits', title: 'Credits, plans and payments' },
  { id: 'rules', title: 'Content and conduct rules' },
  { id: 'content', title: 'Your content and outputs' },
  { id: 'ours', title: 'Our property' },
  { id: 'copyright', title: 'Copyright complaints' },
  { id: 'third', title: 'Third-party services' },
  { id: 'changes', title: 'Availability and changes' },
  { id: 'ending', title: 'Suspension and closing accounts' },
  { id: 'disclaimer', title: 'Disclaimers' },
  { id: 'liability', title: 'Limits on liability' },
  { id: 'indemnity', title: 'Your responsibility for claims' },
  { id: 'law', title: 'Governing law and disputes' },
  { id: 'general', title: 'General' },
  { id: 'contact', title: 'Contact' },
];

export default function TermsPage() {
  let n = 0;
  const sec = (id) => ({ id, n: ++n, title: SECTIONS.find((x) => x.id === id).title });
  return (
    <LegalPage path="/terms" title="Terms of Service" updated="3 December 2026" sections={SECTIONS}>
      <Section {...sec('about')}>
        <p>
          These terms are an agreement between you and [COMPANY LEGAL NAME], a limited liability company registered in
          Wyoming, USA (&quot;ThirdIdea&quot;, &quot;we&quot;, &quot;us&quot;). They cover the ThirdIdea website, studios,
          apps and API (together, the &quot;Service&quot;). By creating an account or using the Service you accept these
          terms, our <Link href="/privacy">Privacy Policy</Link> and our <Link href="/refund-policy">Refund Policy</Link>.
          If you use the Service for a company, you confirm you may accept these terms for it.
        </p>
      </Section>

      <Section {...sec('account')}>
        <ul>
          <li>You must be at least 18 years old, or the age of majority where you live if that is higher.</li>
          <li>Give accurate sign-up details and keep your sign-in secure. You are responsible for what happens on your account.</li>
          <li>An account is for one person or business. Extra people need the seats included in Business or Agency plans.</li>
          <li>You may not use the Service if you are barred from it under US sanctions or export laws, or if we closed an earlier account of yours for breaking these terms.</li>
        </ul>
      </Section>

      <Section {...sec('service')}>
        <p>
          ThirdIdea gives you one place to create images, video, audio and other media with AI models made by different
          companies, to edit the results, and (where available) to schedule and publish them to accounts you connect.
          Some features are marked &quot;coming soon&quot; and are not yet available.
        </p>
      </Section>

      <Section {...sec('credits')}>
        <ul>
          <li>Generations are paid for with credits. The credits a generation uses depend on the model and settings you pick. Where we can, we show an estimate before you start, and your history shows what each job used.</li>
          <li>Before a job starts we may set aside (hold) enough credits to cover it. The hold is settled at the real cost when the job finishes, and released in full if the job fails.</li>
          <li>Plans are billed monthly in advance and renew automatically until you cancel. You can cancel at any time in your account; your plan then stays active until the end of the period you paid for.</li>
          <li>Monthly plan credits are added at the start of each billing period. Top-up credits are added when payment succeeds. Unless your plan page says otherwise, unused credits stay in your balance while your account is open.</li>
          <li>Credits have no cash value, cannot be sold or transferred, and are not refundable except as our <Link href="/refund-policy">Refund Policy</Link> says.</li>
          <li>Payments are handled by Stripe. Prices are in US dollars. Sales tax, VAT or GST is added where the law requires.</li>
          <li>We may change plan prices or what a plan includes. For an existing subscription, we will tell you at least 14 days before the change applies, and you can cancel before it does.</li>
          <li>If a payment is reversed or charged back, we may remove the matching credits and pause the account until it is settled.</li>
        </ul>
      </Section>

      <Section {...sec('rules')}>
        <p>You may not use the Service to create, upload, store or publish:</p>
        <ul>
          <li>Any content that sexualizes minors. We report this to the relevant authorities.</li>
          <li>Sexual or nude content.</li>
          <li>Images, video or audio that show or imitate a real, identifiable person without their permission, including deepfakes and voice clones, or that could mislead people about what someone said or did.</li>
          <li>Content that is illegal where you or your audience are, or that harasses, threatens, defames or promotes violence or hatred against people.</li>
          <li>Content that infringes copyright, trademarks, privacy or other rights, including copies of other people&apos;s characters, logos or artwork that you have no right to use.</li>
          <li>Fake news, fake reviews or testimonials, impersonation of people or organizations, scams, or political content designed to mislead voters.</li>
          <li>Malware, spam, or anything meant to get around our safety checks, rate limits or billing.</li>
        </ul>
        <p>You also agree not to resell access to the Service, scrape it, or test its security without our written permission.</p>
        <p>We use automatic checks on prompts, uploads and outputs, and people may review flagged items. We may block a request, remove content, limit features or suspend an account that breaks these rules.</p>
      </Section>

      <Section {...sec('content')}>
        <ul>
          <li>You keep the rights you have in the prompts and files you give us (&quot;inputs&quot;). As between you and us, you own the media you create (&quot;outputs&quot;), subject to the rights of others and the licence terms of the AI model used.</li>
          <li>You allow us to store, process and show your inputs and outputs only to run the Service for you, keep it safe and meet legal duties. We do not use them to train AI models.</li>
          <li>Commercial use of outputs is allowed on paid plans. Free-credit outputs are for personal, non-commercial use.</li>
          <li>AI models can produce results that are wrong, unexpected, or similar to other people&apos;s results. Check outputs before relying on or publishing them, and label AI-generated content where a platform or law requires it.</li>
          <li>You are responsible for having the rights to everything you upload, and for how you use and publish outputs.</li>
        </ul>
      </Section>

      <Section {...sec('ours')}>
        <p>The Service, its design, software and brand belong to us or our licensors. These terms do not give you any right to them other than using the Service as described here. If you send us feedback, we may use it without owing you anything.</p>
      </Section>

      <Section {...sec('copyright')}>
        <p>
          If you believe content on the Service infringes your copyright, email [CONTACT EMAIL] with: your contact details,
          the work you own, the exact location of the content, a statement that you believe in good faith the use is not
          authorized, a statement under penalty of perjury that your notice is accurate and you are the owner or allowed to
          act for them, and your signature. We remove infringing content and close accounts of repeat infringers.
        </p>
      </Section>

      <Section {...sec('third')}>
        <p>
          The Service relies on outside providers, including AI model companies, cloud hosting, payment processing and,
          when you connect them, social networks. Their availability is outside our control and their own terms may also
          apply to your use. Publishing to a social account happens under that network&apos;s rules, and the network may
          remove posts or limit accounts.
        </p>
      </Section>

      <Section {...sec('changes')}>
        <p>We work to keep the Service running but do not promise it will always be available or error-free. Models can be added, changed or removed by their makers, and we may change features. We will give notice of changes that significantly reduce what a paid plan includes.</p>
        <p>We may update these terms. If a change matters, we will tell you by email or in the Service before it applies. Using the Service after that means you accept the new terms.</p>
      </Section>

      <Section {...sec('ending')}>
        <p>
          You can close your account at any time from your account page or by contacting us. We may suspend or close an
          account that breaks these terms, puts others at risk, or where the law requires it; where reasonable we will tell
          you why and give you a chance to respond. If we close your account without you having broken these terms, we will
          refund unused paid credits. Credits are lost if an account is closed for breaking these terms.
        </p>
      </Section>

      <Section {...sec('disclaimer')}>
        <p>The Service is provided &quot;as is&quot; and &quot;as available&quot;. To the extent the law allows, we make no promises about it beyond those in these terms, including any implied promise that it is fit for a particular purpose or that outputs will be accurate, unique or free of others&apos; rights.</p>
      </Section>

      <Section {...sec('liability')}>
        <p>
          To the extent the law allows, we are not liable for indirect or consequential losses, lost profits, lost data or
          damage to reputation, and our total liability for all claims about the Service is limited to the greater of the
          amount you paid us in the 3 months before the claim or US$50. Nothing in these terms limits liability that cannot
          be limited by law, or your rights as a consumer under the law where you live.
        </p>
      </Section>

      <Section {...sec('indemnity')}>
        <p>If someone makes a claim against us because of content you uploaded or published, or because you broke these terms or the law, you agree to cover our reasonable costs of dealing with it, to the extent the law allows.</p>
      </Section>

      <Section {...sec('law')}>
        <p>
          These terms are governed by the laws of the State of Wyoming, USA. Please contact us first so we can try to resolve
          any problem informally within 30 days. If we cannot, disputes go to the state or federal courts in Wyoming, unless
          the law where you live gives you the right to bring a claim in your local courts.
        </p>
      </Section>

      <Section {...sec('general')}>
        <ul>
          <li>These terms, with the policies they refer to, are the whole agreement between you and us about the Service.</li>
          <li>If part of these terms cannot be enforced, the rest still applies.</li>
          <li>If we do not enforce a right straight away, we can still enforce it later.</li>
          <li>You may not transfer these terms to someone else. We may transfer them to a company that takes over the Service.</li>
          <li>Translations of these terms are for convenience; the English version applies.</li>
        </ul>
      </Section>

      <Section {...sec('contact')}>
        <p>[COMPANY LEGAL NAME], Wyoming, USA. Email: [CONTACT EMAIL]</p>
      </Section>
    </LegalPage>
  );
}
