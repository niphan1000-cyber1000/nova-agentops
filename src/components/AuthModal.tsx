/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Lock, ShieldCheck, UserCheck, LogOut, AlertTriangle } from 'lucide-react';

export interface AuthUser {
  sub: string;
  role: 'admin' | 'reviewer' | 'viewer';
}

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  needsBootstrap: boolean;
  envPasscodeConfigured: boolean;
  user: AuthUser | null;
  authToken: string | null;
  promptReason?: string | null;
  onAuthenticated: (token: string, user: AuthUser) => void;
  onSignOut: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  needsBootstrap,
  envPasscodeConfigured,
  user,
  authToken,
  promptReason,
  onAuthenticated,
  onSignOut,
}) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const endpoint = needsBootstrap ? '/api/v1/auth/bootstrap' : '/api/v1/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
      } else {
        setPassword('');
        onAuthenticated(data.token, data.user);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Network error.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchRole = async (targetRole: 'reviewer' | 'viewer') => {
    if (!authToken) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/auth/issue-role-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ role: targetRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to issue scoped token.');
      } else {
        onAuthenticated(data.token, data.user);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Network error.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                {user ? 'Session & RBAC Role Control' : needsBootstrap ? 'First-Run Admin Setup' : 'Admin Sign In'}
              </h2>
              <p className="text-[11px] text-slate-400">In-memory Bearer session • Server-verified RBAC</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {promptReason && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>{promptReason}</span>
            </div>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500/40 rounded-xl p-3 text-xs text-red-300">
              {error}
            </div>
          )}

          {user ? (
            <div className="space-y-4">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-1">
                <div className="text-xs text-slate-400">Signed in as</div>
                <div className="text-sm font-bold text-white flex items-center justify-between">
                  <span>{user.sub}</span>
                  <span className="text-[11px] uppercase px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    {user.role}
                  </span>
                </div>
              </div>

              {user.role === 'admin' && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Test Scoped Role Permissions (Mint Temporary Token)
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleSwitchRole('reviewer')}
                      className="bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Switch to Reviewer</span>
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleSwitchRole('viewer')}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Switch to Viewer</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Reviewer can approve gates, test agents & run evals, but receives HTTP 403 on policy or workflow mutations.
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
                className="w-full bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-xs text-slate-300 leading-relaxed">
                {needsBootstrap
                  ? 'No admin password is configured yet. Choose an initial admin password (at least 6 characters) to claim admin control and lock bootstrap setup.'
                  : envPasscodeConfigured
                  ? 'Enter the configured NOVA_ADMIN_PASSCODE to authenticate as Admin.'
                  : 'Enter your claimed Admin password to authenticate.'}
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  {needsBootstrap ? 'Create Admin Password' : 'Admin Password'}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={needsBootstrap ? 'Minimum 6 characters...' : 'Enter password...'}
                  required
                  minLength={needsBootstrap ? 6 : 1}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white py-2.5 rounded-xl text-xs font-semibold shadow-lg shadow-cyan-500/20 cursor-pointer disabled:opacity-50"
              >
                {submitting
                  ? 'Verifying...'
                  : needsBootstrap
                  ? 'Claim Admin Access'
                  : 'Sign In as Admin'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
