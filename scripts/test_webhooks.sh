#!/usr/bin/env bash
set -euo pipefail

# Fires sample webhook payloads against a running n8n instance.
BASE_URL="${N8N_BASE_URL:-http://localhost:5678}"

send() {
  local endpoint="$1"
  local file="$2"
  echo "POST ${BASE_URL}/webhook/${endpoint}  <-  ${file}"
  curl -sS -w "\n  HTTP %{http_code}\n" \
    -X POST "${BASE_URL}/webhook/${endpoint}" \
    -H "Content-Type: application/json" \
    --data @"${file}"
  echo ""
}

send "itops/incident"        "payloads/incident-alert-p1.json"
send "itops/incident"        "payloads/incident-alert-p3.json"
send "itops/cicd-event"      "payloads/github-deploy-event.json"
send "itops/finops-anomaly"  "payloads/cloud-cost-anomaly.json"
send "itops/itsm-ticket"     "payloads/itsm-ticket-intake.json"
send "itops/iam-lifecycle"   "payloads/iam-joiner-request.json"
send "itops/iam-lifecycle"   "payloads/iam-leaver-request.json"
send "itops/security-event"  "payloads/security-cve-finding.json"
send "itops/backup-status"   "payloads/backup-job-status.json"
send "itops/change-request"  "payloads/change-request-cab.json"
send "itops/cmdb-event"      "payloads/cmdb-asset-update.json"

echo "Completed all sample webhook tests."
