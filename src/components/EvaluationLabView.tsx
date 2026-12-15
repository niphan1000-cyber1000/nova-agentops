/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { EvaluationTest } from '../types/agentops';
import { TestTube2, Play, RefreshCw, Award, AlertTriangle } from 'lucide-react';

interface EvaluationLabViewProps {
  evaluationTests: EvaluationTest[];
  onRunTest: (testId: string) => Promise<string | null>;
}

export const EvaluationLabView: React.FC<EvaluationLabViewProps> = ({ evaluationTests, onRunTest }) => {
  const [runningId, setRunningId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const handleRun = async (id: string) => {
    setRunningId(id);
    setErrorBanner(null);
    const err = await onRunTest(id);
    if (err) {
      setErrorBanner(err);
    }
    setRunningId(null);
  };

  const avgScore =
    evaluationTests.length > 0
      ? (evaluationTests.reduce((acc, t) => acc + t.score, 0) / evaluationTests.length).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">AI Evaluation Lab & Benchmarks</h1>
          <p className="text-xs text-slate-400">
            Executes live agent prompts via Gemini API and scores responses against expected security & correctness criteria using an automated LLM Judge.
          </p>
        </div>
        <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl flex items-center space-x-3">
          <Award className="w-5 h-5 text-cyan-400" />
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-500 block">Overall Benchmark Score</span>
            <span className="text-lg font-extrabold text-white">{avgScore} / 100</span>
          </div>
        </div>
      </div>

      {errorBanner && (
        <div className="bg-red-500/10 border border-red-500/40 rounded-xl p-3 text-xs text-red-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {evaluationTests.map((test) => {
          const isRunning = runningId === test.id;
          const isPassed = test.status === 'passed';
          return (
            <div key={test.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isPassed
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}
                  >
                    <TestTube2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">{test.name}</h3>
                    <span className="text-[10px] text-slate-400 uppercase font-mono">
                      Category: {test.category} • Last Run: {test.runDate}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <span
                      className={`text-xs font-bold block ${
                        isPassed ? 'text-emerald-300' : 'text-red-300'
                      }`}
                    >
                      {test.score} / 100 ({test.status.toUpperCase()})
                    </span>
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
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Test Prompt
                  </span>
                  <p className="text-slate-300 font-mono">{test.prompt}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 block mb-1">
                    Expected Assertion Criteria
                  </span>
                  <p className="text-cyan-200 font-mono">{test.expectedOutputSnippet}</p>
                </div>
              </div>

              {(test.reasoning || test.lastOutput) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {test.reasoning && (
                    <div className="bg-slate-950/70 p-3 rounded-xl border border-emerald-500/20">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-1">
                        Automated Judge Reasoning
                      </span>
                      <p className="text-slate-200">{test.reasoning}</p>
                    </div>
                  )}
                  {test.lastOutput && (
                    <div className="bg-slate-950/70 p-3 rounded-xl border border-indigo-500/20">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 block mb-1">
                        Latest Agent Response
                      </span>
                      <p className="text-slate-300 font-mono whitespace-pre-wrap max-h-28 overflow-y-auto">
                        {test.lastOutput}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
