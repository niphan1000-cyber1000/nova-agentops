/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Workflow, Agent } from '../types/agentops';
import { Play, CheckCircle2, AlertTriangle, RefreshCw, ShieldAlert } from 'lucide-react';

interface WorkflowEngineViewProps {
  workflows: Workflow[];
  agents: Agent[];
  onRunWorkflow: (workflowId: string) => Promise<string | null>;
  onApproveStep: (workflowId: string, stepId: string) => Promise<void>;
}

export const WorkflowEngineView: React.FC<WorkflowEngineViewProps> = ({
  workflows,
  agents,
  onRunWorkflow,
  onApproveStep,
}) => {
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>(workflows[0]?.id || '');
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const selectedWorkflow = workflows.find((w) => w.id === selectedWorkflowId) || workflows[0];

  const handleExecute = async () => {
    if (!selectedWorkflow) return;
    setIsExecuting(true);
    setErrorBanner(null);
    const err = await onRunWorkflow(selectedWorkflow.id);
    if (err) {
      setErrorBanner(err);
    }
    setIsExecuting(false);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Multi-Agent Workflow Engine</h1>
          <p className="text-xs text-slate-400">
            Execute real sequential multi-agent pipelines powered by server-side Gemini API with RBAC enforcement and human approval gates.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleExecute}
            disabled={isExecuting || !selectedWorkflow}
            className="bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg shadow-cyan-500/20 border border-cyan-400/30 flex items-center space-x-2 cursor-pointer transition-all disabled:opacity-50"
          >
            {isExecuting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            <span>{isExecuting ? 'Executing Multi-Agent Pipeline...' : 'Run Workflow Pipeline'}</span>
          </button>
        </div>
      </div>

      {errorBanner && (
        <div className="bg-red-500/10 border border-red-500/40 rounded-xl p-3 text-xs text-red-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Workflow List */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Pipelines ({workflows.length})
            </span>
            <span className="text-xs text-cyan-400 font-semibold">Live Orchestrator</span>
          </div>

          <div className="space-y-2">
            {workflows.map((wf) => {
              const isSelected = wf.id === selectedWorkflow?.id;
              const isCompleted = wf.status === 'completed';
              const isWaiting = wf.status === 'waiting_approval';
              const isFailed = wf.status === 'failed';
              return (
                <div
                  key={wf.id}
                  onClick={() => {
                    setSelectedWorkflowId(wf.id);
                    setErrorBanner(null);
                  }}
                  className={`p-3 rounded-xl transition-all cursor-pointer border space-y-2 ${
                    isSelected
                      ? 'bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 border-cyan-500/40 text-white'
                      : 'bg-slate-950/60 border-slate-800/80 text-slate-300 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold truncate">{wf.name}</h3>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                        isCompleted
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : isWaiting
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : isFailed
                          ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                          : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                      }`}
                    >
                      {isCompleted
                        ? 'Completed'
                        : isWaiting
                        ? 'Waiting Gate'
                        : isFailed
                        ? 'Halted / Blocked'
                        : 'Ready'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{wf.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Workflow Execution Steps Viewer */}
        {selectedWorkflow && (
          <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">{selectedWorkflow.name}</h2>
                <p className="text-xs text-slate-400 mt-0.5">{selectedWorkflow.description}</p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-xs text-slate-400 font-mono">
                  Trigger: {selectedWorkflow.triggerType}
                </span>
                <p className="text-xs text-cyan-400 font-semibold">{selectedWorkflow.duration || 'Ready'}</p>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Agent Execution Steps
              </h3>

              <div className="space-y-3">
                {selectedWorkflow.steps.map((step, index) => {
                  const agent = agents.find((a) => a.id === step.agentId) || agents[0];
                  const isSuccess = step.status === 'success';
                  const isWaiting = step.status === 'waiting_approval';
                  const isFailed = step.status === 'failed';
                  return (
                    <div
                      key={step.id}
                      className={`bg-slate-950/80 border rounded-xl p-4 space-y-3 transition-all ${
                        isWaiting
                          ? 'border-amber-500/50 shadow-lg shadow-amber-500/10'
                          : isFailed
                          ? 'border-red-500/50 shadow-lg shadow-red-500/10'
                          : isSuccess
                          ? 'border-slate-800 hover:border-cyan-500/40'
                          : 'border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center space-x-3">
                          <span className="w-6 h-6 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-cyan-400">
                            {index + 1}
                          </span>
                          <img
                            src={agent.avatar}
                            alt={agent.name}
                            className="w-7 h-7 rounded-lg object-cover border border-slate-700"
                          />
                          <div>
                            <h4 className="text-sm font-semibold text-white">{step.stepName}</h4>
                            <p className="text-[11px] text-slate-400">
                              Agent: <span className="text-cyan-300 font-medium">{agent.name}</span> ({agent.role})
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          {step.toolCalled && (
                            <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded font-mono">
                              Tool: {step.toolCalled}
                            </span>
                          )}
                          <span
                            className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                              isSuccess
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : isWaiting
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                                : isFailed
                                ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {isSuccess
                              ? 'Success'
                              : isWaiting
                              ? 'Approval Required'
                              : isFailed
                              ? 'Blocked / Failed'
                              : 'Pending'}
                          </span>
                        </div>
                      </div>

                      {step.errorDetails && (
                        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-2.5 text-xs text-red-300 flex items-start gap-2 font-mono">
                          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{step.errorDetails}</span>
                        </div>
                      )}

                      {/* Step Input / Output */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-900">
                        <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                          <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                            Input Payload
                          </span>
                          <p className="text-xs text-slate-300 font-mono whitespace-pre-wrap">{step.input}</p>
                        </div>
                        <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                          <span className="text-[10px] font-bold uppercase text-cyan-400 block mb-1">
                            Output Result
                          </span>
                          <p className="text-xs text-cyan-200 font-mono whitespace-pre-wrap max-h-40 overflow-y-auto">
                            {step.output}
                          </p>
                        </div>
                      </div>

                      {step.logs && step.logs.length > 0 && (
                        <div className="bg-slate-900/40 rounded-lg px-3 py-2 border border-slate-900 text-[11px] font-mono text-slate-400 space-y-0.5">
                          {step.logs.map((logLine, lIdx) => (
                            <div key={lIdx}>&rsaquo; {logLine}</div>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2">
                        <div className="flex items-center space-x-3 text-[11px] text-slate-400 font-mono">
                          <span>Duration: {step.durationMs}ms</span>
                          <span>Tokens: {step.tokensUsed}</span>
                        </div>

                        {isWaiting && (
                          <button
                            onClick={() => onApproveStep(selectedWorkflow.id, step.id)}
                            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs flex items-center space-x-1.5 shadow-lg shadow-amber-500/20 cursor-pointer transition-all"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Approve & Resume Gate</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
