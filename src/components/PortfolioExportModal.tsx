/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Terminal, Copy, Check } from 'lucide-react';

interface PortfolioExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PortfolioExportModal: React.FC<PortfolioExportModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'docker' | 'engine' | 'resume'>('docker');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const dockerContent = `services:
  nova-agentops:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - GEMINI_API_KEY=\${GEMINI_API_KEY}
    volumes:
      - nova_state:/app/.nova-data
    restart: unless-stopped

  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: nova_agentops
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:-changeme}
    ports:
      - "5432:5432"
    volumes:
      - ./src/db/schema.sql:/docker-entrypoint-initdb.d/01-schema.sql:ro
      - pg_data:/var/lib/postgresql/data

volumes:
  nova_state:
  pg_data:`;

  const engineContent = `// server/engine.ts — Zero-Trust RBAC & Server-Side Gemini Orchestrator
import { GoogleGenAI, Type } from '@google/genai';

export function evaluateToolPermission(agentRole, toolName, toolPermissions) {
  const policy = toolPermissions.find((t) => t.toolName === toolName);
  if (!policy) {
    return { allowed: false, requireHumanApproval: true, riskLevel: 'critical' };
  }
  const roleAllowed = policy.allowedRoles.includes(agentRole);
  if (!roleAllowed) {
    return {
      allowed: false,
      requireHumanApproval: true,
      riskLevel: policy.riskLevel,
      reason: \`RBAC violation: role "\${agentRole}" cannot invoke "\${toolName}"\`,
    };
  }
  return {
    allowed: true,
    requireHumanApproval: policy.requireHumanApproval,
    riskLevel: policy.riskLevel,
  };
}`;

  const resumeContent = `• Built NOVA AgentOps: AI Agent Orchestration, Governance & Evaluation Platform (React, TypeScript, Node.js/Express, @google/genai, Docker, GitHub Actions).
• Engineered a sequential multi-agent workflow engine that passes structured context across specialized agents (Analyst, Architect, Developer, Tester, Security Reviewer) using server-side Gemini API calls.
• Implemented a Zero-Trust RBAC Permission Engine & Human-in-the-Loop Review Gate that blocks unauthorized tool invocations and pauses high-risk actions (e.g., production DDL) for engineering sign-off or rejection.
• Built an Evaluation Lab using structured JSON LLM-as-a-judge grading (0-100 score + reasoning), live P95 latency & token telemetry tracing, and SHA-256 signed Audit Log export.
• Added automated unit tests (node:test), PostgreSQL 16 migration schema, Dockerfile/Compose, and GitHub Actions CI.`;

  const currentContent =
    activeTab === 'docker' ? dockerContent : activeTab === 'engine' ? engineContent : resumeContent;

  const handleCopy = () => {
    navigator.clipboard.writeText(currentContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <Terminal className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">AI Engineer Portfolio & Architecture Export</h2>
              <p className="text-xs text-slate-400">
                Synced with actual repository config, RBAC engine, and resume highlights
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center space-x-2 px-6 pt-4 bg-slate-950/30 border-b border-slate-800">
          <button
            onClick={() => setActiveTab('docker')}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all cursor-pointer ${
              activeTab === 'docker'
                ? 'border-cyan-500 text-cyan-300 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Docker Compose Spec
          </button>
          <button
            onClick={() => setActiveTab('engine')}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all cursor-pointer ${
              activeTab === 'engine'
                ? 'border-cyan-500 text-cyan-300 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            RBAC Permission Engine
          </button>
          <button
            onClick={() => setActiveTab('resume')}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all cursor-pointer ${
              activeTab === 'resume'
                ? 'border-cyan-500 text-cyan-300 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Resume / Portfolio Bullets
          </button>
        </div>

        {/* Content Box */}
        <div className="p-6 flex-1 overflow-y-auto space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">
              {activeTab === 'docker'
                ? 'docker-compose.yml'
                : activeTab === 'engine'
                ? 'server/engine.ts'
                : 'Portfolio Highlights'}
            </span>
            <button
              onClick={handleCopy}
              className="bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/30 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 cursor-pointer transition-all"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied to Clipboard!' : 'Copy Code'}</span>
            </button>
          </div>

          <pre className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-xs text-cyan-200 whitespace-pre-wrap leading-relaxed overflow-x-auto shadow-inner">
            {currentContent}
          </pre>
        </div>

        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs text-slate-400">
          <span>NOVA AgentOps • Prototype v1.0.0</span>
          <button
            onClick={onClose}
            className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-xl font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
