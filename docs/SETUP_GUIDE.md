# Setup & Deployment Guide

Step-by-step instructions to deploy, configure credentials, import workflows, and verify the **n8n IT Operations Automation Hub**.

---

## Prerequisites

- **Docker Engine** 24+ and **Docker Compose** v2+
- **Python 3.10+** (for local validation scripts)
- **Git** & `curl`
- Optional for production integrations: Slack Bot Token, Jira Cloud API Token, SMTP relay credentials, PagerDuty Events v2 routing key

---

## Option A: Local / Dev Server (Docker Queue Mode)

### 1. Clone & configure `.env`
```bash
git clone https://github.com/Mohanbj50/n8n-itops-automation-hub.git
cd n8n-itops-automation-hub
cp .env.example .env
```

Generate strong secrets before booting:
```bash
openssl rand -hex 32   # use for N8N_ENCRYPTION_KEY
openssl rand -base64 24 # use for POSTGRES_PASSWORD
openssl rand -hex 24   # use for ITOPS_WEBHOOK_HMAC_SECRET
```

### 2. Boot the stack
```bash
make up
docker compose ps
```
Wait until `n8n-itops-postgres` and `n8n-itops-redis` report `healthy`.

### 3. Batch-import all 12 workflows
```bash
make import
```
Alternatively, import any individual JSON from `workflows/` via the n8n UI: **Workflows → Add Workflow → Menu (⋯) → Import from File**.

### 4. Bind Credentials inside n8n
All workflow JSONs reference clean placeholder credential IDs:

| Credential Placeholder | n8n Credential Type | Required Scopes / Info |
| :--- | :--- | :--- |
| `ITOps Postgres Audit DB` | Postgres | Host `postgres`, Port `5432`, DB `n8n_itops`, User/Pass from `.env` |
| `ITOps Slack Bot` | Slack API | Bot Token (`chat:write`, `channels:read`) |
| `ITOps Jira Cloud` | Jira Software Cloud API | Email, Site URL, API Token |
| `Corporate SMTP Relay` | SMTP | Host, Port (587/465), User, Password, TLS |

### 5. Activate Workflows (Exact Order)
1. Activate **WF-12 (`Global Error Handler & DLQ`)** first.
2. Open each of **WF-01..WF-11** → Settings → confirm **Error Workflow** points to **12 - Global Error Handler & DLQ**.
3. Toggle **Active** on the workflows you want enabled.

### 6. Run End-to-End Webhook Tests
```bash
make test-webhooks
```
Inspect executions in n8n UI (**Executions** tab) and confirm audit rows in Postgres:
```bash
docker exec -it n8n-itops-postgres psql -U n8n_admin -d n8n_itops -c "\dt"
```

---

## Option B: Production VPS with TLS (Caddy / Nginx)

1. Point DNS (e.g., `automation.yourcompany.com`) to your server IP.
2. Update `.env`:
   ```env
   N8N_HOST=automation.yourcompany.com
   N8N_PROTOCOL=https
   WEBHOOK_URL=https://automation.yourcompany.com/
   N8N_EDITOR_BASE_URL=https://automation.yourcompany.com/
   ```
3. Place a reverse proxy in front of port `5678` (never expose Postgres `5432` or Redis `6379` publicly).
4. Restrict `/editor` / UI paths to corporate VPN or SSO while keeping `/webhook/*` reachable by monitoring/CI sources with HMAC signature verification.

### Sample Caddyfile
```caddy
automation.yourcompany.com {
    reverse_proxy localhost:5678 {
        flush_interval -1
    }
}
```

---

## Option C: n8n Cloud

1. Create a workspace on [n8n Cloud](https://n8n.io/cloud/).
2. Import each JSON from `workflows/` via the UI.
3. Configure the 4 credentials (swap Postgres host to your managed PostgreSQL instance or Supabase/Neon).
4. Update downstream URLs using n8n Cloud **Variables** or **Environments**.

---

## Scaling Workers

To handle heavy webhook bursts (e.g., alert storms):
```bash
docker compose up -d --scale n8n-worker=3
```
All workers share the exact same `N8N_ENCRYPTION_KEY`, Redis queue, and PostgreSQL database.
