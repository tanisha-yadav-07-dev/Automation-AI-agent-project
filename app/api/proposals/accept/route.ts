import { randomUUID } from "node:crypto";
import { readJsonLimited } from "@/lib/read-json";
import { db, hashSession, json, newSessionToken, readSessionToken, sameOrigin, safeText, sendWorkmateEmail } from "@/lib/workmate-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request:Request) {
  if(!sameOrigin(request)) return json({error:"Request origin rejected."},403);
  const session=readSessionToken(request);
  if(!session) return json({error:"Your proposal session has expired. Please start again."},401);
  const parsed=await readJsonLimited(request,512);
  if(!parsed.ok || !parsed.value || typeof parsed.value!=="object" || Array.isArray(parsed.value) || (parsed.value as Record<string,unknown>).agreementText!=="I agree") {
    return json({error:"Type I agree to request the email confirmation link."},400);
  }

  try {
    const sessionHash=hashSession(session);
    const rows=await db("workmate_proposals?"+new URLSearchParams({
      select:"id,customer_name,customer_email,proposal,status,expires_at",
      session_hash:"eq."+sessionHash,limit:"1"
    }).toString()) as {id:string;customer_name:string;customer_email:string;proposal:Record<string,unknown>;status:string;expires_at:string}[];
    const proposal=rows?.[0];
    if(!proposal || proposal.status!=="quoted" || new Date(proposal.expires_at).getTime()<=Date.now()) {
      return json({error:"This proposal is no longer available for confirmation."},409);
    }

    const recentCutoff=new Date(Date.now()-10*60*1000).toISOString();
    const recent=await db("workmate_acceptance_tokens?"+new URLSearchParams({
      select:"id",proposal_id:"eq."+proposal.id,created_at:"gt."+recentCutoff,limit:"3"
    }).toString()) as {id:string}[];
    if(recent.length>=3) return json({error:"A confirmation email was sent recently. Check your inbox or wait before requesting another."},429);

    const site=new URL(process.env.NEXT_PUBLIC_SITE_URL?.trim() || new URL(request.url).origin);
    if(process.env.NODE_ENV==="production" && site.protocol!=="https:") {
      return json({error:"The secure confirmation link is not configured correctly. Please contact Tanisha."},503);
    }

    // Only one unexpired link remains valid for a proposal. Tokens are random,
    // stored as SHA-256 hashes, single-use and short-lived.
    await db("workmate_acceptance_tokens?proposal_id=eq."+encodeURIComponent(proposal.id)+"&consumed_at=is.null",{
      method:"PATCH",headers:{"Prefer":"return=minimal"},
      body:JSON.stringify({consumed_at:new Date().toISOString()})
    });
    const rawToken=newSessionToken();
    const tokenHash=hashSession(rawToken);
    const expiresAt=new Date(Date.now()+30*60*1000).toISOString();
    await db("workmate_acceptance_tokens",{
      method:"POST",headers:{"Prefer":"return=minimal"},
      body:JSON.stringify({proposal_id:proposal.id,token_hash:tokenHash,expires_at:expiresAt})
    });

    site.pathname="/confirm-agreement";
    site.search="";
    site.hash="";
    site.searchParams.set("token",rawToken);
    const project=typeof proposal.proposal.title==="string"?proposal.proposal.title:"Workmate automation";
    const price=Number(proposal.proposal.priceCents)/100;
    const days=Number(proposal.proposal.timelineDays);
    const currency=typeof proposal.proposal.currency==="string"?proposal.proposal.currency:"USD";
    const message="Hi "+proposal.customer_name+",\n\nYou asked to confirm this Workmate proposal. Open the secure link below and press Confirm agreement to complete acceptance. Opening the link alone does not accept anything.\n\nProject: "+project+"\nFee: "+currency+" "+price.toLocaleString("en-US")+"\nEstimated delivery: "+days+" days\n\nConfirm agreement (link expires in 30 minutes):\n"+site.toString()+"\n\nIf you did not request this, ignore this email. No agreement is accepted until you confirm on the secure page.\n\nWorkmate";
    try {
      await sendWorkmateEmail(proposal.customer_email,"Confirm your Workmate agreement",message);
    } catch {
      await db("workmate_acceptance_tokens?token_hash=eq."+tokenHash,{
        method:"PATCH",headers:{"Prefer":"return=minimal"},
        body:JSON.stringify({consumed_at:new Date().toISOString()})
      }).catch(()=>null);
      return json({error:"We could not send the confirmation email. No agreement has been accepted. Please try again later."},503);
    }

    return json({success:true,awaitingEmailConfirmation:true,emailSent:true,requestId:randomUUID()});
  } catch(error) {
    const code=error instanceof Error?error.message:"";
    if(code==="DATABASE_NOT_CONFIGURED") return json({error:"Proposal storage is not configured. No agreement has been accepted."},503);
    return json({error:"The confirmation email could not be prepared. No agreement has been accepted."},503);
  }
}
