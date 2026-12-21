# Automation AI Agent Project

A security-first proof-of-work studio for building, orchestrating, and inspecting business automations and AI agents.

## Product direction

The platform keeps deterministic automation and reasoning-based agents as separate execution engines, joined by a controlled orchestration layer.

- **Automation engine:** triggers, conditions, schedules, deterministic actions, retries, and idempotency.
- **Agent engine:** model-backed reasoning, structured outputs, and narrowly scoped tool selection.
- **Control layer:** workspace isolation, permission checks, human approval, audit events, and execution traces.
- **BYOK:** optional provider credentials, handled only by server-side services. The initial dashboard is a frontend demo and does not collect or store API keys.

## Current status

The first commit provides a responsive dashboard shell with clearly labeled sample data and a simulated execution replay. It does not yet connect to external services, execute real workflows, authenticate users, or store credentials.

## Architecture target

```text
Browser dashboard
      |
      v
Authenticated application API
      |
      +---- Workflow orchestration ---- Deterministic actions
      |
      +---- Agent runtime ------------ Model + allowlisted tools
      |
      +---- Approval service -------- Human decisions
      |
      v
Database / audit trail / execution events
```

Vercel is suitable for the dashboard and request-driven application endpoints. Durable, long-running jobs should be delegated to a workflow runtime such as Inngest or Trigger.dev, or to a dedicated worker service. Do not treat a browser tab or a single serverless request as a durable worker.

## Local development

Requirements: Node.js 20.9+.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Security principles

- Never expose provider API keys to browser code.
- Never put secrets in localStorage, sessionStorage, URLs, or client-side bundles.
- Enforce tenant and resource authorization on the server for every operation.
- Validate webhook signatures and use idempotency keys for event-driven actions.
- Allowlist tools and destinations; do not provide arbitrary shell or URL execution.
- Require human approval for external side effects such as sending messages or changing customer records.
- Redact credentials and sensitive payloads from logs.
- Treat model output and connected-service content as untrusted input.

## Roadmap

1. Persisted workflow definitions and a typed execution state machine.
2. Authenticated workspaces and server-side authorization.
3. Durable orchestration with retries, concurrency limits, and resumable waits.
4. Provider adapter and encrypted BYOK credential vault.
5. Allowlisted tools, approval gates, audit events, and execution replay.
6. Real integrations and failure-injection tests.

## License

To be decided.
