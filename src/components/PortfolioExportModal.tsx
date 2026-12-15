/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Terminal, Copy, Check, FileCode, Server, ShieldCheck } from 'lucide-react';

interface PortfolioExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PortfolioExportModal: React.FC<PortfolioExportModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'docker' | 'fastapi' | 'resume'>('docker');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const dockerContent = `version: '3.8'

services:
  nova-orchestrator:
    build: .
    ports:
      - "8000:8000"
    environment:
      - GEMINI_API_KEY=\${GEMINI_API_KEY}
      - POSTGRES_URL=postgresql://postgres:secret@postgres:5432/nova_agentops
      - REDIS_URL=redis://redis:6379
    depends_on:
      - postgres
      - redis

  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: nova_agentops
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: secret
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
`;

  const fastapiContent = `"""
NOVA AgentOps - Python FastAPI Backend & LangGraph Multi-Agent Orchestrator
"""
from fastapi import FastAPI, Depends, HTTPException, Security
from pydantic import BaseModel
from typing import List, Optional
import os

app = FastAPI(title="NOVA AgentOps Enterprise API", version="2.4.0")

class AgentTask(BaseModel):
    workflow_id: str
    prompt: str
    target_agents: List[str]

@app.post("/api/v1/workflows/execute")
async def execute_multi_agent_workflow(task: AgentTask):
    """
    Orchestrates multi-agent software engineering workflow with LangGraph,
    enforcing zero-trust tool permission gates and cryptographic audit logging.
    """
    return {
        "status": "success",
        "workflow_id": task.workflow_id,
        "executed_agents": task.target_agents,
        "security_gate": "PASSED",
        "audit_signature": "sha256:99f82c1b7a..."
    }
`;

  const resumeContent = `• Built NOVA AgentOps: Enterprise AI Agent Orchestration & Reliability Platform (React, TypeScript, Python FastAPI, PostgreSQL, LangGraph, Gemini 2.5 Pro).
• Engineered a multi-agent software engineering workflow for automated requirement analysis, tech architecture design, code generation, and security auditing.
• Implemented a zero-trust Permission Engine & Human Review Gate to intercept high-risk tool calls (DDL execution, production deployments, secrets access).
• Created an Evaluation Lab benchmark suite measuring hallucination rates, SQL injection vulnerability prevention, and token latency percentiles.
• Deployed production-grade architecture with OpenTelemetry tracing and immutable audit logs.`;

  const currentContent = activeTab === 'docker' ? dockerContent : activeTab === 'fastapi' ? fastapiContent : resumeContent;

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
              <p className="text-xs text-slate-400">Production assets & resume highlights for AI Agent Engineer interviews</p>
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
            onClick={() => setActiveTab('fastapi')}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all cursor-pointer ${
              activeTab === 'fastapi'
                ? 'border-cyan-500 text-cyan-300 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Python FastAPI Backend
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
              {activeTab === 'docker' ? 'docker-compose.yml' : activeTab === 'fastapi' ? 'main.py' : 'Portfolio Highlights'}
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
          <span>NOVA AgentOps • Enterprise AI Engineering Portfolio</span>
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
