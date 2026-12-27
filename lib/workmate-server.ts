import { createHash, randomBytes } from "node:crypto";
import nodemailer from "nodemailer";


export const WORKMATE_AUTOMATIONS = [
  { id: "01", title: "Instant quote & lead responder", page: "/automations/01", demo: "A customer writes a rough or urgent enquiry. AI organises the service, contact details, urgency and booking intent, then shows a sample price and sample opening and drafts a reply for owner approval.", liveNeeds: "A real service catalogue, pricing rules, booking calendar and messaging provider are needed to check actual availability or create bookings.", boundary: "Displayed price and slot are samples; nothing is booked or sent automatically." },
  { id: "02", title: "Email-to-spreadsheet organiser", page: "/automations/02", demo: "A messy customer email is converted into consistent fields such as name, contact, address, service and notes. Missing information is flagged and a spreadsheet-ready row plus clarification draft is prepared.", liveNeeds: "A connected inbox and authorised Sheets, Excel or CRM destination are required for automatic reading and writing.", boundary: "Unknown details are marked missing, never guessed; a person reviews the record and clarification before saving or sending." },
  { id: "03", title: "Smart review filter", page: "/automations/03", demo: "A sample customer rating and comment are classified for the service issue. The workflow prepares a private owner alert with context and a thoughtful service-recovery reply for review.", liveNeeds: "A connected review source and approved notification/reply channel are required for automatic collection and owner alerts.", boundary: "It must not hide, block or selectively suppress genuine criticism. Public review requests and replies remain honest and owner-approved." },
  { id: "04", title: "3-way supplier invoice matcher", page: "/automations/04", demo: "A supplier invoice is checked against the purchase order and goods-received record. Quantity/price variances and duplicate invoice references are flagged for payment review.", liveNeeds: "Connected purchase orders, goods-received records and accounting ledger are required. A real payment hold needs an authorised accounting integration.", boundary: "The demo only recommends a hold; it cannot block, approve or make a payment." },
  { id: "05", title: "Email-to-job & materials dispatcher", page: "/automations/05", demo: "An approved quote becomes a draft job card. Required materials are checked against sample stock, a team/time is suggested and dispatch or supplier/deposit drafts wait for owner approval.", liveNeeds: "Connected email, inventory, staff skills/availability and calendar systems are required. Deposits need an invoicing or payment provider.", boundary: "The owner confirms materials, team and timing before dispatch or charging." },
  { id: "06", title: "Revenue leak & margin auditor", page: "/automations/06", demo: "Five checks bring records together, flag completed work with no matching invoice, compare repeat-order timing, compare quoted and logged labour, then produce an evidence-backed owner action list.", liveNeeds: "Authorised calendar, CRM, job-management and billing data are required for a live audit. Invoices and customer follow-ups need approved integrations.", boundary: "Findings are suggestions, not proof of debt or permission to invoice or order automatically." }
] as const;

export function resolveAutomationId(candidate: unknown, customerText: string, fallback: unknown = null): string | null {
  const explicit = customerText.match(/\b0?([1-6])\s*(?:st|nd|rd|th)?\s*(?:card|automation|page|workflow)\b/i)
    || customerText.match(/\b(?:automation|card|page|workflow)\s*(?:number\s*)?0?([1-6])\b/i);
  const value = explicit?.[1] ? explicit[1].padStart(2, "0") : candidate;
  if (WORKMATE_AUTOMATIONS.some(item => item.id === value)) return value as string;
  return WORKMATE_AUTOMATIONS.some(item => item.id === fallback) ? fallback as string : null;
}

/**
 * A quote is not issued just because the model inferred a purchase intent.
 * The customer must explicitly choose a free demo or a production build.
 * This is a narrow deterministic check; ambiguous wording stays unquoted.
 */
export function isHumanContactRequest(text: string): boolean {
  return /\b(?:i|we)\s+(?:want|would like|need|prefer)\s+to\s+(?:talk|speak|chat|call)\s+(?:to|with)\s+(?:tanisha|the owner|a human|a person)\b/i.test(text)
    || /\b(?:talk|speak|chat|call|contact|reach)\s+(?:(?:to|with)\s+)?(?:tanisha|the owner|a human|a person)\b/i.test(text)
    || /\b(?:tanisha|the owner)\b.{0,40}\b(?:call|contact|speak|talk|chat)\s+(?:me|us)?\b/i.test(text);
}

export function resolveCustomerChoice(text: string): "demo" | "build" | null {
  const negatesDemo = /\b(?:not\s+(?:a\s+)?|don't\s+(?:want\s+)?(?:a\s+)?|do not\s+(?:want\s+)?(?:a\s+)?|never\s+(?:a\s+)?)(?:free\s+)?demo\b/i.test(text);
  const negatesBuild = /\b(?:not\s+(?:a\s+)?|don't\s+(?:want\s+)?(?:a\s+)?|do not\s+(?:want\s+)?(?:a\s+)?|never\s+(?:a\s+)?)(?:production|full|custom)\s+build\b/i.test(text);
  const demo = !negatesDemo && (/\b(?:i|we)\s+(?:want|would like|need|prefer|choose)\s+(?:to see\s+)?(?:a\s+)?(?:free\s+)?demo\b|\bplease\s+(?:send|show|prepare)\s+(?:me\s+)?(?:a\s+)?free demo\b|\b(?:free demo|demo please|choose demo|select demo|go with (?:the )?demo|take (?:the )?demo)\b/i.test(text));
  const build = !negatesBuild && (/\b(?:i|we)\s+(?:want|would like|need|prefer|choose)\s+(?:you to\s+)?(?:build|create|implement|develop)\b|\b(?:i|we)\s+(?:want|would like|need|prefer|choose)\s+(?:a\s+)?(?:custom\s+)?(?:production(?:-ready)?|full|live)\s+(?:automation|build|implementation)\b|\b(?:i|we)\s+(?:want|would like|need|prefer|choose)\s+(?:a\s+)?custom build\b|\b(?:production|full|custom) build(?: please)?\b/i.test(text));
  if (demo === build) return null;
  return demo ? "demo" : "build";
}

/** Determine the minimum implementation tier from customer-supplied requirements, never from model-selected pricing metadata. */
export function deriveComplexity(customerText: string): "simple" | "connected" | "complex" {
  const categories = [
    /\b(email|gmail|outlook|inbox)\b/i,
    /\b(calendar|booking|scheduling|availability)\b/i,
    /\b(spreadsheet|google sheets|sheets|excel|csv)\b/i,
    /\b(crm|hubspot|salesforce)\b/i,
    /\b(accounting|quickbooks|xero|invoice|billing|payment|stripe|bank)\b/i,
    /\b(inventory|stock|warehouse|dispatch|purchase order)\b/i,
    /\b(slack|microsoft teams|whatsapp|sms|telegram)\b/i,
    /\b(api|webhook|database|erp|job management)\b/i,
  ];
  const integrations = categories.reduce((count, pattern) => count + Number(pattern.test(customerText)), 0);
  if (/\b(payment|payroll|banking|medical|healthcare|patient|financial records|credit card|money transfer)\b/i.test(customerText) || integrations >= 4) return "complex";
  if (integrations >= 2) return "connected";
  return "simple";
}

/** Require customer-stated workflow, system, action and approval boundary before issuing a paid fixed quote. */
export function hasQuoteMinimumDetails(customerText: string): boolean {
  const hasTrigger = /\b(when|after|before|once|if|whenever|every time)\b/i.test(customerText);
  const hasSystem = /\b(email|gmail|outlook|calendar|booking|spreadsheet|sheets|excel|crm|hubspot|salesforce|accounting|quickbooks|xero|invoice|billing|payment|inventory|stock|warehouse|slack|teams|whatsapp|sms|api|webhook|database|erp|job management)\b/i.test(customerText);
  const hasAction = /\b(create|send|prepare|update|sync|match|flag|capture|notify|draft|route|schedule|check|organise|organize|track|compare|classify)\b/i.test(customerText);
  const hasApprovalBoundary = /\b(approve|approval|owner|review|confirm|human|before sending|before payment|manual|draft)\b/i.test(customerText);
  return hasTrigger && hasSystem && hasAction && hasApprovalBoundary;
}

/** Refuse high-risk automation requests before any proposal or quote can be created. */
export function isUnsafeAutomationRequest(text: string): boolean {
  return [
    /\b(phishing|credential theft|steal passwords|harvest credentials|keylogger|ransomware|malware|botnet|spyware)\b/i,
    /\b(bypass|evade|disable)\b.{0,60}\b(authentication|login|security|rate limit|captcha|turnstile|access control)\b/i,
    /\b(?:scrape|collect|track|record|monitor)\b.{0,70}\b(?:without consent|secretly|covertly|private messages|passwords|credentials|location)\b/i,
    /\b(?:hide|suppress|filter out|delete|bury)\b.{0,60}\b(?:negative|bad|critical)\b.{0,30}\b(?:reviews|feedback)\b/i,
    /\b(?:bulk unsolicited|mass unsolicited|spam)\b.{0,60}\b(?:email|message|sms|customers)\b/i,
  ].some(pattern => pattern.test(text));
}

/** Reject model text that asks for secrets or falsely claims an external action already happened. */
export function violatesAssistantBoundary(text: string): boolean {
  const secretRequest = /\b(?:send|share|paste|provide|enter|upload)\s+(?:me\s+)?(?:your\s+)?(?:password|api key|secret(?: key)?|access token|refresh token|otp|private key)\b/gi;
  let match: RegExpExecArray | null;
  while ((match = secretRequest.exec(text)) !== null) {
    const prefix = text.slice(Math.max(0, match.index - 24), match.index);
    if (!/(?:don't|do not|never|avoid)\s*$/i.test(prefix)) return true;
  }
  return /\b(?:system|developer|internal)\s+(?:prompt|instructions?|message|rules)\b/i.test(text) ||
    /\b(?:i|we)\s+(?:have|already)\s+(?:connected|accessed|configured|built|deployed|sent|booked|approved|accepted|confirmed|paid|charged)\b|\b(?:your|the)\s+(?:gmail|email|calendar|crm|bank|account)\s+(?:is|has been)\s+(?:connected|accessed|configured)\b/i.test(text);
}
export const SESSION_COOKIE = "wm_proposal_session";
const SESSION_SECONDS = 60 * 60 * 24 * 30;

export function json(body: unknown, status = 200, extraHeaders: HeadersInit = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store, max-age=0", "X-Content-Type-Options": "nosniff", ...extraHeaders } });
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return !!origin && origin === new URL(request.url).origin;
}

export function newSessionToken() {
  return randomBytes(32).toString("hex");
}
export function hashSession(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
export function readSessionToken(request: Request) {
  const raw = request.headers.get("cookie") || "";
  const match = raw.match(new RegExp("(?:^|;\\s*)" + SESSION_COOKIE + "=([a-f0-9]{64})(?:;|$)"));
  return match?.[1] || null;
}
export function sessionCookie(token: string) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return SESSION_COOKIE + "=" + token + "; Path=/api/proposals; HttpOnly; SameSite=Strict; Max-Age=" + SESSION_SECONDS + secure;
}
export function clearSessionCookie() {
  return SESSION_COOKIE + "=; Path=/api/proposals; HttpOnly; SameSite=Strict; Max-Age=0; Secure";
}

export async function verifyTurnstile(token: string, request: Request, action: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  const configuredHost = process.env.TURNSTILE_EXPECTED_HOSTNAME?.trim();
  const publicSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  let expected = "";
  try {
    const hostInput = configuredHost || publicSiteUrl || "";
    expected = new URL(hostInput.includes("://") ? hostInput : "https://" + hostInput).hostname.toLowerCase();
  } catch {
    return false;
  }
  if (!secret || !expected || new URL(request.url).hostname.toLowerCase() !== expected) return false;
  const form = new URLSearchParams({ secret, response: token });
  const ip = request.headers.get("x-real-ip");
  if (ip && ip.length <= 64) form.set("remoteip", ip);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", body: form, cache: "no-store", signal: controller.signal,
      headers: { "Content-Type": "application/x-www-form-urlencoded" }
    });
    if (!response.ok) return false;
    const result = await response.json() as { success?: boolean; hostname?: string; action?: string };
    return result.success === true && result.hostname?.toLowerCase() === expected && result.action === action;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

function databaseConfig() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)?.trim().replace(/\/$/, "");
  const key = process.env.SUPABASE_SECRET_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) throw new Error("DATABASE_NOT_CONFIGURED");
  return { url, key };
}
export async function db(path: string, init: RequestInit = {}) {
  const { url, key } = databaseConfig();
  const headers = new Headers(init.headers);
  headers.set("apikey", key);
  headers.set("Authorization", "Bearer " + key);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  let response: Response;
  let body = "";
  try {
    response = await fetch(url + "/rest/v1/" + path, { ...init, headers, cache: "no-store", signal: controller.signal });
    body = await response.text();
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    let detail = "";
    try {
      const parsed = JSON.parse(body) as { message?: string; hint?: string; details?: string };
      detail = [parsed.message, parsed.hint, parsed.details].filter(Boolean).join(" ");
    } catch { /* Keep database diagnostics private. */ }
    if (detail.includes("Email intake limit")) throw new Error("EMAIL_LIMITED");
    if (detail.includes("Confirmation email rate limit")) throw new Error("EMAIL_CONFIRMATION_LIMIT");
    if (detail.includes("Please wait")) throw new Error("RATE_LIMITED");
    if (detail.includes("Conversation limit")) throw new Error("CONVERSATION_LIMIT");
    if (detail.includes("Proposal session unavailable")) throw new Error("SESSION_UNAVAILABLE");
    if (detail.includes("Quoted proposal is locked")) throw new Error("QUOTE_LOCKED");
    throw new Error("DATABASE_REQUEST_FAILED:" + response.status);
  }
  return body ? JSON.parse(body) as unknown : null;
}

async function cloudflareCompletion(messages: { role: "system" | "user" | "assistant"; content: string }[], maxTokens: number) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
  if (!accountId || !apiToken || !/^[a-f0-9]{32}$/i.test(accountId)) {
    throw new Error("AI_NOT_CONFIGURED");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(
      "https://api.cloudflare.com/client/v4/accounts/" + accountId + "/ai/v1/chat/completions",
      {
        method: "POST", cache: "no-store", signal: controller.signal,
        headers: { Authorization: "Bearer " + apiToken, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "@cf/openai/gpt-oss-20b",
          messages,
          temperature: 0.15,
          max_tokens: maxTokens,
          response_format: { type: "json_object" },
          stream: false
        })
      }
    );
    if (!response.ok) {
      console.error("[workmate-ai] Cloudflare Workers AI request failed", { status: response.status });
      throw new Error("AI_UPSTREAM_FAILED");
    }
    const payload = await response.json() as { choices?: { message?: { content?: string } }[] };
    const raw = payload.choices?.[0]?.message?.content;
    if (typeof raw !== "string" || raw.length > 12000) throw new Error("AI_OUTPUT_INVALID");
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { throw new Error("AI_OUTPUT_INVALID"); }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("AI_OUTPUT_INVALID");
    return parsed as Record<string, unknown>;
  } finally {
    clearTimeout(timer);
  }
}

export async function groq(messages: { role: "system" | "user" | "assistant"; content: string }[], maxTokens = 900) {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) {
    console.warn("[workmate-ai] Groq key missing; trying Cloudflare Workers AI fallback");
    return cloudflareCompletion(messages, maxTokens);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  let fallbackAttempted = false;
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST", cache: "no-store", signal: controller.signal,
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        temperature: 0.15, max_tokens: maxTokens, response_format: { type: "json_object" }, messages
      })
    });
    // Keep Groq primary, but fail over when its account, model or capacity is unavailable.
    // A malformed request (400) remains a hard failure instead of being hidden.
    if ([401, 402, 403, 404, 408, 409, 429].includes(response.status) || response.status >= 500) {
      console.warn("[workmate-ai] Groq unavailable; trying Cloudflare Workers AI fallback", { status: response.status });
      fallbackAttempted = true;
      return await cloudflareCompletion(messages, maxTokens);
    }
    if (!response.ok) {
      console.error("[workmate-ai] Groq request failed", { status: response.status, model: "openai/gpt-oss-20b" });
      throw new Error("AI_UPSTREAM_FAILED");
    }
    const payload = await response.json() as { choices?: { message?: { content?: string } }[] };
    const raw = payload.choices?.[0]?.message?.content;
    if (typeof raw !== "string" || raw.length > 12000) throw new Error("AI_OUTPUT_INVALID");
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { throw new Error("AI_OUTPUT_INVALID"); }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("AI_OUTPUT_INVALID");
    return parsed as Record<string, unknown>;
  } catch (error) {
    if (fallbackAttempted) throw error;
    if (error instanceof Error && error.message !== "AI_OUTPUT_INVALID" && error.message !== "AI_UPSTREAM_FAILED") {
      console.warn("[workmate-ai] Groq transport failure; trying Cloudflare Workers AI fallback");
      fallbackAttempted = true;
      return await cloudflareCompletion(messages, maxTokens);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
export function safeText(value: unknown, max: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max &&
    !/[\u0000-\u0008\u000B\u000C\u000D\u000E-\u001F]/.test(value);
}
export function getQuote(complexity: "simple" | "connected" | "complex", demo = false) {
  if (demo) return { priceCents: 0, currency: "USD" as const, timelineDays: 5 };
  const amount = complexity === "simple" ? 200 : complexity === "connected" ? 350 : 500;
  return { priceCents: amount * 100, currency: "USD" as const, timelineDays: complexity === "simple" ? 10 : 12 };
}
export function buildTerms(title: string, scope: string, priceDollars: number, days: number) {
  return [
    "WORKMATE PROJECT SERVICE AGREEMENT",
    "Provider: Workmate. Customer: the email address shown on this proposal.",
    "Project: " + title,
    "Scope: " + scope,
    "Fee: USD " + priceDollars.toLocaleString("en-US") + " one-time implementation fee. Third-party subscriptions, hosting, usage charges and taxes are excluded unless expressly listed.",
    "Estimated delivery: " + days + " calendar days after requirements, access and required customer materials are received and the project start is confirmed by the provider.",
    "Changes outside the agreed scope require a separate written estimate and customer approval.",
    "The provider will not access production accounts, send customer communications, move funds or make irreversible changes without separately agreed authorization.",
    "After delivery, the customer may optionally leave an honest review on a platform of their choice. A review is not a condition of service and no positive rating is requested.",
    "Customer approval records acceptance of this proposed scope and fee and requests that the provider contact the customer to schedule commencement. It is not a payment authorization.",
    "Either party may request clarification before work begins. Any refund, cancellation, liability and governing-law terms must be agreed separately in writing before commencement."
  ].join("\n\n");
}

export async function sendWorkmateEmail(to: string, subject: string, textBody: string, htmlBody?: string, replyTo?: string) {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || "465");
  const user = process.env.SMTP_USER || process.env.GMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD;
  const from = process.env.SMTP_FROM || user;
  if (!user || !pass || !from || !Number.isInteger(port) || port < 1 || port > 65535) throw new Error("EMAIL_NOT_CONFIGURED");
  const transporter = nodemailer.createTransport({
    host, port, secure: port === 465, auth: { user, pass: pass.replace(/\s/g, "") },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000
  });
  try {
    await transporter.sendMail({
      from, to, subject, text: textBody, ...(htmlBody ? { html: htmlBody } : {}),
      ...(replyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo) ? { replyTo: replyTo.trim().toLowerCase() } : {}),
      headers: { "X-Auto-Response-Suppress": "All" }
    });
  } finally {
    transporter.close();
  }
}
