#!/usr/bin/env python3
"""Create a deterministic-ish .duntonproject ZIP from a DPPS directory."""

from __future__ import annotations

import argparse
import hashlib
import json
import uuid
import zipfile
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath

EXCLUDE_PREFIXES = (".dunton/cache/", ".dunton/local/")


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            h.update(chunk)
    return "sha256:" + h.hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("project", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--mode", choices=["thin", "standard", "archive"], default="standard")
    args = parser.parse_args()

    project = args.project.resolve()
    manifest_path = project / ".dunton" / "project.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

    files: list[tuple[str, Path]] = []
    excluded: list[str] = []
    for path in sorted(p for p in project.rglob("*") if p.is_file()):
        rel = path.relative_to(project).as_posix()
        if rel == ".dunton/export-manifest.json":
            continue
        if rel.startswith(EXCLUDE_PREFIXES):
            excluded.append(rel)
            continue
        if args.mode == "thin" and (rel.startswith("artifacts/") or rel.startswith("sources/") or "/artifacts/" in rel):
            excluded.append(rel)
            continue
        files.append((rel, path))

    export_manifest = {
        "schema_version": "0.1",
        "export_id": str(uuid.uuid4()),
        "project_id": manifest["project_id"],
        "mode": args.mode,
        "created_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "included_paths": [rel for rel, _ in files] + [".dunton/export-manifest.json"],
        "excluded_paths": excluded,
        "hashes": {rel: sha256(path) for rel, path in files},
        "required_roots": [],
        "redactions": [],
        "extensions": {},
    }
    export_bytes = (json.dumps(export_manifest, indent=2, ensure_ascii=False) + "\n").encode("utf-8")

    args.output.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(args.output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for rel, path in files:
            info = zipfile.ZipInfo(PurePosixPath(rel).as_posix())
            info.date_time = (1980, 1, 1, 0, 0, 0)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, path.read_bytes())
        info = zipfile.ZipInfo(".dunton/export-manifest.json")
        info.date_time = (1980, 1, 1, 0, 0, 0)
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o100644 << 16
        archive.writestr(info, export_bytes)

    print(args.output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
