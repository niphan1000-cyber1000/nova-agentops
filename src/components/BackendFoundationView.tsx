/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Database, Server, Shield, CheckCircle2, RefreshCw, Terminal, Code } from 'lucide-react';

export const BackendFoundationView: React.FC = () => {
  const [healthData, setHealthData] = useState<any>(null);
  const [schemaData, setSchemaData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchBackendData = async () => {
    setLoading(true);
    try {
      const hRes = await fetch('/api/v1/health');
      const hJson = await hRes.json();
      setHealthData(hJson);

      const sRes = await fetch('/api/v1/schema');
      const sJson = await sRes.json();
      setSchemaData(sJson);
    } catch (err) {
      console.error('Failed to fetch backend foundation data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBackendData();
  }, []);

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-3">
          <div className="inline-flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full text-emerald-300 text-xs font-semibold">
            <Server className="w-3.5 h-3.5" />
            <span>Phase 1 — Backend Foundation & PostgreSQL</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white">Enterprise Backend & DB Migration</h1>
          <p className="text-slate-400 max-w-2xl text-sm leading-relaxed">
            FastAPI / Node.js Express backend connected to PostgreSQL 16 with JWT authentication, RBAC authorization, and relational migration schemas.
          </p>
        </div>
        <button
          onClick={fetchBackendData}
          disabled={loading}
          className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center space-x-2 cursor-pointer transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Ping Backend Health</span>
        </button>
      </div>

      {/* Health Status Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center space-x-3 border-b border-slate-800 pb-3">
            <Server className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-white">API Gateway & Server Status</h2>
          </div>
          {healthData ? (
            <div className="space-y-3 font-mono text-xs">
              <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400">Status:</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> {healthData.status}
                </span>
              </div>
              <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400">Database Pool:</span>
                <span className="text-cyan-300">{healthData.database}</span>
              </div>
              <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400">Auth Guard:</span>
                <span className="text-indigo-300">{healthData.auth}</span>
              </div>
              <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400">Timestamp:</span>
                <span className="text-slate-300">{healthData.timestamp}</span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Connecting to backend server...</p>
          )}
        </div>

        {/* PostgreSQL Schema Card */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center space-x-3 border-b border-slate-800 pb-3">
            <Database className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-bold text-white">PostgreSQL 16 Schema Registry</h2>
          </div>
          {schemaData ? (
            <div className="space-y-3">
              <span className="text-xs text-slate-400 block font-mono">Dialect: {schemaData.dialect}</span>
              <div className="space-y-2">
                {schemaData.tables.map((tbl: any) => (
                  <div key={tbl.name} className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-xs font-bold text-cyan-300 font-mono">table: {tbl.name}</span>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {tbl.columns.map((col: string) => (
                        <span key={col} className="text-[10px] bg-slate-900 text-slate-300 px-2 py-0.5 rounded font-mono border border-slate-800">
                          {col}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Loading database schema...</p>
          )}
        </div>
      </div>
    </div>
  );
};
