#!/usr/bin/env python3
"""Deep validator for n8n workflow JSON files in workflows/.

Checks:
- Valid JSON syntax and UTF-8 encoding
- Required top-level n8n workflow keys (name, nodes, connections, settings)
- Unique node IDs and unique node names per workflow
- Valid node type format & typeVersion presence
- Valid connection source/target references (no dangling edges)
- Every non-sticky operational node is reachable or is a trigger
- Basic secret leak scan (no real tokens/private keys committed)
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WF_DIR = ROOT / "workflows"

SECRET_PATTERNS = [
    (re.compile(r"xox[baprs]-[0-9A-Za-z-]{10,}"), "Slack token"),
    (re.compile(r"ghp_[0-9A-Za-z]{30,}"), "GitHub PAT"),
    (re.compile(r"AKIA[0-9A-Z]{16}"), "AWS Access Key"),
    (re.compile(r"-----BEGIN (RSA|EC|OPENSSH|PRIVATE) KEY-----"), "Private key"),
]


def validate_file(path: Path) -> tuple[list[str], int]:
    errors: list[str] = []
    raw = path.read_text(encoding="utf-8")

    for pat, label in SECRET_PATTERNS:
        if pat.search(raw):
            errors.append(f"Potential secret detected ({label})")

    try:
        wf = json.loads(raw)
    except json.JSONDecodeError as exc:
        return [f"Invalid JSON: {exc}"], 0

    for key in ("name", "nodes", "connections", "settings"):
        if key not in wf:
            errors.append(f"Missing top-level key '{key}'")

    nodes = wf.get("nodes", [])
    connections = wf.get("connections", {})

    seen_ids: set[str] = set()
    seen_names: set[str] = set()
    op_nodes: list[str] = []
    triggers: list[str] = []

    for node in nodes:
        nid = node.get("id")
        nname = node.get("name")
        ntype = node.get("type", "")
        tver = node.get("typeVersion")

        if not nid or not nname or not ntype or tver is None:
            errors.append(f"Node missing required field (id/name/type/typeVersion): {node}")
            continue
        if nid in seen_ids:
            errors.append(f"Duplicate node id: {nid}")
        if nname in seen_names:
            errors.append(f"Duplicate node name: {nname}")
        seen_ids.add(nid)
        seen_names.add(nname)

        if ntype != "n8n-nodes-base.stickyNote":
            op_nodes.append(nname)
            if "respond" not in ntype.lower() and any(k in ntype.lower() for k in ("webhook", "trigger")):
                triggers.append(nname)
        pos = node.get("position")
        if not (isinstance(pos, list) and len(pos) == 2):
            errors.append(f"Invalid position on node '{nname}'")

    if not triggers:
        errors.append("No trigger node found in workflow")

    # Validate connections & reachability
    adj: dict[str, set[str]] = {n: set() for n in seen_names}
    for src, payload in connections.items():
        if src not in seen_names:
            errors.append(f"Connection source '{src}' does not exist in nodes")
            continue
        for branch in payload.get("main", []):
            for edge in branch:
                tgt = edge.get("node")
                if tgt not in seen_names:
                    errors.append(f"Connection target '{tgt}' from '{src}' does not exist in nodes")
                else:
                    adj[src].add(tgt)

    visited: set[str] = set()
    stack = list(triggers)
    while stack:
        cur = stack.pop()
        if cur in visited:
            continue
        visited.add(cur)
        for nxt in adj.get(cur, ()):
            if nxt not in visited:
                stack.append(nxt)

    unreachable = [n for n in op_nodes if n not in visited]
    if unreachable:
        errors.append(f"Unreachable operational nodes: {unreachable}")

    return errors, len(op_nodes)


def main() -> int:
    files = sorted(WF_DIR.glob("*.json"))
    if not files:
        print("ERROR: No workflow JSON files found in workflows/", file=sys.stderr)
        return 1

    total_errors = 0
    total_nodes = 0
    for f in files:
        errs, count = validate_file(f)
        total_nodes += count
        if errs:
            total_errors += len(errs)
            print(f"[FAIL] {f.name}")
            for e in errs:
                print(f"       - {e}")
        else:
            print(f"[PASS] {f.name} ({count} operational nodes)")

    # Validate sample payloads are valid JSON
    payload_dir = ROOT / "payloads"
    payload_files = sorted(payload_dir.glob("*.json")) if payload_dir.exists() else []
    for pf in payload_files:
        try:
            json.loads(pf.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            total_errors += 1
            print(f"[FAIL] payloads/{pf.name}: {exc}")

    # Validate JSON schemas
    schema_dir = ROOT / "schemas"
    schema_files = sorted(schema_dir.glob("*.json")) if schema_dir.exists() else []
    for sf in schema_files:
        try:
            json.loads(sf.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            total_errors += 1
            print(f"[FAIL] schemas/{sf.name}: {exc}")

    print(f"\nValidated {len(files)} workflows ({total_nodes} nodes), {len(payload_files)} payloads, {len(schema_files)} schemas.")
    if total_errors:
        print(f"FAILED with {total_errors} error(s).", file=sys.stderr)
        return 1
    print("ALL CHECKS PASSED.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
