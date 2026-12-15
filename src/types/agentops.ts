/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AgentRole =
  | 'Requirement Analyst'
  | 'Tech Architect'
  | 'Developer'
  | 'Testing Agent'
  | 'Security Reviewer'
  | 'Custom';

export type AgentStatus = 'active' | 'idle' | 'error' | 'paused';

export type GeminiModelId = 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite';

export interface Agent {
  id: string;
  name: string;
  role: AgentRole;
  systemPrompt: string;
  model: GeminiModelId;
  temperature: number;
  maxTokens: number;
  assignedTools: string[];
  status: AgentStatus;
  successRate: number;
  totalExecutions: number;
  avatar: string;
}

export type WorkflowStatus = 'idle' | 'running' | 'waiting_approval' | 'completed' | 'failed';
export type StepStatus = 'pending' | 'running' | 'success' | 'failed' | 'waiting_approval';

export interface WorkflowStep {
  id: string;
  agentId: string;
  stepName: string;
  status: StepStatus;
  input: string;
  output: string;
  logs: string[];
  durationMs: number;
  tokensUsed: number;
  errorDetails?: string;
  approvalRequired: boolean;
  toolCalled?: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  triggerType: 'Manual' | 'Webhook' | 'Schedule' | 'GitHub PR';
  status: WorkflowStatus;
  steps: WorkflowStep[];
  createdAt: string;
  lastRun?: string;
  duration?: string;
}

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface ToolPermission {
  id: string;
  toolName: string;
  category: 'Database' | 'Version Control' | 'Cloud Infra' | 'Messaging' | 'Payment';
  riskLevel: RiskLevel;
  allowedRoles: AgentRole[];
  requireHumanApproval: boolean;
  rateLimitPerMin: number;
  activeConnections: number;
  description: string;
}

export interface EvaluationTest {
  id: string;
  name: string;
  category: 'security_vulnerability' | 'hallucination_check' | 'sql_injection' | 'code_correctness' | 'latency_benchmark';
  targetAgentId: string;
  prompt: string;
  expectedOutputSnippet: string;
  lastOutput?: string;
  reasoning?: string;
  status: 'passed' | 'failed' | 'running' | 'pending';
  score: number; // 0 - 100
  latencyMs: number;
  runDate: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  severity: 'info' | 'warn' | 'error' | 'security_alert';
  agentName: string;
  action: string;
  details: string;
  ipAddress: string;
  user: string;
  signature?: string;
}

export interface PendingApproval {
  id: string;
  workflowId: string;
  workflowName: string;
  stepId: string;
  agentName: string;
  toolName: string;
  actionPayload: string;
  reason: string;
  timestamp: string;
  status: 'pending' | 'approved' | 'rejected';
  signature?: string;
}

export interface TelemetrySpan {
  name: string;
  durationMs: number;
  tokens?: number;
  status: string;
}

export interface TelemetryTrace {
  traceId: string;
  pipeline: string;
  timestamp: string;
  totalDurationMs: number;
  totalTokens: number;
  status: 'OK' | 'ERROR' | 'PAUSED';
  spans: TelemetrySpan[];
}

export interface TelemetryMetrics {
  p95LatencyMs: number;
  avgLatencyMs: number;
  tokenConsumptionTotal: number;
  estimatedSpendUSD: number;
  errorRatePercent: number;
  activeTraces: number;
  totalRequests: number;
  geminiConnected: boolean;
  timestamp: string;
}
