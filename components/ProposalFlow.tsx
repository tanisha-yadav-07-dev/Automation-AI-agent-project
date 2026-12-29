"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { FormEvent, KeyboardEvent } from "react";

type Quote = { priceCents:number; currency:"USD"; timelineDays:number; terms:string };
type Proposal = { title:string; problem:string; scope:string; deliverables:string[]; reply:string; requestType?:"personal"|"demo"|"build"; recommendedAutomationId?:string|null; quote:Quote|null };
type ChatMessage = { role:"user"|"assistant"; content:string };
const SITE_KEY=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY||"";

export default function ProposalFlow() {
  const [name,setName]=useState("");
  const firstName=name.trim().split(/\s+/)[0]||"there";
  const [email,setEmail]=useState("");
  const [message,setMessage]=useState("");
  const [sending,setSending]=useState(false);
  const [analysisBusy,setAnalysisBusy]=useState(false);
  const [error,setError]=useState("");
  const [token,setToken]=useState("");
  const [challengeError,setChallengeError]=useState("");
  const [open,setOpen]=useState(false);
  const [intakeStarted,setIntakeStarted]=useState(false);
  const [messages,setMessages]=useState<ChatMessage[]>([]);
  const [proposal,setProposal]=useState<Proposal|null>(null);
  const [reply,setReply]=useState("");
  
  const [chatBusy,setChatBusy]=useState(false);
  const [acceptBusy,setAcceptBusy]=useState(false);
  const [agreementText,setAgreementText]=useState("");
  const [accepted,setAccepted]=useState<{id:string;project:string;priceCents:number;currency:string;timelineDays:number}|null>(null);
  const [awaitingEmailConfirmation,setAwaitingEmailConfirmation]=useState(false);
  const [emailSent,setEmailSent]=useState(false);
  const [contractOpen,setContractOpen]=useState(false);
  const [celebrating,setCelebrating]=useState(false);
  const [personalRequest,setPersonalRequest]=useState(false);
  const [chatError,setChatError]=useState("");
  const [chatLimitReached,setChatLimitReached]=useState(false);
  const formRef=useRef<HTMLDivElement|null>(null);
  const challenge=useRef<HTMLDivElement|null>(null);
  const widgetId=useRef<string|null>(null);
  const resolveToken=useRef<((value:string)=>void)|null>(null);
  const tokenIssuedAt=useRef(0);
  const startingRef=useRef(false);
  const openedRef=useRef(false);

  const openProposal = useCallback(() => {
    openedRef.current=true;
    setIntakeStarted(false);
    setProposal({title:"New enquiry",problem:"Your message has not been sent yet.",scope:"Review your details, then choose Send enquiry to deliver it securely.",deliverables:[],reply:"Your enquiry window is open. Nothing is sent until you choose “Send enquiry”.",quote:null});
    setMessages([{role:"assistant",content:"Your enquiry window is ready. Check the details on the page, then select “Send enquiry” below. Opening this window does not contact the server or require an API key."}]);
    setChatError("");
    setError("");
    setOpen(true);
  }, []);
  const [portalReady,setPortalReady]=useState(false);
  useEffect(()=>{setPortalReady(true);},[]);

  useEffect(()=>{
    if(!SITE_KEY) { setChallengeError("Security verification is not configured on this deployment. Please contact Tanisha."); return; }
    if(!challenge.current) return;
    let disposed=false;
    const render=()=>{
      if(disposed || !window.turnstile || !challenge.current || widgetId.current) return;
      try {
      const renderedId=window.turnstile.render(challenge.current,{
        sitekey:SITE_KEY,action:"workmate_proposal",execution:"execute",appearance:"interaction-only",
        callback:(value:string)=>{tokenIssuedAt.current=Date.now();setToken(value);const resolve=resolveToken.current;resolveToken.current=null;resolve?.(value);},
        "expired-callback":()=>{tokenIssuedAt.current=0;setToken("");const resolve=resolveToken.current;resolveToken.current=null;resolve?.("");},
        "error-callback":()=>{tokenIssuedAt.current=0;setToken("");const resolve=resolveToken.current;resolveToken.current=null;resolve?.("");setChallengeError("Cloudflare security verification failed. Refresh the page and try again.");}
      });
      widgetId.current=renderedId;
      setChallengeError("");
      } catch {
        setChallengeError("Cloudflare security verification could not start. Refresh the page and try again.");
      }
    };
    const existing=document.querySelector<HTMLScriptElement>('script[data-workmate-turnstile="true"]');
    if(existing) {
      if(window.turnstile) render();
      else {
        existing.addEventListener("load",render,{once:true});
        existing.addEventListener("error",()=>setChallengeError("Cloudflare security script could not load. Check your connection or content blocker."),{once:true});
      }
    } else {
      const script=document.createElement("script");
      script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async=true;script.defer=true;script.dataset.workmateTurnstile="true";
      script.addEventListener("load",render,{once:true});
      script.addEventListener("error",()=>setChallengeError("Cloudflare security script could not load. Check your connection or content blocker."),{once:true});
      document.head.appendChild(script);
    }
    return ()=>{disposed=true;if(widgetId.current && window.turnstile){window.turnstile.remove(widgetId.current);widgetId.current=null;}};
  },[]);

  useEffect(()=>{
    if(!celebrating) return;
    const timer=window.setTimeout(()=>setCelebrating(false),30000);
    return ()=>window.clearTimeout(timer);
  },[celebrating]);

  useEffect(()=>{
    let active=true;
    fetch("/api/proposals/state",{method:"GET",credentials:"same-origin",cache:"no-store"})
      .then(response=>response.ok?response.json():null)
      .then(data=>{
        if(!active || openedRef.current || startingRef.current || !data?.active || !data.proposal || typeof data.proposal.title!=="string") return;
        if(typeof data.customerName==="string") setName(data.customerName);
        setProposal(data.proposal as Proposal);
        setIntakeStarted(true);
        setPersonalRequest(data.proposal.requestType==="personal");
        setMessages(Array.isArray(data.messages)?data.messages as ChatMessage[]:[]);
        setAccepted(data.accepted||null);
        setAwaitingEmailConfirmation(data.awaitingEmailConfirmation===true);
        setEmailSent(data.emailSent===true);
      })
      .catch(()=>{});
    return ()=>{active=false;};
  },[]);

  async function freshToken() {
    if(!SITE_KEY) throw new Error("Security verification is not configured on this deployment. Please contact Tanisha.");
    const ready=await new Promise<boolean>(resolve=>{
      if(widgetId.current && window.turnstile) { resolve(true); return; }
      const started=Date.now();
      const poll=window.setInterval(()=>{
        if(widgetId.current && window.turnstile) { window.clearInterval(poll); resolve(true); }
        else if(Date.now()-started>=7000) { window.clearInterval(poll); resolve(false); }
      },100);
    });
    if(!ready || !widgetId.current || !window.turnstile) throw new Error("Cloudflare security verification is still loading. Wait a moment and try again.");
    setToken("");
    tokenIssuedAt.current=0;
    return await new Promise<string>(resolve=>{
      const onToken=(value:string)=>{window.clearTimeout(timeout);resolve(value);};
      resolveToken.current=onToken;
      const timeout=window.setTimeout(()=>{
        if(resolveToken.current===onToken){resolveToken.current=null;resolve("");}
      },12000);
      try {
        // The widget is already fresh on first use and is reset after every
        // completed/failed attempt. Do not reset immediately before execute:
        // Turnstile may emit expired-callback during reset and resolve this
        // pending request with an empty token before execute can issue one.
        window.turnstile?.execute(widgetId.current!);
      } catch {
        window.clearTimeout(timeout);
        if(resolveToken.current===onToken) resolveToken.current=null;
        resolve("");
      }
    });
  }

  useEffect(()=>{
    const openEnquiry=()=>openProposal();
    window.addEventListener("workmate:open-enquiry",openEnquiry);
    return ()=>window.removeEventListener("workmate:open-enquiry",openEnquiry);
  },[openProposal]);


  async function start() {
    if(startingRef.current) return;
    const form=formRef.current;
    setError("");
    if(!form) {
      const message="The enquiry form is not ready. Close this window, refresh the page and try again.";
      setError(message);setChatError(message);setMessages([{role:"assistant",content:message}]);
      return;
    }
    // Validate without native form submission or page navigation.
    const fields=Array.from(form.querySelectorAll<HTMLInputElement|HTMLTextAreaElement>("input, textarea"));
    const invalidField=fields.find(field=>!field.checkValidity());
    if(invalidField) {
      const message="Complete your name, a valid email address and a message of at least five characters. Close this window, complete the fields, then send again.";
      setError(message);setChatError(message);
      setMessages([{role:"assistant",content:message}]);
      return;
    }
    const website=form.querySelector<HTMLInputElement>('input[name="website"]')?.value||"";
    setIntakeStarted(true);
    startingRef.current=true;
    setSending(true);setError("");
    const payload={name:name.trim(),email:email.trim(),message:message.trim(),website};
    try {
      const turnstileToken=await freshToken();
      if(!turnstileToken) throw new Error("Security check could not complete. Please try again.");
      const intake=await fetch("/api/proposals/start",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,phase:"intake",turnstileToken})});
      const intakeData=await intake.json().catch(()=>null);
      if(!intake.ok || intakeData?.intakeSent!==true) throw new Error(intakeData?.error||"Your message could not be delivered.");
      const waiting:Proposal={title:"Your message has been sent",problem:"Tanisha has received your original message by email.",scope:"Workmate is now reading your request and preparing the right follow-up questions.",deliverables:[],reply:"Your message was sent to Tanisha. I’m reviewing what you need now.",quote:null};
      setPersonalRequest(false);
      setProposal(waiting);
      setMessages([{role:"assistant",content:`Hi ${firstName} — your message was sent to Tanisha’s Gmail. I’m reading your request and will ask only the details needed to understand your workflow.`}]);
      setOpen(true);
      setMessage("");
      setToken("");
      tokenIssuedAt.current=0;
      if(widgetId.current) window.turnstile?.reset(widgetId.current);
      setSending(false);
      setAnalysisBusy(true);
      const response=await fetch("/api/proposals/start",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,phase:"analyze"})});
      const data=await response.json().catch(()=>null);
      if(!response.ok || !data?.proposal || typeof data.proposal.reply!=="string") {
        setMessages(current=>[...current,{role:"assistant",content:"Your message has reached Tanisha’s inbox. I could not complete the automated follow-up right now, so Tanisha will review it and reply within 24 hours."}]);
        return;
      }
      const p=data.proposal as Proposal;
      setProposal(p);
      const isPersonal=p.requestType==="personal";
      setPersonalRequest(isPersonal);
      setMessages([{role:"assistant",content:isPersonal?`🎉 ${firstName}, your request is with Tanisha. She will reply within 24 hours.`:`Thanks, ${firstName}. ${p.reply}`}]);
      setEmailSent(data.emailSent===true);
    } catch(err) {
      const message=err instanceof Error?err.message:"Your request could not be sent. Please try again.";
      setError(message);
      setChatError(message);
      setMessages(current=>[...current,{role:"assistant",content:"I could not confirm email delivery, so I have not marked your message as sent. "+message}]);
      setToken("");
      if(widgetId.current) window.turnstile?.reset(widgetId.current);
    } finally {
      startingRef.current=false;
      setSending(false);
      setAnalysisBusy(false);
    }
  }

  async function sendReply(event?:FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const text=reply.trim();
    if(!text || chatBusy || accepted) return;
    setChatBusy(true);setChatError("");setReply("");
    const requestId=window.crypto.randomUUID();
    setMessages(current=>[...current,{role:"user",content:text}]);
    try {
      const response=await fetch("/api/proposals/chat",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:text,requestId})});
      const data=await response.json().catch(()=>null);
      if(!response.ok) {
        if(data?.code==="MESSAGE_LIMIT_REACHED") setChatLimitReached(true);
        throw new Error(data?.error||"Your reply could not be sent.");
      }
      setMessages(current=>[...current,{role:"assistant",content:data.reply}]);
      setProposal(current=>current?{...current,...data.proposal,quote:data.proposal?.quote||current.quote}:current);
    } catch(err) {
      setChatError(err instanceof Error?err.message:"Your reply could not be sent.");
      setMessages(current=>current.slice(0,-1));
      setReply(text);
    } finally {setChatBusy(false);}
  }

  async function accept(agreement = agreementText) {
    if(!proposal?.quote || acceptBusy || accepted || awaitingEmailConfirmation || agreement.trim()!=="I agree") return;
    setAcceptBusy(true);setChatError("");
    try {
      const response=await fetch("/api/proposals/accept",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({agreementText:agreement.trim()})});
      const data=await response.json().catch(()=>null);
      if(!response.ok) throw new Error(data?.error||"The agreement could not be confirmed.");
      if(data?.awaitingEmailConfirmation!==true || data?.emailSent!==true) throw new Error(data?.error||"The confirmation email could not be sent. No agreement has been accepted.");
      setAwaitingEmailConfirmation(true);setEmailSent(true);setAgreementText("");setContractOpen(false);
      setMessages(current=>[...current,{role:"assistant",content:"I sent a secure confirmation link to your email. Open that email and click Confirm agreement to finish. The link expires in 30 minutes. Your agreement is not accepted until you confirm from your inbox."}]);
    } catch(err) {
      setChatError(err instanceof Error?err.message:"The agreement could not be confirmed.");
    } finally {setAcceptBusy(false);}
  }

  function onChatKey(event:KeyboardEvent<HTMLTextAreaElement>) {
    if(event.key==="Enter" && !event.shiftKey) {event.preventDefault();void sendReply();}
  }

  return (
    <div className="proposal-flow">
      <div ref={formRef} className="contact-form proposal-intake" role="form" aria-label="Send an automation enquiry">
        <label>Your name<input required maxLength={80} autoComplete="name" value={name} onChange={e=>{setName(e.target.value);setError("");}} /></label>
        <label>Your Gmail address<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={e=>{setEmail(e.target.value);setError("");}} /></label>
        <label>What would you like to automate?<textarea required minLength={5} maxLength={3000} rows={4} value={message} onChange={e=>{setMessage(e.target.value);setError("");}} placeholder="Example: When a customer emails a repair request, capture the details, check our team's availability and prepare a job for approval." /></label>
        <div className="contact-honeypot" aria-hidden="true"><label>Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        <div className="proposal-security"><div ref={challenge} aria-label="Cloudflare security verification" />{challengeError?<span role="alert">{challengeError}</span>:null}</div>
        <button className="primary-button" type="button" onClick={openProposal}>Send message <span aria-hidden="true">→</span></button>
        {error?<p className="contact-feedback error" role="alert">{error}</p>:null}
        <small className="proposal-privacy">Your message is used to prepare this proposal. Do not include passwords, payment details or confidential customer records.</small>
      </div>

      {proposal && !open?<button className="proposal-reopen" type="button" onClick={()=>setOpen(true)}>Continue your proposal →</button>:null}

      {celebrating?<div className="proposal-fireworks" aria-hidden="true">{Array.from({length:28},(_,i)=><span key={i} style={{left:`${(i*37)%100}%`,top:`${(i*61)%75}%`,animationDelay:`-${(i%7)*.4}s`}}>✦</span>)}</div>:null}
      {open && proposal && portalReady ? createPortal(<div className="proposal-overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false);}}>
        <section className="proposal-dialog" role="dialog" aria-modal="true" aria-labelledby="proposal-title">
          <header className="proposal-dialog-header"><h2 id="proposal-title">{accepted?(accepted.priceCents===0?"Your demo is confirmed.":"Your automation is confirmed."):"Let’s scope your automation contract."}</h2><div className="proposal-header-actions"><button type="button" className="proposal-contract-trigger" aria-label="Open built contract" aria-expanded={contractOpen} aria-controls="proposal-contract-panel" title="Open your contract" onClick={()=>setContractOpen(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="12" height="16" rx="2"/><path d="M9 5.5V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M9 10h6M9 14h6"/></svg></button><button type="button" className="proposal-close" aria-label="Close proposal" onClick={()=>setOpen(false)}>×</button></div></header>
          <div className="proposal-dialog-body">
            
            <div className="proposal-chat" aria-live="polite">{messages.map((item,i)=><div className={"proposal-message "+item.role} key={i}><span>{item.role==="assistant"?"AUTOMATE WITH TANISHA":(name.trim()||"YOU").toUpperCase()}</span><p>{item.content}</p></div>)}{sending?<div className="proposal-message assistant"><span>AUTOMATE WITH TANISHA</span><p>Verifying and sending your message securely…</p></div>:null}{analysisBusy?<div className="proposal-message assistant"><span>AUTOMATE WITH TANISHA</span><p>Reading your request and preparing the next question…</p></div>:null}{chatBusy?<div className="proposal-message assistant"><span>AUTOMATE WITH TANISHA</span><p>Reviewing your reply…</p></div>:null}</div>
            {!intakeStarted?<div className="proposal-chat-form"><button className="primary-button" type="button" onClick={()=>void start()} disabled={sending||analysisBusy}>{sending?"Sending securely…":"Send enquiry →"}</button></div>:null}
            {intakeStarted && !accepted && !personalRequest && !chatLimitReached?<form className="proposal-chat-form" onSubmit={sendReply}><textarea rows={2} maxLength={1500} value={reply} onChange={e=>setReply(e.target.value)} onKeyDown={onChatKey} placeholder="Ask a question or add a detail…" /><button className="primary-button" type="submit" disabled={analysisBusy||chatBusy||!reply.trim()}>Send reply →</button></form>:null}
            {contractOpen?<div className="proposal-contract-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setContractOpen(false);}}><section id="proposal-contract-panel" className="proposal-contract-card" role="dialog" aria-modal="true" aria-labelledby="proposal-contract-title"><button type="button" className="proposal-contract-dismiss" aria-label="Close contract" onClick={()=>setContractOpen(false)}>×</button>{proposal.quote&&!personalRequest?<><span className="detail-label">AUTOMATE WITH TANISHA · AGREEMENT</span><h3 id="proposal-contract-title">{proposal.quote.priceCents===0?"Your demo agreement":"Your project contract"}</h3>{proposal.quote.priceCents>0?<div className="proposal-contract-price"><strong>USD {(proposal.quote.priceCents/100).toLocaleString("en-US")}</strong><span>fixed-scope project fee</span></div>:null}<p className="proposal-contract-timeline">Estimated delivery: <strong>{proposal.quote.timelineDays} days</strong></p><div className="proposal-contract-scope"><strong>{proposal.title}</strong><p>{proposal.scope}</p>{proposal.deliverables.length?<ul>{proposal.deliverables.map((item,i)=><li key={i}>{item}</li>)}</ul>:null}</div><details className="proposal-contract-terms"><summary>Read agreement terms</summary><pre>{proposal.quote.terms}</pre></details><label className="proposal-agree-label">Type <strong>I agree</strong> to confirm this exact proposal<input value={agreementText} onChange={event=>setAgreementText(event.target.value)} autoComplete="off" maxLength={20} placeholder="Type I agree" disabled={acceptBusy||!!accepted||awaitingEmailConfirmation}/></label><button className="primary-button proposal-accept-button" type="button" onClick={()=>accept()} disabled={acceptBusy||!!accepted||awaitingEmailConfirmation||agreementText.trim()!=="I agree"}>{accepted?"Agreement recorded":awaitingEmailConfirmation?"Confirmation email sent":acceptBusy?"Sending…":"Send confirmation email"}</button><small>Only this website session can submit acceptance. Replying to an email cannot accept, change or cancel an agreement. No payment is taken now; project commencement requires separate provider confirmation.</small></>:<><span className="detail-label">AUTOMATE WITH TANISHA</span><h3 id="proposal-contract-title">{personalRequest?"No contract required":"Your contract is being prepared"}</h3><p className="proposal-contract-timeline">{personalRequest?"This is a personal enquiry, so there is no automation contract to accept.":"The contract will appear here once the workflow, deliverables, fixed price and timeline have been confirmed in this chat."}</p><button type="button" className="primary-button proposal-accept-button" onClick={()=>setContractOpen(false)}>Back to conversation</button></>}</section></div>:null}
            {awaitingEmailConfirmation&&!accepted?<div className="proposal-booking-confirmed"><strong>Check your email to finish.</strong><p>A secure one-time confirmation link has been sent to your inbox. Your agreement is not accepted yet.</p><p>The link expires in 30 minutes. If you did not request it, ignore the email.</p></div>:null}
            {accepted?<div className="proposal-booking-confirmed"><strong>{accepted.priceCents===0?"🎉 Your demo is contracted.":"🎉 Your automation is contracted."}</strong><p>Reference: {accepted.id}</p><p>{emailSent?"Tanisha has been notified.":"Your agreement is saved, but Tanisha’s notification email needs attention."}</p></div>:null}
            {chatLimitReached?<p className="contact-feedback error" role="alert">Message limit reached. This proposal chat has used all 50 follow-ups. To continue, email Tanisha at <a href="mailto:automate.with.tanisha@gmail.com">automate.with.tanisha@gmail.com</a>.</p>:null}{chatError && !chatLimitReached?<p className="contact-feedback error" role="alert">{chatError}</p>:null}
            {emailSent && personalRequest && !accepted?<p className="proposal-email-note">Tanisha’s acknowledgement has been sent to your email address.</p>:null}{!emailSent && personalRequest && !accepted?<p className="proposal-email-note">Your message is saved here, but the acknowledgement email could not be sent. Tanisha will still see the enquiry in her inbox.</p>:null}{!personalRequest && !accepted && proposal.quote && !awaitingEmailConfirmation?<p className="proposal-email-note">Your agreement is emailed only after you request confirmation and click the secure link sent to your inbox.</p>:null}
          </div>
          <footer className="proposal-dialog-footer"><span>Private proposal session · Saved for 30 days</span><button type="button" onClick={()=>setOpen(false)}>Close</button></footer>
        </section>
      </div>,document.body) : null}
    </div>
  );
}
