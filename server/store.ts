/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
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
}

const DATA_DIR = path.resolve(process.cwd(), '.nova-data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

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

export function loadState(): NovaState {
  if (cachedState) return cachedState;
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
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
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Failed to persist state to disk:', err);
  }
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
