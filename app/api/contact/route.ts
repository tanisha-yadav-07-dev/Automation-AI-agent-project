import nodemailer from "nodemailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;
const attempts = new Map<string, { count: number; resetAt: number }>();

function json(body: unknown, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store, max-age=0" } });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const requestOrigin = new URL(request.url).origin;
  if (!origin || origin !== requestOrigin) return json({ error: "Request not allowed." }, 403);

  const length = Number(request.headers.get("content-length") || 0);
  if (length > 4096) return json({ error: "Message is too large." }, 413);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid request." }, 400);
  const input = body as Record<string, unknown>;
  if (typeof input.website === "string" && input.website.trim()) return json({ success: true }, 200);

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const message = typeof input.message === "string" ? input.message.trim() : "";
  if (name.length < 1 || name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || message.length < 5 || message.length > 3000) {
    return json({ error: "Enter a valid name, email and message." }, 400);
  }
  if (/[\r\n]/.test(email) || /[\r\n]/.test(name)) return json({ error: "Invalid contact details." }, 400);

  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = request.headers.get("x-real-ip") || forwarded || "unknown";
  const now = Date.now();
  for (const [key, value] of attempts) if (value.resetAt <= now) attempts.delete(key);
  const current = attempts.get(ip);
  if (current && current.resetAt > now && current.count >= MAX_REQUESTS) return json({ error: "Too many messages. Please try again later." }, 429);
  attempts.set(ip, current && current.resetAt > now ? { ...current, count: current.count + 1 } : { count: 1, resetAt: now + WINDOW_MS });
  if (attempts.size > 2000) attempts.clear();

  const user = process.env.GMAIL_USER;
  const appPassword = process.env.GMAIL_APP_PASSWORD;
  if (!user || !appPassword || user.toLowerCase() !== "automate.with.tanisha@gmail.com") {
    return json({ error: "The contact inbox is not configured yet. Please try again later." }, 503);
  }

  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass: appPassword.replace(/\s/g, "") },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
    await transporter.sendMail({
      from: { name: "Workmate website", address: user },
      to: "automate.with.tanisha@gmail.com",
      replyTo: email,
      subject: "New Workmate website enquiry",
      text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
    });
    await transporter.close();
    return json({ success: true }, 200);
  } catch {
    return json({ error: "Message delivery failed. Please try again later." }, 502);
  }
}
