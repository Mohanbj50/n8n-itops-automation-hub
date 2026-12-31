# Governance, KPIs & ROI Model

Measuring operational excellence and business impact after deploying the **n8n IT Operations Automation Hub**.

---

## 1. Core Operational KPIs & Target Benchmarks

| Metric | Manual Baseline | Automated Target | Measured Via |
| :--- | :--- | :--- | :--- |
| **MTTA (P1 Critical)** | 20–35 min | **< 2 min** | `itops_incidents` |
| **MTTR (P1/P2 Auto-Healable)** | 45–90 min | **< 10 min** (self-heal < 60s) | `itops_incidents` |
| **DORA Change Failure Rate** | 12–18% | **< 5%** | `dora_deployments` |
| **Uptime SLA** | 99.5% | **≥ 99.95%** | `uptime_checks` |
| **Tier-0 Ticket Deflection** | 5–10% | **30–40%** | `itsm_tickets` |
| **Offboarding Revocation SLA** | 4–24 hours | **< 60 seconds** | `iam_audit_log` |
| **Leaked Secret Containment** | 2–8 hours | **< 30 seconds** | `security_events` |
| **Backup RPO Compliance** | Manual spot checks | **100% daily verified** | `backup_verifications` |

---

## 2. Illustrative ROI Formula

Interactive version available on the [Live Portal](https://mohanbj50.github.io/n8n-itops-automation-hub/#roi):

- **Incident triage savings:** `incidents_per_month × 0.45 hrs`
- **Service desk KB deflection savings:** `tickets_per_month × 0.35 deflection × 0.25 hrs`
- **IAM onboarding/offboarding savings:** `jml_events_per_month × 0.75 hrs`
- **CI/CD & CAB governance savings:** `releases_per_month × 0.30 hrs`
- **FinOps & SaaS reclamation:** Estimated **10–18% reduction** in idle cloud/SaaS spend

---

## 3. Adoption & Maturity Roadmap

1. **Phase 1 — Foundation (Week 1):** Boot Docker stack, activate **WF-12** (DLQ) + **WF-03** (Uptime/SSL) + **WF-01** (Incidents) in observe-only mode.
2. **Phase 2 — Core ITIL & DevOps (Weeks 2–3):** Enable **WF-02** (CI/CD), **WF-05** (ITSM deflection), and **WF-09** (Change/Freeze gates).
3. **Phase 3 — Security & FinOps (Weeks 4–5):** Roll out **WF-06** (IAM JML), **WF-07** (DevSecOps/SOAR), **WF-04** (FinOps), and **WF-08** (Backup/DR drills).
4. **Phase 4 — Executive Visibility (Week 6+):** Activate **WF-10** (CMDB) and **WF-11** (Weekly Executive Digest), tune thresholds from real PostgreSQL telemetry.
