/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AuditLog } from '../types/agentops';
import { FileText, Search, ShieldAlert, CheckCircle2, Download } from 'lucide-react';

interface AuditLogViewProps {
  auditLogs: AuditLog[];
}

export const AuditLogView: React.FC<AuditLogViewProps> = ({ auditLogs }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLogs = auditLogs.filter(
    (log) =>
      log.agentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Immutable Audit Center & Compliance Logs</h1>
          <p className="text-xs text-slate-400">Cryptographically signed event ledger tracking every agent decision, tool invocation, and permission verification.</p>
        </div>
        <button
          onClick={() => {
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(auditLogs, null, 2));
            const downloadAnchor = document.createElement('a');
            downloadAnchor.setAttribute("href", dataStr);
            downloadAnchor.setAttribute("download", `nova_audit_ledger_${Date.now()}.json`);
            document.body.appendChild(downloadAnchor);
            downloadAnchor.click();
            downloadAnchor.remove();
          }}
          className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-4 py-2 rounded-xl text-xs font-semibold flex items-center space-x-2 cursor-pointer transition-all"
        >
          <Download className="w-4 h-4 text-cyan-400" />
          <span>Export Audit Ledger</span>
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by agent name, action, or details..."
          className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
        />
      </div>

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-950/80 text-slate-400 border-b border-slate-800">
                <th className="p-4 font-semibold uppercase tracking-wider">Timestamp</th>
                <th className="p-4 font-semibold uppercase tracking-wider">Severity</th>
                <th className="p-4 font-semibold uppercase tracking-wider">Agent Name</th>
                <th className="p-4 font-semibold uppercase tracking-wider">Action</th>
                <th className="p-4 font-semibold uppercase tracking-wider">Details</th>
                <th className="p-4 font-semibold uppercase tracking-wider">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredLogs.map((log) => {
                const isAlert = log.severity === 'security_alert';
                const isWarn = log.severity === 'warn';
                return (
                  <tr key={log.id} className="hover:bg-slate-800/40 transition-all">
                    <td className="p-4 font-mono text-slate-400">{log.timestamp}</td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        isAlert ? 'bg-red-500/20 text-red-300 border border-red-500/30' :
                        isWarn ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                        'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                      }`}>
                        {log.severity}
                      </span>
                    </td>
                    <td className="p-4 font-semibold text-white">{log.agentName}</td>
                    <td className="p-4 font-mono text-cyan-300">{log.action}</td>
                    <td className="p-4 text-slate-300 max-w-md truncate">{log.details}</td>
                    <td className="p-4 font-mono text-slate-400">{log.ipAddress}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
