"use client";
import { useEffect, useRef, useState } from "react";
import "./WorkflowExplainer.css";

type Stage={title:string;copy:string;node:string;status:string};
type Flow={eyebrow:string;headline:string;promise:string;live:string;needs:string;final:string;stages:Stage[]};
const flows:Record<string,Flow>={
"01":{eyebrow:"FROM FIRST MESSAGE TO A READY-TO-REVIEW LEAD",headline:"One messy message becomes a clear next step.",promise:"Instead of reading, retyping and checking three places yourself, the workflow organises the request and prepares a reply for your approval.",live:"Groq AI interprets the message when GROQ_API_KEY is configured. The displayed price and opening are fixed sample values.",needs:"A real booking calendar, service catalogue and messaging provider are required before live availability can be checked or a booking can be created.",final:"You approve the quote and slot. Nothing is booked or sent automatically.",stages:[
{title:"A customer message arrives",copy:"A customer explains the problem in their own words—even when details are scattered or misspelled.",node:"“Pipe burst tonight… can you come tomorrow?”",status:"CUSTOMER REQUEST"},
{title:"AI organises the details",copy:"AI extracts the service, contact details, urgency and booking intent. Missing information stays visible; it is not invented.",node:"Plumbing · Urgent · Contact · Address",status:"DETAILS ORGANISED"},
{title:"Price and availability are checked",copy:"The demo shows a sample rate and sample opening. A live calendar connection would be needed to check real slots.",node:"Sample £85 · Tomorrow 8:30 AM",status:"SAMPLE CHECK"},
{title:"A reply waits for your approval",copy:"A customer-friendly response is drafted. You confirm the details and choose what happens next.",node:"Reply draft → Owner approval",status:"AWAITING YOU"}]},
"02":{eyebrow:"FROM MESSY EMAIL TO AN ORGANISED CUSTOMER RECORD",headline:"Stop turning every customer email into a manual data-entry job.",promise:"A note becomes a consistent record, and the workflow asks only for information that is genuinely missing.",live:"The tester demonstrates field extraction, missing-information checks and a clarification draft from text you enter.",needs:"Automatic inbox reading and writing to Sheets, Excel or a CRM require those accounts and permissions to be connected.",final:"A person checks the record and clarification before it is saved or sent.",stages:[
{title:"An email lands",copy:"A customer sends a long, informal message with details in no particular order.",node:"“David… deep clean… 4 bed… carpet too…”",status:"MESSY INPUT"},
{title:"Details are separated",copy:"Names, phone numbers, address, service and notes are mapped into consistent fields.",node:"Name · Contact · Address · Service · Notes",status:"FIELDS EXTRACTED"},
{title:"Missing details are flagged",copy:"Required fields are checked. Unknown information is marked missing—not guessed.",node:"Pet status · Arrival time",status:"NEEDS CLARIFICATION"},
{title:"A clean handoff is prepared",copy:"A spreadsheet-ready row and one focused follow-up question are prepared for review.",node:"Clean row + clarification draft",status:"READY FOR REVIEW"}]},
"03":{eyebrow:"FROM CUSTOMER FEEDBACK TO A USEFUL OWNER RESPONSE",headline:"Spot the service problem before it becomes a bigger customer issue.",promise:"Feedback is read for what happened—not just its star rating—so the owner can respond with context.",live:"The tester classifies the sample comment, highlights the issue and drafts a service-recovery response.",needs:"Automatic review collection, owner notifications and replies require a connected review source and approved delivery channel.",final:"Customers remain free to leave honest public reviews. This workflow does not hide, block or selectively solicit reviews.",stages:[
{title:"Feedback comes in",copy:"A rating and written comment are considered together, so a low score is not the only signal.",node:"2 stars · “Late… mud on rug”",status:"FEEDBACK RECEIVED"},
{title:"The service issue is identified",copy:"The workflow highlights the service failure described in the customer's own words.",node:"Late arrival · Property left untidy",status:"ISSUE FOUND"},
{title:"The owner gets context",copy:"A private alert explains what went wrong and why it needs attention.",node:"Owner alert · Evidence · Priority",status:"OWNER ALERT DRAFT"},
{title:"A thoughtful reply is prepared",copy:"An apology and recovery response are drafted for the owner to review before sending.",node:"Response draft → Owner approval",status:"AWAITING YOU"}]},
"04":{eyebrow:"FROM SUPPLIER INVOICE TO A SAFER PAYMENT DECISION",headline:"Catch invoice differences while they are still easy to question.",promise:"The workflow checks the supplier bill against what you ordered and what arrived—instead of relying on someone to compare paperwork by eye.",live:"The tester recalculates quantity and price differences and demonstrates duplicate-reference checks against fixed sample records.",needs:"A live three-way match needs connected purchase orders, goods-received records and an accounting ledger. A real payment hold requires an authorised accounting integration.",final:"The demo only recommends a hold. It cannot block, approve or make a payment.",stages:[
{title:"The supplier bill arrives",copy:"The invoice contains the amount and quantity the supplier expects you to pay.",node:"Invoice · 12 valves × $48",status:"INVOICE RECEIVED"},
{title:"The original order is checked",copy:"The purchase order shows what your team agreed to buy.",node:"PO · 10 valves × $45",status:"ORDER FOUND"},
{title:"Delivery is checked too",copy:"The received quantity confirms what physically arrived—not just what was ordered.",node:"Goods received · 10 valves",status:"DELIVERY RECORD"},
{title:"Differences are flagged",copy:"The workflow calculates the variance and checks for duplicate invoice references.",node:"2 extra units · $96 variance",status:"EXCEPTION FOUND"},
{title:"You decide before payment",copy:"A supplier query and payment-review recommendation are prepared for a person to check.",node:"Payment review → Your decision",status:"AWAITING YOU"}]},
"05":{eyebrow:"FROM APPROVED QUOTE TO A JOB-READY HANDOFF",headline:"Turn a yes from the customer into a job your team can deliver.",promise:"The office does not need to copy a quote into a job card, ask the warehouse about stock and chase the calendar separately.",live:"The tester assembles a draft job card and demonstrates stock and schedule checks using illustrative records.",needs:"Live dispatch needs connected email, inventory, staff skills/availability and calendar systems. Deposits require an invoicing or payment provider.",final:"The owner confirms materials, team and timing before anything is dispatched or charged.",stages:[
{title:"A quote is approved",copy:"The accepted scope, address and requested date become the starting point.",node:"Approved quote · Scope · Site",status:"APPROVED REQUEST"},
{title:"A job card is assembled",copy:"Customer details and agreed work are placed into one handoff for the team.",node:"Customer · Site · Tasks · Date",status:"JOB PACK"},
{title:"Materials are checked",copy:"Required items are compared with sample stock; shortages are made visible.",node:"2 needed · 1 in sample stock",status:"SHORTAGE FLAGGED"},
{title:"A team slot is suggested",copy:"A sample team and time are proposed. A live system must verify actual availability and skills.",node:"Suggested team · Thursday AM",status:"SAMPLE SCHEDULE"},
{title:"The owner releases the job",copy:"The job pack and supplier or deposit drafts wait for a final human check.",node:"Review pack → Approve dispatch",status:"AWAITING YOU"}]},
"06":{eyebrow:"FROM SCATTERED RECORDS TO REVENUE THAT NEEDS ATTENTION",headline:"Find the small gaps that quietly cost a business money.",promise:"Completed work, repeat orders and crew hours are cross-checked to surface issues that are easy to miss when records live in different tools.",live:"The tester recalculates sample unbilled work, reorder timing and quoted-versus-logged hours.",needs:"Live auditing needs authorised calendar, CRM, job-management and billing data. Invoices and customer follow-ups require approved integrations.",final:"Findings are suggestions for review—not proof of debt and not permission to invoice a customer.",stages:[
{title:"Business records are gathered",copy:"Job status, customer history, invoices and crew time are brought into one review.",node:"Jobs · Customers · Billing · Time",status:"SAMPLE RECORDS"},
{title:"Completed work is checked",copy:"The workflow looks for completed work with no matching invoice.",node:"Completed job · No invoice found",status:"POTENTIAL GAP"},
{title:"Repeat work is compared",copy:"Ordering patterns are compared with the last recorded order date.",node:"Usual 30 days · Last order 48 days ago",status:"FOLLOW-UP CANDIDATE"},
{title:"Quoted and actual time are compared",copy:"Crew hours are checked against the agreed scope to reveal possible unbilled extras.",node:"Quoted 4h · Logged 7h",status:"SCOPE VARIANCE"},
{title:"You review the action list",copy:"Each finding includes its evidence and a suggested next step. You decide what is valid.",node:"Evidence → Owner review → Action",status:"AWAITING YOU"}]}
};
const videoUrl="https://raw.githubusercontent.com/tanisha-yadav-07-dev/Automation-AI-agent-project/main/Lead%20saved%20in%205%20seconds%20(online-video-cutter.com).mp4";
const reviewVideoUrl="https://raw.githubusercontent.com/tanisha-yadav-07-dev/Automation-AI-agent-project/main/Customer%20check-in%20after%20every%20job%20(online-video-cutter.com).mp4";
export default function WorkflowExplainer({number}:{number:string}){
 const flow=flows[number];const [active,setActive]=useState(0);const track=useRef<HTMLElement>(null);const pin=useRef<HTMLDivElement>(null);
 const pinned=()=>!!pin.current&&getComputedStyle(pin.current).position==="sticky";
 useEffect(()=>{setActive(0);if(number!=="02"&&number!=="06")return;const total=number==="06"?5:4;let frame=0;
  const update=()=>{frame=0;const el=track.current;if(!el||!pin.current||!pinned())return;const distance=el.offsetHeight-pin.current.offsetHeight;if(distance<=0)return;
   const progress=Math.min(1,Math.max(0,-el.getBoundingClientRect().top/distance));const step=Math.min(total-1,Math.floor(progress*total));
   el.style.setProperty("--segment",String(Math.min(1,progress*total-step)));setActive(step)};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(update)};update();window.addEventListener("scroll",schedule,{passive:true});window.addEventListener("resize",schedule);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule)};
 },[number]);
 const select=(index:number)=>{const el=track.current;if(!el||!pin.current||!pinned()){setActive(index);return}const total=number==="06"?5:4;const distance=el.offsetHeight-pin.current.offsetHeight;const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top+distance*(index+.5)/total,behavior:reduced?"instant":"smooth"})};
 if(!flow)return null;
 if(number==="01")return <section className="business-explainer lead-video-only" aria-label="Lead responder demonstration"><video className="workflow-demo-video lead-demo-video" src={videoUrl} autoPlay muted loop playsInline preload="auto" aria-label="Workmate lead responder demonstration"/></section>;
 if(number==="03")return <section className="review-video-only" aria-label="Customer feedback automation video">
  <video className="review-demo-video" src={reviewVideoUrl} autoPlay muted loop playsInline preload="metadata" controls aria-label="Customer check-in after every job"/>
  <p className="review-video-copy">Turn happy customers into honest public reviews, and turn unhappy feedback into a chance to put things right. Spot concerns early, respond personally and improve the next customer’s experience—without hiding or filtering genuine criticism.</p>
 </section>;
 if(number==="02"){
  const steps=[
   {title:"A messy email comes in",body:"A customer sends a free-form message with the job details mixed into ordinary conversation."},
   {title:"Important details are extracted",body:"The workflow separates the customer, phone number, service, property size, address and extra notes into consistent fields."},
   {title:"Missing information is flagged",body:"Required details are checked. Missing pet information or arrival time is highlighted instead of guessed."},
   {title:"A clean handoff is prepared",body:"A spreadsheet-ready row is paired with one short clarification draft. A person reviews it before anything is saved or sent."}
  ];
  const rows=[[["Messy customer email"]],[["Extracted customer fields"]],[["Complete fields","Missing information"]],[["Clean spreadsheet row"],["Clarification draft","Owner approval"]]];
  return <section ref={track} className="wf-track" aria-label="How the email organiser works"><div ref={pin} className="wf-pin">
   <div className="wf-left"><h2>From messy email to an organised customer record</h2><p className="wf-intro">Scroll to see how one customer email becomes a clean record—with missing details caught before handoff.</p>
    <ol className="wf-steps">{steps.map((step,i)=><li key={step.title} className={i===active?"active":i<active?"passed":""}><button type="button" aria-current={i===active?"step":undefined} onClick={()=>select(i)}>{step.title}</button><div className="wf-body"><div><p>{step.body}</p></div></div></li>)}</ol>
   </div>
   <div className="wf-canvas"><div className="wf-diagram">{rows.flatMap((group,step)=>group.map((nodes,r)=><div key={step+"-"+r} className={"wf-row "+(step<=active?"shown":"")} aria-hidden={step>active}><div>{(step>0||r>0)&&<span className="wf-link"/>}<div className={"wf-nodes "+(nodes.length>1?"branch":"")}>{nodes.map(node=><span key={node} className={"wf-node "+(node==="Owner approval"?"gate":step===active?"now":"")}>{node}</span>)}</div></div></div>))}</div></div>
  </div></section>;
 }
 if(number==="06"){
  const steps=[
   {title:"Bring the records together",body:"Completed jobs, invoices, supplier purchases and crew timesheets are lined up so you can see the same job across the business."},
   {title:"Catch completed work not invoiced",body:"A completed job with no matching invoice is flagged. This helps recover chargeable work that can get missed when the team is busy."},
   {title:"Spot reorder gaps before they disrupt jobs",body:"Usual purchase cycles are compared with the last order date, highlighting stock that may need checking before a crew arrives."},
   {title:"See where labour is eating the margin",body:"Quoted hours are compared with actual timesheets. Overruns become visible while you can still review the estimate, scope and job cost."},
   {title:"Review the money and decide the next action",body:"You receive an evidence-backed exception list: what happened, the source record, estimated value at risk and a suggested follow-up. Nothing is invoiced or ordered automatically."}
  ];
  const rows=[["Jobs, invoices, purchases, timesheets"],["Completed jobs","Invoice register"],["Purchase history","Reorder interval"],["Quoted labour","Actual timesheets"],["Exceptions","Value at risk","Owner approval"]];
  return <section ref={track} className="wf-track wf-track-06" aria-label="How the revenue leak and margin audit works"><div ref={pin} className="wf-pin">
   <div className="wf-left"><h2>Find the money slipping through the gaps.</h2><p className="wf-intro">Five checks turn scattered operating records into a practical owner review.</p>
    <ol className="wf-steps">{steps.map((step,i)=><li key={step.title} className={i===active?"active":i<active?"passed":""}><button type="button" aria-current={i===active?"step":undefined} onClick={()=>select(i)}>{step.title}</button><div className="wf-body"><div><p>{step.body}</p></div></div></li>)}</ol>
    <div className="wf-owner-value wf-owner-value-pinned"><span className="eyebrow">WHY A LOCAL BUSINESS OWNER USES THIS</span><p>Recover revenue from completed jobs that were never invoiced. Catch supplier reorder gaps before they delay a booked job. See when extra crew hours are quietly eroding gross margin. Replace end-of-month spreadsheet chasing with an evidence-backed action list you can approve.</p></div>
   </div>
   <div className="wf-canvas wf-canvas-06"><div className="wf-diagram">{rows.map((nodes,i)=><div key={i} className={"wf-row "+(i<=active?"shown":"")} aria-hidden={i>active}><div>{i>0?<span className="wf-link"/>:null}<div className={"wf-nodes "+(nodes.length>1?"branch":"")}>{nodes.map(node=><span key={node} className={"wf-node "+(i===active?"now":"")+(node==="Owner approval"?" gate":"")}>{node}</span>)}</div></div></div>)}</div></div>
  </div>
  <div className="integration-boundary"><div><span className="eyebrow">WHAT THIS DEMO SHOWS</span><p>{flow.live}</p></div><div><span className="eyebrow">WHAT A LIVE CONNECTION NEEDS</span><p>{flow.needs}</p></div></div><p className="explainer-final">{flow.final}</p>
 </section>;
 }
 return <section className={"business-explainer "+(number==="04"?"invoice-matcher-explainer":"")} aria-label={"How "+flow.headline}>
  {number==="04" ? <img className="invoice-matcher-hero" src="/invoice-matcher-original.jpg" alt="Original illustrated invoice dashboard showing a woman reviewing supplier invoices and payment status." width="1344" height="756" loading="eager" decoding="async"/> : null}
  <header className="business-explainer-head"><span className="eyebrow">{flow.eyebrow}</span><h2>{flow.headline}</h2><p>{flow.promise}</p></header>
  <div className="business-flow-layout"><div className="business-flow-diagram" aria-label="Workflow diagram"><div className="business-flow-source"><span>START</span><strong>{({"03":"Customer review","04":"Supplier invoice","05":"Approved quote","06":"Business records"} as Record<string,string>)[number]}</strong></div><div className="business-flow-connector"/>
   {flow.stages.map((stage,index)=><div className={"business-flow-node "+(index===active?"active":"")+(index===flow.stages.length-1?" approval":"")} key={stage.title}><button type="button" onClick={()=>setActive(index)} aria-pressed={index===active}><span className="business-flow-index">{String(index+1).padStart(2,"0")}</span><span className="business-flow-node-copy"><strong>{stage.node}</strong><small>{stage.status}</small></span><span className="business-flow-arrow">→</span></button>{index<flow.stages.length-1?<div className="business-flow-connector"/>:null}</div>)}
  </div>
  <aside className="business-flow-explanation"><span className="eyebrow">WHAT HAPPENS AT THIS POINT</span><span className="business-flow-step-count">STEP {active+1} / {flow.stages.length}</span><h3>{flow.stages[active].title}</h3><p>{flow.stages[active].copy}</p><div className="business-flow-status">{flow.stages[active].status}</div><div className="business-flow-dots">{flow.stages.map((stage,index)=><button type="button" key={stage.title} onClick={()=>setActive(index)} aria-label={"Show step "+(index+1)} aria-pressed={active===index}/>)}</div></aside></div>
  <div className="integration-boundary"><div><span className="eyebrow">WHAT THIS DEMO CAN SHOW</span><p>{flow.live}</p></div><div><span className="eyebrow">WHAT NEEDS A REAL CONNECTION</span><p>{flow.needs}</p></div></div><p className="explainer-final">{flow.final}</p>
 </section>;
}