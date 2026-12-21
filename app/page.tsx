"use client";

import { useMemo, useState } from "react";

type Tab = "overview" | "automations" | "agents" | "runs";
type RunStep = { title: string; detail: string; status: "complete" | "waiting" | "blocked" };

const initialSteps: RunStep[] = [
  { title: "Lead received", detail: "Sample form submission validated", status: "complete" },
  { title: "Classify request", detail: "Agent categorized the lead as a product inquiry", status: "complete" },
  { title: "Check CRM record", detail: "Duplicate check completed against sample records", status: "complete" },
  { title: "Prepare follow-up", detail: "Draft created; no message has been sent", status: "waiting" },
  { title: "Human approval", detail: "External action requires an explicit reviewer decision", status: "blocked" }
];

const workflows = [
  { name: "Lead intake & qualification", trigger: "New form submission", kind: "Agent + automation", runs: "128", success: "98.4%", status: "Active" },
  { name: "Invoice follow-up", trigger: "Daily at 09:00", kind: "Automation", runs: "64", success: "100%", status: "Active" },
  { name: "Meeting action items", trigger: "New meeting transcript", kind: "Agent + automation", runs: "42", success: "95.2%", status: "Paused" }
];

const agents = [
  { name: "Lead qualification agent", purpose: "Classifies inbound requests and recommends next steps", tools: "CRM lookup · lead scoring", state: "Ready" },
  { name: "Support triage agent", purpose: "Finds relevant help content and routes unresolved cases", tools: "Knowledge search · ticket draft", state: "Draft" }
];

function Icon({ name }: { name: string }) {
  const common = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    workflow: <><rect x="3" y="4" width="6" height="6" rx="1.5"/><rect x="15" y="14" width="6" height="6" rx="1.5"/><path d="M9 7h3a3 3 0 0 1 3 3v4"/></>,
    bot: <><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9 17h6"/></>,
    activity: <><path d="M3 12h4l3-8 4 16 3-8h4"/></>,
    play: <path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    chevron: <path d="m9 18 6-6-6-6"/>
  };
  return <svg {...common} aria-hidden="true">{paths[name] ?? paths.grid}</svg>;
}

export default function Dashboard() {
  const [tab, setTab] = useState<Tab>("overview");
  const [steps, setSteps] = useState<RunStep[]>(initialSteps);
  const [runStarted, setRunStarted] = useState(false);
  const [notice, setNotice] = useState("");

  const completed = useMemo(() => steps.filter((step) => step.status === "complete").length, [steps]);

  function runDemo() {
    setRunStarted(true);
    setSteps(initialSteps);
    setNotice("Demo replay started. This is simulated data; no external service was called.");
  }

  function approveDemo() {
    setSteps((current) => current.map((step, index) => index === 3
      ? { ...step, status: "complete", detail: "Draft approved in the local demonstration" }
      : index === 4
        ? { ...step, status: "complete", detail: "Approval recorded locally; no email was sent" }
        : step));
    setNotice("Approval simulated locally. No external action was executed.");
  }

  const navItems: { id: Tab; label: string; icon: string }[] = [
    { id: "overview", label: "Overview", icon: "grid" },
    { id: "automations", label: "Automations", icon: "workflow" },
    { id: "agents", label: "AI agents", icon: "bot" },
    { id: "runs", label: "Execution runs", icon: "activity" }
  ];

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Flowstate home">
          <span className="brand-mark"><span /></span>
          <span>flowstate<span className="brand-dot">.</span></span>
        </a>
        <div className="workspace-switcher">
          <div className="workspace-avatar">W</div>
          <div><strong>Workspace demo</strong><small>Personal workspace</small></div>
          <span className="switcher-chevron">⌄</span>
        </div>
        <p className="nav-caption">WORKSPACE</p>
        <nav className="main-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <button key={item.id} className={tab === item.id ? "nav-item active" : "nav-item"} onClick={() => setTab(item.id)}>
              <Icon name={item.icon}/><span>{item.label}</span>
              {item.id === "runs" && <span className="nav-count">3</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="security-note"><Icon name="shield"/><div><strong>Security baseline</strong><small>Demo environment · no live credentials</small></div></div>
          <button className="profile-row" onClick={() => setNotice("Workspace settings will be added with authenticated workspaces.")}>
            <div className="profile-avatar">T</div><div><strong>Tanisha</strong><small>Builder workspace</small></div><span>···</span>
          </button>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">Workspace <Icon name="chevron"/> <strong>{navItems.find((item) => item.id === tab)?.label}</strong></div>
          <div className="topbar-actions"><span className="demo-pill"><span/> DEMO MODE</span><button className="icon-button" aria-label="Notifications" onClick={() => setNotice("No new notifications.")}>◌</button><div className="top-avatar">T</div></div>
        </header>

        <div className="content">
          <div className="page-heading">
            <div><p className="eyebrow">BUSINESS OPERATIONS</p><h1>{tab === "overview" ? "Good work starts with a clear view." : navItems.find((item) => item.id === tab)?.label}</h1><p className="page-subtitle">{tab === "overview" ? "Orchestrate reliable workflows. Give agents the right tools, not unlimited access." : "Explore the sample workspace. All records and activity on this page are demonstration data."}</p></div>
            <button className="primary-button" onClick={() => { setTab("automations"); setNotice("Workflow creation is the next implementation milestone."); }}><Icon name="plus"/> New workflow</button>
          </div>

          {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss notice">×</button></div>}

          {tab === "overview" && <>
            <div className="metric-grid">
              <Metric label="Workflow runs" value="234" change="+12.8%" note="vs. previous 30 days" icon="activity"/>
              <Metric label="Successful runs" value="96.7%" change="+2.4%" note="across sample workflows" icon="check"/>
              <Metric label="Time reclaimed" value="18.4h" change="Est." note="illustrative demo estimate" icon="clock"/>
              <Metric label="Human approvals" value="12" change="Review" note="actions awaiting oversight" icon="shield"/>
            </div>

            <div className="section-grid">
              <section className="panel workflow-panel">
                <div className="panel-heading"><div><h2>Workflow activity</h2><p>Recent activity across your workspace</p></div><button className="text-button" onClick={() => setTab("runs")}>View runs <Icon name="arrow"/></button></div>
                <div className="activity-chart">
                  <div className="chart-y-labels"><span>40</span><span>30</span><span>20</span><span>10</span><span>0</span></div>
                  <div className="chart-area"><div className="chart-gridlines"><i/><i/><i/><i/><i/></div><div className="bars">{[35,52,42,68,48,76,58,88,63,72,50,92,67,82,59,75,94,70,84,62,78,96,72,86].map((height, index) => <span key={index} style={{ height: height + "%" }} />)}</div><div className="chart-x-labels"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div></div>
                </div>
                <div className="chart-legend"><span><i className="legend-blue"/> Successful</span><span><i className="legend-muted"/> Needs review</span><small>Illustrative sample data</small></div>
              </section>

              <section className="panel replay-panel">
                <div className="panel-heading"><div><h2>Execution replay</h2><p>Inspect a workflow, step by step</p></div><span className="live-dot">SAMPLE</span></div>
                <div className="replay-title"><div className="replay-icon"><Icon name="workflow"/></div><div><strong>Lead qualification</strong><small>Run ID · demo_8F2A1</small></div></div>
                <div className="step-list">{steps.map((step, index) => <div className="step-row" key={step.title}><div className={"step-marker " + step.status}>{step.status === "complete" ? <Icon name="check"/> : step.status === "waiting" ? <Icon name="clock"/> : <span>{index + 1}</span>}</div><div className="step-copy"><strong>{step.title}</strong><small>{step.detail}</small></div><span className={"step-status " + step.status}>{step.status === "complete" ? "Done" : step.status === "waiting" ? "Review" : "Blocked"}</span></div>)}</div>
                <div className="replay-actions"><button className="secondary-button" onClick={runDemo}><Icon name="play"/> {runStarted ? "Replay again" : "Run demo"}</button><button className="approve-button" onClick={approveDemo} disabled={completed === steps.length}>Approve sample</button></div>
                <p className="demo-disclaimer">Local simulation only. No external messages or records are changed.</p>
              </section>
            </div>

            <section className="panel table-panel">
              <div className="panel-heading"><div><h2>Workflows</h2><p>Your most-used business processes</p></div><button className="text-button" onClick={() => setTab("automations")}>All workflows <Icon name="arrow"/></button></div>
              <WorkflowTable/>
            </section>
          </>}

          {tab === "automations" && <section className="panel table-panel"><div className="panel-heading"><div><h2>Automation engine</h2><p>Predictable rules and actions run without an LLM deciding every step.</p></div><span className="status-chip">RULE-BASED</span></div><WorkflowTable/><div className="feature-strip"><div><Icon name="workflow"/><strong>Triggers & schedules</strong><small>Start from events, webhooks, or time.</small></div><div><Icon name="check"/><strong>Conditions & actions</strong><small>Deterministic branching and API calls.</small></div><div><Icon name="clock"/><strong>Retries & idempotency</strong><small>Recover safely without duplicate effects.</small></div></div></section>}

          {tab === "agents" && <section className="panel table-panel"><div className="panel-heading"><div><h2>Agent workspace</h2><p>Reasoning is separated from execution permissions.</p></div><span className="status-chip purple">AGENT RUNTIME</span></div><div className="agent-grid">{agents.map((agent) => <article className="agent-card" key={agent.name}><div className="agent-card-top"><div className="agent-symbol"><Icon name="bot"/></div><span className="status-chip">{agent.state}</span></div><h3>{agent.name}</h3><p>{agent.purpose}</p><div className="tool-list"><span>ALLOWED TOOLS</span><strong>{agent.tools}</strong></div><button className="secondary-button full-button" onClick={() => setNotice("Agent configuration UI is planned. No agent is currently executing.")}>Inspect agent <Icon name="arrow"/></button></article>)}</div><div className="byok-callout"><div className="byok-icon"><Icon name="shield"/></div><div><strong>Bring your own model key — planned</strong><p>Provider credentials will be stored and used server-side only. This demo does not request or store API keys.</p></div><span className="planned-tag">ROADMAP</span></div></section>}

          {tab === "runs" && <section className="panel table-panel"><div className="panel-heading"><div><h2>Execution history</h2><p>Inspect sample runs, decisions, approvals, and failures.</p></div><span className="status-chip">SAMPLE EVENTS</span></div><div className="run-history">{["Lead qualification · demo_8F2A1","Invoice reminder · demo_7C1D4","Meeting summary · demo_2B9E0"].map((run, index) => <div className="run-history-row" key={run}><div className={"run-icon " + (index === 1 ? "warning" : "")}><Icon name={index === 1 ? "clock" : "check"}/></div><div><strong>{run}</strong><small>{index === 0 ? "Approval required · 5 steps" : index === 1 ? "Completed · 3 steps" : "Completed · 4 steps"}</small></div><span>{index === 0 ? "Needs review" : "Completed"}</span><button className="row-arrow" onClick={() => { setTab("overview"); setNotice("Selected sample run is shown in the execution replay panel."); }} aria-label="Open run"><Icon name="arrow"/></button></div>)}</div></section>}

          <footer className="footer"><span>FLOWSTATE <b>·</b> AUTOMATION & AGENT STUDIO</span><span>Proof-of-work build <b>·</b> Sample data only</span></footer>
        </div>
      </section>
    </main>
  );
}

function Metric({ label, value, change, note, icon }: { label: string; value: string; change: string; note: string; icon: string }) {
  return <article className="metric-card"><div className="metric-top"><span>{label}</span><i><Icon name={icon}/></i></div><div className="metric-value">{value}<small>{change}</small></div><p>{note}</p></article>;
}

function WorkflowTable() {
  return <div className="table-wrap"><table><thead><tr><th>WORKFLOW</th><th>TRIGGER</th><th>EXECUTION TYPE</th><th>RUNS</th><th>SUCCESS</th><th>STATUS</th></tr></thead><tbody>{workflows.map((workflow) => <tr key={workflow.name}><td><strong>{workflow.name}</strong></td><td>{workflow.trigger}</td><td><span className="type-label">{workflow.kind}</span></td><td>{workflow.runs}</td><td>{workflow.success}</td><td><span className={"workflow-status " + (workflow.status === "Active" ? "active" : "paused")}><i/>{workflow.status}</span></td></tr>)}</tbody></table></div>;
}
