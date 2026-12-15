/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeP95Latency,
  createAuditSignature,
  evaluateToolPermission,
  normalizeModel,
} from '../server/engine.js';
import { initialToolPermissions } from '../src/data/mockData.js';

test('Permission Engine blocks unauthorized role from invoking stripe_api', () => {
  const result = evaluateToolPermission('Developer', 'stripe_api', initialToolPermissions);
  assert.equal(result.allowed, false);
  assert.equal(result.riskLevel, 'critical');
  assert.match(result.reason, /RBAC violation/);
  assert.ok(result.signature.startsWith('sha256:'));
});

test('Permission Engine allows authorized role and enforces human approval gate on postgres_query', () => {
  const result = evaluateToolPermission('Tech Architect', 'postgres_query', initialToolPermissions);
  assert.equal(result.allowed, true);
  assert.equal(result.requireHumanApproval, true);
  assert.equal(result.riskLevel, 'high');
});

test('Permission Engine allows autonomous execution for low-risk github_api', () => {
  const result = evaluateToolPermission('Requirement Analyst', 'github_api', initialToolPermissions);
  assert.equal(result.allowed, true);
  assert.equal(result.requireHumanApproval, false);
});

test('Permission Engine blocks unregistered tools', () => {
  const result = evaluateToolPermission('Tech Architect', 'unknown_shell_exec', initialToolPermissions);
  assert.equal(result.allowed, false);
  assert.equal(result.riskLevel, 'critical');
});

test('Audit signature is deterministic SHA-256 hex prefix', () => {
  const sig1 = createAuditSignature('agent-1:TOOL_CALL:ok');
  const sig2 = createAuditSignature('agent-1:TOOL_CALL:ok');
  const sig3 = createAuditSignature('agent-1:TOOL_CALL:denied');
  assert.equal(sig1, sig2);
  assert.notEqual(sig1, sig3);
  assert.equal(sig1.length, 7 + 24);
});

test('computeP95Latency accurately computes 95th percentile', () => {
  const sample = Array.from({ length: 20 }, (_, i) => (i + 1) * 10); // 10..200
  assert.equal(computeP95Latency(sample), 190);
  assert.equal(computeP95Latency([]), 0);
});

test('normalizeModel selects valid Gemini 4/3.5 active models', () => {
  assert.equal(normalizeModel('gemini-3.5-flash-lite'), 'gemini-3.5-flash-lite');
  assert.equal(normalizeModel('gemini-4-hydrogen'), 'gemini-4-hydrogen');
  assert.equal(normalizeModel('unknown-legacy-model'), 'gemini-4-hydrogen');
});
