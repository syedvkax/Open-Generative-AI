import LegalPage from '@/components/legal/LegalPage';

export const metadata = { title: 'Terms of Service — ThirdIdea' };

// Replace [COMPANY LEGAL NAME] and [CONTACT EMAIL] before launch.
export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="1 December 2026">
      <p>
        These terms govern your use of ThirdIdea (the "Service"), operated by [COMPANY LEGAL NAME], a Wyoming,
        USA limited liability company ("we", "us"). By creating an account or using the Service you agree to them.
      </p>

      <h2>1. Your account</h2>
      <ul>
        <li>You must be at least 18 years old, or the age of majority where you live.</li>
        <li>Keep your sign-in secure. You are responsible for activity on your account.</li>
        <li>One person or business per account unless your plan includes extra seats.</li>
      </ul>

      <h2>2. Credits, plans and payments</h2>
      <ul>
        <li>Generations use credits. The number of credits depends on the model and settings you choose and is shown before or after each generation.</li>
        <li>Subscription plans renew automatically each month until cancelled. You can cancel at any time from your account; the plan stays active until the end of the paid period.</li>
        <li>Monthly plan credits and top-up credits are added to your balance when payment succeeds. Credits have no cash value and cannot be transferred.</li>
        <li>If a generation fails on our side, its credits are returned automatically.</li>
        <li>Payments are processed by Stripe. Prices are in US dollars; taxes are added where required.</li>
        <li>Except where the law requires otherwise, payments are non-refundable. Contact us if you believe you were charged in error.</li>
      </ul>

      <h2>3. Content rules</h2>
      <p>You may not use the Service to create, upload or publish:</p>
      <ul>
        <li>Sexual or nude content of any kind, and anything that sexualizes minors.</li>
        <li>Images, video or audio of a real person without their consent, including deepfakes and voice clones.</li>
        <li>Content that is illegal, harassing, hateful, violent, defamatory or that infringes someone else's rights (including copyrights and trademarks).</li>
        <li>Misleading content presented as real, such as fake news, fake reviews or impersonation of people or organizations.</li>
        <li>Malware, spam, or attempts to get around our safety checks or usage limits.</li>
      </ul>
      <p>We check prompts and outputs automatically and may refuse a request, remove content, or suspend accounts that break these rules. Serious cases may be reported to the authorities.</p>

      <h2>4. Your content</h2>
      <ul>
        <li>You keep the rights you have in the prompts and files you upload, and, as far as the law and the AI model providers allow, in the outputs you create.</li>
        <li>You give us permission to store and process your content only to run the Service for you.</li>
        <li>AI output can be inaccurate or similar to other people's output. You are responsible for checking it and for how you use and publish it, including labelling AI-generated content where platforms or laws require it.</li>
      </ul>

      <h2>5. Third-party services</h2>
      <p>The Service uses third-party AI model providers and, when you connect them, social media platforms. Their own terms also apply to that use, and we are not responsible for their availability or decisions.</p>

      <h2>6. Availability and changes</h2>
      <p>We work to keep the Service available but do not guarantee it will be uninterrupted. Models, features and prices may change; we will tell you in advance about price changes to your plan.</p>

      <h2>7. Liability</h2>
      <p>The Service is provided "as is". To the extent the law allows, our total liability to you is limited to the amount you paid us in the 3 months before the claim.</p>

      <h2>8. Ending your account</h2>
      <p>You can close your account at any time. We may suspend or close accounts that break these terms. Unused credits are lost when an account is closed for breaking the terms.</p>

      <h2>9. Governing law</h2>
      <p>These terms are governed by the laws of the State of Wyoming, USA, unless the law where you live requires otherwise.</p>

      <h2>10. Contact</h2>
      <p>[CONTACT EMAIL]</p>
    </LegalPage>
  );
}
