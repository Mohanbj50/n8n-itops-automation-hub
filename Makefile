.PHONY: up down logs validate import test-webhooks catalog

up:
	@if [ ! -f .env ]; then cp .env.example .env && echo "Created .env from .env.example — please review secrets!"; fi
	docker compose up -d

down:
	docker compose down

logs:
	docker compose logs -f n8n n8n-worker

validate:
	python3 scripts/validate_workflows.py

catalog:
	python3 scripts/generate_catalog_data.py

import:
	bash scripts/import_workflows.sh

test-webhooks:
	bash scripts/test_webhooks.sh
