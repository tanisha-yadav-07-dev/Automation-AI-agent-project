"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";

type Demo = { title: string; description: string; benefit: string; intro: string; };
const demos: Record<string, Demo> = {
  "01": { title: "Instant quote & lead responder", description: "Turn a late-night customer enquiry into a clear first reply and an organised lead, so good opportunities do not go cold while you are busy.", benefit: "Respond sooner and keep every new enquiry organised.", intro: "Paste a customer message. The demo will extract the request and prepare a reply." },
  "02": { title: "Email-to-spreadsheet organiser", description: "Convert unstructured customer messages into consistent contact and job details, without manually copying every field.", benefit: "Spend less time on data entry and spot missing details early.", intro: "Paste a customer email or message to extract its key fields." },
  "03": { title: "Smart review filter", description: "Create the right follow-up for a customer experience: invite happy customers to leave feedback and route unhappy experiences to a private service-recovery step.", benefit: "Build your reputation while giving unhappy customers a direct route to resolution.", intro: "Choose a sample customer rating to see the suggested next step." },
  "04": { title: "3-way supplier invoice matcher", description: "Compare a supplier invoice with its purchase order and delivery record before payment. Flag quantity and price differences or duplicate bills.", benefit: "Catch overbilling and duplicate payments before money leaves the business.", intro: "Run the check against three fixed sample supplier bills." },
  "05": { title: "Email-to-job & materials dispatcher", description: "Turn an approved job email into a job record, check material availability, suggest a technician slot and prepare the next paperwork for owner approval.", benefit: "Reduce job handoff admin and avoid sending technicians without the right materials.", intro: "Choose the approved sample job and review the four handoff checks." },
  "06": { title: "Revenue leak & margin auditor", description: "Compare sample calendar, customer and billing records to find completed work that was not invoiced, customers due to reorder and extra work missing from the quote.", benefit: "Recover missed revenue and catch margin leakage before closing a job.", intro: "Scan the connected sample records for revenue and retention gaps." },
};
function Arrow(){return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>}

export default function AutomationTestPage(){
 const params=useParams<{slug:string}>();
 const slug=String(params.slug||"").replace(/^0+/,"")||"0";
 const number=slug.padStart(2,"0");
 const demo=demos[number];
 const [input,setInput]=useState("Hi, I'm Priya. I need an urgent AC repair tomorrow afternoon at 14 Oak Street. Please send me a quote.");
 const [rating,setRating]=useState("5");
 const [job,setJob]=useState("Approved quote #402 — Bathroom remodel + heat pump install");
 const [ran,setRan]=useState(false);
 const [busy,setBusy]=useState(false);
 const [result,setResult]=useState<string[]>([]);
 const [error,setError]=useState("");
 const title=demo?.title||"Automation not found";

 const parsed=useMemo(()=>{
   const phone=input.match(/(?:\+?\d[\d\s().-]{7,}\d)/)?.[0]?.trim()||"Not provided";
   const email=input.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]||"Not provided";
   const address=input.match(/\b\d{1,5}\s+[\w .'-]+(?:Street|St|Road|Rd|Avenue|Ave|Lane|Ln)\b/i)?.[0]||"Not provided";
   const service=/\b(ac|air con|heating|plumb|electric|repair|install|clean|remodel)\w*/i.exec(input)?.[0]||"Service to confirm";
   const urgency=/urgent|asap|today|tomorrow|emergency/i.test(input)?"High":"Normal";
   const first=input.trim().split(/[,.!\n]/)[0]||"Customer";
   return {phone,email,address,service,urgency,first};
 },[input]);

 async function run(){
   setBusy(true);setError("");setRan(false);setResult([]);
   await new Promise(resolve=>setTimeout(resolve,250));
   let lines:string[]=[];
   if(number==="01"){
     if(input.trim().length<12){setError("Add a little more detail so the demo can inspect the enquiry.");setBusy(false);return;}
     lines=["LEAD RECORD", "Contact: "+parsed.first, "Service: "+parsed.service, "Address: "+parsed.address, "Phone: "+parsed.phone+" · Email: "+parsed.email, "Priority: "+parsed.urgency, "DRAFT REPLY", "Hi "+parsed.first+", thanks for contacting us. We can help with your "+parsed.service.toLowerCase()+". We’ll confirm availability and provide a quote after checking a few details. What time works best for you?", "NEXT STEP: Confirm availability and review the quote before sending."];
   } else if(number==="02"){
     if(input.trim().length<12){setError("Paste a customer message with a few details first.");setBusy(false);return;}
     lines=["EXTRACTED CUSTOMER FIELDS","Name: "+(input.match(/(?:I'm|I am|this is|name is)\s+([A-Z][a-z]+)/i)?.[1]||"Needs confirmation"),"Phone: "+parsed.phone,"Email: "+parsed.email,"Service: "+parsed.service,"Address: "+parsed.address,"Urgency: "+parsed.urgency,"MISSING INFORMATION: "+[parsed.phone==="Not provided"?"Phone number":null,parsed.email==="Not provided"?"Email address":null,parsed.address==="Not provided"?"Service address":null].filter(Boolean).join(", ")||"None detected","NEXT STEP: Review extracted fields before adding them to your CRM."];
   } else if(number==="03"){
     lines=rating==="5"?["CUSTOMER EXPERIENCE: 5 stars","Suggested action: Send a thank-you message and invite the customer to leave an honest public review.","Review link: [Your Google review link goes here]","OWNER CHECK: Add and verify your business review URL before enabling this workflow."]:["CUSTOMER EXPERIENCE: 2 stars","Suggested action: Create a private service-recovery alert for the owner.","Follow-up: Contact the customer, understand the issue and record the resolution.","PUBLIC REVIEW: No review link is triggered by this demo. Do not suppress or block an honest review."];
   } else if(number==="04"){
     lines=["BILL #1 · Apex Supplies","MATCHED: PO and delivery record agree · READY FOR OWNER APPROVAL","BILL #2 · Northline Parts","PRICE / QUANTITY EXCEPTION: Invoice 12 × $48; PO 10 × $45. Difference: $126. HOLD PAYMENT · Draft dispute for review.","BILL #3 · City Trade","DUPLICATE REFERENCE: Previously seen supplier invoice · BLOCK DUPLICATE","CONTROL: This sample does not connect to accounting software or initiate payments."];
   } else if(number==="05"){
     lines=["APPROVED JOB: "+job,"1 · JOB RECORD: Scope and address extracted into a draft job card.","2 · MATERIALS: Heat pump unit low (1 left). Supplier purchase order prepared as a draft.","3 · SCHEDULING: Technician match suggested from sample skill and travel-zone data.","4 · DEPOSIT: Deposit invoice prepared for owner approval.","CONTROL: No supplier order, calendar booking or invoice is sent."];
   } else if(number==="06"){
     lines=["CALENDAR ↔ BILLING · COMPLETED JOB","UNBILLED WORK: $640 completed job has no matching invoice. Review and prepare invoice.","CRM ↔ ORDER HISTORY · REPEAT CUSTOMER","RETENTION ALERT: Repeat order is 18 days overdue. Prepare a personal check-in.","EMAIL ↔ QUOTE · SCOPE CHANGE","MARGIN RISK: 3 extra hours requested beyond the original quote. Flag for approval before final billing.","CONTROL: Findings are based on fixed sample records, not connected business systems."];
   }
   setResult(lines);setRan(true);setBusy(false);
 }
 if(!demo)return <main className="page-shell detail-page"><a className="brand" href="/">workmate<span>.</span></a><h1>Automation not found</h1><a href="/">Back to automations</a></main>;
 return <main className="page-shell detail-page">
  <header className="site-header"><a className="brand" href="/">workmate<span>.</span></a><a className="header-link" href="/">← All automations</a></header>
  <section className="detail-hero">
   <span className="eyebrow">AUTOMATION {number} / SAMPLE WORKSPACE</span>
   <h1>{title}</h1>
   <p>{demo.description}</p>
   <div className="detail-benefit"><strong>Why it matters</strong><span>{demo.benefit}</span></div>
  </section>
  <section className="detail-test">
   <div className="detail-test-heading"><span className="eyebrow">TRY IT YOURSELF</span><h2>Test the workflow</h2><p>{demo.intro}</p></div>
   {number==="01"||number==="02"? <label className="demo-field">{number==="01"?"Customer enquiry":"Customer email / message"}<textarea value={input} onChange={e=>{setInput(e.target.value);setRan(false)}} rows={5} maxLength={3000} /></label>:null}
   {number==="03"?<fieldset className="rating-choice"><legend>Simulate a customer rating</legend><label><input type="radio" name="rating" value="5" checked={rating==="5"} onChange={e=>{setRating(e.target.value);setRan(false)}}/> 5★ Happy customer</label><label><input type="radio" name="rating" value="2" checked={rating==="2"} onChange={e=>{setRating(e.target.value);setRan(false)}}/> 2★ Unhappy customer</label></fieldset>:null}
   {number==="05"?<label className="demo-field">Sample approved job<select value={job} onChange={e=>{setJob(e.target.value);setRan(false)}}><option>Approved quote #402 — Bathroom remodel + heat pump install</option><option>Approved quote #417 — Kitchen plumbing replacement</option></select></label>:null}
   {number==="04"||number==="06"?<div className="sample-record-note">Uses fixed sample records. No supplier, customer, calendar or billing accounts are connected.</div>:null}
   {error&&<p className="error-message" role="alert">{error}</p>}
   <button className="primary-button" type="button" onClick={run} disabled={busy}>{busy?"Running sample…":number==="06"?"Scan sample business":number==="04"?"Run check":number==="05"?"Run job handoff":"Run automation"} <Arrow/></button>
   {ran&&<div className="detail-results" aria-live="polite"><div className="detail-result-title"><h3>Results</h3><span>Sample run complete</span></div>{result.map((line,i)=><p key={i} className={/HOLD|BLOCK|EXCEPTION|RISK|ALERT|MISSING/.test(line)?"result-alert":/READY|MATCHED|OWNER CHECK|CONTROL|NEXT STEP/.test(line)?"result-note":""}>{line}</p>)}<p className="safe-note">Demo only. Review all findings before taking action. Nothing was sent, booked, ordered or paid.</p></div>}
  </section>
  <footer className="footer"><span>WORKMATE</span><span><a href="/">Back to home</a> · Sample mode</span></footer>
 </main>;
}
