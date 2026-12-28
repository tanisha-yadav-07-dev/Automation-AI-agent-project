"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Script from "next/script";
import Link from "next/link";
import { useParams } from "next/navigation";
import WorkflowExplainer from "@/components/WorkflowExplainer";

type TurnstileOptions = {
  sitekey: string;
  action: string;
  size?: "invisible" | "normal" | "compact" | "flexible";
  execution?: "render" | "execute";
  appearance?: "always" | "execute" | "interaction-only";
  callback: (token: string) => void;
  "error-callback"?: (errorCode?: string) => void;
  "expired-callback"?: () => void;
};
declare global {
  interface Window {
    turnstile?: {
      render: (container: string | HTMLElement, options: TurnstileOptions) => string;
      execute: (widgetId: string) => void;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

type Tab = { title: string; eyebrow: string; lines: string[] };
type Demo = { title: string; description: string; benefit: string; prompt: string; approval: string };
type LeadAIResult = { name:string; phone:string; service:string; address:string; urgency:string; requestedTime:string; bookingIntent:"new_request"|"says_already_booked"|"asks_to_book"|"unclear"; missing:string[]; reply:string };
const demos: Record<string, Demo> = {
  "01": { title: "Instant quote & lead responder", description: "Turn a customer message into an organised lead, a practical availability check and a reply draft. Edit the message to see what changes.", benefit: "Respond sooner without losing control of the quote or booking.", prompt: "Edit the urgency, service or address to see how the reply adapts.", approval: "Approve reply draft" },
  "02": { title: "Email-to-spreadsheet organiser", description: "Turn a messy customer note into clean fields, flag missing details and prepare one focused clarification.", benefit: "Stop copying customer details between messages and spreadsheets.", prompt: "Paste any messy email or remove the phone number to test missing-information detection.", approval: "Approve clarification draft" },
  "03": { title: "Smart review filter", description: "Read customer feedback, identify the issue and route the next step without suppressing honest public reviews.", benefit: "Catch service problems early and give unhappy customers a private route to resolution.", prompt: "Switch the rating or edit the comment to watch the recommended route change.", approval: "Approve owner alert and response draft" },
  "04": { title: "3-way supplier invoice matcher", description: "Compare an editable supplier bill with a fixed purchase order and delivery record before payment.", benefit: "Catch price and quantity differences before approving a supplier payment.", prompt: "Change the billed quantity, price or invoice number to trigger a mismatch or duplicate check.", approval: "Approve payment hold and dispute draft" },
  "05": { title: "Email-to-job & materials dispatcher", description: "Turn an approved job email into a job card, stock check, suggested team slot and deposit draft.", benefit: "Reduce handoff admin and avoid dispatching a team without the required materials.", prompt: "Change the quantity, address or requested day to see the job checks recalculate.", approval: "Approve job pack for review" },
  "06": { title: "Revenue leak & margin auditor", description: "Compare sample calendar, CRM and billing records to identify unbilled work, slipping repeat orders and scope changes.", benefit: "Find revenue that may be missed before the month or job is closed.", prompt: "Edit a status, number of days or logged hours to see the findings update.", approval: "Approve recovery actions for review" },
};

const money = (value: number, currency = "USD") => new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number.isFinite(value) ? value : 0);
const findAddress = (value: string) => value.match(/\b\d{1,5}\s+[\w .'-]+(?:Street|St|Road|Rd|Avenue|Ave|Lane|Ln)\b/i)?.[0] || "";
const findPhone = (value: string) => value.match(/(?:\+?\d[\d\s().-]{7,}\d)/)?.[0]?.trim() || "";
function Arrow(){return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>}

export default function AutomationTestPage() {
  const params = useParams<{ slug: string }>();
  const number = String(params.slug || "").replace(/^0+/, "").padStart(2, "0");
  const demo = demos[number];
  const [showLeadWelcome, setShowLeadWelcome] = useState(false);
  const pageEndRef = useRef<HTMLElement | null>(null);
  const [message, setMessage] = useState(number === "02" ? "Hey, booked in David Miller for full house deep clean next Tue. His number is 555-019-2834, 4 bed 2 bath, address 88 Pine Rd. Needs carpet steam too. Forgot to ask if he has pets." : "Hi, I'm Sarah (07700 900412). Our kitchen sink pipe burst tonight at 14 Oak Lane. Can someone come tomorrow morning? How much is a callout?");
  const [rating, setRating] = useState("2");
  const [comment, setComment] = useState("Technician arrived 40 mins late and left mud on the hallway rug.");
  const [quantity, setQuantity] = useState("12");
  const [unitPrice, setUnitPrice] = useState("48");
  const [invoiceId, setInvoiceId] = useState("INV-884");
  const [jobEmail, setJobEmail] = useState("Approved Quote #408 for 14 Oak Ave. Need 2x Heat Pump Units installed Thursday morning. Please confirm slot and send deposit invoice. - Mark (07700 900192)");
  const [unbilledStatus, setUnbilledStatus] = useState("Unbilled");
  const [unbilledAmount, setUnbilledAmount] = useState("320");
  const [repeatDays, setRepeatDays] = useState("48");
  const [loggedHours, setLoggedHours] = useState("7");
  const [quotedHours, setQuotedHours] = useState("4");
  const [stage, setStage] = useState(-1);
  const [activeTab, setActiveTab] = useState(0);
  const [approved, setApproved] = useState(false);
  const [aiLead, setAiLead] = useState<LeadAIResult | null>(null);
  const [aiLeadState, setAiLeadState] = useState<"idle"|"loading"|"ready"|"error">("idle");
  const [aiLeadError, setAiLeadError] = useState("");
  const currentMessage = useRef(message);
  currentMessage.current = message;
  const turnstileWidgetId = useRef<string | null>(null);
  const pendingLeadRun = useRef(false);
  const turnstileTimeout = useRef<number | null>(null);
  const clearTurnstileTimeout = () => { if (turnstileTimeout.current !== null) { window.clearTimeout(turnstileTimeout.current); turnstileTimeout.current = null; } };

  const parsed01 = useMemo(() => {
    const name = message.match(/(?:I'm|I am|this is|name is)\s+([A-Z][a-z]+)/i)?.[1] || message.match(/^\s*Hi[, ]+([A-Z][a-z]+)/i)?.[1] || "Customer";
    const address = findAddress(message);
    const phone = findPhone(message);
    const service = /sink|pipe|leak|plumb/i.test(message) ? "Emergency plumbing leak" : /heat pump|heating|boiler/i.test(message) ? "Heating service" : /clean/i.test(message) ? "Cleaning service" : /repair|broken|burst/i.test(message) ? "Repair request" : "Service to confirm";
    const urgent = /burst|leak|emergency|tonight|urgent|asap/i.test(message);
    const missing = [!address ? "service address" : "", !phone ? "phone number" : ""].filter(Boolean);
    const reply = missing.length
      ? `Hi ${name}, thanks for contacting us. We can help with your ${service.toLowerCase()}. Before we confirm a slot, could you share your ${missing.join(" and ")}?`
      : `Hi ${name}, thanks for contacting us. Our sample callout rate is £85 and the next sample opening is tomorrow at 8:30 AM. We have your address as ${address}. Please confirm that this suits you and we can prepare the booking for approval.`;
    return { name, address, phone, service, urgent, missing, reply };
  }, [message]);

  const parsed02 = useMemo(() => {
    const name = message.match(/(?:booked in|for|client:?|customer:?|name is)\s+([A-Z][a-z]+\s+[A-Z][a-z]+)/i)?.[1] || "Needs confirmation";
    const phone = findPhone(message);
    const address = findAddress(message);
    const service = /deep clean/i.test(message) ? "Full house deep clean" : /clean/i.test(message) ? "Cleaning service" : /install/i.test(message) ? "Installation" : "Needs confirmation";
    const beds = message.match(/(\d+)\s*bed/i)?.[1] || "Not supplied";
    const baths = message.match(/(\d+)\s*bath/i)?.[1] || "Not supplied";
    const missing = [!phone ? "Phone number" : "", !address ? "Service address" : "", !/pet/i.test(message) ? "Pet status" : "", !/\b(?:\d{1,2}(?::\d{2})?\s?(?:am|pm)|morning|afternoon|arrival time)\b/i.test(message) ? "Arrival time" : ""].filter(Boolean);
    const clarification = `Hi ${name === "Needs confirmation" ? "there" : name.split(" ")[0]}, could you confirm ${missing.length ? missing.join(" and ").toLowerCase() : "the details above"} so we can finish organising your booking?`;
    return { name, phone: phone || "Missing", address: address || "Missing", service, beds, baths, notes: /carpet/i.test(message) ? "Carpet steam requested" : "No extra notes detected", missing, clarification };
  }, [message]);

  const tabs: Tab[] = useMemo(() => {
    if (number === "01") {
      const lead = aiLead;
      const missing = lead?.missing || parsed01.missing;
      return [
        { title: "Lead understood", eyebrow: "01 · GROQ AI EXTRACTION", lines: [`Name: ${lead?.name || parsed01.name}`, `Phone: ${lead?.phone || parsed01.phone || "Not provided"}`, `Service: ${lead?.service || parsed01.service}`, `Urgency: ${lead?.urgency || (parsed01.urgent ? "High · urgent request" : "Standard · needs triage")}`, `Address: ${lead?.address || parsed01.address || "Missing — request before dispatch"}`, `Booking status: ${lead?.bookingIntent === "says_already_booked" ? "Customer says already booked · not verified in a booking system" : lead?.bookingIntent === "asks_to_book" ? "Customer asks to book · no booking created" : lead?.bookingIntent === "new_request" ? "New request · not booked" : lead?.bookingIntent === "unclear" ? "Needs human clarification" : "Not classified yet"}`, `Requested time: ${lead?.requestedTime || "Not stated"}`] },
        { title: "Availability & price", eyebrow: "02 · DEMO BUSINESS RULES", lines: ["Illustrative callout rate: £85", "Illustrative opening: Tomorrow · 8:30 AM", "Sample values only. A real calendar and pricing connection is required for live availability."] },
        { title: "Customer reply", eyebrow: "03 · DRAFT — OWNER APPROVAL", lines: [lead?.reply || parsed01.reply, missing.length ? `Still needed: ${missing.join(", ")}.` : "Details extracted. Confirm the sample slot before creating a real booking.", "No booking is created and no message is sent by this demo."] },
      ];
    }
    if (number === "02") return [
      { title: "Spreadsheet row", eyebrow: "01 · STRUCTURED FIELDS", lines: [`Client: ${parsed02.name}`, `Phone: ${parsed02.phone}`, `Service: ${parsed02.service}`, `Bedrooms / bathrooms: ${parsed02.beds} / ${parsed02.baths}`, `Address: ${parsed02.address}`, `Notes: ${parsed02.notes}`] },
      { title: "Missing info flags", eyebrow: "02 · DATA QUALITY", lines: parsed02.missing.length ? [`⚠ Missing: ${parsed02.missing.join(" & ")}`, "Record status: Needs clarification before scheduling."] : ["No required details are missing in this sample.", "Record status: Ready for a human data-quality check."] },
      { title: "Clarification draft", eyebrow: "03 · DRAFT ONLY", lines: [parsed02.clarification, "No message is sent by this demo."] },
    ];
    if (number === "03") {
      const positive = rating === "5";
      const issue = /late|delay/i.test(comment) ? "Late arrival" : /mud|dirty|mess|clean/i.test(comment) ? "Cleanup / property condition" : /damage|broken/i.test(comment) ? "Damage concern" : "Customer feedback needs review";
      return [
        { title: "Sentiment check", eyebrow: "01 · FEEDBACK TRIAGE", lines: [`Rating: ${rating} stars`, `Issue detected: ${positive ? "No negative issue indicated by rating" : issue}`, `Comment: “${comment || "No comment supplied"}”`] },
        { title: "Public vs private route", eyebrow: "02 · ROUTING RULE", lines: positive ? ["Suggested route: Offer the customer an optional, honest public review invitation.", "No review is gated or blocked. The customer remains free to post any review."] : ["Suggested route: Private service-recovery alert to the owner.", "No public review link is inserted into this recovery message.", "This is routing assistance, not review suppression."] },
        { title: "Owner alert & response", eyebrow: "03 · DRAFT ONLY", lines: positive ? ["Owner note: Positive experience reported. A thank-you follow-up can be prepared.", "Draft: Thanks for sharing your feedback. We appreciate you choosing us."] : [`Owner alert: ${issue} reported in a ${rating}-star review.`, "Draft apology: I'm sorry your experience fell short. Thank you for telling us. We'd like to understand what happened and put it right."] },
      ];
    }
    if (number === "04") {
      const q = Number(quantity), price = Number(unitPrice);
      const valid = quantity.trim() !== "" && unitPrice.trim() !== "" && Number.isFinite(q) && Number.isFinite(price) && q >= 0 && price >= 0;
      const billed = valid ? q * price : 0, po = 10 * 45, delta = billed - po;
      const duplicate = /INV-OLD-001|INV-883|INV-884-PAID/i.test(invoiceId.trim());
      return [
        { title: "Line-by-line audit", eyebrow: "01 · THREE-WAY MATCH", lines: ["Locked PO: 10 × $45.00 = $450.00", "Delivery record: 10 units received", valid ? `Supplier bill: ${q} × ${money(price)} = ${money(billed)}` : "Enter valid non-negative quantity and price.", valid && delta !== 0 ? `⚠ Mismatch: ${delta > 0 ? "+" : ""}${money(delta)} vs. PO / delivered quantity.` : valid ? "No total variance against the locked PO value." : "Waiting for valid bill values."] },
        { title: "Duplicate check", eyebrow: "02 · INVOICE ID CHECK", lines: [`Invoice: ${invoiceId || "Not entered"}`, duplicate ? "🚫 Duplicate blocked in this sample: reference is on the known prior-invoice list." : "Unique in the local sample list — no prior payment record found.", "A real duplicate check requires your accounting ledger."] },
        { title: "Payment hold & dispute", eyebrow: "03 · HUMAN CONTROL", lines: [duplicate || (valid && delta > 0) ? "Payment status: HOLD — human review required." : "Payment status: REVIEW — verify the invoice before approval.", valid && delta !== 0 ? `Draft dispute: Our PO is 10 units at $45 ($450 total), but invoice ${invoiceId || "(reference missing)"} shows ${q} units at ${money(price)} (${money(billed)}). The difference is ${money(delta)}. Please issue a corrected invoice or explain the variance.` : "Draft note: Please confirm the billed quantity and unit price against PO and delivery records.", "No payment is initiated or blocked in an accounting system by this demo."] },
      ];
    }
    if (number === "05") {
      const qty = Number(jobEmail.match(/\b(\d+)\s*x\s*Heat Pump/i)?.[1] || jobEmail.match(/\b(\d+)\s*heat pump/i)?.[1] || "1");
      const day = jobEmail.match(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/i)?.[1] || "Requested day to confirm";
      const address = findAddress(jobEmail) || "Missing — confirm address";
      const name = jobEmail.match(/-\s*([A-Z][a-z]+)\s*\(/)?.[1] || "Customer";
      const job = jobEmail.match(/Quote\s*#?(\d+)/i)?.[1] || "Needs reference";
      const shortage = Math.max(0, qty - 1);
      return [
        { title: "Job board", eyebrow: "01 · DRAFT JOB CARD", lines: [`Job #${job} — ${name}`, `Site: ${address}`, `Requested: ${day} morning`, `Scope: ${qty} heat pump unit(s) · approved quote email`] },
        { title: "Warehouse stock", eyebrow: "02 · SAMPLE STOCK CHECK", lines: [`Requested: ${qty} heat pump unit(s)`, "Sample stock available: 1 unit", shortage ? `⚠ Short by ${shortage} unit(s) — supplier PO draft prepared for review.` : "Sample stock covers the requested quantity.", "Stock values are illustrative, not connected inventory."] },
        { title: "Team calendar", eyebrow: "03 · SAMPLE TEAM MATCH", lines: [`Suggested technician: Alex · North Zone`, `Sample slot: ${day} · 9:00 AM – 12:00 PM`, "Travel, skills and availability must be verified in a live calendar before assignment."] },
        { title: "Deposit invoice", eyebrow: "04 · APPROVAL REQUIRED", lines: ["Sample deposit amount: $450", "Draft deposit invoice and client confirmation email prepared.", "Status: Waiting for human approval — no invoice or payment link has been created."] },
      ];
    }
    const amount = Number(unbilledAmount), days = Number(repeatDays), logged = Number(loggedHours), quoted = Number(quotedHours);
    const extra = Math.max(0, logged - quoted);
    return [
      { title: "Unbilled work catch", eyebrow: "01 · CALENDAR ↔ BILLING", lines: [`Job #102 · HVAC tune-up · ${unbilledStatus}`, unbilledStatus === "Unbilled" ? `⚠ Potential missed invoice: ${money(amount)}` : "Invoice status is marked billed — no unbilled amount flagged.", "Draft invoice can be prepared for owner review; no invoice is issued."] },
      { title: "Slipping repeat client", eyebrow: "02 · CRM ↔ ORDER HISTORY", lines: [`Client: Apex Dental · usual order every 30 days`, `Last order: ${days} days ago`, days > 30 ? `⚠ ${days - 30} days overdue — prepare a friendly reorder check-in.` : "No reorder delay detected against the 30-day sample cycle."] },
      { title: "Scope creep alert", eyebrow: "03 · QUOTE ↔ CREW LOG", lines: [`Job #109 · quoted: ${quoted} hours · crew logged: ${logged} hours`, extra > 0 ? `⚠ ${extra} extra hour(s) · sample value ${money(extra * 90)} at $90/hour.` : "No hours above the quoted scope detected.", "Flag for owner review before final billing closes."] },
    ];
  }, [number, parsed01, parsed02, aiLead, rating, comment, quantity, unitPrice, invoiceId, jobEmail, unbilledStatus, unbilledAmount, repeatDays, loggedHours, quotedHours]);

  useEffect(() => {
    if (number !== "05") return;
    const target = pageEndRef.current;
    if (!target) return;
    let opened = false;
    const observer = new IntersectionObserver(entries => {
      if (opened || !entries.some(entry => entry.isIntersecting)) return;
      opened = true;
      setShowLeadWelcome(true);
      observer.disconnect();
    }, { root: null, threshold: 0.15 });
    observer.observe(target);
    return () => observer.disconnect();
  }, [number]);

  useEffect(() => {
    if (stage < 0 || stage >= tabs.length) return;
    const timer = window.setTimeout(() => setStage(current => current + 1), 520);
    return () => window.clearTimeout(timer);
  }, [stage, tabs.length]);

  function changed() { setStage(-1); setActiveTab(0); setApproved(false); if(number==="01"){setAiLead(null);setAiLeadState("idle");setAiLeadError("");} }
  async function submitLead(token: string) {
    pendingLeadRun.current = false;
    try {
      const response = await fetch("/api/automation/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: currentMessage.current, turnstileToken: token })
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = data && typeof data === "object" && "error" in data &&
          typeof (data as {error?:unknown}).error === "string"
          ? (data as {error:string}).error
          : "The AI service returned an unexpected response. Please retry.";
        throw new Error(message);
      }
      if (!data || typeof data !== "object" || !("name" in data) || !("reply" in data) || !("bookingIntent" in data)) {
        throw new Error("The AI service returned incomplete lead details. Please retry.");
      }
      clearTurnstileTimeout();
      setAiLead(data as LeadAIResult);
      setAiLeadState("ready");
    } catch (error) {
      clearTurnstileTimeout();
      setAiLeadState("error");
      setAiLeadError(error instanceof Error ? error.message : "The AI request failed. Please retry.");
    } finally {
      if (turnstileWidgetId.current && window.turnstile) window.turnstile.reset(turnstileWidgetId.current);
    }
  }

  function runWorkflow() {
    setApproved(false);
    setActiveTab(0);
    setStage(0);
    if (number !== "01") return;
    setAiLead(null);
    setAiLeadError("");
    setAiLeadState("loading");
    pendingLeadRun.current = true;
    if (!turnstileWidgetId.current || !window.turnstile) {
      pendingLeadRun.current = false;
      setAiLeadState("error");
      setAiLeadError("Security verification is still loading. Please wait a moment and retry.");
      return;
    }
    try {
      window.turnstile.execute(turnstileWidgetId.current);
      clearTurnstileTimeout();
      turnstileTimeout.current = window.setTimeout(() => {
        if (!pendingLeadRun.current) return;
        pendingLeadRun.current = false;
        setAiLeadState("error");
        setAiLeadError("Cloudflare did not complete the security check. Please retry; the AI request was not sent.");
        if (turnstileWidgetId.current && window.turnstile) window.turnstile.reset(turnstileWidgetId.current);
      }, 12000);
    } catch {
      clearTurnstileTimeout();
      pendingLeadRun.current = false;
      setAiLeadState("error");
      setAiLeadError("Security verification could not start. Please refresh and retry.");
    }
  }
  function approve() { setApproved(true); }

  if (!demo) return <main className="page-shell detail-page"><Link className="brand" href="/">workmate<span>.</span></Link><h1>Automation not found</h1><Link href="/">Back to automations</Link></main>;

  return <main className="page-shell detail-page workspace-page">
    <header className="site-header"><Link className="brand" href="/">workmate<span>.</span></Link><Link className="header-link" href="/">← All automations</Link></header>
    {number === "05" && showLeadWelcome ? <div className="lead-welcome-backdrop" role="presentation">
      <section className="lead-welcome-modal" role="dialog" aria-modal="true" aria-labelledby="lead-welcome-title" aria-describedby="lead-welcome-copy">
        <span className="eyebrow">A QUICK WAY TO GET STARTED</span>
        <h2 id="lead-welcome-title">Want to see how this works?</h2>
        <p id="lead-welcome-copy">Go to the bottom of the homepage (call-to-action section) and enter your message and Gmail address, then click Send.</p>
        <div className="lead-welcome-actions">
          <a className="primary-button" href="https://automation-ai-agent-project.vercel.app/#contact">Go to the CTA section <Arrow /></a>
          <button className="lead-welcome-dismiss" type="button" onClick={() => setShowLeadWelcome(false)}>Stay on this demo</button>
        </div>
      </section>
    </div> : null}

    <section className="workspace-intro">
      <span className="eyebrow">AUTOMATION {number} / INTERACTIVE SAMPLE</span>{number === "05" ? <span className="workflow-featured-tag">FEATURED · CONNECTED JOB WORKFLOW</span> : null}
      <h1>{demo.title}</h1>
      <p>{demo.description}</p>
      <div className="workspace-benefit"><strong>Why it matters</strong><span>{demo.benefit}</span></div>
    </section>

    <WorkflowExplainer number={number} />

    {number === "01" ? <section className="lead-simple" aria-label="Try the lead responder">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => {
          if (turnstileWidgetId.current) return;
          if (!window.turnstile) {
            setAiLeadState("error");
            setAiLeadError("Cloudflare security verification did not initialise. Refresh and retry.");
            return;
          }
          const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
          if (!siteKey) {
            setAiLeadState("error");
            setAiLeadError("Turnstile Site Key is not configured for this deployment.");
            return;
          }
          turnstileWidgetId.current = window.turnstile.render("#groq-turnstile", {
            sitekey: siteKey,
            size: "invisible",
            action: "groq_lead",
            callback: (token: string) => {
              clearTurnstileTimeout();
              if (pendingLeadRun.current) void submitLead(token);
            },
            "error-callback": (errorCode?: string) => {
              clearTurnstileTimeout();
              pendingLeadRun.current = false;
              setAiLeadState("error");
              // Cloudflare error codes are diagnostic identifiers, not secrets.
              const code = typeof errorCode === "string" && /^[0-9]{6}$/.test(errorCode) ? errorCode : "";
              setAiLeadError(code
                ? `Cloudflare could not issue a verification token (error ${code}). Check the Turnstile widget hostname and site key configuration, then retry.`
                : "Cloudflare could not issue a verification token. Check the Turnstile widget hostname and site key configuration, then retry.");
              try { if (turnstileWidgetId.current && window.turnstile) window.turnstile.reset(turnstileWidgetId.current); } catch { /* Retry remains available. */ }
            },
            "expired-callback": () => {
              clearTurnstileTimeout();
              pendingLeadRun.current = false;
              setAiLeadState("error");
              setAiLeadError("Security verification expired. Please retry.");
            }
          });
        }}
        onError={() => {
          clearTurnstileTimeout();
          pendingLeadRun.current = false;
          setAiLeadState("error");
          setAiLeadError("Cloudflare security verification could not load. Please retry later.");
        }}
      />
      <div id="groq-turnstile" aria-hidden="true" />
      <div className="lead-simple-heading"><span className="eyebrow">TRY IT WITH A CUSTOMER MESSAGE</span><h2>What did your customer say?</h2><p>Paste a real-style enquiry. Workmate will organise the details and prepare a reply for you.</p></div>
      <label className="lead-message-box"><span> CUSTOMER MESSAGE </span><textarea value={message} maxLength={3000} rows={7} placeholder="Example: Hi, our kitchen sink is leaking. Can someone come tomorrow? My address is..." onChange={e=>{setMessage(e.target.value);changed()}} /></label>
      <div className="lead-run-row"><span>Use fictional customer details for this demo.</span><button className="primary-button" type="button" onClick={runWorkflow} disabled={aiLeadState==="loading"}>{aiLeadState==="loading"?"Reading message…":"Automate this message"} <Arrow/></button></div>
      {aiLeadState==="error"?<p className="lead-error" role="alert">{aiLeadError}</p>:null}
      {aiLeadState==="loading"?<div className="lead-result lead-loading" role="status"><span className="waiting-pulse">●</span><strong>Workmate is reading the customer message…</strong></div>:null}
      {aiLead ? <div className="lead-result" aria-live="polite">
        <div className="lead-result-top"><div><span className="eyebrow">READY FOR YOUR REVIEW</span><h3>Here’s what Workmate picked up</h3></div><span className="lead-ready">✓ Organised</span></div>
        <div className="lead-facts">
          <div><small>CUSTOMER</small><strong>{aiLead.name || "Not provided"}</strong></div>
          <div><small>PHONE</small><strong>{aiLead.phone || "Not provided"}</strong></div>
          <div><small>SERVICE</small><strong>{aiLead.service || "Needs confirmation"}</strong></div>
          <div><small>URGENCY</small><strong>{aiLead.urgency || "Needs review"}</strong></div>
          <div><small>ADDRESS</small><strong>{aiLead.address || "Not provided"}</strong></div>
          <div><small>REQUESTED TIME</small><strong>{aiLead.requestedTime || "Not specified"}</strong></div>
        </div>
        {aiLead.missing.length ? <p className="lead-missing">Still needed: {aiLead.missing.join(", ")}.</p>:null}
        <div className="lead-reply"><span className="eyebrow">REPLY DRAFT</span><p>{aiLead.reply}</p></div>
        <div className="lead-approve-row"><span>{approved?"You approved this draft in the demo. Nothing has been sent.":"Check the details before using this reply."}</span><button type="button" className="approval-button" onClick={approve} disabled={approved}>{approved?"Approved ✓":"Approve reply draft"}</button></div>
      </div>:null}
      <p className="lead-demo-boundary">Demo only: AI extracts the message and drafts a reply. It does not check a live calendar, create a booking or send a message.</p>
    </section> : null}

    {number !== "01" && number !== "02" && number !== "03" && number !== "04" && number !== "05" && number !== "06" ? <>

    <section className="live-workspace" aria-label="Interactive automation workspace">
      <div className="workspace-heading"><div><span className="eyebrow">EDIT INPUT · WATCH OUTPUT</span><h2>Live workflow workspace</h2></div><span className="sample-status"><i/> SAMPLE DATA ONLY</span></div>
      <div className="workspace-grid">
        <section className="workspace-pane input-pane">
          <div className="pane-heading"><div><span className="pane-index">01</span><div><h3>Messy input</h3><p>Edit anything. Break it on purpose.</p></div></div><span className="edit-indicator">EDITABLE</span></div>
          <p className="input-instruction">{demo.prompt}</p>
          {number === "01" || number === "02" ? <label className="workspace-field"><span>{number === "01" ? "CUSTOMER MESSAGE" : "MESSY CUSTOMER EMAIL / NOTE"}</span><textarea value={message} maxLength={3000} rows={9} onChange={e=>{setMessage(e.target.value);changed()}} /></label> : null}
          {number === "03" ? <><fieldset className="workspace-rating"><legend>Customer rating</legend><label><input type="radio" name="rating" value="5" checked={rating==="5"} onChange={e=>{setRating(e.target.value);changed()}}/> 5 Stars</label><label><input type="radio" name="rating" value="2" checked={rating==="2"} onChange={e=>{setRating(e.target.value);changed()}}/> 2 Stars</label></fieldset><label className="workspace-field"><span>CUSTOMER COMMENT</span><textarea value={comment} maxLength={1200} rows={7} onChange={e=>{setComment(e.target.value);changed()}} /></label></> : null}
          {number === "04" ? <><div className="locked-record"><span>LOCKED · ORIGINAL PURCHASE ORDER</span><strong>10 × Copper Valves @ $45.00 = $450.00</strong><small>Delivery record: 10 units received</small></div><div className="editable-record"><span>EDITABLE · SUPPLIER BILL</span><label>Quantity<input inputMode="decimal" value={quantity} maxLength={12} onChange={e=>{setQuantity(e.target.value);changed()}} /></label><label>Unit price (USD)<input inputMode="decimal" value={unitPrice} maxLength={12} onChange={e=>{setUnitPrice(e.target.value);changed()}} /></label><label>Invoice number<input value={invoiceId} maxLength={40} onChange={e=>{setInvoiceId(e.target.value);changed()}} /></label></div></> : null}
          {number === "05" ? <label className="workspace-field"><span>APPROVED JOB EMAIL</span><textarea value={jobEmail} maxLength={2000} rows={9} onChange={e=>{setJobEmail(e.target.value);changed()}} /></label> : null}
          {number === "06" ? <div className="editable-record records-stack"><span>EDITABLE · SAMPLE BUSINESS RECORDS</span><div className="record-line"><strong>Job #102 · HVAC tune-up</strong><label>Invoice status<select value={unbilledStatus} onChange={e=>{setUnbilledStatus(e.target.value);changed()}}><option>Unbilled</option><option>Billed</option></select></label><label>Amount (USD)<input inputMode="decimal" value={unbilledAmount} maxLength={12} onChange={e=>{setUnbilledAmount(e.target.value);changed()}} /></label></div><div className="record-line"><strong>Client: Apex Dental</strong><small>Usual order: every 30 days</small><label>Days since last order<input inputMode="numeric" value={repeatDays} maxLength={8} onChange={e=>{setRepeatDays(e.target.value);changed()}} /></label></div><div className="record-line"><strong>Job #109 · Roof patch</strong><label>Quoted hours<input inputMode="decimal" value={quotedHours} maxLength={8} onChange={e=>{setQuotedHours(e.target.value);changed()}} /></label><label>Crew logged hours<input inputMode="decimal" value={loggedHours} maxLength={8} onChange={e=>{setLoggedHours(e.target.value);changed()}} /></label></div></div> : null}
          <button className="primary-button run-workflow" type="button" onClick={runWorkflow}><span>{stage >= 0 && stage < tabs.length ? "Re-run workflow" : number === "01" ? "Run AI-assisted sample" : "Run sample workflow"}</span><Arrow/></button>
          <p className="pane-footnote">{number === "01" ? "This sample message is sent to Groq for AI extraction. Use fictional data only. No live booking, calendar or messaging account is connected." : "Your edits stay in this browser session. No business inbox, calendar, booking or accounting account is connected."}</p>{number === "01" ? <p className={"ai-run-status "+(aiLeadState==="error"?"error":"")} aria-live="polite">{aiLeadState==="loading" ? "AI is reading the customer message…" : aiLeadState==="ready" ? "AI extraction complete. Availability remains sample data." : aiLeadState==="error" ? aiLeadError : "Groq AI runs when you start this test. The API key stays on the server."}</p> : null}
        </section>

        <section className="workspace-pane output-pane">
          <div className="pane-heading"><div><span className="pane-index">02</span><div><h3>Workflow output</h3><p>Watch each step fill, then review the draft.</p></div></div><span className={stage >= tabs.length ? "output-indicator complete" : "output-indicator"}>{stage >= tabs.length ? "READY FOR REVIEW" : stage >= 0 ? "RUNNING" : "LIVE PREVIEW"}</span></div>
          <div className="workflow-tabs" role="tablist" aria-label="Workflow output steps">
            {tabs.map((tab,index)=><button key={tab.title} type="button" role="tab" aria-selected={activeTab===index} className={`workflow-tab ${activeTab===index?"selected":""} ${stage>index?"filled":""}`} onClick={()=>setActiveTab(index)}><span>{String(index+1).padStart(2,"0")}</span>{tab.title}<i>{stage>index?"✓":stage===index?"●":"○"}</i></button>)}
          </div>
          <div className="tab-output" role="tabpanel">
            {stage > activeTab ? <><span className="tab-eyebrow">{tabs[activeTab]?.eyebrow}</span><h4>{tabs[activeTab]?.title}</h4>{tabs[activeTab]?.lines.map((line,index)=><p key={index} className={/⚠|🚫|HOLD|overdue|extra hour|Missing:/i.test(line)?"output-warning":/draft|ready|no .*sent|no .*created|sample/i.test(line)?"output-note":""}>{line}</p>)}</> : <div className="tab-waiting"><span className="waiting-pulse">●</span><strong>{stage < 0 ? "Ready to process your edits" : "Processing this step…"}</strong><p>{stage < 0 ? "Run the workflow to watch this tab fill. Change the input at any time and run it again." : "The next output is being prepared from your edited sample input."}</p></div>}
          </div>
          <div className="workflow-progress" aria-label={`${Math.max(0,Math.min(stage,tabs.length))} of ${tabs.length} steps completed`}><div><span>WORKFLOW PROGRESS</span><strong>{Math.max(0,Math.min(stage,tabs.length))}/{tabs.length} steps</strong></div><div className="progress-track"><i style={{width:`${Math.max(0,Math.min(100,(stage/tabs.length)*100))}%`}}/></div></div>
          <div className="human-approval">
            <span className="approval-lock">HUMAN APPROVAL REQUIRED</span>
            <p>{stage >= tabs.length ? "The sample workflow is ready. Review the output before approving this draft." : "Run the workflow to fill each step. Nothing proceeds without a human review."}</p>
            <button type="button" className="approval-button" disabled={stage < tabs.length} onClick={approve}>{approved ? "Marked approved in demo ✓" : demo.approval}</button>
            {approved ? <small>Demo approval recorded locally only. No message, payment, booking or order was sent.</small> : null}
          </div>
        </section>
      </div>
      <div className="workspace-safety"><strong>Demo boundary</strong><span>Sample data only. This workspace does not connect to your inbox, calendar, CRM, accounting or supplier systems. Approval is simulated and does not trigger an external action.</span></div>
    </section>
    </> : null}

    <footer ref={pageEndRef} className="footer"><span>WORKMATE</span><span><Link href="/">Back to home</Link> · Sample mode</span></footer>
  </main>;
}
