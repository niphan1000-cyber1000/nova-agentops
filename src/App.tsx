/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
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
  }, []);

  const handleUpdateAgent = async (updatedAgent: Agent) => {
    setAgents((prev) => prev.map((a) => (a.id === updatedAgent.id ? updatedAgent : a)));
    try {
      const res = await fetch(`/api/v1/agents/${updatedAgent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedAgent),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.auditLogs) setAuditLogs(data.auditLogs);
      }
    } catch (err) {
      console.error('Failed to persist agent update:', err);
    }
  };

  const handleRunWorkflow = async (workflowId: string): Promise<string | null> => {
    setWorkflows((prev) =>
      prev.map((wf) => (wf.id === workflowId ? { ...wf, status: 'running' } : wf))
    );

    try {
      const res = await fetch(`/api/v1/workflows/${workflowId}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.workflow) {
        setWorkflows((prev) => prev.map((wf) => (wf.id === workflowId ? data.workflow : wf)));
      }
      if (data.pendingApprovals) setPendingApprovals(data.pendingApprovals);
      if (data.auditLogs) setAuditLogs(data.auditLogs);
      return data.error || (!res.ok ? 'Workflow execution failed.' : null);
    } catch (err: any) {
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'APPROVED' }),
      });
      const data = await res.json();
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'REJECTED' }),
      });
      const data = await res.json();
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
    setToolPermissions((prev) =>
      prev.map((t) => (t.id === toolId ? { ...t, requireHumanApproval: nextVal } : t))
    );
    try {
      const res = await fetch(`/api/v1/tools/${toolId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requireHumanApproval: nextVal }),
      });
      const data = await res.json();
      if (data.auditLogs) setAuditLogs(data.auditLogs);
    } catch (err) {
      console.error('Failed to update tool policy:', err);
    }
  };

  const handleToggleToolRole = async (toolId: string, role: AgentRole) => {
    const current = toolPermissions.find((t) => t.id === toolId);
    if (!current) return;
    const nextRoles = current.allowedRoles.includes(role)
      ? current.allowedRoles.filter((r) => r !== role)
      : [...current.allowedRoles, role];
    setToolPermissions((prev) =>
      prev.map((t) => (t.id === toolId ? { ...t, allowedRoles: nextRoles } : t))
    );
    try {
      const res = await fetch(`/api/v1/tools/${toolId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allowedRoles: nextRoles }),
      });
      const data = await res.json();
      if (data.auditLogs) setAuditLogs(data.auditLogs);
    } catch (err) {
      console.error('Failed to update tool roles:', err);
    }
  };

  const handleRunTestBenchmark = async (testId: string): Promise<string | null> => {
    try {
      const res = await fetch('/api/v1/evaluation/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testId }),
      });
      const data = await res.json();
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
      <Navbar activeTab={activeTab} onExportClick={() => setIsExportOpen(true)} apiKeySet={geminiConnected} />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} pendingApprovalsCount={activePendingCount} />

        <main className="flex-1 overflow-y-auto p-8 bg-slate-950">
          <div className="max-w-7xl mx-auto">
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
                onUpdateAgent={handleUpdateAgent}
                onAuditLogsUpdated={setAuditLogs}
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
            {activeTab === 'release' && <EnterpriseReleaseView />}
          </div>
        </main>
      </div>

      <PortfolioExportModal isOpen={isExportOpen} onClose={() => setIsExportOpen(false)} />
    </div>
  );
}
