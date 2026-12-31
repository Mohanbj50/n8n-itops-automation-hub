#!/usr/bin/env python3
"""Extracts real metadata, node graphs, triggers, and sample payloads from workflows/ and payloads/ into site/data/workflows.json."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WF_DIR = ROOT / "workflows"
PAYLOAD_DIR = ROOT / "payloads"
OUT_FILE = ROOT / "site" / "data" / "workflows.json"
OUT_FILE.parent.mkdir(parents=True, exist_ok=True)

DOMAIN_META = {
    "01-incident-management-auto-remediation.json": {
        "domain": "Incident & SRE",
        "code": "WF-01",
        "sla": "P1 ACK < 15m | Auto-heal < 60s",
        "sample_payload": "incident-alert-p1.json",
        "impact": "Cuts MTTR by 45–65% through automated triage, self-healing & war-room escalation.",
        "compliance": ["ITIL Incident Mgmt", "SOC2 CC7.4"],
    },
    "02-cicd-release-and-rollback-ops.json": {
        "domain": "CI/CD",
        "code": "WF-02",
        "sla": "Smoke check < 30s | Rollback < 2m",
        "sample_payload": "github-deploy-event.json",
        "impact": "Protects production with automated smoke tests, canary rollback & DORA telemetry.",
        "compliance": ["DORA Metrics", "SOC2 CC8.1"],
    },
    "03-infrastructure-uptime-ssl-monitor.json": {
        "domain": "Infrastructure",
        "code": "WF-03",
        "sla": "5-min probe interval | SSL warn < 14d",
        "sample_payload": None,
        "impact": "Prevents cert-expiry outages and feeds latency/downtime directly into Incident WF-01.",
        "compliance": ["SLA 99.95%", "ISO27001 A.12.1"],
    },
    "04-cloud-finops-cost-anomaly-optimizer.json": {
        "domain": "FinOps",
        "code": "WF-04",
        "sla": "Daily 08:00 UTC + Real-time spike alerts",
        "sample_payload": "cloud-cost-anomaly.json",
        "impact": "Flags >20% spend spikes & idle cloud assets with right-sizing savings estimates.",
        "compliance": ["FinOps Framework", "Budget Governance"],
    },
    "05-itsm-service-desk-sla-triage.json": {
        "domain": "ITSM",
        "code": "WF-05",
        "sla": "Tier-0 deflection < 10s | Urgent SLA <= 2h",
        "sample_payload": "itsm-ticket-intake.json",
        "impact": "Deflects 30–40% of repetitive L1 tickets via KB self-service & smart routing.",
        "compliance": ["ITIL Service Desk", "SLA Enforcement"],
    },
    "06-iam-joiner-mover-leaver-provisioning.json": {
        "domain": "IAM",
        "code": "WF-06",
        "sla": "Leaver revocation < 60s",
        "sample_payload": "iam-joiner-request.json",
        "impact": "Enforces zero-trust onboarding, least-privilege role diffs & instant offboarding.",
        "compliance": ["SOC2 CC6.2", "ISO27001 A.9.2"],
    },
    "07-devsecops-cve-secret-leak-siem.json": {
        "domain": "Security",
        "code": "WF-07",
        "sla": "Secret revoke < 30s | Critical CVE SLA 24h",
        "sample_payload": "security-cve-finding.json",
        "impact": "Automated SOAR response: secret revocation, CVE risk scoring & WAF IP blocking.",
        "compliance": ["SOC2 CC7.2", "NIST CSF"],
    },
    "08-backup-dr-verification-and-drill.json": {
        "domain": "Backup & DR",
        "code": "WF-08",
        "sla": "Daily RPO check <= 24h | Weekly DR drill",
        "sample_payload": "backup-job-status.json",
        "impact": "Verifies backup checksums, detects stale snapshots & runs sandbox restore drills.",
        "compliance": ["ISO22301", "SOC2 A1.2"],
    },
    "09-change-management-cab-approval.json": {
        "domain": "Governance",
        "code": "WF-09",
        "sla": "Standard auto-approve | Freeze gate enforced",
        "sample_payload": "change-request-cab.json",
        "impact": "ITIL v4 change governance with freeze-window blocking, risk scoring & eCAB routing.",
        "compliance": ["ITIL v4 Change", "SOX / SOC2 CC8.1"],
    },
    "10-cmdb-asset-license-lifecycle.json": {
        "domain": "Infrastructure",
        "code": "WF-10",
        "sla": "Weekly reconciliation Mon 06:00 UTC",
        "sample_payload": "cmdb-asset-update.json",
        "impact": "Reclaims unused SaaS seats, prevents surprise renewals & eliminates shadow IT.",
        "compliance": ["ITAM / CMDB", "ISO27001 A.8.1"],
    },
    "11-executive-sla-ops-digest-reporting.json": {
        "domain": "Governance",
        "code": "WF-11",
        "sla": "Weekly Fri 16:00 UTC executive digest",
        "sample_payload": None,
        "impact": "Consolidates SLA%, DORA, MTTR, FinOps savings & security posture for leadership.",
        "compliance": ["Executive KPIs", "Audit Reporting"],
    },
    "12-global-error-handler-and-dlq.json": {
        "domain": "Incident & SRE",
        "code": "WF-12",
        "sla": "100% error capture | Zero silent drops",
        "sample_payload": None,
        "impact": "Global DLQ & error classification protecting every workflow across the platform.",
        "compliance": ["Reliability Eng", "Audit Continuity"],
    },
}


def simplify_type(ntype: str) -> str:
    return ntype.replace("n8n-nodes-base.", "")


def classify_node(ntype: str) -> str:
    t = ntype.lower()
    if "webhook" in t or "trigger" in t:
        return "trigger"
    if t.endswith(".if") or t.endswith(".switch"):
        return "logic"
    if "code" in t:
        return "code"
    if "postgres" in t:
        return "database"
    if "slack" in t or "email" in t:
        return "notify"
    if "jira" in t:
        return "itsm"
    if "respond" in t:
        return "respond"
    return "action"


def main():
    catalog = []
    total_nodes = 0
    total_triggers = 0
    total_webhooks = 0
    total_schedules = 0

    for wf_path in sorted(WF_DIR.glob("*.json")):
        wf = json.loads(wf_path.read_text(encoding="utf-8"))
        meta_info = DOMAIN_META.get(wf_path.name, {})
        raw_nodes = wf.get("nodes", [])
        connections = wf.get("connections", {})

        op_nodes = []
        triggers = []
        webhooks = []
        schedules = []
        for n in raw_nodes:
            if n["type"] == "n8n-nodes-base.stickyNote":
                continue
            role = classify_node(n["type"])
            op_nodes.append({
                "id": n["id"],
                "name": n["name"],
                "type": n["type"],
                "shortType": simplify_type(n["type"]),
                "typeVersion": n["typeVersion"],
                "role": role,
                "position": n["position"],
                "notes": n.get("notes", ""),
                "credentials": list((n.get("credentials") or {}).keys()),
                "parameters": n.get("parameters", {}),
            })
            if role == "trigger":
                total_triggers += 1
                if n["type"] == "n8n-nodes-base.webhook":
                    total_webhooks += 1
                    p = n.get("parameters", {})
                    path = p.get("path", "")
                    method = p.get("httpMethod", "POST")
                    webhooks.append({"method": method, "path": f"/webhook/{path}"})
                    triggers.append(f"{method} /webhook/{path}")
                elif n["type"] == "n8n-nodes-base.scheduleTrigger":
                    total_schedules += 1
                    rule = n.get("parameters", {}).get("rule", {}).get("interval", [{}])[0]
                    if "cronExpression" in rule:
                        triggers.append(f"Cron: {rule['cronExpression']}")
                    elif "minutesInterval" in rule:
                        triggers.append(f"Every {rule['minutesInterval']}m")
                    else:
                        triggers.append("Scheduled")
                elif n["type"] == "n8n-nodes-base.errorTrigger":
                    triggers.append("Global Error Trigger")

        edges = []
        for src, conn in connections.items():
            for branch_idx, branch in enumerate(conn.get("main", [])):
                for target in branch:
                    edges.append({
                        "source": src,
                        "target": target["node"],
                        "branch": branch_idx,
                    })

        sample_payload = None
        sp_name = meta_info.get("sample_payload")
        if sp_name and (PAYLOAD_DIR / sp_name).exists():
            sample_payload = json.loads((PAYLOAD_DIR / sp_name).read_text(encoding="utf-8"))

        total_nodes += len(op_nodes)
        catalog.append({
            "filename": wf_path.name,
            "code": meta_info.get("code", "WF"),
            "name": wf["name"],
            "domain": meta_info.get("domain", "ITOps"),
            "description": wf.get("meta", {}).get("description", ""),
            "tags": [t["name"] for t in wf.get("tags", [])],
            "sla": meta_info.get("sla", ""),
            "impact": meta_info.get("impact", ""),
            "compliance": meta_info.get("compliance", []),
            "triggers": triggers,
            "webhooks": webhooks,
            "nodeCount": len(op_nodes),
            "edgeCount": len(edges),
            "nodes": op_nodes,
            "edges": edges,
            "samplePayloadName": sp_name,
            "samplePayload": sample_payload,
            "errorWorkflow": wf.get("settings", {}).get("errorWorkflow", None),
            "rawJsonUrl": f"https://raw.githubusercontent.com/Mohanbj50/n8n-itops-automation-hub/main/workflows/{wf_path.name}",
            "githubUrl": f"https://github.com/Mohanbj50/n8n-itops-automation-hub/blob/main/workflows/{wf_path.name}",
        })

    output = {
        "generatedFrom": "workflows/*.json",
        "repoUrl": "https://github.com/Mohanbj50/n8n-itops-automation-hub",
        "liveUrl": "https://mohanbj50.github.io/n8n-itops-automation-hub/",
        "stats": {
            "workflows": len(catalog),
            "operationalNodes": total_nodes,
            "triggers": total_triggers,
            "webhooks": total_webhooks,
            "schedules": total_schedules,
            "domains": len({w["domain"] for w in catalog}),
        },
        "workflows": catalog,
    }
    OUT_FILE.write_text(json.dumps(output, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUT_FILE} ({len(catalog)} workflows, {total_nodes} nodes, {total_webhooks} webhooks, {total_schedules} schedules)")


if __name__ == "__main__":
    main()
