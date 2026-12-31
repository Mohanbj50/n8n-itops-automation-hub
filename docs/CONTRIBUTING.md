# Contributing Guide

We welcome improvements, new IT Operations workflows, integrations, and documentation updates!

---

## Workflow Standards

1. **File naming:** `<NN>-<kebab-case-domain-action>.json` inside `workflows/` (e.g., `13-kubernetes-pod-autoscaler-ops.json`).
2. **Error handling:** Every new workflow (except WF-12 itself) must set `settings.errorWorkflow` to `"12 - Global Error Handler & DLQ"`.
3. **Zero secrets:** Never commit real tokens, API keys, host IPs, or internal emails. Use `$env.*` or named credential placeholders.
4. **Sticky note header:** Include an overview sticky note documenting trigger, auth, SLA, and linked runbook.
5. **Sample payload:** Add a realistic test JSON inside `payloads/` and update `scripts/test_webhooks.sh`.

## Pull Request Checklist

- [ ] `python3 scripts/validate_workflows.py` passes with zero errors
- [ ] `python3 scripts/generate_catalog_data.py` updated `site/data/workflows.json`
- [ ] `bash -n scripts/*.sh` succeeds
- [ ] Updated `docs/WORKFLOW_CATALOG.md`, `docs/API_WEBHOOK_SPEC.md`, and `README.md` if adding/changing endpoints
- [ ] Tested locally with `make up && make import && make test-webhooks`
