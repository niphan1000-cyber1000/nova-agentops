-- NOVA AgentOps PostgreSQL 16 Reference Schema
-- Supports Agents, Multi-Agent Workflows, RBAC Tool Permissions, Human Review Gates, and Signed Audit Logs

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL UNIQUE,
  role VARCHAR(64) NOT NULL,
  system_prompt TEXT NOT NULL,
  model VARCHAR(64) NOT NULL DEFAULT 'gemini-4-hydrogen',
  max_tokens INTEGER NOT NULL DEFAULT 2048,
  assigned_tools TEXT[] NOT NULL DEFAULT '{}',
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  total_executions INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tool_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tool_name VARCHAR(80) NOT NULL UNIQUE,
  category VARCHAR(64) NOT NULL,
  risk_level VARCHAR(24) NOT NULL CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  allowed_roles TEXT[] NOT NULL DEFAULT '{}',
  require_human_approval BOOLEAN NOT NULL DEFAULT TRUE,
  rate_limit_per_min INTEGER NOT NULL DEFAULT 60,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  trigger_type VARCHAR(32) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'idle',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_run_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS pending_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
  step_id VARCHAR(64) NOT NULL,
  agent_name VARCHAR(120) NOT NULL,
  tool_name VARCHAR(80) NOT NULL,
  action_payload TEXT NOT NULL,
  reason TEXT NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  signature VARCHAR(128),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  severity VARCHAR(32) NOT NULL CHECK (severity IN ('info', 'warn', 'error', 'security_alert')),
  agent_name VARCHAR(120) NOT NULL,
  action VARCHAR(80) NOT NULL,
  details TEXT NOT NULL,
  ip_address INET,
  actor VARCHAR(120) NOT NULL,
  signature VARCHAR(128) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_severity ON audit_logs (severity);
