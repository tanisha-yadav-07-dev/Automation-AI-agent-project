import Link from "next/link";

export const metadata = {
  title: "Terms | Workmate",
  description: "Terms for Workmate enquiries, demos, proposals and automation projects."
};

export default function TermsPage() {
  return (
    <main className="legal-page">
      <Link href="/" className="legal-back">← Back to Workmate</Link>
      <p className="eyebrow">WORKMATE · SERVICE TERMS</p>
      <h1>Terms of service</h1>
      <p className="legal-updated">Last updated: 26 December 2026</p>
      <p>These terms apply when you use Workmate to submit an enquiry, request a demonstration or discuss a custom business automation. Workmate is operated by Tanisha. Contact: <a href="mailto:automate.with.tanisha@gmail.com">automate.with.tanisha@gmail.com</a>.</p>
      <h2>Enquiries and AI-assisted proposals</h2>
      <p>The assistant helps collect requirements and draft a proposed scope. It can misunderstand requests or produce inaccurate information. Its messages are not technical, legal, financial or operational guarantees. The AI cannot access your business accounts, approve payments, send messages on your behalf or deploy an automation.</p>
      <h2>Quotes and scope</h2>
      <p>A quote becomes available only after the proposal workflow has enough information. The displayed price, deliverables and estimated timeline apply only to the written scope shown in the proposal. Any change requires a revised written proposal and your approval. Third-party subscriptions, hosting, usage fees, taxes and external services are excluded unless the proposal expressly includes them.</p>
      <h2>Two-step agreement confirmation</h2>
      <p>To request acceptance, you must return to the Workmate website, open the proposal in the same active session, review the complete scope, price, timeline and terms, type the exact words “I agree” and request an email confirmation link. The agreement is not accepted at that point. Acceptance is recorded only after you open the one-time link sent to the proposal email address and press “Confirm agreement” on the secure confirmation page. The link expires after 30 minutes and can be used once. Replying “I agree” to an email, forwarding an email, or sending a message to the contact inbox does not accept, change, cancel or authorize a project.</p>
      <h2>Provider confirmation and commencement</h2>
      <p>A website acceptance records your acceptance of the displayed proposal and request to proceed. It does not take payment and does not itself authorize access to your systems. Work begins only after Tanisha separately confirms the project start date, required materials, access permissions and any applicable arrangements. Do not share passwords; access should be provided through revocable, least-privilege methods.</p>
      <h2>Demos</h2>
      <p>A demo is a limited illustrative workflow using sample or specifically approved test data. It is not a production deployment, and it does not imply that live integrations, production credentials or business data have been connected.</p>
      <h2>Customer responsibilities</h2>
      <p>You must provide accurate contact and business information, have authority to share any data you submit, and ensure you have rights to connect the systems you ask to automate. Do not submit unlawful, harmful, confidential or third-party personal information without a valid basis and appropriate permission.</p>
      <h2>Reviews</h2>
      <p>You may optionally leave an honest review after delivery. A review is not required to receive the service, complete the project or obtain support. No positive rating is requested.</p>
      <h2>Changes, cancellation and unresolved terms</h2>
      <p>Out-of-scope work requires a separate estimate. Refund, cancellation, liability and governing-law arrangements must be agreed in writing before work starts where they apply. Nothing on this website overrides mandatory consumer rights that apply to you.</p>
      <h2>Contact</h2>
      <p>Questions about a proposal or these terms: <a href="mailto:automate.with.tanisha@gmail.com">automate.with.tanisha@gmail.com</a>.</p>
      <p className="legal-footnote">These are baseline website terms, not a reviewed legal contract. Before accepting paying customers internationally, have them checked for the jurisdictions and business structure that apply.</p>
    </main>
  );
}
