import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Legacy mail endpoint is intentionally disabled. The active enquiry flow
// uses /api/proposals/start with server-verified Turnstile and shared limits.
export async function POST() {
  return NextResponse.json(
    { error: "This contact endpoint is retired. Please use the website enquiry form." },
    { status: 410, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } }
  );
}
