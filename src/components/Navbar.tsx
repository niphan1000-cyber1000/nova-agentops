/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Cpu, Sparkles, Terminal, CheckCircle2, Lock } from 'lucide-react';
import type { AuthUser } from './AuthModal';

interface NavbarProps {
  activeTab: string;
  onExportClick: () => void;
  apiKeySet: boolean;
  user: AuthUser | null;
  needsBootstrap: boolean;
  onAuthClick: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onExportClick,
  apiKeySet,
  user,
  needsBootstrap,
  onAuthClick,
}) => {
  return (
    <header className="h-16 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 via-indigo-600 to-purple-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 border border-cyan-400/30">
            <Cpu className="w-6 h-6 text-cyan-200 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-bold text-lg tracking-tight text-white">NOVA AgentOps</span>
              <span className="text-[10px] uppercase tracking-widest bg-cyan-500/20 text-cyan-300 font-semibold px-2 py-0.5 rounded-full border border-cyan-500/30">
                Prototype v1.0.0
              </span>
            </div>
            <p className="text-xs text-slate-400">Autonomous AI Agent Orchestration & Reliability Platform</p>
          </div>
        </div>
      </div>

      <div className="flex items-center space-x-3">
        {/* Cluster Health Badge */}
        <div className="hidden md:flex items-center space-x-2 bg-slate-800/80 border border-slate-700/60 px-3 py-1.5 rounded-lg text-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
          <span className="text-slate-300 font-medium">Server: Port 3000</span>
          <span className="text-slate-500">|</span>
          <span className="text-emerald-400 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Live API Active
          </span>
        </div>

        {/* API Key Status */}
        <div className="hidden xl:flex items-center space-x-2 bg-slate-800/80 border border-slate-700/60 px-3 py-1.5 rounded-lg text-xs">
          <Sparkles className={`w-3.5 h-3.5 ${apiKeySet ? 'text-cyan-400' : 'text-amber-400'}`} />
          <span className="text-slate-300">
            {apiKeySet ? 'Gemini Key Configured' : 'Set GEMINI_API_KEY in Secrets'}
          </span>
        </div>

        {/* Auth / RBAC Button */}
        <button
          onClick={onAuthClick}
          className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
            user
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
              : 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>
            {user
              ? `Role: ${user.role.toUpperCase()}`
              : needsBootstrap
              ? 'Claim Admin'
              : 'Sign In'}
          </span>
        </button>

        {/* Portfolio Export Button */}
        <button
          onClick={onExportClick}
          className="flex items-center space-x-2 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white px-4 py-2 rounded-lg text-xs font-semibold shadow-lg shadow-cyan-500/20 transition-all duration-200 border border-cyan-400/30 cursor-pointer"
        >
          <Terminal className="w-4 h-4" />
          <span>Export Architecture & SDK</span>
        </button>
      </div>
    </header>
  );
};
