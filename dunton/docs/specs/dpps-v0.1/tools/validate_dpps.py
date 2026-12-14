#!/usr/bin/env python3
"""Validate DPPS v0.1 examples or an arbitrary Project directory.

This validator checks JSON Schema and several semantic invariants. It is
reference tooling for the draft specification, not a security boundary.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any, Iterable

import yaml
from jsonschema import Draft202012Validator, FormatChecker
from referencing import Registry, Resource

SPEC_ROOT = Path(__file__).resolve().parents[1]
SCHEMA_DIR = SPEC_ROOT / "schemas"

SCHEMA_BY_KIND = {
    "project": "project.schema.json",
    "roots": "roots.schema.json",
    "resource": "resource.schema.json",
    "relationship": "relationship.schema.json",
    "memory": "memory.schema.json",
    "decision": "decision.schema.json",
    "task": "task.schema.json",
    "event": "event.schema.json",
    "run": "run.schema.json",
    "action": "action.schema.json",
    "changes": "changes.schema.json",
    "binding": "binding.schema.json",
    "view": "view.schema.json",
    "automation": "automation.schema.json",
    "export_manifest": "export-manifest.schema.json",
}

ABSOLUTE_PATTERNS = [
    re.compile(r"^/"),
    re.compile(r"^[A-Za-z]:[\\/]"),
    re.compile(r"^\\\\"),
    re.compile(r"^~(?:/|\\)"),
]
SECRET_KEY_RE = re.compile(r"(password|secret|token|api[_-]?key|private[_-]?key|cookie)", re.I)
ALLOWED_SECRET_REF_KEYS = {"secret_ref", "key_hint"}


def load_schemas() -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    by_file: dict[str, dict[str, Any]] = {}
    store: dict[str, dict[str, Any]] = {}
    for path in SCHEMA_DIR.glob("*.schema.json"):
        schema = json.loads(path.read_text(encoding="utf-8"))
        by_file[path.name] = schema
        if "$id" in schema:
            store[schema["$id"]] = schema
    return by_file, store


def validate_record(record: Any, schema: dict[str, Any], store: dict[str, dict[str, Any]], source: str) -> list[str]:
    registry = Registry().with_resources(
        (schema_id, Resource.from_contents(schema_value))
        for schema_id, schema_value in store.items()
    )
    validator = Draft202012Validator(schema, registry=registry, format_checker=FormatChecker())
    errors = sorted(validator.iter_errors(record), key=lambda e: list(e.absolute_path))
    out = []
    for error in errors:
        location = "/".join(str(x) for x in error.absolute_path) or "<root>"
        out.append(f"{source}: {location}: {error.message}")
    return out


def read_ndjson(path: Path) -> Iterable[tuple[int, Any]]:
    for line_no, line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
        if not line.strip():
            continue
        yield line_no, json.loads(line)


def walk_values(value: Any, path: tuple[str, ...] = ()) -> Iterable[tuple[tuple[str, ...], Any]]:
    yield path, value
    if isinstance(value, dict):
        for key, child in value.items():
            yield from walk_values(child, path + (str(key),))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            yield from walk_values(child, path + (str(index),))


def semantic_checks(records: list[tuple[str, Any]], project_id: str) -> list[str]:
    errors: list[str] = []
    ids: dict[tuple[str, str], str] = {}
    root_aliases: set[str] = set()

    entity_id_keys = {
        "resource_id": "resource", "relationship_id": "relationship", "memory_id": "memory",
        "decision_id": "decision", "task_id": "task", "event_id": "event",
        "action_id": "action", "binding_id": "binding", "view_id": "view", "automation_id": "automation",
        "root_id": "root",
    }

    for source, record in records:
        if isinstance(record, dict) and "project_id" in record and record["project_id"] != project_id:
            errors.append(f"{source}: project_id does not match .dunton/project.json")

        for current_path, value in walk_values(record):
            key = current_path[-1] if current_path else ""
            if isinstance(value, str):
                if key in {"relative_path", "managed_path", "snapshot_path", "result_path", "changes_path", "patch_path", "preview_path", "record_path", "constitution_path", "instructions_path", "included_paths", "excluded_paths"}:
                    if any(pattern.search(value) for pattern in ABSOLUTE_PATTERNS) or ".." in Path(value).parts:
                        errors.append(f"{source}: {'/'.join(current_path)} contains a nonportable path: {value}")
                if key not in ALLOWED_SECRET_REF_KEYS and SECRET_KEY_RE.search(key) and value:
                    errors.append(f"{source}: possible raw secret field at {'/'.join(current_path)}")

        if isinstance(record, dict):
            for key, entity_type in entity_id_keys.items():
                if key in record:
                    entity_id = str(record[key])
                    marker = (entity_type, entity_id)
                    if marker in ids:
                        errors.append(f"{source}: duplicate {entity_type} id {entity_id}; first seen at {ids[marker]}")
                    ids[marker] = source
            if source.endswith("/run.json") and "run_id" in record:
                entity_id = str(record["run_id"])
                marker = ("run", entity_id)
                if marker in ids:
                    errors.append(f"{source}: duplicate run id {entity_id}; first seen at {ids[marker]}")
                ids[marker] = source
            if "roots" in record:
                for root in record["roots"]:
                    alias = root["alias"]
                    if alias in root_aliases:
                        errors.append(f"{source}: duplicate root alias {alias}")
                    root_aliases.add(alias)

    for source, record in records:
        if isinstance(record, dict) and record.get("locator", {}).get("type") == "file":
            alias = record["locator"]["root_alias"]
            if root_aliases and alias not in root_aliases:
                errors.append(f"{source}: file locator references unknown root alias {alias}")

    return errors


def validate_project(project_root: Path, schemas: dict[str, dict[str, Any]], store: dict[str, dict[str, Any]]) -> list[str]:
    errors: list[str] = []
    records: list[tuple[str, Any]] = []

    manifest_path = project_root / ".dunton" / "project.json"
    constitution_path = project_root / "DUNTON.md"
    if not manifest_path.exists():
        return [f"{project_root}: missing .dunton/project.json"]
    if not constitution_path.exists():
        errors.append(f"{project_root}: missing DUNTON.md")

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    errors += validate_record(manifest, schemas[SCHEMA_BY_KIND["project"]], store, str(manifest_path))
    records.append((str(manifest_path), manifest))
    project_id = manifest.get("project_id", "")

    json_files = {
        ".dunton/roots.json": "roots",
        ".dunton/bindings.json": "binding",
        ".dunton/export-manifest.json": "export_manifest",
    }
    for rel, kind in json_files.items():
        path = project_root / rel
        if path.exists():
            record = json.loads(path.read_text(encoding="utf-8"))
            errors += validate_record(record, schemas[SCHEMA_BY_KIND[kind]], store, str(path))
            records.append((str(path), record))

    ndjson_files = {
        ".dunton/resources.ndjson": "resource",
        ".dunton/relationships.ndjson": "relationship",
        ".dunton/memories.ndjson": "memory",
        ".dunton/decisions.ndjson": "decision",
        ".dunton/tasks.ndjson": "task",
        ".dunton/events.ndjson": "event",
    }
    for rel, kind in ndjson_files.items():
        path = project_root / rel
        if path.exists():
            try:
                for line_no, record in read_ndjson(path):
                    source = f"{path}:{line_no}"
                    errors += validate_record(record, schemas[SCHEMA_BY_KIND[kind]], store, source)
                    records.append((source, record))
            except json.JSONDecodeError as exc:
                errors.append(f"{path}:{exc.lineno}: invalid JSON: {exc.msg}")

    automation_path = project_root / ".dunton" / "automations.yaml"
    if automation_path.exists():
        record = yaml.safe_load(automation_path.read_text(encoding="utf-8"))
        errors += validate_record(record, schemas[SCHEMA_BY_KIND["automation"]], store, str(automation_path))
        records.append((str(automation_path), record))

    for view_path in (project_root / ".dunton" / "views").glob("*.json") if (project_root / ".dunton" / "views").exists() else []:
        record = json.loads(view_path.read_text(encoding="utf-8"))
        errors += validate_record(record, schemas[SCHEMA_BY_KIND["view"]], store, str(view_path))
        records.append((str(view_path), record))

    runs_dir = project_root / ".dunton" / "runs"
    if runs_dir.exists():
        for run_dir in sorted(path for path in runs_dir.iterdir() if path.is_dir()):
            run_path = run_dir / "run.json"
            if run_path.exists():
                record = json.loads(run_path.read_text(encoding="utf-8"))
                errors += validate_record(record, schemas[SCHEMA_BY_KIND["run"]], store, str(run_path))
                records.append((str(run_path), record))
            changes_path = run_dir / "changes.json"
            if changes_path.exists():
                record = json.loads(changes_path.read_text(encoding="utf-8"))
                errors += validate_record(record, schemas[SCHEMA_BY_KIND["changes"]], store, str(changes_path))
                records.append((str(changes_path), record))
            actions_path = run_dir / "actions.jsonl"
            if actions_path.exists():
                for line_no, record in read_ndjson(actions_path):
                    source = f"{actions_path}:{line_no}"
                    errors += validate_record(record, schemas[SCHEMA_BY_KIND["action"]], store, source)
                    records.append((source, record))

    errors += semantic_checks(records, project_id)
    return errors


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("project", nargs="?", type=Path, help="Project directory; defaults to bundled examples")
    args = parser.parse_args()

    schemas, store = load_schemas()
    projects = [args.project.resolve()] if args.project else [
        SPEC_ROOT / "examples" / "minimal",
        SPEC_ROOT / "examples" / "software-product",
    ]

    total_errors: list[str] = []
    for project in projects:
        project_errors = validate_project(project, schemas, store)
        if project_errors:
            total_errors.extend(project_errors)
            print(f"FAIL {project}")
        else:
            print(f"PASS {project}")

    if total_errors:
        print("\nValidation errors:", file=sys.stderr)
        for error in total_errors:
            print(f"- {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
