/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Agent, Workflow, AuditLog } from '../types/agentops';
import {
  Cpu,
  Workflow as WorkflowIcon,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Zap,
  TrendingUp,
  ArrowUpRight,
  Database,
  Terminal,
  Sparkles
} from 'lucide-react';

interface DashboardViewProps {
  agents: Agent[];
  workflows: Workflow[];
  auditLogs: AuditLog[];
  pendingCount: number;
  onNavigate: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  agents,
  workflows,
  auditLogs,
  pendingCount,
  onNavigate,
}) => {
  const activeAgentsCount = agents.filter((a) => a.status === 'active').length;
  const runningWorkflowsCount = workflows.filter((w) => w.status === 'running' || w.status === 'waiting_approval').length;
  const avgSuccessRate = (agents.reduce((acc, a) => acc + a.successRate, 0) / agents.length).toFixed(1);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 p-8 shadow-2xl">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 bg-cyan-500/10 border border-cyan-500/30 px-3 py-1 rounded-full text-cyan-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Enterprise AI Agent Platform</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              NOVA AgentOps Command Center
            </h1>
            <p className="text-slate-400 max-w-2xl text-sm leading-relaxed">
              Orchestrate autonomous multi-agent software engineering pipelines with real-time tool permissions, automated evaluation benchmarks, and human-in-the-loop governance gates.
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={() => onNavigate('workflows')}
              className="bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-cyan-500/20 border border-cyan-400/30 flex items-center space-x-2 cursor-pointer transition-all"
            >
              <WorkflowIcon className="w-4 h-4" />
              <span>Launch Workflow</span>
            </button>
            <button
              onClick={() => onNavigate('reviews')}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-700 flex items-center space-x-2 cursor-pointer transition-all"
            >
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <span>Approvals ({pendingCount})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Active Agents</span>
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <Cpu className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-white">{activeAgentsCount} / {agents.length}</span>
            <span className="text-xs text-emerald-400 font-semibold flex items-center">
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" /> 100% Online
            </span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Workflows Running</span>
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <WorkflowIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-white">{runningWorkflowsCount}</span>
            <span className="text-xs text-cyan-400 font-semibold">
              {workflows.length} total pipelines
            </span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Success Rate</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-white">{avgSuccessRate}%</span>
            <span className="text-xs text-emerald-400 font-semibold">
              +0.4% this week
            </span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Pending Reviews</span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-white">{pendingCount}</span>
            <span className="text-xs text-amber-400 font-semibold animate-pulse">
              Requires attention
            </span>
          </div>
        </div>
      </div>

      {/* Two-Column Section: Active Workflows & Recent Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Workflows Overview (2 Cols) */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-white">Active Multi-Agent Workflows</h2>
              <p className="text-xs text-slate-400">Real-time tracking of AI software engineering pipelines</p>
            </div>
            <button
              onClick={() => onNavigate('workflows')}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer"
            >
              View All &rarr;
            </button>
          </div>

          <div className="space-y-3">
            {workflows.map((wf) => {
              const isCompleted = wf.status === 'completed';
              const isWaiting = wf.status === 'waiting_approval';
              return (
                <div
                  key={wf.id}
                  onClick={() => onNavigate('workflows')}
                  className="bg-slate-950/60 border border-slate-800/80 hover:border-cyan-500/40 rounded-xl p-4 transition-all cursor-pointer space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        isCompleted ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        isWaiting ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse' :
                        'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 animate-spin'
                      }`}>
                        <WorkflowIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-white">{wf.name}</h3>
                        <p className="text-xs text-slate-400 line-clamp-1">{wf.description}</p>
                      </div>
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                      isCompleted ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                      isWaiting ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                      'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                    }`}>
                      {isCompleted ? 'Completed' : isWaiting ? 'Waiting Approval' : 'Running'}
                    </span>
                  </div>

                  {/* Steps Progress */}
                  <div className="flex items-center space-x-2 pt-2 border-t border-slate-800/60">
                    <span className="text-[11px] text-slate-400 font-medium">Pipeline:</span>
                    <div className="flex items-center space-x-1.5 flex-1 overflow-x-auto py-1">
                      {wf.steps.map((step, idx) => (
                        <div key={step.id} className="flex items-center space-x-1.5">
                          <span className={`text-[10px] px-2 py-0.5 rounded-md font-mono ${
                            step.status === 'success' ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20' :
                            step.status === 'waiting_approval' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse' :
                            'bg-slate-800 text-slate-400'
                          }`}>
                            {idx + 1}. {step.stepName}
                          </span>
                          {idx < wf.steps.length - 1 && <span className="text-slate-600">&rarr;</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Security & Audit Feed (1 Col) */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-white">Security & Audit Stream</h2>
              <p className="text-xs text-slate-400">Live permission checks & interceptor logs</p>
            </div>
            <button
              onClick={() => onNavigate('audit')}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer"
            >
              View All &rarr;
            </button>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto max-h-[380px]">
            {auditLogs.map((log) => {
              const isAlert = log.severity === 'security_alert';
              const isWarn = log.severity === 'warn';
              return (
                <div key={log.id} className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-md ${
                      isAlert ? 'bg-red-500/20 text-red-300 border border-red-500/30' :
                      isWarn ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                      'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                    }`}>
                      {log.action}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">{log.timestamp.split(' ')[1]}</span>
                  </div>
                  <p className="text-xs text-slate-200 font-medium">{log.details}</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-900">
                    <span>Agent: <strong className="text-slate-300">{log.agentName}</strong></span>
                    <span>IP: {log.ipAddress}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
