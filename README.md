# n8n IT Operations Automation Hub

[![Validate n8n Workflows](https://github.com/Mohanbj50/n8n-itops-automation-hub/actions/workflows/validate.yml/badge.svg)](https://github.com/Mohanbj50/n8n-itops-automation-hub/actions/workflows/validate.yml)
[![Live Portal](https://img.shields.io/badge/Live_Portal-GitHub_Pages-0f766e?logo=githubpages&logoColor=white)](https://mohanbj50.github.io/n8n-itops-automation-hub/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Workflows](https://img.shields.io/badge/n8n_Workflows-12_Modular-ea580c)](workflows/)
[![Nodes](https://img.shields.io/badge/Operational_Nodes-113-334155)](docs/WORKFLOW_CATALOG.md)

**An enterprise-grade, end-to-end IT Operations automation platform built on [n8n](https://n8n.io).** Covers the full IT industry operational lifecycle — from P1 incident auto-remediation and CI/CD rollback to IAM Joiner-Mover-Leaver, DevSecOps SOAR, Cloud FinOps, Backup/DR verification, ITIL Change Management, CMDB asset reconciliation, executive SLA reporting, and centralized dead-letter-queue error recovery.

> **Interactive Live Explorer:** [https://mohanbj50.github.io/n8n-itops-automation-hub/](https://mohanbj50.github.io/n8n-itops-automation-hub/)  
> Browse every workflow visually, inspect real SVG node graphs generated directly from JSON, simulate execution paths, copy `curl` test commands, download importable `.json` files, and estimate ROI.

---

## System Architecture

```mermaid
flowchart LR
    subgraph Sources["Event Sources & Schedulers"]
        A1["Monitoring<br/>Prometheus / Grafana / Datadog"]
        A2["CI/CD<br/>GitHub Actions / ArgoCD"]
        A3["HRIS / IdP<br/>Workday / Okta / Entra"]
        A4["Security / SIEM<br/>Trivy / Snyk / Splunk"]
        A5["Cloud Billing & DR<br/>AWS / Azure / GCP / Backups"]
        A6["Service Desk & ITIL<br/>Portal / Email / CAB"]
    end

    subgraph Core["n8n Automation Hub (Queue Mode)"]
        W["n8n Main<br/>(Webhooks & Scheduler)"]
        R["Redis 7<br/>(Bull Queue)"]
        WK["n8n Worker(s)<br/>(WF-01 .. WF-11)"]
        ERR["WF-12 Global Error Handler<br/>& Dead-Letter Queue"]
    end

    subgraph Outputs["Systems of Action & Audit"]
        O1["Self-Healing / WAF / Rollback"]
        O2["Jira & PagerDuty"]
        O3["Slack & SMTP Notifications"]
        O4["PostgreSQL 16<br/>(Immutable Audit & KPIs)"]
    end

    A1 & A2 & A3 & A4 & A5 & A6 --> W
    W --> R --> WK
    WK -. "Unhandled errors" .-> ERR
    WK --> O1 & O2 & O3 & O4
    ERR --> O2 & O3 & O4
```

---

## Complete Workflow Matrix (12 Workflows · 113 Operational Nodes)

| Code | Workflow | Domain | Trigger | Primary Outcome | SLA / Cadence |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **WF-01** | [Incident Management & Auto-Remediation](workflows/01-incident-management-auto-remediation.json) | Incident & SRE | `POST /webhook/itops/incident` | Deduplicates, classifies P1–P4, attempts self-healing, escalates PagerDuty/Slack/Jira | P1 ACK < 15m |
| **WF-02** | [CI/CD Release & Auto-Rollback Ops](workflows/02-cicd-release-and-rollback-ops.json) | CI/CD | `POST /webhook/itops/cicd-event` | Post-deploy smoke test, auto-rollback on failure, changelog, DORA DB log | Rollback < 2m |
| **WF-03** | [Infrastructure Uptime & SSL Monitor](workflows/03-infrastructure-uptime-ssl-monitor.json) | Infrastructure | Schedule (every 5 min) | Probes HTTP/latency/SSL expiry; chains alerts into WF-01 | Cert warn < 14d |
| **WF-04** | [Cloud FinOps Cost Anomaly & Optimizer](workflows/04-cloud-finops-cost-anomaly-optimizer.json) | FinOps | Daily 08:00 UTC + Webhook | Detects >20% or >$500 spikes, calculates idle savings, alerts Finance | Daily + Real-time |
| **WF-05** | [ITSM Service Desk & SLA Triage](workflows/05-itsm-service-desk-sla-triage.json) | ITSM | `POST /webhook/itops/itsm-ticket` | KB auto-deflection, smart resolver routing, tight-SLA Slack alerts | Deflect < 10s |
| **WF-06** | [IAM Joiner-Mover-Leaver Provisioning](workflows/06-iam-joiner-mover-leaver-provisioning.json) | IAM | `POST /webhook/itops/iam-lifecycle` | SSO provisioning, least-privilege role diff approvals, instant revocation | Revoke < 60s |
| **WF-07** | [DevSecOps CVE, Secret Leak & SIEM](workflows/07-devsecops-cve-secret-leak-siem.json) | Security | `POST /webhook/itops/security-event` | CVSS risk scoring, secret revocation, WAF IP block, patch SLA ticketing | Revoke < 30s |
| **WF-08** | [Backup Verification & DR Restore Drill](workflows/08-backup-dr-verification-and-drill.json) | Backup & DR | Daily 02:00 UTC + Webhook | RPO age & checksum validation, DR alerting, Sunday sandbox restore drill | RPO <= 24h |
| **WF-09** | [Change Management & CAB Approval](workflows/09-change-management-cab-approval.json) | Governance | `POST /webhook/itops/change-request` | Freeze-window blocking, risk scoring, auto-approve standard, CAB/eCAB routing | ITIL v4 enforced |
| **WF-10** | [CMDB Asset & SaaS License Lifecycle](workflows/10-cmdb-asset-license-lifecycle.json) | Infrastructure | Weekly Mon 06:00 UTC + Webhook | Flags unused SaaS seats & expiring renewals; opens reclamation Jira tasks | Weekly audit |
| **WF-11** | [Executive SLA, DORA & Ops Digest](workflows/11-executive-sla-ops-digest-reporting.json) | Governance | Weekly Fri 16:00 UTC | Aggregates KPIs from Postgres; sends HTML Email + Slack exec summary | Weekly digest |
| **WF-12** | [Global Error Handler & DLQ](workflows/12-global-error-handler-and-dlq.json) | Incident & SRE | n8n Error Trigger | Zero silent drops: captures context, writes DLQ, classifies transient vs fatal | 100% capture |

---

## Quickstart (Docker Queue Mode — under 5 minutes)

```bash
# 1. Clone the repository
git clone https://github.com/Mohanbj50/n8n-itops-automation-hub.git
cd n8n-itops-automation-hub

# 2. Configure environment variables
cp .env.example .env
# Edit .env to set strong POSTGRES_PASSWORD, N8N_ENCRYPTION_KEY, and webhook URLs

# 3. Start PostgreSQL 16 + Redis 7 + n8n Main + n8n Worker
make up

# 4. Import all 12 workflows into n8n
make import

# 5. Validate repository integrity & schemas locally
make validate
```

Open `http://localhost:5678`, bind your Slack, Jira, SMTP, and Postgres credentials inside n8n (credential placeholders match [`docs/SETUP_GUIDE.md`](docs/SETUP_GUIDE.md)), activate workflows **WF-12** first and then **WF-01–WF-11**, and run:

```bash
make test-webhooks
```

---

## Repository Structure

```text
├── workflows/            # 12 validated, importable n8n workflow JSON definitions
├── payloads/             # 11 realistic webhook JSON test payloads
├── schemas/              # 4 JSON Schema contracts (incident, ITSM, IAM, change)
├── db/init.sql           # PostgreSQL 16 immutable audit, telemetry & DLQ schema
├── scripts/
│   ├── validate_workflows.py      # Deep schema, reachability, dangling-edge & secret validator
│   ├── generate_catalog_data.py   # Compiles workflows/*.json into site/data/workflows.json
│   ├── import_workflows.sh        # Batch-imports workflows via n8n CLI in Docker
│   └── test_webhooks.sh           # Fires sample payloads against running endpoints
├── docs/                 # Complete enterprise IT Operations documentation suite
├── site/                 # Interactive GitHub Pages portal (HTML/CSS/JS + live SVG graphs)
├── .github/workflows/    # CI validation + automated GitHub Pages deployment
├── docker-compose.yml    # Production-ready n8n queue-mode stack
├── .env.example          # Full environment variable specification
└── Makefile              # Single-command lifecycle helpers
```

---

## Documentation Library

| Document | Purpose |
| :--- | :--- |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Queue-mode topology, logical event flows, PostgreSQL schema map, HA & scaling |
| [SETUP_GUIDE.md](docs/SETUP_GUIDE.md) | Step-by-step deployment (Docker, VPS + TLS, n8n Cloud) & credential mapping |
| [WORKFLOW_CATALOG.md](docs/WORKFLOW_CATALOG.md) | Detailed breakdown of every workflow, trigger, node logic, branch, and output |
| [API_WEBHOOK_SPEC.md](docs/API_WEBHOOK_SPEC.md) | Full webhook API contract, HMAC-SHA256 signing, schemas, and `curl` recipes |
| [RUNBOOKS.md](docs/RUNBOOKS.md) | Actionable SOPs for SEV1 outage, rollback, SSL expiry, secret leak, DR, DLQ |
| [SECURITY_AND_RBAC.md](docs/SECURITY_AND_RBAC.md) | Encryption key hygiene, RBAC, SOC2/ISO27001/NIST/ITIL control mapping |
| [GOVERNANCE_AND_METRICS.md](docs/GOVERNANCE_AND_METRICS.md) | DORA metrics, MTTR/MTTA/SLA targets, ROI model & maturity roadmap |
| [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Debugging n8n queue workers, Redis stalls, Postgres locks, webhooks |
| [CONTRIBUTING.md](docs/CONTRIBUTING.md) | Standards for adding or modifying workflows, PR checks & release process |
| [LINKEDIN_POST.md](docs/LINKEDIN_POST.md) | Ready-to-publish LinkedIn launch posts (3 styles) + carousel blueprint |

---

## Validation & CI/CD

Every push and pull request runs [`.github/workflows/validate.yml`](.github/workflows/validate.yml), which verifies:
- Strict JSON syntax and required n8n workflow keys (`name`, `nodes`, `connections`, `settings`)
- Unique node IDs and names with valid coordinates
- Zero dangling edges and 100% reachability from triggers
- Automated secret-leak scan (Slack tokens, GitHub PATs, AWS keys, private keys)
- Valid JSON syntax for all `payloads/` and `schemas/`
- Shell script syntax (`bash -n`) and `docker compose config` verification

---

## License

Released under the [MIT License](LICENSE). Built by [@Mohanbj50](https://github.com/Mohanbj50).
