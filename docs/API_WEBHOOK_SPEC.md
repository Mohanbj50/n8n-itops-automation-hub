# API & Webhook Specification

All inbound webhook endpoints share the base URL `${N8N_BASE_URL}` (default local: `http://localhost:5678`).

---

## Authentication & Request Signing (Production Recommended)

For internet-facing deployments, require callers to sign raw JSON payloads with **HMAC-SHA256**:

```bash
SECRET="your-itops-webhook-hmac-secret"
BODY=$(cat payloads/incident-alert-p1.json)
SIG=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "$SECRET" | awk '{print $2}')

curl -X POST "https://automation.yourcompany.com/webhook/itops/incident" \
  -H "Content-Type: application/json" \
  -H "X-ITOps-Signature: sha256=$SIG" \
  --data "$BODY"
```

Verify signatures using constant-time comparison (`crypto.timingSafeEqual`) at your reverse proxy or upstream validation node.

---

## Endpoint Inventory

| Method | Endpoint | Workflow | Sample Payload | Response Codes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/webhook/itops/incident` | WF-01 | `payloads/incident-alert-p1.json` | `202 Accepted`, `400 Bad Request` |
| `POST` | `/webhook/itops/cicd-event` | WF-02 | `payloads/github-deploy-event.json` | `200 OK` |
| `POST` | `/webhook/itops/finops-anomaly` | WF-04 | `payloads/cloud-cost-anomaly.json` | `200 OK` (async) |
| `POST` | `/webhook/itops/itsm-ticket` | WF-05 | `payloads/itsm-ticket-intake.json` | `200 OK` |
| `POST` | `/webhook/itops/iam-lifecycle` | WF-06 | `payloads/iam-joiner-request.json` | `200 OK` |
| `POST` | `/webhook/itops/security-event` | WF-07 | `payloads/security-cve-finding.json` | `200 OK` |
| `POST` | `/webhook/itops/backup-status` | WF-08 | `payloads/backup-job-status.json` | `200 OK` (async) |
| `POST` | `/webhook/itops/change-request` | WF-09 | `payloads/change-request-cab.json` | `202 Accepted`, `409 Conflict` |
| `POST` | `/webhook/itops/cmdb-event` | WF-10 | `payloads/cmdb-asset-update.json` | `200 OK` (async) |

Formal JSON Schemas live in [`schemas/`](../schemas/).

---

## Sample `curl` Tests

### Incident Alert (P1 Critical)
```bash
curl -X POST http://localhost:5678/webhook/itops/incident \
  -H "Content-Type: application/json" \
  --data @payloads/incident-alert-p1.json
```
Expected Response (`202`):
```json
{
  "status": "accepted",
  "correlation_id": "INC-1798700000000",
  "severity": "P1",
  "owner_team": "team-payments-sre"
}
```

### IAM Emergency Leaver Revocation
```bash
curl -X POST http://localhost:5678/webhook/itops/iam-lifecycle \
  -H "Content-Type: application/json" \
  --data @payloads/iam-leaver-request.json
```

### Change Request Blocked by Freeze Window (`409`)
```bash
curl -X POST http://localhost:5678/webhook/itops/change-request \
  -H "Content-Type: application/json" \
  -d '{"change_id":"CHG-999","title":"Risky DB migration","change_type":"normal","service":"payments-api","requester":"dev@example.com","force_freeze":true}'
```
Expected Response (`409`):
```json
{
  "change_id": "CHG-999",
  "decision": "DEFERRED_FREEZE",
  "reason": "Normal changes are blocked during change freeze windows."
}
```
