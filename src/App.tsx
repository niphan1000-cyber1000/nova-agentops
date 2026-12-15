/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { AgentStudioView } from './components/AgentStudioView';
import { WorkflowEngineView } from './components/WorkflowEngineView';
import { ConnectorHubView } from './components/ConnectorHubView';
import { HumanReviewView } from './components/HumanReviewView';
import { EvaluationLabView } from './components/EvaluationLabView';
import { MonitoringView } from './components/MonitoringView';
import { AuditLogView } from './components/AuditLogView';
import { ArchitectureView } from './components/ArchitectureView';
import { BackendFoundationView } from './components/BackendFoundationView';
import { EnterpriseReleaseView } from './components/EnterpriseReleaseView';
import { PortfolioExportModal } from './components/PortfolioExportModal';
import { AuthModal, type AuthUser } from './components/AuthModal';

import {
  initialAgents,
  initialWorkflows,
  initialToolPermissions,
  initialEvaluationTests,
  initialAuditLogs,
  initialPendingApprovals,
} from './data/mockData';

import {
  Agent,
  AgentRole,
  Workflow,
  ToolPermission,
  EvaluationTest,
  AuditLog,
  PendingApproval,
} from './types/agentops';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [agents, setAgents] = useState<Agent[]>(initialAgents);
  const [workflows, setWorkflows] = useState<Workflow[]>(initialWorkflows);
  const [toolPermissions, setToolPermissions] = useState<ToolPermission[]>(initialToolPermissions);
  const [evaluationTests, setEvaluationTests] = useState<EvaluationTest[]>(initialEvaluationTests);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(initialAuditLogs);
  const [pendingApprovals, setPendingApprovals] = useState<PendingApproval[]>(initialPendingApprovals);
  const [geminiConnected, setGeminiConnected] = useState<boolean>(false);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);

  // In-memory Bearer session state (never stored in localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [needsBootstrap, setNeedsBootstrap] = useState<boolean>(false);
  const [envPasscodeConfigured, setEnvPasscodeConfigured] = useState<boolean>(false);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [authPromptReason, setAuthPromptReason] = useState<string | null>(null);
  const [rbacBanner, setRbacBanner] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/state')
      .then((res) => res.json())
      .then((data) => {
        if (data.agents) setAgents(data.agents);
        if (data.workflows) setWorkflows(data.workflows);
        if (data.toolPermissions) setToolPermissions(data.toolPermissions);
        if (data.evaluationTests) setEvaluationTests(data.evaluationTests);
        if (data.auditLogs) setAuditLogs(data.auditLogs);
        if (data.pendingApprovals) setPendingApprovals(data.pendingApprovals);
        setGeminiConnected(Boolean(data.geminiConnected));
      })
      .catch((err) => console.error('Failed to load initial server state:', err));

    fetch('/api/v1/auth/status')
      .then((res) => res.json())
      .then((data) => {
        setNeedsBootstrap(Boolean(data.needsBootstrap));
        setEnvPasscodeConfigured(Boolean(data.envPasscodeConfigured));
      })
      .catch((err) => console.error('Failed to check auth status:', err));
  }, []);

  const authHeaders = (extra?: Record<string, string>): Record<string, string> => {
    const headers: Record<string, string> = { ...(extra || {}) };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    return headers;
  };

  const openAuthPrompt = (reason?: string) => {
    setAuthPromptReason(reason || null);
    setIsAuthOpen(true);
  };

  const handleProtectedResponse = async (res: Response, fallbackMsg: string) => {
    const data = await res.json();
    if (res.status === 401) {
      openAuthPrompt(data.error || 'Please sign in to perform this action.');
    } else if (res.status === 403) {
      setRbacBanner(data.error || 'Forbidden: your current role cannot perform this action.');
    }
    if (!res.ok) {
      throw new Error(data.error || fallbackMsg);
    }
    setRbacBanner(null);
    return data;
  };

  const handleUpdateAgent = async (updatedAgent: Agent) => {
    const previous = agents;
    setAgents((prev) => prev.map((a) => (a.id === updatedAgent.id ? updatedAgent : a)));
    try {
      const res = await fetch(`/api/v1/agents/${updatedAgent.id}`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(updatedAgent),
      });
      const data = await handleProtectedResponse(res, 'Failed to update agent.');
      if (data.auditLogs) setAuditLogs(data.auditLogs);
    } catch {
      setAgents(previous);
    }
  };

  const handleRunWorkflow = async (workflowId: string): Promise<string | null> => {
    const previous = workflows;
    setWorkflows((prev) =>
      prev.map((wf) => (wf.id === workflowId ? { ...wf, status: 'running' } : wf))
    );

    try {
      const res = await fetch(`/api/v1/workflows/${workflowId}/execute`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
      });
      const data = await res.json();
      if (res.status === 401) {
        setWorkflows(previous);
        openAuthPrompt('Sign in as Admin to execute multi-agent workflows.');
        return data.error || 'Authentication required.';
      }
      if (res.status === 403) {
        setWorkflows(previous);
        setRbacBanner(data.error);
        return data.error;
      }
      if (data.workflow) {
        setWorkflows((prev) => prev.map((wf) => (wf.id === workflowId ? data.workflow : wf)));
      }
      if (data.pendingApprovals) setPendingApprovals(data.pendingApprovals);
      if (data.auditLogs) setAuditLogs(data.auditLogs);
      return data.error || (!res.ok ? 'Workflow execution failed.' : null);
    } catch (err: any) {
      setWorkflows(previous);
      return err.message || 'Network error executing workflow.';
    }
  };

  const handleApproveStep = async (workflowId: string, stepId: string) => {
    const existing = pendingApprovals.find(
      (p) => p.workflowId === workflowId && p.stepId === stepId && p.status === 'pending'
    );
    if (existing) {
      await handleApprovePending(existing.id);
    }
  };

  const handleApprovePending = async (approvalId: string) => {
    try {
      const res = await fetch(`/api/v1/approvals/${approvalId}/action`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action: 'APPROVED' }),
      });
      const data = await handleProtectedResponse(res, 'Failed to approve step.');
      if (data.workflows) setWorkflows(data.workflows);
      if (data.pendingApprovals) setPendingApprovals(data.pendingApprovals);
      if (data.auditLogs) setAuditLogs(data.auditLogs);
    } catch (err) {
      console.error('Approval error:', err);
    }
  };

  const handleRejectPending = async (approvalId: string) => {
    try {
      const res = await fetch(`/api/v1/approvals/${approvalId}/action`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action: 'REJECTED' }),
      });
      const data = await handleProtectedResponse(res, 'Failed to reject step.');
      if (data.workflows) setWorkflows(data.workflows);
      if (data.pendingApprovals) setPendingApprovals(data.pendingApprovals);
      if (data.auditLogs) setAuditLogs(data.auditLogs);
    } catch (err) {
      console.error('Rejection error:', err);
    }
  };

  const handleToggleToolApproval = async (toolId: string) => {
    const current = toolPermissions.find((t) => t.id === toolId);
    if (!current) return;
    const nextVal = !current.requireHumanApproval;
    const previous = toolPermissions;
    setToolPermissions((prev) =>
      prev.map((t) => (t.id === toolId ? { ...t, requireHumanApproval: nextVal } : t))
    );
    try {
      const res = await fetch(`/api/v1/tools/${toolId}`, {
        method: 'PATCH',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ requireHumanApproval: nextVal }),
      });
      const data = await handleProtectedResponse(res, 'Failed to update tool policy.');
      if (data.auditLogs) setAuditLogs(data.auditLogs);
    } catch {
      setToolPermissions(previous);
    }
  };

  const handleToggleToolRole = async (toolId: string, role: AgentRole) => {
    const current = toolPermissions.find((t) => t.id === toolId);
    if (!current) return;
    const nextRoles = current.allowedRoles.includes(role)
      ? current.allowedRoles.filter((r) => r !== role)
      : [...current.allowedRoles, role];
    const previous = toolPermissions;
    setToolPermissions((prev) =>
      prev.map((t) => (t.id === toolId ? { ...t, allowedRoles: nextRoles } : t))
    );
    try {
      const res = await fetch(`/api/v1/tools/${toolId}`, {
        method: 'PATCH',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ allowedRoles: nextRoles }),
      });
      const data = await handleProtectedResponse(res, 'Failed to update tool roles.');
      if (data.auditLogs) setAuditLogs(data.auditLogs);
    } catch {
      setToolPermissions(previous);
    }
  };

  const handleRunTestBenchmark = async (testId: string): Promise<string | null> => {
    try {
      const res = await fetch('/api/v1/evaluation/run', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ testId }),
      });
      const data = await res.json();
      if (res.status === 401) {
        openAuthPrompt('Sign in as Admin or Reviewer to run Evaluation Lab benchmarks.');
        return data.error || 'Authentication required.';
      }
      if (res.status === 403) {
        setRbacBanner(data.error);
        return data.error;
      }
      if (!res.ok) {
        if (data.auditLogs) setAuditLogs(data.auditLogs);
        return data.error || 'Evaluation failed.';
      }
      if (data.test) {
        setEvaluationTests((prev) => prev.map((t) => (t.id === testId ? data.test : t)));
      }
      if (data.auditLogs) setAuditLogs(data.auditLogs);
      return null;
    } catch (err: any) {
      return err.message || 'Network error running evaluation.';
    }
  };

  const activePendingCount = pendingApprovals.filter((p) => p.status === 'pending').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      <Navbar
        activeTab={activeTab}
        onExportClick={() => setIsExportOpen(true)}
        apiKeySet={geminiConnected}
        user={authUser}
        needsBootstrap={needsBootstrap}
        onAuthClick={() => openAuthPrompt()}
      />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} pendingApprovalsCount={activePendingCount} />

        <main className="flex-1 overflow-y-auto p-8 bg-slate-950">
          <div className="max-w-7xl mx-auto space-y-4">
            {rbacBanner && (
              <div className="bg-red-500/10 border border-red-500/40 rounded-xl p-3 text-xs text-red-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{rbacBanner}</span>
                </div>
                <button onClick={() => setRbacBanner(null)} className="text-red-300 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {activeTab === 'dashboard' && (
              <DashboardView
                agents={agents}
                workflows={workflows}
                auditLogs={auditLogs}
                pendingCount={activePendingCount}
                onNavigate={setActiveTab}
              />
            )}
            {activeTab === 'architecture' && <ArchitectureView />}
            {activeTab === 'backend' && <BackendFoundationView />}
            {activeTab === 'agents' && (
              <AgentStudioView
                agents={agents}
                authToken={authToken}
                onUpdateAgent={handleUpdateAgent}
                onAuditLogsUpdated={setAuditLogs}
                onAuthRequired={openAuthPrompt}
              />
            )}
            {activeTab === 'workflows' && (
              <WorkflowEngineView
                workflows={workflows}
                agents={agents}
                onRunWorkflow={handleRunWorkflow}
                onApproveStep={handleApproveStep}
              />
            )}
            {activeTab === 'connectors' && (
              <ConnectorHubView
                toolPermissions={toolPermissions}
                onToggleApproval={handleToggleToolApproval}
                onToggleRole={handleToggleToolRole}
              />
            )}
            {activeTab === 'reviews' && (
              <HumanReviewView
                pendingApprovals={pendingApprovals}
                onApprove={handleApprovePending}
                onReject={handleRejectPending}
              />
            )}
            {activeTab === 'evaluation' && (
              <EvaluationLabView evaluationTests={evaluationTests} onRunTest={handleRunTestBenchmark} />
            )}
            {activeTab === 'monitoring' && <MonitoringView />}
            {activeTab === 'audit' && <AuditLogView auditLogs={auditLogs} />}
            {activeTab === 'release' && (
              <EnterpriseReleaseView authToken={authToken} onAuthRequired={openAuthPrompt} />
            )}
          </div>
        </main>
      </div>

      <PortfolioExportModal isOpen={isExportOpen} onClose={() => setIsExportOpen(false)} />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => {
          setIsAuthOpen(false);
          setAuthPromptReason(null);
        }}
        needsBootstrap={needsBootstrap}
        envPasscodeConfigured={envPasscodeConfigured}
        user={authUser}
        authToken={authToken}
        promptReason={authPromptReason}
        onAuthenticated={(token, user) => {
          setAuthToken(token);
          setAuthUser(user);
          setNeedsBootstrap(false);
          setRbacBanner(null);
        }}
        onSignOut={() => {
          setAuthToken(null);
          setAuthUser(null);
          setRbacBanner(null);
        }}
      />
    </div>
  );
}
