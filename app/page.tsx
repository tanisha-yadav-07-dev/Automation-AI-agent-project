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
        <div className="hero-note" aria-label="Sample mode information">
          <span className="note-mark">✓</span>
          <strong>Start with a safe demo</strong>
          <span>Try sample workflows first. No accounts connected and nothing gets sent.</span>
        </div>
      </section>

      <section className="tutorial-section">
        <div className="tutorial-copy">
          <h2>See how it works</h2>
          <p>Watch a short walkthrough, then try an automation with sample information. No setup required.</p>
        </div>
        <div className="tutorial-video" aria-label="Tutorial video placeholder">
          <div className="video-placeholder-content">
            <span className="video-play" aria-hidden="true">▶</span>
            <strong>Tutorial video</strong>
            <span>Your video will appear here</span>
          </div>
          <span className="video-corner">VIDEO</span>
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
                <a className="outline-button" href={`/automations/${item.number}`}>Test this automation <Arrow /></a>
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
            <div className="automation-bottom"><p><strong>Try the sample workflow</strong>Review three supplier bills and see which are ready to pay or need attention.</p><a className="outline-button" href="/automations/04">Test this automation <Arrow /></a></div>
          </article>
          <article className="automation-card">
            <div className="automation-card-top"><span className="automation-number">05</span><span className="automation-tag">JOB &amp; QUOTE HANDOFF</span></div>
            <h3>Email-to-job &amp; materials dispatcher</h3>
            <div className="automation-details">
              <div><span className="detail-label">WHAT IT DOES</span><p>Turns an approved job email into a job record, checks stock, suggests a suitable technician slot and prepares a supplier order and deposit invoice for approval.</p></div>
              <div><span className="detail-label">WHY IT MATTERS</span><p>Reduces admin and avoids wasted technician trips when the right parts are not available.</p></div>
            </div>
            <div className="automation-bottom"><p><strong>Try the sample workflow</strong>Choose an approved job and review the job, stock and scheduling checks.</p><a className="outline-button" href="/automations/05">Test this automation <Arrow /></a></div>
          </article>
          <article className="automation-card">
            <div className="automation-card-top"><span className="automation-number">06</span><span className="automation-tag">REVENUE &amp; RETENTION</span></div>
            <h3>Revenue leak &amp; margin auditor</h3>
            <div className="automation-details">
              <div><span className="detail-label">WHAT IT DOES</span><p>Compares calendar, customer and billing records to spot completed work that was never invoiced, overdue repeat orders and unquoted extra work.</p></div>
              <div><span className="detail-label">WHY IT MATTERS</span><p>Finds missed revenue and helps the owner follow up before valuable customer relationships fade.</p></div>
            </div>
            <div className="automation-bottom"><p><strong>Try the sample workflow</strong>Scan sample business records and review the revenue issues it finds.</p><a className="outline-button" href="/automations/06">Test this automation <Arrow /></a></div>
          </article>
        </div>
      </section>

      <section className="closing-strip">
        <div><span className="eyebrow">YOUR BUSINESS, YOUR APPROVAL</span><h2>Automate the busywork.<br /><em>Keep the decisions.</em></h2></div>
        <div className="closing-contact"><p>Want a demo automation for your business workflow? Message me.</p><a className="primary-button" href="https://mail.google.com/mail/?view=cm&fs=1&to=automate.with.tanisha%40gmail.com&su=Business%20automation%20enquiry" aria-label="Send an email about a business automation"><svg viewBox="0 0 24 24" aria-hidden="true" className="gmail-icon"><path fill="#EA4335" d="M2.5 6.5 12 13.6l9.5-7.1V19a2 2 0 0 1-2 2h-1V9.2L12 15.1 5.5 9.2V21h-1a2 2 0 0 1-2-2z"/><path fill="#4285F4" d="M2.5 6.5V19a2 2 0 0 0 2 2h1V9.2z"/><path fill="#34A853" d="M18.5 9.2V21h1a2 2 0 0 0 2-2V6.5z"/><path fill="#FBBC04" d="M2.5 6.5 4.8 4.7 12 10.1l7.2-5.4 2.3 1.8-9.5 7.1z"/></svg>Send message</a></div>
      </section>

      <footer className="footer"><span>WORKMATE</span><span>Sample mode · No live integrations</span></footer>
    </main>
  );
}
