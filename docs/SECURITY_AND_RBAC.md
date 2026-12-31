# Security, Compliance & RBAC Policy

---

## 1. Secret & Credential Management

- **Zero hardcoded secrets:** Workflow JSON files contain only credential placeholder names (`CRED_POSTGRES_ITOPS`, `CRED_SLACK_BOT`, etc.) and `$env.*` references. CI runs automated secret-pattern scanning on every commit.
- **Encryption at rest:** `N8N_ENCRYPTION_KEY` encrypts every credential stored inside n8n's PostgreSQL database. Back up this key in a dedicated secret vault (AWS Secrets Manager / HashiCorp Vault / 1Password) — losing it makes stored credentials unrecoverable.
- **Key rotation:** Rotate API tokens (Slack, Jira, PagerDuty, SMTP) every 90 days; rotate Postgres password semi-annually.

---

## 2. Network & Webhook Security

- **TLS Everywhere:** Terminate HTTPS at Caddy/Nginx/ALB with TLS 1.2+ only.
- **Private Data Plane:** PostgreSQL (`5432`) and Redis (`6379`) stay strictly on the internal Docker bridge network (`itops-net`) with zero host port bindings.
- **HMAC-SHA256 Signing:** Verify `X-ITOps-Signature` header on all external webhook callers before executing side-effect nodes.
- **UI Isolation:** Restrict n8n editor UI (`/`, `/rest/*`, `/workflow/*`) behind corporate SSO/VPN or IP allow-list; only expose `/webhook/*` to authorized senders.

---

## 3. Role-Based Access Control (RBAC)

| Role | Permitted Actions | Restrictions |
| :--- | :--- | :--- |
| **Platform Admin** | Full n8n config, credentials, env vars, DB schema, WF-12 error hub | Mandatory MFA & audit review |
| **SRE / Automation Engineer** | Create/edit workflows via Git PR, trigger manual tests, replay DLQ | No direct prod secret exports |
| **Security Analyst (SecOps)** | View WF-06 & WF-07 executions, read `iam_audit_log` & `security_events` | Read-only on CI/CD & FinOps |
| **IT Service Desk / Auditor** | Read dashboards, `executive_digests`, `change_requests`, `backup_verifications` | Zero edit/execute privileges |

---

## 4. Compliance Control Mapping

| Framework Control | Covered By | Evidence Table / Artifact |
| :--- | :--- | :--- |
| **SOC2 CC6.2** (Logical Access Removal) | WF-06 IAM Joiner-Mover-Leaver | `iam_audit_log` |
| **SOC2 CC7.2** (Anomaly & Threat Monitoring) | WF-03 Uptime/SSL, WF-07 DevSecOps/SIEM | `uptime_checks`, `security_events` |
| **SOC2 CC7.4** (Incident Response) | WF-01 Auto-Remediation, WF-12 DLQ | `itops_incidents`, `workflow_dlq` |
| **SOC2 CC8.1** (Change Management) | WF-02 CI/CD Rollback, WF-09 CAB/Freeze | `dora_deployments`, `change_requests` |
| **SOC2 A1.2 / ISO22301** (Backup & DR) | WF-08 Verification & Restore Drills | `backup_verifications` |
| **ISO27001 A.8.1** (Asset Management) | WF-10 CMDB & License Reconciliation | `cmdb_audits` |
| **ISO27001 A.9.2** (User Access Provisioning) | WF-06 Least-Privilege RBAC | `iam_audit_log` |
| **ITIL v4** (Incident, Change, Service Desk) | WF-01, WF-05, WF-09, WF-10 | Full workflow suite + Runbooks |

---

## 5. Audit & Retention

- Workflow execution logs auto-prune after 14 days (`EXECUTIONS_DATA_MAX_AGE=336`) to protect storage.
- Structured business/compliance tables (`itops_incidents`, `iam_audit_log`, `security_events`, `change_requests`, `backup_verifications`) are retained for **365+ days** per regulatory policy and backed up daily.
