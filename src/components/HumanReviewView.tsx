/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PendingApproval } from '../types/agentops';
import { UserCheck, ShieldAlert, CheckCircle2, XCircle, Clock, Terminal } from 'lucide-react';

interface HumanReviewViewProps {
  pendingApprovals: PendingApproval[];
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

export const HumanReviewView: React.FC<HumanReviewViewProps> = ({ pendingApprovals, onApprove, onReject }) => {
  const activePending = pendingApprovals.filter((p) => p.status === 'pending');

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Human-in-the-Loop Review Gate</h1>
          <p className="text-xs text-slate-400">Inspect agent tool calls requiring manual engineering sign-off before executing destructive or high-risk actions.</p>
        </div>
        <span className="bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs px-3 py-1 rounded-full font-bold">
          {activePending.length} Pending Approvals
        </span>
      </div>

      {activePending.length === 0 ? (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-white">All Approval Gates Cleared</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">There are currently no agent tool calls awaiting human review. All pipelines are running autonomously within security policy limits.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {activePending.map((item) => (
            <div key={item.id} className="bg-slate-900/90 border border-amber-500/40 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                    <ShieldAlert className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">{item.workflowName}</h3>
                    <p className="text-xs text-slate-400">Agent: <span className="text-cyan-300 font-semibold">{item.agentName}</span> | Tool: <span className="text-indigo-300 font-mono">{item.toolName}</span></p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 font-mono">{item.timestamp}</span>
                  <span className="block text-xs font-bold text-amber-400 uppercase">Action Gate Required</span>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Reason for Interception</span>
                <p className="text-xs text-slate-200 bg-slate-950/80 p-3 rounded-xl border border-slate-800 leading-relaxed">
                  {item.reason}
                </p>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Action Payload / DDL Statement</span>
                <div className="bg-slate-950 border border-amber-500/30 rounded-xl p-3 font-mono text-xs text-amber-200 overflow-x-auto">
                  {item.actionPayload}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
                <button
                  onClick={async () => {
                    try {
                      await fetch('/api/v1/approvals/action', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ approvalId: item.id, action: 'REJECTED' })
                      });
                    } catch (err) {
                      console.error(err);
                    }
                    onReject(item.id);
                  }}
                  className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 px-4 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 cursor-pointer transition-all"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Reject & Abort Step</span>
                </button>
                <button
                  onClick={async () => {
                    try {
                      await fetch('/api/v1/approvals/action', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ approvalId: item.id, action: 'APPROVED' })
                      });
                    } catch (err) {
                      console.error(err);
                    }
                    onApprove(item.id);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 cursor-pointer transition-all shadow-lg shadow-emerald-500/20"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve & Execute</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
