import { readJsonLimited } from "@/lib/read-json";
import { db, hashSession, json, readSessionToken, sameOrigin, sendWorkmateEmail } from "@/lib/workmate-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request:Request) {
  if(!sameOrigin(request)) return json({error:"Request origin rejected."},403);
  const token=readSessionToken(request);
  if(!token) return json({error:"Your proposal session has expired. Please start again."},401);
  const parsed=await readJsonLimited(request,512);
  if(!parsed.ok || !parsed.value || typeof parsed.value!=="object" || Array.isArray(parsed.value) || (parsed.value as Record<string,unknown>).agreementText!=="I agree") return json({error:"Type I agree to confirm the agreement."},400);

  let agreement:Record<string,unknown>;
  try {
    const owner=process.env.OWNER_EMAIL?.trim()||"";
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
          "\n\nTerms:\n"+String(agreement.terms)+"\n\nYour booking is recorded. Work begins only after the provider confirms the start date and required access. No payment was taken by this acceptance click.\n\nWorkmate"
        : "A customer accepted a Workmate project proposal.\n\nCustomer: "+String(agreement.customer_name)+" ("+String(agreement.customer_email)+")\nProject: "+title+"\nFee: "+currency+" "+price.toLocaleString("en-US")+"\nTimeline: "+String(agreement.timeline_days)+" days\nAgreement ID: "+id+"\n\nScope:\n"+String(agreement.scope);
      try {
        await sendWorkmateEmail(item.recipient,isCustomer?"Workmate project agreement confirmed":"Workmate booking accepted",body);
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
