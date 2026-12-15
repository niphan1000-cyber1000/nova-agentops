/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Layers, ShieldCheck, Database, FileText, Cpu, Lock, CheckCircle2 } from 'lucide-react';

export const ArchitectureView: React.FC = () => {
  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl space-y-3">
        <div className="inline-flex items-center space-x-2 bg-cyan-500/10 border border-cyan-500/30 px-3 py-1 rounded-full text-cyan-300 text-xs font-semibold">
          <Layers className="w-3.5 h-3.5" />
          <span>Phase 0 — Architecture & Governance Blueprint</span>
        </div>
        <h1 className="text-3xl font-extrabold text-white">NOVA AgentOps Enterprise Specification</h1>
        <p className="text-slate-400 max-w-3xl text-sm leading-relaxed">
          Comprehensive Architectural Decision Records (ADRs), Product Requirements Document (PRD), Zero-Trust Tool Permission model, and LangGraph Multi-Agent State Machine design.
        </p>
      </div>

      {/* Section 1: System Architecture */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center space-x-3 border-b border-slate-800 pb-3">
          <Cpu className="w-5 h-5 text-cyan-400" />
          <h2 className="text-lg font-bold text-white">1. Multi-Agent DAG & LangGraph State Machine</h2>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          NOVA AgentOps orchestrates asynchronous multi-agent pipelines using a Directed Acyclic Graph (DAG) state machine. Each agent node operates with strict system instructions, temperature limits, and cryptographically signed message passing.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
            <span className="text-xs font-bold text-cyan-400">Requirement Analyst</span>
            <p className="text-[11px] text-slate-400">Ingests PR descriptions and decomposes into JSON specs.</p>
          </div>
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
            <span className="text-xs font-bold text-indigo-400">Tech Architect</span>
            <p className="text-[11px] text-slate-400">Designs OpenAPI contracts & PostgreSQL DDL schemas.</p>
          </div>
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
            <span className="text-xs font-bold text-emerald-400">Security Reviewer</span>
            <p className="text-[11px] text-slate-400">Enforces zero-trust tool permission gates & OWASP scans.</p>
          </div>
        </div>
      </div>

      {/* Section 2: Zero-Trust Security & Permission Engine */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center space-x-3 border-b border-slate-800 pb-3">
          <Lock className="w-5 h-5 text-amber-400" />
          <h2 className="text-lg font-bold text-white">2. Zero-Trust Permission Engine & Human Gate</h2>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          High-risk tools (e.g., <code className="text-cyan-300 font-mono">postgres_query</code> DDL execution, <code className="text-cyan-300 font-mono">kubernetes_deploy</code>) trigger automatic execution halts. The Permission Engine intercepts the tool payload and creates an immutable pending approval record for human DBA / SecOps engineering sign-off.
        </p>
      </div>

      {/* Section 3: Tech Stack & Deployment */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center space-x-3 border-b border-slate-800 pb-3">
          <Database className="w-5 h-5 text-emerald-400" />
          <h2 className="text-lg font-bold text-white">3. Enterprise Tech Stack & Hybrid Deployment</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block font-semibold mb-1">Frontend</span>
            <strong className="text-white">React + TypeScript + Tailwind CSS</strong>
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block font-semibold mb-1">Backend</span>
            <strong className="text-white">Python + FastAPI + LangGraph</strong>
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block font-semibold mb-1">Database</span>
            <strong className="text-white">PostgreSQL 16 + Redis</strong>
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block font-semibold mb-1">AI Engine</span>
            <strong className="text-white">Gemini 2.5 Pro / Flash SDK</strong>
          </div>
        </div>
      </div>
    </div>
  );
};
