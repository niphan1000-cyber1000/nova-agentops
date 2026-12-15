/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  LayoutDashboard,
  Bot,
  Workflow,
  ShieldCheck,
  UserCheck,
  TestTube2,
  Activity,
  FileText,
  Layers,
  Lock,
  Server,
  Rocket
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  pendingApprovalsCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, pendingApprovalsCount }) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard & Metrics', icon: LayoutDashboard },
    { id: 'architecture', label: 'Phase 0 Architecture', icon: Layers },
    { id: 'backend', label: 'Phase 1 Backend & DB', icon: Server },
    { id: 'agents', label: 'Agent Studio', icon: Bot },
    { id: 'workflows', label: 'Workflow Engine', icon: Workflow },
    { id: 'connectors', label: 'Connector Hub & Tools', icon: Layers },
    { id: 'reviews', label: 'Human Review Gate', icon: UserCheck, badge: pendingApprovalsCount },
    { id: 'evaluation', label: 'Evaluation Lab', icon: TestTube2 },
    { id: 'monitoring', label: 'Telemetry & Observability', icon: Activity },
    { id: 'audit', label: 'Audit Center & Logs', icon: FileText },
    { id: 'release', label: 'Phase 6 Enterprise Release', icon: Rocket },
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between shrink-0 select-none">
      <div className="p-4 space-y-1">
        <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Orchestration Suite
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 text-cyan-300 border border-cyan-500/30 shadow-inner'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs px-2 py-0.5 rounded-full font-bold animate-pulse">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="p-4 border-t border-slate-800/80 bg-slate-950/40">
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-2">
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-300">
            <Lock className="w-3.5 h-3.5 text-cyan-400" />
            <span>Zero-Trust Sandbox</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            All agent tool calls are isolated with DDL permission interception and cryptographic audit signing.
          </p>
        </div>
      </div>
    </aside>
  );
};
