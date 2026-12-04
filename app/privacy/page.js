import { CANONICAL_URL } from '@/lib/site';
import Link from 'next/link';
import LegalPage, { Section } from '@/components/legal/LegalPage';

export const metadata = { title: 'Privacy Policy', alternates: { canonical: `${CANONICAL_URL}/privacy` } };

// Replace [COMPANY LEGAL NAME] and [CONTACT EMAIL] before launch.
const SECTIONS = [
  { id: 'who', title: 'Who we are' },
  { id: 'collect', title: 'What we collect' },
  { id: 'use', title: 'How we use it' },
  { id: 'bases', title: 'Legal bases (EEA and UK)' },
  { id: 'share', title: 'Who we share it with' },
  { id: 'transfers', title: 'International transfers' },
  { id: 'keep', title: 'How long we keep it' },
  { id: 'cookies', title: 'Cookies' },
  { id: 'rights', title: 'Your rights' },
  { id: 'us-states', title: 'California and other US states' },
  { id: 'security', title: 'Security' },
  { id: 'children', title: 'Children' },
  { id: 'changes', title: 'Changes to this policy' },
  { id: 'contact', title: 'Contact' },
];

export default function PrivacyPage() {
  let n = 0;
  const sec = (id) => ({ id, n: ++n, title: SECTIONS.find((x) => x.id === id).title });
  return (
    <LegalPage path="/privacy" title="Privacy Policy" updated="3 December 2026" sections={SECTIONS}>
      <Section {...sec('who')}>
        <p>
          ThirdIdea is run by [COMPANY LEGAL NAME], a Wyoming, USA limited liability company (&quot;we&quot;, &quot;us&quot;).
          We are the controller of the personal data described here. This policy explains what we collect when you use the
          ThirdIdea website, studios, apps and API, why, and the choices you have.
        </p>
      </Section>

      <Section {...sec('collect')}>
        <table>
          <thead><tr><th>Type</th><th>Examples</th><th>Where it comes from</th></tr></thead>
          <tbody>
            <tr><td>Account details</td><td>Email address, sign-in method, language, account ID</td><td>You, or the sign-in provider you choose</td></tr>
            <tr><td>Billing details</td><td>Plan, payment history, country, the last 4 card digits. Full card numbers stay with Stripe; we never see them.</td><td>Stripe</td></tr>
            <tr><td>Your content</td><td>Prompts, uploaded images, video and audio, generated outputs, and the settings you used</td><td>You</td></tr>
            <tr><td>Usage records</td><td>Jobs run, models used, credits spent, errors</td><td>The Service</td></tr>
            <tr><td>Device and log data</td><td>IP address, browser type, pages visited, timestamps</td><td>Your browser and our hosting</td></tr>
            <tr><td>Connected accounts</td><td>Social account name and access tokens, when publishing is available and you connect an account</td><td>The social network, with your permission</td></tr>
            <tr><td>Messages</td><td>What you send our support</td><td>You</td></tr>
          </tbody>
        </table>
      </Section>

      <Section {...sec('use')}>
        <ul>
          <li>To run the Service: create your account, send your prompts and files to the AI model you choose, return and store results, and publish where you ask us to.</li>
          <li>To bill you: manage plans and credits, take payments and prevent fraud.</li>
          <li>To keep the Service safe: check prompts and outputs against our rules, stop abuse, and meet legal duties.</li>
          <li>To support you and send service messages, such as receipts and changes to your plan.</li>
          <li>To improve the Service using usage records. We do not use your prompts, uploads or outputs to train AI models, and we do not sell your personal data.</li>
          <li>To send product news, only if you agree. You can unsubscribe at any time.</li>
        </ul>
      </Section>

      <Section {...sec('bases')}>
        <p>If you are in the European Economic Area or the UK, we rely on: performing our contract with you (running the Service and billing); legitimate interests (security, abuse prevention, improving the Service), balanced against your rights; legal obligation (tax records, responding to lawful requests); and consent (marketing emails, optional cookies), which you can withdraw at any time.</p>
      </Section>

      <Section {...sec('share')}>
        <p>We share personal data only with service providers who process it for us under contract, and only as needed:</p>
        <ul>
          <li>Hosting and database: Vercel and Supabase.</li>
          <li>Payments: Stripe.</li>
          <li>AI generation: the AI model providers and the model-routing partners that carry your request to the model you pick. They receive the prompt and files for that job.</li>
          <li>Content safety checks: a moderation service may receive prompts to check them against our rules.</li>
          <li>Social publishing (when available): the networks you connect, and the posting service we use to reach them.</li>
          <li>Email delivery, for receipts and service messages.</li>
        </ul>
        <p>We may also disclose data when the law requires it, to protect people from harm, or as part of a sale or merger of our business (in which case this policy continues to apply). An up-to-date list of our service providers is available on request.</p>
      </Section>

      <Section {...sec('transfers')}>
        <p>We are based in the United States and our providers may process data in the US and other countries. When we transfer data from the EEA, UK or Switzerland, we use safeguards recognised by those laws, such as the European Commission&apos;s Standard Contractual Clauses.</p>
      </Section>

      <Section {...sec('keep')}>
        <ul>
          <li>Account details: while your account is open, then up to 30 days after you close it.</li>
          <li>Your content: until you delete it or close your account. Deleted files may stay in backups for up to 30 days.</li>
          <li>Billing and tax records: as long as tax law requires, usually 7 years.</li>
          <li>Logs and safety records: up to 12 months, longer if needed for an investigation or legal claim.</li>
        </ul>
      </Section>

      <Section {...sec('cookies')}>
        <p>We use only the cookies the Service needs: one to keep you signed in, one to remember your language, and those Stripe sets on its checkout pages to prevent fraud. We do not use advertising cookies. If we add analytics cookies, we will ask for consent where the law requires it.</p>
      </Section>

      <Section {...sec('rights')}>
        <p>Depending on where you live, you can ask to access, correct, delete or receive a copy of your personal data, and to object to or restrict some uses. You can delete content and close your account yourself, or email [CONTACT EMAIL]. We may need to confirm your identity first and will reply within 30 days. If you are in the EEA or UK and are unhappy with our answer, you can complain to your data protection authority.</p>
      </Section>

      <Section {...sec('us-states')}>
        <p>Residents of California and other US states with privacy laws have the rights above, and the right not to be discriminated against for using them. We do not sell or share personal data for cross-context behavioural advertising, and we do not use sensitive personal data to infer characteristics about you. In the last 12 months we collected the categories listed in section 2 for the purposes in section 3.</p>
      </Section>

      <Section {...sec('security')}>
        <p>We use encryption in transit, access controls and database security rules so each account sees only its own data. No system is perfectly secure; if a breach affects your data, we will tell you and the authorities as the law requires.</p>
      </Section>

      <Section {...sec('children')}>
        <p>The Service is for adults aged 18 or over. We do not knowingly collect data from children. If you believe a child has given us data, contact us and we will delete it.</p>
      </Section>

      <Section {...sec('changes')}>
        <p>We will post any changes here with a new date, and tell you by email or in the Service before important changes apply. See also our <Link href="/terms">Terms of Service</Link>.</p>
      </Section>

      <Section {...sec('contact')}>
        <p>[COMPANY LEGAL NAME], Wyoming, USA. Privacy requests: [CONTACT EMAIL]</p>
      </Section>
    </LegalPage>
  );
}
