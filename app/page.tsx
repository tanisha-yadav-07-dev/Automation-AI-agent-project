"use client";

import { useState } from "react";
import type { FormEvent } from "react";

const automations = [
  {
    number: "01",
    title: "Instant quote & lead responder",
    pain: "A customer asks for a quote after hours. If the reply comes tomorrow, they may already have booked someone else.",
    test: "Enter a rough customer request. See a clear reply, booking next step and organised lead details.",
    value: "Reply while the customer is still ready to book.",
  },
  {
    number: "02",
    title: "Email-to-spreadsheet organiser",
    pain: "Customer details arrive in messy emails and forms. Someone has to copy names, phone numbers and job notes by hand.",
    test: "Paste one messy message. See the details separated into clean fields, with missing information flagged.",
    value: "Stop spending evenings copying customer details between apps.",
  },
  {
    number: "03",
    title: "Smart review filter",
    pain: "Good customers forget to leave reviews. Frustrated customers can publish a complaint before you know there is a problem.",
    test: "Choose a sample 5-star or 2-star experience. See the right next step for each case.",
    value: "Make it easier to ask happy customers for reviews and catch unhappy ones early.",
  },
];

function Arrow() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
}

export default function Home() {
  const [contact, setContact] = useState({ name: "", email: "", message: "" });
  const [contactStatus, setContactStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [contactError, setContactError] = useState("");

  async function sendContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setContactStatus("sending");
    setContactError("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...contact, website: (event.currentTarget.elements.namedItem("website") as HTMLInputElement)?.value || "" }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "Message could not be sent. Please try again later.");
      setContactStatus("sent");
      setContact({ name: "", email: "", message: "" });
    } catch (error) {
      setContactStatus("error");
      setContactError(error instanceof Error ? error.message : "Message could not be sent. Please try again later.");
    }
  }

  return (
    <main className="page-shell landing-page">
      <header className="site-header">
        <a className="brand" href="/" aria-label="Workmate home">workmate<span>.</span></a>
        <a className="header-link" href="/dashboard">Open demo dashboard <Arrow /></a>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">PRACTICAL BUSINESS AUTOMATION</span>
          <h1><span>Automate the busywork.</span><em>Keep the decisions.</em></h1>
          <p>Small business workflows that take repetitive work off your hands, while you stay in control.</p>
          <a className="primary-button" href="#automations">See what you can automate <Arrow /></a>
        </div>
        <div className="hero-video-frame">
          <video
            className="hero-video"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-label="Workmate automation setup overview"
          >
            <source src="https://raw.githubusercontent.com/tanisha-yadav-07-dev/Automation-AI-agent-project/main/workmate.%20Automation%20Setup%20Offer%20(online-video-cutter.com).mp4" type="video/mp4" />
            Your browser does not support the video element.
          </video>
        </div>
      </section>

      <section className="automation-section" id="automations">
        <div className="automation-heading">
          <span className="eyebrow">THREE USEFUL WORKFLOWS</span>
          <h2>Give routine work<br /><em>to automation.</em></h2>
          <p>Owners should automate the repeatable admin that slows down replies, creates data-entry work and lets customer issues slip through.</p>
        </div>

        <div className="automation-list">
          {automations.map((item) => (
            <article className="automation-card" key={item.number}>
              <div className="automation-card-top">
                <span className="automation-number">{item.number}</span>
                <span className="automation-tag">BUSINESS WORKFLOW</span>
              </div>
              <h3>{item.title}</h3>
              <div className="automation-details">
                <div><span className="detail-label">THE PROBLEM</span><p>{item.pain}</p></div>
                <div><span className="detail-label">TRY IT IN 30 SECONDS</span><p>{item.test}</p></div>
              </div>
              <div className="automation-bottom">
                <p><strong>Why it matters</strong>{item.value}</p>
                <a className="outline-button" href={`/automations/${item.number}`}>See how it works <Arrow /></a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="automation-section advanced-section" id="more-automations">
        <div className="automation-heading">
          <span className="eyebrow">MORE COMPLEX WORKFLOWS</span>
          <h2>More valuable work<br /><em>you can automate.</em></h2>
          <p>For businesses ready to connect the dots between suppliers, jobs and revenue.</p>
        </div>
        <div className="automation-list">
          <article className="automation-card">
            <div className="automation-card-top"><span className="automation-number">04</span><span className="automation-tag">PAYABLES &amp; RECONCILIATION</span></div>
            <h3>3-way supplier invoice matcher</h3>
            <div className="automation-details">
              <div><span className="detail-label">WHAT IT DOES</span><p>Compares supplier bills with purchase orders and delivery records. Flags overcharges, quantity mismatches and duplicate invoices before payment.</p></div>
              <div><span className="detail-label">WHY IT MATTERS</span><p>Protects cash from supplier overbilling and double-payments before money leaves the business.</p></div>
            </div>
            <div className="automation-bottom"><p><strong>Try the sample workflow</strong>Review three supplier bills and see which are ready to pay or need attention.</p><a className="outline-button" href="/automations/04">See how it works <Arrow /></a></div>
          </article>
          <article className="automation-card">
            <div className="automation-card-top"><span className="automation-number">05</span><span className="automation-tag automation-tag-featured">FEATURED · CONNECTED WORKFLOW</span></div>
            <h3>Email-to-job &amp; materials dispatcher</h3>
            <div className="automation-details">
              <div><span className="detail-label">WHAT IT DOES</span><p>Turns an approved job email into a job record, checks stock, suggests a suitable technician slot and prepares a supplier order and deposit invoice for approval.</p></div>
              <div><span className="detail-label">WHY IT MATTERS</span><p>Reduces admin and avoids wasted technician trips when the right parts are not available.</p></div>
            </div>
            <div className="automation-bottom"><p><strong>Try the sample workflow</strong>Choose an approved job and review the job, stock and scheduling checks.</p><a className="outline-button" href="/automations/05">See how it works <Arrow /></a></div>
          </article>
          <article className="automation-card">
            <div className="automation-card-top"><span className="automation-number">06</span><span className="automation-tag">REVENUE &amp; RETENTION</span></div>
            <h3>Revenue leak &amp; margin auditor</h3>
            <div className="automation-details">
              <div><span className="detail-label">WHAT IT DOES</span><p>Compares calendar, customer and billing records to spot completed work that was never invoiced, overdue repeat orders and unquoted extra work.</p></div>
              <div><span className="detail-label">WHY IT MATTERS</span><p>Finds missed revenue and helps the owner follow up before valuable customer relationships fade.</p></div>
            </div>
            <div className="automation-bottom"><p><strong>Try the sample workflow</strong>Scan sample business records and review the revenue issues it finds.</p><a className="outline-button" href="/automations/06">See how it works <Arrow /></a></div>
          </article>
        </div>
      </section>

      <section className="governance-section" aria-labelledby="governance-title">
        <div className="governance-copy">
          <span className="eyebrow"><i /> HUMAN-APPROVED AUTOMATIONS</span>
          <h2 id="governance-title">Built for business owners who want speed without losing control</h2>
          <p className="governance-lead">Most automation setups feel like a black box. Workmate runs with clear guardrails from day one—so repetitive work runs automatically while you stay in full command.</p>
          <ul className="governance-points">
            <li><span aria-hidden="true">✓</span><p><strong>Keep team data separated.</strong> Scoped workspaces keep billing, operations, and customer records cleanly separated.</p></li>
            <li><span aria-hidden="true">✓</span><p><strong>Control which apps run, and what they can do.</strong> Restrict automations to approved actions—read and draft, never delete or refund.</p></li>
            <li><span aria-hidden="true">✓</span><p><strong>Keep your accounts under your roof.</strong> All connections run on your own company accounts with revocable permissions.</p></li>
            <li><span aria-hidden="true">✓</span><p><strong>Nothing goes out without your sign-off.</strong> Pause supplier payments, overcharge disputes, or custom quotes until you click Approve.</p></li>
          </ul>
        </div>
        <div className="governance-visual" role="img" aria-label="Illustration of four automation controls: billing approval, scoped lead access, managed stock and dispatch keys, and guarded client billing">
          <div className="governance-cards">
            <article className="governance-card">
              <div className="governance-card-top"><span className="governance-icon">▣</span><span className="governance-badge approval">Approval Gate</span></div>
              <h3>Billing &amp; Payables</h3>
              <p className="governance-meta">Limit:</p><strong className="governance-value">$500 auto-check</strong>
              <span className="governance-status paused">◉ Paused for Sign-Off</span>
              <div className="governance-tools" aria-hidden="true"><span>▤</span><span>▧</span><span>✉</span></div>
            </article>
            <article className="governance-card">
              <div className="governance-card-top"><span className="governance-icon">♧</span><span className="governance-badge scoped">Scoped Access</span></div>
              <h3>Lead &amp; Quotes</h3>
              <p className="governance-meta">Action:</p><strong className="governance-value">Draft &amp; Book</strong>
              <span className="governance-status approved">✓ Owner Approved</span>
              <div className="governance-tools" aria-hidden="true"><span>✉</span><span>▢</span><span>☏</span></div>
            </article>
            <article className="governance-card">
              <div className="governance-card-top"><span className="governance-icon">⬡</span><span className="governance-badge managed">Managed Keys</span></div>
              <h3>Stock &amp; Dispatch</h3>
              <p className="governance-meta">Rule:</p><strong className="governance-value">Alert if Low</strong>
              <span className="governance-status oneclick">ϟ 1-Click Approve</span>
              <div className="governance-tools" aria-hidden="true"><span>⬡</span><span>▢</span><span>▤</span></div>
            </article>
            <article className="governance-card">
              <div className="governance-card-top"><span className="governance-icon">▧</span><span className="governance-badge guarded">Guardrailed</span></div>
              <h3>Client Billing</h3>
              <p className="governance-meta">Block:</p><strong className="governance-value">Refunds/Deletes</strong>
              <span className="governance-status safe">♧ Verified Safe</span>
              <div className="governance-tools" aria-hidden="true"><span>▤</span><span>✓</span><span>♧</span></div>
            </article>
          </div>
          <span className="governance-spark" aria-hidden="true">✦</span>
        </div>
      </section>

      <section className="closing-strip" id="contact">
        <div><span className="eyebrow">YOUR BUSINESS, YOUR APPROVAL</span><h2>Automate the busywork.<br /><em>Keep the decisions.</em></h2></div>
        <div className="closing-contact"><p>Want a demo automation for your business workflow? Send me a message.</p><form className="contact-form" onSubmit={sendContact}><label>Your name<input required maxLength={80} autoComplete="name" value={contact.name} onChange={e=>setContact(v=>({...v,name:e.target.value}))} /></label><label>Your Gmail address<input required type="email" maxLength={254} autoComplete="email" value={contact.email} onChange={e=>setContact(v=>({...v,email:e.target.value}))} /></label><label>Message<textarea required maxLength={3000} rows={4} value={contact.message} onChange={e=>setContact(v=>({...v,message:e.target.value}))} /></label><div className="contact-honeypot" aria-hidden="true"><label>Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div><button className="primary-button" type="submit" disabled={contactStatus==="sending"}>{contactStatus==="sending"?"Sending…":"Send message"} <Arrow /></button>{contactStatus==="sent"?<p className="contact-feedback" role="status">Message sent. I’ll reply by email.</p>:null}{contactStatus==="error"?<p className="contact-feedback error" role="alert">{contactError}</p>:null}</form></div>
      </section>

      <footer className="footer"><span>WORKMATE</span><span>Sample mode · No live integrations</span></footer>
    </main>
  );
}
