"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function ConfirmAgreement() {
  const [token,setToken]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [confirmed,setConfirmed]=useState(false);
  const [emailSent,setEmailSent]=useState(false);
  const [celebrating,setCelebrating]=useState(false);
  useEffect(()=>{
    const fragment=new URLSearchParams(window.location.hash.slice(1));
    const value=fragment.get("token")||"";
    setToken(value);
    // Remove the bearer token from the visible address bar immediately.
    window.history.replaceState(null,"",window.location.pathname+window.location.search);
  },[]);
  useEffect(()=>{
    if(!confirmed) return;
    setCelebrating(true);
    const timer=window.setTimeout(()=>setCelebrating(false),30000);
    return ()=>window.clearTimeout(timer);
  },[confirmed]);
  const valid=/^[a-f0-9]{64}$/i.test(token);

  async function confirm() {
    if(!valid || busy || confirmed) return;
    setBusy(true);setError("");
    try {
      const response=await fetch("/api/proposals/confirm",{
        method:"POST",credentials:"same-origin",cache:"no-store",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({token})
      });
      const data=await response.json().catch(()=>null);
      if(!response.ok || data?.bookingConfirmed!==true) throw new Error(data?.error||"The agreement could not be confirmed.");
      setConfirmed(true);setEmailSent(data.emailSent===true);
    } catch(err) {
      setError(err instanceof Error?err.message:"The confirmation could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
    {celebrating?<div className="proposal-fireworks" aria-hidden="true">{Array.from({length:28},(_,i)=><span key={i} style={{left:((i*37)%100)+"%",top:((i*61)%75)+"%"}}>✦</span>)}</div>:null}
    <section className="agreement-confirm-card" aria-live="polite">
      <span className="eyebrow">AUTOMATE WITH TANISHA · WORKMATE</span>
      {confirmed ? <>
        <h1>Agreement confirmed.</h1>
        <p>Your email confirmation is complete. The agreement is now recorded. {emailSent?"Tanisha has been notified.":"Tanisha’s notification email needs delivery attention."}</p>
        <p className="agreement-confirm-note">Your original email contains the agreement copy. No additional customer email is sent after confirmation.</p>
        <Link className="primary-button" href="/">Return to Workmate</Link>
      </> : <>
        <h1>Confirm your agreement</h1>
        <p>You are confirming the Workmate proposal associated with this email. Press the button below only if you agree to the scope, price and terms shown in the email.</p>
        <p className="agreement-confirm-note">Opening this page does not accept the agreement. This secure link can be used once and expires after 30 minutes.</p>
        {!valid?<p className="contact-feedback error" role="alert">This confirmation link is missing or invalid. Request a new agreement email from the proposal page.</p>:null}
        {error?<p className="contact-feedback error" role="alert">{error}</p>:null}
        <button className="primary-button" type="button" onClick={()=>void confirm()} disabled={!valid||busy}>{busy?"Confirming…":"Confirm agreement"}</button>
        <p className="agreement-confirm-note">If you did not request this email, close this page. No agreement will be accepted.</p>
      </>}
    </section>
    </>
  );
}
