/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Activity, RefreshCw, Server, Cpu } from 'lucide-react';
import type { TelemetryMetrics, TelemetryTrace } from '../types/agentops';

export const MonitoringView: React.FC = () => {
  const [metrics, setMetrics] = useState<TelemetryMetrics | null>(null);
  const [traces, setTraces] = useState<TelemetryTrace[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchTelemetry = async () => {
    setLoading(true);
    try {
      const [mRes, tRes] = await Promise.all([
        fetch('/api/v1/telemetry/metrics'),
        fetch('/api/v1/telemetry/traces'),
      ]);
      const mJson = (await mRes.json()) as TelemetryMetrics;
      const tJson = (await tRes.json()) as { traces: TelemetryTrace[] };
      setMetrics(mJson);
      setTraces(tJson.traces || []);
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
          <p className="text-xs text-slate-400">
            Live latency percentiles, recorded token consumption, error rate, and distributed span traces computed from actual server executions.
          </p>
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
            <span className="text-3xl font-extrabold text-white">{metrics?.p95LatencyMs ?? 0}ms</span>
            <span className="text-xs text-emerald-400 font-semibold">avg {metrics?.avgLatencyMs ?? 0}ms</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Computed across {metrics?.totalRequests ?? 0} recorded server requests.
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Token Consumption</span>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-white">
              {(metrics?.tokenConsumptionTotal ?? 0).toLocaleString()}
            </span>
            <span className="text-xs text-cyan-400 font-semibold">
              ${metrics?.estimatedSpendUSD?.toFixed(4) ?? '0.0000'} USD est.
            </span>
          </div>
          <p className="text-[11px] text-slate-500">Total tokens across recorded agent traces.</p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Error Rate</span>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-white">{metrics?.errorRatePercent ?? 0}%</span>
            <span className="text-xs text-emerald-400 font-semibold">
              {metrics?.activeTraces ?? 0} stored traces
            </span>
          </div>
          <p className="text-[11px] text-slate-500">
            Includes RBAC policy blocks and upstream errors.
          </p>
        </div>
      </div>

      {/* Recorded Traces List */}
      <div className="space-y-4">
        {traces.map((trace) => (
          <div key={trace.traceId} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-3">
                <Activity className="w-5 h-5 text-cyan-400" />
                <div>
                  <h3 className="text-sm font-bold text-white font-mono">#{trace.traceId}</h3>
                  <p className="text-xs text-slate-400">
                    {trace.pipeline} • {trace.timestamp}
                  </p>
                </div>
              </div>
              <span
                className={`text-xs px-3 py-1 rounded-full font-semibold border ${
                  trace.status === 'OK'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : trace.status === 'PAUSED'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    : 'bg-red-500/20 text-red-300 border-red-500/30'
                }`}
              >
                {trace.status} ({trace.totalDurationMs}ms • {trace.totalTokens} tokens)
              </span>
            </div>

            <div className="space-y-2 font-mono text-xs">
              {trace.spans.map((span, idx) => (
                <div
                  key={`${trace.traceId}-${idx}`}
                  className="bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 flex items-center justify-between"
                >
                  <span className="flex items-center gap-2 text-cyan-300">
                    {idx === 0 ? <Server className="w-3.5 h-3.5" /> : <Cpu className="w-3.5 h-3.5 text-indigo-400" />}
                    {span.name}
                  </span>
                  <div className="flex items-center gap-3 text-slate-300">
                    {span.tokens !== undefined && <span className="text-indigo-300">{span.tokens} tok</span>}
                    <span>{span.durationMs}ms</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded ${
                        span.status === 'DENIED' || span.status === 'FAILED'
                          ? 'bg-red-500/20 text-red-300'
                          : span.status === 'GATE_REQUIRED'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {span.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
