#!/usr/bin/env bash
set -euo pipefail

# Imports all n8n workflow JSON files from ./workflows into the running n8n container.
CONTAINER="${N8N_CONTAINER:-n8n-itops-main}"

if ! docker ps --format '{{.Names}}' | grep -qx "${CONTAINER}"; then
  echo "Container '${CONTAINER}' is not running. Start it with 'make up' first." >&2
  exit 1
fi

echo "Importing workflows into ${CONTAINER}..."
for file in workflows/*.json; do
  echo "  -> Importing ${file}"
  docker exec "${CONTAINER}" n8n import:workflow --input="/opt/${file}"
done

echo "Done! Open http://localhost:5678 to bind credentials and activate workflows."
