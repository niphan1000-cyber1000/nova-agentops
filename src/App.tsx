/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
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

import { Agent, Workflow, ToolPermission, EvaluationTest, AuditLog, PendingApproval } from './types/agentops';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [agents, setAgents] = useState<Agent[]>(initialAgents);
  const [workflows, setWorkflows] = useState<Workflow[]>(initialWorkflows);
  const [toolPermissions, setToolPermissions] = useState<ToolPermission[]>(initialToolPermissions);
  const [evaluationTests, setEvaluationTests] = useState<EvaluationTest[]>(initialEvaluationTests);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(initialAuditLogs);
  const [pendingApprovals, setPendingApprovals] = useState<PendingApproval[]>(initialPendingApprovals);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);

  const apiKeySet = true; // AI Studio runtime injects API keys or uses sandbox mode

  const handleUpdateAgent = (updatedAgent: Agent) => {
    setAgents(agents.map((a) => (a.id === updatedAgent.id ? updatedAgent : a)));
    addAuditLog('system_agent', 'AGENT_UPDATED', `Updated configuration and prompts for agent ${updatedAgent.name}`, 'info');
  };

  const handleRunWorkflow = (workflowId: string) => {
    setWorkflows(
      workflows.map((wf) => {
        if (wf.id === workflowId) {
          return {
            ...wf,
            status: 'running',
            steps: wf.steps.map((s, idx) => ({
              ...s,
              status: idx === 0 ? 'running' : 'pending',
            })),
          };
        }
        return wf;
      })
    );
    addAuditLog('system_agent', 'WORKFLOW_STARTED', `Initiated multi-agent execution pipeline (${workflowId})`, 'info');

    // Simulate completion after 2 seconds
    setTimeout(() => {
      setWorkflows((prev) =>
        prev.map((wf) => {
          if (wf.id === workflowId) {
            return {
              ...wf,
              status: 'completed',
              duration: '34s',
              lastRun: 'Just now',
              steps: wf.steps.map((s) => ({ ...s, status: 'success' })),
            };
          }
          return wf;
        })
      );
      addAuditLog('system_agent', 'WORKFLOW_COMPLETED', `Successfully completed workflow execution (${workflowId})`, 'info');
    }, 2500);
  };

  const handleApproveStep = (workflowId: string, stepId: string) => {
    setWorkflows(
      workflows.map((wf) => {
        if (wf.id === workflowId) {
          return {
            ...wf,
            status: 'completed',
            steps: wf.steps.map((s) => (s.id === stepId ? { ...s, status: 'success' } : s)),
          };
        }
        return wf;
      })
    );
    setPendingApprovals(pendingApprovals.map((p) => (p.workflowId === workflowId ? { ...p, status: 'approved' } : p)));
    addAuditLog('admin@nova.ai', 'HUMAN_APPROVAL_GRANTED', `Human reviewer approved step gate (${stepId}) for workflow ${workflowId}`, 'info');
  };

  const handleApprovePending = (approvalId: string) => {
    const approval = pendingApprovals.find((p) => p.id === approvalId);
    if (approval) {
      handleApproveStep(approval.workflowId, approval.stepId);
    }
  };

  const handleRejectPending = (approvalId: string) => {
    setPendingApprovals(pendingApprovals.map((p) => (p.id === approvalId ? { ...p, status: 'rejected' } : p)));
    addAuditLog('admin@nova.ai', 'HUMAN_APPROVAL_REJECTED', `Human reviewer rejected approval gate (${approvalId})`, 'warn');
  };

  const handleToggleToolApproval = (toolId: string) => {
    setToolPermissions(
      toolPermissions.map((t) => (t.id === toolId ? { ...t, requireHumanApproval: !t.requireHumanApproval } : t))
    );
    addAuditLog('admin@nova.ai', 'TOOL_POLICY_UPDATED', `Toggled human approval gate for tool (${toolId})`, 'info');
  };

  const handleRunTestBenchmark = (testId: string) => {
    setEvaluationTests(
      evaluationTests.map((t) => (t.id === testId ? { ...t, status: 'passed', score: Math.floor(Math.random() * 5) + 95 } : t))
    );
    addAuditLog('system_agent', 'EVAL_BENCHMARK_RUN', `Executed evaluation test benchmark (${testId})`, 'info');
  };

  const addAuditLog = (agentName: string, action: string, details: string, severity: 'info' | 'warn' | 'error' | 'security_alert') => {
    const newLog: AuditLog = {
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      severity,
      agentName,
      action,
      details,
      ipAddress: '10.142.0.12',
      user: agentName === 'admin@nova.ai' ? 'admin@nova.ai' : 'system_agent',
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  const activePendingCount = pendingApprovals.filter((p) => p.status === 'pending').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      <Navbar activeTab={activeTab} onExportClick={() => setIsExportOpen(true)} apiKeySet={apiKeySet} />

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
            {activeTab === 'agents' && <AgentStudioView agents={agents} onUpdateAgent={handleUpdateAgent} />}
            {activeTab === 'workflows' && (
              <WorkflowEngineView
                workflows={workflows}
                agents={agents}
                onRunWorkflow={handleRunWorkflow}
                onApproveStep={handleApproveStep}
              />
            )}
            {activeTab === 'connectors' && (
              <ConnectorHubView toolPermissions={toolPermissions} onToggleApproval={handleToggleToolApproval} />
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
