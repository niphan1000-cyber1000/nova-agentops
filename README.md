# NOVA AgentOps

![TypeScript](https://img.shields.io/badge/TypeScript-5.x%2F7.x-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-4.21-000000?style=flat-square&logo=express&logoColor=white)
![Gemini API](https://img.shields.io/badge/Gemini_API-@google%2Fgenai-4285F4?style=flat-square&logo=google&logoColor=white)
![CI](https://img.shields.io/badge/CI-lint%20%7C%20test%20%7C%20build-22C55E?style=flat-square)

**Enterprise AI Agent Orchestration, Governance & Reliability Platform**

NOVA AgentOps is a full-stack AI engineering platform demonstrating production multi-agent orchestration: server-side Gemini API execution, Zero-Trust RBAC tool permissions, Human-in-the-Loop approval gates, automated LLM-as-a-judge evaluation benchmarks, live telemetry tracing, and SHA-256 signed audit logs.

---

## System Architecture

```mermaid
flowchart LR
    UI["React + TypeScript Control Plane"] -->|"/api/v1/*"| API["Express API Server (server.ts)"]
    API -->|"RBAC Check"| PERM["Permission Engine (server/engine.ts)"]
    PERM -->|"Unauthorized Role"| BLOCK["Halt Workflow + Security Alert"]
    PERM -->|"High-Risk Tool"| GATE["Human Review Gate (Pause & Queue)"]
    PERM -->|"Authorized"| GEMINI["@google/genai Server SDK (Gemini 4 / 3.5)"]
    GATE -->|"Approve / Reject"| API
    API --> STORE[("Persistent State (.nova-data/state.json) + PostgreSQL DDL")]
    API --> TRACE["Live P95 Latency, Token Metrics & SHA-256 Audit Ledger"]
```

## Multi-Agent Workflow & Approval Flow

```mermaid
sequenceDiagram
    participant U as Engineer / Trigger
    participant S as Express Orchestrator
    participant P as Permission Engine
    participant G as Gemini API
    participant H as Human Review Gate

    U->>S: POST /api/v1/workflows/:id/execute
    loop Each Workflow Step
        S->>P: evaluateToolPermission(agentRole, toolName)
        alt Role Not Allowed
            P-->>S: DENY + SHA-256 Signature
            S-->>U: Workflow Halted (security_alert logged)
        else Requires Human Approval
            P-->>S: PAUSE + Queue PendingApproval
            S-->>H: Await Engineer Sign-off
            H->>S: POST /api/v1/approvals/:id/action (APPROVED / REJECTED)
        else Authorized Autonomous Tool
            S->>G: generateContent(systemPrompt + priorStepContext)
            G-->>S: Output + Token Usage + Latency
        end
    end
```

---

## Core Modules

| Module | Capability | Backing Endpoint |
| :--- | :--- | :--- |
| **Dashboard & Metrics** | Real-time agent status, pipeline progress, and live audit stream | `GET /api/v1/state` |
| **Phase 0 Architecture** | System architecture, sequential pipeline flow, and RBAC blueprint | `docs/ARCHITECTURE.md` |
| **Phase 1 Backend & DB** | Server health verification and PostgreSQL 16 schema registry | `GET /api/v1/health`, `/api/v1/schema` |
| **Agent Studio** | Edit prompts/models/tools and run live server-side Gemini prompts | `PUT /api/v1/agents/:id`, `POST /api/v1/agents/test` |
| **Workflow Engine** | Execute multi-agent pipelines with context handoff and step logs | `POST /api/v1/workflows/:id/execute` |
| **Connector Hub & Tools** | Toggle RBAC `allowedRoles` and `requireHumanApproval` policies | `PATCH /api/v1/tools/:id`, `POST /api/v1/tools/verify` |
| **Human Review Gate** | Approve to resume paused pipelines or reject to abort execution | `POST /api/v1/approvals/:id/action` |
| **Evaluation Lab** | Live Gemini execution + structured JSON LLM-as-a-judge grading | `POST /api/v1/evaluation/run` |
| **Telemetry & Observability** | Computed P95 latency, token spend, error rate, and span traces | `GET /api/v1/telemetry/metrics`, `/traces` |
| **Audit Center & Export** | Searchable SHA-256 signed event ledger with `.json` file download | `GET /api/v1/state` |
| **Phase 6 Release Gate** | Live readiness checks across Gemini key, RBAC, evals, and audit | `GET /api/v1/release/status`, `POST /verify` |

---

## Quick Start (Local & Docker)

### 1. Local Development

```bash
npm install
cp .env.example .env   # Add GEMINI_API_KEY
npm run lint           # TypeScript type-check
npm test               # Automated unit tests (RBAC, SHA-256 signatures, P95 math)
npm run dev            # Runs full-stack Express + Vite server on http://localhost:3000
```

### 2. Docker Compose (App + PostgreSQL 16)

```bash
GEMINI_API_KEY=your_key_here docker compose up --build
```

---

## Repository Structure

```text
├── .github/workflows/ci.yml   # GitHub Actions CI (lint, test, build)
├── docs/ARCHITECTURE.md       # PRD, ADR-001, and security criteria
├── server/
│   ├── app.ts                 # Testable Express REST API & RBAC middleware
│   ├── auth.ts                # Scrypt password hashing & HMAC-SHA256 Bearer auth
│   ├── engine.ts              # RBAC Permission Engine, telemetry math & Gemini SDK
│   └── store.ts               # PostgreSQL (pg) + local JSON state persistence
├── server.ts                  # Server entry point + Vite middleware
├── src/
│   ├── components/            # 15 modular React + TypeScript UI views
│   ├── data/mockData.ts       # Seed agents, workflows, tool policies & eval cases
│   ├── db/schema.sql          # PostgreSQL 16 DDL migration schema
│   ├── services/geminiService.ts
│   └── types/agentops.ts
├── tests/
│   ├── agentops.test.ts       # Unit tests (RBAC, SHA-256 signatures, P95 math)
│   └── api.integration.test.ts # HTTP API integration tests (Auth, 401/403 RBAC, Gates)
├── Dockerfile
└── docker-compose.yml
```

## Workflow Step State Reset Fix

- Added `resetRemainingSteps` in `server/app.ts` to reset subsequent workflow steps (`status: 'pending'`, cleared `output`, halted `logs`, `durationMs: 0`, `tokensUsed: 0`, cleared `errorDetails`, `approvalRequired: false`) when an upstream step is blocked by RBAC/Zero-Trust or fails during execution.
- Verified with `npm run lint` (`tsc --noEmit`), `npm test` (8/8 passing), and live UI execution on `http://localhost:3000`.
