"use client";

import { useState } from "react";
import Link from "next/link";

type WorkflowId = "invoice" | "matching" | "operations";
type RunResult = {
  workflow: string;
  summary: string;
  metrics: { label: string; value: string }[];
  findings: { id: string; severity: "high" | "medium" | "info"; title: string; detail: string; action: string }[];
  trace: string[];
  demo: true;
};

const workflows: { id: WorkflowId; title: string; description: string; label: string }[] = [
  { id: "invoice", title: "Invoice follow-up", description: "Find overdue invoices and prepare payment reminders.", label: "Receivables" },
  { id: "matching", title: "Invoice matching", description: "Match supplier invoices to purchase orders and flag differences.", label: "Accounts payable" },
  { id: "operations", title: "Daily operations", description: "Find overdue tasks and incomplete business records.", label: "Operations" },
];

const tones = ["Professional", "Friendly", "Concise", "Firm"] as const;

function Arrow() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
}

export default function Dashboard() {
  const [active, setActive] = useState<WorkflowId>("invoice");
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [tone, setTone] = useState("Professional");
  const [channel, setChannel] = useState<"email" | "whatsapp">("email");
  const [draft, setDraft] = useState("");
  const [drafting, setDrafting] = useState(false);
  const selected = workflows.find((workflow) => workflow.id === active)!;

  async function runWorkflow(id: WorkflowId) {
    setActive(id);
    setRunning(true);
    setResult(null);
    setError("");
    try {
      const response = await fetch("/api/operations/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workflow: id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Workflow failed");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setRunning(false);
    }
  }

  async function createDraft() {
    setDrafting(true);
    setError("");
    try {
      const response = await fetch("/api/operations/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          tone: tone.toLowerCase(),
          recipient: "Jordan",
          company: "Northstar Studio",
          invoice: "INV-2048",
          amount: "£680.00",
          dueDate: "18 December 2026",
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Draft failed");
      setDraft(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setDrafting(false);
    }
  }

  return (
    <main className="page-shell">
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Workmate home">workmate<span>.</span></Link>
        <span className="demo-pill"><i /> Sample workspace</span>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">BUSINESS AUTOMATION</span>
          <h1>Less admin.<br /><em>More time.</em></h1>
          <p>Small business workflows, handled with clear checks and your approval.</p>
          <a className="primary-button" href="#automations">Explore automations <Arrow /></a>
        </div>
        <div className="hero-note" aria-label="Sample mode information">
          <span className="note-mark">✓</span>
          <strong>Try it with sample data</strong>
          <span>No accounts connected. Nothing gets sent or paid.</span>
        </div>
      </section>

      <section className="section" id="automations">
        <div className="section-title">
          <div><span className="eyebrow">CHOOSE A WORKFLOW</span><h2>What needs doing?</h2></div>
          <span className="small-count">03 WORKFLOWS</span>
        </div>
        <div className="workflow-grid">
          {workflows.map((workflow, index) => (
            <button
              type="button"
              key={workflow.id}
              className={`workflow-card ${active === workflow.id ? "is-active" : ""}`}
              onClick={() => { setActive(workflow.id); setResult(null); setError(""); }}
              aria-pressed={active === workflow.id}
            >
              <span className="card-index">0{index + 1} / {workflow.label}</span>
              <h3>{workflow.title}</h3>
              <p>{workflow.description}</p>
              <span className="card-link">{active === workflow.id ? "Selected" : "View workflow"} <Arrow /></span>
            </button>
          ))}
        </div>
      </section>

      <section className="workbench" aria-live="polite">
        <div className="workbench-heading">
          <div><span className="eyebrow">WORKFLOW PREVIEW</span><h2>{selected.title}</h2></div>
          <button className="primary-button" type="button" onClick={() => runWorkflow(active)} disabled={running}>
            {running ? "Running…" : "Run sample"} <Arrow />
          </button>
        </div>
        {error && <p className="error-message" role="alert">{error}</p>}
        {!result && <div className="empty-state">{running ? "Checking sample records…" : "Run this workflow to see its findings and checks."}</div>}
        {result && (
          <div className="result-area">
            <div className="result-summary"><strong>{result.summary}</strong><span>Sample run complete</span></div>
            <div className="metrics-grid">
              {result.metrics.map((metric) => <div className="metric" key={metric.label}><span>{metric.label}</span><strong>{metric.value}</strong></div>)}
            </div>
            <div className="findings-list">
              <h3>Findings <span>{result.findings.length}</span></h3>
              {result.findings.map((finding) => (
                <article className="finding" key={finding.id}>
                  <i className={`severity ${finding.severity}`} />
                  <div><strong>{finding.title}</strong><p>{finding.detail}</p><small>{finding.action}</small></div>
                  <span className="severity-text">{finding.severity}</span>
                </article>
              ))}
            </div>
            <details className="execution-trace"><summary>Execution details</summary>{result.trace.map((line, index) => <p key={index}>{String(index + 1).padStart(2, "0")}　{line}</p>)}</details>
            <p className="safe-note">Sample data only. No external records or services were changed.</p>
          </div>
        )}
      </section>

      <section className="message-section" id="messages">
        <div className="message-intro"><span className="eyebrow">MESSAGE DRAFTS</span><h2>Sound like you.</h2><p>Prepare a payment reminder in your preferred tone.</p></div>
        <div className="message-panel">
          <div className="message-controls">
            <label>Channel<select value={channel} onChange={(event) => { setChannel(event.target.value as "email" | "whatsapp"); setDraft(""); }}><option value="email">Email</option><option value="whatsapp">WhatsApp</option></select></label>
            <label>Tone<select value={tone} onChange={(event) => { setTone(event.target.value); setDraft(""); }}>{tones.map((item) => <option key={item}>{item}</option>)}</select></label>
          </div>
          <button className="primary-button draft-button" type="button" onClick={createDraft} disabled={drafting}>{drafting ? "Preparing…" : "Create draft"} <Arrow /></button>
          {draft && <div className="draft-result"><div><strong>Draft ready</strong><span>Not sent</span></div><p>{draft}</p><button type="button" onClick={() => navigator.clipboard?.writeText(draft)}>Copy draft</button></div>}
        </div>
        <p className="message-disclaimer">Drafts use sample details and server-side templates. Sending is disabled.</p>
      </section>

      <footer className="footer"><span>WORKMATE</span><span>Sample mode · No live integrations</span></footer>
    </main>
  );
}
