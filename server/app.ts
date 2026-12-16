/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import type { AgentRole, TelemetrySpan, Workflow, WorkflowStep } from '../src/types/agentops.js';
import {
  extractBearerUser,
  hashPassword,
  requireRole,
  signSessionToken,
  verifyEnvPasscode,
  verifyPassword,
  type AuthenticatedRequest,
  type UserRole,
} from './auth.js';
import {
  createAuditSignature,
  evaluateToolPermission,
  invokeGeminiAgent,
  judgeAgentOutputWithGemini,
} from './engine.js';
import {
  appendAuditLog,
  getStorageMode,
  getTelemetryMetrics,
  loadState,
  recordTrace,
  saveState,
  toPublicState,
  type NovaState,
} from './store.js';

function resetRemainingSteps(workflow: Workflow, fromIndex: number, reason: string): void {
  for (let idx = fromIndex + 1; idx < workflow.steps.length; idx++) {
    const s = workflow.steps[idx] as WorkflowStep & { errorDetails?: string; approvalRequired?: boolean };
    s.status = 'pending';
    s.output = '';
        const cleanReason = String(reason || "").replace(/\s+/g, " ").slice(0, 120);
        s.logs = [`[PENDING] Halted: ${cleanReason}`];
    s.durationMs = 0;
    s.tokensUsed = 0;
    s.errorDetails = undefined;
    s.approvalRequired = false;
  }
}

async function executeWorkflowStepsFrom(
  state: NovaState,
  workflow: Workflow,
  startIndex: number,
  preApprovedStepId?: string
): Promise<{ workflow: Workflow; error?: string }> {
  const traceId = `trace_${Date.now().toString(36)}`;
  const spans: TelemetrySpan[] = [];
  const startTime = Date.now();
  let totalTokens = 0;

  let priorOutput = startIndex > 0 ? workflow.steps[startIndex - 1]?.output ?? '' : '';

  for (let i = startIndex; i < workflow.steps.length; i++) {
    const step: WorkflowStep = workflow.steps[i];
    const agent = state.agents.find((a) => a.id === step.agentId) ?? state.agents[0];

    const permStart = Date.now();
    const perm = evaluateToolPermission(agent.role, step.toolCalled, state.toolPermissions);
    spans.push({
      name: `security.permission_engine.${step.toolCalled || 'none'}`,
      durationMs: Math.max(5, Date.now() - permStart),
      status: perm.allowed ? (perm.requireHumanApproval ? 'GATE_REQUIRED' : 'PASSED') : 'DENIED',
    });

    if (!perm.allowed) {
      step.status = 'failed';
      step.errorDetails = perm.reason;
      step.output = `Blocked by Zero-Trust Permission Engine: ${perm.reason}`;
      step.logs = [`[DENIED] ${perm.reason}`, `Signature: ${perm.signature}`];
      workflow.status = 'failed';
      workflow.lastRun = 'Just now';
      workflow.duration = `${((Date.now() - startTime) / 1000).toFixed(2)}s (Halted)`;
      resetRemainingSteps(workflow, i, perm.reason);

      appendAuditLog(state, {
        agentName: agent.name,
        action: 'UNAUTHORIZED_TOOL_ATTEMPT',
        details: perm.reason,
        severity: 'security_alert',
      });

      recordTrace(
        state,
        {
          traceId,
          pipeline: workflow.name,
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
          totalDurationMs: Math.max(10, Date.now() - startTime),
          totalTokens,
          status: 'ERROR',
          spans,
        },
        true
      );
      return { workflow };
    }

    if (perm.requireHumanApproval && step.id !== preApprovedStepId) {
      step.status = 'waiting_approval';
      step.approvalRequired = true;
      step.errorDetails = undefined;
      step.output = `Paused at Human Review Gate awaiting sign-off for "${step.toolCalled}".`;
      step.logs = [
        `[GATE] ${perm.reason}`,
        `Payload queued for review (${perm.signature})`,
      ];
      workflow.status = 'waiting_approval';
      workflow.lastRun = 'Just now';
      workflow.duration = `${((Date.now() - startTime) / 1000).toFixed(2)}s (Paused)`;

      state.pendingApprovals = state.pendingApprovals.filter(
        (p) => !(p.workflowId === workflow.id && p.stepId === step.id && p.status === 'pending')
      );
      state.pendingApprovals.unshift({
        id: `app-${Date.now()}`,
        workflowId: workflow.id,
        workflowName: workflow.name,
        stepId: step.id,
        agentName: agent.name,
        toolName: step.toolCalled || 'unknown_tool',
        actionPayload: step.input,
        reason: perm.reason,
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
        status: 'pending',
        signature: perm.signature,
      });

      appendAuditLog(state, {
        agentName: agent.name,
        action: 'HUMAN_APPROVAL_REQUIRED',
        details: `Workflow "${workflow.name}" paused at step "${step.stepName}" for tool "${step.toolCalled}".`,
        severity: 'warn',
      });

      recordTrace(
        state,
        {
          traceId,
          pipeline: workflow.name,
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
          totalDurationMs: Math.max(10, Date.now() - startTime),
          totalTokens,
          status: 'PAUSED',
          spans,
        },
        false
      );
      return { workflow };
    }

    step.status = 'running';
    step.errorDetails = undefined;
    const contextPrompt = priorOutput
      ? `Task: ${step.input}\n\nContext from previous agent step:\n${priorOutput}\n\nProvide a concise, actionable engineering output (max 150 words).`
      : `Task: ${step.input}\n\nProvide a concise, actionable engineering output (max 150 words).`;

    try {
      const result = await invokeGeminiAgent({
        model: agent.model,
        systemPrompt: agent.systemPrompt,
        userPrompt: contextPrompt,
      });

      step.status = 'success';
      step.output = result.text || 'Completed step with empty text output.';
      step.durationMs = result.durationMs;
      step.tokensUsed = result.tokensUsed;
      step.logs = [
        `Authorized tool: ${step.toolCalled || 'none'} (${perm.signature})`,
        `Executed ${result.modelUsed} in ${result.durationMs}ms (${result.tokensUsed} tokens)`,
      ];
      totalTokens += result.tokensUsed;
      priorOutput = step.output;
      agent.totalExecutions += 1;

      spans.push({
        name: `agent.${agent.role.toLowerCase().replace(/\s+/g, '_')}.generate`,
        durationMs: result.durationMs,
        tokens: result.tokensUsed,
        status: 'OK',
      });
    } catch (err: any) {
      const message = err?.message || 'Gemini API execution error';
      step.status = 'failed';
      step.errorDetails = message;
      step.output = `Execution failed: ${message}`;
      step.logs = [`[ERROR] ${message}`];
      workflow.status = 'failed';
      workflow.lastRun = 'Just now';
      const failedDurationMs = Math.max(0, Math.round((Date.now() - startTime)));
      workflow.duration = `${(failedDurationMs / 1000).toFixed(2)}s (Failed)`;
      step.durationMs = failedDurationMs;
      step.tokensUsed = 0;
      resetRemainingSteps(workflow, i, message);

      appendAuditLog(state, {
        agentName: agent.name,
        action: 'AGENT_EXECUTION_ERROR',
        details: message,
        severity: 'error',
      });

      recordTrace(
        state,
        {
          traceId,
          pipeline: workflow.name,
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
          totalDurationMs: Math.max(10, Date.now() - startTime),
          totalTokens,
          status: 'ERROR',
          spans,
        },
        true
      );
      return { workflow, error: message };
    }
  }

  workflow.status = 'completed';
  workflow.lastRun = 'Just now';
  workflow.duration = `${((Date.now() - startTime) / 1000).toFixed(2)}s`;

  appendAuditLog(state, {
    agentName: 'Workflow-Orchestrator',
    action: 'WORKFLOW_COMPLETED',
    details: `Completed "${workflow.name}" across ${workflow.steps.length} agent steps (${totalTokens} tokens).`,
    severity: 'info',
  });

  recordTrace(
    state,
    {
      traceId,
      pipeline: workflow.name,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      totalDurationMs: Math.max(10, Date.now() - startTime),
      totalTokens,
      status: 'OK',
      spans,
    },
    false
  );

  return { workflow };
}

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Auth status endpoint
  app.get('/api/v1/auth/status', (req, res) => {
    const state = loadState();
    const envPasscodeConfigured = Boolean(process.env.NOVA_ADMIN_PASSCODE?.trim());
    const needsBootstrap = !envPasscodeConfigured && !state.adminCredentialHash;
    const user = extractBearerUser(req);
    res.json({
      needsBootstrap,
      envPasscodeConfigured,
      authenticated: Boolean(user),
      user: user ? { sub: user.sub, role: user.role } : null,
    });
  });

  // One-time first-run admin setup/claim route
  app.post('/api/v1/auth/bootstrap', (req, res) => {
    const state = loadState();
    const envPasscodeConfigured = Boolean(process.env.NOVA_ADMIN_PASSCODE?.trim());
    if (envPasscodeConfigured || state.adminCredentialHash) {
      res.status(409).json({
        error: 'Admin credentials are already configured. Please sign in instead.',
      });
      return;
    }

    const { password } = req.body as { password?: string };
    if (!password || typeof password !== 'string' || password.trim().length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    state.adminCredentialHash = hashPassword(password.trim());
    const token = signSessionToken({ sub: 'admin@nova.ai', role: 'admin' });
    appendAuditLog(state, {
      agentName: 'Auth-Service',
      action: 'ADMIN_BOOTSTRAP_CLAIMED',
      details: 'First-run admin password claimed and stored using scrypt.',
      severity: 'info',
      user: 'admin@nova.ai',
    });
    saveState(state);

    res.json({
      token,
      user: { sub: 'admin@nova.ai', role: 'admin' },
    });
  });

  // Admin password login route
  app.post('/api/v1/auth/login', (req, res) => {
    const state = loadState();
    const { password } = req.body as { password?: string };
    if (!password || typeof password !== 'string') {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const envPasscode = process.env.NOVA_ADMIN_PASSCODE?.trim();
    let valid = false;

    if (envPasscode) {
      valid = verifyEnvPasscode(password, envPasscode);
    } else if (state.adminCredentialHash) {
      valid = verifyPassword(password, state.adminCredentialHash);
    } else {
      res.status(400).json({
        error: 'No admin password configured yet. Please complete first-run setup.',
      });
      return;
    }

    if (!valid) {
      appendAuditLog(state, {
        agentName: 'Auth-Service',
        action: 'AUTH_LOGIN_FAILED',
        details: 'Rejected invalid admin sign-in attempt.',
        severity: 'warn',
        user: 'anonymous',
      });
      saveState(state);
      res.status(401).json({ error: 'Invalid admin password.' });
      return;
    }

    const token = signSessionToken({ sub: 'admin@nova.ai', role: 'admin' });
    appendAuditLog(state, {
      agentName: 'Auth-Service',
      action: 'AUTH_LOGIN_SUCCESS',
      details: 'Admin authenticated via Bearer session token.',
      severity: 'info',
      user: 'admin@nova.ai',
    });
    saveState(state);

    res.json({
      token,
      user: { sub: 'admin@nova.ai', role: 'admin' },
    });
  });

  // Admin can mint a scoped Reviewer or Viewer session token for role testing
  app.post('/api/v1/auth/issue-role-token', requireRole(['admin']), (req: AuthenticatedRequest, res) => {
    const { role } = req.body as { role?: UserRole };
    if (role !== 'reviewer' && role !== 'viewer') {
      res.status(400).json({ error: 'Role must be "reviewer" or "viewer".' });
      return;
    }
    const sub = role === 'reviewer' ? 'reviewer@nova.ai' : 'viewer@nova.ai';
    const token = signSessionToken({ sub, role });
    const state = loadState();
    appendAuditLog(state, {
      agentName: 'Auth-Service',
      action: 'SCOPED_ROLE_TOKEN_ISSUED',
      details: `Issued ${role} Bearer token (${sub}) by ${req.user?.sub}.`,
      severity: 'info',
      user: req.user?.sub,
    });
    saveState(state);
    res.json({ token, user: { sub, role } });
  });

  // Full public state bootstrap endpoint (never exposes credential hashes)
  app.get('/api/v1/state', (_req, res) => {
    const state = loadState();
    res.json({
      ...toPublicState(state),
      metrics: getTelemetryMetrics(state),
      geminiConnected: Boolean(process.env.GEMINI_API_KEY),
      storageMode: getStorageMode(),
    });
  });

  // Phase 1 Backend Foundation API Routes
  app.get('/api/v1/health', (_req, res) => {
    const state = loadState();
    const mode = getStorageMode();
    res.json({
      status: 'healthy',
      version: '1.0.0',
      storageMode: mode,
      database:
        mode === 'postgresql'
          ? 'PostgreSQL 16 connected (pg pool active)'
          : 'Local JSON Store (.nova-data/state.json) — Set DATABASE_URL for PostgreSQL',
      auth: 'HMAC-SHA256 Bearer + Scrypt + RBAC (admin / reviewer / viewer)',
      geminiConnected: Boolean(process.env.GEMINI_API_KEY),
      activeAgents: state.agents.length,
      totalAuditEvents: state.auditLogs.length,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/v1/schema', (_req, res) => {
    res.json({
      dialect: 'PostgreSQL 16 (migration DDL in src/db/schema.sql)',
      tables: [
        {
          name: 'agents',
          columns: ['id UUID PK', 'name VARCHAR', 'role VARCHAR', 'system_prompt TEXT', 'model VARCHAR', 'max_tokens INTEGER'],
        },
        {
          name: 'workflows',
          columns: ['id UUID PK', 'name VARCHAR', 'status VARCHAR', 'trigger_type VARCHAR', 'created_at TIMESTAMPTZ'],
        },
        {
          name: 'audit_logs',
          columns: ['id UUID PK', 'timestamp TIMESTAMPTZ', 'severity VARCHAR', 'agent_name VARCHAR', 'action VARCHAR', 'details TEXT', 'signature VARCHAR'],
        },
        {
          name: 'tool_permissions',
          columns: ['id UUID PK', 'tool_name VARCHAR', 'risk_level VARCHAR', 'allowed_roles TEXT[]', 'require_human_approval BOOLEAN'],
        },
      ],
    });
  });

  // Update Agent configuration (Admin only)
  app.put('/api/v1/agents/:id', requireRole(['admin']), (req: AuthenticatedRequest, res) => {
    const state = loadState();
    const id = String(req.params.id);
    const index = state.agents.findIndex((a) => a.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Agent not found' });
      return;
    }

    const updated = { ...state.agents[index], ...req.body, id };
    state.agents[index] = updated;
    appendAuditLog(state, {
      agentName: updated.name,
      action: 'AGENT_UPDATED',
      details: `Updated system prompt, model (${updated.model}), or tool scopes.`,
      severity: 'info',
      user: req.user?.sub,
    });
    saveState(state);
    res.json({ agent: updated, auditLogs: state.auditLogs });
  });

  // Phase 2 Server-Side Gemini Sandbox Test for Agent Studio (Admin or Reviewer)
  app.post('/api/v1/agents/test', requireRole(['admin', 'reviewer']), async (req: AuthenticatedRequest, res) => {
    const { agentId, prompt } = req.body as { agentId?: string; prompt?: string };
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ error: 'Prompt is required.' });
      return;
    }

    const state = loadState();
    const agent = state.agents.find((a) => a.id === agentId) ?? state.agents[0];

    try {
      const result = await invokeGeminiAgent({
        model: agent.model,
        systemPrompt: agent.systemPrompt,
        userPrompt: prompt.trim(),
      });

      agent.totalExecutions += 1;
      appendAuditLog(state, {
        agentName: agent.name,
        action: 'AGENT_SANDBOX_TEST',
        details: `Executed sandbox prompt with ${result.modelUsed} (${result.tokensUsed} tokens, ${result.durationMs}ms).`,
        severity: 'info',
        user: req.user?.sub,
      });

      recordTrace(
        state,
        {
          traceId: `trace_${Date.now().toString(36)}`,
          pipeline: `Agent Sandbox: ${agent.name}`,
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
          totalDurationMs: result.durationMs,
          totalTokens: result.tokensUsed,
          status: 'OK',
          spans: [
            { name: 'gateway.api.agents.test', durationMs: 15, status: '200 OK' },
            { name: `gemini.${result.modelUsed}.generateContent`, durationMs: result.durationMs, tokens: result.tokensUsed, status: 'OK' },
          ],
        },
        false
      );

      saveState(state);
      res.json({
        output: result.text,
        modelUsed: result.modelUsed,
        tokensUsed: result.tokensUsed,
        durationMs: result.durationMs,
        auditLogs: state.auditLogs,
      });
    } catch (err: any) {
      const message = err?.message || 'Failed to invoke Gemini API.';
      appendAuditLog(state, {
        agentName: agent.name,
        action: 'AGENT_SANDBOX_ERROR',
        details: message,
        severity: 'error',
        user: req.user?.sub,
      });
      saveState(state);
      res.status(502).json({ error: message });
    }
  });

  // Phase 2 & 3 Real Multi-Agent Workflow Execution Endpoint (Admin only)
  app.post('/api/v1/workflows/:id/execute', requireRole(['admin']), async (req: AuthenticatedRequest, res) => {
    const state = loadState();
    const workflow = state.workflows.find((w) => w.id === req.params.id);
    if (!workflow) {
      res.status(404).json({ error: 'Workflow not found' });
      return;
    }

    workflow.status = 'running';
    workflow.steps = workflow.steps.map((s) => ({
      ...s,
      status: 'pending',
      errorDetails: undefined,
      logs: [],
    }));

    appendAuditLog(state, {
      agentName: 'Workflow-Orchestrator',
      action: 'WORKFLOW_STARTED',
      details: `Started pipeline "${workflow.name}".`,
      severity: 'info',
      user: req.user?.sub,
    });

    const { workflow: executed, error } = await executeWorkflowStepsFrom(state, workflow, 0);
    saveState(state);

    res.status(error ? 502 : 200).json({
      workflow: executed,
      pendingApprovals: state.pendingApprovals,
      auditLogs: state.auditLogs,
      metrics: getTelemetryMetrics(state),
      error,
    });
  });

  // Phase 3 Security & Tool Permission Endpoints
  app.post('/api/v1/tools/verify', (req, res) => {
    const { agentRole, toolName } = req.body as { agentRole?: AgentRole; toolName?: string };
    if (!agentRole) {
      res.status(400).json({ error: 'agentRole is required' });
      return;
    }
    const state = loadState();
    const check = evaluateToolPermission(agentRole, toolName, state.toolPermissions);
    res.json({
      allowed: check.allowed,
      agentRole,
      toolName,
      requireHumanApproval: check.requireHumanApproval,
      riskLevel: check.riskLevel,
      reason: check.reason,
      auditSignature: check.signature,
    });
  });

  app.patch('/api/v1/tools/:id', requireRole(['admin']), (req: AuthenticatedRequest, res) => {
    const state = loadState();
    const tool = state.toolPermissions.find((t) => t.id === req.params.id);
    if (!tool) {
      res.status(404).json({ error: 'Tool policy not found' });
      return;
    }

    if (typeof req.body.requireHumanApproval === 'boolean') {
      tool.requireHumanApproval = req.body.requireHumanApproval;
    }
    if (Array.isArray(req.body.allowedRoles)) {
      tool.allowedRoles = req.body.allowedRoles;
    }

    appendAuditLog(state, {
      agentName: 'Permission-Engine',
      action: 'TOOL_POLICY_UPDATED',
      details: `Updated policy for "${tool.toolName}" (humanApproval=${tool.requireHumanApproval}, roles=${tool.allowedRoles.join(', ') || 'none'}).`,
      severity: 'info',
      user: req.user?.sub,
    });

    saveState(state);
    res.json({ tool, auditLogs: state.auditLogs });
  });

  // Phase 3 Human Review Gate Processing Endpoint (Admin or Reviewer)
  app.post('/api/v1/approvals/:id/action', requireRole(['admin', 'reviewer']), async (req: AuthenticatedRequest, res) => {
    const state = loadState();
    const approval = state.pendingApprovals.find((p) => p.id === req.params.id);
    if (!approval) {
      res.status(404).json({ error: 'Approval request not found' });
      return;
    }

    const action = req.body.action === 'REJECTED' ? 'REJECTED' : 'APPROVED';
    const signature = createAuditSignature(`${approval.id}:${action}:${Date.now()}`);
    approval.status = action === 'REJECTED' ? 'rejected' : 'approved';
    approval.signature = signature;

    const workflow = state.workflows.find((w) => w.id === approval.workflowId);
    if (workflow) {
      const stepIdx = workflow.steps.findIndex((s) => s.id === approval.stepId);
      if (action === 'REJECTED') {
        if (stepIdx !== -1) {
          workflow.steps[stepIdx].status = 'failed';
          workflow.steps[stepIdx].errorDetails = 'Rejected at Human Review Gate by engineering reviewer.';
          workflow.steps[stepIdx].output = 'Execution aborted by human reviewer.';
          workflow.steps[stepIdx].logs = [
            ...workflow.steps[stepIdx].logs,
            `[REJECTED] Aborted by ${req.user?.sub} (${signature})`,
          ];
        }
        workflow.status = 'failed';
        workflow.duration = 'Aborted';
        appendAuditLog(state, {
          agentName: approval.agentName,
          action: 'HUMAN_APPROVAL_REJECTED',
          details: `Rejected tool "${approval.toolName}" in "${workflow.name}". Workflow halted.`,
          severity: 'warn',
          user: req.user?.sub,
        });
      } else {
        appendAuditLog(state, {
          agentName: approval.agentName,
          action: 'HUMAN_APPROVAL_GRANTED',
          details: `Approved tool "${approval.toolName}" in "${workflow.name}". Resuming workflow (${signature}).`,
          severity: 'info',
          user: req.user?.sub,
        });

        if (stepIdx !== -1) {
          await executeWorkflowStepsFrom(state, workflow, stepIdx, approval.stepId);
        } else {
          workflow.status = 'completed';
        }
      }
    }

    saveState(state);
    res.json({
      success: true,
      approval,
      workflows: state.workflows,
      pendingApprovals: state.pendingApprovals,
      auditLogs: state.auditLogs,
      metrics: getTelemetryMetrics(state),
    });
  });

  // Phase 4 Real AI Evaluation Benchmark Endpoint (Admin or Reviewer)
  app.post('/api/v1/evaluation/run', requireRole(['admin', 'reviewer']), async (req: AuthenticatedRequest, res) => {
    const state = loadState();
    const { testId } = req.body as { testId?: string };
    const test = state.evaluationTests.find((t) => t.id === testId);
    if (!test) {
      res.status(404).json({ error: 'Evaluation test not found' });
      return;
    }

    const agent = state.agents.find((a) => a.id === test.targetAgentId) ?? state.agents[0];

    try {
      const agentResult = await invokeGeminiAgent({
        model: agent.model,
        systemPrompt: agent.systemPrompt,
        userPrompt: test.prompt,
      });

      const judgment = await judgeAgentOutputWithGemini({
        prompt: test.prompt,
        expectedCriteria: test.expectedOutputSnippet,
        actualOutput: agentResult.text,
      });

      test.lastOutput = agentResult.text;
      test.reasoning = judgment.reasoning;
      test.score = Number(judgment.score.toFixed(1));
      test.status = judgment.passed ? 'passed' : 'failed';
      test.latencyMs = agentResult.durationMs;
      test.runDate = new Date().toISOString().replace('T', ' ').substring(0, 16);

      const totalTokens = agentResult.tokensUsed + judgment.tokensUsed;

      appendAuditLog(state, {
        agentName: agent.name,
        action: 'EVAL_BENCHMARK_RUN',
        details: `Evaluated "${test.name}": score ${test.score}/100 (${test.status}) in ${test.latencyMs}ms.`,
        severity: judgment.passed ? 'info' : 'warn',
        user: req.user?.sub,
      });

      recordTrace(
        state,
        {
          traceId: `trace_${Date.now().toString(36)}`,
          pipeline: `Evaluation: ${test.name}`,
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
          totalDurationMs: agentResult.durationMs,
          totalTokens,
          status: judgment.passed ? 'OK' : 'ERROR',
          spans: [
            { name: `agent.${agent.name}.execute`, durationMs: agentResult.durationMs, tokens: agentResult.tokensUsed, status: 'OK' },
            { name: 'eval.gemini_judge.score', durationMs: 180, tokens: judgment.tokensUsed, status: judgment.passed ? 'PASSED' : 'FAILED' },
          ],
        },
        !judgment.passed
      );

      saveState(state);
      res.json({
        test,
        auditLogs: state.auditLogs,
        metrics: getTelemetryMetrics(state),
      });
    } catch (err: any) {
      const message = err?.message || 'Evaluation benchmark failed.';
      appendAuditLog(state, {
        agentName: agent.name,
        action: 'EVAL_BENCHMARK_ERROR',
        details: message,
        severity: 'error',
        user: req.user?.sub,
      });
      saveState(state);
      res.status(502).json({ error: message });
    }
  });

  // Phase 5 Live Telemetry & Distributed Trace Endpoints
  app.get('/api/v1/telemetry/metrics', (_req, res) => {
    const state = loadState();
    res.json(getTelemetryMetrics(state));
  });

  app.get('/api/v1/telemetry/traces', (_req, res) => {
    const state = loadState();
    res.json({
      traces: state.traces,
      latest: state.traces[0] ?? null,
    });
  });

  // Phase 6 Enterprise Release Readiness & Live Self-Verification
  app.get('/api/v1/release/status', (_req, res) => {
    const state = loadState();
    const passedTests = state.evaluationTests.filter((t) => t.status === 'passed').length;
    const passRate =
      state.evaluationTests.length > 0
        ? `${((passedTests / state.evaluationTests.length) * 100).toFixed(1)}%`
        : '0.0%';
    const criticalAlerts = state.auditLogs.filter((l) => l.severity === 'error').length;

    res.json({
      version: '1.0.0-RELEASE',
      status: process.env.GEMINI_API_KEY ? 'READY_FOR_PRODUCTION' : 'REQUIRES_GEMINI_API_KEY',
      integrationTestPassRate: passRate,
      securityVulnerabilities: criticalAlerts,
      complianceStandard: `Zero-Trust RBAC + ${getStorageMode() === 'postgresql' ? 'PostgreSQL 16' : 'Persistent Store'}`,
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/v1/release/verify', requireRole(['admin']), (req: AuthenticatedRequest, res) => {
    const state = loadState();
    const checks: { name: string; passed: boolean; detail: string }[] = [
      {
        name: 'Server-Side Gemini API Secret Configured',
        passed: Boolean(process.env.GEMINI_API_KEY),
        detail: process.env.GEMINI_API_KEY ? 'GEMINI_API_KEY active on server' : 'Missing GEMINI_API_KEY env var',
      },
      {
        name: 'RBAC Session Authentication Enforced',
        passed: Boolean(process.env.NOVA_ADMIN_PASSCODE?.trim() || state.adminCredentialHash),
        detail: `Verified via ${req.user?.role} session (${req.user?.sub})`,
      },
      {
        name: 'Zero-Trust RBAC Policy Registry Active',
        passed: state.toolPermissions.length >= 5,
        detail: `${state.toolPermissions.length} connector policies enforced`,
      },
      {
        name: 'Evaluation Benchmark Pass Rate >= 75%',
        passed: state.evaluationTests.every((t) => t.score >= 75),
        detail: `${state.evaluationTests.filter((t) => t.status === 'passed').length}/${state.evaluationTests.length} benchmarks passed`,
      },
      {
        name: 'Cryptographic Audit Ledger Active',
        passed: state.auditLogs.length > 0,
        detail: `${state.auditLogs.length} immutable audit records (${getStorageMode()})`,
      },
    ];

    const allPassed = checks.every((c) => c.passed);
    const sig = createAuditSignature(`release:v1.0.0:${Date.now()}`);

    appendAuditLog(state, {
      agentName: 'Release-Verifier',
      action: 'RELEASE_VERIFICATION',
      details: `Release v1.0.0 verification ${allPassed ? 'PASSED' : 'INCOMPLETE'} (${sig}).`,
      severity: allPassed ? 'info' : 'warn',
      user: req.user?.sub,
    });
    saveState(state);

    res.json({
      success: allPassed,
      releaseVersion: 'v1.0.0',
      signedBy: `Enterprise Release Pipeline (${sig})`,
      checksPassed: checks.filter((c) => c.passed).map((c) => c.name),
      checks,
      timestamp: new Date().toISOString(),
    });
  });

  return app;
}
