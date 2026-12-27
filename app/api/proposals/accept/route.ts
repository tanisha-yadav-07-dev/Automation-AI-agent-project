import { randomUUID } from "node:crypto";
import { readJsonLimited } from "@/lib/read-json";
import { db, hashSession, json, newSessionToken, readSessionToken, sameOrigin, sendWorkmateEmail } from "@/lib/workmate-server";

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

    const site=new URL(process.env.NEXT_PUBLIC_SITE_URL?.trim() || new URL(request.url).origin);
    if(process.env.NODE_ENV==="production" && site.protocol!=="https:") {
      return json({error:"The secure confirmation link is not configured correctly. Please contact Tanisha."},503);
    }

    // The database serializes token issuance against this proposal row,
    // invalidates older links and enforces the resend cooldown atomically.
    const rawToken=newSessionToken();
    const tokenHash=hashSession(rawToken);
    const expiresAt=new Date(Date.now()+30*60*1000).toISOString();
    await db("rpc/issue_workmate_acceptance_token",{
      method:"POST",
      body:JSON.stringify({p_session_hash:sessionHash,p_token_hash:tokenHash,p_expires_at:expiresAt})
    });

    site.pathname="/confirm-agreement";
    site.search="";
    site.hash="";
    // Keep the bearer token in the URL fragment so it is not sent in the
    // HTTP request line, referrer headers or ordinary server access logs.
    site.hash="token="+encodeURIComponent(rawToken);
    const project=typeof proposal.proposal.title==="string"?proposal.proposal.title:"Workmate automation";
    const price=Number(proposal.proposal.priceCents)/100;
    const days=Number(proposal.proposal.timelineDays);
    const currency=typeof proposal.proposal.currency==="string"?proposal.proposal.currency:"USD";
    const scope=typeof proposal.proposal.scope==="string"?proposal.proposal.scope:"";
    const deliverables=Array.isArray(proposal.proposal.deliverables)?proposal.proposal.deliverables.map(String).map(value=>"- "+value).join("\n"):"";
    const terms=typeof proposal.proposal.terms==="string"?proposal.proposal.terms:"";
    const message="Hi "+proposal.customer_name+",\n\nYou asked to confirm this Workmate proposal. Review the agreement below. To accept it, open the secure link and press Confirm agreement. Opening the link alone does not accept anything.\n\nPROJECT: "+project+"\nFEE: "+currency+" "+price.toLocaleString("en-US")+"\nESTIMATED DELIVERY: "+days+" days, starting after requirements and access are ready and Tanisha confirms the start.\n\nSCOPE:\n"+scope+"\n\nDELIVERABLES:\n"+deliverables+"\n\nAGREEMENT TERMS:\n"+terms+"\n\nCONFIRM AGREEMENT (one-time link, expires in 30 minutes):\n"+site.toString()+"\n\nIf you did not request this, ignore this email. No agreement is accepted until you confirm on the secure page. This email is your copy of the proposal; a second customer email is not sent after confirmation.\n\nWorkmate";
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
    if(code==="EMAIL_CONFIRMATION_LIMIT") return json({error:"A confirmation email was sent recently. Check your inbox or wait before requesting another."},429);
    if(code==="DATABASE_NOT_CONFIGURED") return json({error:"Proposal storage is not configured. No agreement has been accepted."},503);
    return json({error:"The confirmation email could not be prepared. No agreement has been accepted."},503);
  }
}
