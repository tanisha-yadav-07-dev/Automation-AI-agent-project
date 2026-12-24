"use client";
import { useEffect, useRef, useState } from "react";
import "./WorkflowExplainer.css";

type Step = { title:string; body:string; screen:string; detail:string; status:string };
type Config = { label:string; headline:string; steps:[Step,Step,Step,Step] };
const make = (label:string,headline:string,items:string[][]):Config => ({label,headline,steps:items.map(x=>({title:x[0],body:x[1],screen:x[2],detail:x[3],status:x[4]})) as Config["steps"]});
const explainers:Record<string,Config> = {
"01":make("LEAD RESPONSE","From first message to a quote-ready lead",[
["A customer message arrives","A late-night request comes in with details scattered across a message.","CUSTOMER MESSAGE","Our kitchen sink pipe burst tonight. Can someone come tomorrow?","NEW REQUEST"],
["Important details are extracted","The workflow identifies the service, urgency, contact details and address—and flags anything missing.","LEAD DETAILS","Emergency plumbing · High urgency · Address and phone checked","DETAILS ORGANISED"],
["Availability and pricing are checked","Business rules compare the request with configured rates and available slots. Unverified details stay clearly marked.","BUSINESS CHECKS","Sample callout: £85 · Sample opening: tomorrow, 8:30 AM","CHECKS COMPLETE"],
["You review the reply","A clear response is drafted for your approval. No booking is confirmed and no message is sent automatically.","REPLY DRAFT","Review the quote, confirm the slot, then decide whether to send.","AWAITING YOU"]]),
"02":make("EMAIL ORGANISER","From messy email to a clean customer record",[
["A messy email comes in","Customer details arrive as free text instead of a neat form or spreadsheet row.","INCOMING EMAIL","Booked David for a deep clean next Tue… 4 bed, 2 bath…","UNSTRUCTURED"],
["Fields are separated","Names, contact details, service, property details and notes are mapped into consistent fields.","STRUCTURED RECORD","Customer · Phone · Service · Bedrooms · Address · Notes","FIELDS EXTRACTED"],
["Missing information is flagged","Required fields are checked. Missing details are highlighted instead of silently guessed.","DATA QUALITY CHECK","Pet status or arrival time may still need confirmation.","GAPS FLAGGED"],
["A clarification is prepared","The workflow drafts one focused question and leaves the record ready for a person to review.","CLARIFICATION DRAFT","Check the details, edit the question and choose whether to send.","AWAITING YOU"]]),
"03":make("REVIEW TRIAGE","From customer feedback to the right follow-up",[
["Customer feedback arrives","A rating and comment are captured together so the issue is not judged by the star score alone.","CUSTOMER FEEDBACK","2 stars · Technician arrived late and left mud on the rug.","FEEDBACK RECEIVED"],
["The issue is identified","The workflow classifies the feedback and highlights the service problem for the owner.","ISSUE DETECTED","Late arrival · Property condition · Needs owner attention","ISSUE CLASSIFIED"],
["A fair follow-up is prepared","The owner gets a private service-recovery alert. Positive feedback can receive an optional public review invitation; honest reviews are never filtered or blocked.","FOLLOW-UP ROUTE","Owner alert + response draft · No review gating","ROUTE PREPARED"],
["You approve the response","Review the wording and decide how to respond. Nothing is posted or sent by this sample.","OWNER REVIEW","Edit the response, then choose the next step yourself.","AWAITING YOU"]]),
"04":make("INVOICE MATCHING","From supplier bill to a safer payment decision",[
["A supplier invoice arrives","The bill is read alongside the purchase order and goods-received record.","SUPPLIER INVOICE","Invoice INV-884 · 12 copper valves · $48 each","INVOICE RECEIVED"],
["Three records are compared","The billed quantity and price are checked against what was ordered and received.","THREE-WAY MATCH","PO: 10 units · Delivery: 10 units · Invoice: 12 units","MISMATCH FOUND"],
["Exceptions are highlighted","The difference is calculated and duplicate references are checked against the available ledger data.","EXCEPTION REPORT","2 extra units · $96 variance · Human review required","REVIEW REQUIRED"],
["You decide what happens next","A payment hold recommendation and supplier query are prepared for review. No payment is made or blocked in a real system.","PAYMENT REVIEW","Check the evidence and approve or reject the proposed follow-up.","AWAITING YOU"]]),
"05":make("JOB DISPATCH","From approved quote to a job-ready handoff",[
["An approved job email arrives","The workflow reads the approved quote, requested work, location and preferred date.","APPROVED JOB EMAIL","Quote #408 · 2 heat pump units · Thursday morning","JOB REQUEST"],
["A job card is assembled","Customer, site, scope and requested timing are organised into one handoff.","JOB CARD","Customer · Address · Work scope · Requested date","JOB STRUCTURED"],
["Stock and team fit are checked","Required materials are compared with sample stock and a suitable team slot is suggested.","READINESS CHECK","2 units needed · 1 in sample stock · Supplier follow-up needed","SHORTAGE FLAGGED"],
["You approve the job pack","A draft supplier request, schedule suggestion and deposit details are shown for human review.","JOB PACK REVIEW","Confirm stock, timing and customer details before dispatch.","AWAITING YOU"]]),
"06":make("REVENUE AUDIT","From scattered records to recoverable revenue",[
["Business records are gathered","Calendar, customer and billing records are brought together for a sample reconciliation.","BUSINESS RECORDS","Completed jobs · Invoices · Repeat orders · Crew time","RECORDS LOADED"],
["Records are cross-checked","The workflow looks for completed work without an invoice, overdue repeat orders and hours beyond the quote.","CROSS-CHECK","Job #102 · Apex Dental · Job #109","RECONCILIATION RUN"],
["Potential revenue leaks are surfaced","Each finding is quantified where the source data supports it, with assumptions kept visible.","REVENUE FINDINGS","Unbilled work · Late reorder · Extra crew hours","FINDINGS READY"],
["You choose the recovery action","The workflow prepares follow-up suggestions for review instead of issuing invoices or contacting customers.","OWNER ACTION LIST","Verify each finding, then approve the next action.","AWAITING YOU"]])
};
const flows:Record<string,string[][][]> = {
"01":[[["Customer message"]],[["Extract details"],["Flag missing info"]],[["Check availability","Check pricing"]],[["Draft reply"],["You approve"]]],
"02":[[["Messy email"]],[["Separate fields"]],[["Complete fields","Missing fields"]],[["Draft one question"],["You approve"]]],
"03":[[["Rating + comment"]],[["Identify the issue"]],[["Owner alert","Response draft"]],[["You approve"]]],
"04":[[["Supplier invoice"]],[["Purchase order","Delivery record"],["Three-way match"]],[["Quantity difference","Duplicate check"]],[["Hold recommendation"],["You decide"]]],
"05":[[["Approved job email"]],[["Build job card"]],[["Stock check","Team slot"]],[["Job pack draft"],["You approve"]]],
"06":[[["Calendar","Customers","Billing"]],[["Cross-check records"]],[["Unbilled work","Late reorder","Extra hours"]],[["Action list"],["You choose"]]]
};
export default function WorkflowExplainer({number}:{number:string}) {
 const config=explainers[number], [active,setActive]=useState(0);
 const track=useRef<HTMLElement>(null), pin=useRef<HTMLDivElement>(null);
 const isPinned=()=>!!pin.current && getComputedStyle(pin.current).position==="sticky";
 useEffect(()=>{
  let frame=0;
  const update=()=>{frame=0;const el=track.current;if(!el||!pin.current||!isPinned())return;
   const distance=el.offsetHeight-pin.current.offsetHeight;if(distance<=0)return;
   const progress=Math.min(1,Math.max(0,-el.getBoundingClientRect().top/distance));
   const step=Math.min(3,Math.floor(progress*4));el.style.setProperty("--segment",String(Math.min(1,progress*4-step)));setActive(step);
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(update)};
  update();window.addEventListener("scroll",schedule,{passive:true});window.addEventListener("resize",schedule);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule)};
 },[number]);
 const select=(index:number)=>{const el=track.current;if(!el||!pin.current||!isPinned()){setActive(index);return}
  const distance=el.offsetHeight-pin.current.offsetHeight;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top+distance*(index+.5)/4,behavior:reduced?"auto":"smooth"});
 };
 if(!config||!flows[number])return null;
 return <section ref={track} className="wf-track" aria-label={"How "+config.label.toLowerCase()+" works"}>
  <div ref={pin} className="wf-pin">
   <div className="wf-left"><h2>{config.headline}</h2><p className="wf-intro">Scroll to follow each step. Sample data only, nothing is sent or paid.</p>
    <ol className="wf-steps">{config.steps.map((step,i)=><li key={step.title} className={i===active?"active":i<active?"passed":""}>
     <button type="button" aria-current={i===active?"step":undefined} onClick={()=>select(i)}>{step.title}</button>
     <div className="wf-body"><div><p>{step.body}</p></div></div>
    </li>)}</ol>
   </div>
   <div className="wf-canvas"><div className="wf-diagram">
    {flows[number].flatMap((rows,step)=>rows.map((nodes,r)=><div key={step+"-"+r} className={"wf-row "+(step<=active?"shown":"")} aria-hidden={step>active}>
     <div>{(step>0||r>0)&&<span className="wf-link"/>}
      <div className={"wf-nodes "+(nodes.length>1?"branch":"")}>{nodes.map(node=><span key={node} className={"wf-node "+(node.startsWith("You ")?"gate":step===active?"now":"")}>{node}</span>)}</div>
     </div>
    </div>))}
   </div></div>
  </div>
 </section>;
}
