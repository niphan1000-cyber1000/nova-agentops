/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Agent, AuditLog, GeminiModelId } from '../types/agentops';
import { CheckCircle2, Wrench, Terminal, Play, Save, RefreshCw, AlertTriangle } from 'lucide-react';
import { runAgentSandbox } from '../services/geminiService';

interface AgentStudioViewProps {
  agents: Agent[];
  authToken: string | null;
  onUpdateAgent: (updatedAgent: Agent) => Promise<void>;
  onAuditLogsUpdated: (logs: AuditLog[]) => void;
  onAuthRequired: (reason?: string) => void;
}

export const AgentStudioView: React.FC<AgentStudioViewProps> = ({
  agents,
  authToken,
  onUpdateAgent,
  onAuditLogsUpdated,
  onAuthRequired,
}) => {
  const [selectedAgentId, setSelectedAgentId] = useState<string>(agents[0]?.id || '');
  const [testPrompt, setTestPrompt] = useState<string>(
    'Analyze the following user requirement: Build a multi-factor authentication microservice with JWT rotation.'
  );
  const [testOutput, setTestOutput] = useState<string>('');
  const [testMeta, setTestMeta] = useState<{ modelUsed: string; tokensUsed: number; durationMs: number } | null>(null);
  const [testError, setTestError] = useState<string>('');
  const [isTesting, setIsTesting] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string>('');

  const selectedAgent = agents.find((a) => a.id === selectedAgentId) || agents[0];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onUpdateAgent(selectedAgent);
      setSuccessMessage('Agent configuration saved to server!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestAgent = async () => {
    setIsTesting(true);
    setTestOutput('');
    setTestError('');
    setTestMeta(null);
    try {
      const result = await runAgentSandbox(selectedAgent.id, testPrompt, authToken);
      setTestOutput(result.output);
      setTestMeta({
        modelUsed: result.modelUsed,
        tokensUsed: result.tokensUsed,
        durationMs: result.durationMs,
      });
      if (result.auditLogs) {
        onAuditLogsUpdated(result.auditLogs);
      }
    } catch (err: any) {
      if (err.status === 401) {
        onAuthRequired('Sign in as Admin or Reviewer to run live Gemini sandbox prompts.');
      }
      setTestError(err.message || 'Failed to invoke Gemini API on server.');
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Agent Studio & Configuration</h1>
          <p className="text-xs text-slate-400">
            Configure system prompts, Gemini models, tool access scopes, and run live server-side sandbox tests.
          </p>
        </div>
        {successMessage && (
          <div className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs px-3 py-1.5 rounded-lg font-semibold flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{successMessage}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Agent List */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Deployed Agents ({agents.length})
            </span>
            <span className="text-xs text-cyan-400 font-semibold">Active Cluster</span>
          </div>

          <div className="space-y-2">
            {agents.map((agent) => {
              const isSelected = agent.id === selectedAgent?.id;
              return (
                <div
                  key={agent.id}
                  onClick={() => setSelectedAgentId(agent.id)}
                  className={`flex items-center space-x-3 p-3 rounded-xl transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 border-cyan-500/40 text-white'
                      : 'bg-slate-950/60 border-slate-800/80 text-slate-300 hover:bg-slate-800/50'
                  }`}
                >
                  <img
                    src={agent.avatar}
                    alt={agent.name}
                    className="w-10 h-10 rounded-xl object-cover border border-slate-700"
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold truncate">{agent.name}</h3>
                    <p className="text-[11px] text-slate-400 truncate">{agent.role}</p>
                  </div>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      agent.status === 'active' ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  ></span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Agent Editor & Playground */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-6">
          <form onSubmit={handleSave} className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center space-x-3">
                <img
                  src={selectedAgent.avatar}
                  alt={selectedAgent.name}
                  className="w-12 h-12 rounded-xl object-cover border border-cyan-500/40 shadow-md"
                />
                <div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={selectedAgent.name}
                      onChange={(e) => onUpdateAgent({ ...selectedAgent, name: e.target.value })}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1 text-sm font-bold text-white focus:outline-none focus:border-cyan-500"
                    />
                    <span className="text-xs bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded-md">
                      {selectedAgent.role}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Success Rate: <strong className="text-emerald-400">{selectedAgent.successRate}%</strong> (
                    {selectedAgent.totalExecutions} runs)
                  </p>
                </div>
              </div>
              <button
                type="submit"
                disabled={isSaving}
                className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center space-x-2 cursor-pointer transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>

            {/* Model & Parameters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">AI Model Engine</label>
                <select
                  value={selectedAgent.model}
                  onChange={(e) =>
                    onUpdateAgent({ ...selectedAgent, model: e.target.value as GeminiModelId })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="gemini-4-hydrogen">Gemini 4 Flash (gemini-4-hydrogen)</option>
                  <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite (gemini-3.5-flash-lite)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Max Output Tokens</label>
                <input
                  type="number"
                  value={selectedAgent.maxTokens}
                  onChange={(e) =>
                    onUpdateAgent({ ...selectedAgent, maxTokens: parseInt(e.target.value, 10) || 2048 })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {/* System Prompt */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                System Prompt & Persona Instructions
              </label>
              <textarea
                rows={4}
                value={selectedAgent.systemPrompt}
                onChange={(e) => onUpdateAgent({ ...selectedAgent, systemPrompt: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500 leading-relaxed"
              ></textarea>
            </div>

            {/* Assigned Tools */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">Assigned Tool Permissions</label>
              <div className="flex flex-wrap gap-2">
                {['github_api', 'postgres_query', 'kubernetes_deploy', 'slack_notifier', 'file_writer', 'stripe_api'].map(
                  (tool) => {
                    const isAssigned = selectedAgent.assignedTools.includes(tool);
                    return (
                      <button
                        type="button"
                        key={tool}
                        onClick={() => {
                          const newTools = isAssigned
                            ? selectedAgent.assignedTools.filter((t) => t !== tool)
                            : [...selectedAgent.assignedTools, tool];
                          onUpdateAgent({ ...selectedAgent, assignedTools: newTools });
                        }}
                        className={`text-xs px-3 py-1.5 rounded-lg font-mono flex items-center space-x-1.5 border transition-all cursor-pointer ${
                          isAssigned
                            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-sm'
                            : 'bg-slate-950 text-slate-500 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>{tool}</span>
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          </form>

          {/* Playground Testing Sandbox */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <Terminal className="w-4 h-4 text-cyan-400" /> Live Gemini Sandbox Test (Server-Side)
              </span>
              <button
                type="button"
                onClick={handleTestAgent}
                disabled={isTesting}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 cursor-pointer transition-all disabled:opacity-50"
              >
                {isTesting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isTesting ? 'Calling Gemini API...' : 'Run Live Prompt'}</span>
              </button>
            </div>

            <input
              type="text"
              value={testPrompt}
              onChange={(e) => setTestPrompt(e.target.value)}
              placeholder="Enter test prompt for agent..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />

            {testError && (
              <div className="bg-red-500/10 border border-red-500/40 rounded-xl p-3 text-xs text-red-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{testError}</span>
              </div>
            )}

            {testMeta && (
              <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400">
                <span>Model: <strong className="text-cyan-300">{testMeta.modelUsed}</strong></span>
                <span>Latency: <strong className="text-emerald-300">{testMeta.durationMs}ms</strong></span>
                <span>Tokens: <strong className="text-indigo-300">{testMeta.tokensUsed}</strong></span>
              </div>
            )}

            {testOutput && (
              <div className="bg-slate-950 border border-cyan-500/30 rounded-xl p-4 font-mono text-xs text-cyan-200 whitespace-pre-wrap leading-relaxed shadow-inner max-h-80 overflow-y-auto">
                {testOutput}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
