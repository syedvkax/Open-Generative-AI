import LegalPage from '@/components/legal/LegalPage';

export const metadata = { title: 'Privacy Policy — ThirdIdea' };

// Replace [COMPANY LEGAL NAME] and [CONTACT EMAIL] before launch.
export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="1 December 2026">
      <p>
        This policy explains what personal data ThirdIdea, operated by [COMPANY LEGAL NAME] ("we"), collects,
        why, and your choices.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Account data:</strong> your email address, and your name and profile picture if you sign in with Google.</li>
        <li><strong>Billing data:</strong> your plan, payments and invoices. Card details are handled by Stripe; we never see or store full card numbers.</li>
        <li><strong>Content:</strong> prompts, uploaded files and generated results.</li>
        <li><strong>Usage data:</strong> credit history, which tools and models you use, and basic technical logs (such as IP address and browser) for security and troubleshooting.</li>
        <li><strong>Connected accounts:</strong> when you connect a social account, the access needed to post for you. You can disconnect at any time.</li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To run the Service: sign you in, run generations, keep your history and credits.</li>
        <li>To take payments and keep financial records.</li>
        <li>To keep the Service safe: detect abuse and enforce our content rules.</li>
        <li>To improve the Service using aggregated, non-identifying statistics.</li>
        <li>To email you about your account. Marketing emails only with your consent, and you can unsubscribe.</li>
      </ul>

      <h2>Who we share it with</h2>
      <p>We do not sell your personal data. We share it only with providers that help run the Service:</p>
      <ul>
        <li>Supabase (accounts and database) and Vercel (hosting).</li>
        <li>Stripe (payments).</li>
        <li>AI model providers, which receive your prompts and files to create your results.</li>
        <li>Social platforms you choose to connect, when you publish to them.</li>
        <li>Authorities, when the law requires it.</li>
      </ul>

      <h2>How long we keep it</h2>
      <p>We keep account data while your account is open. Generated files may be deleted after a period of inactivity. Billing records are kept as long as tax law requires. You can ask us to delete your account and data at any time.</p>

      <h2>Your rights</h2>
      <p>Depending on where you live (for example under the EU/UK GDPR, California's CCPA or Saudi Arabia's PDPL), you can ask to access, correct, export or delete your data, or object to some uses. Email us and we will respond within the time the law requires.</p>

      <h2>International transfers</h2>
      <p>Our providers may process data in the United States and other countries. Where required, we use standard contractual safeguards.</p>

      <h2>Children</h2>
      <p>The Service is not for anyone under 18, and we do not knowingly collect their data.</p>

      <h2>Contact</h2>
      <p>[CONTACT EMAIL]</p>
    </LegalPage>
  );
}
