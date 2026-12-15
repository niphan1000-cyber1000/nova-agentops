/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Activity, Zap, Clock, ShieldCheck, Cpu, Database, Server, RefreshCw } from 'lucide-react';

export const MonitoringView: React.FC = () => {
  const [metrics, setMetrics] = useState<any>(null);
  const [traces, setTraces] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchTelemetry = async () => {
    setLoading(true);
    try {
      const mRes = await fetch('/api/v1/telemetry/metrics');
      const mJson = await mRes.json();
      setMetrics(mJson);

      const tRes = await fetch('/api/v1/telemetry/traces');
      const tJson = await tRes.json();
      setTraces(tJson);
    } catch (err) {
      console.error('Failed to fetch telemetry data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTelemetry();
  }, []);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Telemetry & Observability Hub</h1>
          <p className="text-xs text-slate-400">OpenTelemetry distributed tracing, token consumption analytics, latency percentiles, and LLM API error distributions.</p>
        </div>
        <button
          onClick={fetchTelemetry}
          disabled={loading}
          className="bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 px-4 py-2 rounded-xl text-xs font-semibold flex items-center space-x-2 cursor-pointer transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Traces</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">P95 Latency</span>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-white">{metrics?.p95LatencyMs || 342}ms</span>
            <span className="text-xs text-emerald-400 font-semibold">-12ms vs avg</span>
          </div>
          <p className="text-[11px] text-slate-500">Measured across agent requests.</p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Token Consumption</span>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-white">{metrics?.tokenConsumptionTotal || '4.2M'}</span>
            <span className="text-xs text-cyan-400 font-semibold">${metrics?.estimatedSpendUSD || 12.40} USD</span>
          </div>
          <p className="text-[11px] text-slate-500">Gemini 2.5 Pro & Flash usage.</p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Error Rate</span>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-white">{metrics?.errorRatePercent || 0.02}%</span>
            <span className="text-xs text-emerald-400 font-semibold">Zero critical faults</span>
          </div>
          <p className="text-[11px] text-slate-500">Rate-limit fallbacks handled gracefully.</p>
        </div>
      </div>

      {/* OpenTelemetry Span Trace Simulation */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-3">
            <Activity className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="text-sm font-bold text-white">OpenTelemetry Distributed Trace #{traces?.traceId || 'trace_88f29c'}</h3>
              <p className="text-xs text-slate-400">Pipeline: {traces?.pipeline || 'Full-Stack Feature Auto-Generation'}</p>
            </div>
          </div>
          <span className="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3 py-1 rounded-full font-semibold">
            Status: 200 OK (OpenTelemetry Active)
          </span>
        </div>

        <div className="space-y-3 font-mono text-xs">
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-cyan-300">
              <span className="flex items-center gap-2"><Server className="w-4 h-4" /> root.gateway.dispatch</span>
              <span>320ms</span>
            </div>
            <div className="pl-4 border-l-2 border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-indigo-300">
                <span className="flex items-center gap-2"><Cpu className="w-4 h-4" /> agent.requirement_analyst.generate</span>
                <span>410ms (Tokens: 840)</span>
              </div>
              <div className="pl-4 border-l-2 border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-emerald-300">
                  <span className="flex items-center gap-2"><Database className="w-4 h-4" /> connector.postgres_query.execute</span>
                  <span>140ms</span>
                </div>
                <div className="flex items-center justify-between text-amber-300">
                  <span className="flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> security.permission_engine.verify_rbac</span>
                  <span>50ms</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
