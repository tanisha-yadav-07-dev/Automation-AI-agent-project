import { readJsonLimited } from "@/lib/read-json";
import { db, hashSession, json, sameOrigin, safeText, sendWorkmateEmail } from "@/lib/workmate-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request:Request) {
  if(!sameOrigin(request)) return json({error:"Request origin rejected."},403);
  const parsed=await readJsonLimited(request,1024);
  if(!parsed.ok || !parsed.value || typeof parsed.value!=="object" || Array.isArray(parsed.value)) return json({error:"Invalid confirmation request."},400);
  const body=parsed.value as Record<string,unknown>;
  const token=body.token;
  if(!safeText(token,64) || !/^[a-f0-9]{64}$/i.test(token)) return json({error:"This confirmation link is invalid or expired."},400);

  const owner=process.env.OWNER_EMAIL?.trim()||"automate.with.tanisha@gmail.com";
  const ownerEmail=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(owner)?owner.toLowerCase():"";
  if(!ownerEmail) return json({error:"Tanisha's notification inbox is not configured. Please contact support before confirming."},503);

  let agreement:Record<string,unknown>;
  try {
    agreement=await db("rpc/confirm_workmate_acceptance",{
      method:"POST",
      body:JSON.stringify({p_token_hash:hashSession(token),p_owner_email:ownerEmail})
    }) as Record<string,unknown>;
    if(!agreement || typeof agreement.id!=="string" || typeof agreement.customer_email!=="string") {
      return json({error:"The confirmation link is invalid, expired or already used."},409);
    }
  } catch {
    return json({error:"The confirmation link is invalid, expired or already used. No agreement was accepted."},409);
  }

  const agreementId=String(agreement.id);
  const title=String(agreement.automation_title||"Workmate automation");
  const customer=String(agreement.customer_name||"Customer");
  const customerEmail=String(agreement.customer_email);
  const currency=String(agreement.currency||"USD");
  const price=Number(agreement.price_cents)/100;
  const timeline=Number(agreement.timeline_days);
  const scope=String(agreement.scope||"");
  const deliverables=Array.isArray(agreement.deliverables)?agreement.deliverables.map(String):[];
  let ownerNotified=false;

  try {
    const claimed=await db("rpc/claim_workmate_email_outbox",{
      method:"POST",body:JSON.stringify({p_agreement_id:agreementId})
    }) as {id:string;recipient:string;email_type:string;attempts:number}[];
    await Promise.all((claimed||[]).filter(item=>item.email_type==="owner_notification").map(async item=>{
      const message="A customer confirmed a Workmate agreement using the one-time link sent to their email.\n\nCustomer: "+customer+" ("+customerEmail+")\nProject: "+title+"\nFee: "+currency+" "+price.toLocaleString("en-US")+"\nEstimated delivery: "+timeline+" days\nAgreement ID: "+agreementId+"\n\nScope:\n"+scope+"\n\nDeliverables:\n"+deliverables.map(value=>"- "+value).join("\n");
      try {
        await sendWorkmateEmail(item.recipient,"Workmate agreement confirmed by customer",message);
        await db("workmate_email_outbox?id=eq."+encodeURIComponent(item.id),{
          method:"PATCH",headers:{"Prefer":"return=minimal"},
          body:JSON.stringify({status:"sent",sent_at:new Date().toISOString(),claimed_at:null})
        });
      } catch {
        await db("workmate_email_outbox?id=eq."+encodeURIComponent(item.id),{
          method:"PATCH",headers:{"Prefer":"return=minimal"},
          body:JSON.stringify({status:"pending",claimed_at:null})
        }).catch(()=>null);
      }
    }));
    const statuses=await db("workmate_email_outbox?"+new URLSearchParams({
      select:"status,email_type",agreement_id:"eq."+agreementId,limit:"4"
    }).toString()) as {status:string;email_type:string}[];
    ownerNotified=statuses.some(item=>item.email_type==="owner_notification" && item.status==="sent");
  } catch {
    ownerNotified=false;
  }

  return json({
    success:true,bookingConfirmed:true,emailSent:ownerNotified,
    agreement:{
      id:agreementId,project:title,priceCents:Number(agreement.price_cents),
      currency,timelineDays:timeline
    }
  });
}
