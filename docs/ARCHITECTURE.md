# Architecture Guide — n8n IT Operations Automation Hub

This document details the logical, runtime, and data architecture of the **n8n IT Operations Automation Hub**.

---

## 1. Design Principles

1. **Event-Driven & Idempotent:** Every external operational event enters through a standardized webhook or scheduled trigger and is assigned a correlation/audit ID (`INC-*`, `REQ-*`, `IAM-*`, `SEC-*`, `CHG-*`, `DLQ-*`).
2. **Fail-Safe & Zero Silent Drops:** All 11 operational workflows reference **WF-12 (`Global Error Handler & DLQ`)** via `settings.errorWorkflow`. External side-effect nodes use `onError: continueRegularOutput` where appropriate so audit logging and responses never stall.
3. **Immutable Operational Ledger:** All significant decisions (incidents, deployments, uptime probes, FinOps anomalies, IAM grants/revocations, security blocks, DR drills, change approvals) persist to PostgreSQL 16 (`db/init.sql`).
4. **Horizontal Scalability:** Production runs in **n8n Queue Mode** with Redis 7 distributing execution jobs to one or more stateless `n8n-worker` replicas.
5. **Security by Default:** No credentials or secrets are embedded inside workflow JSONs. All secrets live in `.env` or n8n's encrypted credential vault (`N8N_ENCRYPTION_KEY`).

---

## 2. Production Queue-Mode Topology

```mermaid
flowchart TB
    Internet["HTTPS Ingress / Reverse Proxy (Caddy / Nginx / ALB)"] --> Main["n8n-itops-main<br/>(UI + Webhook Listener + Cron Scheduler)"]
    Main -->|Enqueue Jobs| Redis["Redis 7 (AOF Enabled)<br/>Bull Job Queue"]
    Redis -->|Dequeue Jobs| W1["n8n-worker #1"]
    Redis -->|Dequeue Jobs| W2["n8n-worker #N (Scale Out)"]
    Main --> PG["PostgreSQL 16<br/>(n8n state + 12 ITOps Audit Tables)"]
    W1 --> PG
    W2 --> PG
    W1 & W2 --> Ext["External APIs<br/>Jira · Slack · PagerDuty · IdP · WAF · CD · SMTP"]
```

### Component Responsibilities

| Service | Image | Role | Persistence |
| :--- | :--- | :--- | :--- |
| `n8n-itops-main` | `docker.n8n.io/n8nio/n8n:latest` | Serves editor UI, receives webhooks, fires schedule triggers, enqueues jobs | `n8n_data` volume |
| `n8n-itops-worker` | `docker.n8n.io/n8nio/n8n:latest` | Executes workflow nodes asynchronously; scale with `--scale n8n-worker=3` | Stateless (shares encryption key) |
| `n8n-itops-redis` | `redis:7-alpine` | Low-latency Bull queue broker with Append-Only File (`--appendonly yes`) | `redis_data` volume |
| `n8n-itops-postgres` | `postgres:16-alpine` | Stores n8n metadata + 12 IT Operations audit & telemetry tables | `postgres_data` volume |

---

## 3. Inter-Workflow Event Chaining

- **WF-03 (Infrastructure Monitor) -> WF-01 (Incident Management):** Any HTTP failure, latency breach, or SSL certificate `<14 days` automatically dispatches a standardized alert payload to `POST /webhook/itops/incident`.
- **WF-01–WF-11 -> WF-12 (Global Error Handler & DLQ):** Unhandled execution errors are captured automatically by `errorTrigger`, classified as retryable (`429/502/503/504/timeout`) vs fatal, and written into `workflow_dlq`.
- **WF-01..WF-10 -> PostgreSQL -> WF-11 (Executive Digest):** Weekly cron aggregates KPIs across `itops_incidents`, `dora_deployments`, `uptime_checks`, `finops_snapshots`, `security_events`, and `iam_audit_log`.

---

## 4. Database Schema Map (`db/init.sql`)

| Table | Written By | Key Purpose |
| :--- | :--- | :--- |
| `itops_incidents` | WF-01 | Incident lifecycle, owner team, severity & SLA audit |
| `dora_deployments` | WF-02 | Deployment frequency & change failure rate tracking |
| `uptime_checks` | WF-03 | Time-series HTTP status, latency ms & SSL expiry days |
| `finops_snapshots` | WF-04 | Daily cloud spend variance & savings opportunity history |
| `itsm_tickets` | WF-05 | Ticket classification, SLA hours & KB deflection tracking |
| `iam_audit_log` | WF-06 | Immutable Joiner/Mover/Leaver access change trail |
| `security_events` | WF-07 | CVE risk score, secret leak revocations & SIEM blocks |
| `backup_verifications` | WF-08 | RPO compliance checks, checksums & DR drill logs |
| `change_requests` | WF-09 | ITIL change approvals, freeze deferrals & risk scores |
| `cmdb_audits` | WF-10 | SaaS seat reclamation & asset renewal audits |
| `executive_digests` | WF-11 | Weekly leadership KPI snapshots |
| `workflow_dlq` | WF-12 | Dead-letter queue for failed executions & replay metadata |

---

## 5. High Availability & Scaling Guidelines

- **Small Teams (< 500 events/hr):** Single `n8n` + `n8n-worker` (`2 vCPU / 4 GB RAM` total).
- **Mid-Enterprise (500–10k events/hr):** 2–4 `n8n-worker` replicas, managed PostgreSQL (RDS / Cloud SQL) with automated daily backups, managed Redis with persistence.
- **Enterprise (> 10k events/hr):** Kubernetes deployment (Helm chart), KEDA autoscaling on Redis queue length, read replica for WF-11 analytics queries, TLS termination at Ingress + WAF rate limiting.
- **Data Retention:** `EXECUTIONS_DATA_PRUNE=true` and `EXECUTIONS_DATA_MAX_AGE=336` (14 days) prevent n8n internal execution bloat while long-term audit metrics remain safely indexed in the custom `itops_*` tables.
