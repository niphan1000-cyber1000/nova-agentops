# NOVA AgentOps — Architecture, PRD & Security Specification

## 1. Product Requirements (PRD)
- **Objective:** Provide an observable, permission-enforced orchestration control plane for multi-agent software engineering workflows.
- **Core Capabilities:**
  1. **Agent Studio:** Configure system instructions, active Gemini models (`gemini-4-hydrogen`, `gemini-3.5-flash-lite`), and tool scopes with server-side sandbox testing.
  2. **Workflow Engine:** Execute sequential multi-agent pipelines where each step passes structured context to the next agent and halts on RBAC violations or human gates.
  3. **Zero-Trust Permission Engine:** Enforce role-based access control (`allowedRoles`) and mandatory human review (`requireHumanApproval`) per connector tool.
  4. **Human-in-the-Loop Gate:** Pause execution on high-risk actions (e.g., `postgres_query`, `kubernetes_deploy`), queueing payloads for engineering sign-off or rejection.
  5. **Evaluation Lab:** Execute benchmark prompts against agents and score responses with a structured JSON LLM evaluator.
  6. **Observability & Audit Center:** Record real latency percentiles (P95), token counts, span traces, and SHA-256 signed audit logs with JSON export.

## 2. Architecture Decision Record (ADR-001)
- **Server-Side AI Execution:** All `@google/genai` SDK calls execute exclusively on the Express backend (`server/engine.ts`) using `process.env.GEMINI_API_KEY`. The browser client communicates solely via `/api/v1/*` REST routes.
- **Persistence & Portability:** Active runtime state persists atomically to `.nova-data/state.json` for zero-config execution, alongside `src/db/schema.sql` and `docker-compose.yml` for PostgreSQL 16 deployment.

## 3. Security & Acceptance Criteria
- Unauthorized tool invocations (e.g., `stripe_api` by an unprivileged role) MUST block step execution, emit a `security_alert` audit entry, and mark the workflow `failed`.
- Human approval rejections MUST abort the paused step and halt downstream steps.
- Audit log entries MUST include deterministic SHA-256 signatures.
