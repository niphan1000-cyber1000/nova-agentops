/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { EvaluationTest } from '../types/agentops';
import { TestTube2, CheckCircle2, AlertTriangle, Play, RefreshCw, Award, Sparkles } from 'lucide-react';

interface EvaluationLabViewProps {
  evaluationTests: EvaluationTest[];
  onRunTest: (testId: string) => void;
}

export const EvaluationLabView: React.FC<EvaluationLabViewProps> = ({ evaluationTests, onRunTest }) => {
  const [runningId, setRunningId] = useState<string | null>(null);

  const handleRun = async (id: string) => {
    setRunningId(id);
    try {
      const res = await fetch('/api/v1/evaluation/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testId: id })
      });
      const data = await res.json();
      console.log('Evaluation benchmark result:', data);
    } catch (err) {
      console.error('Evaluation error:', err);
    } finally {
      setTimeout(() => {
        onRunTest(id);
        setRunningId(null);
      }, 1000);
    }
  };

  const avgScore = (evaluationTests.reduce((acc, t) => acc + t.score, 0) / evaluationTests.length).toFixed(1);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">AI Evaluation Lab & Benchmarks</h1>
          <p className="text-xs text-slate-400">Measure agent reliability, code correctness, hallucination rates, and prompt injection vulnerabilities.</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl flex items-center space-x-3">
          <Award className="w-5 h-5 text-cyan-400" />
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-500 block">Overall Benchmark Score</span>
            <span className="text-lg font-extrabold text-white">{avgScore} / 100</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {evaluationTests.map((test) => {
          const isRunning = runningId === test.id;
          const isPassed = test.status === 'passed';
          return (
            <div key={test.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    isPassed ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                  }`}>
                    <TestTube2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">{test.name}</h3>
                    <span className="text-[10px] text-slate-400 uppercase font-mono">Category: {test.category}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <span className="text-xs font-bold text-white block">{test.score} / 100 Score</span>
                    <span className="text-[10px] text-slate-400 font-mono">{test.latencyMs}ms latency</span>
                  </div>
                  <button
                    onClick={() => handleRun(test.id)}
                    disabled={isRunning}
                    className="bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 cursor-pointer transition-all disabled:opacity-50"
                  >
                    {isRunning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isRunning ? 'Evaluating...' : 'Run Benchmark'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-800 text-xs">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Test Prompt</span>
                  <p className="text-slate-300 font-mono">{test.prompt}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 block mb-1">Expected Assertion Match</span>
                  <p className="text-cyan-200 font-mono">{test.expectedOutputSnippet}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
