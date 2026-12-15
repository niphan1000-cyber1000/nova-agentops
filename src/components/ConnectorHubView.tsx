/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ToolPermission } from '../types/agentops';
import { Layers, ShieldAlert, CheckCircle2, Lock, Wrench, Zap } from 'lucide-react';

interface ConnectorHubViewProps {
  toolPermissions: ToolPermission[];
  onToggleApproval: (toolId: string) => void;
}

export const ConnectorHubView: React.FC<ConnectorHubViewProps> = ({ toolPermissions, onToggleApproval }) => {
  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Connector Hub & Tool Permissions</h1>
          <p className="text-xs text-slate-400">Manage API integrations, database connectors, and granular RBAC security guardrails for AI agents.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {toolPermissions.map((tool) => {
          const isCritical = tool.riskLevel === 'critical';
          const isHigh = tool.riskLevel === 'high';
          return (
            <div key={tool.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                      <Wrench className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white font-mono">{tool.toolName}</h3>
                      <span className="text-[10px] text-slate-400">{tool.category}</span>
                    </div>
                  </div>
                  <span className={`text-[10px] uppercase font-bold px-2.5 py-1 rounded-full ${
                    isCritical ? 'bg-red-500/20 text-red-300 border border-red-500/30' :
                    isHigh ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                    'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}>
                    {tool.riskLevel} Risk
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{tool.description}</p>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-800/80">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Active Connections:</span>
                  <strong className="text-white font-mono">{tool.activeConnections}</strong>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Rate Limit:</span>
                  <strong className="text-white font-mono">{tool.rateLimitPerMin} req/min</strong>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Human Approval Gate:</span>
                  <button
                    onClick={() => onToggleApproval(tool.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-all ${
                      tool.requireHumanApproval
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {tool.requireHumanApproval ? 'Required' : 'Autonomous'}
                  </button>
                </div>

                <div className="pt-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Allowed Roles</span>
                  <div className="flex flex-wrap gap-1">
                    {tool.allowedRoles.length > 0 ? (
                      tool.allowedRoles.map((role) => (
                        <span key={role} className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-medium">
                          {role}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] text-red-400 italic">None (Fully Restricted)</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
