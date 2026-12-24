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
          <h1>Automate the busywork.<br /><em>Keep the decisions.</em></h1>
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

      <section className="advanced-section">
        <div className="advanced-heading">
          <span className="eyebrow">FOR MORE COMPLEX OPERATIONS</span>
          <h2>More valuable work<br /><em>you can automate.</em></h2>
          <p>For businesses ready to connect the dots between suppliers, jobs and revenue.</p>
        </div>
        <div className="advanced-grid">
          <article className="advanced-card">
            <span className="advanced-number">04 / PAYABLES &amp; RECONCILIATION</span>
            <h3>3-way supplier invoice matcher</h3>
            <p>Compares supplier bills with purchase orders and delivery records. Flags overcharges, quantity mismatches and duplicate invoices before payment.</p>
            <strong>Protects cash from overbilling and double-payments.</strong>
            <a className="advanced-test-link" href="/automations/04">Test this automation <Arrow /></a>
          </article>
          <article className="advanced-card">
            <span className="advanced-number">05 / JOB &amp; QUOTE HANDOFF</span>
            <h3>Email-to-job &amp; materials dispatcher</h3>
            <p>Turns an approved job email into a job record, checks stock, suggests a suitable technician slot and prepares a supplier order and deposit invoice for approval.</p>
            <strong>Reduces admin and avoids wasted trips without the right parts.</strong>
            <a className="advanced-test-link" href="/automations/05">Test this automation <Arrow /></a>
          </article>
          <article className="advanced-card">
            <span className="advanced-number">06 / REVENUE &amp; RETENTION</span>
            <h3>Revenue leak &amp; margin auditor</h3>
            <p>Compares calendar, customer and billing records to spot completed work that was never invoiced, overdue repeat orders and unquoted extra work.</p>
            <strong>Finds missed revenue and helps retain valuable customers.</strong>
            <a className="advanced-test-link" href="/automations/06">Test this automation <Arrow /></a>
          </article>
        </div>
      </section>

      <section className="closing-strip">
        <div><span className="eyebrow">YOUR BUSINESS, YOUR APPROVAL</span><h2>Automate the busywork.<br /><em>Keep the decisions.</em></h2></div>
        <a className="primary-button" href="/dashboard">Explore the demo dashboard <Arrow /></a>
      </section>

      <footer className="footer"><span>WORKMATE</span><span>Sample mode · No live integrations</span></footer>
    </main>
  );
}
