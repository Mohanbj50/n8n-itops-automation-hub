(function () {
  "use strict";

  const REPO_URL = "https://github.com/Mohanbj50/n8n-itops-automation-hub";
  const LIVE_URL = "https://mohanbj50.github.io/n8n-itops-automation-hub/";

  let state = {
    data: null,
    domain: "All",
    trigger: "all",
    search: "",
    selectedCode: "WF-01",
    activeTab: "graph",
    selectedNodeName: null,
    simId: "p1-outage",
    simTimer: null,
  };

  const ROLE_COLORS = {
    trigger: "#ea580c",
    code: "#0f766e",
    logic: "#0f766e",
    action: "#1d4ed8",
    itsm: "#1d4ed8",
    notify: "#047857",
    respond: "#047857",
    database: "#334155",
  };

  const DOCS = [
    { file: "ARCHITECTURE.md", desc: "Queue-mode topology, event bus, DB schema & scaling" },
    { file: "SETUP_GUIDE.md", desc: "Docker, VPS TLS, n8n Cloud & credential mapping" },
    { file: "WORKFLOW_CATALOG.md", desc: "Node-by-node engineering spec for WF-01 to WF-12" },
    { file: "API_WEBHOOK_SPEC.md", desc: "Webhook contracts, HMAC signing & curl tests" },
    { file: "RUNBOOKS.md", desc: "SOPs for SEV1, rollback, SSL, secret leak & DLQ" },
    { file: "SECURITY_AND_RBAC.md", desc: "RBAC matrix, secret hygiene & SOC2/ISO27001 mapping" },
    { file: "GOVERNANCE_AND_METRICS.md", desc: "DORA KPIs, MTTR targets, ROI formula & roadmap" },
    { file: "TROUBLESHOOTING.md", desc: "Queue worker stalls, Postgres init & debugging" },
    { file: "CONTRIBUTING.md", desc: "Workflow standards & PR CI checklist" },
  ];

  const LINKEDIN_POSTS = {
    flagship: `I got tired of seeing "IT automation" demos stop at sending a Slack message.

So I built an end-to-end, enterprise IT Operations Automation Platform using n8n — covering the real operational lifecycle of a modern IT team, from P1 outage self-healing to SOC2 audit trails.

What's inside (12 modular workflows · 113 operational nodes · 100% open source):
• Incident & SRE (WF-01, WF-12): Alert ingestion, deduplication, P1–P4 routing, self-healing remediation, PagerDuty escalation & a global Dead-Letter Queue (zero silent failures)
• CI/CD & DevOps (WF-02): Post-deploy smoke checks, automatic rollback on failure, release changelogs & DORA metrics
• Infrastructure & CMDB (WF-03, WF-10): 5-min uptime & SSL expiry monitoring (<14d warning) + SaaS license reclamation
• Cloud FinOps (WF-04): Daily & real-time spend spike detection (>20% or >$500) with idle resource savings recommendations
• ITSM Service Desk (WF-05): Ticket triage, Tier-0 KB self-service deflection & SLA breach escalation
• IAM Zero-Trust (WF-06): Joiner-Mover-Leaver provisioning, least-privilege role diffs & <60s offboarding token revocation
• DevSecOps / SOAR (WF-07): CVE CVSS risk scoring, leaked secret revocation & automated WAF IP blocking
• Backup, DR & ITIL Governance (WF-08, WF-09, WF-11): Daily RPO/checksum checks, Sunday restore drills, change freeze-window gates, CAB routing & weekly executive SLA digests

Production-ready engineering, not just JSON dumps:
• Docker Compose Queue Mode (n8n Main + Worker + Redis 7 + PostgreSQL 16)
• 12 immutable audit & telemetry SQL tables (db/init.sql)
• GitHub Actions CI validating JSON schema, reachability, dangling edges & secret scans
• Complete Runbooks, Security/RBAC policy, SOC2/ISO27001/ITIL mapping & Webhook API specs

Explore the Interactive Live Portal (SVG node graphs, simulator, curl generator & ROI model):
${LIVE_URL}

GitHub Repository (MIT Licensed — clone, import & run in 5 mins):
${REPO_URL}

Which IT Ops workflow hurts your team the most right now — alert fatigue, offboarding revocations, change approvals, or cloud bill surprises?

#n8n #ITOperations #DevOps #SRE #ITSM #DevSecOps #FinOps #CloudAutomation #OpenSource #PlatformEngineering #ITIL`,

    technical: `How do you run n8n as a serious enterprise IT Ops control plane — not a fragile hobby server?

I just open-sourced n8n IT Operations Automation Hub (12 workflows, 113 nodes, MIT License) built around 5 architecture rules:

1. Queue Mode by default: n8n Main handles webhooks/cron, Redis 7 (AOF) buffers alert storms, stateless n8n-worker replicas execute horizontally.
2. Global Error Handler + DLQ (WF-12): Every workflow binds settings.errorWorkflow. Transient 429/5xx/timeout failures are flagged for replay; fatal bugs persist to workflow_dlq, alert #n8n-failures, and open a Jira bug. Zero silent drops.
3. Immutable PostgreSQL Ledger: 12 indexed tables capture incidents, DORA deploys, uptime/SSL, FinOps snapshots, IAM revocations, security blocks, DR drills & change approvals — feeding a weekly automated Executive Digest (WF-11).
4. Inter-workflow chaining: WF-03 detects HTTP/SSL failure -> dispatches directly into WF-01 Incident Management -> attempts auto-remediation -> escalates only if self-healing fails.
5. CI-validated IaC workflows: Every push runs a Python validator checking schema, unique UUIDs, zero dangling edges, full trigger reachability & secret-leak regexes + docker compose config.

Live Architecture & Workflow Explorer:
${LIVE_URL}

Full Source Code, Docker Stack & Docs:
${REPO_URL}

#n8n #SRE #DevOps #SystemDesign #InfrastructureAsCode #Observability #DORA #PostgreSQL #Redis #Docker #OpenSource`,

    short: `12 production-ready n8n workflows.
113 operational nodes.
Every major IT industry operation — automated end to end.

• Incident Auto-Remediation & Global DLQ
• CI/CD Smoke Checks & Auto-Rollback
• Uptime & SSL Expiry Monitoring
• Cloud FinOps Spike Detection
• ITSM KB Auto-Deflection & SLA Triage
• IAM Joiner / Mover / Leaver (<60s revoke)
• DevSecOps CVE, Secret Leak & WAF Blocking
• Backup/DR Drills, ITIL CAB Freeze Gates & CMDB Audits
• Weekly Executive SLA & DORA Digest

Comes with Docker Queue Mode (Postgres + Redis), CI validation, SOC2/ISO27001 docs, Runbooks & an interactive live explorer.

Live Demo Portal: ${LIVE_URL}
GitHub Repo: ${REPO_URL}

#n8n #ITOps #Automation #DevOps #SRE #CyberSecurity #FinOps #OpenSource`,
  };

  const SIM_SCENARIOS = [
    {
      id: "p1-outage",
      title: "P1 Production Outage",
      endpoint: "POST /webhook/itops/incident",
      subtitle: "WF-01 · payments-api 5xx spike",
      steps: [
        { title: "Incident Webhook", detail: "Received alert ALRT-20261231-001 (payments-api, P1)", ms: 18 },
        { title: "Validate & Normalize Alert", detail: "valid=true, sla_ack_minutes=15, fingerprint generated", ms: 24 },
        { title: "Enrich & Route Severity", detail: "priority_tier=CRITICAL, owner=team-payments-sre, auto_remediate=true", ms: 21 },
        { title: "Create Jira Incident (P1/P2)", detail: "Created ITOPS-4821 [P1] payments-api", ms: 310 },
        { title: "Trigger Auto-Remediation", detail: "POST /v1/execute {action: 'restart_service'} -> 200 success", ms: 1420 },
        { title: "Slack Resolved Update", detail: "Posted green confirmation to #itops-incidents (no page needed)", ms: 185 },
        { title: "Log Incident Audit DB", detail: "INSERT INTO itops_incidents -> COMMIT", ms: 42 },
        { title: "Respond 202 Accepted", detail: "HTTP 202 {status: 'accepted', correlation_id: 'INC-...'}", ms: 9 },
      ],
    },
    {
      id: "secret-leak",
      title: "Secret Leak Exposure",
      endpoint: "POST /webhook/itops/security-event",
      subtitle: "WF-07 · Git credential leaked",
      steps: [
        { title: "Security Event Webhook", detail: "event_type=secret_leak, repo=acme/api-gateway", ms: 15 },
        { title: "Compute Risk Score", detail: "risk_score=95/100, patch_sla_days=1 (CRITICAL)", ms: 19 },
        { title: "Route Finding Type", detail: "Matched branch: secret_leak", ms: 8 },
        { title: "Revoke Leaked Secret", detail: "POST vault/v1/revoke -> key invalidated", ms: 380 },
        { title: "Slack SecOps War Room", detail: "Alert posted to #secops-alerts with forensic link", ms: 164 },
        { title: "Log Security Event DB", detail: "INSERT INTO security_events (SOC2 CC7.2 evidence)", ms: 38 },
        { title: "Respond Security Status", detail: "HTTP 200 {status: 'triaged', risk_score: 95}", ms: 7 },
      ],
    },
    {
      id: "iam-leaver",
      title: "Emergency Employee Leaver",
      endpoint: "POST /webhook/itops/iam-lifecycle",
      subtitle: "WF-06 · <60s zero-trust revoke",
      steps: [
        { title: "HR Lifecycle Webhook", detail: "action=leaver, emp=EMP-1093, dept=security", ms: 14 },
        { title: "Compute RBAC Entitlements", detail: "Flagged 5 privileged groups for immediate revocation", ms: 22 },
        { title: "Route JML Action", detail: "Matched branch: leaver", ms: 7 },
        { title: "Revoke SSO & Active Sessions", detail: "POST idp/users/revoke {revoke_tokens: true} -> 200", ms: 490 },
        { title: "Create Asset Retrieval Ticket", detail: "Jira task created: return laptop & YubiKey", ms: 265 },
        { title: "Write IAM Audit Trail", detail: "INSERT INTO iam_audit_log (SOC2 CC6.2)", ms: 35 },
        { title: "Respond IAM Result", detail: "HTTP 200 {status: 'completed', audit_id: 'IAM-...'}", ms: 8 },
      ],
    },
    {
      id: "freeze-block",
      title: "Freeze-Window Blocked Change",
      endpoint: "POST /webhook/itops/change-request",
      subtitle: "WF-09 · ITIL v4 freeze gate",
      steps: [
        { title: "Change Request Webhook", detail: "CHG-2026-884 (type=normal, force_freeze=true)", ms: 12 },
        { title: "Evaluate Risk & Freeze Window", detail: "in_freeze_window=true, decision=DEFERRED_FREEZE", ms: 18 },
        { title: "Route Change Type", detail: "Matched branch: normal", ms: 6 },
        { title: "Blocked by Freeze Window?", detail: "Evaluated TRUE -> halting CAB escalation", ms: 9 },
        { title: "Respond 409 Freeze Deferred", detail: "HTTP 409 {decision: 'DEFERRED_FREEZE'}", ms: 10 },
      ],
    },
    {
      id: "finops-spike",
      title: "Cloud FinOps +39% Spike",
      endpoint: "POST /webhook/itops/finops-anomaly",
      subtitle: "WF-04 · AWS prod-core anomaly",
      steps: [
        { title: "Cost Anomaly Webhook", detail: "baseline=$2,400/day vs actual=$3,340/day", ms: 16 },
        { title: "Analyze Spend & Idle Assets", detail: "delta=+$940 (+39.2%), idle_savings=$635/mo", ms: 29 },
        { title: "Anomaly Threshold Breached?", detail: "TRUE (>=20% or >=$500)", ms: 8 },
        { title: "Create FinOps Jira Ticket", detail: "Opened ITOPS-4829 for EC2/EBS right-sizing", ms: 280 },
        { title: "Slack FinOps Alert", detail: "Notified #finops with idle resource list", ms: 145 },
        { title: "Email Finance Lead", detail: "Sent variance report to finops@example.com", ms: 210 },
        { title: "Persist Cost Snapshot", detail: "INSERT INTO finops_snapshots -> COMMIT", ms: 34 },
      ],
    },
    {
      id: "global-dlq",
      title: "Global Error -> DLQ Capture",
      endpoint: "errorTrigger (Internal)",
      subtitle: "WF-12 · Zero silent failures",
      steps: [
        { title: "Global Error Trigger", detail: "Caught unhandled HTTP 503 inside WF-02", ms: 11 },
        { title: "Classify Error & Build DLQ", detail: "retryable=true (matches /503/), dlq_id=DLQ-...", ms: 17 },
        { title: "Persist to DLQ Table", detail: "INSERT INTO workflow_dlq -> COMMIT", ms: 40 },
        { title: "Transient Retryable Error?", detail: "Evaluated TRUE -> queued for safe replay", ms: 9 },
        { title: "Notify Retry Scheduled", detail: "Posted replay alert to #n8n-failures", ms: 152 },
      ],
    },
  ];

  function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function copyText(text, btn, label) {
    navigator.clipboard.writeText(text).then(() => {
      const prev = btn.textContent;
      btn.textContent = label || "Copied!";
      setTimeout(() => { btn.textContent = prev; }, 1400);
    }).catch(() => {});
  }

  function renderMetrics() {
    const s = state.data.stats;
    document.getElementById("statWorkflows").textContent = s.workflows;
    document.getElementById("statNodes").textContent = s.operationalNodes;
    document.getElementById("statWebhooks").textContent = s.webhooks;
    document.getElementById("statSchedules").textContent = s.schedules;
  }

  function renderDomainChips() {
    const domains = ["All", ...Array.from(new Set(state.data.workflows.map((w) => w.domain)))];
    const el = document.getElementById("domainChips");
    el.innerHTML = domains
      .map((d) => `<button class="chip ${state.domain === d ? "active" : ""}" data-domain="${esc(d)}" type="button">${esc(d)}</button>`)
      .join("");
    el.querySelectorAll(".chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.domain = btn.dataset.domain;
        renderDomainChips();
        renderWorkflowGrid();
      });
    });
  }

  function filteredWorkflows() {
    const q = state.search.trim().toLowerCase();
    return state.data.workflows.filter((w) => {
      if (state.domain !== "All" && w.domain !== state.domain) return false;
      if (state.trigger !== "all") {
        const joined = w.triggers.join(" ").toLowerCase();
        if (state.trigger === "webhook" && !joined.includes("webhook")) return false;
        if (state.trigger === "schedule" && !joined.includes("cron") && !joined.includes("every")) return false;
        if (state.trigger === "error" && !joined.includes("error")) return false;
      }
      if (q) {
        const hay = `${w.code} ${w.name} ${w.domain} ${w.description} ${w.tags.join(" ")} ${w.nodes.map((n) => n.name).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderWorkflowGrid() {
    const list = filteredWorkflows();
    const grid = document.getElementById("workflowGrid");
    if (!list.length) {
      grid.innerHTML = `<div style="grid-column:1/-1; padding:32px; text-align:center; color:var(--ink-muted); background:var(--surface); border:1px solid var(--border); border-radius:var(--radius);">No workflows match your current filter.</div>`;
      return;
    }
    grid.innerHTML = list
      .map((w) => {
        const trigLabel = w.triggers[0] || "Trigger";
        return `
          <article class="wf-card ${w.code === state.selectedCode ? "selected" : ""}" data-code="${esc(w.code)}">
            <div class="wf-card-top">
              <span class="wf-code">${esc(w.code)}</span>
              <span class="wf-domain">${esc(w.domain)}</span>
            </div>
            <h3>${esc(w.name.replace(/^\d+\s*-\s*/, ""))}</h3>
            <p>${esc(w.impact)}</p>
            <div class="wf-meta-row">
              <span class="tag tag-trigger">${esc(trigLabel)}</span>
              <span class="tag">${w.nodeCount} nodes</span>
              <span class="tag">${esc(w.compliance[0] || "")}</span>
            </div>
          </article>`;
      })
      .join("");
    grid.querySelectorAll(".wf-card").forEach((card) => {
      card.addEventListener("click", () => {
        state.selectedCode = card.dataset.code;
        state.selectedNodeName = null;
        renderWorkflowGrid();
        renderWorkbench();
        document.getElementById("workbench").scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });
  }

  function getSelectedWorkflow() {
    return state.data.workflows.find((w) => w.code === state.selectedCode) || state.data.workflows[0];
  }

  function renderSvgGraph(wf) {
    const container = document.getElementById("svgGraphContainer");
    const nodeW = 184;
    const nodeH = 56;
    const padX = 50;
    const padY = 48;

    const xs = wf.nodes.map((n) => n.position[0]);
    const ys = wf.nodes.map((n) => n.position[1]);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const maxY = Math.max(...ys);

    // Compact horizontal scaling so large workflows fit nicely while staying readable
    const scaleX = (maxX - minX) > 1700 ? 0.88 : 0.96;
    const scaleY = 0.86;
    const pos = {};
    wf.nodes.forEach((n) => {
      pos[n.name] = {
        x: Math.round((n.position[0] - minX) * scaleX + padX),
        y: Math.round((n.position[1] - minY) * scaleY + padY),
      };
    });

    const width = Math.max(820, Math.round((maxX - minX) * scaleX + nodeW + padX * 2));
    const height = Math.max(330, Math.round((maxY - minY) * scaleY + nodeH + padY * 2));

    const edgesSvg = wf.edges
      .map((e) => {
        const s = pos[e.source];
        const t = pos[e.target];
        if (!s || !t) return "";
        const x1 = s.x + nodeW;
        const y1 = s.y + nodeH / 2;
        const x2 = t.x;
        const y2 = t.y + nodeH / 2;
        const dx = Math.max(36, Math.abs(x2 - x1) * 0.45);
        const path = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
        const stroke = e.branch === 0 ? "#64748b" : e.branch === 1 ? "#b45309" : "#1d4ed8";
        return `<path d="${path}" fill="none" stroke="${stroke}" stroke-width="1.6" stroke-opacity="0.72" marker-end="url(#arrow)" />`;
      })
      .join("");

    const nodesSvg = wf.nodes
      .map((n) => {
        const p = pos[n.name];
        const color = ROLE_COLORS[n.role] || "#334155";
        const label = n.name.length > 24 ? n.name.slice(0, 22) + "…" : n.name;
        const activeCls = state.selectedNodeName === n.name ? "active" : "";
        return `
          <g class="svg-node ${activeCls}" data-node="${esc(n.name)}" transform="translate(${p.x},${p.y})">
            <rect class="body" width="${nodeW}" height="${nodeH}" rx="8" />
            <rect width="${nodeW}" height="4" rx="2" fill="${color}" />
            <text x="12" y="26" font-size="11.5" font-weight="700" fill="#0f172a">${esc(label)}</text>
            <text x="12" y="43" font-size="10" fill="#64748b" font-family="JetBrains Mono, monospace">${esc(n.shortType)} v${esc(n.typeVersion)}</text>
          </g>`;
      })
      .join("");

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Workflow node graph for ${esc(wf.name)}">
        <defs>
          <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,1 L7,4 L0,7 Z" fill="#64748b"></path>
          </marker>
        </defs>
        ${edgesSvg}
        ${nodesSvg}
      </svg>`;

    container.querySelectorAll(".svg-node").forEach((g) => {
      g.addEventListener("click", () => {
        state.selectedNodeName = g.dataset.node;
        renderSvgGraph(wf);
        renderNodeInspector(wf);
      });
    });
  }

  function renderNodeInspector(wf) {
    const el = document.getElementById("nodeInspector");
    const node = wf.nodes.find((n) => n.name === state.selectedNodeName) || wf.nodes[0];
    if (!node) return;
    const creds = node.credentials.length ? node.credentials.join(", ") : "None / Env Vars";
    let codeBlock = "";
    if (node.parameters && node.parameters.jsCode) {
      codeBlock = `<div class="kv-label">JavaScript Logic</div><pre class="mono-box">${esc(node.parameters.jsCode)}</pre>`;
    } else if (node.parameters && node.parameters.query) {
      codeBlock = `<div class="kv-label">SQL Query</div><pre class="mono-box">${esc(node.parameters.query)}</pre>`;
    } else if (node.parameters && node.parameters.url) {
      codeBlock = `<div class="kv-label">HTTP Target</div><pre class="mono-box">${esc((node.parameters.method || "GET") + " " + node.parameters.url)}</pre>`;
    } else if (node.parameters && node.parameters.path) {
      codeBlock = `<div class="kv-label">Webhook Endpoint</div><pre class="mono-box">${esc((node.parameters.httpMethod || "POST") + " /webhook/" + node.parameters.path)}</pre>`;
    }
    el.innerHTML = `
      <div>
        <div class="kv-label">Selected Node</div>
        <h4>${esc(node.name)}</h4>
      </div>
      <div class="kv-list">
        <div><div class="kv-label">n8n Node Type</div><code>${esc(node.type)}</code> (v${esc(node.typeVersion)})</div>
        <div><div class="kv-label">Credentials</div><span>${esc(creds)}</span></div>
        <div><div class="kv-label">Role Notes</div><span style="color:var(--ink-secondary)">${esc(node.notes || "Operational step in workflow pipeline.")}</span></div>
      </div>
      ${codeBlock}
    `;
  }

  function buildCurl(wf) {
    if (!wf.webhooks || !wf.webhooks.length) {
      return `# ${wf.code} is triggered automatically by:\n#   ${wf.triggers.join("\n#   ")}\n# You can also execute it manually inside the n8n editor UI.`;
    }
    const wh = wf.webhooks[0];
    const body = wf.samplePayload ? JSON.stringify(wf.samplePayload, null, 2) : '{"event": "test"}';
    return `curl -X ${wh.method} "http://localhost:5678${wh.path}" \\\n  -H "Content-Type: application/json" \\\n  --data '${body}'`;
  }

  function renderWorkbench() {
    const wf = getSelectedWorkflow();
    document.getElementById("wbCode").textContent = wf.code;
    document.getElementById("wbTitle").textContent = wf.name;
    document.getElementById("wbMeta").textContent = `${wf.domain} · ${wf.sla} · ${wf.nodeCount} nodes · ${wf.edgeCount} connections`;
    document.getElementById("viewGithubBtn").href = wf.githubUrl;

    renderSvgGraph(wf);
    renderNodeInspector(wf);

    document.getElementById("curlCode").textContent = buildCurl(wf);
    document.getElementById("payloadCode").textContent = wf.samplePayload
      ? JSON.stringify(wf.samplePayload, null, 2)
      : "// No inbound webhook payload — triggered via schedule or global errorTrigger.";

    document.getElementById("rawJsonCode").textContent = JSON.stringify(
      {
        name: wf.name,
        nodes: wf.nodes.map((n) => ({ name: n.name, type: n.type, typeVersion: n.typeVersion, position: n.position })),
        connectionsCount: wf.edgeCount,
        settings: { errorWorkflow: wf.errorWorkflow || "self" },
        downloadFullJson: wf.rawJsonUrl,
      },
      null,
      2
    );

    ["graph", "curl", "payload", "raw"].forEach((t) => {
      document.getElementById(`tab-${t}`).hidden = state.activeTab !== t;
    });
    document.querySelectorAll(".tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === state.activeTab);
    });
  }

  function renderArchitecture(mode) {
    const el = document.getElementById("archDiagram");
    if (mode === "logical") {
      el.innerHTML = `
        <svg viewBox="0 0 1040 310" width="100%" style="max-width:1040px; display:block; margin:0 auto;" role="img" aria-label="Logical IT Ops Event Flow">
          <defs>
            <marker id="aa" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,1 L7,4 L0,7 Z" fill="#0f766e"></path></marker>
          </defs>
          <!-- Column 1: Sources -->
          <text x="30" y="28" font-size="11" font-weight="700" fill="#64748b" letter-spacing="1">1. EVENT SOURCES</text>
          <rect x="30" y="44" width="220" height="44" rx="7" fill="#fff" stroke="#cbd5e1"/><text x="44" y="70" font-size="12" font-weight="600" fill="#0f172a">Monitoring (Prometheus / Grafana)</text>
          <rect x="30" y="98" width="220" height="44" rx="7" fill="#fff" stroke="#cbd5e1"/><text x="44" y="124" font-size="12" font-weight="600" fill="#0f172a">CI/CD (GitHub Actions / ArgoCD)</text>
          <rect x="30" y="152" width="220" height="44" rx="7" fill="#fff" stroke="#cbd5e1"/><text x="44" y="178" font-size="12" font-weight="600" fill="#0f172a">HRIS / IdP / ITSM Service Desk</text>
          <rect x="30" y="206" width="220" height="44" rx="7" fill="#fff" stroke="#cbd5e1"/><text x="44" y="232" font-size="12" font-weight="600" fill="#0f172a">SIEM / Scanners / Cloud Billing</text>
          <rect x="30" y="260" width="220" height="38" rx="7" fill="#fff2eb" stroke="#fdba74"/><text x="44" y="284" font-size="12" font-weight="600" fill="#c2410c">Cron Schedules (5m / Daily / Wk)</text>

          <!-- Column 2: n8n Core -->
          <text x="340" y="28" font-size="11" font-weight="700" fill="#0f766e" letter-spacing="1">2. n8n ORCHESTRATION CORE (WF-01 .. WF-12)</text>
          <rect x="340" y="44" width="320" height="190" rx="10" fill="#e6f4f2" stroke="#0f766e" stroke-width="1.5"/>
          <text x="360" y="72" font-size="13" font-weight="800" fill="#0f172a">11 Operational Domain Workflows</text>
          <text x="360" y="96" font-size="11.5" fill="#334155">• WF-01 Incidents · WF-02 CI/CD · WF-03 Uptime/SSL</text>
          <text x="360" y="118" font-size="11.5" fill="#334155">• WF-04 FinOps · WF-05 ITSM · WF-06 IAM JML</text>
          <text x="360" y="140" font-size="11.5" fill="#334155">• WF-07 DevSecOps · WF-08 Backup &amp; DR Drills</text>
          <text x="360" y="162" font-size="11.5" fill="#334155">• WF-09 Change/CAB · WF-10 CMDB · WF-11 Digest</text>
          <rect x="360" y="182" width="280" height="36" rx="6" fill="#fff" stroke="#0f766e"/>
          <text x="374" y="205" font-size="11.5" font-weight="700" fill="#0f766e">HMAC Validation · Risk Scoring · SLA Routing</text>

          <rect x="340" y="248" width="320" height="50" rx="8" fill="#fff1f2" stroke="#fda4af" stroke-width="1.5"/>
          <text x="360" y="271" font-size="12" font-weight="700" fill="#be123c">WF-12 Global Error Handler &amp; DLQ</text>
          <text x="360" y="288" font-size="11" fill="#881337">Zero silent failures · Retry classification · Bug tickets</text>

          <!-- Column 3: Outputs -->
          <text x="750" y="28" font-size="11" font-weight="700" fill="#64748b" letter-spacing="1">3. ACTIONS &amp; AUDIT LEDGER</text>
          <rect x="750" y="44" width="260" height="52" rx="7" fill="#fff" stroke="#cbd5e1"/><text x="766" y="67" font-size="12" font-weight="700" fill="#0f172a">Auto-Remediation / Rollback / WAF</text><text x="766" y="84" font-size="11" fill="#64748b">Self-heal pods, revert deploys, block IPs</text>
          <rect x="750" y="108" width="260" height="52" rx="7" fill="#fff" stroke="#cbd5e1"/><text x="766" y="131" font-size="12" font-weight="700" fill="#0f172a">Jira · PagerDuty · Slack · SMTP</text><text x="766" y="148" font-size="11" fill="#64748b">Escalations, CAB approvals &amp; exec digests</text>
          <rect x="750" y="172" width="260" height="56" rx="7" fill="#111827"/><text x="766" y="196" font-size="12" font-weight="700" fill="#fff">PostgreSQL 16 (12 Audit Tables)</text><text x="766" y="214" font-size="11" fill="#94a3b8">SOC2 · ISO27001 · DORA · MTTR history</text>
          <rect x="750" y="242" width="260" height="56" rx="7" fill="#fff" stroke="#cbd5e1"/><text x="766" y="266" font-size="12" font-weight="700" fill="#0f172a">Dead-Letter Queue Replay</text><text x="766" y="284" font-size="11" fill="#64748b">workflow_dlq + #n8n-failures alerts</text>

          <!-- Arrows -->
          <line x1="250" y1="66" x2="338" y2="90" stroke="#0f766e" stroke-width="1.6" marker-end="url(#aa)"/>
          <line x1="250" y1="120" x2="338" y2="120" stroke="#0f766e" stroke-width="1.6" marker-end="url(#aa)"/>
          <line x1="250" y1="174" x2="338" y2="150" stroke="#0f766e" stroke-width="1.6" marker-end="url(#aa)"/>
          <line x1="250" y1="228" x2="338" y2="180" stroke="#0f766e" stroke-width="1.6" marker-end="url(#aa)"/>
          <line x1="250" y1="278" x2="338" y2="205" stroke="#0f766e" stroke-width="1.6" marker-end="url(#aa)"/>
          <line x1="500" y1="234" x2="500" y2="246" stroke="#be123c" stroke-width="1.6" stroke-dasharray="4,3"/>
          <line x1="660" y1="80" x2="748" y2="70" stroke="#0f766e" stroke-width="1.6" marker-end="url(#aa)"/>
          <line x1="660" y1="134" x2="748" y2="134" stroke="#0f766e" stroke-width="1.6" marker-end="url(#aa)"/>
          <line x1="660" y1="190" x2="748" y2="198" stroke="#0f766e" stroke-width="1.6" marker-end="url(#aa)"/>
          <line x1="660" y1="273" x2="748" y2="270" stroke="#0f766e" stroke-width="1.6" marker-end="url(#aa)"/>
        </svg>`;
    } else {
      el.innerHTML = `
        <svg viewBox="0 0 1040 270" width="100%" style="max-width:1040px; display:block; margin:0 auto;" role="img" aria-label="Docker Compose Queue Mode Topology">
          <defs><marker id="ab" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,1 L7,4 L0,7 Z" fill="#334155"></path></marker></defs>
          <rect x="20" y="95" width="170" height="80" rx="8" fill="#fff" stroke="#cbd5e1"/><text x="36" y="128" font-size="13" font-weight="700" fill="#0f172a">TLS Reverse Proxy</text><text x="36" y="148" font-size="11" fill="#64748b">Caddy / Nginx / ALB</text>
          <rect x="225" y="20" width="790" height="230" rx="12" fill="#f8fafc" stroke="#94a3b8" stroke-dasharray="6,4"/>
          <text x="245" y="44" font-size="11" font-weight="700" fill="#475569" letter-spacing="0.8">PRIVATE DOCKER BRIDGE NETWORK (itops-net)</text>
          <rect x="255" y="95" width="190" height="80" rx="8" fill="#fff2eb" stroke="#ea580c" stroke-width="1.6"/><text x="272" y="126" font-size="13" font-weight="700" fill="#0f172a">n8n-itops-main</text><text x="272" y="146" font-size="11" fill="#9a3412">UI · Webhooks · Cron :5678</text>
          <rect x="495" y="58" width="190" height="68" rx="8" fill="#fff" stroke="#be123c" stroke-width="1.5"/><text x="515" y="88" font-size="13" font-weight="700" fill="#0f172a">Redis 7 (AOF)</text><text x="515" y="108" font-size="11" fill="#64748b">Bull Execution Queue :6379</text>
          <rect x="495" y="150" width="190" height="68" rx="8" fill="#111827"/><text x="515" y="180" font-size="13" font-weight="700" fill="#fff">PostgreSQL 16</text><text x="515" y="200" font-size="11" fill="#94a3b8">State + 12 Audit Tables :5432</text>
          <rect x="745" y="95" width="235" height="80" rx="8" fill="#e6f4f2" stroke="#0f766e" stroke-width="1.6"/><text x="765" y="126" font-size="13" font-weight="700" fill="#0f172a">n8n-itops-worker (×N)</text><text x="765" y="146" font-size="11" fill="#0f766e">Horizontal stateless execution</text>
          <line x1="190" y1="135" x2="253" y2="135" stroke="#334155" stroke-width="1.6" marker-end="url(#ab)"/>
          <line x1="445" y1="115" x2="493" y2="95" stroke="#334155" stroke-width="1.6" marker-end="url(#ab)"/>
          <line x1="445" y1="155" x2="493" y2="180" stroke="#334155" stroke-width="1.6" marker-end="url(#ab)"/>
          <line x1="685" y1="95" x2="743" y2="115" stroke="#334155" stroke-width="1.6" marker-end="url(#ab)"/>
          <line x1="743" y1="155" x2="687" y2="180" stroke="#334155" stroke-width="1.6" marker-end="url(#ab)"/>
        </svg>`;
    }
  }

  function renderSimulator() {
    const listEl = document.getElementById("simScenarios");
    listEl.innerHTML = SIM_SCENARIOS.map(
      (s) => `
      <button class="sim-btn ${s.id === state.simId ? "active" : ""}" data-sim="${esc(s.id)}" type="button">
        <strong>${esc(s.title)}</strong>
        <span>${esc(s.subtitle)}</span>
      </button>`
    ).join("");
    listEl.querySelectorAll(".sim-btn").forEach((b) => {
      b.addEventListener("click", () => {
        if (state.simTimer) clearInterval(state.simTimer);
        state.simId = b.dataset.sim;
        renderSimulator();
      });
    });

    const scen = SIM_SCENARIOS.find((s) => s.id === state.simId);
    document.getElementById("simTitle").textContent = scen.title;
    document.getElementById("simEndpoint").textContent = scen.endpoint;
    document.getElementById("simSteps").innerHTML = scen.steps
      .map(
        (st, idx) => `
        <div class="sim-step" data-step="${idx}">
          <div class="sim-step-num">${idx + 1}</div>
          <div>
            <div class="sim-step-title">${esc(st.title)}</div>
            <div class="sim-step-detail">${esc(st.detail)}</div>
          </div>
          <div class="sim-step-ms">${st.ms} ms</div>
        </div>`
      )
      .join("");
  }

  function runSimulation() {
    if (state.simTimer) clearInterval(state.simTimer);
    const steps = Array.from(document.querySelectorAll("#simSteps .sim-step"));
    steps.forEach((el) => el.classList.remove("done", "running"));
    let i = 0;
    const tick = () => {
      if (i > 0) {
        steps[i - 1].classList.remove("running");
        steps[i - 1].classList.add("done");
      }
      if (i >= steps.length) {
        clearInterval(state.simTimer);
        state.simTimer = null;
        return;
      }
      steps[i].classList.add("running");
      i++;
    };
    tick();
    state.simTimer = setInterval(tick, 420);
  }

  function updateRoi() {
    const inc = Number(document.getElementById("rInc").value);
    const tkt = Number(document.getElementById("rTkt").value);
    const jml = Number(document.getElementById("rJml").value);
    const rel = Number(document.getElementById("rRel").value);
    const rate = Number(document.getElementById("rRate").value);

    document.getElementById("vInc").textContent = inc;
    document.getElementById("vTkt").textContent = tkt;
    document.getElementById("vJml").textContent = jml;
    document.getElementById("vRel").textContent = rel;
    document.getElementById("vRate").textContent = "$" + rate;

    const hours = inc * 0.45 + tkt * 0.35 * 0.25 + jml * 0.75 + rel * 0.3;
    const annual = hours * rate * 12;
    const fte = hours / 160;

    document.getElementById("roiHours").textContent = `${Math.round(hours).toLocaleString()} hrs`;
    document.getElementById("roiAnnual").textContent = `$${Math.round(annual).toLocaleString()}`;
    document.getElementById("roiFte").textContent = `${fte.toFixed(1)} FTE`;
  }

  function renderDocs() {
    document.getElementById("docsGrid").innerHTML = DOCS.map(
      (d) => `
      <a class="doc-link" href="${REPO_URL}/blob/main/docs/${d.file}" target="_blank" rel="noopener">
        <strong>docs/${esc(d.file)}</strong>
        <span>${esc(d.desc)}</span>
      </a>`
    ).join("");
  }

  function initLinkedIn() {
    const textEl = document.getElementById("liText");
    textEl.textContent = LINKEDIN_POSTS.flagship;
    document.querySelectorAll("#liTabs .chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#liTabs .chip").forEach((c) => c.classList.remove("active"));
        btn.classList.add("active");
        textEl.textContent = LINKEDIN_POSTS[btn.dataset.li];
      });
    });
    document.getElementById("copyLiBtn").addEventListener("click", (e) => {
      copyText(textEl.textContent, e.currentTarget, "Copied Post!");
    });
  }

  function wireStaticEvents() {
    document.getElementById("copyQuickstartBtn").addEventListener("click", (e) => {
      copyText(document.getElementById("quickstartCode").textContent, e.currentTarget);
    });
    document.getElementById("copyCurlBtn").addEventListener("click", (e) => {
      copyText(document.getElementById("curlCode").textContent, e.currentTarget, "Copied!");
    });
    document.getElementById("downloadJsonBtn").addEventListener("click", () => {
      const wf = getSelectedWorkflow();
      fetch(wf.rawJsonUrl)
        .then((r) => r.text())
        .then((txt) => {
          const blob = new Blob([txt], { type: "application/json" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = wf.filename;
          a.click();
          URL.revokeObjectURL(a.href);
        })
        .catch(() => window.open(wf.rawJsonUrl, "_blank"));
    });
    document.getElementById("triggerFilter").addEventListener("change", (e) => {
      state.trigger = e.target.value;
      renderWorkflowGrid();
    });
    document.getElementById("searchInput").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderWorkflowGrid();
    });
    document.querySelectorAll(".tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.dataset.tab;
        renderWorkbench();
      });
    });
    document.querySelectorAll("[data-arch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-arch]").forEach((c) => c.classList.remove("active"));
        btn.classList.add("active");
        renderArchitecture(btn.dataset.arch);
      });
    });
    document.getElementById("runSimBtn").addEventListener("click", runSimulation);
    ["rInc", "rTkt", "rJml", "rRel", "rRate"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateRoi);
    });
  }

  async function boot() {
    wireStaticEvents();
    renderArchitecture("logical");
    renderSimulator();
    updateRoi();
    renderDocs();
    initLinkedIn();

    const res = await fetch("data/workflows.json");
    state.data = await res.json();
    renderMetrics();
    renderDomainChips();
    renderWorkflowGrid();
    renderWorkbench();
  }

  boot().catch((err) => {
    console.error("Failed to initialize portal:", err);
  });
})();
