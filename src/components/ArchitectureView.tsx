/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Layers, Database, Cpu, Lock, ArrowRight } from 'lucide-react';

export const ArchitectureView: React.FC = () => {
  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl space-y-3">
        <div className="inline-flex items-center space-x-2 bg-cyan-500/10 border border-cyan-500/30 px-3 py-1 rounded-full text-cyan-300 text-xs font-semibold">
          <Layers className="w-3.5 h-3.5" />
          <span>Phase 0 — Architecture & Governance Blueprint</span>
        </div>
        <h1 className="text-3xl font-extrabold text-white">NOVA AgentOps System Specification</h1>
        <p className="text-slate-400 max-w-3xl text-sm leading-relaxed">
          Architecture Decision Records (see <code className="text-cyan-300 font-mono">docs/ARCHITECTURE.md</code>), Zero-Trust Tool Permission model, and server-side multi-agent execution flow.
        </p>
      </div>

      {/* Section 1: System Architecture */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center space-x-3 border-b border-slate-800 pb-3">
          <Cpu className="w-5 h-5 text-cyan-400" />
          <h2 className="text-lg font-bold text-white">1. Sequential Multi-Agent Execution Pipeline</h2>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          Each workflow step passes its output context to the next specialized agent via server-side Gemini API orchestration (<code className="text-cyan-300 font-mono">server/engine.ts</code>), recording per-step latency, token counts, and spans.
        </p>
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 pt-2">
          <div className="flex-1 bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
            <span className="text-xs font-bold text-cyan-400">1. Requirement Analyst</span>
            <p className="text-[11px] text-slate-400">Parses user stories into structured specs & acceptance criteria.</p>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-600 hidden md:block shrink-0" />
          <div className="flex-1 bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
            <span className="text-xs font-bold text-indigo-400">2. Tech Architect & Developer</span>
            <p className="text-[11px] text-slate-400">Designs API/SQL schemas and synthesizes validated code.</p>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-600 hidden md:block shrink-0" />
          <div className="flex-1 bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
            <span className="text-xs font-bold text-emerald-400">3. Tester & Security Reviewer</span>
            <p className="text-[11px] text-slate-400">Verifies assertions, OWASP safety, and audit signatures.</p>
          </div>
        </div>
      </div>

      {/* Section 2: Zero-Trust Security & Permission Engine */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center space-x-3 border-b border-slate-800 pb-3">
          <Lock className="w-5 h-5 text-amber-400" />
          <h2 className="text-lg font-bold text-white">2. Zero-Trust Permission Engine & Human Review Gate</h2>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          Before every step executes, <code className="text-cyan-300 font-mono">evaluateToolPermission()</code> verifies whether the agent role is in <code className="text-cyan-300 font-mono">allowedRoles</code>. Unauthorized invocations (such as <code className="text-red-300 font-mono">stripe_api</code>) halt immediately with a security alert; gated tools (<code className="text-amber-300 font-mono">postgres_query</code>, <code className="text-amber-300 font-mono">kubernetes_deploy</code>) pause execution and queue a review item in the Human Review Gate.
        </p>
      </div>

      {/* Section 3: Tech Stack & Deployment */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center space-x-3 border-b border-slate-800 pb-3">
          <Database className="w-5 h-5 text-emerald-400" />
          <h2 className="text-lg font-bold text-white">3. Implemented Tech Stack & Deployment</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block font-semibold mb-1">Frontend</span>
            <strong className="text-white">React 19 + TypeScript + Tailwind CSS</strong>
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block font-semibold mb-1">Backend API</span>
            <strong className="text-white">Node.js + Express + TSX</strong>
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block font-semibold mb-1">Persistence & Schema</span>
            <strong className="text-white">JSON State Store + PostgreSQL 16 DDL</strong>
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block font-semibold mb-1">AI Engine</span>
            <strong className="text-white">@google/genai SDK (Gemini 4 / 3.5)</strong>
          </div>
        </div>
      </div>
    </div>
  );
};
