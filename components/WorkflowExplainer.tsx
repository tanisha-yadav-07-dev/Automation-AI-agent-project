"use client";

import { useEffect, useRef, useState } from "react";

type ExplainerStep = { title: string; body: string; screen: string; detail: string; status: string };
type ExplainerConfig = { label: string; headline: string; steps: [ExplainerStep, ExplainerStep, ExplainerStep, ExplainerStep] };

const explainers: Record<string, ExplainerConfig> = {
  "01": { label: "LEAD RESPONSE", headline: "From first message to a quote-ready lead", steps: [
    { title: "A customer message arrives", body: "A late-night request comes in with details scattered across a message.", screen: "CUSTOMER MESSAGE", detail: "“Our kitchen sink pipe burst tonight. Can someone come tomorrow?”", status: "NEW REQUEST" },
    { title: "Important details are extracted", body: "The workflow identifies the service, urgency, contact details and address—and flags anything missing.", screen: "LEAD DETAILS", detail: "Emergency plumbing · High urgency · Address and phone checked", status: "DETAILS ORGANISED" },
    { title: "Availability and pricing are checked", body: "Business rules compare the request with configured rates and available slots. Unverified details stay clearly marked.", screen: "BUSINESS CHECKS", detail: "Sample callout: £85 · Sample opening: tomorrow, 8:30 AM", status: "CHECKS COMPLETE" },
    { title: "You review the reply", body: "A clear response is drafted for your approval. No booking is confirmed and no message is sent automatically.", screen: "REPLY DRAFT", detail: "Review the quote, confirm the slot, then decide whether to send.", status: "AWAITING YOU" },
  ]},
  "02": { label: "EMAIL ORGANISER", headline: "From messy email to a clean customer record", steps: [
    { title: "A messy email comes in", body: "Customer details arrive as free text instead of a neat form or spreadsheet row.", screen: "INCOMING EMAIL", detail: "“Booked David for a deep clean next Tue… 4 bed, 2 bath…”", status: "UNSTRUCTURED" },
    { title: "Fields are separated", body: "Names, contact details, service, property details and notes are mapped into consistent fields.", screen: "STRUCTURED RECORD", detail: "Customer · Phone · Service · Bedrooms · Address · Notes", status: "FIELDS EXTRACTED" },
    { title: "Missing information is flagged", body: "Required fields are checked. Missing details are highlighted instead of silently guessed.", screen: "DATA QUALITY CHECK", detail: "Pet status or arrival time may still need confirmation.", status: "GAPS FLAGGED" },
    { title: "A clarification is prepared", body: "The workflow drafts one focused question and leaves the record ready for a person to review.", screen: "CLARIFICATION DRAFT", detail: "Check the details, edit the question and choose whether to send.", status: "AWAITING YOU" },
  ]},
  "03": { label: "REVIEW TRIAGE", headline: "From customer feedback to the right follow-up", steps: [
    { title: "Customer feedback arrives", body: "A rating and comment are captured together so the issue is not judged by the star score alone.", screen: "CUSTOMER FEEDBACK", detail: "2 stars · “Technician arrived late and left mud on the rug.”", status: "FEEDBACK RECEIVED" },
    { title: "The issue is identified", body: "The workflow classifies the feedback and highlights the service problem for the owner.", screen: "ISSUE DETECTED", detail: "Late arrival · Property condition · Needs owner attention", status: "ISSUE CLASSIFIED" },
    { title: "A fair follow-up is prepared", body: "The owner gets a private service-recovery alert. Positive feedback can receive an optional public review invitation; honest reviews are never filtered or blocked.", screen: "FOLLOW-UP ROUTE", detail: "Owner alert + response draft · No review gating", status: "ROUTE PREPARED" },
    { title: "You approve the response", body: "Review the wording and decide how to respond. Nothing is posted or sent by this sample.", screen: "OWNER REVIEW", detail: "Edit the response, then choose the next step yourself.", status: "AWAITING YOU" },
  ]},
  "04": { label: "INVOICE MATCHING", headline: "From supplier bill to a safer payment decision", steps: [
    { title: "A supplier invoice arrives", body: "The bill is read alongside the purchase order and goods-received record.", screen: "SUPPLIER INVOICE", detail: "Invoice INV-884 · 12 copper valves · $48 each", status: "INVOICE RECEIVED" },
    { title: "Three records are compared", body: "The billed quantity and price are checked against what was ordered and received.", screen: "THREE-WAY MATCH", detail: "PO: 10 units · Delivery: 10 units · Invoice: 12 units", status: "MISMATCH FOUND" },
    { title: "Exceptions are highlighted", body: "The difference is calculated and duplicate references are checked against the available ledger data.", screen: "EXCEPTION REPORT", detail: "2 extra units · $96 variance · Human review required", status: "REVIEW REQUIRED" },
    { title: "You decide what happens next", body: "A payment hold recommendation and supplier query are prepared for review. No payment is made or blocked in a real system.", screen: "PAYMENT REVIEW", detail: "Check the evidence and approve or reject the proposed follow-up.", status: "AWAITING YOU" },
  ]},
  "05": { label: "JOB DISPATCH", headline: "From approved quote to a job-ready handoff", steps: [
    { title: "An approved job email arrives", body: "The workflow reads the approved quote, requested work, location and preferred date.", screen: "APPROVED JOB EMAIL", detail: "Quote #408 · 2 heat pump units · Thursday morning", status: "JOB REQUEST" },
    { title: "A job card is assembled", body: "Customer, site, scope and requested timing are organised into one handoff.", screen: "JOB CARD", detail: "Customer · Address · Work scope · Requested date", status: "JOB STRUCTURED" },
    { title: "Stock and team fit are checked", body: "Required materials are compared with sample stock and a suitable team slot is suggested.", screen: "READINESS CHECK", detail: "2 units needed · 1 in sample stock · Supplier follow-up needed", status: "SHORTAGE FLAGGED" },
    { title: "You approve the job pack", body: "A draft supplier request, schedule suggestion and deposit details are shown for human review.", screen: "JOB PACK REVIEW", detail: "Confirm stock, timing and customer details before dispatch.", status: "AWAITING YOU" },
  ]},
  "06": { label: "REVENUE AUDIT", headline: "From scattered records to recoverable revenue", steps: [
    { title: "Business records are gathered", body: "Calendar, customer and billing records are brought together for a sample reconciliation.", screen: "BUSINESS RECORDS", detail: "Completed jobs · Invoices · Repeat orders · Crew time", status: "RECORDS LOADED" },
    { title: "Records are cross-checked", body: "The workflow looks for completed work without an invoice, overdue repeat orders and hours beyond the quote.", screen: "CROSS-CHECK", detail: "Job #102 · Apex Dental · Job #109", status: "RECONCILIATION RUN" },
    { title: "Potential revenue leaks are surfaced", body: "Each finding is quantified where the source data supports it, with assumptions kept visible.", screen: "REVENUE FINDINGS", detail: "Unbilled work · Late reorder · Extra crew hours", status: "FINDINGS READY" },
    { title: "You choose the recovery action", body: "The workflow prepares follow-up suggestions for review instead of issuing invoices or contacting customers.", screen: "OWNER ACTION LIST", detail: "Verify each finding, then approve the next action.", status: "AWAITING YOU" },
  ]},
};

export default function WorkflowExplainer({ number }: { number: string }) {
  const config = explainers[number];
  const [active, setActive] = useState(0);
  const stepRefs = useRef<Array<HTMLElement | null>>([]);

  useEffect(() => {
    const nodes = stepRefs.current.filter(Boolean) as HTMLElement[];
    if (!nodes.length) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a,b) => b.intersectionRatio-a.intersectionRatio);
      if (visible[0]) {
        const index = nodes.indexOf(visible[0].target as HTMLElement);
        if (index >= 0) setActive(index);
      }
    }, { rootMargin: "-34% 0px -42% 0px", threshold: [0, .15, .35, .6] });
    nodes.forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [number]);

  if (!config) return null;
  const current = config.steps[active];

  return <section className="explainer-section" aria-label={`How ${config.label.toLowerCase()} works`}>
    <div className="explainer-heading"><span className="eyebrow">HOW IT HELPS · {config.label}</span><h2>{config.headline}</h2><p>Scroll through the steps. The workflow preview changes to show what happens at each stage.</p></div>
    <div className="explainer-layout">
      <div className="explainer-visual-wrap">
        <div className={`explainer-visual stage-${active}`} aria-live="polite">
          <div className="explainer-window">
            <div className="explainer-window-top"><span className="explainer-window-mark">w.</span><span>WORKMATE WORKFLOW</span><span className="explainer-live"><i/> SAMPLE</span></div>
            <div className="explainer-screen-label">{current.screen}</div>
            <div key={active} className="explainer-screen-card">
              <div className="explainer-card-icon">{active===0?"↳":active===1?"⌘":active===2?"✓":"✳"}</div>
              <div className="explainer-card-copy"><strong>{current.title}</strong><p>{current.detail}</p></div>
            </div>
            <div className="explainer-flow">
              {config.steps.map((step,index)=><div className={`explainer-flow-step ${index<active?"done":index===active?"current":""}`} key={step.title}><span>{index<active?"✓":index+1}</span><i/></div>)}
            </div>
            <div className="explainer-window-bottom"><span className="explainer-state"><i/>{current.status}</span><span>STEP 0{active+1} / 04</span></div>
          </div>
          <div className="explainer-orbit orbit-one"/><div className="explainer-orbit orbit-two"/>
        </div>
        <p className="explainer-visual-caption">A visual walkthrough using illustrative sample data. No external action is triggered.</p>
      </div>
      <div className="explainer-steps">
        {config.steps.map((step,index)=><article key={step.title} ref={node=>{stepRefs.current[index]=node;}} className={`explainer-step ${active===index?"active":""} ${active>index?"passed":""}`} aria-current={active===index?"step":undefined}>
          <span className="explainer-step-number">{String(index+1).padStart(2,"0")}</span>
          <div><h3>{step.title}</h3><p>{step.body}</p></div>
        </article>)}
      </div>
    </div>
  </section>;
}
