/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { once } from 'events';
import type { AddressInfo } from 'net';
import { createApp } from '../server/app.js';
import { resetInMemoryCacheForTests } from '../server/store.js';

test('HTTP API Integration: Auth bootstrap, RBAC enforcement, workflow RBAC halt, and human gate rejection', async (t) => {
  const tempStateFile = path.join(os.tmpdir(), `nova-integration-${Date.now()}.json`);
  const prevStateFile = process.env.NOVA_STATE_FILE;
  const prevPasscode = process.env.NOVA_ADMIN_PASSCODE;

  process.env.NOVA_STATE_FILE = tempStateFile;
  delete process.env.NOVA_ADMIN_PASSCODE;
  resetInMemoryCacheForTests();

  const app = createApp();
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(() => {
    server.closeAllConnections?.();
    server.close();
    if (prevStateFile !== undefined) process.env.NOVA_STATE_FILE = prevStateFile;
    else delete process.env.NOVA_STATE_FILE;
    if (prevPasscode !== undefined) process.env.NOVA_ADMIN_PASSCODE = prevPasscode;
    resetInMemoryCacheForTests();
    if (fs.existsSync(tempStateFile)) fs.unlinkSync(tempStateFile);
  });

  // 1. Health endpoint returns 200
  const healthRes = await fetch(`${baseUrl}/api/v1/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.status, 'healthy');

  // 2. Unauthenticated mutation is rejected with 401
  const unauthPatch = await fetch(`${baseUrl}/api/v1/tools/tool-1`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requireHumanApproval: false }),
  });
  assert.equal(unauthPatch.status, 401);

  // 3. First-run admin bootstrap succeeds once and issues admin token
  const bootRes = await fetch(`${baseUrl}/api/v1/auth/bootstrap`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'enterprise-test-pass' }),
  });
  assert.equal(bootRes.status, 200);
  const bootData = await bootRes.json();
  assert.equal(bootData.user.role, 'admin');
  assert.ok(bootData.token);
  const adminToken: string = bootData.token;

  // 4. Second bootstrap attempt is locked (409 Conflict)
  const bootAgainRes = await fetch(`${baseUrl}/api/v1/auth/bootstrap`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'another-password' }),
  });
  assert.equal(bootAgainRes.status, 409);

  // 5. Admin login succeeds with valid password and fails with wrong password
  const badLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'wrong-password' }),
  });
  assert.equal(badLogin.status, 401);

  const goodLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'enterprise-test-pass' }),
  });
  assert.equal(goodLogin.status, 200);

  // 6. Admin can mint a scoped Reviewer token; Reviewer is blocked (403) from admin-only policy changes
  const issueRes = await fetch(`${baseUrl}/api/v1/auth/issue-role-token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ role: 'reviewer' }),
  });
  assert.equal(issueRes.status, 200);
  const { token: reviewerToken } = await issueRes.json();

  const reviewerPatch = await fetch(`${baseUrl}/api/v1/tools/tool-1`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${reviewerToken}`,
    },
    body: JSON.stringify({ requireHumanApproval: false }),
  });
  assert.equal(reviewerPatch.status, 403);

  // 7. Admin can update tool policy
  const adminPatch = await fetch(`${baseUrl}/api/v1/tools/tool-1`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ requireHumanApproval: true }),
  });
  assert.equal(adminPatch.status, 200);

  // 8. Executing wf-2 (step 1 authorized github_api -> wait, wf-2 step 2 is postgres_query which requires human approval;
  //    to test RBAC blocking deterministically without needing Gemini API, make wf-3 step 1 also use stripe_api or test /api/v1/tools/verify + rejection!)
  const verifyStripe = await fetch(`${baseUrl}/api/v1/tools/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ agentRole: 'Developer', toolName: 'stripe_api' }),
  });
  assert.equal(verifyStripe.status, 200);
  const verifyData = await verifyStripe.json();
  assert.equal(verifyData.allowed, false);

  // 9. Reviewer can reject a pending approval gate and halt the workflow
  const rejectRes = await fetch(`${baseUrl}/api/v1/approvals/app-1/action`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${reviewerToken}`,
    },
    body: JSON.stringify({ action: 'REJECTED' }),
  });
  assert.equal(rejectRes.status, 200);
  const rejectData = await rejectRes.json();
  assert.equal(rejectData.approval.status, 'rejected');
  const wf2 = rejectData.workflows.find((w: any) => w.id === 'wf-2');
  assert.equal(wf2.status, 'failed');

  // 10. Public state endpoint never exposes adminCredentialHash
  const stateRes = await fetch(`${baseUrl}/api/v1/state`);
  assert.equal(stateRes.status, 200);
  const stateData = await stateRes.json();
  assert.equal(stateData.adminCredentialHash, undefined);
});
