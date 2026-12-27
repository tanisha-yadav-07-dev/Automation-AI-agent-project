import { db, hashSession, json, readSessionToken } from "@/lib/workmate-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(request:Request) {
  const fetchSite=request.headers.get("sec-fetch-site");
  if(fetchSite && fetchSite!=="same-origin" && fetchSite!=="same-site") return json({error:"Request origin rejected."},403);
  const origin=request.headers.get("origin");
  if(origin && origin!==new URL(request.url).origin) return json({error:"Request origin rejected."},403);
  const token=readSessionToken(request);
  if(!token) return json({active:false},200);
  try {
    const sessionHash=hashSession(token);
    const filter=new URLSearchParams({select:"id,customer_name,proposal,status,expires_at",session_hash:"eq."+sessionHash,limit:"1"});
    const rows=await db("workmate_proposals?"+filter.toString()) as {id:string;customer_name:string;proposal:Record<string,unknown>;status:string;expires_at:string}[];
    const row=rows?.[0];
    if(!row || new Date(row.expires_at).getTime()<=Date.now()) return json({active:false},200);
    const msgFilter=new URLSearchParams({select:"role,content",proposal_id:"eq."+row.id,order:"created_at.asc",limit:"80"});
    const messages=await db("workmate_messages?"+msgFilter.toString()) as {role:"user"|"assistant";content:string}[];
    let accepted=null;
    let emailSent=false;
    if(row.status==="accepted") {
      const agreementFilter=new URLSearchParams({select:"id,automation_title,price_cents,currency,timeline_days",proposal_id:"eq."+row.id,limit:"1"});
      const agreements=await db("workmate_agreements?"+agreementFilter.toString()) as {id:string;automation_title:string;price_cents:number;currency:string;timeline_days:number}[];
      const a=agreements?.[0];
      if(a) {
        accepted={id:a.id,project:a.automation_title,priceCents:a.price_cents,currency:a.currency,timelineDays:a.timeline_days};
        const outboxFilter=new URLSearchParams({select:"id,status,email_type",agreement_id:"eq."+a.id,limit:"4"});
        const outbox=await db("workmate_email_outbox?"+outboxFilter.toString()) as {id:string;status:string;email_type:string}[];
        emailSent=outbox.some(item=>item.email_type==="owner_notification" && item.status==="sent");
      }
    }
    const p=row.proposal||{};
    const quote=typeof p.priceCents==="number" && typeof p.timelineDays==="number" && typeof p.terms==="string"
      ? {priceCents:p.priceCents,currency:"USD" as const,timelineDays:p.timelineDays,terms:p.terms} : null;
    let awaitingEmailConfirmation=false;
    if(row.status==="quoted") {
      const pending=await db("workmate_acceptance_tokens?"+new URLSearchParams({
        select:"id",proposal_id:"eq."+row.id,consumed_at:"is.null",expires_at:"gt."+new Date().toISOString(),limit:"1"
      }).toString()) as {id:string}[];
      awaitingEmailConfirmation=pending.length>0;
    }
    return json({active:true,customerName:row.customer_name,proposal:{title:p.title,problem:p.problem,scope:p.scope,deliverables:p.deliverables,reply:p.reply,requestType:p.requestType,recommendedAutomationId:p.recommendedAutomationId,quote},messages,accepted,emailSent,awaitingEmailConfirmation});
  } catch {
    return json({error:"Your saved proposal could not be loaded."},503);
  }
}
