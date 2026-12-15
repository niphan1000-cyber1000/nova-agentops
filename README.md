# NOVA AgentOps

**Enterprise AI Agent Orchestration, Security Governance & Evaluation Platform**

NOVA AgentOps is a full-stack TypeScript + Express + React platform demonstrating production AI engineering patterns: server-side Gemini API execution, multi-agent workflow orchestration, Zero-Trust RBAC tool permissions, Human-in-the-Loop approval gates, automated LLM-as-a-judge evaluation benchmarks, and live telemetry tracing.

## Core Capabilities

- **Agent Studio (`/api/v1/agents/test`)**: Configure system prompts and active Gemini models (`gemini-4-hydrogen`, `gemini-3.5-flash-lite`) and run live server-side sandbox prompts.
- **Multi-Agent Workflow Engine (`/api/v1/workflows/:id/execute`)**: Sequential multi-agent pipeline execution that passes context between agents, verifies tool RBAC policies before every step, and pauses for human review when high-risk tools are invoked.
- **Zero-Trust Connector Hub & Human Review Gate (`/api/v1/tools/*`, `/api/v1/approvals/:id/action`)**: Blocks unauthorized role calls (e.g., `stripe_api`) and queues gated actions (`postgres_query`, `kubernetes_deploy`) for engineering sign-off or rejection.
- **Evaluation Lab (`/api/v1/evaluation/run`)**: Executes benchmark prompts against target agents and grades outputs with a structured JSON Gemini evaluator.
- **Telemetry & Audit Center (`/api/v1/telemetry/*`)**: Computes live P95 latency, token counts, error rate, distributed span traces, and SHA-256 signed audit logs with JSON export.

## Local Development & Verification

```bash
npm install
npm run lint     # TypeScript type-check
npm test         # Automated unit tests (RBAC, audit signatures, telemetry)
npm run dev      # Starts full-stack Express + Vite server on port 3000
npm run build    # Production bundle (dist/ + server.js)
```

Set `GEMINI_API_KEY` in your environment (or AI Studio **Settings > Secrets**) to enable live Gemini execution.

## Architecture & Deployment

- `docs/ARCHITECTURE.md`: PRD, ADR-001, and security acceptance criteria.
- `src/db/schema.sql`: PostgreSQL 16 relational migration schema.
- `Dockerfile` & `docker-compose.yml`: Containerized app + PostgreSQL 16 stack.
- `.github/workflows/ci.yml`: Automated lint, test, and build CI pipeline.
