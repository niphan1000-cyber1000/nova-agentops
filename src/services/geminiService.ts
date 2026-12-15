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
  userPrompt: string
): Promise<AgentSandboxResponse> {
  const response = await fetch('/api/v1/agents/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ agentId, prompt: userPrompt }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || `Server error (${response.status})`);
  }
  return data as AgentSandboxResponse;
}
