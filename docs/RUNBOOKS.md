# Operational Runbooks & Standard Operating Procedures (SOPs)

Actionable response guides linked from automated alerts across WF-01 through WF-12.

---

## 1. SEV1 / P1 Production Outage (`#sev1-outage`)
**Triggered by:** WF-01 (`Incident Management & Auto-Remediation`)  
**SLA:** Acknowledge in **15 minutes**; customer status update every **30 minutes**.

1. Join `#sev1-war-room` immediately and declare an Incident Commander (IC).
2. Confirm whether WF-01's **Trigger Auto-Remediation** node ran and inspect its HTTP output in n8n Executions.
3. Check recent deployments in `dora_deployments` (last 2 hours):
   ```sql
   SELECT * FROM dora_deployments ORDER BY created_at DESC LIMIT 10;
   ```
4. If regression correlates with a deploy, invoke rollback manually via CD or replay WF-02 with `"event": "deploy_failed"`.
5. Once service health returns to green across 3 consecutive WF-03 probes, post root-cause summary & schedule blameless post-mortem within 48 hours.

---

## 2. Failed Auto-Rollback (WF-02)
1. Inspect `#deployments` alert for failed service & version.
2. Verify cluster/CD health directly (ArgoCD / Helm history / cloud deployment console).
3. Roll back manually to the previous known-good revision (`helm rollback <release> <prev-rev>`).
4. Keep the Jira `[ROLLBACK]` bug open until the root cause is fixed and DORA CFR is reconciled.

---

## 3. SSL/TLS Certificate Expiring `<14 Days` (WF-03)
1. Confirm expiration date:
   ```bash
   echo | openssl s_client -servername api.example.com -connect api.example.com:443 2>/dev/null | openssl x509 -noout -dates
   ```
2. Trigger cert-manager / ACME renewal or upload renewed certificate to load balancer / CDN.
3. Wait 5 minutes for the next WF-03 heartbeat to verify `ssl_days_remaining > 30`.

---

## 4. Exposed Secret Leak (WF-07)
**SLA:** Immediate containment (`<30s` automated hook; verify manually within **10 minutes**).

1. Confirm WF-07's `Revoke Leaked Secret` node succeeded in n8n Executions.
2. Rotate credentials in cloud IAM / GitHub / Vault / payment provider immediately.
3. Search audit logs for unauthorized usage during the exposure window.
4. Purge secret from git history (`git filter-repo`) if committed to a repository; force-push requires Security sign-off.
5. Attach forensic timeline to the Jira incident ticket for SOC2 CC7.2 evidence.

---

## 5. Emergency Employee Offboarding (WF-06)
1. Send `iam-leaver-request.json` payload to `POST /webhook/itops/iam-lifecycle`.
2. Verify `iam_audit_log` recorded `action='leaver'` and IdP session revocation returned HTTP 200.
3. Manually double-check VPN certificates, SSH bastion keys, and personal GitHub org membership if employee held privileged access.
4. Track physical laptop/badge return via the generated `[Offboarding]` Jira ticket.

---

## 6. Backup Failure or Stale Snapshot (WF-08)
1. Inspect `#infrastructure` alert for dataset name and age hours.
2. Check backup job logs (pg_dump / WAL-G / AWS Backup / Velero) for disk exhaustion, expired IAM role, or network timeout.
3. Re-run backup manually and replay WF-08 webhook with updated metadata.
4. Confirm a passing checksum row is inserted into `backup_verifications`.

---

## 7. n8n Dead-Letter Queue (DLQ) Replay (WF-12)
1. Query recent failed executions:
   ```sql
   SELECT dlq_id, workflow_name, failed_node, retryable, error_message, captured_at
   FROM workflow_dlq ORDER BY captured_at DESC LIMIT 20;
   ```
2. For `retryable = true` (429/502/503/timeout), wait for downstream API recovery and retry execution directly inside **n8n → Executions → Retry with currently saved workflow**.
3. For `retryable = false`, fix the underlying bug/credential, run `make validate`, commit PR, re-import workflow, and mark Jira bug resolved.
