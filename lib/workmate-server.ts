import { createHash, randomBytes } from "node:crypto";
import nodemailer from "nodemailer";

export const SESSION_COOKIE = "wm_proposal_session";
const SESSION_SECONDS = 60 * 60 * 24;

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
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const expected = process.env.TURNSTILE_EXPECTED_HOSTNAME?.trim().toLowerCase();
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
  const url = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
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
    if (detail.includes("Please wait")) throw new Error("RATE_LIMITED");
    if (detail.includes("Conversation limit")) throw new Error("CONVERSATION_LIMIT");
    if (detail.includes("Proposal session unavailable")) throw new Error("SESSION_UNAVAILABLE");
    if (detail.includes("Quoted proposal is locked")) throw new Error("QUOTE_LOCKED");
    throw new Error("DATABASE_REQUEST_FAILED:" + response.status);
  }
  return body ? JSON.parse(body) as unknown : null;
}

export async function groq(messages: { role: "system" | "user" | "assistant"; content: string }[]) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("AI_NOT_CONFIGURED");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST", cache: "no-store", signal: controller.signal,
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        // Pin a supported model; a stale GROQ_MODEL cannot route requests to a retired model.
        model: "openai/gpt-oss-120b",
        temperature: 0.15, max_tokens: 900, response_format: { type: "json_object" }, messages
      })
    });
    if (!response.ok) {
      // Log provider status only; never log customer prompts, email addresses or credentials.
      console.error("[workmate-ai] Groq request failed", { status: response.status, model: "openai/gpt-oss-120b" });
      throw new Error("AI_UPSTREAM_FAILED");
    }
    const payload = await response.json() as { choices?: { message?: { content?: string } }[] };
    const raw = payload.choices?.[0]?.message?.content;
    if (typeof raw !== "string" || raw.length > 12000) {
      console.error("[workmate-ai] Groq returned missing or oversized content");
      throw new Error("AI_OUTPUT_INVALID");
    }
    let parsed: unknown;
    try { parsed = JSON.parse(raw); }
    catch {
      console.error("[workmate-ai] Groq returned non-JSON content");
      throw new Error("AI_OUTPUT_INVALID");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      console.error("[workmate-ai] Groq returned a non-object JSON response");
      throw new Error("AI_OUTPUT_INVALID");
    }
    return parsed as Record<string, unknown>;
  } finally {
    clearTimeout(timer);
  }
}

export function safeText(value: unknown, max: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max &&
    !/[\u0000-\u0008\u000B\u000C\u000D\u000E-\u001F]/.test(value);
}
export function getQuote(complexity: "simple" | "connected" | "complex") {
  const variable = complexity === "simple" ? "WORKMATE_PRICE_SIMPLE_USD" :
    complexity === "connected" ? "WORKMATE_PRICE_CONNECTED_USD" : "WORKMATE_PRICE_COMPLEX_USD";
  const raw = process.env[variable];
  if (!raw || !/^[0-9]{2,6}$/.test(raw)) throw new Error("QUOTE_CONFIGURATION_INVALID");
  const amount = Number(raw);
  if (!Number.isSafeInteger(amount) || amount < 50 || amount > 100000) throw new Error("QUOTE_CONFIGURATION_INVALID");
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
    "Customer approval records acceptance of this proposed scope and fee and requests that the provider contact the customer to schedule commencement. It is not a payment authorization.",
    "Either party may request clarification before work begins. Any refund, cancellation, liability and governing-law terms must be agreed separately in writing before commencement."
  ].join("\n\n");
}

export async function sendWorkmateEmail(to: string, subject: string, textBody: string) {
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
      from, to, subject, text: textBody,
      headers: { "X-Auto-Response-Suppress": "All" }
    });
  } finally {
    transporter.close();
  }
}
