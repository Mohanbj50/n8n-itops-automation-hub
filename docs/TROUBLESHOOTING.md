# Troubleshooting Guide

Common operational issues and exact recovery steps.

---

### 1. Webhook returns `404 Not Found`
- **Cause:** Workflow is not activated, or calling `/webhook-test/` instead of `/webhook/`.
- **Fix:** Confirm the workflow toggle is **Active** in n8n UI. For production calls use `/webhook/<path>`; `/webhook-test/<path>` only works once while listening in editor mode.

### 2. Jobs stay stuck in Queue Mode (`Waiting`)
- **Cause:** `n8n-worker` crashed, stopped, or cannot connect to Redis/Postgres.
- **Fix:**
  ```bash
  docker compose ps
  docker compose logs --tail=100 n8n-worker redis
  docker compose restart n8n-worker
  ```
- Confirm `N8N_ENCRYPTION_KEY` is **identical** on both `n8n` and `n8n-worker`.

### 3. Postgres table `does not exist` on first run
- **Cause:** `postgres_data` volume already existed before `db/init.sql` was mounted (`docker-entrypoint-initdb.d` only runs on empty volumes).
- **Fix:** Run the schema manually against the running DB:
  ```bash
  docker exec -i n8n-itops-postgres psql -U n8n_admin -d n8n_itops < db/init.sql
  ```

### 4. Expression error `Referenced node is unexecuted`
- **Cause:** A downstream merge node references an upstream branch node that did not run on that execution path (e.g., referencing P1 node during a P3 execution).
- **Fix:** Reference shared normalization nodes that always execute (e.g., `$('Enrich & Route Severity').item.json`), which all 12 workflows in this repo follow.

### 5. Jira / Slack / SMTP node fails during local testing
- **Cause:** Placeholder credentials haven't been replaced yet.
- **Fix:** Side-effect nodes carry `onError: continueRegularOutput` so webhook tests and audit logs still complete cleanly during initial evaluation. Bind real credentials in **n8n → Credentials** when ready.

### 6. `make validate` fails with unreachable node or dangling connection
- **Fix:** Inspect the reported node name in `workflows/*.json`, verify its name matches exact spelling inside `connections`, and ensure it is reachable from at least one trigger node.
