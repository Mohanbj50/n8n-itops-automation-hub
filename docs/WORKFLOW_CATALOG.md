# Workflow Catalog — Detailed Engineering Reference

Complete reference for all **12 modular n8n workflows** (**113 operational nodes** total) included in `workflows/`.

---

## WF-01: Incident Management & Auto-Remediation
- **File:** `workflows/01-incident-management-auto-remediation.json`
- **Trigger:** `POST /webhook/itops/incident`
- **Purpose:** Ingests Prometheus/Grafana/Datadog/CloudWatch alerts, validates schema, deduplicates using fingerprint (`service::summary::env`), routes by severity (`P1–P4`), executes self-healing HTTP remediation for P1/P2, escalates to PagerDuty + War Room on failure, logs to `itops_incidents`.
- **Key Nodes:** `Validate & Normalize Alert` → `Is Valid Payload?` → `Enrich & Route Severity` → `Critical Severity?` → `Create Jira Incident (P1/P2)` → `Trigger Auto-Remediation` → `Remediation Succeeded?` → Slack Resolved / PagerDuty Escalate → `Log Incident Audit DB` → `Respond 202 Accepted`.

## WF-02: CI/CD Release & Auto-Rollback Operations
- **File:** `workflows/02-cicd-release-and-rollback-ops.json`
- **Trigger:** `POST /webhook/itops/cicd-event`
- **Events:** `deploy_started`, `deploy_succeeded`, `deploy_failed`
- **Purpose:** Tracks rollout lifecycle, runs post-deploy health check, generates changelog notes, automatically calls CD rollback endpoint on smoke failure or deploy failure, creates DORA Change-Failure-Rate Jira bug, persists to `dora_deployments`.

## WF-03: Infrastructure Uptime & SSL Certificate Monitor
- **File:** `workflows/03-infrastructure-uptime-ssl-monitor.json`
- **Trigger:** Schedule every **5 minutes**
- **Purpose:** Polls registered endpoints, evaluates HTTP status code, latency SLA budget, and TLS certificate expiration days (`<=14d` warning, `<=7d` P2). Automatically chains failing targets into **WF-01** webhook and writes time-series heartbeats to `uptime_checks`.

## WF-04: Cloud FinOps Cost Anomaly & Optimizer
- **File:** `workflows/04-cloud-finops-cost-anomaly-optimizer.json`
- **Triggers:** Daily **08:00 UTC** cron + `POST /webhook/itops/finops-anomaly`
- **Purpose:** Compares actual daily spend against baseline across AWS/Azure/GCP; alerts when variance `>=20%` OR delta `>=$500`. Sums monthly savings from unattached volumes & underutilized VMs, opens FinOps Jira ticket, alerts Slack + Finance email, writes to `finops_snapshots`.

## WF-05: ITSM Service Desk & SLA Triage
- **File:** `workflows/05-itsm-service-desk-sla-triage.json`
- **Trigger:** `POST /webhook/itops/itsm-ticket`
- **Purpose:** Classifies category, resolver group (`IAM-Support`, `NetOps`, `Desktop-Support`, `SRE-OnCall`, `L1-ServiceDesk`), urgency, and SLA hours. Matches Tier-0 Knowledge Base articles (password/MFA/VPN) for instant self-service email deflection; flags urgent `<=2h` SLAs on Slack; persists to `itsm_tickets`.

## WF-06: IAM Joiner-Mover-Leaver Provisioning
- **File:** `workflows/06-iam-joiner-mover-leaver-provisioning.json`
- **Trigger:** `POST /webhook/itops/iam-lifecycle`
- **Actions:** `joiner`, `mover`, `leaver`
- **Purpose:** Zero-trust identity automation: provisions SSO & RBAC groups + welcome email for joiners; computes exact least-privilege role diff & sends manager approval prompt for movers; immediately revokes active tokens/SSO & creates asset retrieval ticket for leavers (`<60s` SLA). Audited in `iam_audit_log`.

## WF-07: DevSecOps CVE, Secret Leak & SIEM Triage
- **File:** `workflows/07-devsecops-cve-secret-leak-siem.json`
- **Trigger:** `POST /webhook/itops/security-event`
- **Event Types:** `secret_leak`, `critical_cve`, `siem_anomaly`
- **Purpose:** Calculates unified 0–100 risk score (CVSS + internet exposure) and patch SLA window (1d / 7d / 30d). Secret leaks trigger immediate Vault/API revocation + SecOps war room; CVEs generate SLA-backed Jira bugs; SIEM anomalies scoring `>=75` auto-block attacker IPs via WAF hook. Audited in `security_events`.

## WF-08: Backup Verification & DR Restore Drill
- **File:** `workflows/08-backup-dr-verification-and-drill.json`
- **Triggers:** Daily **02:00 UTC** cron + `POST /webhook/itops/backup-status`
- **Purpose:** Validates backup status, age against RPO target (`<=24h`), and integrity checksum. Triggers P1 DR incident + Slack alert on failure. Every Sunday UTC (or `force_drill: true`), triggers an automated sandbox restore test. Logs evidence to `backup_verifications`.

## WF-09: Change Management & CAB Approval Workflow
- **File:** `workflows/09-change-management-cab-approval.json`
- **Trigger:** `POST /webhook/itops/change-request`
- **Change Types:** `standard`, `normal`, `emergency`
- **Purpose:** ITIL v4 change gating: calculates risk score from downtime/rollback/env, auto-approves pre-authorized standard changes, blocks normal changes during Friday evening/manual freeze windows (`HTTP 409`), routes non-freeze normal changes to `#cab-approvals`, notifies eCAB/VP Eng for emergencies. Audited in `change_requests`.

## WF-10: CMDB Asset & SaaS License Lifecycle
- **File:** `workflows/10-cmdb-asset-license-lifecycle.json`
- **Triggers:** Weekly **Monday 06:00 UTC** cron + `POST /webhook/itops/cmdb-event`
- **Purpose:** Flags unused SaaS seats (`>=5` idle seats) and upcoming renewals (`<=30d`), calculates reclaimable monthly spend, opens Procurement Jira task, posts Slack digest, logs to `cmdb_audits`.

## WF-11: Executive SLA, DORA & Ops Digest Reporting
- **File:** `workflows/11-executive-sla-ops-digest-reporting.json`
- **Trigger:** Weekly **Friday 16:00 UTC** cron
- **Purpose:** Executes consolidated PostgreSQL analytics query over the trailing 7 days (uptime SLA %, incidents, deployments, FinOps savings, security events, IAM actions), renders formatted HTML email + Slack summary, archives snapshot in `executive_digests`.

## WF-12: Global Error Handler & DLQ
- **File:** `workflows/12-global-error-handler-and-dlq.json`
- **Trigger:** n8n `errorTrigger`
- **Purpose:** Centralized reliability net linked to WF-01..WF-11. Captures workflow ID, execution ID, failed node, and truncated stack trace; writes to `workflow_dlq`; classifies transient HTTP/timeout errors (`429`, `502–504`, `ECONNRESET`) for replay vs fatal bugs requiring Jira ticket + Slack escalation.
