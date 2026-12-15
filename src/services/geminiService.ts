/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { AuditLog } from '../types/agentops';

export interface AgentSandboxResponse {
  output: string;
  modelUsed: string;
  tokensUsed: number;
  durationMs: number;
  auditLogs: AuditLog[];
}

export async function runAgentSandbox(
  agentId: string,
  userPrompt: string,
  authToken: string | null
): Promise<AgentSandboxResponse> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch('/api/v1/agents/test', {
    method: 'POST',
    headers,
    body: JSON.stringify({ agentId, prompt: userPrompt }),
  });

  const data = await response.json();
  if (!response.ok) {
    const err = new Error(data.error || `Server error (${response.status})`) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }
  return data as AgentSandboxResponse;
}
