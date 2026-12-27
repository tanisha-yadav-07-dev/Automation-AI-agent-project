import Link from "next/link";

export const metadata = {
  title: "Privacy | Workmate",
  description: "How Workmate handles enquiry, proposal and agreement information."
};

export default function PrivacyPage() {
  return (
    <main className="legal-page">
      <Link href="/" className="legal-back">← Back to Workmate</Link>
      <p className="eyebrow">WORKMATE · PRIVACY</p>
      <h1>Privacy notice</h1>
      <p className="legal-updated">Last updated: 26 December 2026</p>
      <p>Workmate is a business-automation enquiry and proposal service operated by Tanisha. This notice explains what information is collected when you use the website and its proposal assistant.</p>
      <h2>Information collected</h2>
      <ul>
        <li>Your name, email address and the business/workflow description you submit.</li>
        <li>Messages exchanged in the proposal assistant, the proposal scope, quote and any agreement acceptance record.</li>
        <li>A short-lived, single-use confirmation-token hash and expiry timestamp when you request agreement confirmation by email. The raw token is sent only in the confirmation link and is not stored in the database.</li>
        <li>Basic technical and security data needed to protect the service, including Cloudflare Turnstile verification results and short-lived, keyed-HMAC rate-limit identifiers. Rate-limit records are used to enforce submission limits and are not stored as raw IP addresses or email addresses in the rate-limit table.</li>
      </ul>
      <h2>Why it is used</h2>
      <p>Information is used to receive and respond to enquiries, prepare a draft workflow proposal, calculate a server-defined quote, keep the proposal conversation available, record an on-site acceptance and send relevant service emails. It is not used to let the AI access your accounts or perform actions in your business systems.</p>
      <h2>Service providers</h2>
      <p>To operate the service, submitted information may be processed by the hosting provider, Supabase for proposal storage, Cloudflare Turnstile for security verification (including the <a href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noopener noreferrer">Turnstile Privacy Addendum</a>) and AI services such as Groq or Cloudflare Workers AI for generating proposal text. Enquiry and agreement emails are sent through the configured SMTP email provider. These providers process data under their own terms and privacy notices.</p>
      <h2>AI processing and sensitive information</h2>
      <p>Messages may be sent to an AI provider to draft responses and scope proposals. Do not submit passwords, API keys, payment-card details, government identifiers, health information or confidential customer records. AI output can be inaccurate and is reviewed before any project begins.</p>
      <h2>Storage and retention</h2>
      <p>Proposal sessions are designed to expire after 30 days. Expiry prevents further use of the session; it does not by itself prove that every database backup or operational record has been immediately erased. Agreement, email-delivery and security records may be retained as needed for administration, dispute handling and legal obligations. Contact us to request access, correction or deletion where applicable.</p>
      <h2>Your choices</h2>
      <p>You can choose not to submit information, close the proposal session, or contact us to request correction or deletion. Some records may need to be retained where required for legitimate business administration or legal obligations.</p>
      <h2>Security</h2>
      <p>Workmate uses server-side validation, anti-bot verification, restricted database access and session-based proposal access. No internet service can guarantee absolute security. Do not send secrets or highly sensitive information through the form.</p>
      <h2>Contact</h2>
      <p>For privacy requests, contact <a href="mailto:automate.with.tanisha@gmail.com">automate.with.tanisha@gmail.com</a>.</p>
      <p className="legal-footnote">This notice describes the current website workflow and is not a substitute for jurisdiction-specific legal advice.</p>
    </main>
  );
}
