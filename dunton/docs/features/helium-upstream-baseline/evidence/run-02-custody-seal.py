#!/usr/bin/env python3
"""Write the portable Run 02 custody manifest for a materialized evidence root."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path, PurePosixPath
import stat
import sys


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def custody_files(root: Path) -> list[Path] | None:
    try:
        if stat.S_ISLNK(root.lstat().st_mode):
            return None
    except OSError:
        return None
    files: list[Path] = []
    pending = [root]
    while pending:
        current = pending.pop()
        try:
            mode = current.lstat().st_mode
        except OSError:
            return None
        if stat.S_ISLNK(mode):
            return None
        if stat.S_ISDIR(mode):
            try:
                pending.extend(current.iterdir())
            except OSError:
                return None
        elif stat.S_ISREG(mode):
            files.append(current)
        else:
            return None
    return files


def main() -> int:
    if len(sys.argv) != 3:
        print("usage: run-02-custody-seal.py CUSTODY_ROOT PORTABLE_PREFIX", file=sys.stderr)
        return 2
    root = Path(sys.argv[1])
    prefix = PurePosixPath(sys.argv[2])
    files = custody_files(root)
    if files is None or prefix.is_absolute() or ".." in prefix.parts or not prefix.parts:
        print("custody root or portable prefix invalid", file=sys.stderr)
        return 2
    manifest = root / "custody-manifest.json"
    entries = [
        {
            "path": (prefix / target.relative_to(root).as_posix()).as_posix(),
            "size": target.stat().st_size,
            "sha256": digest(target),
        }
        for target in sorted(files)
        if target != manifest
    ]
    manifest.write_text(json.dumps({"schema_version": 1, "entries": entries}, indent=2) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
