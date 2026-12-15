/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Workflow, WorkflowStep, Agent } from '../types/agentops';
import {
  Workflow as WorkflowIcon,
  Play,
  CheckCircle2,
  Clock,
  AlertCircle,
  Terminal,
  ShieldAlert,
  ArrowRight,
  Plus,
  Sparkles,
  RotateCcw
} from 'lucide-react';

interface WorkflowEngineViewProps {
  workflows: Workflow[];
  agents: Agent[];
  onRunWorkflow: (workflowId: string) => void;
  onApproveStep: (workflowId: string, stepId: string) => void;
}

export const WorkflowEngineView: React.FC<WorkflowEngineViewProps> = ({
  workflows,
  agents,
  onRunWorkflow,
  onApproveStep,
}) => {
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>(workflows[0]?.id || '');
  const [isExecuting, setIsExecuting] = useState<boolean>(false);

  const selectedWorkflow = workflows.find((w) => w.id === selectedWorkflowId) || workflows[0];

  const handleExecute = async () => {
    setIsExecuting(true);
    onRunWorkflow(selectedWorkflow.id);
    try {
      const res = await fetch('/api/v1/workflows/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflowId: selectedWorkflow.id, prompt: selectedWorkflow.description })
      });
      const data = await res.json();
      console.log('LangGraph execution result:', data);
    } catch (err) {
      console.error('Workflow execution error:', err);
    } finally {
      setTimeout(() => {
        setIsExecuting(false);
      }, 1500);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Multi-Agent Workflow Engine</h1>
          <p className="text-xs text-slate-400">Orchestrate sequential & DAG-based AI agent pipelines with automated tool calls and permission gates.</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleExecute}
            disabled={isExecuting}
            className="bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg shadow-cyan-500/20 border border-cyan-400/30 flex items-center space-x-2 cursor-pointer transition-all disabled:opacity-50"
          >
            <Play className={`w-4 h-4 ${isExecuting ? 'animate-spin' : ''}`} />
            <span>{isExecuting ? 'Running Pipeline...' : 'Run Workflow Pipeline'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Workflow List (1 Col) */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Pipelines ({workflows.length})</span>
            <span className="text-xs text-cyan-400 font-semibold">DAG Engine</span>
          </div>

          <div className="space-y-2">
            {workflows.map((wf) => {
              const isSelected = wf.id === selectedWorkflow?.id;
              const isCompleted = wf.status === 'completed';
              const isWaiting = wf.status === 'waiting_approval';
              return (
                <div
                  key={wf.id}
                  onClick={() => setSelectedWorkflowId(wf.id)}
                  className={`p-3 rounded-xl transition-all cursor-pointer border space-y-2 ${
                    isSelected
                      ? 'bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 border-cyan-500/40 text-white'
                      : 'bg-slate-950/60 border-slate-800/80 text-slate-300 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold truncate">{wf.name}</h3>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      isCompleted ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                      isWaiting ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                      'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                    }`}>
                      {isCompleted ? 'Completed' : isWaiting ? 'Waiting Gate' : 'Ready'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-1">{wf.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Workflow Execution DAG & Steps Viewer (2 Cols) */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold text-white">{selectedWorkflow.name}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{selectedWorkflow.description}</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 font-mono">Trigger: {selectedWorkflow.triggerType}</span>
              <p className="text-xs text-cyan-400 font-semibold">{selectedWorkflow.duration || 'Ready'}</p>
            </div>
          </div>

          {/* Steps Timeline */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Agent Execution Steps</h3>
            
            <div className="space-y-3">
              {selectedWorkflow.steps.map((step, index) => {
                const agent = agents.find((a) => a.id === step.agentId) || agents[0];
                const isSuccess = step.status === 'success';
                const isWaiting = step.status === 'waiting_approval';
                return (
                  <div
                    key={step.id}
                    className={`bg-slate-950/80 border rounded-xl p-4 space-y-3 transition-all ${
                      isWaiting ? 'border-amber-500/50 shadow-lg shadow-amber-500/10' :
                      isSuccess ? 'border-slate-800 hover:border-cyan-500/40' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="w-6 h-6 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-cyan-400">
                          {index + 1}
                        </span>
                        <img src={agent.avatar} alt={agent.name} className="w-7 h-7 rounded-lg object-cover border border-slate-700" />
                        <div>
                          <h4 className="text-sm font-semibold text-white">{step.stepName}</h4>
                          <p className="text-[11px] text-slate-400">Agent: <span className="text-cyan-300 font-medium">{agent.name}</span> ({agent.role})</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        {step.toolCalled && (
                          <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded font-mono">
                            Tool: {step.toolCalled}
                          </span>
                        )}
                        <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                          isSuccess ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                          isWaiting ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse' :
                          'bg-slate-800 text-slate-400'
                        }`}>
                          {isSuccess ? 'Success' : isWaiting ? 'Approval Required' : 'Pending'}
                        </span>
                      </div>
                    </div>

                    {/* Step Input / Output */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-900">
                      <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                        <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Input Payload</span>
                        <p className="text-xs text-slate-300 font-mono line-clamp-2">{step.input}</p>
                      </div>
                      <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                        <span className="text-[10px] font-bold uppercase text-cyan-400 block mb-1">Output Result</span>
                        <p className="text-xs text-cyan-200 font-mono line-clamp-2">{step.output}</p>
                      </div>
                    </div>

                    {/* Execution Logs & Approval Action */}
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
      </div>
    </div>
  );
};
