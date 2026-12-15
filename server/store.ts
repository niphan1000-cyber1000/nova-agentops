/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import type {
  Agent,
  AuditLog,
  EvaluationTest,
  PendingApproval,
  TelemetryMetrics,
  TelemetryTrace,
  ToolPermission,
  Workflow,
} from '../src/types/agentops.js';
import {
  initialAgents,
  initialAuditLogs,
  initialEvaluationTests,
  initialPendingApprovals,
  initialToolPermissions,
  initialTraces,
  initialWorkflows,
} from '../src/data/mockData.js';
import { computeP95Latency, createAuditSignature } from './engine.js';

export interface NovaState {
  agents: Agent[];
  workflows: Workflow[];
  toolPermissions: ToolPermission[];
  evaluationTests: EvaluationTest[];
  auditLogs: AuditLog[];
  pendingApprovals: PendingApproval[];
  traces: TelemetryTrace[];
  requestLatencies: number[];
  errorCount: number;
  totalRequests: number;
  adminCredentialHash?: string;
}

function getStateFilePath(): string {
  if (process.env.NOVA_STATE_FILE) {
    return path.resolve(process.env.NOVA_STATE_FILE);
  }
  return path.resolve(process.cwd(), '.nova-data', 'state.json');
}

function cloneDefaults(): NovaState {
  return {
    agents: structuredClone(initialAgents),
    workflows: structuredClone(initialWorkflows),
    toolPermissions: structuredClone(initialToolPermissions),
    evaluationTests: structuredClone(initialEvaluationTests),
    auditLogs: structuredClone(initialAuditLogs),
    pendingApprovals: structuredClone(initialPendingApprovals),
    traces: structuredClone(initialTraces),
    requestLatencies: [320, 410, 290, 342, 510],
    errorCount: 0,
    totalRequests: 5,
  };
}

let cachedState: NovaState | null = null;
let pgPool: Pool | null = null;
let storageMode: 'postgresql' | 'local_json' = 'local_json';

export function getStorageMode(): 'postgresql' | 'local_json' {
  return storageMode;
}

export function resetInMemoryCacheForTests(): void {
  cachedState = null;
}

export async function initStore(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    storageMode = 'local_json';
    loadState();
    return;
  }

  try {
    pgPool = new Pool({ connectionString: databaseUrl });
    await pgPool.query(
      `CREATE TABLE IF NOT EXISTS nova_platform_state (
        id TEXT PRIMARY KEY,
        state JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`
    );
    const result = await pgPool.query<{ state: NovaState }>(
      'SELECT state FROM nova_platform_state WHERE id = $1',
      ['default']
    );
    if (result.rows.length > 0 && result.rows[0]?.state) {
      const defaults = cloneDefaults();
      cachedState = { ...defaults, ...result.rows[0].state };
    } else {
      cachedState = cloneDefaults();
      await pgPool.query(
        `INSERT INTO nova_platform_state (id, state)
         VALUES ($1, $2::jsonb)
         ON CONFLICT (id) DO UPDATE SET state = EXCLUDED.state, updated_at = NOW()`,
        ['default', JSON.stringify(cachedState)]
      );
    }
    storageMode = 'postgresql';
    console.log('NOVA AgentOps persistence initialized on PostgreSQL.');
  } catch (err) {
    console.warn('PostgreSQL unavailable, falling back to local JSON store:', err);
    pgPool = null;
    storageMode = 'local_json';
    loadState();
  }
}

export function loadState(): NovaState {
  if (cachedState) return cachedState;
  const stateFile = getStateFilePath();
  try {
    if (fs.existsSync(stateFile)) {
      const raw = fs.readFileSync(stateFile, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<NovaState>;
      const defaults = cloneDefaults();
      cachedState = {
        agents: parsed.agents ?? defaults.agents,
        workflows: parsed.workflows ?? defaults.workflows,
        toolPermissions: parsed.toolPermissions ?? defaults.toolPermissions,
        evaluationTests: parsed.evaluationTests ?? defaults.evaluationTests,
        auditLogs: parsed.auditLogs ?? defaults.auditLogs,
        pendingApprovals: parsed.pendingApprovals ?? defaults.pendingApprovals,
        traces: parsed.traces ?? defaults.traces,
        requestLatencies: parsed.requestLatencies ?? defaults.requestLatencies,
        errorCount: parsed.errorCount ?? defaults.errorCount,
        totalRequests: parsed.totalRequests ?? defaults.totalRequests,
        adminCredentialHash: parsed.adminCredentialHash,
      };
      return cachedState;
    }
  } catch (err) {
    console.warn('Could not read persisted state, initializing defaults:', err);
  }
  cachedState = cloneDefaults();
  saveState(cachedState);
  return cachedState;
}

export function saveState(state: NovaState): void {
  cachedState = state;
  if (pgPool && storageMode === 'postgresql') {
    void pgPool
      .query(
        `INSERT INTO nova_platform_state (id, state, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET state = EXCLUDED.state, updated_at = NOW()`,
        ['default', JSON.stringify(state)]
      )
      .catch((err) => console.error('Failed to persist state to PostgreSQL:', err));
    return;
  }

  const stateFile = getStateFilePath();
  try {
    const dir = path.dirname(stateFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(stateFile, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Failed to persist state to disk:', err);
  }
}

export function toPublicState(state: NovaState) {
  const { adminCredentialHash: _omit, ...publicRest } = state;
  return publicRest;
}

export function appendAuditLog(
  state: NovaState,
  params: {
    agentName: string;
    action: string;
    details: string;
    severity: AuditLog['severity'];
    user?: string;
    ipAddress?: string;
  }
): AuditLog {
  const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const entry: AuditLog = {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp,
    severity: params.severity,
    agentName: params.agentName,
    action: params.action,
    details: params.details,
    ipAddress: params.ipAddress ?? '127.0.0.1',
    user: params.user ?? 'system_runtime',
    signature: createAuditSignature(`${timestamp}:${params.agentName}:${params.action}:${params.details}`),
  };
  state.auditLogs = [entry, ...state.auditLogs].slice(0, 100);
  return entry;
}

export function recordTrace(state: NovaState, trace: TelemetryTrace, failed = false): void {
  state.traces = [trace, ...state.traces].slice(0, 25);
  state.requestLatencies = [...state.requestLatencies, trace.totalDurationMs].slice(-100);
  state.totalRequests += 1;
  if (failed) {
    state.errorCount += 1;
  }
}

export function getTelemetryMetrics(state: NovaState): TelemetryMetrics {
  const latencies = state.requestLatencies.length > 0 ? state.requestLatencies : [0];
  const avgLatencyMs = Math.round(latencies.reduce((sum, l) => sum + l, 0) / latencies.length);
  const p95LatencyMs = computeP95Latency(latencies);
  const tokenConsumptionTotal = state.traces.reduce((sum, t) => sum + (t.totalTokens || 0), 0);
  const estimatedSpendUSD = Number(((tokenConsumptionTotal / 1_000_000) * 0.35).toFixed(4));
  const errorRatePercent =
    state.totalRequests > 0 ? Number(((state.errorCount / state.totalRequests) * 100).toFixed(2)) : 0;

  return {
    p95LatencyMs,
    avgLatencyMs,
    tokenConsumptionTotal,
    estimatedSpendUSD,
    errorRatePercent,
    activeTraces: state.traces.length,
    totalRequests: state.totalRequests,
    geminiConnected: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  };
}
