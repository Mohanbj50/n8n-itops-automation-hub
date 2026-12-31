-- n8n IT Operations Automation Hub - Audit & Telemetry Schema
-- Auto-executed on first PostgreSQL container boot via docker-entrypoint-initdb.d

CREATE TABLE IF NOT EXISTS itops_incidents (
  correlation_id   TEXT PRIMARY KEY,
  alert_id         TEXT NOT NULL,
  service          TEXT NOT NULL,
  severity         TEXT NOT NULL CHECK (severity IN ('P1','P2','P3','P4')),
  owner_team       TEXT NOT NULL,
  status           TEXT NOT NULL,
  received_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dora_deployments (
  id               BIGSERIAL PRIMARY KEY,
  service          TEXT NOT NULL,
  version          TEXT NOT NULL,
  commit_sha       TEXT NOT NULL,
  environment      TEXT NOT NULL,
  event_type       TEXT NOT NULL,
  actor            TEXT NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS uptime_checks (
  id                 BIGSERIAL PRIMARY KEY,
  service            TEXT NOT NULL,
  url                TEXT NOT NULL,
  status_code        INTEGER NOT NULL,
  latency_ms         INTEGER NOT NULL,
  ssl_days_remaining INTEGER NOT NULL,
  healthy            BOOLEAN NOT NULL,
  checked_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS finops_snapshots (
  id               BIGSERIAL PRIMARY KEY,
  cloud            TEXT NOT NULL,
  account          TEXT NOT NULL,
  baseline_usd     NUMERIC(12,2) NOT NULL,
  actual_usd       NUMERIC(12,2) NOT NULL,
  variance_pct     NUMERIC(6,2) NOT NULL,
  anomaly          BOOLEAN NOT NULL,
  savings_usd      NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS itsm_tickets (
  ticket_ref       TEXT PRIMARY KEY,
  category         TEXT NOT NULL,
  resolver_group   TEXT NOT NULL,
  urgency          TEXT NOT NULL,
  sla_hours        INTEGER NOT NULL,
  auto_deflected   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS iam_audit_log (
  audit_id         TEXT PRIMARY KEY,
  action           TEXT NOT NULL CHECK (action IN ('joiner','mover','leaver')),
  employee_id      TEXT NOT NULL,
  email            TEXT NOT NULL,
  department       TEXT NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS security_events (
  event_id         TEXT PRIMARY KEY,
  event_type       TEXT NOT NULL,
  asset            TEXT NOT NULL,
  risk_score       INTEGER NOT NULL,
  patch_sla_days   INTEGER NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS backup_verifications (
  id                 BIGSERIAL PRIMARY KEY,
  job_id             TEXT NOT NULL,
  dataset            TEXT NOT NULL,
  passed             BOOLEAN NOT NULL,
  backup_age_hours   NUMERIC(8,2) NOT NULL,
  size_gb            NUMERIC(12,2) NOT NULL,
  drill_triggered    BOOLEAN NOT NULL DEFAULT FALSE,
  verified_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS change_requests (
  change_id        TEXT PRIMARY KEY,
  change_type      TEXT NOT NULL CHECK (change_type IN ('standard','normal','emergency')),
  service          TEXT NOT NULL,
  risk_score       INTEGER NOT NULL,
  decision         TEXT NOT NULL,
  requester        TEXT NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cmdb_audits (
  audit_id         TEXT PRIMARY KEY,
  flagged_count    INTEGER NOT NULL,
  reclaim_usd      NUMERIC(12,2) NOT NULL,
  audited_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS executive_digests (
  id                 BIGSERIAL PRIMARY KEY,
  week_ending        DATE NOT NULL,
  uptime_sla_pct     NUMERIC(5,2) NOT NULL,
  incidents_total    INTEGER NOT NULL,
  deployments_total  INTEGER NOT NULL,
  finops_savings_usd NUMERIC(12,2) NOT NULL,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workflow_dlq (
  dlq_id           TEXT PRIMARY KEY,
  workflow_id      TEXT NOT NULL,
  workflow_name    TEXT NOT NULL,
  execution_id     TEXT NOT NULL,
  failed_node      TEXT NOT NULL,
  error_message    TEXT NOT NULL,
  retryable        BOOLEAN NOT NULL DEFAULT FALSE,
  captured_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast weekly executive reporting
CREATE INDEX IF NOT EXISTS idx_incidents_received ON itops_incidents (received_at DESC);
CREATE INDEX IF NOT EXISTS idx_deployments_created ON dora_deployments (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_uptime_checked ON uptime_checks (checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_finops_created ON finops_snapshots (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_created ON security_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dlq_captured ON workflow_dlq (captured_at DESC);
