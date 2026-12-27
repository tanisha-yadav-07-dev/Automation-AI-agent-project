import { readJsonLimited } from "@/lib/read-json";
import { db, hashSession, json, readSessionToken, sameOrigin, sendWorkmateEmail } from "@/lib/workmate-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function escapeHtml(value:string) { return value.replace(/[&<>"]/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[char]||char)); }

export async function POST(request:Request) {
  if(!sameOrigin(request)) return json({error:"Request origin rejected."},403);
  const token=readSessionToken(request);
  if(!token) return json({error:"Your proposal session has expired. Please start again."},401);
  const parsed=await readJsonLimited(request,512);
  if(!parsed.ok || !parsed.value || typeof parsed.value!=="object" || Array.isArray(parsed.value) || (parsed.value as Record<string,unknown>).agreementText!=="I agree") return json({error:"Type I agree to confirm the agreement."},400);

  let agreement:Record<string,unknown>;
  try {
    const owner=process.env.OWNER_EMAIL?.trim()||"automate.with.tanisha@gmail.com";
    const ownerEmail=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(owner)?owner.toLowerCase():"";
    agreement=await db("rpc/accept_workmate_proposal",{method:"POST",body:JSON.stringify({p_session_hash:hashSession(token),p_owner_email:ownerEmail})}) as Record<string,unknown>;
    if(!agreement || typeof agreement.id!=="string" || typeof agreement.customer_email!=="string") return json({error:"The agreement could not be confirmed."},409);
  } catch(error) {
    const code=error instanceof Error?error.message:"";
    if(code==="DATABASE_NOT_CONFIGURED") return json({error:"Booking storage is not configured yet. No agreement was recorded."},503);
    return json({error:"The agreement could not be confirmed. No confirmation was returned by the booking service."},409);
  }

  let emailSent=true;
  try {
    const id=String(agreement.id);
    const claimed=await db("rpc/claim_workmate_email_outbox",{method:"POST",body:JSON.stringify({p_agreement_id:id})}) as {id:string;recipient:string;email_type:string;attempts:number}[];
    await Promise.all((claimed||[]).map(async item=>{
      const isCustomer=item.email_type==="customer_confirmation";
      const price=Number(agreement.price_cents)/100;
      const currency=String(agreement.currency||"USD");
      const title=String(agreement.automation_title||"Automation project");
      const body=isCustomer
        ? "Your Workmate project agreement has been accepted.\n\nProject: "+title+"\nAgreed one-time fee: "+currency+" "+price.toLocaleString("en-US")+"\nEstimated delivery: "+String(agreement.timeline_days)+" days after requirements and access are ready and the start is confirmed.\n\nScope:\n"+String(agreement.scope)+"\n\nDeliverables:\n"+(Array.isArray(agreement.deliverables)?agreement.deliverables.map(String).map(v=>"- "+v).join("\n"):"")+
          "\n\nTerms:\n"+String(agreement.terms)+"\n\nYour on-website acceptance is recorded. Email replies do not accept, change or cancel this agreement. Work begins only after the provider confirms the start date and required access. No payment was taken by this acceptance.\n\nWorkmate"
        : "A customer accepted a Workmate project proposal.\n\nCustomer: "+String(agreement.customer_name)+" ("+String(agreement.customer_email)+")\nProject: "+title+"\nFee: "+currency+" "+price.toLocaleString("en-US")+"\nTimeline: "+String(agreement.timeline_days)+" days\nAgreement ID: "+id+"\n\nScope:\n"+String(agreement.scope);
      try {
        const safeTitle=escapeHtml(title);
        const safeScope=escapeHtml(String(agreement.scope));
        const safeTerms=escapeHtml(String(agreement.terms)).replace(/\n/g,"<br>");
        const safeDeliverables=Array.isArray(agreement.deliverables)?agreement.deliverables.map(v=>"<li>"+escapeHtml(String(v))+"</li>").join(""):"";
        const html="<div style='margin:0;padding:32px 12px;background:#f2f8f4;font-family:Arial,sans-serif;color:#26352d'><div style='max-width:620px;margin:auto;padding:28px;border:1px solid #cce5d5;border-radius:18px;background:#fff;box-shadow:0 12px 36px rgba(8,127,108,.12)'><p style='margin:0 0 10px;color:#087f6c;font-size:11px;font-weight:bold;letter-spacing:1.5px'>AUTOMATE WITH TANISHA</p><h1 style='margin:0 0 18px;color:#087f6c;font-size:26px'>"+(isCustomer?"Your agreement is confirmed":"A customer accepted an agreement")+"</h1><div style='padding:18px;border:1px solid #cce5d5;border-radius:12px;background:#f6fcf8'><p style='margin:0 0 8px;color:#66756c;font-size:11px'>PROJECT</p><h2 style='margin:0 0 16px;font-size:20px'>"+safeTitle+"</h2><p><strong>Fee:</strong> "+escapeHtml(currency)+" "+price.toLocaleString("en-US")+"</p><p><strong>Estimated delivery:</strong> "+escapeHtml(String(agreement.timeline_days))+" days after requirements and access are ready and the start is confirmed.</p><p><strong>Scope:</strong><br>"+safeScope+"</p><ul>"+safeDeliverables+"</ul></div><h3 style='margin:22px 0 8px'>Agreement terms</h3><div style='font-size:13px;line-height:1.7;color:#526057'>"+safeTerms+"</div><p style='margin:24px 0 0;color:#6c7b72;font-size:11px'>On-website acceptance recorded. Email replies do not accept, change or cancel this agreement. Work begins only after the start date and required access are confirmed. No payment was taken by this acceptance.</p></div></div>";
        await sendWorkmateEmail(item.recipient,isCustomer?"Automation agreement confirmed":"Automation booking accepted",body,html);
        await db("workmate_email_outbox?id=eq."+encodeURIComponent(item.id),{method:"PATCH",headers:{"Prefer":"return=minimal"},body:JSON.stringify({status:"sent",sent_at:new Date().toISOString(),claimed_at:null})});
      } catch {
        await db("workmate_email_outbox?id=eq."+encodeURIComponent(item.id),{method:"PATCH",headers:{"Prefer":"return=minimal"},body:JSON.stringify({status:"pending",claimed_at:null})}).catch(()=>null);
      }
    }));
    const allFilter=new URLSearchParams({select:"status",agreement_id:"eq."+id,limit:"4"});
    const allOutbox=await db("workmate_email_outbox?"+allFilter.toString()) as {status:string}[];
    emailSent=allOutbox.length>0 && allOutbox.every(item=>item.status==="sent");
  } catch {
    // Booking has already committed in the database. Never report it as rejected
    // merely because email delivery or outbox inspection failed.
    emailSent=false;
  }

  return json({success:true,bookingConfirmed:true,emailSent,agreement:{
    id:String(agreement.id),project:String(agreement.automation_title||"Automation project"),
    priceCents:Number(agreement.price_cents),currency:String(agreement.currency||"USD"),
    timelineDays:Number(agreement.timeline_days)
  }});
}
