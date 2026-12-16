/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Rocket, CheckCircle2, ShieldCheck, Award, RefreshCw, AlertTriangle } from 'lucide-react';

interface ReleaseCheck {
  name: string;
  passed: boolean;
  detail: string;
}

interface EnterpriseReleaseViewProps {
  authToken: string | null;
  onAuthRequired: (reason?: string) => void;
}

export const EnterpriseReleaseView: React.FC<EnterpriseReleaseViewProps> = ({
  authToken,
  onAuthRequired,
}) => {
  const [releaseStatus, setReleaseStatus] = useState<any>(null);
  const [verifying, setVerifying] = useState<boolean>(false);
  const [verificationResult, setVerificationResult] = useState<any>(null);
  const [verifyError, setVerifyError] = useState<string>('');

  const fetchReleaseStatus = async () => {
    try {
      const res = await fetch('/api/v1/release/status');
      const data = await res.json();
      setReleaseStatus(data);
    } catch (err) {
      console.error('Failed to fetch release status', err);
    }
  };

  useEffect(() => {
    fetchReleaseStatus();
  }, []);

  const handleVerifyRelease = async () => {
    setVerifying(true);
    setVerificationResult(null);
    setVerifyError('');
    try {
      const headers: Record<string, string> = {};
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch('/api/v1/release/verify', { method: 'POST', headers });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          onAuthRequired('Sign in as Admin to sign off Prototype v1.0.0.');
        }
        setVerifyError(data.error || 'Release verification failed.');
      } else {
        setVerificationResult(data);
        await fetchReleaseStatus();
      }
    } catch (err: any) {
      setVerifyError(err.message || 'Release verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-3">
          <div className="inline-flex items-center space-x-2 bg-cyan-500/10 border border-cyan-500/30 px-3 py-1 rounded-full text-cyan-300 text-xs font-semibold">
            <Rocket className="w-3.5 h-3.5" />
            <span>Phase 6 — Enterprise Prototype v1.0.0</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white">Production Release Sign-Off</h1>
          <p className="text-slate-400 max-w-2xl text-sm leading-relaxed">
            Runs live diagnostic checks across server-side Gemini connectivity, RBAC policy enforcement, evaluation benchmarks, and cryptographic audit logs.
          </p>
        </div>
        <button
          onClick={handleVerifyRelease}
          disabled={verifying}
          className="bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white px-5 py-3 rounded-xl text-xs font-bold shadow-lg shadow-cyan-500/20 border border-cyan-400/30 flex items-center space-x-2 cursor-pointer transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${verifying ? 'animate-spin' : ''}`} />
          <span>{verifying ? 'Running Live Checks...' : 'Verify & Sign-Off Prototype v1.0.0'}</span>
        </button>
      </div>

      {/* Release Status Grid */}
      {verifyError && (
        <div className="bg-red-500/10 border border-red-500/40 rounded-xl p-3 text-xs text-red-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{verifyError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center space-x-2 text-cyan-400">
            <Award className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider">Release Version</span>
          </div>
          <div className="text-2xl font-extrabold text-white font-mono">
            {releaseStatus?.version || '1.0.0-RELEASE'}
          </div>
          <p
            className={`text-xs font-semibold ${
              releaseStatus?.status === 'READY_FOR_PRODUCTION' ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {releaseStatus?.status || 'CHECKING...'}
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center space-x-2 text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider">Evaluation Pass Rate</span>
          </div>
          <div className="text-2xl font-extrabold text-white font-mono">
            {releaseStatus?.integrationTestPassRate || '0.0%'}
          </div>
          <p className="text-xs text-slate-400">Calculated from Evaluation Lab test results.</p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center space-x-2 text-amber-400">
            <ShieldCheck className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider">Runtime Errors Logged</span>
          </div>
          <div className="text-2xl font-extrabold text-white font-mono">
            {releaseStatus?.securityVulnerabilities ?? 0} Errors
          </div>
          <p className="text-xs text-cyan-300">{releaseStatus?.complianceStandard || 'Zero-Trust RBAC'}</p>
        </div>
      </div>

      {/* Verification Result Box */}
      {verificationResult && (
        <div
          className={`bg-slate-900/90 border rounded-2xl p-6 space-y-4 shadow-xl ${
            verificationResult.success ? 'border-emerald-500/40' : 'border-amber-500/40'
          }`}
        >
          <div className="flex items-center space-x-3 border-b border-slate-800 pb-3">
            {verificationResult.success ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-amber-400" />
            )}
            <div>
              <h2 className="text-base font-bold text-white">
                Release Check {verificationResult.success ? 'Passed' : 'Incomplete'} ({verificationResult.releaseVersion})
              </h2>
              <p className="text-xs text-slate-400">
                Signed by: <span className="text-cyan-300 font-mono">{verificationResult.signedBy}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(verificationResult.checks as ReleaseCheck[] | undefined)?.map((chk) => (
              <div
                key={chk.name}
                className={`bg-slate-950 p-3 rounded-xl border flex items-start space-x-2.5 text-xs ${
                  chk.passed ? 'border-emerald-500/30 text-emerald-300' : 'border-amber-500/30 text-amber-300'
                }`}
              >
                {chk.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold">{chk.name}</div>
                  <div className="text-[11px] text-slate-400 font-mono">{chk.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
