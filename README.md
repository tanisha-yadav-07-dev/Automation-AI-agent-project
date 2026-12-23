# Workmate — Business Operations Agents

A security-first proof-of-work project demonstrating receivables follow-up, purchase-order matching, and daily operations exception detection.

## Implemented
- Responsive dashboard with three selectable workflow cards.
- Server-side deterministic execution over fixed sample records.
- Invoice checks: overdue balances, partial payments and duplicate invoice identifiers.
- Purchase-order matching: supplier/reference checks, amount differences and duplicate invoice detection.
- Operations checks: missing task owners and overdue tasks.
- Personalized email/WhatsApp reminder drafts in professional, friendly, concise and firm tones.
- Metrics, findings, suggested next steps and execution traces returned by the backend.

## Demo boundary
This release uses fixed sample data and a fixed demonstration date of 23 December 2026. It does not connect to accounting, banking, email, WhatsApp, CRM or calendar providers. It does not send reminders, approve invoices, initiate payments or modify records. The communication feature generates text drafts only. All sample results are illustrative, not real business outcomes.

## Architecture
- Next.js App Router for UI and server-side API routes.
- POST /api/operations/run: allowlisted deterministic workflow execution.
- POST /api/operations/draft: validated, tone-specific communication draft generation.
- No model API key, database or persistent customer records are required for this demo.

## Local development
Node.js 20.9+: npm install, then npm run dev. Open http://localhost:3000.

## Security controls
- Fixed workflow allowlist; no arbitrary tool, URL, shell or database execution.
- Strict request validation and request-body size caps.
- No secrets or customer data are accepted.
- No external network calls from workflow endpoints.
- Cache-Control: no-store on dynamic responses.
- No external side effects; financial and communication actions are draft/review only.
- Existing Next.js security headers remain enabled.

## Production work still required
Before real data or providers: authenticated users, tenant-scoped authorization, persistent database with row-level security, durable job orchestration, webhook signature verification and replay protection, idempotency, encrypted OAuth/API credential storage, provider-specific scopes, delivery receipts, opt-out/suppression handling, audit retention, operational rate limiting, monitoring, backup/recovery and security testing. In-memory rate limiting is not a production control for serverless deployments. Current sample endpoints are intentionally read-only and do not accept real business records.
