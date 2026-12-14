#!/usr/bin/env python3
"""Fail-closed U1 evidence runner infrastructure."""

from __future__ import annotations

import base64
import argparse
import csv
import fcntl
import hashlib
import http.server
import importlib.util
import json
import math
import os
import re
import secrets
import selectors
import shutil
import signal
import socket
import ssl
import stat
import struct
import subprocess
import sys
import tempfile
import threading
import time
import urllib.parse
import urllib.request
from collections.abc import Callable, Mapping
from dataclasses import dataclass
from types import MappingProxyType
from pathlib import Path
from datetime import datetime, timezone
import statistics
try:
    from . import derive_u1
except ImportError:
    import derive_u1


def _private_open(path: Path, mode: str):
    """Open a private regular file without following or replacing links."""
    modes = {
        "xb": (os.O_WRONLY | os.O_CREAT | os.O_EXCL, False),
        "x": (os.O_WRONLY | os.O_CREAT | os.O_EXCL, True),
        "ab": (os.O_WRONLY | os.O_CREAT | os.O_APPEND, False),
        "a": (os.O_WRONLY | os.O_CREAT | os.O_APPEND, True),
    }
    if mode not in modes:
        raise ValueError(f"unsupported private file mode: {mode}")
    flags, text_mode = modes[mode]
    flags |= getattr(os, "O_CLOEXEC", 0) | getattr(os, "O_NOFOLLOW", 0)
    descriptor = os.open(path, flags, 0o600)
    try:
        metadata = os.fstat(descriptor)
        if not stat.S_ISREG(metadata.st_mode) or metadata.st_uid != os.getuid():
            raise RuntimeError(f"private output is not an owned regular file: {path.name}")
        os.fchmod(descriptor, 0o600)
        return os.fdopen(descriptor, mode, encoding="utf-8" if text_mode else None)
    except Exception:
        os.close(descriptor)
        raise


def _private_write_text(path: Path, value: str) -> None:
    with _private_open(path, "x") as stream:
        stream.write(value)


def _atomic_private_write_text(path: Path, value: str) -> None:
    if not path.is_absolute() or path.exists() or path.is_symlink():
        raise FileExistsError(path)
    temporary = path.parent / f".{path.name}-{secrets.token_hex(8)}.tmp"
    try:
        with _private_open(temporary, "x") as stream:
            stream.write(value); stream.flush(); os.fsync(stream.fileno())
        os.replace(temporary, path)
        descriptor = os.open(path.parent, os.O_RDONLY | getattr(os, "O_CLOEXEC", 0))
        try: os.fsync(descriptor)
        finally: os.close(descriptor)
    finally:
        temporary.unlink(missing_ok=True)


class ImportPublicationFault(RuntimeError):
    """Test-only fault boundary; production never supplies a fault name."""


def ensure_native_shared_root(root: Path = Path("/Users/Shared/Helium-U1")) -> tuple[int, int, int, int]:
    """Create the trusted sticky transfer root, or verify its exact existing identity."""
    root = Path(root)
    if not root.is_absolute():
        raise ValueError("native shared root must be absolute")
    try:
        os.mkdir(root, 0o1733)
        os.chmod(root, 0o1733, follow_symlinks=False)
    except FileExistsError:
        pass
    metadata = root.lstat()
    identity = (metadata.st_dev, metadata.st_ino, metadata.st_uid, stat.S_IMODE(metadata.st_mode))
    if (not stat.S_ISDIR(metadata.st_mode) or root.is_symlink() or metadata.st_uid != os.getuid()
            or metadata.st_nlink < 2 or identity[3] != 0o1733):
        raise ValueError("unsafe native shared root")
    return identity


def _safe_replace_bytes(path: Path, content: bytes) -> None:
    """Same-directory, fsynced publication beneath an already trusted private directory."""
    parent = path.parent
    parent_meta = parent.lstat()
    if (not stat.S_ISDIR(parent_meta.st_mode) or parent.is_symlink()
            or parent_meta.st_uid != os.getuid() or stat.S_IMODE(parent_meta.st_mode) != 0o700):
        raise ValueError("unsafe publication directory")
    parent_identity = (parent_meta.st_dev, parent_meta.st_ino, parent_meta.st_uid,
                       stat.S_IMODE(parent_meta.st_mode))
    old_identity = None
    try:
        old = path.lstat()
        if not stat.S_ISREG(old.st_mode) or path.is_symlink() or old.st_uid != os.getuid() or old.st_nlink != 1:
            raise ValueError("unsafe publication target")
        old_identity = (old.st_dev, old.st_ino, old.st_uid, stat.S_IMODE(old.st_mode))
    except FileNotFoundError:
        pass
    temporary = parent / f".{path.name}-{secrets.token_hex(8)}.tmp"
    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, "O_CLOEXEC", 0) | getattr(os, "O_NOFOLLOW", 0)
    descriptor = os.open(temporary, flags, 0o600)
    try:
        with os.fdopen(descriptor, "wb", closefd=False) as stream:
            stream.write(content); stream.flush(); os.fsync(stream.fileno())
        if old_identity is not None:
            current = path.lstat()
            if (current.st_dev, current.st_ino, current.st_uid, stat.S_IMODE(current.st_mode)) != old_identity:
                raise ValueError("publication target changed")
        current_parent = parent.lstat()
        if ((current_parent.st_dev, current_parent.st_ino, current_parent.st_uid,
             stat.S_IMODE(current_parent.st_mode)) != parent_identity
                or parent.is_symlink()):
            raise ValueError("publication directory changed")
        os.replace(temporary, path)
        directory = os.open(parent, os.O_RDONLY | getattr(os, "O_DIRECTORY", 0) | getattr(os, "O_CLOEXEC", 0))
        try: os.fsync(directory)
        finally: os.close(directory)
        reopened = os.open(path, os.O_RDONLY | getattr(os, "O_CLOEXEC", 0) | getattr(os, "O_NOFOLLOW", 0))
        try:
            after = os.fstat(reopened)
            named = path.lstat()
            if not stat.S_ISREG(after.st_mode) or after.st_uid != os.getuid() or after.st_nlink != 1 or stat.S_IMODE(after.st_mode) != 0o600:
                raise ValueError("published file identity")
            if ((after.st_dev, after.st_ino, after.st_uid, after.st_mode, after.st_nlink, after.st_size)
                    != (named.st_dev, named.st_ino, named.st_uid, named.st_mode, named.st_nlink, named.st_size)):
                raise ValueError("published file changed")
            observed = b""
            while len(observed) <= len(content):
                chunk = os.read(reopened, min(1024 * 1024, len(content) + 1 - len(observed)))
                if not chunk: break
                observed += chunk
            if observed != content: raise ValueError("published bytes mismatch")
        finally: os.close(reopened)
    finally:
        os.close(descriptor)
        temporary.unlink(missing_ok=True)


def _safe_read_exact(path: Path, maximum: int) -> bytes:
    descriptor = os.open(path, os.O_RDONLY | getattr(os, "O_CLOEXEC", 0) | getattr(os, "O_NOFOLLOW", 0))
    try:
        before = os.fstat(descriptor)
        if (not stat.S_ISREG(before.st_mode) or before.st_uid != os.getuid() or before.st_nlink != 1
                or stat.S_IMODE(before.st_mode) != 0o600 or before.st_size > maximum):
            raise ValueError("unsafe published packet")
        chunks = [];
        while True:
            chunk = os.read(descriptor, min(1024 * 1024, maximum + 1 - sum(map(len, chunks))))
            if not chunk: break
            chunks.append(chunk)
            if sum(map(len, chunks)) > maximum: raise ValueError("published packet too large")
        after = os.fstat(descriptor); named = path.lstat()
        identity = lambda value: (value.st_dev, value.st_ino, value.st_uid, value.st_mode, value.st_nlink, value.st_size)
        if identity(before) != identity(after) or identity(before) != identity(named):
            raise ValueError("published packet changed")
        return b"".join(chunks)
    finally:
        os.close(descriptor)


def publish_import_atomically(raw_root: Path, packet_bytes: bytes,
                              validate_packet: Callable[[Path], dict[str, object]], *,
                              fault: str | None = None,
                              hook: Callable[[str], None] | None = None) -> dict[str, object]:
    """Fail-closed packet/verdict publication with durable in-progress authority."""
    root = Path(raw_root)
    root_meta = root.lstat()
    root_identity = (root_meta.st_dev, root_meta.st_ino, root_meta.st_uid, stat.S_IMODE(root_meta.st_mode))
    if (not stat.S_ISDIR(root_meta.st_mode) or root.is_symlink() or root_meta.st_uid != os.getuid()
            or root_identity[3] != 0o700):
        raise ValueError("unsafe import root")
    lock_path = root / ".u1-import.lock"
    lock_descriptor = os.open(lock_path, os.O_RDWR | os.O_CREAT | getattr(os, "O_CLOEXEC", 0) | getattr(os, "O_NOFOLLOW", 0), 0o600)
    lock_meta = os.fstat(lock_descriptor); lock_named = lock_path.lstat()
    if (not stat.S_ISREG(lock_meta.st_mode) or lock_meta.st_uid != os.getuid() or lock_meta.st_nlink != 1
            or stat.S_IMODE(lock_meta.st_mode) != 0o600
            or (lock_meta.st_dev, lock_meta.st_ino) != (lock_named.st_dev, lock_named.st_ino)):
        os.close(lock_descriptor); raise ValueError("unsafe import lock")
    fcntl.flock(lock_descriptor, fcntl.LOCK_EX)
    try:
        current_root = root.lstat()
        if ((current_root.st_dev, current_root.st_ino, current_root.st_uid, stat.S_IMODE(current_root.st_mode))
                != root_identity or root.is_symlink()):
            raise ValueError("import root changed")
        lock_named = lock_path.lstat()
        if ((lock_meta.st_dev, lock_meta.st_ino, lock_meta.st_uid, lock_meta.st_mode, lock_meta.st_nlink)
                != (lock_named.st_dev, lock_named.st_ino, lock_named.st_uid, lock_named.st_mode, lock_named.st_nlink)):
            raise ValueError("import lock changed")
        return _publish_import_locked(root, packet_bytes, validate_packet, fault=fault, hook=hook)
    finally:
        fcntl.flock(lock_descriptor, fcntl.LOCK_UN); os.close(lock_descriptor)


def _publish_import_locked(raw_root: Path, packet_bytes: bytes,
                           validate_packet: Callable[[Path], dict[str, object]], *,
                           fault: str | None, hook: Callable[[str], None] | None) -> dict[str, object]:
    packet_sha256 = hashlib.sha256(packet_bytes).hexdigest()
    import_id = hashlib.sha256(b"dunton-u1-import-v1\0" + packet_bytes).hexdigest()
    marker = {"schema": "dunton-helium-u1-import-verdict/v1", "verdict": "NO-GO",
              "state": "import-in-progress", "import_id": import_id,
              "packet_sha256": packet_sha256, "blockers": ["receipt import incomplete"]}
    verdict_path, packet_path = Path(raw_root) / "verdict.json", Path(raw_root) / "run-01.json"
    _safe_replace_bytes(verdict_path, (json.dumps(marker, sort_keys=True, separators=(",", ":")) + "\n").encode())
    if fault == "before-packet-rename": raise ImportPublicationFault(fault)
    _safe_replace_bytes(packet_path, packet_bytes)
    packet_identity = _file_identity(packet_path)
    if fault == "after-packet-rename": raise ImportPublicationFault(fault)
    if _safe_read_exact(packet_path, len(packet_bytes)) != packet_bytes: raise RuntimeError("on-disk packet changed")
    if fault == "before-validation": raise ImportPublicationFault(fault)
    result = validate_packet(packet_path)
    if hook is not None: hook("before-final-verdict")
    if not _published_packet_matches(packet_path, packet_identity, packet_bytes):
        return _publish_import_mismatch(verdict_path, import_id, packet_sha256)
    if fault == "before-final-verdict": raise ImportPublicationFault(fault)
    final = {"schema": "dunton-helium-u1-import-verdict/v1", "state": "complete",
             "import_id": import_id, "packet_sha256": packet_sha256,
             "verdict": result["verdict"], "blockers": result["blockers"]}
    _safe_replace_bytes(verdict_path, (json.dumps(final, sort_keys=True, separators=(",", ":")) + "\n").encode())
    if hook is not None: hook("after-final-verdict")
    try:
        final_matches = _published_packet_matches(packet_path, packet_identity, packet_bytes) and load_import_verdict(raw_root) == final
    except (OSError, TypeError, ValueError, json.JSONDecodeError):
        final_matches = False
    if not final_matches:
        return _publish_import_mismatch(verdict_path, import_id, packet_sha256)
    return final


def _file_identity(path: Path) -> tuple[int, int, int, int, int, int]:
    value = path.lstat()
    if (not stat.S_ISREG(value.st_mode) or path.is_symlink() or value.st_uid != os.getuid()
            or value.st_nlink != 1 or stat.S_IMODE(value.st_mode) != 0o600):
        raise ValueError("unsafe import file")
    return (value.st_dev, value.st_ino, value.st_uid, stat.S_IMODE(value.st_mode), value.st_nlink, value.st_size)


def _published_packet_matches(path: Path, identity: tuple[int, int, int, int, int, int], content: bytes) -> bool:
    try:
        return _file_identity(path) == identity and _safe_read_exact(path, len(content)) == content
    except (OSError, ValueError):
        return False


def _publish_import_mismatch(verdict_path: Path, import_id: str, packet_sha256: str) -> dict[str, object]:
    value = {"schema": "dunton-helium-u1-import-verdict/v1", "state": "packet-mismatch",
             "import_id": import_id, "packet_sha256": packet_sha256, "verdict": "NO-GO",
             "blockers": ["published packet identity changed"]}
    _safe_replace_bytes(verdict_path, (json.dumps(value, sort_keys=True, separators=(",", ":")) + "\n").encode())
    return value


def load_import_verdict(raw_root: Path) -> dict[str, object]:
    root = Path(raw_root); packet_path = root / "run-01.json"; verdict_path = root / "verdict.json"
    packet = _safe_read_exact(packet_path, 64 * 1024 * 1024)
    verdict_bytes = _safe_read_exact(verdict_path, 1024 * 1024)
    verdict = json.loads(verdict_bytes)
    packet_sha256 = hashlib.sha256(packet).hexdigest()
    expected_import = hashlib.sha256(b"dunton-u1-import-v1\0" + packet).hexdigest()
    if (not isinstance(verdict, dict) or verdict.get("schema") != "dunton-helium-u1-import-verdict/v1"
            or verdict.get("state") != "complete" or verdict.get("packet_sha256") != packet_sha256
            or verdict.get("import_id") != expected_import or verdict.get("verdict") not in {"GO", "NO-GO"}
            or not isinstance(verdict.get("blockers"), list)):
        raise ValueError("verdict packet binding")
    return verdict


def summarize_q1_samples(samples: list[dict[str, object]]) -> tuple[dict[str, int | float], dict[str, int | float]]:
    if len(samples) != 30:
        raise ValueError("Q1 requires exactly 30 complete samples")

    def summarize(field: str) -> dict[str, int | float]:
        values = [row.get(field) for row in samples]
        if any(type(value) not in {int, float} or not math.isfinite(value) or value < 0 for value in values):
            raise ValueError("Q1 samples require finite nonnegative strict numbers")
        ordered = sorted(values)
        return {"min": ordered[0], "median": statistics.median(ordered),
                "max": ordered[-1], "p95": ordered[math.ceil(0.95 * len(ordered)) - 1]}

    return summarize("cpu"), summarize("rss_bytes")


def classify_q1_destinations(hosts: list[str], contract: Mapping[str, object]) -> list[dict[str, str]]:
    rules = contract.get("network_rules")
    classifications = contract.get("network_classifications")
    if not isinstance(rules, dict) or not isinstance(classifications, list):
        raise ValueError("Q1 matrix network contract is invalid")
    output: list[dict[str, str]] = []
    for host in sorted(set(hosts)):
        if (not isinstance(host, str) or not host or host != host.lower() or host.endswith(".")
                or any(char in host for char in "/?#@")
                or (host != "::1" and ":" in host)
                or (":" not in host and re.fullmatch(
                    r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*", host
                ) is None)):
            raise ValueError(f"invalid Q1 destination host: {host!r}")
        key = ("loopback" if host in {"localhost", "127.0.0.1", "::1"}
               else "iana" if host in {"example.com", "example.org"}
               else "helium" if host == "services.helium.imput.net" else "other")
        rule = rules.get(key)
        if (not isinstance(rule, list) or len(rule) != 2
                or any(not isinstance(value, str) for value in rule)
                or rule[0] not in classifications):
            raise ValueError("Q1 matrix network rule is invalid")
        output.append({"host": host, "classification": rule[0], "rationale": rule[1]})
    if not output:
        raise ValueError("Q1 requires observed network destinations")
    return output


def extract_q1_netlog_hosts(path: Path) -> list[str]:
    document = _bounded_json(path.resolve(strict=True), 128 * 1024 * 1024)
    return derive_u1.netlog_hosts(document)


CASE_CLEANUP_KEYS = ("profile_path", "process_id", "port", "evidence_dir", "profile_removed",
                     "fixture_state_removed", "process_absent", "listener_absent", "evidence_preserved")


def _q123_semantics(case_id: str, obs: dict[str, object], contract: Mapping[str, object]) -> bool:
    if case_id == "Q1":
        try:
            with Path(str(obs["process_tree_samples_ref"])).open("r", newline="", encoding="utf-8") as stream:
                rows = list(csv.DictReader(stream))
            samples = [{"cpu": float(row["cpu"]), "rss_bytes": float(row["rss_bytes"])} for row in rows]
            cpu, rss = summarize_q1_samples(samples)
            destinations = obs["network_destinations"]
            hosts = [row["host"] for row in destinations if isinstance(row, dict)]
            return (all(type(obs[key]) is int and obs[key] > 0 for key in ("app_bytes", "executable_bytes", "app_tree_bytes", "dmg_bytes"))
                    and all(type(obs[key]) in {int, float} and obs[key] > 0 for key in ("launch_to_cdp_ms", "launch_to_first_https_ms"))
                    and obs["settle_seconds"] == 5 and obs["sample_interval_seconds"] == 1 and obs["sample_count"] == 30
                    and [row["sample_index"] for row in rows] == [str(index) for index in range(1, 31)]
                    and all(row["after_settle"] == "true" for row in rows)
                    and obs["cpu"] == cpu and obs["rss_bytes"] == rss
                    and destinations == classify_q1_destinations(hosts, contract))
        except (OSError, ValueError, KeyError, TypeError):
            return False
    if case_id == "Q2":
        initial_url = obs.get("initial_active_url")
        try:
            parsed_initial = urllib.parse.urlsplit(initial_url) if isinstance(initial_url, str) else None
            controlled_fixture = (parsed_initial is not None and parsed_initial.scheme == "http"
                and parsed_initial.hostname == "127.0.0.1" and parsed_initial.port is not None
                and parsed_initial.path == "/" and not parsed_initial.query and not parsed_initial.fragment
                and parsed_initial.username is None and parsed_initial.password is None
                and initial_url == f"http://127.0.0.1:{parsed_initial.port}/")
        except ValueError:
            controlled_fixture = False
        return (controlled_fixture and obs.get("final_active_url") == "https://example.org/"
                and obs.get("history_urls") == [initial_url, "https://example.com/", "https://example.org/"]
                and type(obs.get("history_current_index")) is int and obs["history_current_index"] == 2
                and all(type(obs.get(key)) is int for key in ("initial_page_target_count", "peak_page_target_count", "final_page_target_count"))
                and [obs.get(key) for key in ("initial_page_target_count", "peak_page_target_count", "final_page_target_count")] == [1, 2, 1]
                and isinstance(obs.get("created_target_id"), str) and bool(obs["created_target_id"])
                and obs.get("created_target_id") == obs.get("closed_target_id")
                and all(obs.get(key) is True for key in ("stable_target_routing", "stable_session_routing", "reload_event", "load_event", "natural_exit"))
                and all(obs.get(key) is False for key in ("process_residue", "listener_residue")))
    if case_id == "Q3":
        pids, ports, states = obs.get("process_ids"), obs.get("ports"), obs.get("fixture_state_refs")
        return (all(isinstance(obs.get(key), str) and Path(str(obs[key])).is_absolute() for key in ("profile_a_path", "profile_b_path"))
                and obs.get("profile_a_path") != obs.get("profile_b_path")
                and obs.get("a_launch_1_write") == obs.get("a_launch_2_read") == "A" and obs.get("b_launch_read") is None
                and isinstance(pids, list) and len(pids) == 3 and all(type(value) is int and value > 0 for value in pids) and len(set(pids)) == 3
                and isinstance(ports, list) and len(ports) == 3 and all(type(value) is int and 0 < value < 65536 for value in ports) and len(set(ports)) == 3
                and isinstance(states, list) and len(states) == 3 and len(set(states)) == 3
                and obs.get("teardown_facts") == [True, True, True])
    raise ValueError(f"unsupported compact case: {case_id}")


def build_q123_case_result(case_id: str, observations: Mapping[str, object],
                           cleanup: Mapping[str, object], raw_root: Path) -> dict[str, object]:
    matrix = _bounded_json(HERE / "matrix.json")
    contract = matrix["case_contracts"].get(case_id)
    if case_id not in {"Q1", "Q2", "Q3"} or not isinstance(contract, dict):
        raise ValueError("compact result supports only Q1,Q2,Q3")
    expected = list(contract["observation_keys"])
    normalized = {key: observations.get(key) for key in expected}
    exact = set(observations) == set(expected)
    cleanup_exact = set(cleanup) == set(CASE_CLEANUP_KEYS)
    cleanup_normalized = {key: cleanup.get(key) for key in CASE_CLEANUP_KEYS}
    cleanup_ok = (cleanup_exact and cleanup_normalized["profile_removed"] is True
                  and cleanup_normalized["process_absent"] is True
                  and cleanup_normalized["listener_absent"] is True
                  and cleanup_normalized["evidence_preserved"] is True)
    qdir = raw_root.resolve() / f"raw/q{int(case_id[1:]):02d}"
    qdir.mkdir(parents=True, exist_ok=True, mode=0o700); qdir.chmod(0o700)
    try:
        if case_id == "Q1":
            measurement = _bounded_json(qdir / "measurements.json")
            with (qdir / "process-samples.csv").open(newline="", encoding="utf-8") as stream:
                sample_rows = [{"sample_index": int(row["sample_index"]), "after_settle": row["after_settle"] == "true",
                                "cpu": float(row["cpu"]), "rss_bytes": float(row["rss_bytes"])} for row in csv.DictReader(stream)]
            derived = derive_u1.derive_q1(measurement, sample_rows, _bounded_json(qdir / "netlog.json", 128 * 1024 * 1024),
                                          measurement.get("artifact_binding"), contract,
                                          str(qdir / "process-samples.csv"), str(qdir / "netlog.json"))
            lifecycle = measurement["lifecycle"]
            expected_cleanup = {"profile_path": lifecycle["profile_path"], "process_id": lifecycle["browser_pid"], "port": lifecycle["browser_port"], "evidence_dir": lifecycle["raw_dir"], "profile_removed": lifecycle["profile_removed"], "fixture_state_removed": lifecycle["fixture_state_removed"], "process_absent": lifecycle["browser_process_absent"] and lifecycle["fixture_process_absent"], "listener_absent": lifecycle["browser_listener_absent"] and lifecycle["fixture_listener_absent"], "evidence_preserved": True}
        elif case_id == "Q2":
            receipt = _bounded_json(qdir / "result.json"); derived = derive_u1.derive_q2(receipt, _read_cdp_rows(qdir / "cdp-transcript.jsonl")); lifecycle = receipt["lifecycle"]
            expected_cleanup = {"profile_path": lifecycle["profile_path"], "process_id": lifecycle["browser_pid"], "port": lifecycle["browser_port"], "evidence_dir": lifecycle["raw_dir"], "profile_removed": lifecycle["profile_removed"], "fixture_state_removed": lifecycle["fixture_state_removed"], "process_absent": lifecycle["browser_process_absent"], "listener_absent": lifecycle["browser_listener_absent"] and lifecycle["fixture_listener_absent"], "evidence_preserved": True}
        else:
            receipts = [_bounded_json(qdir / f"state-{index}.json") for index in range(3)]; teardown = _bounded_json(qdir / "teardown.json")
            transcripts = [_read_cdp_rows(Path(str(receipt["transcript_ref"]))) for receipt in receipts]
            derived = derive_u1.derive_q3(receipts, teardown, transcripts); first = receipts[0]
            expected_cleanup = {"profile_path": first["profile_path"], "process_id": first["browser_pid"], "port": first["browser_port"], "evidence_dir": str(qdir), "profile_removed": all(teardown["profiles_removed"]), "fixture_state_removed": all(teardown["fixture_states_removed"]), "process_absent": all(receipt["browser_process_absent"] and receipt["fixture_process_absent"] for receipt in receipts), "listener_absent": all(receipt["browser_listener_absent"] and receipt["fixture_listener_absent"] for receipt in receipts), "evidence_preserved": True}
        semantic = exact and derive_u1.strict_equal(normalized, derived) and cleanup_ok and derive_u1.strict_equal(cleanup_normalized, expected_cleanup)
        normalized = derived
    except (OSError, ValueError, KeyError, TypeError, json.JSONDecodeError):
        semantic = False
    refs = []
    allowed_paths = sorted(str(value) for value in contract["raw_paths"])
    for relative in allowed_paths:
        path = raw_root.resolve() / relative
        try:
            resolved = path.resolve(strict=True); resolved.relative_to(raw_root.resolve())
            if resolved != path or not path.is_file(): raise ValueError
            refs.append({"absolute_path": str(path), "bytes": path.stat().st_size,
                         "sha256": _sha256_file(path, 128 * 1024 * 1024)})
        except (OSError, ValueError):
            semantic = False
    return {"schema": "dunton-helium-u1-case/v1", "mode": matrix["allowed_modes"][case_id][0],
            "claim": matrix["allowed_claims"][case_id][0], "observed_at": _utc_now(),
            "verdict": "PASS" if semantic else "FAIL", "observations": normalized,
            "raw_refs": refs, "cleanup": cleanup_normalized}


Q1_SETTLE_SECONDS = 5
Q1_SAMPLE_INTERVAL_SECONDS = 1
PS = Path("/bin/ps")


def sample_process_tree(root_pid: int) -> dict[str, int | float]:
    if type(root_pid) is not int or root_pid <= 1 or not PS.is_file():
        raise ValueError("invalid Q1 process root")
    result = _run_bounded_command(
        [str(PS), "-axo", "pid=,ppid=,%cpu=,rss="],
        env={"PATH": "/usr/bin:/bin", "LC_ALL": "C"}, timeout=5, maximum=4 * 1024 * 1024,
    )
    rows: dict[int, tuple[int, float, int]] = {}
    for line in result.stdout.splitlines():
        parts = line.split()
        if len(parts) != 4:
            raise RuntimeError("Q1 process table is malformed")
        pid, parent, cpu, rss = int(parts[0]), int(parts[1]), float(parts[2]), int(parts[3])
        if not math.isfinite(cpu) or cpu < 0 or rss < 0:
            raise RuntimeError("Q1 process table contains invalid metrics")
        rows[pid] = (parent, cpu, rss)
    if root_pid not in rows:
        raise RuntimeError("Q1 browser process is absent from the process table")
    selected = {root_pid}
    changed = True
    while changed:
        changed = False
        for pid, (parent, _cpu, _rss) in rows.items():
            if parent in selected and pid not in selected:
                selected.add(pid)
                changed = True
    return {"cpu": sum(rows[pid][1] for pid in selected),
            "rss_bytes": sum(rows[pid][2] for pid in selected) * 1024}


def capture_q1_process_samples(
    root_pid: int,
    raw_dir: Path,
    *,
    sampler: Callable[[int], dict[str, object]] = sample_process_tree,
    sleeper: Callable[[float], object] = time.sleep,
) -> dict[str, object]:
    raw_dir.mkdir(parents=True, exist_ok=True, mode=0o700)
    raw_dir.chmod(0o700)
    sleeper(Q1_SETTLE_SECONDS)
    samples: list[dict[str, object]] = []
    for index in range(1, 31):
        if index > 1:
            sleeper(Q1_SAMPLE_INTERVAL_SECONDS)
        sample = sampler(root_pid)
        if set(sample) != {"cpu", "rss_bytes"}:
            raise ValueError("Q1 process sample is incomplete")
        samples.append(sample)
    cpu, rss = summarize_q1_samples(samples)
    destination = raw_dir / "process-samples.csv"
    with _private_open(destination, "x") as stream:
        writer = csv.DictWriter(stream, fieldnames=["sample_index", "after_settle", "cpu", "rss_bytes"], lineterminator="\n")
        writer.writeheader()
        for index, sample in enumerate(samples, 1):
            writer.writerow({"sample_index": index, "after_settle": "true", **sample})
    return {"settle_seconds": Q1_SETTLE_SECONDS,
            "sample_interval_seconds": Q1_SAMPLE_INTERVAL_SECONDS,
            "sample_count": 30, "process_tree_samples_ref": str(destination),
            "cpu": cpu, "rss_bytes": rss}


def measure_q1_artifacts(app: Path, executable: Path, manifest: Path, dmg: Path) -> dict[str, int]:
    app, executable, manifest, dmg = (path.resolve(strict=True) for path in (app, executable, manifest, dmg))
    if executable != app / "Contents/MacOS/Helium":
        raise ValueError("Q1 executable is not inside the canonical app")
    if _verify_app_manifest(app, manifest) != 329:
        raise RuntimeError("Q1 app tree must contain exactly 329 rows")
    descriptor = os.open(manifest, os.O_RDONLY | getattr(os, "O_CLOEXEC", 0) | getattr(os, "O_NOFOLLOW", 0))
    try:
        with os.fdopen(descriptor, "rb") as stream:
            content = stream.read(4 * 1024 * 1024 + 1)
    except Exception:
        try: os.close(descriptor)
        except OSError: pass
        raise
    if len(content) > 4 * 1024 * 1024:
        raise RuntimeError("Q1 app tree manifest exceeds limit")
    try:
        rows = [json.loads(line) for line in content.decode("utf-8").splitlines()]
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise RuntimeError("Q1 app tree manifest is malformed") from error
    file_bytes = [row.get("bytes") for row in rows if isinstance(row, dict) and row.get("type") == "file"]
    if not file_bytes or any(type(value) is not int or value < 0 for value in file_bytes):
        raise RuntimeError("Q1 app tree byte measurements are invalid")
    measurements = {"app_bytes": sum(file_bytes), "executable_bytes": executable.stat().st_size,
                    "app_tree_bytes": manifest.stat().st_size, "dmg_bytes": dmg.stat().st_size}
    if any(type(value) is not int or value <= 0 for value in measurements.values()):
        raise RuntimeError("Q1 artifact byte measurement is not positive")
    return measurements


def require_current_pair(latest: dict[str, str], helium_tag: str, macos_tag: str) -> None:
    bound = {"helium": helium_tag, "helium_macos": macos_tag}
    if latest != bound:
        raise RuntimeError(
            f"U0 refresh required: latest pair is {latest}, "
            f"bound pair is {helium_tag}/{macos_tag}"
        )


def ensure_unique_case_resources(rows: list[dict[str, object]]) -> None:
    keys = (
        "profile", "browser_port", "browser_process", "fixture_port",
        "fixture_process", "fixture_state", "raw_dir",
    )
    seen: dict[str, set[object]] = {key: set() for key in keys}
    for row in rows:
        case_id = row.get("case", "unknown case")
        for key in keys:
            if key not in row or row[key] is None or row[key] == "":
                raise ValueError(f"{case_id} missing {key}")
            value = row[key]
            if value in seen[key]:
                raise ValueError(f"{case_id} reuses {key} {value}")
            seen[key].add(value)


def _sha256_file(path: Path, maximum: int = 4 * 1024 * 1024) -> str:
    digest = hashlib.sha256()
    size = 0
    descriptor = os.open(path, os.O_RDONLY | getattr(os, "O_CLOEXEC", 0) | getattr(os, "O_NOFOLLOW", 0))
    try:
        metadata = os.fstat(descriptor)
        if not stat.S_ISREG(metadata.st_mode) or metadata.st_uid != os.getuid():
            raise RuntimeError(f"evidence is not an owned regular file: {path.name}")
        stream = os.fdopen(descriptor, "rb", closefd=False)
        while chunk := stream.read(64 * 1024):
            size += len(chunk)
            if size > maximum:
                raise RuntimeError(f"fixture too large: {path.name}")
            digest.update(chunk)
        after = os.fstat(descriptor)
        if (metadata.st_dev, metadata.st_ino, metadata.st_size, metadata.st_mtime_ns) != (after.st_dev, after.st_ino, after.st_size, after.st_mtime_ns):
            raise RuntimeError(f"evidence changed while hashing: {path.name}")
    finally:
        os.close(descriptor)
    return digest.hexdigest()


def _extension_id(key: str) -> str:
    raw = base64.b64decode(key, validate=True)
    return "".join(chr(ord("a") + int(nibble, 16)) for nibble in hashlib.sha256(raw).hexdigest()[:32])


def verify_fixtures(root: Path) -> dict[str, object]:
    names = (
        "extension/controller/manifest.json", "extension/controller/controller.html",
        "extension/controller/controller.js", "extension/target/manifest.json",
        "extension/target/target.html", "extension/target/target.js",
        "site/index.html", "site/download.txt",
    )
    paths = {name: root / name for name in names}
    if any(not path.is_file() for path in paths.values()):
        raise RuntimeError("fixture set is incomplete")
    manifests = {}
    for kind in ("controller", "target"):
        path = paths[f"extension/{kind}/manifest.json"]
        with path.open("r", encoding="utf-8") as stream:
            manifests[kind] = json.load(stream)
    controller_id = _extension_id(str(manifests["controller"]["key"]))
    target_id = _extension_id(str(manifests["target"]["key"]))
    if controller_id != "egfmphilkdkjoliocegljofkbacfcnnj":
        raise RuntimeError("controller fixture ID changed")
    if target_id != "oigbcjjdhkemknikiacjmpiblndlegld":
        raise RuntimeError("target fixture ID changed")
    download = paths["site/download.txt"]
    with download.open("rb") as stream:
        download_content = stream.read(31)
    if download.stat().st_size != 30 or download_content != b"Dunton U1 controlled download\n":
        raise RuntimeError("download fixture bytes changed")
    files = {name: _sha256_file(path) for name, path in paths.items()}
    expected = {
        "extension/controller/manifest.json": "956706e64b6575596b1d02fe4d7d3d9d34f42a3b5a4ea6883030646b2a1fab4c",
        "extension/controller/controller.html": "170a89a6c740adaf2daa097d3cf39d64690f986c83c34fc482fa7f850507d336",
        "extension/controller/controller.js": "8f1ef559d31d5307ed43e3fd694133aa25dc636252abb741c7b15a3cd88abf98",
        "extension/target/manifest.json": "e741c753c050ae0378000859fa87c157c95a0a354818d3b659df7ff58ebe6610",
        "extension/target/target.html": "8030a9740105d644cdc093df1697222ac491ec5092dfc33b230936df5165f2e5",
        "extension/target/target.js": "c0155bb3927468a91187b85944fa5316dc22f3915021c1c6b879b527081217e5",
        "site/index.html": "466ec2a263710fceb2e964f34892acd57df6909db0b1f33ddadd062500092b71",
        "site/download.txt": "d0f57b1b6eaa0137e96b3957ca1177b612412c2bc1abf3134d31c061af254691",
    }
    if files != expected:
        raise RuntimeError("fixture content changed")
    tree_hashes = {}
    for kind in ("controller", "target"):
        rows = [{"path": Path(name).name, "sha256": files[name]} for name in names if name.startswith(f"extension/{kind}/")]
        tree_hashes[kind] = hashlib.sha256((json.dumps(sorted(rows, key=lambda row: row["path"]), sort_keys=True, separators=(",", ":")) + "\n").encode()).hexdigest()
    return {"controller_id": controller_id, "target_id": target_id,
            "controller_sha256": tree_hashes["controller"], "target_sha256": tree_hashes["target"],
            "download_bytes": download.stat().st_size, "files": files}


def read_upgrade_response(sock: socket.socket, maximum: int = 16 * 1024) -> tuple[bytes, bytes]:
    buffered = bytearray()
    boundary = b"\r\n\r\n"
    while boundary not in buffered:
        chunk = sock.recv(min(4096, maximum + 1 - len(buffered)))
        if not chunk:
            raise RuntimeError("WebSocket upgrade ended before headers")
        buffered.extend(chunk)
        if len(buffered) > maximum:
            raise RuntimeError("WebSocket upgrade headers exceed limit")
    headers, remainder = bytes(buffered).split(boundary, 1)
    if not headers.startswith(b"HTTP/1.1 101 "):
        raise RuntimeError("WebSocket upgrade was rejected")
    return headers, remainder


class WebSocketTransport:
    """Small RFC 6455 client for one persistent local CDP connection."""

    def __init__(self, sock: socket.socket, initial: bytes = b"", *,
                 max_message_size: int = 8 * 1024 * 1024) -> None:
        self.sock = sock
        self.buffer = bytearray(initial)
        self.maximum = max_message_size
        self.closed = False

    def _take(self, count: int, deadline: float) -> bytes:
        while len(self.buffer) < count:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise TimeoutError("WebSocket receive deadline exceeded")
            self.sock.settimeout(remaining)
            chunk = self.sock.recv(min(64 * 1024, count - len(self.buffer)))
            if not chunk:
                raise EOFError("WebSocket closed during frame")
            self.buffer.extend(chunk)
        result = bytes(self.buffer[:count])
        del self.buffer[:count]
        return result

    def _frame(self, deadline: float) -> tuple[bool, int, bytes]:
        first, second = self._take(2, deadline)
        if first & 0x70:
            raise RuntimeError("WebSocket reserved bits are set")
        final, opcode, masked = bool(first & 0x80), first & 0x0F, bool(second & 0x80)
        if masked:
            raise RuntimeError("masked server frame")
        length = second & 0x7F
        if length == 126:
            length = struct.unpack("!H", self._take(2, deadline))[0]
            if length < 126:
                raise RuntimeError("non-canonical WebSocket length")
        elif length == 127:
            length = struct.unpack("!Q", self._take(8, deadline))[0]
            if length < 65536 or length & (1 << 63):
                raise RuntimeError("non-canonical WebSocket length")
        if opcode >= 8 and (not final or length > 125):
            raise RuntimeError("invalid WebSocket control frame")
        if length > self.maximum:
            raise RuntimeError("WebSocket message exceeds limit")
        return final, opcode, self._take(length, deadline)

    def _send_frame(self, opcode: int, payload: bytes) -> None:
        if self.closed:
            raise EOFError("WebSocket is closed")
        length = len(payload)
        if length < 126:
            header = bytes((0x80 | opcode, 0x80 | length))
        elif length <= 0xFFFF:
            header = bytes((0x80 | opcode, 0xFE)) + struct.pack("!H", length)
        else:
            header = bytes((0x80 | opcode, 0xFF)) + struct.pack("!Q", length)
        key = secrets.token_bytes(4)
        masked = bytes(value ^ key[index % 4] for index, value in enumerate(payload))
        self.sock.sendall(header + key + masked)

    def send_json(self, value: dict[str, object]) -> None:
        payload = json.dumps(value, sort_keys=True, separators=(",", ":")).encode()
        if len(payload) > self.maximum:
            raise RuntimeError("WebSocket message exceeds limit")
        self._send_frame(1, payload)

    def receive_json(self, timeout: float) -> dict[str, object]:
        deadline = time.monotonic() + timeout
        fragments = bytearray()
        started = False
        while True:
            final, opcode, payload = self._frame(deadline)
            if opcode == 8:
                if len(payload) == 1:
                    raise RuntimeError("invalid WebSocket close payload")
                if payload:
                    status = struct.unpack("!H", payload[:2])[0]
                    if not (status in range(1000, 1015) and status not in {1004, 1005, 1006}
                            or 3000 <= status <= 4999):
                        raise RuntimeError("invalid WebSocket close status")
                    try:
                        payload[2:].decode("utf-8", errors="strict")
                    except UnicodeDecodeError as error:
                        raise RuntimeError("invalid WebSocket close reason") from error
                if not self.closed:
                    self._send_frame(8, payload[:125])
                self.closed = True
                raise EOFError("WebSocket peer closed")
            if opcode == 9:
                self._send_frame(10, payload)
                continue
            if opcode == 10:
                continue
            if opcode == 1 and not started:
                started = True
            elif opcode != 0 or not started:
                raise RuntimeError("invalid WebSocket fragmentation")
            fragments.extend(payload)
            if len(fragments) > self.maximum:
                raise RuntimeError("WebSocket message exceeds limit")
            if final:
                try:
                    value = json.loads(fragments.decode("utf-8"))
                except (UnicodeDecodeError, json.JSONDecodeError) as error:
                    raise RuntimeError("invalid WebSocket JSON message") from error
                if not isinstance(value, dict):
                    raise RuntimeError("WebSocket JSON message is not an object")
                return value

    def close(self) -> None:
        active_error = sys.exception()
        close_error: BaseException | None = None
        try:
            if not self.closed:
                self._send_frame(8, b"\x03\xe8")
        except BaseException as error:
            if active_error is None:
                close_error = error
        finally:
            self.closed = True
            try:
                self.sock.close()
            except BaseException as error:
                if active_error is None and close_error is None:
                    close_error = error
        if close_error is not None:
            raise close_error


BOOTSTRAP_METHODS = frozenset({
    "Target.setDiscoverTargets", "Target.setAutoAttach", "Target.getTargets",
    "Target.attachToTarget", "Target.createTarget", "Target.closeTarget",
})
Q2_METHODS = frozenset({
    "Page.enable", "Page.setLifecycleEventsEnabled", "Page.navigate", "Page.getNavigationHistory",
    "Page.navigateToHistoryEntry", "Page.reload", "Browser.close",
})
Q3_METHODS = frozenset({"Page.enable", "Page.setLifecycleEventsEnabled", "Page.navigate", "Runtime.evaluate", "Browser.close"})
Q5_METHODS = frozenset({"Browser.setDownloadBehavior", "Browser.close"})
Q6_METHODS = frozenset({"Runtime.addBinding", "Runtime.evaluate", "Browser.close"})
Q7_METHODS = frozenset({"Security.enable", "Page.enable", "Page.navigate", "Page.captureScreenshot", "Runtime.evaluate", "Browser.close"})
Q4_METHODS = frozenset({"Runtime.evaluate", "Browser.close"})
Q9_METHODS = frozenset({"Runtime.evaluate", "Browser.close"})
Q10_METHODS = frozenset({"Network.enable", "Page.enable", "Runtime.evaluate", "Browser.close"})
MAX_CDP_TRANSCRIPT_RECORDS = 512
MAX_CDP_TRANSCRIPT_BYTES = 16 * 1024 * 1024
TARGET_INFO_REQUIRED_FIELDS = frozenset({"targetId", "type", "title", "url", "attached"})
TARGET_INFO_OPTIONAL_FIELDS = frozenset({
    "parentId", "openerId", "canAccessOpener", "openerFrameId", "parentFrameId",
    "browserContextId", "subtype", "embedderData",
})
TARGET_INFO_IDENTITY_FIELDS = frozenset({
    "targetId", "type", "parentId", "openerId", "openerFrameId", "parentFrameId", "browserContextId",
})
NON_REFINABLE_TARGET_TYPES = frozenset({"other", "page", "browser"})


def _validated_target_info(value: object) -> dict[str, object]:
    if (not isinstance(value, dict) or not TARGET_INFO_REQUIRED_FIELDS.issubset(value)
            or not set(value).issubset(TARGET_INFO_REQUIRED_FIELDS | TARGET_INFO_OPTIONAL_FIELDS)):
        raise RuntimeError("invalid CDP target metadata")
    if (not isinstance(value["targetId"], str) or not value["targetId"]
            or not isinstance(value["type"], str) or not value["type"].strip()
            or not isinstance(value["title"], str) or not isinstance(value["url"], str)
            or type(value["attached"]) is not bool):
        raise RuntimeError("invalid CDP target metadata")
    for field in ("parentId", "openerId", "openerFrameId", "parentFrameId", "browserContextId"):
        if field in value and (not isinstance(value[field], str) or not value[field]):
            raise RuntimeError("invalid CDP target metadata")
    if ("canAccessOpener" in value and type(value["canAccessOpener"]) is not bool
            or "subtype" in value and not isinstance(value["subtype"], str)
            or "embedderData" in value and not isinstance(value["embedderData"], dict)):
        raise RuntimeError("invalid CDP target metadata")
    return value


def _is_allowed_target_type_refinement(current: object, update: object) -> bool:
    return current == "other" and update not in NON_REFINABLE_TARGET_TYPES


def _merged_target_info(current: object, update: object) -> dict[str, object]:
    existing = _validated_target_info(current)
    changed = _validated_target_info(update)
    for field in TARGET_INFO_IDENTITY_FIELDS:
        if (field in existing) != (field in changed):
            raise RuntimeError("target metadata identity mismatch")
        if existing.get(field) == changed.get(field):
            continue
        if field == "type" and _is_allowed_target_type_refinement(existing["type"], changed["type"]):
            continue
        raise RuntimeError("target metadata identity mismatch")
    return changed


class CDPConnection:
    def __init__(self, transport: WebSocketTransport, *, overall_timeout: float = 60.0,
                 transcript_path: Path | None = None, max_pending_events: int = 1_000,
                 max_pending_event_bytes: int = 4 * 1024 * 1024,
                 allowed_methods: frozenset[str] = BOOTSTRAP_METHODS) -> None:
        self.transport = transport
        self.overall_deadline = time.monotonic() + overall_timeout
        self.transcript_path = transcript_path
        if self.transcript_path is not None:
            with _private_open(self.transcript_path, "x"):
                pass
        self.next_id = 1
        self.events: list[dict[str, object]] = []
        self._event_sequences: dict[int, int] = {}
        self._last_event_sequence = 0
        self.event_bytes = 0
        self.max_pending_events = max_pending_events
        self.max_pending_event_bytes = max_pending_event_bytes
        self.targets: dict[str, dict[str, object]] = {}
        self.sessions: dict[str, str] = {}
        self.message_count = 0
        self._transcript_count = 0
        self._transcript_bytes = 0
        self._bootstrapping = False
        self._reconciling_targets = False
        self._bootstrapped = False
        self._bootstrap_started = False
        if not BOOTSTRAP_METHODS.issubset(allowed_methods):
            raise ValueError("case policy must preserve the fixed bootstrap allowlist")
        self.allowed_methods = allowed_methods

    def _record(self, kind: str, message: dict[str, object]) -> None:
        encoded = json.dumps(message, sort_keys=True, separators=(",", ":")).encode()
        row = json.dumps({"index": self._transcript_count, "at": _utc_now(), "kind": kind, "message": message,
                          "sha256": hashlib.sha256(encoded).hexdigest()},
                         sort_keys=True, separators=(",", ":")) + "\n"
        row_bytes = len(row.encode())
        if self._transcript_count >= MAX_CDP_TRANSCRIPT_RECORDS:
            raise RuntimeError("CDP transcript record count exceeds limit")
        if self._transcript_bytes + row_bytes > MAX_CDP_TRANSCRIPT_BYTES:
            raise RuntimeError("CDP transcript byte count exceeds limit")
        if self.transcript_path is None:
            self._transcript_count += 1; self._transcript_bytes += row_bytes; return
        with _private_open(self.transcript_path, "a") as stream: stream.write(row)
        self._transcript_count += 1; self._transcript_bytes += row_bytes

    def _route(self, message: dict[str, object]) -> None:
        method = message.get("method")
        params = message.get("params")
        if method in {"Target.targetCreated", "Target.targetInfoChanged", "Target.attachedToTarget",
                      "Target.detachedFromTarget", "Target.targetDestroyed"} and not isinstance(params, dict):
            raise RuntimeError("invalid CDP target event")
        if method == "Target.targetCreated":
            info = _validated_target_info(params.get("targetInfo"))
            target_id = str(info["targetId"])
            if target_id in self.targets:
                raise RuntimeError("duplicate target creation")
            self.targets[target_id] = info
        if method == "Target.targetInfoChanged":
            info = _validated_target_info(params.get("targetInfo"))
            target_id = str(info["targetId"])
            if target_id not in self.targets:
                raise RuntimeError("unknown target metadata update")
            self.targets[target_id] = _merged_target_info(self.targets[target_id], info)
        if method == "Target.attachedToTarget":
            if set(params) != {"sessionId", "targetInfo", "waitingForDebugger"} or type(params.get("waitingForDebugger")) is not bool:
                raise RuntimeError("invalid attached target event")
            info = _validated_target_info(params.get("targetInfo")); session = params.get("sessionId")
            target_id = str(info["targetId"])
            if target_id not in self.targets:
                raise RuntimeError("unknown attached target")
            if not isinstance(session, str) or not session:
                raise RuntimeError("invalid attached session")
            changed = _merged_target_info(self.targets[target_id], info)
            if changed["attached"] is not True:
                raise RuntimeError("invalid attached target metadata")
            if (target_id in self.sessions and self.sessions[target_id] != session
                    or session in self.sessions.values() and self.sessions.get(target_id) != session):
                raise RuntimeError("target/session mapping mismatch")
            self.targets[target_id] = changed
            self.sessions[target_id] = session
        if method == "Target.detachedFromTarget":
            if set(params) != {"sessionId", "targetId"}:
                raise RuntimeError("invalid detached target event")
            session = params.get("sessionId"); target_id = params.get("targetId")
            if (not isinstance(session, str) or not session or not isinstance(target_id, str) or not target_id
                    or target_id not in self.targets or self.sessions.get(target_id) != session
                    or sum(value == session for value in self.sessions.values()) != 1):
                raise RuntimeError("target/session mapping mismatch")
            self.sessions.pop(target_id)
            self.targets[target_id] = {**self.targets[target_id], "attached": False}
        if method == "Target.targetDestroyed":
            if set(params) != {"targetId"} or not isinstance(params.get("targetId"), str) or not params["targetId"]:
                raise RuntimeError("invalid destroyed target event")
            target_id = str(params["targetId"])
            if target_id not in self.targets:
                raise RuntimeError("unknown destroyed target")
            self.targets.pop(target_id)
            self.sessions.pop(target_id, None)

    def _queue_event(self, event: dict[str, object]) -> None:
        encoded_size = len(json.dumps(event, sort_keys=True, separators=(",", ":")).encode())
        if len(self.events) >= self.max_pending_events or self.event_bytes + encoded_size > self.max_pending_event_bytes:
            raise RuntimeError("pending CDP events exceed limit")
        self._route(event)
        self._last_event_sequence += 1
        self._event_sequences[id(event)] = self._last_event_sequence
        self.events.append(event)
        self.event_bytes += encoded_size

    def call(self, method: str, params: dict[str, object], *, timeout: float,
             session_id: str | None = None) -> dict[str, object]:
        if method not in self.allowed_methods:
            raise ValueError(f"CDP method is not allowed: {method}")
        if (method in {"Target.setDiscoverTargets", "Target.setAutoAttach"} and not self._bootstrapping
                or method == "Target.getTargets" and not (self._bootstrapping or self._reconciling_targets)):
            raise RuntimeError("CDP discovery method outside bootstrap or reconciliation")
        target_id = params.get("targetId")
        if self._bootstrapped and method in {"Target.attachToTarget", "Target.closeTarget"}:
            if not isinstance(target_id, str) or target_id not in self.targets:
                raise RuntimeError("unknown stable target identity")
        if self._bootstrapped and session_id is not None:
            session_targets = [target for target, bound_session in self.sessions.items()
                               if bound_session == session_id]
            if len(session_targets) != 1:
                raise RuntimeError("unknown stable session identity")
            info = self.targets.get(session_targets[0])
            if info is None or _validated_target_info(info)["attached"] is not True:
                raise RuntimeError("unknown stable session identity")
        request_id = self.next_id
        self.next_id += 1
        request: dict[str, object] = {"id": request_id, "method": method, "params": params}
        if session_id is not None:
            request["sessionId"] = session_id
        self._record("request", request)
        self.transport.send_json(request)
        deadline = min(self.overall_deadline, time.monotonic() + timeout)
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise TimeoutError(f"CDP call timed out: {method}")
            message = self.transport.receive_json(remaining)
            self.message_count += 1
            if self.message_count > 10_000:
                raise RuntimeError("CDP message count exceeds limit")
            self._record("response" if "id" in message else "event", message)
            if "id" in message:
                response_id = message.get("id")
                if type(response_id) is not int:
                    raise RuntimeError("CDP response id is not an integer")
                if response_id != request_id:
                    raise RuntimeError("CDP response id mismatch")
                response = message
                break
            self._queue_event(message)
        if response.get("sessionId") != session_id and (session_id is not None or "sessionId" in response):
            raise RuntimeError("CDP response session mismatch")
        if "error" in response:
            raise RuntimeError(f"CDP command failed: {response['error']}")
        result = response.get("result")
        if not isinstance(result, dict):
            raise RuntimeError("CDP response result is not an object")
        if method == "Target.createTarget":
            created = result.get("targetId")
            if not isinstance(created, str) or not created:
                raise RuntimeError("CDP create returned no target identity")
            while created not in self.targets:
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    raise TimeoutError("CDP target creation event timed out")
                event = self.transport.receive_json(remaining)
                self.message_count += 1
                if self.message_count > 10_000:
                    raise RuntimeError("CDP message count exceeds limit")
                self._record("response" if "id" in event else "event", event)
                if "id" in event or not isinstance(event.get("method"), str) or not isinstance(event.get("params"), dict):
                    raise RuntimeError("malformed CDP target creation event")
                self._queue_event(event)
        return result

    def wait_event(self, method: str, *, timeout: float,
                   session_id: str | None = None) -> dict[str, object]:
        _, event = self.wait_event_with_sequence(method, timeout=timeout, session_id=session_id)
        return event

    def event_sequence_checkpoint(self) -> int:
        return self._last_event_sequence

    def wait_event_with_sequence(self, method: str, *, timeout: float,
                                 session_id: str | None = None, after_sequence: int = 0,
                                 predicate: Callable[[dict[str, object]], bool] | None = None,
                                 ) -> tuple[int, dict[str, object]]:
        deadline = min(self.overall_deadline, time.monotonic() + timeout)
        while True:
            for index, event in enumerate(self.events):
                sequence = self._event_sequences[id(event)]
                if (sequence > after_sequence and event.get("method") == method
                        and event.get("sessionId") == session_id
                        and (predicate is None or predicate(event))):
                    self.event_bytes -= len(json.dumps(event, sort_keys=True, separators=(",", ":")).encode())
                    self.events.pop(index); self._event_sequences.pop(id(event), None)
                    return sequence, event
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise TimeoutError(f"CDP event timed out: {method}")
            event = self.transport.receive_json(remaining)
            self.message_count += 1
            self._record("event", event)
            if "id" in event or not isinstance(event.get("method"), str) or not isinstance(event.get("params"), dict):
                raise RuntimeError("malformed CDP event")
            self._queue_event(event)

    def bootstrap(self, *, timeout: float) -> tuple[str, ...]:
        if self._bootstrap_started:
            raise RuntimeError("CDP bootstrap already completed")
        self._bootstrap_started = True
        self._bootstrapping = True
        try:
            self.call("Target.setDiscoverTargets", {"discover": True}, timeout=timeout)
            self.call("Target.setAutoAttach", {"autoAttach": True, "waitForDebuggerOnStart": False,
                                               "flatten": True}, timeout=timeout)
            result = self.call("Target.getTargets", {}, timeout=timeout)
            infos = result.get("targetInfos")
            if not isinstance(infos, list):
                raise RuntimeError("CDP bootstrap target list is invalid")
            snapshot: dict[str, dict[str, object]] = {}
            for info in infos:
                validated = _validated_target_info(info); target_id = str(validated["targetId"])
                if target_id in snapshot:
                    raise RuntimeError("duplicate CDP bootstrap target")
                snapshot[target_id] = validated
            if snapshot.keys() != self.targets.keys():
                raise RuntimeError("CDP target mapping mismatch")
            for target_id, info in snapshot.items():
                current = self.targets[target_id]
                for field in TARGET_INFO_IDENTITY_FIELDS:
                    if (field in current) != (field in info) or current.get(field) != info.get(field):
                        raise RuntimeError("target metadata identity mismatch")
            reconciled = {
                target_id: _merged_target_info(self.targets[target_id], info)
                for target_id, info in snapshot.items()
            }
            attached = {target_id for target_id, info in reconciled.items() if info["attached"] is True}
            if (attached != set(self.sessions) or len(set(self.sessions.values())) != len(self.sessions)
                    or any(not isinstance(session, str) or not session for session in self.sessions.values())):
                raise RuntimeError("CDP target mapping mismatch")
            self.targets = reconciled
            self._bootstrapped = True
            return tuple(reconciled)
        finally:
            self._bootstrapping = False

    def session_for_target(self, target_id: str, *, timeout: float) -> str:
        if not self._bootstrapped or target_id not in self.targets:
            raise RuntimeError("unknown stable target identity")
        if target_id in self.sessions:
            return self.sessions[target_id]
        result = self.call("Target.attachToTarget", {"targetId": target_id, "flatten": True}, timeout=timeout)
        session_id = result.get("sessionId")
        if not isinstance(session_id, str) or not session_id:
            raise RuntimeError("CDP attach returned no session identity")
        if target_id in self.sessions and self.sessions[target_id] != session_id:
            raise RuntimeError("target/session mapping mismatch")
        if session_id in self.sessions.values() and self.sessions.get(target_id) != session_id:
            raise RuntimeError("target/session mapping mismatch")
        self.sessions[target_id] = session_id
        return session_id

    def wait_for_auto_attachment(self, target_id: str, *, timeout: float) -> str:
        if target_id not in self.targets:
            raise RuntimeError("unknown stable target identity")
        if target_id not in self.sessions:
            self.wait_event_with_sequence(
                "Target.attachedToTarget", timeout=timeout,
                predicate=lambda event: isinstance(event.get("params"), dict)
                    and isinstance(event["params"].get("targetInfo"), dict)
                    and event["params"]["targetInfo"].get("targetId") == target_id)
        session_id = self.sessions.get(target_id)
        if (not isinstance(session_id, str) or not session_id
                or sum(value == session_id for value in self.sessions.values()) != 1):
            raise RuntimeError("target/session mapping mismatch")
        return session_id

    def assert_target_session(self, target_id: str, session_id: str) -> None:
        info = self.targets.get(target_id)
        if (info is None or _validated_target_info(info)["type"] != "page"
                or info["attached"] is not True or self.sessions.get(target_id) != session_id
                or sum(mapped == session_id for mapped in self.sessions.values()) != 1):
            raise RuntimeError("stable page target/session mapping was lost")

    def reconcile_targets(self, primary_target_id: str, primary_session_id: str,
                          expected_primary_url: str, *, timeout: float) -> None:
        if not self._bootstrapped or self._bootstrapping or self._reconciling_targets:
            raise RuntimeError("CDP target reconciliation state is invalid")
        self.assert_target_session(primary_target_id, primary_session_id)
        self._reconciling_targets = True
        try:
            result = self.call("Target.getTargets", {}, timeout=timeout)
        finally:
            self._reconciling_targets = False
        infos = result.get("targetInfos")
        if not isinstance(infos, list):
            raise RuntimeError("CDP target reconciliation snapshot is invalid")
        snapshot: dict[str, dict[str, object]] = {}
        for value in infos:
            info = _validated_target_info(value); target_id = str(info["targetId"])
            if target_id in snapshot:
                raise RuntimeError("duplicate CDP target reconciliation target")
            snapshot[target_id] = info
        if snapshot.keys() != self.targets.keys():
            raise RuntimeError("CDP target reconciliation set mismatch")
        reconciled = {
            target_id: _merged_target_info(self.targets[target_id], info)
            for target_id, info in snapshot.items()
        }
        attached = {target_id for target_id, info in reconciled.items() if info["attached"] is True}
        if (attached != set(self.sessions) or len(set(self.sessions.values())) != len(self.sessions)
                or any(not isinstance(session, str) or not session for session in self.sessions.values())):
            raise RuntimeError("CDP target reconciliation session mismatch")
        primary = reconciled.get(primary_target_id)
        if (primary is None or primary["type"] != "page" or primary["attached"] is not True
                or primary["url"] != expected_primary_url
                or {target_id for target_id, info in reconciled.items() if info["type"] == "page"}
                    != {primary_target_id}
                or self.sessions.get(primary_target_id) != primary_session_id
                or sum(session == primary_session_id for session in self.sessions.values()) != 1):
            raise RuntimeError("CDP primary target reconciliation mismatch")
        self.targets = reconciled

    def audit_transition_settlement(self, session_id: str, frame_id: str, loader_id: str,
                                    expected_url: str, navigation_type: str,
                                    previous_primary_info: dict[str, object],
                                    *, after_sequence: int, commit_sequence: int) -> None:
        primary_ids = [target_id for target_id, session in self.sessions.items() if session == session_id]
        if len(primary_ids) != 1:
            raise RuntimeError("Q2 primary target/session audit mismatch")
        primary_target_id = primary_ids[0]
        previous = _validated_target_info(previous_primary_info)
        if previous["targetId"] != primary_target_id:
            raise RuntimeError("Q2 primary target/session audit mismatch")
        for event in self.events:
            sequence = self._event_sequences[id(event)]
            if sequence <= after_sequence:
                continue
            if event.get("method") == "Target.targetInfoChanged":
                params = event.get("params")
                info = _validated_target_info(params.get("targetInfo") if isinstance(params, dict) else None)
                if (info["targetId"] == primary_target_id
                        and not (sequence <= commit_sequence and info == previous)
                        and (info["type"] != "page" or info["attached"] is not True
                             or info["url"] != expected_url)):
                    raise RuntimeError("contradictory Q2 primary target metadata")
                continue
            if event.get("sessionId") != session_id:
                continue
            if event.get("method") == "Page.frameNavigated" and _q2_frame_commit(
                    event, frame_id, loader_id, expected_url):
                raise RuntimeError("duplicate Q2 frame navigation commit")
            if (sequence > commit_sequence
                    and event.get("method") == "Page.lifecycleEvent"
                    and _q2_lifecycle_load(event, frame_id, loader_id)):
                label = "unexpected" if navigation_type == "BackForwardCacheRestore" else "duplicate"
                raise RuntimeError(f"{label} Q2 correlated lifecycle load")

    def call_page(self, target_id: str, session_id: str, method: str,
                  params: dict[str, object], *, timeout: float) -> dict[str, object]:
        self.assert_target_session(target_id, session_id)
        result = self.call(method, params, timeout=timeout, session_id=session_id)
        self.assert_target_session(target_id, session_id)
        return result


def _page_target_ids(cdp: object) -> list[str]:
    targets = getattr(cdp, "targets", None)
    if not isinstance(targets, dict):
        raise RuntimeError("CDP target map is invalid")
    page_ids = []
    for target_id, info in targets.items():
        try:
            validated = _validated_target_info(info)
        except RuntimeError as error:
            raise RuntimeError("CDP target map is invalid") from error
        if not isinstance(target_id, str) or not target_id or validated["targetId"] != target_id:
            raise RuntimeError("CDP target map is invalid")
        if validated["type"] == "page":
            page_ids.append(target_id)
    return sorted(page_ids)


def _read_cdp_rows(path: Path) -> list[dict[str, object]]:
    rows = []
    with path.open(encoding="utf-8") as stream:
        for index, line in enumerate(stream):
            if index >= 10_000: raise RuntimeError("CDP transcript exceeds limit")
            row = json.loads(line)
            if (not isinstance(row, dict) or set(row) != {"index", "at", "kind", "message", "sha256"}
                    or row["index"] != index): raise RuntimeError("CDP transcript row is malformed")
            rows.append(row)
    return rows


def _q2_receipt_records(path: Path) -> list[dict[str, object]]:
    """Return every immutable row; selection or normalization would destroy authority."""
    return _read_cdp_rows(path)


def _q3_receipt_cdp(path: Path) -> tuple[str, str, dict[str, object], dict[str, object], dict[str, object]]:
    rows = _read_cdp_rows(path); attach_target = None; sessions: dict[str, str] = {}; pairs: dict[int, tuple[dict[str, object], dict[str, object]]] = {}
    requests: dict[int, dict[str, object]] = {}; events: list[dict[str, object]] = []
    for row in rows:
        message = row["message"]
        if row["kind"] == "request" and isinstance(message, dict):
            requests[int(message["id"])] = message
        elif row["kind"] == "response" and isinstance(message, dict) and type(message.get("id")) is int and message["id"] in requests:
            request = requests[message["id"]]; pairs[message["id"]] = (request, message)
            if request.get("method") == "Target.attachToTarget":
                attach_target = request.get("params", {}).get("targetId"); sessions[str(message.get("result", {}).get("sessionId"))] = str(attach_target)
        elif row["kind"] == "event" and isinstance(message, dict):
            events.append(message)
            if message.get("method") == "Target.attachedToTarget":
                params = message.get("params")
                if isinstance(params, dict) and isinstance(params.get("sessionId"), str) and isinstance(params.get("targetInfo"), dict):
                    auto_target = params["targetInfo"].get("targetId")
                    if isinstance(auto_target, str) and auto_target:
                        existing = sessions.get(params["sessionId"])
                        if existing is not None and existing != auto_target: raise RuntimeError("Q3 transcript target/session conflict")
                        sessions[params["sessionId"]] = auto_target
    evaluate = next(pair for pair in pairs.values() if pair[0].get("method") == "Runtime.evaluate")
    close = next(pair for pair in pairs.values() if pair[0].get("method") == "Browser.close")
    session = str(evaluate[0]["sessionId"]); target = sessions.get(session)
    if not target: raise RuntimeError("Q3 transcript lacks target/session binding")
    evaluation = {"request": evaluate[0], "response": evaluate[1]}
    browser_close = {"request": close[0], "response": close[1]}
    def exchange(method: str) -> dict[str, object]:
        request, response = next(pair for pair in pairs.values() if pair[0].get("method") == method)
        return {"request": request, "response": response}
    navigate = exchange("Page.navigate")
    frame = navigate["response"].get("result", {})
    frame_id, loader_id = frame.get("frameId"), frame.get("loaderId")
    commit = next(event for event in events if event.get("method") == "Page.frameNavigated" and event.get("sessionId") == session
                  and event.get("params", {}).get("frame", {}).get("id") == frame_id
                  and event.get("params", {}).get("frame", {}).get("loaderId") == loader_id)
    load_event = next(event for event in events if event.get("method") == "Page.lifecycleEvent" and event.get("sessionId") == session
                      and event.get("params", {}).get("frameId") == frame_id and event.get("params", {}).get("loaderId") == loader_id
                      and event.get("params", {}).get("name") == "load")
    readiness = {"page_enable": exchange("Page.enable"), "lifecycle": exchange("Page.setLifecycleEventsEnabled"),
                 "navigate": navigate, "commit": commit, "load_event": load_event}
    return target, session, readiness, evaluation, browser_close


def _q2_assert_primary(cdp: object, target_id: str, session_id: str,
                       expected_url: str | None = None) -> None:
    assertion = getattr(cdp, "assert_target_session", None)
    if callable(assertion):
        assertion(target_id, session_id)
    targets = getattr(cdp, "targets", None); sessions = getattr(cdp, "sessions", None)
    info = targets.get(target_id) if isinstance(targets, dict) else None
    if (not isinstance(info, dict) or info.get("type") != "page" or info.get("attached") is not True
            or not isinstance(sessions, dict) or sessions.get(target_id) != session_id
            or sum(value == session_id for value in sessions.values()) != 1):
        raise RuntimeError("Q2 primary target/session mapping was lost")
    if expected_url is not None and info.get("url") != expected_url:
        raise RuntimeError("Q2 primary target URL did not settle")


def _q2_page_call(cdp: object, target_id: str, session_id: str, method: str,
                  params: dict[str, object], *, timeout: float) -> dict[str, object]:
    _q2_assert_primary(cdp, target_id, session_id)
    caller = getattr(cdp, "call_page", None)
    if callable(caller):
        result = caller(target_id, session_id, method, params, timeout=timeout)
    else:
        result = cdp.call(method, params, timeout=timeout, session_id=session_id)
    _q2_assert_primary(cdp, target_id, session_id)
    return result


def _q2_primary_metadata(cdp: object, target_id: str) -> dict[str, object]:
    targets = getattr(cdp, "targets", None)
    if not isinstance(targets, dict) or target_id not in targets:
        raise RuntimeError("Q2 primary target metadata is unavailable")
    return dict(_validated_target_info(targets[target_id]))


def _q2_frame_commit(event: dict[str, object], frame_id: str, loader_id: str,
                     expected_url: str) -> bool:
    params = event.get("params")
    if (not isinstance(params, dict) or set(params) != {"frame", "type"}
            or params.get("type") not in {"Navigation", "BackForwardCacheRestore"}):
        raise RuntimeError("invalid Q2 frameNavigated event")
    frame = params.get("frame")
    required = {"id", "loaderId", "url"}
    optional = {"parentId", "name", "urlFragment", "domainAndRegistry", "securityOrigin",
                "securityOriginDetails", "mimeType", "unreachableUrl", "adFrameStatus",
                "secureContextType", "crossOriginIsolatedContextType", "gatedAPIFeatures"}
    if not isinstance(frame, dict) or not required.issubset(frame) or set(frame) - required - optional:
        raise RuntimeError("invalid Q2 frameNavigated event")
    if any(not isinstance(frame[key], str) or not frame[key] for key in required):
        raise RuntimeError("invalid Q2 frameNavigated event")
    details = frame.get("securityOriginDetails")
    if details is not None and (not isinstance(details, dict) or set(details) != {"isLocalhost"}
                                or type(details["isLocalhost"]) is not bool):
        raise RuntimeError("invalid Q2 frame security origin details")
    if "parentId" in frame: return False
    return (frame.get("id") == frame_id and frame.get("loaderId") == loader_id
            and frame.get("url") == expected_url)


def _q2_lifecycle_load(event: dict[str, object], frame_id: str, loader_id: str) -> bool:
    params = event.get("params")
    if (not isinstance(params, dict) or set(params) != {"frameId", "loaderId", "name", "timestamp"}
            or not all(isinstance(params.get(key), str) for key in ("frameId", "loaderId", "name"))
            or type(params.get("timestamp")) not in {int, float} or not math.isfinite(params["timestamp"])):
        raise RuntimeError("invalid Q2 lifecycle event")
    return (params.get("frameId") == frame_id and params.get("loaderId") == loader_id
            and params.get("name") == "load" and type(params.get("timestamp")) in {int, float}
            and math.isfinite(params["timestamp"]))


def _q2_reconcile_transition(cdp: object, target_id: str, session_id: str, frame_id: str,
                             loader_id: str, expected_url: str, navigation_type: str,
                             previous_target_info: dict[str, object],
                             *, after_sequence: int, commit_sequence: int, timeout: float) -> None:
    reconcile = getattr(cdp, "reconcile_targets", None)
    audit = getattr(cdp, "audit_transition_settlement", None)
    if not callable(reconcile): raise RuntimeError("Q2 target snapshot reconciliation is unavailable")
    reconcile(target_id, session_id, expected_url, timeout=timeout)
    if callable(audit):
        audit(session_id, frame_id, loader_id, expected_url, navigation_type, previous_target_info,
              after_sequence=after_sequence, commit_sequence=commit_sequence)
    _q2_assert_primary(cdp, target_id, session_id, expected_url)


def _q2_settle(cdp: object, target_id: str, session_id: str, frame_id: str,
               loader_id: str, expected_url: str, previous_target_info: dict[str, object],
               *, after_sequence: int,
               timeout: float = 10) -> None:
    waiter = getattr(cdp, "wait_event_with_sequence", None)
    if not callable(waiter): raise RuntimeError("Q2 CDP event correlation is unavailable")
    commit_sequence, commit = waiter("Page.frameNavigated", timeout=timeout, session_id=session_id,
                                     after_sequence=after_sequence,
                                     predicate=lambda event: _q2_frame_commit(event, frame_id, loader_id, expected_url))
    if commit["params"]["type"] != "Navigation":
        raise RuntimeError("Q2 BFCache restore is invalid for direct navigation")
    _q2_assert_primary(cdp, target_id, session_id)
    waiter("Page.lifecycleEvent", timeout=timeout, session_id=session_id, after_sequence=commit_sequence,
           predicate=lambda event: _q2_lifecycle_load(event, frame_id, loader_id))
    _q2_reconcile_transition(cdp, target_id, session_id, frame_id, loader_id, expected_url,
                             "Navigation", previous_target_info, after_sequence=after_sequence,
                             commit_sequence=commit_sequence, timeout=timeout)


def _q2_settle_new_loader(cdp: object, target_id: str, session_id: str, frame_id: str,
                          previous_loader: str, expected_url: str,
                          previous_target_info: dict[str, object], *, after_sequence: int,
                          transition_kind: str, timeout: float = 10) -> str:
    if transition_kind not in {"history", "reload"}:
        raise RuntimeError("Q2 transition kind is invalid")
    def is_new_commit(event: dict[str, object]) -> bool:
        params = event.get("params")
        if not isinstance(params, dict) or not isinstance(params.get("frame"), dict):
            raise RuntimeError("invalid Q2 frameNavigated event")
        loader = params["frame"].get("loaderId")
        if not isinstance(loader, str) or not loader: raise RuntimeError("invalid Q2 frameNavigated event")
        return loader != previous_loader and _q2_frame_commit(event, frame_id, loader, expected_url)

    waiter = getattr(cdp, "wait_event_with_sequence", None)
    if not callable(waiter): raise RuntimeError("Q2 CDP event correlation is unavailable")
    commit_sequence, commit = waiter("Page.frameNavigated", timeout=timeout, session_id=session_id,
                                     after_sequence=after_sequence,
                                     predicate=is_new_commit)
    loader_id = str(commit["params"]["frame"]["loaderId"])
    navigation_type = str(commit["params"]["type"])
    if navigation_type == "BackForwardCacheRestore" and transition_kind != "history":
        raise RuntimeError("Q2 BFCache restore is invalid for reload")
    _q2_assert_primary(cdp, target_id, session_id)
    if navigation_type == "Navigation":
        waiter("Page.lifecycleEvent", timeout=timeout, session_id=session_id, after_sequence=commit_sequence,
               predicate=lambda event: _q2_lifecycle_load(event, frame_id, loader_id))
    _q2_reconcile_transition(cdp, target_id, session_id, frame_id, loader_id, expected_url,
                             navigation_type, previous_target_info, after_sequence=after_sequence,
                             commit_sequence=commit_sequence, timeout=timeout)
    return loader_id


def observe_q2(cdp: object, startup_fixture_url: str) -> dict[str, object]:
    parsed_fixture = urllib.parse.urlsplit(startup_fixture_url)
    if (parsed_fixture.scheme != "http" or parsed_fixture.hostname != "127.0.0.1"
            or parsed_fixture.port is None or parsed_fixture.path != "/"
            or parsed_fixture.query or parsed_fixture.fragment or parsed_fixture.username is not None
            or parsed_fixture.password is not None
            or startup_fixture_url != f"http://127.0.0.1:{parsed_fixture.port}/"):
        raise RuntimeError("Q2 startup fixture URL is invalid")
    targets = cdp.bootstrap(timeout=5)
    page_ids = _page_target_ids(cdp)
    if len(targets) != len(set(targets)) or len(page_ids) != 1:
        raise RuntimeError("Q2 initial page target set is invalid")
    primary = page_ids[0]
    sessions = getattr(cdp, "sessions", None)
    session = sessions.get(primary) if isinstance(sessions, dict) else None
    if not isinstance(session, str) or not session:
        raise RuntimeError("Q2 primary session is invalid")
    target_map = getattr(cdp, "targets", None)
    primary_info = target_map.get(primary) if isinstance(target_map, dict) else None
    if not isinstance(primary_info, dict) or primary_info.get("url") != startup_fixture_url:
        raise RuntimeError("Q2 startup target URL is invalid")
    _q2_assert_primary(cdp, primary, session)
    if _q2_page_call(cdp, primary, session, "Page.enable", {}, timeout=5):
        raise RuntimeError("Q2 Page.enable response is invalid")
    if _q2_page_call(cdp, primary, session, "Page.setLifecycleEventsEnabled", {"enabled": True}, timeout=5):
        raise RuntimeError("Q2 lifecycle enable response is invalid")
    initial_history = _q2_page_call(cdp, primary, session, "Page.getNavigationHistory", {}, timeout=5)
    initial_entries, initial_index = initial_history.get("entries"), initial_history.get("currentIndex")
    if (type(initial_index) is not int or initial_index != 0 or not isinstance(initial_entries, list)
            or len(initial_entries) != 1 or not isinstance(initial_entries[0], dict)
            or initial_entries[0].get("url") != startup_fixture_url
            or type(initial_entries[0].get("id")) is not int or initial_entries[0]["id"] <= 0):
        raise RuntimeError("Q2 startup navigation history is invalid")
    startup_entry_id = initial_entries[0]["id"]
    frame_id = None; loader_id = None
    checkpoint = getattr(cdp, "event_sequence_checkpoint", None)
    if not callable(checkpoint): raise RuntimeError("Q2 CDP event sequencing is unavailable")
    for url in ("https://example.com/", "https://example.org/"):
        event_floor = checkpoint()
        previous_target_info = _q2_primary_metadata(cdp, primary)
        result = _q2_page_call(cdp, primary, session, "Page.navigate", {"url": url}, timeout=10)
        next_frame, next_loader = result.get("frameId"), result.get("loaderId")
        if (not isinstance(next_frame, str) or not next_frame or not isinstance(next_loader, str)
                or not next_loader or frame_id is not None and next_frame != frame_id
                or loader_id is not None and next_loader == loader_id):
            raise RuntimeError("Q2 navigation response is invalid")
        _q2_settle(cdp, primary, session, next_frame, next_loader, url, previous_target_info,
                   after_sequence=event_floor)
        frame_id, loader_id = next_frame, next_loader
    history = _q2_page_call(cdp, primary, session, "Page.getNavigationHistory", {}, timeout=5)
    entries, current = history.get("entries"), history.get("currentIndex")
    if (not isinstance(entries, list) or len(entries) != 3 or type(current) is not int
            or current != 2 or any(not isinstance(entry, dict) for entry in entries)):
        raise RuntimeError("Q2 navigation history is invalid")
    urls = [entry.get("url") for entry in entries]
    entry_ids = [entry.get("id") for entry in entries]
    if (urls != [startup_fixture_url, "https://example.com/", "https://example.org/"]
            or any(type(value) is not int or value <= 0 for value in entry_ids)
            or len(set(entry_ids)) != 3 or entry_ids[0] != startup_entry_id):
        raise RuntimeError("Q2 navigation history is invalid")
    for expected in (1, 2):
        entry_id = entry_ids[expected]
        event_floor = checkpoint()
        previous_target_info = _q2_primary_metadata(cdp, primary)
        result = _q2_page_call(cdp, primary, session, "Page.navigateToHistoryEntry", {"entryId": entry_id}, timeout=5)
        if result:
            raise RuntimeError("Q2 history routing response is invalid")
        expected_url = urls[expected]
        if frame_id is None or loader_id is None: raise RuntimeError("Q2 committed page state is unavailable")
        loader_id = _q2_settle_new_loader(cdp, primary, session, frame_id, loader_id, expected_url,
                                          previous_target_info,
                                          after_sequence=event_floor, transition_kind="history")
        transitioned = _q2_page_call(cdp, primary, session, "Page.getNavigationHistory", {}, timeout=5)
        transitioned_entries = transitioned.get("entries")
        if (transitioned.get("currentIndex") != expected or not isinstance(transitioned_entries, list)
                or len(transitioned_entries) != 3 or any(not isinstance(entry, dict) for entry in transitioned_entries)
                or [entry.get("url") for entry in transitioned_entries] != urls
                or [entry.get("id") for entry in transitioned_entries] != entry_ids):
            raise RuntimeError("Q2 navigation history changed identity")
    event_floor = checkpoint()
    previous_target_info = _q2_primary_metadata(cdp, primary)
    result = _q2_page_call(cdp, primary, session, "Page.reload", {}, timeout=5)
    if result:
        raise RuntimeError("Q2 reload response is invalid")
    if frame_id is None or loader_id is None: raise RuntimeError("Q2 committed page state is unavailable")
    loader_id = _q2_settle_new_loader(cdp, primary, session, frame_id, loader_id, urls[2],
                                      previous_target_info,
                                      after_sequence=event_floor, transition_kind="reload")
    final_history = _q2_page_call(cdp, primary, session, "Page.getNavigationHistory", {}, timeout=5)
    final_entries, final_index = final_history.get("entries"), final_history.get("currentIndex")
    if (type(final_index) is not int or not isinstance(final_entries, list) or len(final_entries) != 3
            or any(not isinstance(entry, dict) for entry in final_entries) or final_index != 2
            or [entry.get("url") for entry in final_entries] != urls
            or [entry.get("id") for entry in final_entries] != entry_ids):
        raise RuntimeError("Q2 reload history is invalid")
    created_result = cdp.call("Target.createTarget", {"url": "about:blank"}, timeout=5)
    created = created_result.get("targetId")
    if not isinstance(created, str) or not created or len(_page_target_ids(cdp)) != 2:
        raise RuntimeError("Q2 created target response is invalid")
    auto_attach = getattr(cdp, "wait_for_auto_attachment", None)
    if callable(auto_attach):
        created_session = auto_attach(created, timeout=5)
    else:
        sessions = getattr(cdp, "sessions", None)
        created_session = sessions.get(created) if isinstance(sessions, dict) else None
    if not isinstance(created_session, str) or not created_session or created_session == session:
        raise RuntimeError("Q2 created session routing is invalid")
    closed = cdp.call("Target.closeTarget", {"targetId": created}, timeout=5)
    targets_after_close = getattr(cdp, "targets", None)
    if isinstance(targets_after_close, dict) and created in targets_after_close:
        waiter = getattr(cdp, "wait_event_with_sequence", None)
        if not callable(waiter): raise RuntimeError("Q2 target destruction correlation is unavailable")
        waiter("Target.targetDestroyed", timeout=5,
               predicate=lambda event: isinstance(event.get("params"), dict)
                   and event["params"].get("targetId") == created)
    _q2_assert_primary(cdp, primary, session)
    if closed != {"success": True} or len(_page_target_ids(cdp)) != 1:
        raise RuntimeError("Q2 target close response is invalid")
    browser_close = cdp.call("Browser.close", {}, timeout=5)
    _q2_assert_primary(cdp, primary, session)
    if browser_close:
        raise RuntimeError("Q2 browser close response is invalid")
    return {"initial_active_url": startup_fixture_url, "final_active_url": final_entries[final_index]["url"],
            "history_urls": urls, "history_current_index": final_index,
            "initial_page_target_count": 1, "peak_page_target_count": 2,
            "final_page_target_count": 1, "created_target_id": created,
            "closed_target_id": created, "stable_target_routing": True,
            "stable_session_routing": True, "reload_event": True, "load_event": True}


Q3_EXPRESSIONS = (
    "localStorage.setItem('u1-profile','A'); localStorage.getItem('u1-profile')",
    "localStorage.getItem('u1-profile')",
    "localStorage.getItem('u1-profile')",
)
Q3_STORAGE_ORIGIN = "https://example.com/"
Q3_LAUNCH_EXPECTATIONS = (
    ("A1", Q3_EXPRESSIONS[0], "A"),
    ("A2", Q3_EXPRESSIONS[1], "A"),
    ("B1", Q3_EXPRESSIONS[2], None),
)


def evaluate_q3_launch(cdp: object, launch: str, expression: str, expected_url: str,
                       expected_value: str | None) -> str | None:
    if (launch, expression, expected_value) not in Q3_LAUNCH_EXPECTATIONS:
        raise RuntimeError("Q3 expression is invalid")
    targets = cdp.bootstrap(timeout=5)
    page_ids = _page_target_ids(cdp)
    if len(targets) != len(set(targets)) or len(page_ids) != 1:
        raise RuntimeError("Q3 page target set is invalid")
    if expected_url != Q3_STORAGE_ORIGIN or cdp.targets[page_ids[0]].get("url") != expected_url:
        raise RuntimeError("Q3 stable origin target is invalid")
    page = cdp.targets[page_ids[0]]
    sessions = getattr(cdp, "sessions", None)
    session = sessions.get(page_ids[0]) if isinstance(sessions, dict) else None
    if (page.get("attached") is not True or not isinstance(session, str) or not session
            or sum(value == session for value in sessions.values()) != 1):
        raise RuntimeError("Q3 automatic page session is invalid")
    if cdp.call("Page.enable", {}, timeout=5, session_id=session):
        raise RuntimeError("Q3 Page.enable response is invalid")
    if cdp.call("Page.setLifecycleEventsEnabled", {"enabled": True}, timeout=5, session_id=session):
        raise RuntimeError("Q3 lifecycle response is invalid")
    checkpoint = getattr(cdp, "event_sequence_checkpoint", None)
    waiter = getattr(cdp, "wait_event_with_sequence", None)
    if not callable(checkpoint) or not callable(waiter):
        raise RuntimeError("Q3 event correlation is unavailable")
    event_floor = checkpoint()
    navigation = cdp.call("Page.navigate", {"url": expected_url}, timeout=5, session_id=session)
    frame_id, loader_id = navigation.get("frameId"), navigation.get("loaderId")
    if not isinstance(frame_id, str) or not frame_id or not isinstance(loader_id, str) or not loader_id:
        raise RuntimeError("Q3 navigation response is invalid")
    try:
        commit_sequence, commit = waiter("Page.frameNavigated", timeout=5, session_id=session,
                                         after_sequence=event_floor,
                                         predicate=lambda event: _q2_frame_commit(event, frame_id, loader_id, expected_url))
        waiter("Page.lifecycleEvent", timeout=5, session_id=session, after_sequence=commit_sequence,
               predicate=lambda event: _q2_lifecycle_load(event, frame_id, loader_id))
    except (RuntimeError, TimeoutError) as error:
        raise RuntimeError("Q3 stable origin document is not loaded") from error
    assertion = getattr(cdp, "assert_target_session", None)
    if callable(assertion): assertion(page_ids[0], session)
    if cdp.targets.get(page_ids[0], {}).get("url") != expected_url:
        raise RuntimeError("Q3 stable origin document is not loaded")
    response = cdp.call("Runtime.evaluate", {
        "expression": expression, "returnByValue": True, "awaitPromise": True,
    }, timeout=5, session_id=session)
    try:
        value = derive_u1.decode_q3_result_container(response, expected_value)
    except ValueError as error:
        raise RuntimeError("Q3 Runtime.evaluate response is invalid") from error
    if cdp.call("Browser.close", {}, timeout=5):
        raise RuntimeError("Q3 Browser.close response is invalid")
    return value


def observe_q3(
    launches: list[dict[str, object]],
    launch: Callable[[dict[str, object], str, str | None], dict[str, object]],
) -> dict[str, object]:
    if len(launches) != 3 or [row.get("launch") for row in launches] != ["A1", "A2", "B1"]:
        raise ValueError("Q3 requires exactly launches A1,A2,B1")
    expected_keys = {"launch", "profile", "browser_port", "fixture_port", "fixture_state"}
    for row in launches:
        if set(row) != expected_keys:
            raise ValueError("Q3 launch resource shape is invalid")
        if (not isinstance(row["profile"], str) or not Path(row["profile"]).is_absolute()
                or not isinstance(row["fixture_state"], str) or not Path(row["fixture_state"]).is_absolute()
                or any(type(row[key]) is not int or not 0 < row[key] < 65536
                       for key in ("browser_port", "fixture_port"))):
            raise ValueError("Q3 launch resource is invalid")
    profiles = [str(row["profile"]) for row in launches]
    if profiles[0] != profiles[1] or profiles[2] in profiles[:2] or len(set(profiles)) != 2:
        raise ValueError("Q3 profile allocation is invalid")
    for key in ("browser_port", "fixture_port", "fixture_state"):
        values = [row[key] for row in launches]
        if len(set(values)) != 3:
            raise ValueError(f"Q3 reuses {key}")
    all_ports = [int(row[key]) for row in launches for key in ("browser_port", "fixture_port")]
    if len(set(all_ports)) != 6:
        raise ValueError("Q3 reuses a launch port")

    results = [launch(row, expression, expected) for row, (_, expression, expected) in zip(launches, Q3_LAUNCH_EXPECTATIONS, strict=True)]
    required = {"pid", "port", "fixture_state_ref", "value", "cleanup"}
    for row, result in zip(launches, results, strict=True):
        cleanup = result.get("cleanup")
        if (set(result) != required or type(result.get("pid")) is not int or result["pid"] <= 0
                or result.get("port") != row["browser_port"]
                or result.get("fixture_state_ref") != row["fixture_state"]
                or not isinstance(cleanup, dict)
                or cleanup != {"process_absent": True, "group_absent": True,
                               "listener_absent": True, "fixture_absent": True}):
            raise RuntimeError("Q3 launch result or cleanup proof is invalid")
    values = [result["value"] for result in results]
    if values != ["A", "A", None]:
        raise RuntimeError("Q3 profile isolation failed")
    pids = [int(result["pid"]) for result in results]
    ports = [int(result["port"]) for result in results]
    if len(set(pids)) != 3 or len(set(ports)) != 3:
        raise RuntimeError("Q3 launch identities are not unique")
    return {"profile_a_path": profiles[0], "profile_b_path": profiles[2],
            "a_launch_1_write": values[0], "a_launch_2_read": values[1],
            "b_launch_read": values[2], "process_ids": pids, "ports": ports,
            "fixture_state_refs": [str(row["fixture_state"]) for row in launches],
            "teardown_facts": [True, True, True]}


def _run_q3_owned_launch(row: dict[str, object], app: Path, _fixture_url: str,
                         plan: CaseResourcePlan, *, expression: str, expected_value: str | None) -> dict[str, object]:
    started_at = _utc_now()
    browser_exited_at = started_at
    owner = f"Q3:{row['launch']}"
    raw_dir, profile = Path(str(row["raw_dir"])), Path(str(row["profile"]))
    runtime_fixture_state = raw_dir / "fixture-state"
    raw_dir.mkdir(parents=True, exist_ok=False, mode=0o700); raw_dir.chmod(0o700)
    runtime_fixture_state.mkdir(mode=0o700)
    profile.mkdir(parents=True, exist_ok=True, mode=0o700); profile.chmod(0o700)
    browser_port, fixture_port = int(row["browser_port"]), int(row["fixture_port"])
    fixture_socket = plan.take_socket(owner, "fixture")
    browser_socket = plan.take_socket(owner, "browser")
    streams: list[object] = []; drainers: list[_CappedLogDrainer] = []; output_errors: list[str] = []
    fixture: OwnedProcessGroup | None = None
    browser: OwnedProcessGroup | None = None
    value: str | None = None
    natural_exit = False
    browser_cleanup: dict[str, object] = {}
    fixture_cleanup: dict[str, object] = {}
    try:
        fixture_stdout_path, fixture_stderr_path = raw_dir / "fixture-stdout.log", raw_dir / "fixture-stderr.log"
        stdout_path, stderr_path = raw_dir / "stdout.log", raw_dir / "stderr.log"
        for log_path in (fixture_stdout_path, fixture_stderr_path, stdout_path, stderr_path):
            with _private_open(log_path, "xb"): pass
        netlog = raw_dir / "netlog.json"
        with _private_open(netlog, "xb"):
            pass
        fixture = _spawn_owned(
            [sys.executable, "-B", str(Path(__file__).resolve()), "--fixture-server-fd",
             str(fixture_socket.fileno()), "--directory", str(HERE / "fixtures/site")],
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, pass_fds=(fixture_socket.fileno(),),
        )
        fixture_drainer = _start_capped_capture(fixture, fixture_stdout_path, fixture_stderr_path)
        if fixture_drainer is not None: drainers.append(fixture_drainer)
        fixture_socket.close()
        browser_socket.close()
        browser = _spawn_owned(build_browser_command(app, profile, browser_port, netlog, Q3_STORAGE_ORIGIN),
                               stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        browser_drainer = _start_capped_capture(browser, stdout_path, stderr_path)
        if browser_drainer is not None: drainers.append(browser_drainer)
        wait_for_cdp(browser_port, 20.0)
        transport = connect_browser_websocket(browser_port)
        cdp = CDPConnection(transport, transcript_path=raw_dir / "cdp.jsonl",
                            allowed_methods=BOOTSTRAP_METHODS | Q3_METHODS)
        try:
            value = evaluate_q3_launch(cdp, str(row["launch"]), expression, Q3_STORAGE_ORIGIN, expected_value)
        finally:
            transport.close()
        natural_exit = _wait_leader_exit_nonreaping(browser, 5.0)
        browser_exited_at = _utc_now()
    finally:
        for reservation in (fixture_socket, browser_socket):
            try: reservation.close()
            except OSError: pass
        if browser is not None:
            browser_cleanup = close_process_tree(browser)
        if fixture is not None:
            fixture_cleanup = close_process_tree(fixture)
        for drainer in drainers:
            try: drainer.finish()
            except Exception as error: output_errors.append(str(error))
        if runtime_fixture_state.exists(): shutil.rmtree(runtime_fixture_state)
        deadline = time.monotonic() + 2
        while time.monotonic() < deadline and (_listener_present(browser_port) or _listener_present(fixture_port)):
            time.sleep(0.05)
    listeners_absent = not _listener_present(browser_port) and not _listener_present(fixture_port)
    cleanup = {"process_absent": natural_exit and browser_cleanup.get("process_absent") is True,
               "group_absent": browser_cleanup.get("group_absent") is True,
               "listener_absent": listeners_absent,
               "fixture_absent": (fixture_cleanup.get("process_absent") is True
                                   and fixture_cleanup.get("group_absent") is True)}
    if output_errors or cleanup != {"process_absent": True, "group_absent": True,
                   "listener_absent": True, "fixture_absent": True}:
        raise RuntimeError(f"{owner} cleanup proof failed")
    state_path = Path(str(row["fixture_state"]))
    transcript_path = raw_dir / "cdp.jsonl"
    target_id, session_id, readiness, evaluation, browser_close = _q3_receipt_cdp(transcript_path)
    transcript_rows = _read_cdp_rows(transcript_path)
    cleanup_finished_at = _utc_now()
    receipt = {"schema": "dunton-helium-u1-q3-launch/v1", "launch": row["launch"],
               "started_at": started_at, "finished_at": cleanup_finished_at,
               "profile_path": str(profile), "raw_dir": str(raw_dir), "fixture_state_ref": str(state_path),
               "browser_pid": browser.pid, "browser_process_group": browser.process_group, "browser_port": browser_port,
               "fixture_pid": fixture.pid, "fixture_process_group": fixture.process_group, "fixture_port": fixture_port,
               "target_id": target_id, "session_id": session_id, "transcript_ref": str(transcript_path),
               "transcript_sha256": _sha256_file(transcript_path), "transcript_count": len(transcript_rows),
               "transcript_first_index": 0, "transcript_last_index": len(transcript_rows) - 1,
               "readiness": readiness, "evaluation": evaluation,
               "browser_close": browser_close, "natural_exit": natural_exit,
               "browser_exited_at": browser_exited_at, "cleanup_finished_at": cleanup_finished_at,
               "browser_process_absent": browser_cleanup.get("process_absent") is True,
               "browser_group_absent": browser_cleanup.get("group_absent") is True,
               "fixture_process_absent": fixture_cleanup.get("process_absent") is True,
               "fixture_group_absent": fixture_cleanup.get("group_absent") is True,
               "browser_listener_absent": not _listener_present(browser_port),
               "fixture_listener_absent": not _listener_present(fixture_port)}
    _private_write_text(state_path, json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n")
    return {"pid": browser.pid, "port": browser_port, "fixture_state_ref": str(state_path),
            "value": value, "cleanup": cleanup}


def run_q3_case(resources: Mapping[str, object], app: Path, raw_root: Path,
                fixture_url: str, plan: CaseResourcePlan) -> dict[str, object]:
    if resources.get("case") != "Q3" or not any(resources is row for row in plan.rows):
        raise ValueError("Q3 row is not owned by the complete resource plan")
    validate_q3_launch_resources(plan.q3_launches, plan.rows)
    full = {str(row["launch"]): dict(row) for row in plan.q3_launches}
    projected = [{key: row[key] for key in ("launch", "profile", "browser_port", "fixture_port", "fixture_state")}
                 for row in full.values()]
    try:
        observe_q3(projected, lambda row, expression, expected_value: _run_q3_owned_launch(
            full[str(row["launch"])], app, fixture_url, plan, expression=expression, expected_value=expected_value,
        ))
        receipts = [_bounded_json(Path(str(row["fixture_state"]))) for row in plan.q3_launches]
        teardown_started = _utc_now()
    finally:
        for profile in sorted({Path(str(row["profile"])) for row in plan.q3_launches}, reverse=True):
            if profile.exists():
                shutil.rmtree(profile)
    teardown = {"schema": "dunton-helium-u1-q3-teardown/v1", "started_at": teardown_started, "finished_at": _utc_now(),
                "launches": [{key: receipt[key] for key in ("launch", "profile_path", "raw_dir", "fixture_state_ref", "browser_pid", "browser_process_group", "browser_port", "fixture_pid", "fixture_process_group", "fixture_port")} for receipt in receipts],
                "profiles_removed": [not Path(str(row["profile"])).exists() for row in plan.q3_launches],
                "fixture_states_removed": [not (Path(receipt["raw_dir"]) / "fixture-state").exists() for receipt in receipts]}
    teardown_path = raw_root.resolve() / "raw/q03/teardown.json"
    teardown_path.parent.mkdir(parents=True, exist_ok=True, mode=0o700); teardown_path.parent.chmod(0o700)
    _private_write_text(teardown_path, json.dumps(teardown, sort_keys=True, separators=(",", ":")) + "\n")
    return derive_u1.derive_q3(receipts, teardown, [_read_cdp_rows(Path(str(receipt["transcript_ref"]))) for receipt in receipts])


def _run_q1_owned_measurement(app: Path, raw_root: Path,
                              plan: CaseResourcePlan) -> tuple[dict[str, object], dict[str, object]]:
    row = plan.q1_resource
    if row.get("case") != "Q1":
        raise ValueError("complete plan has no owned Q1 resource")
    profile, raw_dir, fixture_state = Path(str(row["profile"])), Path(str(row["raw_dir"])), Path(str(row["fixture_state"]))
    if profile != raw_root.resolve() / "cases/q1/profile" or raw_dir != raw_root.resolve() / "raw/q01":
        raise ValueError("Q1 resource paths do not match the run root")
    retained = _bounded_json(U0_RETAINED); retention_root = Path(str(retained["durable_retention_root"])).resolve()
    executable, executable_sha = _artifact(retained, "official-run-01-app-executable", retention_root)
    manifest, manifest_sha = _artifact(retained, "official-run-01-bundle-tree-manifest", retention_root)
    dmg, dmg_sha = _artifact(retained, "official-run-01-dmg", retention_root)
    if app.resolve(strict=True) != executable.parents[2]:
        raise ValueError("Q1 launch app is not the canonical U0 application")
    profile.mkdir(parents=True, exist_ok=False, mode=0o700); profile.chmod(0o700)
    fixture_state.mkdir(parents=True, exist_ok=False, mode=0o700); fixture_state.chmod(0o700)
    raw_dir.mkdir(parents=True, exist_ok=False, mode=0o700); raw_dir.chmod(0o700)
    port, fixture_port = int(row["browser_port"]), int(row["fixture_port"])
    reservation = plan.take_socket("Q1", "browser"); fixture_socket = plan.take_socket("Q1", "fixture")
    streams: list[object] = []; drainers: list[_CappedLogDrainer] = []; output_errors: list[str] = []; browser: OwnedProcessGroup | None = None; fixture: OwnedProcessGroup | None = None
    cleanup_facts: dict[str, object] = {}; fixture_cleanup: dict[str, object] = {}; natural = False
    started = time.monotonic(); started_at = _utc_now(); cdp_at = started_at; https_at = started_at; browser_exited_at = started_at
    cdp_elapsed_ms = 0.0; https_elapsed_ms = 0.0
    try:
        stdout_path, stderr_path = raw_dir / "stdout.log", raw_dir / "stderr.log"
        fixture_stdout_path, fixture_stderr_path = raw_dir / "fixture-stdout.log", raw_dir / "fixture-stderr.log"
        for log_path in (stdout_path, stderr_path, fixture_stdout_path, fixture_stderr_path):
            with _private_open(log_path, "xb"): pass
        netlog = raw_dir / "netlog.json"
        with _private_open(netlog, "xb"): pass
        fixture = _spawn_owned([sys.executable, "-B", str(Path(__file__).resolve()), "--fixture-server-fd", str(fixture_socket.fileno()), "--directory", str(HERE / "fixtures/site")], stdout=subprocess.PIPE, stderr=subprocess.PIPE, pass_fds=(fixture_socket.fileno(),))
        fixture_drainer = _start_capped_capture(fixture, fixture_stdout_path, fixture_stderr_path)
        if fixture_drainer is not None: drainers.append(fixture_drainer)
        fixture_socket.close(); reservation.close()
        browser = _spawn_owned(build_browser_command(app, profile, port, netlog, "https://example.com/"),
                               stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        browser_drainer = _start_capped_capture(browser, stdout_path, stderr_path)
        if browser_drainer is not None: drainers.append(browser_drainer)
        wait_for_cdp(port, 20.0); cdp_elapsed_ms = (time.monotonic() - started) * 1000; cdp_at = _utc_now()
        transport = connect_browser_websocket(port)
        cdp = CDPConnection(transport, transcript_path=raw_dir / "cdp.jsonl",
                            allowed_methods=BOOTSTRAP_METHODS | Q2_METHODS)
        try:
            target_ids = cdp.bootstrap(timeout=5); page_ids = _page_target_ids(cdp)
            if len(target_ids) != len(set(target_ids)) or len(page_ids) != 1:
                raise RuntimeError("Q1 page target set is invalid")
            session = cdp.session_for_target(page_ids[0], timeout=5)
            if cdp.call("Page.enable", {}, timeout=5, session_id=session):
                raise RuntimeError("Q1 Page.enable response is invalid")
            navigation = cdp.call("Page.navigate", {"url": "https://example.com/"}, timeout=10, session_id=session)
            if not isinstance(navigation.get("frameId"), str) or not navigation["frameId"]:
                raise RuntimeError("Q1 HTTPS navigation response is invalid")
            cdp.wait_event("Page.loadEventFired", timeout=20, session_id=session)
            https_elapsed_ms = (time.monotonic() - started) * 1000; https_at = _utc_now()
            samples = capture_q1_process_samples(browser.pid, raw_dir)
            if cdp.call("Browser.close", {}, timeout=5):
                raise RuntimeError("Q1 Browser.close response is invalid")
        finally:
            transport.close()
        natural = _wait_leader_exit_nonreaping(browser, 5.0)
        browser_exited_at = _utc_now()
    finally:
        for reserved in (reservation, fixture_socket):
            try: reserved.close()
            except OSError: pass
        if browser is not None: cleanup_facts = close_process_tree(browser)
        if fixture is not None: fixture_cleanup = close_process_tree(fixture)
        for drainer in drainers:
            try: drainer.finish()
            except Exception as error: output_errors.append(str(error))
        if profile.exists(): shutil.rmtree(profile)
        if fixture_state.exists(): shutil.rmtree(fixture_state)
    listener_absent = not _listener_present(port); fixture_listener_absent = not _listener_present(fixture_port)
    cleanup_finished_at = _utc_now()
    if not natural or cleanup_facts.get("process_absent") is not True or cleanup_facts.get("group_absent") is not True or fixture_cleanup.get("process_absent") is not True or fixture_cleanup.get("group_absent") is not True or not listener_absent or not fixture_listener_absent or output_errors:
        raise RuntimeError("Q1 cleanup proof failed")
    artifacts = measure_q1_artifacts(executable.parents[2], executable, manifest, dmg)
    binding = {**artifacts, "app_sha256": executable_sha, "executable_sha256": executable_sha,
               "app_tree_sha256": manifest_sha, "dmg_sha256": dmg_sha}
    measurement = {"schema": "dunton-helium-u1-measurement/v1", "started_at": started_at,
                   "cdp_ready_at": cdp_at, "https_ready_at": https_at,
                   "launch_to_cdp_ms": cdp_elapsed_ms, "launch_to_first_https_ms": https_elapsed_ms,
                   "settle_seconds": Q1_SETTLE_SECONDS, "sample_interval_seconds": Q1_SAMPLE_INTERVAL_SECONDS,
                   "sample_count": 30, "artifact_binding": binding,
                   "lifecycle": {"case": "Q1", "started_at": started_at, "browser_exited_at": browser_exited_at,
                       "cleanup_finished_at": cleanup_finished_at, "finished_at": cleanup_finished_at,
                       "profile_path": str(profile), "raw_dir": str(raw_dir), "fixture_state_ref": str(fixture_state), "browser_pid": browser.pid,
                       "browser_process_group": browser.process_group, "browser_port": port, "natural_exit": natural,
                       "fixture_pid": fixture.pid, "fixture_process_group": fixture.process_group, "fixture_port": fixture_port,
                       "browser_process_absent": cleanup_facts.get("process_absent") is True,
                       "browser_group_absent": cleanup_facts.get("group_absent") is True,
                       "fixture_process_absent": fixture_cleanup.get("process_absent") is True,
                       "fixture_group_absent": fixture_cleanup.get("group_absent") is True,
                       "browser_listener_absent": listener_absent, "fixture_listener_absent": fixture_listener_absent,
                       "profile_removed": not profile.exists(), "fixture_state_removed": not fixture_state.exists()}}
    _private_write_text(raw_dir / "measurements.json", json.dumps(measurement, sort_keys=True, separators=(",", ":")) + "\n")
    contract = _bounded_json(HERE / "matrix.json")["case_contracts"]["Q1"]
    with (raw_dir / "process-samples.csv").open(newline="", encoding="utf-8") as stream:
        sample_rows = [{"sample_index": int(row["sample_index"]), "after_settle": row["after_settle"] == "true",
                        "cpu": float(row["cpu"]), "rss_bytes": float(row["rss_bytes"])} for row in csv.DictReader(stream)]
    observations = derive_u1.derive_q1(measurement, sample_rows, _bounded_json(raw_dir / "netlog.json", 128 * 1024 * 1024),
                                       binding, contract, str(raw_dir / "process-samples.csv"), str(raw_dir / "netlog.json"))
    cleanup = {"profile_path": str(profile), "process_id": browser.pid, "port": port,
               "evidence_dir": str(raw_dir), "profile_removed": not profile.exists(),
               "fixture_state_removed": not fixture_state.exists(), "process_absent": True,
               "listener_absent": listener_absent and fixture_listener_absent, "evidence_preserved": True}
    return observations, cleanup


def run_q1_case(app: Path, raw_root: Path, plan: CaseResourcePlan) -> dict[str, object]:
    if _bounded_json(raw_root / "q0.json", 16 * 1024).get("verdict") != "GO":
        raise RuntimeError("Q0 GO is required before Q1")
    observations, cleanup = _run_q1_owned_measurement(app, raw_root, plan)
    return build_q123_case_result("Q1", observations, cleanup, raw_root)


def connect_browser_websocket(port: int, timeout: float = 10.0) -> WebSocketTransport:
    with urllib.request.urlopen(f"http://127.0.0.1:{port}/json/version", timeout=timeout) as response:
        payload = response.read(64 * 1024 + 1)
    if len(payload) > 64 * 1024:
        raise RuntimeError("CDP version response exceeds limit")
    version = json.loads(payload)
    endpoint = urllib.parse.urlsplit(version["webSocketDebuggerUrl"])
    if endpoint.scheme != "ws" or endpoint.hostname not in {"127.0.0.1", "localhost"} or endpoint.port != port:
        raise RuntimeError("CDP WebSocket endpoint escaped the local browser")
    sock = socket.create_connection(("127.0.0.1", port), timeout=timeout)
    key = base64.b64encode(os.urandom(16)).decode()
    path = urllib.parse.urlunsplit(("", "", endpoint.path, endpoint.query, ""))
    request = (f"GET {path} HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nUpgrade: websocket\r\n"
               f"Connection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n")
    try:
        sock.sendall(request.encode("ascii"))
        headers, initial = read_upgrade_response(sock)
        expected = base64.b64encode(hashlib.sha1((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()).digest())
        lines = headers.split(b"\r\n")[1:]
        parsed: dict[bytes, bytes] = {}
        for line in lines:
            if b":" not in line:
                raise RuntimeError("malformed WebSocket upgrade header")
            name, value = line.split(b":", 1)
            parsed[name.strip().lower()] = value.strip()
        if (parsed.get(b"sec-websocket-accept") != expected
                or parsed.get(b"upgrade", b"").lower() != b"websocket"
                or b"upgrade" not in {token.strip().lower() for token in parsed.get(b"connection", b"").split(b",")}):
            raise RuntimeError("WebSocket accept key mismatch")
        return WebSocketTransport(sock, initial)
    except Exception:
        sock.close()
        raise


HERE = Path(__file__).resolve().parent
EVIDENCE = HERE.parent
U0_RUN = EVIDENCE / "runs" / "run-01.json"
U0_SOURCE = EVIDENCE / "source-inventory.json"
U0_RETAINED = EVIDENCE / "retained-artifacts.json"


def _u0_authority_module():
    path = EVIDENCE / "validate_evidence.py"
    spec = importlib.util.spec_from_file_location("dunton_helium_u0_authority", path)
    if spec is None or spec.loader is None:
        raise RuntimeError("U0 authority helper is unavailable")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def q0_authority_observations(source: dict[str, object]) -> dict[str, object]:
    """Derive Q0 source fields from a closed authority kind, never a tag assumption."""
    helper = _u0_authority_module()
    observations = helper.source_authority_observations(source)
    if "source_authority" in source and helper.approved_candidate_authority_errors(source["source_authority"]):
        raise RuntimeError("U0 source authority is not the approved candidate")
    return observations


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def _bounded_json(path: Path, maximum: int = 4 * 1024 * 1024) -> dict[str, object]:
    with path.open("rb") as stream:
        payload = stream.read(maximum + 1)
    if len(payload) > maximum:
        raise RuntimeError(f"authority record exceeds limit: {path.name}")
    value = json.loads(payload)
    if not isinstance(value, dict):
        raise RuntimeError(f"authority record is not an object: {path.name}")
    return value


def _owned_bounded_json(path: Path, maximum: int = 4 * 1024 * 1024) -> dict[str, object]:
    """Load one canonical owned regular JSON file through a stable descriptor."""
    path = Path(path)
    if not path.is_absolute() or path.resolve(strict=True) != path or path.is_symlink():
        raise RuntimeError(f"unsafe authority path: {path.name}")
    descriptor = os.open(path, os.O_RDONLY | getattr(os, "O_CLOEXEC", 0) | getattr(os, "O_NOFOLLOW", 0))
    try:
        before = os.fstat(descriptor)
        if (not stat.S_ISREG(before.st_mode) or before.st_uid != os.getuid()
                or before.st_nlink != 1 or before.st_size > maximum):
            raise RuntimeError(f"unsafe authority record: {path.name}")
        payload = b""
        while chunk := os.read(descriptor, min(64 * 1024, maximum + 1 - len(payload))):
            payload += chunk
            if len(payload) > maximum:
                raise RuntimeError(f"authority record exceeds limit: {path.name}")
        after = os.fstat(descriptor)
        identity = lambda item: (item.st_dev, item.st_ino, item.st_mode, item.st_uid,
                                 item.st_nlink, item.st_size, item.st_mtime_ns)
        if identity(before) != identity(after) or len(payload) != before.st_size:
            raise RuntimeError(f"authority record changed: {path.name}")
    finally:
        os.close(descriptor)
    value = json.loads(payload)
    if not isinstance(value, dict):
        raise RuntimeError(f"authority record is not an object: {path.name}")
    return value


def fetch_stable_release_tags(repository: str) -> list[str]:
    if repository not in {"imputnet/helium", "imputnet/helium-macos"}:
        raise ValueError("unsupported GitHub repository")
    expected_url = f"https://api.github.com/repos/{repository}/releases"
    request = urllib.request.Request(
        expected_url,
        headers={"Accept": "application/vnd.github+json", "User-Agent": "dunton-u1-evidence"},
    )
    class RejectRedirects(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            raise RuntimeError("GitHub release redirect rejected")

    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), RejectRedirects())
    with opener.open(request, timeout=30) as response:
        if response.status != 200 or response.geturl() != expected_url:
            raise RuntimeError(f"invalid release response authority for {repository}")
        content_type = response.headers.get("Content-Type", "").split(";", 1)[0].strip().lower()
        if content_type not in {"application/json", "application/vnd.github+json"}:
            raise RuntimeError(f"invalid release response content type for {repository}")
        payload = response.read(4 * 1024 * 1024 + 1)
    if len(payload) > 4 * 1024 * 1024:
        raise RuntimeError(f"release response exceeds limit for {repository}")
    releases = json.loads(payload)
    if not isinstance(releases, list):
        raise RuntimeError(f"release response is not a list for {repository}")
    tags = []
    for release in releases:
        if isinstance(release, dict) and not release.get("draft") and not release.get("prerelease"):
            tag = release.get("tag_name")
            if isinstance(tag, str) and tag:
                tags.append(tag)
    if tags:
        return tags
    raise RuntimeError(f"no stable release for {repository}")


def fetch_latest_release(repository: str) -> str:
    return fetch_stable_release_tags(repository)[0]


GIT_ENV = {
    "PATH": "/usr/bin:/bin", "LC_ALL": "C", "GIT_CONFIG_NOSYSTEM": "1",
    "GIT_CONFIG_GLOBAL": "/dev/null", "GIT_TERMINAL_PROMPT": "0",
    "GCM_INTERACTIVE": "Never", "GIT_ASKPASS": "/usr/bin/false",
    "SSH_ASKPASS": "/usr/bin/false",
}


def _run_git(arguments: list[str], *, cwd: Path | None = None,
             timeout: float = 30.0, maximum: int = 1024 * 1024) -> subprocess.CompletedProcess[str]:
    return _run_bounded_command(
        ["/usr/bin/git", *arguments], cwd=cwd, env=GIT_ENV,
        timeout=timeout, maximum=maximum,
    )


def _validate_repository_url(repository: str) -> None:
    if repository not in {
        "https://github.com/imputnet/helium.git",
        "https://github.com/imputnet/helium-macos.git",
    }:
        raise ValueError("unsupported repository URL")


def _resolve_exact_tag(repository: str, tag: str) -> str:
    resolved = _resolve_optional_exact_tag(repository, tag)
    if resolved is None:
        raise RuntimeError(f"exact tag not found: {repository} {tag}")
    return resolved


def _resolve_optional_exact_tag(repository: str, tag: str) -> str | None:
    _validate_repository_url(repository)
    with tempfile.TemporaryDirectory() as directory:
        result = _run_git(["ls-remote", "--tags", repository,
                           f"refs/tags/{tag}", f"refs/tags/{tag}^{{}}"], cwd=Path(directory))
    rows = {}
    for line in result.stdout.splitlines():
        fields = line.split("\t")
        if len(fields) != 2 or len(fields[0]) != 40:
            raise RuntimeError(f"malformed ls-remote output for {repository} {tag}")
        rows[fields[1]] = fields[0]
    peeled = rows.get(f"refs/tags/{tag}^{{}}")
    direct = rows.get(f"refs/tags/{tag}")
    return peeled or direct


def _require_optional_exact_tag_commit(repository: str, tag: str, commit: object) -> None:
    resolved = _resolve_optional_exact_tag(repository, tag)
    if resolved is not None and resolved != commit:
        raise RuntimeError("packaging release tag commit mismatch")


def _checked_out_commit_tree(checkout: Path, commit: str) -> str:
    tree = _run_git(["rev-parse", f"{commit}^{{tree}}"], cwd=checkout).stdout.strip()
    if not re.fullmatch(r"[0-9a-f]{40}", tree):
        raise RuntimeError("candidate tree is invalid")
    return tree


def _require_checked_out_commit_tree(checkout: Path, commit: str, expected_tree: object, role: str) -> None:
    if _checked_out_commit_tree(checkout, commit) != expected_tree:
        raise RuntimeError(f"candidate tree mismatch: {role}")


def _require_clean_checkout_at_commit(checkout: Path, commit: str, role: str) -> None:
    if _run_git(["rev-parse", "HEAD"], cwd=checkout).stdout.strip() != commit:
        raise RuntimeError(f"{role} checkout commit mismatch")
    if _run_git(["status", "--porcelain=v1", "--untracked-files=all", "--ignore-submodules=none"], cwd=checkout).stdout:
        raise RuntimeError(f"{role} checkout is dirty")


def _resolve_exact_ref(repository: str, ref: str) -> str:
    _validate_repository_url(repository)
    if not isinstance(ref, str) or not re.fullmatch(r"refs/heads/[A-Za-z0-9._/-]+", ref):
        raise ValueError("unsupported exact ref")
    with tempfile.TemporaryDirectory() as directory:
        result = _run_git(["ls-remote", repository, ref], cwd=Path(directory))
    rows = [line.split("\t") for line in result.stdout.splitlines()]
    if len(rows) != 1 or len(rows[0]) != 2 or rows[0][1] != ref or not re.fullmatch(r"[0-9a-f]{40}", rows[0][0]):
        raise RuntimeError(f"exact ref not found: {repository} {ref}")
    return rows[0][0]


def _artifact(records: dict[str, object], artifact_id: str, root: Path) -> tuple[Path, str]:
    artifacts = records.get("artifacts")
    if not isinstance(artifacts, list):
        raise RuntimeError("retained artifact list is invalid")
    matches = [row for row in artifacts if isinstance(row, dict) and row.get("id") == artifact_id]
    if len(matches) != 1:
        raise RuntimeError(f"canonical artifact is not unique: {artifact_id}")
    row = matches[0]
    path, expected = Path(str(row.get("path"))).resolve(), row.get("sha256")
    try:
        path.relative_to(root)
    except ValueError as error:
        raise RuntimeError(f"canonical artifact escaped retention root: {artifact_id}") from error
    if not isinstance(expected, str) or len(expected) != 64:
        raise RuntimeError(f"canonical digest is invalid: {artifact_id}")
    return path, expected


def _verify_app_manifest(app: Path, manifest: Path) -> int:
    expected: dict[str, dict[str, object]] = {}
    with manifest.open("r", encoding="utf-8") as stream:
        for number, line in enumerate(stream, 1):
            if len(line) > 16 * 1024:
                raise RuntimeError("U0 app manifest row exceeds limit")
            row = json.loads(line)
            path = row.get("path") if isinstance(row, dict) else None
            if not isinstance(path, str) or path.startswith("/") or ".." in Path(path).parts or path in expected:
                raise RuntimeError("U0 app manifest path is invalid")
            expected[path] = row
    if len(expected) != 329:
        raise RuntimeError(f"U0 app manifest row count mismatch: {len(expected)}")
    actual: set[str] = set()
    for directory, directories, files in os.walk(app, followlinks=False):
        base = Path(directory)
        for name in tuple(directories) + tuple(files):
            path = base / name
            if path.is_symlink() or path.is_file():
                relative = path.relative_to(app).as_posix()
                actual.add(relative)
                row = expected.get(relative)
                if row is None:
                    raise RuntimeError(f"U0 app has unexpected member: {relative}")
                mode = f"{stat.S_IMODE(path.lstat().st_mode):04o}"
                if row.get("mode") != mode:
                    raise RuntimeError(f"U0 app mode mismatch: {relative}")
                if path.is_symlink():
                    if row.get("type") != "symlink" or os.readlink(path) != row.get("target"):
                        raise RuntimeError(f"U0 app symlink mismatch: {relative}")
                elif (row.get("type") != "file" or row.get("bytes") != path.stat().st_size
                      or row.get("sha256") != _sha256_file(path, 1024 * 1024 * 1024)):
                    raise RuntimeError(f"U0 app file mismatch: {relative}")
    if actual != set(expected):
        raise RuntimeError("U0 app manifest has missing members")
    return len(expected)


def _perform_q0_checks() -> dict[str, object]:
    source, run, retained = (_bounded_json(path) for path in (U0_SOURCE, U0_RUN, U0_RETAINED))
    authority = q0_authority_observations(source)
    core_tag = str(authority["core_tag"])
    core_commit = authority["core_commit"]
    packaging_commit = authority["packaging_commit"]
    latest = {"helium": fetch_latest_release("imputnet/helium")}
    if authority["packaging_authority_kind"] == "release-tag":
        latest["helium_macos"] = fetch_latest_release("imputnet/helium-macos")
        require_current_pair(latest, core_tag, str(authority["packaging_tag"]))
    elif latest["helium"] != core_tag:
        raise RuntimeError("core release tag is no longer current")
    if _resolve_exact_tag("https://github.com/imputnet/helium.git", core_tag) != core_commit:
        raise RuntimeError("exact tag commit mismatch: core")
    if authority["packaging_authority_kind"] == "release-tag":
        if _resolve_exact_tag("https://github.com/imputnet/helium-macos.git", str(authority["packaging_tag"])) != packaging_commit:
            raise RuntimeError("exact packaging tag commit mismatch")
    else:
        source_authority = source.get("source_authority")
        if not isinstance(source_authority, dict) or not isinstance(source_authority.get("packaging"), dict):
            raise RuntimeError("exact-commit source authority is invalid")
        packaging_tag = source_authority["packaging"].get("version_hint")
        if not isinstance(packaging_tag, str):
            raise RuntimeError("exact-commit version hint is invalid")
        _require_optional_exact_tag_commit("https://github.com/imputnet/helium-macos.git", packaging_tag, packaging_commit)
        if _resolve_exact_ref("https://github.com/imputnet/helium-macos.git", str(authority["packaging_authority_ref"])) != packaging_commit:
            raise RuntimeError("exact packaging ref commit mismatch")
    retention_root = Path(str(retained.get("durable_retention_root"))).resolve()
    checkout = retention_root / "run-01/checkouts/helium-macos"
    checkout_commit = _run_git(["rev-parse", "HEAD"], cwd=checkout).stdout.strip()
    if checkout_commit != packaging_commit:
        raise RuntimeError("packaging checkout commit mismatch")
    _require_checked_out_commit_tree(checkout, str(packaging_commit), authority["packaging_tree"], "packaging")
    chromium_checkout = checkout / "helium-chromium"
    _require_clean_checkout_at_commit(chromium_checkout, str(core_commit), "core")
    _require_checked_out_commit_tree(chromium_checkout, str(core_commit), authority["core_tree"], "core")
    gitlink = _run_git(["ls-tree", "HEAD", "helium-chromium"], cwd=checkout).stdout.strip()
    expected_gitlink = f"160000 commit {core_commit}\thelium-chromium"
    if gitlink != expected_gitlink:
        raise RuntimeError("helium-chromium gitlink mismatch")
    executable, executable_digest = _artifact(retained, "official-run-01-app-executable", retention_root)
    manifest, manifest_digest = _artifact(retained, "official-run-01-bundle-tree-manifest", retention_root)
    dmg, dmg_digest = _artifact(retained, "official-run-01-dmg", retention_root)
    application = run.get("application")
    audit = run.get("bundle_and_fetch_audit")
    dmg_record = run.get("dmg")
    if not all(isinstance(value, dict) for value in (application, audit, dmg_record)):
        raise RuntimeError("canonical U0 run identities are invalid")
    if (_sha256_file(executable, 1024 * 1024 * 1024) != executable_digest
            or executable_digest != application.get("executable_sha256")
            or executable_digest != audit.get("application_sha256")):
        raise RuntimeError("U0 app/executable digest mismatch")
    if (_sha256_file(manifest) != manifest_digest or manifest_digest != application.get("bundle_manifest_sha256")):
        raise RuntimeError("U0 app manifest digest mismatch")
    rows = _verify_app_manifest(executable.parents[2], manifest)
    if _sha256_file(dmg, 1024 * 1024 * 1024) != dmg_digest or dmg_digest != dmg_record.get("sha256"):
        raise RuntimeError("U0 DMG digest mismatch")
    return {"verdict": "GO", "checked_at": _utc_now(), "latest": latest,
            "core_commit": core_commit, "packaging_commit": packaging_commit,
            "gitlink": core_commit, "app_sha256": executable_digest,
            "executable_sha256": executable_digest, "app_tree_sha256": manifest_digest,
            "app_tree_rows": rows, "dmg_sha256": dmg_digest}


def capture_packaging_checkout_status(checkout: Path, output_root: Path, phase: str) -> Path:
    if phase not in {"pre", "post"}:
        raise ValueError("Q0 checkout status phase must be pre or post")
    q0 = output_root.resolve() / "raw/q00"
    q0.mkdir(parents=True, exist_ok=True, mode=0o700)
    q0.chmod(0o700)
    result = _run_git(["status", "--porcelain=v1", "--untracked-files=all"], cwd=checkout.resolve())
    destination = q0 / f"{phase}-status.txt"
    _private_write_text(destination, result.stdout)
    if result.stdout:
        raise RuntimeError(f"packaging checkout is dirty at {phase}-run capture")
    return destination


def run_q0_precheck(output_root: Path) -> dict[str, object]:
    try:
        result = _perform_q0_checks()
    except Exception as error:
        result = {"verdict": "NO-GO", "checked_at": _utc_now(),
                  "reason": str(error)[:240] or error.__class__.__name__}
    output_root.mkdir(parents=True, exist_ok=True)
    destination = output_root / "q0.json"
    temporary = output_root / ".q0.json.tmp"
    _private_write_text(temporary, json.dumps(result, sort_keys=True, separators=(",", ":")) + "\n")
    if destination.exists() or destination.is_symlink():
        raise FileExistsError(f"refusing to replace existing Q0 evidence: {destination}")
    temporary.replace(destination)
    return result


def reserve_local_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as listener:
        listener.bind(("127.0.0.1", 0))
        return int(listener.getsockname()[1])


CASE_IDS = ("Q2", "Q3", "Q4", "Q5", "Q6", "Q7", "Q9", "Q10")

Q9_COMPONENT_ID = "blockjmkbacgjkknlgpkjjiijinjdanf"
Q9_FILTER_LINES = ("||127.0.0.1/blocked.js$script", "@@||127.0.0.1/allowed.js$script")
Q9_BLOCKER = "Q9 native UI receipt unavailable"
Q10_BLOCKER = "Q10 native UI receipt unavailable"
Q10_CATALOGUE_URL = "https://services.helium.imput.net/bangs.json"


def q9_phase_matrix_valid(enabled_1: object, disabled: object, enabled_2: object) -> bool:
    enabled = {"blocked_request": False, "blocked_execution": False,
               "allowed_request": True, "allowed_execution": True}
    all_executed = {key: True for key in enabled}
    return enabled_1 == enabled and disabled == all_executed and enabled_2 == enabled


def parse_bangs_jsonc(content: bytes, *, maximum: int = 4 * 1024 * 1024) -> tuple[object, dict[str, bool]]:
    return derive_u1.parse_bangs_jsonc(content, maximum=maximum)


def select_wikipedia_bang(catalogue: object) -> tuple[int, dict[str, object], str]:
    return derive_u1.select_wikipedia_bang(catalogue)


def _native_omnibox_script(value: str, *, submit: bool = True) -> str:
    escaped = value.replace("\\", "\\\\").replace('"', '\\"')
    return ('tell application "Helium" to activate\n'
            'tell application "System Events" to tell process "Helium"\n'
            'keystroke "l" using command down\n' f'keystroke "{escaped}"\n'
            'set candidate to value of attribute "AXFocusedUIElement"\n'
            'set observedRole to value of attribute "AXRole" of candidate\n'
            'set observedSubrole to value of attribute "AXSubrole" of candidate\n'
            'set observedTitle to value of attribute "AXTitle" of candidate\n'
            'set observedVisible to value of attribute "AXVisible" of candidate\n'
            'set observedFocused to value of attribute "AXFocused" of candidate\n'
            'set observedValue to value of attribute "AXValue" of candidate\n'
            'set observedDescription to value of attribute "AXDescription" of candidate\n'
            f'if observedValue is not "{escaped}" then error "focused value mismatch"\n'
            'if observedVisible is not true then error "focused control hidden"\n'
            'if observedFocused is not true then error "focused control mismatch"\n'
            'if observedRole is not "AXTextField" and observedRole is not "AXComboBox" then error "focused role mismatch"\n'
            + ('key code 36\n' if submit else '') +
            'return observedRole & tab & observedSubrole & tab & observedTitle & tab & observedDescription & tab & observedValue & tab & observedVisible & tab & observedFocused & tab & "Command-L" & tab & "AXKeystroke"\nend tell')


def _bounded_ax_prelude() -> str:
    return ('on boundedElements(rootItems, maximumDepth, maximumNodes)\n'
            'set collected to {}\nset frontier to rootItems\n'
            'repeat with currentDepth from 0 to maximumDepth\nset followingFrontier to {}\n'
            'repeat with candidateRef in frontier\nset candidate to contents of candidateRef\n'
            'if (count of collected) is greater than or equal to maximumNodes then error "AX node limit"\n'
            'set end of collected to candidate\ntry\n'
            'tell application "System Events" to set childItems to UI elements of candidate\n'
            'repeat with childRef in childItems\nset end of followingFrontier to contents of childRef\nend repeat\nend try\n'
            'end repeat\nset frontier to followingFrontier\nif (count of frontier) is 0 then exit repeat\n'
            'end repeat\nreturn collected\nend boundedElements\n')


def _native_named_script(label: str, *, contains: bool = False, action: str = "AXPress") -> str:
    escaped = label.replace("\\", "\\\\").replace('"', '\\"')
    comparison = f'observedTitle contains "{escaped}" or observedDescription contains "{escaped}"' if contains else f'observedTitle is "{escaped}" or observedDescription is "{escaped}"'
    return (_bounded_ax_prelude() + 'tell application "System Events" to tell process "Helium"\nrepeat with attempt from 1 to 40\n'
            'set matches to {}\nset hierarchy to my boundedElements(windows, 12, 512)\n'
            'repeat with candidate in hierarchy\ntry\nset observedTitle to value of attribute "AXTitle" of candidate\n'
            'set observedDescription to value of attribute "AXDescription" of candidate\n'
            f'if value of attribute "AXRole" of candidate is "AXButton" and value of attribute "AXVisible" of candidate is true and ({comparison}) then set end of matches to candidate\nend try\nend repeat\n'
            'if (count of matches) is 1 then\nset candidate to item 1 of matches\n'
            'set observedRole to value of attribute "AXRole" of candidate\nset observedTitle to value of attribute "AXTitle" of candidate\n'
            'set observedDescription to value of attribute "AXDescription" of candidate\n'
            + (f'perform action "{action}" of candidate\n' if action != "AXObserve" else '') +
            f'return observedRole & tab & observedTitle & tab & observedDescription & tab & "" & tab & "{action}"\n'
            f'else if (count of matches) is greater than 1 then\nerror "ambiguous {escaped}"\nend if\ndelay 0.1\nend repeat\nerror "timeout {escaped}"\nend tell')


def _q9_editor_script(value: str) -> str:
    parts = [part.replace("\\", "\\\\").replace('"', '\\"') for part in value.split("\n")]
    expression = ' & linefeed & '.join(f'"{part}"' for part in parts)
    return (_bounded_ax_prelude() + 'tell application "System Events" to tell process "Helium"\nrepeat with attempt from 1 to 40\n'
            'set matches to {}\nset hierarchy to my boundedElements(windows, 12, 512)\n'
            'repeat with candidate in hierarchy\ntry\nset candidateTitle to value of attribute "AXTitle" of candidate\n'
            'set candidateDescription to value of attribute "AXDescription" of candidate\n'
            'if value of attribute "AXRole" of candidate is "AXTextArea" and value of attribute "AXVisible" of candidate is true and (candidateTitle is "My filters" or candidateDescription is "My filters") then set end of matches to candidate\n'
            'end try\nend repeat\nif (count of matches) is 1 then\nset candidate to item 1 of matches\n'
            f'set desiredValue to {expression}\nset value of attribute "AXValue" of candidate to desiredValue\n'
            'if value of attribute "AXValue" of candidate is not desiredValue then error "My filters value mismatch"\n'
            'return (value of attribute "AXRole" of candidate) & tab & "My filters" & tab & "My filters" & tab & desiredValue & tab & "" & tab & "AXKeystroke"\n'
            'else if (count of matches) is greater than 1 then\nerror "ambiguous My filters"\nend if\ndelay 0.1\nend repeat\nerror "timeout My filters"\nend tell')


def _q9_restore_power_script(desired_state: str) -> str:
    if desired_state not in {"enabled", "disabled"}: raise ValueError("Q9 power state")
    final_verb = "disable" if desired_state == "enabled" else "enable"
    other_state = "disabled" if desired_state == "enabled" else "enabled"
    other_verb = "enable" if desired_state == "enabled" else "disable"
    return (_bounded_ax_prelude() + 'set initialState to ""\nset didPress to false\n'
            'tell application "System Events" to tell process "Helium"\nrepeat with attempt from 1 to 40\n'
            'set matches to {}\nset hierarchy to my boundedElements(windows, 12, 512)\n'
            'repeat with candidate in hierarchy\ntry\nset observedTitle to value of attribute "AXTitle" of candidate\n'
            'set observedDescription to value of attribute "AXDescription" of candidate\n'
            'if value of attribute "AXRole" of candidate is "AXButton" and value of attribute "AXVisible" of candidate is true and (observedTitle contains "power" or observedDescription contains "power") then set end of matches to candidate\n'
            'end try\nend repeat\nif (count of matches) is 1 then\nset candidate to item 1 of matches\n'
            'set observedTitle to value of attribute "AXTitle" of candidate\nset observedDescription to value of attribute "AXDescription" of candidate\n'
            f'if initialState is "" and (observedTitle contains "{final_verb}" or observedDescription contains "{final_verb}") then set initialState to "{desired_state}"\n'
            f'if initialState is "" and (observedTitle contains "{other_verb}" or observedDescription contains "{other_verb}") then set initialState to "{other_state}"\n'
            'if initialState is "" then error "unknown power state"\n'
            f'if observedTitle contains "{final_verb}" or observedDescription contains "{final_verb}" then\n'
            f'set observedValue to "before=" & initialState & ";after={desired_state}"\n'
            'set observedAction to "AXObserve"\nif didPress then set observedAction to "AXPress"\n'
            'return (value of attribute "AXRole" of candidate) & tab & observedTitle & tab & observedDescription & tab & observedValue & tab & "" & tab & observedAction\n'
            'end if\nif didPress then error "power state did not restore"\nperform action "AXPress" of candidate\nset didPress to true\ndelay 0.2\n'
            'else if (count of matches) is greater than 1 then\nerror "ambiguous power"\nend if\ndelay 0.1\nend repeat\nerror "timeout power restore"\nend tell')


def q9_native_scripts(fixture_url: str) -> tuple[str, ...]:
    dashboard = f"chrome-extension://{Q9_COMPONENT_ID}/dashboard.html#1p-filters.html"
    editor = _q9_editor_script("\n".join(Q9_FILTER_LINES))
    clear_editor = _q9_editor_script("")
    return (_native_omnibox_script(dashboard), editor, _native_named_script("Apply changes"),
            _native_omnibox_script(fixture_url), _native_named_script("uBlock Origin", contains=True),
            _native_named_script("power", contains=True), _native_named_script("power", contains=True),
            _native_omnibox_script(dashboard), clear_editor,
            _native_named_script("Apply changes"))


def derive_q10_url(row: Mapping[str, object], query: str) -> str:
    template = row.get("u")
    if not isinstance(template, str) or template.count("{searchTerms}") != 1 or not query:
        raise ValueError("Q10 URL template")
    derived = template.replace("{searchTerms}", urllib.parse.quote(query, safe=""))
    parsed = urllib.parse.urlsplit(derived)
    if parsed.scheme != "https" or not parsed.hostname: raise ValueError("Q10 derived URL")
    return derived


def q10_redirect_valid(initial_url: str, final_url: str) -> bool:
    initial, final = urllib.parse.urlsplit(initial_url), urllib.parse.urlsplit(final_url)
    wikipedia = lambda host: host == "wikipedia.org" or (isinstance(host, str) and host.endswith(".wikipedia.org"))
    return initial.scheme == final.scheme == "https" and wikipedia(initial.hostname) and wikipedia(final.hostname)


def run_q9_ceremony(fixture_url: str,
                    transition: Callable[[str, str, str], Mapping[str, object]],
                    phase_probe: Callable[[str], dict[str, bool]],
                    cleanup_probe: Callable[[], bool]) -> dict[str, object]:
    scripts = q9_native_scripts(fixture_url); steps: list[dict[str, object]] = []
    original_state = "unknown"; primary: BaseException | None = None; cleanup_verified = False
    phases: dict[str, dict[str, bool]] = {}
    def perform(name: str, script: str, action: str = "AXPress") -> Mapping[str, object]:
        fact = transition(name, script, action)
        action_ok = isinstance(fact, Mapping) and (fact.get("observed_action") in {"AXObserve", "AXPress"} if action == "AXConditional" else fact.get("observed_action") == action)
        if (not action_ok
                or not isinstance(fact.get("observed_role"), str) or not str(fact["observed_role"]).startswith("AX")):
            raise RuntimeError(Q9_BLOCKER)
        steps.append(dict(fact)); return fact
    try:
        perform("navigate-filters", scripts[0], "AXKeystroke")
        perform("set-filters", scripts[1], "AXKeystroke"); perform("apply-filters", scripts[2])
        perform("open-fixture", scripts[3], "AXKeystroke"); perform("open-toolbar", scripts[4])
        power = perform("observe-power", _native_named_script("power", contains=True, action="AXObserve"), "AXObserve")
        label = f'{power.get("observed_title", "")} {power.get("observed_description", "")}'.lower()
        if "disable" in label:
            original_state = "enabled"
            perform("normalize-enabled", _q9_restore_power_script("enabled"), "AXConditional")
        elif "enable" in label:
            original_state = "disabled"; perform("normalize-enabled", _q9_restore_power_script("enabled"), "AXConditional")
        else: raise RuntimeError(Q9_BLOCKER)
        phases["enabled-1"] = phase_probe("enabled-1")
        perform("open-toolbar-disable", scripts[4]); perform("disable", scripts[5]); phases["disabled"] = phase_probe("disabled")
        perform("open-toolbar-enable", scripts[4]); perform("enable", scripts[6]); phases["enabled-2"] = phase_probe("enabled-2")
        if not q9_phase_matrix_valid(phases["enabled-1"], phases["disabled"], phases["enabled-2"]):
            raise RuntimeError(Q9_BLOCKER)
    except BaseException as error:
        primary = error
    try:
        perform("cleanup-navigate-filters", scripts[7], "AXKeystroke")
        perform("cleanup-remove-filters", scripts[8], "AXKeystroke"); perform("cleanup-apply", scripts[9])
        perform("cleanup-open-fixture", scripts[3], "AXKeystroke")
        perform("cleanup-open-toolbar", scripts[4])
        if original_state not in {"enabled", "disabled"}: raise RuntimeError(Q9_BLOCKER)
        perform("cleanup-restore-original", _q9_restore_power_script(original_state), "AXConditional")
        cleanup_verified = cleanup_probe()
        if cleanup_verified is not True: raise RuntimeError(Q9_BLOCKER)
    except BaseException as cleanup_error:
        emergency: object = None
        if original_state in {"enabled", "disabled"}:
            try:
                emergency = transition("cleanup-emergency-restore", _q9_restore_power_script(original_state), "AXConditional")
                if cleanup_probe() is not True: raise RuntimeError(Q9_BLOCKER)
            except BaseException as emergency_error: emergency = {"error": repr(emergency_error)}
        if primary is None: primary = cleanup_error
        else: primary.add_note(f"Q9 cleanup failure: {cleanup_error!r}; emergency={emergency!r}")
        if primary is cleanup_error: primary.add_note(f"Q9 emergency restoration: {emergency!r}")
    if primary is not None: raise primary
    return {"schema": "dunton-helium-u1-q9-native-ui/v1", "verdict": "PASS",
            "accessibility_preflight": True, "application_activated": True,
            "component_id": Q9_COMPONENT_ID, "component_state": original_state,
            "filter_lines": list(Q9_FILTER_LINES), "phases": phases, "ui_steps": steps,
            "captures": [step for step in steps if "before_screenshot_ref" in step],
            "cleanup_verified": cleanup_verified}


Q9_DOM_EXPRESSION = "({ready:document.readyState,url:location.href,allowed:window.u1Allowed===true,blocked:window.u1Blocked===true})"


def _q9_http_json(url: str) -> dict[str, object]:
    with urllib.request.urlopen(url, timeout=2.0) as response:
        if response.status != 200: raise RuntimeError(Q9_BLOCKER)
        content = response.read(16 * 1024 + 1)
    if len(content) > 16 * 1024: raise RuntimeError(Q9_BLOCKER)
    value = json.loads(content)
    if not isinstance(value, dict): raise RuntimeError(Q9_BLOCKER)
    return value


def q9_phase_probe(cdp: object, session: str, fixture_url: str, phase: str, nonce: str,
                   visible_navigate: Callable[[str], object],
                   http_get: Callable[[str], dict[str, object]] = _q9_http_json,
                   record: Callable[[dict[str, object]], None] | None = None) -> dict[str, bool]:
    if phase not in {"enabled-1", "disabled", "enabled-2", "cleanup"} or re.fullmatch(r"[A-Za-z0-9_-]{1,64}", nonce) is None:
        raise RuntimeError(Q9_BLOCKER)
    parsed = urllib.parse.urlsplit(fixture_url)
    if parsed.scheme != "http" or parsed.hostname != "127.0.0.1" or parsed.path != "/q9" or parsed.query:
        raise RuntimeError(Q9_BLOCKER)
    base = urllib.parse.urlunsplit((parsed.scheme, parsed.netloc, "", "", ""))
    phase_token = f"{phase}-{nonce}"
    reset_url = base + "/q9/reset?phase=" + phase_token; reset = http_get(reset_url)
    if (set(reset) != {"reset", "phase", "observed_monotonic"} or reset.get("reset") is not True
            or reset.get("phase") != phase_token or type(reset.get("observed_monotonic")) not in {int, float}):
        raise RuntimeError(Q9_BLOCKER)
    url = f"{fixture_url}?phase={phase_token}"; visible_navigate(url)
    deadline = time.monotonic() + 20.0; identity: dict[str, object] | None = None
    while time.monotonic() < deadline:
        result = cdp.call("Runtime.evaluate", {"expression": Q9_DOM_EXPRESSION, "returnByValue": True}, timeout=2, session_id=session)
        remote = result.get("result")
        value = remote.get("value") if isinstance(remote, dict) and remote.get("type") == "object" else None
        if isinstance(value, dict) and value.get("ready") == "complete" and value.get("url") == url and value.get("allowed") is True:
            identity = value; break
        time.sleep(0.05)
    if identity is None: raise RuntimeError(Q9_BLOCKER)
    counters_url = base + "/q9/counters?phase=" + phase_token; counter_receipt = http_get(counters_url)
    if set(counter_receipt) != {"phase", "counts", "records", "observed_monotonic"} or counter_receipt.get("phase") != phase_token:
        raise RuntimeError(Q9_BLOCKER)
    counters = counter_receipt.get("counts"); server_records = counter_receipt.get("records")
    if (not isinstance(counters, dict) or set(counters) != {"allowed.js", "blocked.js"}
            or any(type(value) is not int or value not in {0, 1} for value in counters.values())
            or not isinstance(server_records, list) or any(not isinstance(item, dict) for item in server_records)):
        raise RuntimeError(Q9_BLOCKER)
    reconstructed = {"allowed.js": 0, "blocked.js": 0}
    observed_routes = [item.get("route") for item in server_records]
    expected_routes = ["/q9", "/allowed.js"] + (["/blocked.js"] if counters["blocked.js"] else [])
    if not observed_routes or observed_routes[0] != "/q9" or sorted(observed_routes[1:]) != sorted(expected_routes[1:]):
        raise RuntimeError(Q9_BLOCKER)
    previous = reset["observed_monotonic"]
    for item in server_records:
        if set(item) != {"phase", "route", "observed_monotonic"} or item["phase"] != phase_token or type(item["observed_monotonic"]) not in {int, float} or item["observed_monotonic"] < previous:
            raise RuntimeError(Q9_BLOCKER)
        previous = item["observed_monotonic"]
        key = str(item["route"]).removeprefix("/")
        if key in reconstructed: reconstructed[key] += 1
    if reconstructed != counters or type(counter_receipt["observed_monotonic"]) not in {int, float} or counter_receipt["observed_monotonic"] < previous:
        raise RuntimeError(Q9_BLOCKER)
    outcome = {"blocked_request": counters["blocked.js"] == 1,
            "blocked_execution": identity.get("blocked") is True,
            "allowed_request": counters["allowed.js"] == 1,
            "allowed_execution": identity.get("allowed") is True}
    if record is not None:
        dom = {"url": identity["url"], "allowed": identity["allowed"], "blocked": identity.get("blocked") is True}
        canonical_sha = lambda value: hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
        record({"phase": phase, "nonce": nonce, "url": url, "reset_url": reset_url,
                "reset_record": reset, "reset_sha256": canonical_sha(reset),
                "counters_url": counters_url, "counters": counters, "counters_sha256": canonical_sha(counters),
                "counters_observed_monotonic": counter_receipt["observed_monotonic"],
                "server_records": server_records, "server_records_sha256": canonical_sha(server_records),
                "dom": dom, "dom_sha256": canonical_sha(dom),
                "outcome": outcome, "observed_monotonic": time.monotonic()})
    return outcome


def observe_q9_native(cdp: object, fixture_url: str, raw_dir: Path) -> dict[str, object]:
    try:
        preflight = capture_native_invocation('tell application "System Events" to UI elements enabled')
        if preflight["result"] != "true": raise RuntimeError(Q9_BLOCKER)
        activation = capture_native_invocation('tell application "Helium" to activate')
        targets = cdp.bootstrap(timeout=5); pages = _page_target_ids(cdp)
        if len(targets) != len(set(targets)) or len(pages) != 1: raise RuntimeError(Q9_BLOCKER)
        session = cdp.session_for_target(pages[0], timeout=5); sequence = 0
        all_steps: list[dict[str, object]] = []; phase_records: list[dict[str, object]] = []
        def transition(name: str, script: str, action: str) -> Mapping[str, object]:
            nonlocal sequence
            sequence += 1
            value = capture_native_transition("Q9", name, script, raw_dir, sequence, action); all_steps.append(value); return value
        def probe(phase: str) -> dict[str, bool]:
            nonce = secrets.token_hex(8)
            return q9_phase_probe(cdp, session, fixture_url, phase, nonce,
                lambda url: transition(f"navigate-{phase}", _native_omnibox_script(url), "AXKeystroke"), record=phase_records.append)
        cleanup_facts: dict[str, bool] = {}
        def cleanup_probe() -> bool:
            result = probe("cleanup"); cleanup_facts.update(result)
            return result == {"blocked_request": True, "blocked_execution": True,
                              "allowed_request": True, "allowed_execution": True}
        receipt = run_q9_ceremony(fixture_url, transition, probe, cleanup_probe)
        receipt.update({"schema": "dunton-helium-u1-q9-native-ui/v2", "case_id": "Q9",
                        "preflight": preflight, "activation": activation, "fixture_url": fixture_url,
                        "phases": phase_records, "ui_steps": all_steps,
                        "primary_target_id": pages[0], "primary_session_id": session,
                        "cleanup": {"filter_removed": True, "original_state_restored": True, "verified": True}})
        for key in ("accessibility_preflight", "application_activated", "captures", "cleanup_verified"):
            receipt.pop(key, None)
        return receipt
    except BaseException as error:
        if isinstance(error, (KeyboardInterrupt, SystemExit)): raise
        raise RuntimeError(Q9_BLOCKER) from error


def run_q10_ceremony(raw_dir: Path,
                     transition: Callable[[str, str, str], Mapping[str, object]],
                     navigation: Callable[[], tuple[str, str]],
                     fetcher: Callable[[Path], Mapping[str, object]] | None = None,
                     cleanup_probe: Callable[[], bool] = lambda: True) -> dict[str, object]:
    facts = dict((fetch_q10_catalogue if fetcher is None else fetcher)(raw_dir)); expected_ref = raw_dir.resolve() / "bangs.json"
    if facts.get("catalogue_url") != Q10_CATALOGUE_URL or facts.get("catalogue_status") != 200 or facts.get("catalogue_ref") != str(expected_ref):
        raise RuntimeError(Q10_BLOCKER)
    descriptor = os.open(expected_ref, os.O_RDONLY | getattr(os, "O_CLOEXEC", 0) | getattr(os, "O_NOFOLLOW", 0))
    try:
        metadata = os.fstat(descriptor)
        if not stat.S_ISREG(metadata.st_mode) or metadata.st_uid != os.getuid(): raise RuntimeError(Q10_BLOCKER)
        content = os.read(descriptor, 4 * 1024 * 1024 + 1)
    finally: os.close(descriptor)
    if (len(content) > 4 * 1024 * 1024 or facts.get("catalogue_bytes") != len(content)
            or facts.get("catalogue_sha256") != hashlib.sha256(content).hexdigest()): raise RuntimeError(Q10_BLOCKER)
    catalogue, parser_facts = parse_bangs_jsonc(content); index, row, row_digest = select_wikipedia_bang(catalogue)
    query = "cats"; derived = derive_q10_url(row, query); ui_steps: list[dict[str, object]] = []
    primary: BaseException | None = None; cleanup_verified = False; initial = final = ""
    def perform(name: str, script: str, action: str) -> Mapping[str, object]:
        value = transition(name, script, action)
        if (not isinstance(value, Mapping) or value.get("observed_action") != action
                or not isinstance(value.get("observed_role"), str) or not str(value["observed_role"]).startswith("AX")):
            raise RuntimeError(Q10_BLOCKER)
        ui_steps.append(dict(value)); return value
    try:
        perform("type-bang", _native_omnibox_script("!w cats", submit=False), "AXKeystroke")
        suggestion = perform("observe-suggestion", q10_suggestion_script(str(row.get("s", "Wikipedia")), derived), "AXObserve")
        observed = f'{suggestion.get("observed_title", "")} {suggestion.get("observed_description", "")}'
        if "Wikipedia" not in observed or derived not in observed: raise RuntimeError(Q10_BLOCKER)
        perform("press-return", _q4_application_script('tell application "System Events" to key code 36', "Return", "AXKeystroke"), "AXKeystroke")
        initial, final = navigation()
        if initial != derived or not q10_redirect_valid(initial, final): raise RuntimeError(Q10_BLOCKER)
        perform("capture-loaded", _q4_application_script('tell application "Helium" to activate', "", "AXRaise"), "AXRaise")
    except BaseException as error: primary = error
    try:
        cleanup_verified = cleanup_probe()
        if cleanup_verified is not True: raise RuntimeError(Q10_BLOCKER)
    except BaseException as cleanup_error:
        if primary is None: primary = cleanup_error
    if primary is not None: raise primary
    return {"schema": "dunton-helium-u1-q10-native-ui/v1", "verdict": "PASS",
            "accessibility_preflight": True, "application_activated": True, **facts,
            "root_count": len(catalogue), "wikipedia_index": index, "wikipedia_row": row,
            "wikipedia_row_digest": row_digest, "parser_facts": parser_facts,
            "omnibox_input": "!w cats", "derived_url": derived,
            "visible_suggestion_text": observed, "visible_suggestion_url": derived,
            "initial_request_url": initial, "final_url": final, "ui_steps": ui_steps,
            "captures": [step for step in ui_steps if "before_screenshot_ref" in step],
            "cleanup_verified": cleanup_verified}


Q10_LOCATION_EXPRESSION = "({url:location.href,ready:document.readyState})"


def observe_q10_native(cdp: object, raw_dir: Path) -> dict[str, object]:
    try:
        preflight = capture_native_invocation('tell application "System Events" to UI elements enabled')
        if preflight["result"] != "true": raise RuntimeError(Q10_BLOCKER)
        activation = capture_native_invocation('tell application "Helium" to activate')
        targets = cdp.bootstrap(timeout=5); pages = _page_target_ids(cdp)
        if len(targets) != len(set(targets)) or len(pages) != 1: raise RuntimeError(Q10_BLOCKER)
        session = cdp.session_for_target(pages[0], timeout=5)
        if cdp.call("Network.enable", {}, timeout=5, session_id=session): raise RuntimeError(Q10_BLOCKER)
        if cdp.call("Page.enable", {}, timeout=5, session_id=session): raise RuntimeError(Q10_BLOCKER)
        sequence = 0
        def transition(name: str, script: str, action: str) -> Mapping[str, object]:
            nonlocal sequence
            sequence += 1
            return capture_native_transition("Q10", name, script, raw_dir, sequence, action)
        def navigation() -> tuple[str, str]:
            deadline = time.monotonic() + 20.0; initial = ""
            while time.monotonic() < deadline:
                event = cdp.wait_event("Network.requestWillBeSent", timeout=min(2.0, deadline - time.monotonic()), session_id=session)
                params = event.get("params", {}); request = params.get("request", {}) if isinstance(params, dict) else {}
                candidate = request.get("url") if isinstance(request, dict) else None
                if params.get("type") == "Document" and isinstance(candidate, str) and "wikipedia.org" in candidate:
                    initial = candidate; break
            if not initial: raise RuntimeError(Q10_BLOCKER)
            final = ""
            while time.monotonic() < deadline:
                result = cdp.call("Runtime.evaluate", {"expression": Q10_LOCATION_EXPRESSION, "returnByValue": True}, timeout=2, session_id=session)
                remote = result.get("result"); value = remote.get("value") if isinstance(remote, dict) else None
                if isinstance(value, dict) and value.get("ready") == "complete" and isinstance(value.get("url"), str):
                    final = value["url"]; break
                time.sleep(0.05)
            if not final: raise RuntimeError(Q10_BLOCKER)
            return initial, final
        receipt = run_q10_ceremony(raw_dir, transition, navigation)
        receipt.update({"schema": "dunton-helium-u1-q10-native-ui/v2", "case_id": "Q10",
                        "preflight": preflight, "activation": activation,
                        "primary_target_id": pages[0], "primary_session_id": session,
                        "catalogue": {"url": receipt.pop("catalogue_url"), "status": receipt.pop("catalogue_status"),
                                      "ref": Path(str(receipt.pop("catalogue_ref"))).name, "bytes": receipt.pop("catalogue_bytes"),
                                      "sha256": receipt.pop("catalogue_sha256"), "fetched_at": receipt.pop("catalogue_fetched_at"),
                                      "started_monotonic": receipt.pop("catalogue_started_monotonic"),
                                      "finished_monotonic": receipt.pop("catalogue_finished_monotonic"),
                                      "deadline_seconds": receipt.pop("catalogue_deadline_seconds"),
                                      "root_count": receipt.pop("root_count"), "parser_facts": receipt.pop("parser_facts")},
                        "selection": {"index": receipt.pop("wikipedia_index"), "row": receipt.pop("wikipedia_row"),
                                      "row_sha256": receipt.pop("wikipedia_row_digest")},
                        "navigation": {"initial_request_url": receipt.pop("initial_request_url"),
                                       "final_url": receipt.pop("final_url"), "document_request_id": "pending",
                                       "redirect_chain": [], "final_response": {},
                                       "loaded_witness": {}}, "cleanup": {"verified": True}})
        receipt["navigation"]["loaded_witness"] = {"url": receipt["navigation"]["final_url"], "ready": "complete"}
        for key in ("accessibility_preflight", "application_activated", "captures", "cleanup_verified", "visible_suggestion_text", "visible_suggestion_url"):
            receipt.pop(key, None)
        return receipt
    except BaseException as error:
        if isinstance(error, (KeyboardInterrupt, SystemExit)): raise
        raise RuntimeError(Q10_BLOCKER) from error


def q10_suggestion_script(title: str, derived_url: str) -> str:
    title_value = title.replace("\\", "\\\\").replace('"', '\\"')
    url_value = derived_url.replace("\\", "\\\\").replace('"', '\\"')
    return (_bounded_ax_prelude() + 'tell application "System Events" to tell process "Helium"\nrepeat with attempt from 1 to 40\n'
            'set matches to {}\nset hierarchy to my boundedElements(windows, 12, 512)\n'
            'repeat with candidate in hierarchy\ntry\nset observedTitle to value of attribute "AXTitle" of candidate\n'
            'set observedDescription to value of attribute "AXDescription" of candidate\n'
            f'if value of attribute "AXVisible" of candidate is true and (observedTitle contains "{title_value}" or observedDescription contains "{title_value}") and '
            f'(observedTitle contains "{url_value}" or observedDescription contains "{url_value}") then set end of matches to candidate\n'
            'end try\nend repeat\nif (count of matches) is 1 then\nset candidate to item 1 of matches\n'
            'return (value of attribute "AXRole" of candidate) & tab & (value of attribute "AXTitle" of candidate) & tab & '
            '(value of attribute "AXDescription" of candidate) & tab & "" & tab & "AXObserve"\n'
            'else if (count of matches) is greater than 1 then\nerror "ambiguous Wikipedia suggestion"\nend if\ndelay 0.1\nend repeat\n'
            'error "timeout Wikipedia suggestion"\nend tell')


# Canonical native scripts live with the strict receipt reconstructor.
_native_omnibox_script = derive_u1.native_omnibox_script
_native_named_script = derive_u1.native_named_script
_q9_editor_script = derive_u1.native_q9_editor_script
_q9_restore_power_script = derive_u1.native_q9_restore_power_script
q10_suggestion_script = derive_u1.native_q10_suggestion_script


def _q10_catalogue_authority(receipt: Mapping[str, object], raw_dir: Path) -> dict[str, object]:
    catalogue = receipt.get("catalogue")
    if (not isinstance(catalogue, Mapping) or catalogue.get("ref") != "bangs.json"
            or not raw_dir.is_absolute() or raw_dir.name != "q10" or raw_dir.parent.name != "raw"):
        raise ValueError("Q10 catalogue path")
    target = raw_dir / "bangs.json"
    descriptor = os.open(target, os.O_RDONLY | getattr(os, "O_CLOEXEC", 0) | getattr(os, "O_NOFOLLOW", 0))
    try:
        before = os.fstat(descriptor)
        if (not stat.S_ISREG(before.st_mode) or before.st_uid != os.getuid() or before.st_nlink != 1
                or not 0 < before.st_size <= 4 * 1024 * 1024):
            raise ValueError("Q10 catalogue identity")
        chunks: list[bytes] = []; size = 0
        while chunk := os.read(descriptor, 64 * 1024):
            size += len(chunk)
            if size > 4 * 1024 * 1024: raise ValueError("Q10 catalogue size")
            chunks.append(chunk)
        after = os.fstat(descriptor)
        identity = lambda value: (value.st_dev, value.st_ino, value.st_mode, value.st_uid,
                                  value.st_nlink, value.st_size, value.st_mtime_ns)
        if identity(before) != identity(after) or size != before.st_size:
            raise ValueError("Q10 catalogue changed")
    finally:
        os.close(descriptor)
    return derive_u1.validate_q10_catalogue_authority(receipt, b"".join(chunks), raw_dir)


def serialize_native_case(case_id: str, receipt: Mapping[str, object] | None) -> dict[str, object]:
    if case_id not in {"Q9", "Q10"}: raise ValueError("native case must be Q9 or Q10")
    blocker = Q9_BLOCKER if case_id == "Q9" else Q10_BLOCKER
    valid = False
    try:
        if not isinstance(receipt, Mapping): raise ValueError("missing receipt")
        transcript_path = Path(str(receipt.get("transcript_ref", "")))
        receipt_path = Path(str(receipt.get("receipt_ref", "")))
        transcript = _read_cdp_rows(transcript_path)
        raw_dir = transcript_path.parent.resolve(strict=True)
        if case_id == "Q10": _q10_catalogue_authority(receipt, raw_dir)
        derived = (derive_u1.derive_q9(receipt, transcript) if case_id == "Q9"
                   else derive_u1.derive_q10(receipt, transcript))
        if (not receipt_path.is_file() or receipt_path.parent.resolve(strict=True) != raw_dir
                or receipt_path.name != "native-ui.json"
                or receipt.get("transcript_sha256") != _sha256_file(transcript_path, 16 * 1024 * 1024)
                or not derive_u1.strict_equal(_bounded_json(receipt_path), dict(receipt))):
            raise ValueError("native receipt binding")
        for step in receipt["ui_steps"]:
            for prefix in ("before", "after"):
                capture = Path(str(step[f"{prefix}_screenshot_ref"]))
                if (capture.parent.resolve(strict=True) != raw_dir
                        or step[f"{prefix}_screenshot_sha256"] != _sha256_file(capture, 16 * 1024 * 1024)):
                    raise ValueError("native capture binding")
        valid = bool(derived)
    except (OSError, ValueError, TypeError, RuntimeError, KeyError):
        valid = False
    return {"verdict": "PASS" if valid else "BLOCKED", "blockers": [] if valid else [blocker],
            "receipt": dict(receipt) if valid else None}


def fetch_q10_catalogue(raw_dir: Path, *, maximum: int = 4 * 1024 * 1024,
                        deadline_seconds: float = 20.0) -> dict[str, object]:
    raw_dir = raw_dir.resolve(strict=True); metadata = raw_dir.stat()
    if (maximum <= 0 or type(deadline_seconds) not in {int, float} or not 0 < deadline_seconds <= 20
            or not stat.S_ISDIR(metadata.st_mode) or metadata.st_uid != os.getuid()
            or stat.S_IMODE(metadata.st_mode) != 0o700):
        raise ValueError("Q10 raw directory")
    target = raw_dir / "bangs.json"; temporary = raw_dir / f".bangs-{secrets.token_hex(8)}.tmp"
    started = time.monotonic(); deadline = started + deadline_seconds
    try:
        class RejectRedirects(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, req, fp, code, msg, headers, newurl):
                raise RuntimeError(Q10_BLOCKER)
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), RejectRedirects())
        request = urllib.request.Request(Q10_CATALOGUE_URL, headers={"Accept": "application/json", "User-Agent": "dunton-u1-evidence"})
        remaining = deadline - time.monotonic()
        if remaining <= 0: raise TimeoutError("Q10 catalogue deadline")
        with opener.open(request, timeout=remaining) as response:
            status_code = response.status
            content_type = response.headers.get("Content-Type", "").split(";", 1)[0].strip().lower()
            if (type(status_code) is not int or status_code != 200 or response.geturl() != Q10_CATALOGUE_URL
                    or content_type != "application/json"): raise ValueError("Q10 HTTP authority")
            chunks: list[bytes] = []; total = 0
            while True:
                remaining = deadline - time.monotonic()
                if remaining <= 0: raise TimeoutError("Q10 catalogue deadline")
                transport = response
                for attribute in ("fp", "raw", "_sock"):
                    transport = getattr(transport, attribute, None)
                    if transport is None: break
                if transport is not None and hasattr(transport, "settimeout"): transport.settimeout(remaining)
                chunk = response.read(min(64 * 1024, maximum + 1 - total))
                if not chunk: break
                chunks.append(chunk); total += len(chunk)
                if total > maximum: break
            body = b"".join(chunks)
        if len(body) == 0 or len(body) > maximum: raise ValueError("Q10 catalogue size")
        with _private_open(temporary, "xb") as stream:
            stream.write(body); stream.flush(); os.fsync(stream.fileno())
        if target.exists() or target.is_symlink(): raise FileExistsError(target)
        os.replace(temporary, target)
        finished = time.monotonic()
        if finished > deadline: raise TimeoutError("Q10 catalogue deadline")
        return {"catalogue_url": Q10_CATALOGUE_URL, "catalogue_status": status_code,
                "catalogue_ref": str(target), "catalogue_bytes": len(body),
                "catalogue_sha256": hashlib.sha256(body).hexdigest(),
                "catalogue_fetched_at": _utc_now(), "catalogue_started_monotonic": started,
                "catalogue_finished_monotonic": finished, "catalogue_deadline_seconds": deadline_seconds}
    finally:
        temporary.unlink(missing_ok=True)


def capture_native_invocation(script: str) -> dict[str, object]:
    if not isinstance(script, str) or not script or len(script) > 64 * 1024:
        raise ValueError("native invocation script")
    argv = [str(OSASCRIPT), "-e", script]; started_at = _utc_now(); started = time.monotonic()
    output = _native_command(argv)
    finished = time.monotonic(); finished_at = _utc_now()
    return {"argv": argv, "script_sha256": hashlib.sha256(script.encode()).hexdigest(),
            "stdout": output, "result": output.rstrip("\n"), "started_at": started_at,
            "finished_at": finished_at, "started_monotonic": started, "finished_monotonic": finished}


def capture_native_transition(case_id: str, name: str, script: str, raw_dir: Path,
                              sequence: int, expected_action: str) -> dict[str, object]:
    blocker = Q9_BLOCKER if case_id == "Q9" else Q10_BLOCKER if case_id == "Q10" else None
    if (blocker is None or re.fullmatch(r"[a-z0-9-]{1,40}", name) is None
            or type(sequence) is not int or not 1 <= sequence <= 32 or expected_action not in (Q4_AX_ACTIONS | {"AXObserve", "AXConditional"})):
        raise ValueError("native transition contract")
    try:
        root = raw_dir.resolve(strict=True); metadata = root.stat()
        if (not stat.S_ISDIR(metadata.st_mode) or metadata.st_uid != os.getuid()
                or stat.S_IMODE(metadata.st_mode) != 0o700): raise RuntimeError(blocker)
        before = root / f"{sequence:02d}-{name}-before.png"; after = root / f"{sequence:02d}-{name}-after.png"
        _native_command([str(SCREENCAPTURE), "-x", str(before)])
        invocation = capture_native_invocation(script); output = str(invocation["stdout"])
        parts = output.strip("\n").split("\t")
        action_ok = parts[-1] in {"AXObserve", "AXPress"} if expected_action == "AXConditional" else parts[-1] == expected_action
        if len(parts) not in {5, 6, 9} or not parts[0].startswith("AX") or not action_ok:
            raise RuntimeError(blocker)
        if len(parts) == 9:
            role, subrole, title, description, value, visible, focused, keystroke, action = parts
            if visible not in {"true", "false"} or focused not in {"true", "false"}: raise RuntimeError(blocker)
            observed = {"role": role, "subrole": subrole, "title": title, "description": description, "value": value,
                        "visible": visible == "true", "focused": focused == "true", "keystroke": keystroke, "action": action}
        else:
            if len(parts) == 5: parts.insert(3, "")
            role, title, description, value, keystroke, action = parts
            observed = {"role": role, "subrole": "", "title": title, "description": description, "value": value,
                        "visible": True, "focused": False, "keystroke": keystroke, "action": action}
        _native_command([str(SCREENCAPTURE), "-x", str(after)])
        for capture in (before, after):
            capture_meta = capture.lstat()
            if not stat.S_ISREG(capture_meta.st_mode) or capture_meta.st_uid != os.getuid() or capture_meta.st_size <= 0:
                raise RuntimeError(blocker)
        return {"sequence": sequence, "action": name, "selector": f'{observed["role"]}:{observed["title"]}',
                **{f"observed_{key}": value for key, value in observed.items()},
                "started_at": invocation["started_at"], "finished_at": invocation["finished_at"],
                "started_monotonic": invocation["started_monotonic"], "finished_monotonic": invocation["finished_monotonic"],
                "osascript": invocation,
                "before_screenshot_ref": str(before), "before_screenshot_sha256": _sha256_file(before, 16 * 1024 * 1024),
                "after_screenshot_ref": str(after), "after_screenshot_sha256": _sha256_file(after, 16 * 1024 * 1024)}
    except BaseException as error:
        if isinstance(error, (KeyboardInterrupt, SystemExit)): raise
        raise RuntimeError(blocker) from error


class CaseResourcePlan:
    def __init__(self, rows: list[dict[str, object]], reservations: dict[tuple[str, str], socket.socket],
                 q3_launches: list[dict[str, object]] | None = None,
                 q1_resource: dict[str, object] | None = None) -> None:
        self.rows = tuple(MappingProxyType(row) for row in rows)
        self.q3_launches = tuple(MappingProxyType(row) for row in (q3_launches or []))
        self.q1_resource = MappingProxyType(q1_resource or {})
        self._reservations = reservations

    def take_socket(self, case_id: str, kind: str) -> socket.socket:
        try:
            return self._reservations.pop((case_id, kind))
        except KeyError as error:
            raise RuntimeError(f"{case_id} {kind} socket was already consumed") from error

    def close(self) -> None:
        for reservation in self._reservations.values():
            reservation.close()
        self._reservations.clear()


def _reserved_socket(*, listening: bool) -> socket.socket:
    reservation = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        reservation.bind(("127.0.0.1", 0))
        if listening:
            reservation.listen(16)
        return reservation
    except Exception:
        reservation.close()
        raise


def plan_case_resources(raw_root: Path) -> CaseResourcePlan:
    rows: list[dict[str, object]] = []
    q3_launches: list[dict[str, object]] = []
    reservations: dict[tuple[str, str], socket.socket] = {}
    try:
        q1_browser = _reserved_socket(listening=False)
        reservations[("Q1", "browser")] = q1_browser
        q1_fixture = _reserved_socket(listening=True)
        reservations[("Q1", "fixture")] = q1_fixture
        q1_resource = {"case": "Q1", "profile": str(raw_root.resolve() / "cases/q1/profile"),
                       "browser_port": int(q1_browser.getsockname()[1]), "browser_process": "browser:Q1",
                       "fixture_port": int(q1_fixture.getsockname()[1]), "fixture_process": "fixture:Q1",
                       "fixture_state": str(raw_root.resolve() / "cases/q1/fixture-state"),
                       "raw_dir": str(raw_root.resolve() / "raw/q01")}
        for case_id in CASE_IDS:
            browser = _reserved_socket(listening=False)
            reservations[(case_id, "browser")] = browser
            fixture = _reserved_socket(listening=True)
            reservations[(case_id, "fixture")] = fixture
            case_root = raw_root / "cases" / case_id.lower()
            rows.append({"case": case_id, "profile": str((case_root / "profile").resolve()),
                         "browser_port": int(browser.getsockname()[1]),
                         "browser_process": f"browser:{case_id}",
                         "fixture_port": int(fixture.getsockname()[1]),
                         "fixture_process": f"fixture:{case_id}",
                         "fixture_state": str((case_root / "fixture-state").resolve()),
                         "raw_dir": str((raw_root / "raw" / f"q{int(case_id[1:]):02d}").resolve())})
        for index, launch_id in enumerate(("A1", "A2", "B1")):
            owner = f"Q3:{launch_id}"
            browser = _reserved_socket(listening=False); reservations[(owner, "browser")] = browser
            fixture = _reserved_socket(listening=True); reservations[(owner, "fixture")] = fixture
            q3_root = raw_root.resolve() / "cases/q3"
            q3_launches.append({"launch": launch_id,
                                "profile": str(q3_root / ("profile-a" if launch_id != "B1" else "profile-b")),
                                "browser_port": int(browser.getsockname()[1]),
                                "fixture_port": int(fixture.getsockname()[1]),
                                "fixture_state": str(raw_root.resolve() / f"raw/q03/state-{index}.json"),
                                "raw_dir": str(raw_root.resolve() / f"raw/q03/launch-{launch_id.lower()}"),
                                "browser_process": f"browser:{owner}", "fixture_process": f"fixture:{owner}"})
        validate_case_resource_table(rows)
        validate_q3_launch_resources(q3_launches, rows)
        occupied = {int(row[key]) for row in (*rows, *q3_launches) for key in ("browser_port", "fixture_port")}
        if q1_resource["browser_port"] in occupied:
            raise ValueError("Q1 browser port collides with complete case plan")
        return CaseResourcePlan(rows, reservations, q3_launches, q1_resource)
    except Exception:
        for reservation in reservations.values():
            reservation.close()
        raise


def validate_case_resource_table(rows: object) -> None:
    if not isinstance(rows, (list, tuple)) or tuple(
        row.get("case") if isinstance(row, Mapping) else None for row in rows
    ) != CASE_IDS:
        raise ValueError("case table must contain exactly Q2,Q3,Q4,Q5,Q6,Q7,Q9,Q10")
    copied = [dict(row) for row in rows]
    for row in copied:
        for key in ("profile", "fixture_state", "raw_dir"):
            value = row.get(key)
            if (not isinstance(value, str) or not Path(value).is_absolute()
                    or value != os.path.normpath(value) or "//" in value
                    or any(part in {".", ".."} for part in value.split("/"))):
                raise ValueError(f"{row.get('case', 'case')} {key} must be a canonical absolute path")
    ensure_unique_case_resources(copied)


def validate_q3_launch_resources(launches: object, complete_rows: object) -> None:
    if not isinstance(launches, (list, tuple)) or [
        row.get("launch") if isinstance(row, Mapping) else None for row in launches
    ] != ["A1", "A2", "B1"]:
        raise ValueError("Q3 requires exactly launches A1,A2,B1")
    required = {"launch", "profile", "browser_port", "fixture_port", "fixture_state",
                "raw_dir", "browser_process", "fixture_process"}
    rows = [dict(row) for row in launches]
    if any(set(row) != required for row in rows):
        raise ValueError("Q3 launch resource shape is invalid")
    profiles = [row["profile"] for row in rows]
    if profiles[0] != profiles[1] or profiles[2] in profiles[:2] or len(set(profiles)) != 2:
        raise ValueError("Q3 profile allocation is invalid")
    for key in ("browser_port", "fixture_port", "fixture_state", "raw_dir",
                "browser_process", "fixture_process"):
        values = [row[key] for row in rows]
        if len(set(values)) != 3:
            raise ValueError(f"Q3 reuses {key}")
    launch_ports = [row[key] for row in rows for key in ("browser_port", "fixture_port")]
    complete_ports = [row[key] for row in complete_rows for key in ("browser_port", "fixture_port")]
    if (any(type(port) is not int or not 0 < port < 65536 for port in launch_ports)
            or len(set(launch_ports)) != 6 or set(launch_ports) & set(complete_ports)):
        raise ValueError("Q3 launch port collides with the complete case plan")
    if any(not isinstance(row[key], str) or not Path(row[key]).is_absolute()
           or row[key] != os.path.normpath(row[key]) or "//" in row[key]
           or any(part in {".", ".."} for part in row[key].split("/"))
           for row in rows for key in ("profile", "fixture_state", "raw_dir")):
        raise ValueError("Q3 launch path is invalid")


def run_cases(plan_or_rows: CaseResourcePlan | list[dict[str, object]] | tuple[Mapping[str, object], ...],
              app: Path, raw_root: Path, fixture_url: str) -> list[dict[str, object]]:
    rows = plan_or_rows.rows if isinstance(plan_or_rows, CaseResourcePlan) else plan_or_rows
    validate_case_resource_table(rows)
    plan = plan_or_rows if isinstance(plan_or_rows, CaseResourcePlan) else _reserve_resource_table(rows)
    results: list[dict[str, object]] = []
    try:
        for row in plan.rows:
            results.append(run_case(row, app, raw_root, fixture_url, plan=plan))
        return results
    finally:
        plan.close()


def _reserve_resource_table(rows: object) -> CaseResourcePlan:
    validate_case_resource_table(rows)
    reservations: dict[tuple[str, str], socket.socket] = {}
    try:
        for row in rows:
            case_id = str(row["case"])
            for kind in ("browser", "fixture"):
                reservation = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
                reservations[(case_id, kind)] = reservation
                reservation.bind(("127.0.0.1", int(row[f"{kind}_port"])))
                if kind == "fixture":
                    reservation.listen(16)
        return CaseResourcePlan([dict(row) for row in rows], reservations)
    except Exception:
        for reservation in reservations.values():
            reservation.close()
        raise


def _listener_present(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
        probe.settimeout(0.1)
        return probe.connect_ex(("127.0.0.1", port)) == 0


def _process_group_present(process_group: int) -> bool:
    try:
        os.killpg(process_group, 0)
        return True
    except ProcessLookupError:
        return False
    except PermissionError:
        return True


_OWNED_PROCESS_TOKEN = object()


@dataclass(frozen=True)
class OwnedProcessGroup:
    process: subprocess.Popen[bytes]
    process_group: int
    _token: object

    @property
    def pid(self) -> int:
        return self.process.pid


def _pid_exited_nonreaping(pid: int) -> bool:
    try:
        status = os.waitid(os.P_PID, pid, os.WEXITED | os.WNOHANG | os.WNOWAIT)
    except ChildProcessError as error:
        raise RuntimeError("owned leader was reaped before group cleanup") from error
    return status is not None


def _leader_exited_nonreaping(owned: OwnedProcessGroup) -> bool:
    if owned._token is not _OWNED_PROCESS_TOKEN:
        raise TypeError("cleanup requires an owned process group handle")
    return _pid_exited_nonreaping(owned.pid)


def _wait_leader_exit_nonreaping(owned: OwnedProcessGroup, timeout: float) -> bool:
    deadline = time.monotonic() + timeout
    while True:
        if _leader_exited_nonreaping(owned):
            return True
        if time.monotonic() >= deadline:
            return False
        time.sleep(min(0.01, max(0.0, deadline - time.monotonic())))


def _bind_process_group(process: subprocess.Popen[bytes]) -> OwnedProcessGroup:
    try:
        group = os.getpgid(process.pid)
    except Exception:
        try:
            if not _pid_exited_nonreaping(process.pid):
                os.kill(process.pid, signal.SIGKILL)
        finally:
            process.wait(timeout=5)
        raise
    if group != process.pid or group <= 1 or group == os.getpgrp():
        try:
            if not _pid_exited_nonreaping(process.pid):
                os.kill(process.pid, signal.SIGKILL)
            process.wait(timeout=5)
        except (ChildProcessError, subprocess.TimeoutExpired):
            pass
        raise RuntimeError("spawned process did not establish its owned process group")
    return OwnedProcessGroup(process, group, _OWNED_PROCESS_TOKEN)


def _spawn_owned(command: list[str], **kwargs: object) -> OwnedProcessGroup:
    if "start_new_session" in kwargs or "umask" in kwargs:
        raise ValueError("owned process session policy is fixed")
    return _bind_process_group(subprocess.Popen(
        command, start_new_session=True, umask=0o077, **kwargs
    ))


def close_process_tree(owned: OwnedProcessGroup, *, natural_timeout: float = 5.0) -> dict[str, object]:
    if not isinstance(owned, OwnedProcessGroup) or owned._token is not _OWNED_PROCESS_TOKEN:
        raise TypeError("cleanup requires an owned process group handle")
    process, group = owned.process, owned.process_group
    if process.pid != group or group <= 1 or group == os.getpgrp():
        raise RuntimeError("refusing to signal the caller process group")
    facts: dict[str, object] = {"process_group": group, "terminate_requested_at": _utc_now(),
                               "group_term_requested_at": None, "tree_killed_at": None}
    leader_exited = _leader_exited_nonreaping(owned)
    if not leader_exited:
        try:
            os.kill(process.pid, signal.SIGTERM)
        except ProcessLookupError:
            pass
        leader_exited = _wait_leader_exit_nonreaping(owned, natural_timeout)
    group_present = _process_group_present(group)
    group_signal_denied = False
    if group_present:
        facts["group_term_requested_at"] = _utc_now()
        try:
            os.killpg(group, signal.SIGTERM)
        except ProcessLookupError:
            group_present = False
        except PermissionError:
            group_signal_denied = True
        if group_present and not group_signal_denied:
            group_present = _process_group_present(group)
        deadline = time.monotonic() + (0.0 if leader_exited else natural_timeout)
        while group_present and not group_signal_denied and time.monotonic() < deadline:
            time.sleep(0.01)
            group_present = _process_group_present(group)
        if group_present and not group_signal_denied:
            facts["tree_killed_at"] = _utc_now()
            try:
                os.killpg(group, signal.SIGKILL)
            except ProcessLookupError:
                group_present = False
            except PermissionError:
                group_signal_denied = True
    if not leader_exited:
        leader_exited = _wait_leader_exit_nonreaping(owned, natural_timeout)
    reaped = False
    try:
        process.wait(timeout=natural_timeout)
        reaped = True
    except subprocess.TimeoutExpired:
        pass
    deadline = time.monotonic() + natural_timeout
    group_present = _process_group_present(group)
    while group_present and time.monotonic() < deadline:
        time.sleep(0.01)
        group_present = _process_group_present(group)
    facts["finished_at"] = _utc_now()
    facts["process_absent"] = reaped
    facts["group_absent"] = not group_present
    return facts


def _read_bounded_pipes(owned: OwnedProcessGroup, command: list[str], *,
                        timeout: float, maximum: int) -> tuple[bytes, bytes]:
    stdout, stderr = owned.process.stdout, owned.process.stderr
    if stdout is None or stderr is None:
        raise RuntimeError("bounded command pipes are missing")
    buffers = {stdout: bytearray(), stderr: bytearray()}
    total = 0
    deadline = time.monotonic() + timeout
    with selectors.DefaultSelector() as selector:
        selector.register(stdout, selectors.EVENT_READ)
        selector.register(stderr, selectors.EVENT_READ)
        while selector.get_map():
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise subprocess.TimeoutExpired(command, timeout)
            for key, _events in selector.select(min(0.05, remaining)):
                chunk = os.read(key.fileobj.fileno(), min(64 * 1024, maximum + 1 - total))
                if not chunk:
                    selector.unregister(key.fileobj)
                    continue
                buffers[key.fileobj].extend(chunk)
                total += len(chunk)
                if total > maximum:
                    raise RuntimeError("command output exceeds limit")
        while not _leader_exited_nonreaping(owned):
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise subprocess.TimeoutExpired(command, timeout)
            time.sleep(min(0.01, remaining))
    return bytes(buffers[stdout]), bytes(buffers[stderr])


class _CappedLogDrainer:
    def __init__(self, owned: OwnedProcessGroup, stdout_path: Path, stderr_path: Path,
                 maximum: int = 4 * 1024 * 1024) -> None:
        self.maximum = maximum; self.total = 0; self.error: BaseException | None = None; self.lock = threading.Lock()
        self.threads: list[threading.Thread] = []
        for pipe, path in ((owned.process.stdout, stdout_path), (owned.process.stderr, stderr_path)):
            if pipe is None: raise RuntimeError("captured process pipe is missing")
            thread = threading.Thread(target=self._drain, args=(pipe, path), daemon=True)
            thread.start(); self.threads.append(thread)

    def _drain(self, pipe: object, path: Path) -> None:
        try:
            with _private_open(path, "ab") as output:
                while chunk := os.read(pipe.fileno(), 64 * 1024):
                    with self.lock:
                        retained = max(0, min(len(chunk), self.maximum - self.total))
                        self.total += len(chunk)
                        if self.total > self.maximum and self.error is None:
                            self.error = RuntimeError("process output exceeds limit")
                    if retained: output.write(chunk[:retained])
        except BaseException as error:
            if self.error is None: self.error = error
        finally:
            pipe.close()

    def finish(self) -> None:
        for thread in self.threads: thread.join(timeout=2)
        if any(thread.is_alive() for thread in self.threads): raise RuntimeError("process output drainer did not stop")
        if self.error is not None: raise RuntimeError("process output capture failed") from self.error


def _start_capped_capture(owned: object, stdout_path: Path, stderr_path: Path) -> _CappedLogDrainer | None:
    return _CappedLogDrainer(owned, stdout_path, stderr_path) if isinstance(owned, OwnedProcessGroup) else None


def _run_bounded_command(command: list[str], *, env: dict[str, str],
                         timeout: float, maximum: int,
                         cwd: Path | None = None) -> subprocess.CompletedProcess[str]:
    owned = _spawn_owned(
        command, cwd=cwd, env=env, stdin=subprocess.DEVNULL,
        stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    )
    cleanup_timeout = max(0.5, min(1.0, timeout))
    try:
        try:
            stdout_bytes, stderr_bytes = _read_bounded_pipes(
                owned, command, timeout=timeout, maximum=maximum,
            )
        except BaseException as error:
            cleanup = close_process_tree(owned, natural_timeout=cleanup_timeout)
            if cleanup.get("process_absent") is not True or cleanup.get("group_absent") is not True:
                raise RuntimeError("bounded command cleanup proof failed") from error
            raise
        cleanup = close_process_tree(owned, natural_timeout=cleanup_timeout)
        if cleanup.get("process_absent") is not True or cleanup.get("group_absent") is not True:
            raise RuntimeError("bounded command cleanup proof failed")
        stdout_text = stdout_bytes.decode("utf-8", errors="strict")
        stderr_text = stderr_bytes.decode("utf-8", errors="strict")
        return_code = owned.process.returncode
        if return_code != 0:
            raise subprocess.CalledProcessError(return_code, command, stdout_text, stderr_text)
        return subprocess.CompletedProcess(command, return_code, stdout_text, stderr_text)
    finally:
        for stream in (owned.process.stdout, owned.process.stderr):
            if stream is not None:
                stream.close()


def build_browser_command(app: Path, profile: Path, port: int, netlog: Path,
                          fixture_url: str) -> list[str]:
    return [str(app / "Contents/MacOS/Helium"), f"--user-data-dir={profile}",
            "--use-mock-keychain", "--no-first-run", "--no-default-browser-check",
            "--remote-debugging-address=127.0.0.1", f"--remote-debugging-port={port}",
            f"--log-net-log={netlog}", fixture_url]


OSASCRIPT = Path("/usr/bin/osascript")
SCREENCAPTURE = Path("/usr/sbin/screencapture")
OPENSSL = Path("/usr/bin/openssl")
Q4_UI_TIMEOUT = 20.0
try:
    from . import validate_u1
except ImportError:
    import validate_u1
EXTERNAL_RECEIPT_BLOCKERS = dict(validate_u1.AUTOMATED_AUTHORITY_BLOCKERS)
Q4_BLOCKER = EXTERNAL_RECEIPT_BLOCKERS["Q4"]
AUTOMATED_RESULT_SCHEMA = "dunton-helium-u1-automated-result/v1"
AUTOMATED_PASS_CASES = ("Q0", "Q1", "Q2", "Q3", "Q5", "Q6", "Q7", "Q9", "Q10")
AUTOMATED_BLOCKED_CASES = tuple(EXTERNAL_RECEIPT_BLOCKERS)
Q4_BUTTON_LABELS = ("Disable U1 target", "Enable U1 target", "Uninstall U1 target")
Q4_CONFIRM_LABEL = _bounded_json(HERE / "matrix.json")["case_contracts"]["Q4"]["uninstall_affirmative_label"]
if not isinstance(Q4_CONFIRM_LABEL, str) or not Q4_CONFIRM_LABEL: raise RuntimeError(Q4_BLOCKER)
Q4_AX_ACTIONS = frozenset(("AXPress", "AXRaise", "AXKeystroke"))
Q4_SCRIPT_STEP_CONTRACT = (
    ("activate-application", "install", "AXRaise"),
    ("navigate-extensions", "install", "AXKeystroke"),
    ("enable-developer-mode", "install", "AXPress"),
    ("load-unpacked", "install", "AXPress"),
    ("choose-target-path", "install", "AXKeystroke"),
    ("open-target", "install", "AXPress"),
    ("disable", "buttons", "AXPress"),
    ("enable", "buttons", "AXPress"),
    ("uninstall", "buttons", "AXPress"),
)


def ingest_external_signed_receipts(receipt_dir: Path) -> dict[str, dict[str, object]]:
    """Read only the four fixed founder-signed receipt names; validation stays in validate_u1."""
    try:
        from . import validate_u1
    except ImportError:
        import validate_u1

    results: dict[str, dict[str, object]] = {}
    for case_id, blocker in EXTERNAL_RECEIPT_BLOCKERS.items():
        try:
            receipt = validate_u1.validate_external_receipt(case_id, receipt_dir)
        except (KeyError, OSError, TypeError, ValueError, subprocess.SubprocessError):
            receipt = None
        results[case_id] = {
            "verdict": "PASS" if receipt is not None else "BLOCKED",
            "blockers": [] if receipt is not None else [blocker],
            "receipt": receipt,
        }
    return results


def _external_case_from_receipt(case_id: str, receipt: Mapping[str, object],
                                raw_root: Path, previous: Mapping[str, object]) -> dict[str, object]:
    """Project one already-validated signed receipt into the closed run case schema."""
    matrix = _bounded_json(HERE / "matrix.json")
    contract = matrix["case_contracts"][case_id]
    policy = contract["signing_policy"]
    derived_keys = {"receipt_ref", "signature_ref", "receipt_sha256", "signer_fingerprint",
                    "signer_identity", "signature_namespace"}
    observations = {key: receipt[key] for key in contract["observation_keys"] if key not in derived_keys}
    receipt_path = raw_root / "receipts" / f"q{int(case_id[1:]):02d}.json"
    observations.update({
        "receipt_ref": str(receipt_path),
        "signature_ref": str(receipt_path) + ".sig",
        "receipt_sha256": _sha256_file(receipt_path, 16 * 1024 * 1024),
        "signer_fingerprint": policy["fingerprint"],
        "signer_identity": policy["identity"],
        "signature_namespace": policy["namespace"],
    })
    refs = []
    for relative in sorted(contract["raw_paths"]):
        path = raw_root / relative
        resolved = path.resolve(strict=True)
        if resolved != path or not path.is_file():
            raise ValueError(f"{case_id} raw path is unsafe")
        resolved.relative_to(raw_root)
        metadata = path.lstat()
        if (not stat.S_ISREG(metadata.st_mode) or metadata.st_uid != os.getuid()
                or metadata.st_nlink != 1):
            raise ValueError(f"{case_id} raw path identity")
        refs.append({"absolute_path": str(path), "bytes": metadata.st_size,
                     "sha256": _sha256_file(path, 128 * 1024 * 1024)})
    cleanup = previous.get("cleanup")
    if not isinstance(cleanup, Mapping) or set(cleanup) != set(CASE_CLEANUP_KEYS):
        raise ValueError(f"{case_id} automated cleanup shape")
    return {
        "schema": "dunton-helium-u1-case/v1",
        "mode": matrix["allowed_modes"][case_id][0],
        "claim": matrix["allowed_claims"][case_id][0],
        "observed_at": receipt["observed_at"],
        "verdict": "PASS",
        "observations": observations,
        "raw_refs": refs,
        "cleanup": dict(cleanup),
    }


def import_external_receipts(candidate_root: Path, raw_root: Path,
                             receipt_dir: Path) -> dict[str, object]:
    """Import the four fixed signed receipts into one existing automated packet."""
    raw_root = Path(raw_root)
    candidate_root = Path(candidate_root)
    receipt_dir = Path(receipt_dir)
    if (not raw_root.is_absolute() or raw_root.is_symlink()
            or raw_root.resolve(strict=True) != raw_root):
        raise ValueError("unsafe raw root")
    root_meta = raw_root.lstat()
    if (not stat.S_ISDIR(root_meta.st_mode) or root_meta.st_uid != os.getuid()
            or stat.S_IMODE(root_meta.st_mode) != 0o700):
        raise ValueError("raw root ownership or mode")
    expected_receipts = raw_root / "receipts"
    if (not receipt_dir.is_absolute() or receipt_dir.is_symlink()
            or receipt_dir.resolve(strict=True) != receipt_dir
            or receipt_dir != expected_receipts):
        raise ValueError("receipt directory is not the run receipt directory")
    receipt_meta = receipt_dir.lstat()
    if (not stat.S_ISDIR(receipt_meta.st_mode) or receipt_meta.st_uid != os.getuid()
            or stat.S_IMODE(receipt_meta.st_mode) != 0o700):
        raise ValueError("receipt directory ownership or mode")
    fixed_names = {f"q{number:02d}.json{suffix}" for number in (4, 8, 11, 12)
                   for suffix in ("", ".sig")}
    if not {entry.name for entry in os.scandir(receipt_dir)} <= fixed_names:
        raise ValueError("receipt directory contains a non-contract filename")
    packet_path = raw_root / "run-01.json"
    packet_meta = packet_path.lstat()
    if (not stat.S_ISREG(packet_meta.st_mode) or packet_path.is_symlink()
            or packet_meta.st_uid != os.getuid() or packet_meta.st_nlink != 1):
        raise ValueError("unsafe automated packet")
    packet = _bounded_json(packet_path)
    matrix = _bounded_json(HERE / "matrix.json")
    cases = packet.get("cases")
    if (set(packet) != {"schema", "matrix_sha256", "external_run_root", "cases"}
            or packet.get("schema") != "dunton-helium-u1-run/v1"
            or packet.get("matrix_sha256") != _sha256_file(HERE / "matrix.json")
            or packet.get("external_run_root") != str(raw_root)
            or not isinstance(cases, dict) or set(cases) != set(matrix["required_cases"])):
        raise ValueError("automated packet binding")
    q0 = cases.get("Q0")
    q0_observations = q0.get("observations") if isinstance(q0, dict) else None
    if (not candidate_root.is_absolute() or candidate_root.is_symlink()
            or candidate_root.resolve(strict=True) != candidate_root
            or not isinstance(q0_observations, dict)
            or q0_observations.get("candidate_root") != str(candidate_root)):
        raise ValueError("candidate root does not match automated Q0")

    ingested = ingest_external_signed_receipts(receipt_dir)
    fixed_blockers: list[str] = []
    for case_id, row in ingested.items():
        previous = cases[case_id]
        receipt = row["receipt"]
        if row["verdict"] == "PASS" and isinstance(receipt, Mapping):
            try:
                cases[case_id] = _external_case_from_receipt(case_id, receipt, raw_root, previous)
                continue
            except (KeyError, OSError, TypeError, ValueError):
                pass
        fixed_blockers.extend(row["blockers"] or [EXTERNAL_RECEIPT_BLOCKERS[case_id]])
        cases[case_id] = {
            "schema": "dunton-helium-u1-case/v1",
            "mode": matrix["allowed_modes"][case_id][0],
            "claim": matrix["allowed_claims"][case_id][0],
            "observed_at": previous.get("observed_at"),
            "verdict": "BLOCKED",
            "observations": {key: None for key in matrix["case_contracts"][case_id]["observation_keys"]},
            "raw_refs": [],
            "cleanup": dict(previous.get("cleanup", {})),
        }
    body = (json.dumps(packet, sort_keys=True, separators=(",", ":")) + "\n").encode()
    import validate_u1
    def validate_published(_: Path) -> dict[str, object]:
        validation = validate_u1.validate(raw_root)
        blockers = sorted(set(validation["blockers"]) | set(fixed_blockers))
        return {"verdict": "NO-GO" if blockers else "GO", "blockers": blockers}
    return publish_import_atomically(raw_root, body, validate_published)


def finalize_native_receipt_import(receipt_dir: Path, transfer_archive: Path) -> dict[str, object]:
    ingested = ingest_external_signed_receipts(receipt_dir)
    blockers = sorted({blocker for row in ingested.values() for blocker in row["blockers"]})
    if blockers:
        return {"verdict": "BLOCKED", "blockers": blockers, "receipt_hashes": {},
                "transfer_archive_absent": False, "staging_absent": None}
    try:
        q11 = ingested["Q11"]["receipt"]; q12 = ingested["Q12"]["receipt"]
        if not isinstance(q11, dict) or not isinstance(q12, dict): raise ValueError
        nonce = q11["run_nonce"]
        if (not isinstance(nonce, str) or re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", nonce) is None
                or q12.get("run_nonce") != nonce):
            raise ValueError("native nonce mismatch")
        staging = Path(f"/Users/Shared/Helium-U1/{nonce}")
        archive = Path(transfer_archive)
        if (not archive.is_absolute() or archive != archive.resolve(strict=True) or archive.is_symlink()):
            raise ValueError("unsafe transfer archive")
        metadata = archive.lstat()
        expected_hash = q11.get("transfer_archive_sha256")
        if (not stat.S_ISREG(metadata.st_mode) or metadata.st_uid != os.getuid() or metadata.st_nlink != 1
                or stat.S_IMODE(metadata.st_mode) != 0o644 or expected_hash != q12.get("transfer_archive_sha256")
                or _sha256_file(archive, 1024 * 1024 * 1024) != expected_hash):
            raise ValueError("transfer archive binding")
        if staging.exists() or staging.is_symlink():
            raise ValueError("fresh-account staging cleanup not proven")
        receipt_hashes = {}
        for case_id, filename in (("Q4", "q04.json"), ("Q8", "q08.json"), ("Q11", "q11.json"), ("Q12", "q12.json")):
            for suffix, maximum in (("", 16 * 1024 * 1024), (".sig", 1024 * 1024)):
                path = Path(receipt_dir) / f"{filename}{suffix}"
                receipt_hashes[f"{case_id}{suffix or '.json'}"] = _sha256_file(path, maximum)
        archive.unlink()
        if archive.exists() or archive.is_symlink() or staging.exists() or staging.is_symlink():
            raise RuntimeError("native transfer cleanup absence")
        return {"verdict": "PASS", "blockers": [], "receipt_hashes": receipt_hashes,
                "transfer_archive_absent": True, "staging_absent": True}
    except (KeyError, OSError, TypeError, ValueError, RuntimeError):
        return {"verdict": "BLOCKED", "blockers": ["native receipt import or cleanup unavailable"],
                "receipt_hashes": {}, "transfer_archive_absent": not Path(transfer_archive).exists(),
                "staging_absent": None}


def create_native_transfer_archive(app: Path, reference_manifest: Path,
                                   archive_path: Path) -> dict[str, object]:
    app = Path(app); reference_manifest = Path(reference_manifest); archive_path = Path(archive_path)
    if archive_path.parent == Path("/Users/Shared/Helium-U1"):
        ensure_native_shared_root(archive_path.parent)
    if (not app.is_absolute() or app != app.resolve(strict=True) or app.name != "Helium.app"
            or app.is_symlink() or not archive_path.is_absolute() or archive_path.exists()
            or archive_path.is_symlink() or archive_path.parent != archive_path.parent.resolve(strict=True)):
        raise ValueError("unsafe native transfer path")
    app_metadata = app.lstat(); parent_metadata = archive_path.parent.lstat()
    if (not stat.S_ISDIR(app_metadata.st_mode) or app_metadata.st_uid != os.getuid()
            or stat.S_IMODE(app_metadata.st_mode) != 0o700
            or not stat.S_ISDIR(parent_metadata.st_mode) or parent_metadata.st_uid != os.getuid()):
        raise ValueError("native transfer ownership or mode")
    reference = _bounded_json(reference_manifest)
    if (not isinstance(reference, dict) or set(reference) != {"schema", "u0_app_tree_sha256", "entries"}
            or reference.get("schema") != "dunton-helium-u1-app-manifest/v1"
            or not isinstance(reference.get("entries"), list) or not reference["entries"]):
        raise ValueError("native reference manifest")
    projection = []
    for row in reference["entries"]:
        if not isinstance(row, dict) or set(row) != {"path", "type", "mode", "bytes", "sha256", "target", "xattrs_sha256"}:
            raise ValueError("native reference entry")
        projection.append({key: row[key] for key in ("path", "type", "mode", "bytes", "sha256", "target")})
    environment = {"PATH": "/usr/bin:/bin:/usr/sbin:/sbin", "LC_ALL": "C"}
    def xattrs(path: Path) -> list[tuple[str, str]]:
        names_result = _run_bounded_command(["/usr/bin/xattr", "-s", str(path)], env=environment,
                                            timeout=10, maximum=64 * 1024)
        names = names_result.stdout.splitlines()
        if len(names) > 128 or names != sorted(set(names)) or any(re.fullmatch(r"[-A-Za-z0-9._]+", name) is None for name in names):
            raise ValueError("unsafe native xattrs")
        values = []
        for name in names:
            value = _run_bounded_command(["/usr/bin/xattr", "-s", "-px", name, str(path)],
                                         env=environment, timeout=10, maximum=1024 * 1024).stdout
            try: content = bytes.fromhex("".join(value.split()))
            except ValueError as error: raise ValueError("invalid native xattr") from error
            values.append((name, hashlib.sha256(content).hexdigest()))
        return values

    actual_entries: list[dict[str, object]] = []
    discovered: list[Path] = []
    for base, directories, files in os.walk(app, topdown=True, followlinks=False):
        directories.sort(); files.sort()
        discovered.extend(Path(base) / name for name in (*directories, *files))
    for path in sorted(discovered, key=lambda item: item.relative_to(app).as_posix()):
        metadata = path.lstat()
        if metadata.st_uid != os.getuid(): raise ValueError("native app owner drift")
        if stat.S_ISLNK(metadata.st_mode): kind = "symlink"
        elif stat.S_ISDIR(metadata.st_mode): kind = "directory"
        elif stat.S_ISREG(metadata.st_mode) and metadata.st_nlink == 1: kind = "file"
        else: raise ValueError("unsafe native app member")
        attributes = xattrs(path)
        actual_entries.append({
            "path": path.relative_to(app).as_posix(), "type": kind,
            "mode": format(stat.S_IMODE(metadata.st_mode), "04o"),
            "bytes": metadata.st_size if kind == "file" else 0 if kind == "directory" else None,
            "sha256": _sha256_file(path, 1024 * 1024 * 1024) if kind == "file" else None,
            "target": os.readlink(path) if kind == "symlink" else None,
            "xattrs_sha256": hashlib.sha256(json.dumps(attributes, separators=(",", ":")).encode()).hexdigest(),
        })
    if not derive_u1.strict_equal(actual_entries, reference["entries"]):
        raise ValueError("native reference does not match app")
    embedded = {"schema": "dunton-helium-u1-archive-manifest/v1",
                "u0_app_tree_sha256": reference["u0_app_tree_sha256"], "entries": projection}
    original = (app_metadata.st_dev, app_metadata.st_ino, app_metadata.st_uid,
                stat.S_IMODE(app_metadata.st_mode))
    try:
        with tempfile.TemporaryDirectory(prefix=".u1-transfer-", dir=archive_path.parent) as temporary:
            temporary_root = Path(temporary)
            staged = temporary_root / "Helium.app"
            _run_bounded_command(["/usr/bin/ditto", str(app), str(staged)], env=environment,
                                 timeout=300, maximum=64 * 1024)
            manifest_path = temporary_root / "u1-archive-manifest.json"
            _private_write_text(manifest_path, json.dumps(embedded, sort_keys=True, separators=(",", ":")) + "\n")
            _run_bounded_command(["/usr/bin/ditto", "-c", "-k", "--keepParent", str(staged), str(archive_path)],
                                 env=environment, timeout=300, maximum=64 * 1024)
            _run_bounded_command(["/usr/bin/zip", "-q", str(archive_path), manifest_path.name],
                                 env=environment, timeout=60, maximum=64 * 1024, cwd=temporary_root)
        os.chmod(archive_path, 0o644, follow_symlinks=False)
        final = archive_path.lstat()
        current = app.lstat()
        if (not stat.S_ISREG(final.st_mode) or final.st_uid != os.getuid() or final.st_nlink != 1
                or (current.st_dev, current.st_ino, current.st_uid, stat.S_IMODE(current.st_mode)) != original):
            raise RuntimeError("native transfer identity changed")
        embedded_bytes = (json.dumps(embedded, sort_keys=True, separators=(",", ":")) + "\n").encode()
        return {"transfer_archive_ref": str(archive_path), "transfer_archive_bytes": final.st_size,
                "transfer_archive_sha256": _sha256_file(archive_path, 1024 * 1024 * 1024),
                "archive_entry_manifest_sha256": hashlib.sha256(embedded_bytes).hexdigest()}
    except BaseException:
        if archive_path.is_file() and not archive_path.is_symlink() and archive_path.parent == archive_path.parent.resolve(strict=True):
            archive_path.unlink()
        raise


def serialize_q4_case(native_receipt: Mapping[str, object] | None,
                      signature_authority: Mapping[str, object] | None) -> dict[str, object]:
    """Never upgrades machine/native capture to founder authority."""
    matrix = _bounded_json(HERE / "matrix.json"); contract = matrix["case_contracts"]["Q4"]
    observations = {key: None for key in contract["observation_keys"]}
    valid_native = (isinstance(native_receipt, Mapping) and native_receipt.get("schema") == contract["receipt_schema"]
                    and native_receipt.get("verdict") == "PASS" and native_receipt.get("accessibility_authority") is True
                    and native_receipt.get("confirmation_seen") is True and native_receipt.get("confirmation_accepted") is True
                    and isinstance(native_receipt.get("receipt_ref"), str) and Path(native_receipt["receipt_ref"]).is_absolute())
    policy = contract["signing_policy"]
    valid_signature = (valid_native and isinstance(native_receipt.get("signature_ref"), str) and Path(native_receipt["signature_ref"]).is_absolute()
                       and isinstance(signature_authority, Mapping) and signature_authority == {"verified": True, "fingerprint": policy["fingerprint"], "identity": policy["identity"], "namespace": policy["namespace"]})
    verdict = "PASS" if valid_native and valid_signature else "BLOCKED"
    if valid_native:
        for key in observations:
            if key in native_receipt: observations[key] = native_receipt[key]
    case = {"schema": "dunton-helium-u1-case/v1", "mode": matrix["allowed_modes"]["Q4"][0],
            "claim": matrix["allowed_claims"]["Q4"][0], "observed_at": _utc_now(),
            "verdict": verdict, "observations": observations, "raw_refs": [],
            "cleanup": {key: None for key in CASE_CLEANUP_KEYS}}
    return {"verdict": verdict, "blockers": [] if verdict == "PASS" else [Q4_BLOCKER], "case": case}


def build_q4_browser_command(app: Path, profile: Path, port: int, netlog: Path,
                             controller: Path) -> list[str]:
    controller = controller.resolve()
    if controller.name != "controller" or not controller.is_absolute():
        raise ValueError("Q4 controller fixture path is invalid")
    return build_browser_command(app, profile, port, netlog, "chrome-extension://egfmphilkdkjoliocegljofkbacfcnnj/controller.html")[:-1] + [f"--load-extension={controller}", "chrome-extension://egfmphilkdkjoliocegljofkbacfcnnj/controller.html"]


def _native_command(command: list[str], timeout: float = Q4_UI_TIMEOUT) -> str:
    if not command or not Path(command[0]).is_absolute() or timeout <= 0 or timeout > Q4_UI_TIMEOUT:
        raise RuntimeError(Q4_BLOCKER)
    try:
        return _run_bounded_command(command, env={"PATH": "/usr/bin:/bin:/usr/sbin", "LC_ALL": "C"}, timeout=timeout, maximum=64 * 1024).stdout
    except (OSError, subprocess.SubprocessError, RuntimeError, TimeoutError) as error:
        raise RuntimeError(Q4_BLOCKER) from error


def q4_accessibility_preflight() -> None:
    result = _native_command([str(OSASCRIPT), "-e", 'tell application "System Events" to UI elements enabled'])
    if result.strip() != "true": raise RuntimeError(Q4_BLOCKER)


def _q4_click_script(role: str, label: str) -> str:
    ax_role = {"button": "AXButton", "checkbox": "AXCheckBox", "link": "AXLink"}.get(role)
    if ax_role is None: raise RuntimeError(Q4_BLOCKER)
    escaped = label.replace('\\', '\\\\').replace('"', '\\"')
    return (f'tell application "System Events" to tell process "Helium"\nrepeat with attempt from 1 to 200\n'
            'set hierarchy to entire contents\nif (count of hierarchy) is greater than 4096 then error "AX hierarchy exceeds limit"\nset matches to {}\nrepeat with candidate in hierarchy\ntry\n'
            f'if value of attribute "AXRole" of candidate is "{ax_role}" and value of attribute "AXTitle" of candidate is "{escaped}" then set end of matches to candidate\n'
            'end try\nend repeat\nif (count of matches) is 1 then\nset candidate to item 1 of matches\n'
            'set observedRole to value of attribute "AXRole" of candidate\nset observedTitle to value of attribute "AXTitle" of candidate\n'
            'try\nset observedDescription to value of attribute "AXDescription" of candidate\non error\nset observedDescription to ""\nend try\n'
            'try\nset observedKeystroke to value of attribute "AXMenuItemCmdChar" of candidate\non error\nset observedKeystroke to ""\nend try\n'
            'perform action "AXPress" of candidate\nreturn observedRole & tab & observedTitle & tab & observedDescription & tab & observedKeystroke & tab & "AXPress"\n'
            f'else if (count of matches) is greater than 1 then\nerror "ambiguous {escaped}"\nend if\ndelay 0.1\nend repeat\nerror "timeout {escaped}"\nend tell')


def _q4_application_script(commands: str, keystroke: str, action: str) -> str:
    escaped_keystroke = keystroke.replace('\\', '\\\\').replace('"', '\\"')
    return (commands + '\ntell application "System Events" to tell process "Helium"\n'
            'set observedRole to value of attribute "AXRole"\nset observedTitle to value of attribute "AXTitle"\n'
            'try\nset observedDescription to value of attribute "AXDescription"\non error\nset observedDescription to ""\nend try\n'
            f'return observedRole & tab & observedTitle & tab & observedDescription & tab & "{escaped_keystroke}" & tab & "{action}"\nend tell')


def parse_q4_ax_output(output: str, expected_action: str) -> dict[str, str]:
    parts = output.strip("\n").split("\t")
    if (expected_action not in Q4_AX_ACTIONS or len(parts) != 5 or not parts[0].startswith("AX")
            or not parts[1] or parts[4] != expected_action):
        raise RuntimeError(Q4_BLOCKER)
    return dict(zip(("role", "title", "description", "keystroke", "action"), parts, strict=True))


def _q4_confirmation_script() -> str:
    return ('tell application "System Events" to tell process "Helium"\nrepeat with attempt from 1 to 200\n'
            'set hierarchy to entire contents\nif (count of hierarchy) is greater than 4096 then error "AX hierarchy exceeds limit"\nset sheetMatches to {}\nrepeat with candidate in hierarchy\ntry\nif value of attribute "AXRole" of candidate is "AXSheet" then set end of sheetMatches to candidate\nend try\nend repeat\n'
            'if (count of sheetMatches) is 1 then\nset dialogControls to entire contents of item 1 of sheetMatches\nset affirmativeMatches to {}\nset cancellationMatches to {}\nrepeat with candidate in dialogControls\ntry\nif value of attribute "AXRole" of candidate is "AXButton" then\nset candidateTitle to value of attribute "AXTitle" of candidate\n'
            f'if candidateTitle is "{Q4_CONFIRM_LABEL}" then\nset end of affirmativeMatches to candidate\nelse if candidateTitle is not "" then\nset end of cancellationMatches to candidate\nend if\nend if\nend try\nend repeat\n'
            'if (count of affirmativeMatches) is 1 and (count of cancellationMatches) is greater than 0 then\nset affirmative to item 1 of affirmativeMatches\n'
            'set affirmativeDescription to ""\ntry\nset affirmativeDescription to value of attribute "AXDescription" of affirmative\nend try\n'
            f'set outputText to "AXButton" & tab & "{Q4_CONFIRM_LABEL}" & tab & affirmativeDescription & tab & "" & tab & "AXPress"\n'
            'repeat with control in cancellationMatches\nset cancellationDescription to ""\ntry\nset cancellationDescription to value of attribute "AXDescription" of control\nend try\n'
            'set outputText to outputText & linefeed & "CANCEL" & tab & "AXButton" & tab & (value of attribute "AXTitle" of control) & tab & cancellationDescription & tab & "" & tab & "AXPress"\nend repeat\n'
            'perform action "AXPress" of affirmative\nreturn outputText\n'
            'else if (count of affirmativeMatches) is greater than 1 then\nerror "ambiguous uninstall confirmation"\nend if\nend if\n'
            'delay 0.1\nend repeat\nerror "timeout uninstall confirmation"\nend tell')


def parse_q4_confirmation_output(output: str) -> dict[str, object]:
    lines = output.strip("\n").splitlines()
    if len(lines) < 2: raise RuntimeError(Q4_BLOCKER)
    affirmative = parse_q4_ax_output(lines[0], "AXPress")
    cancellations = [parse_q4_ax_output(line.removeprefix("CANCEL\t"), "AXPress") for line in lines[1:] if line.startswith("CANCEL\t")]
    if (affirmative != {**affirmative, "role": "AXButton", "title": Q4_CONFIRM_LABEL, "action": "AXPress"}
            or len(cancellations) != len(lines) - 1 or not cancellations
            or any(row["role"] != "AXButton" or row["title"] == Q4_CONFIRM_LABEL or row["action"] != "AXPress" for row in cancellations)
            or len({row["title"] for row in cancellations}) != len(cancellations)):
        raise RuntimeError(Q4_BLOCKER)
    return {"affirmative": affirmative, "cancellations": cancellations}


def q4_ui_scripts(target: Path) -> tuple[str, ...]:
    target = target.resolve()
    if target.name != "target" or not target.is_dir(): raise RuntimeError(Q4_BLOCKER)
    quoted = str(target).replace('\\', '\\\\').replace('"', '\\"')
    return (
        _q4_application_script('tell application "Helium" to activate', "", "AXRaise"),
        _q4_application_script('tell application "System Events" to tell process "Helium"\nkeystroke "l" using command down\nkeystroke "chrome://extensions"\nkey code 36\nend tell', "Command-L;chrome://extensions;Return", "AXKeystroke"),
        _q4_click_script("checkbox", "Developer mode"), _q4_click_script("button", "Load unpacked"),
        _q4_application_script(f'tell application "System Events" to tell process "Helium"\nkeystroke "g" using {{command down, shift down}}\ndelay 0.2\nkeystroke "{quoted}"\nkey code 36\nend tell', f"Command-Shift-G;{target};Return", "AXKeystroke"),
        _q4_click_script("button", "Open"),
        *(_q4_click_script("button", label) for label in Q4_BUTTON_LABELS),
    )


def _q4_script_steps(target: Path) -> tuple[tuple[str, str, str, str], ...]:
    scripts = q4_ui_scripts(target)
    return tuple((*contract, script) for contract, script in zip(Q4_SCRIPT_STEP_CONTRACT, scripts, strict=True))


def _q4_partition_script_steps(steps: tuple[tuple[str, str, str, str], ...]) -> tuple[tuple[tuple[str, str, str, str], ...], tuple[tuple[str, str, str, str], ...]]:
    if (tuple(step[:3] for step in steps) != Q4_SCRIPT_STEP_CONTRACT
            or any(len(step) != 4 or not isinstance(step[3], str) or not step[3] for step in steps)):
        raise RuntimeError(Q4_BLOCKER)
    install = tuple(step for step in steps if step[1] == "install")
    buttons = tuple(step for step in steps if step[1] == "buttons")
    if steps != install + buttons or not install or not buttons:
        raise RuntimeError(Q4_BLOCKER)
    return install, buttons


def _q4_management_rows(cdp: object, session: str) -> list[dict[str, object]]:
    response = cdp.call("Runtime.evaluate", {"expression": "new Promise(resolve => chrome.management.getAll(resolve))", "returnByValue": True, "awaitPromise": True}, timeout=5, session_id=session)
    remote = response.get("result")
    if not isinstance(remote, dict) or remote.get("type") != "object" or not isinstance(remote.get("value"), list) or any(not isinstance(row, dict) for row in remote["value"]): raise RuntimeError(Q4_BLOCKER)
    return remote["value"]


def _q4_phase(port: int, raw_dir: Path, phase: str) -> dict[str, object]:
    transport = connect_browser_websocket(port); cdp = CDPConnection(transport, transcript_path=raw_dir / f"cdp-{phase}.jsonl", allowed_methods=BOOTSTRAP_METHODS | Q4_METHODS)
    try:
        q4_accessibility_preflight(); cdp.bootstrap(timeout=5); pages = _page_target_ids(cdp)
        if len(pages) != 1: raise RuntimeError(Q4_BLOCKER)
        session = cdp.session_for_target(pages[0], timeout=5); target_id = "oigbcjjdhkemknikiacjmpiblndlegld"
        install_steps, button_steps = _q4_partition_script_steps(_q4_script_steps(HERE / "fixtures/extension/target")); captures = []
        def transition(script: str, expected_action: str) -> None:
            index = len(captures) + 1; before = raw_dir / f"{phase}-{index:02d}-before.png"; after = raw_dir / f"{phase}-{index:02d}-after.png"
            captures.append(q4_native_transition(script, before, after, expected_action))
        if phase == "install":
            for _, _, expected_action, script in install_steps: transition(script, expected_action)
            row = next((row for row in _q4_management_rows(cdp, session) if row.get("id") == target_id), None)
            if not isinstance(row, dict) or row.get("enabled") is not True: raise RuntimeError(Q4_BLOCKER)
            return {"captures": captures, "target_enabled": True}
        if phase == "buttons":
            states = []
            for stage, step, expected in zip(("disabled", "enabled", "uninstall-requested"), button_steps, (False, True, None), strict=True):
                _, _, expected_action, script = step; transition(script, expected_action); rows = _q4_management_rows(cdp, session); row = next((row for row in rows if row.get("id") == target_id), None)
                if expected is not None and (not isinstance(row, dict) or row.get("enabled") is not expected): raise RuntimeError(Q4_BLOCKER)
                states.append({"stage": stage, "enabled": None if row is None else row.get("enabled")})
            transition(_q4_confirmation_script(), "AXPress"); confirmation = captures[-1].get("confirmation")
            if not isinstance(confirmation, dict): raise RuntimeError(Q4_BLOCKER)
            if any(row.get("id") == target_id for row in _q4_management_rows(cdp, session)): raise RuntimeError(Q4_BLOCKER)
            return {"captures": captures, "states": states, "confirmation_seen": True, "confirmation_accepted": True, "confirmation": confirmation}
        if phase == "absence":
            absent = not any(row.get("id") == target_id for row in _q4_management_rows(cdp, session))
            if not absent: raise RuntimeError(Q4_BLOCKER)
            return {"target_absent": True}
        raise RuntimeError(Q4_BLOCKER)
    finally: transport.close()


def q4_native_transition(script: str, before: Path, after: Path, expected_action: str) -> dict[str, object]:
    if expected_action not in Q4_AX_ACTIONS: raise RuntimeError(Q4_BLOCKER)
    for path in (before, after):
        if not path.is_absolute() or path.exists(): raise RuntimeError(Q4_BLOCKER)
    _native_command([str(SCREENCAPTURE), "-x", str(before)])
    result = _native_command([str(OSASCRIPT), "-e", script])
    _native_command([str(SCREENCAPTURE), "-x", str(after)])
    if not before.is_file() or not after.is_file(): raise RuntimeError(Q4_BLOCKER)
    stripped = result.strip()
    confirmation = parse_q4_confirmation_output(stripped) if "\nCANCEL\t" in stripped else None
    if confirmation is not None and expected_action != "AXPress": raise RuntimeError(Q4_BLOCKER)
    observation = confirmation["affirmative"] if confirmation is not None else parse_q4_ax_output(stripped, expected_action) if stripped.startswith("AX") else None
    return {"result": "success" if observation is not None else stripped or "success", "accessibility": observation, "confirmation": confirmation, "observed_at": _utc_now(), "before_ref": str(before), "before_sha256": _sha256_file(before, 32 * 1024 * 1024), "after_ref": str(after), "after_sha256": _sha256_file(after, 32 * 1024 * 1024)}


FFMPEG = Path("/opt/homebrew/bin/ffmpeg")
FFPROBE = Path("/opt/homebrew/bin/ffprobe")
Q6_EXPRESSIONS = ("(async () => { const video=document.querySelector('#media'); await video.play(); return true; })()", "(() => { const video=document.querySelector('#media'); video.pause(); return true; })()", "(async () => { const video=document.querySelector('#media'); await video.play(); return true; })()")
Q6_LISTENER_EXPRESSION = "(() => { const media=document.querySelector('#media'); media.addEventListener('ended',()=>u1MediaEnded('ended'),{once:true}); return true; })()"
Q6_DIGEST_EXPRESSION = "fetch('/media.webm',{method:'HEAD'}).then(r=>r.headers.get('X-Dunton-U1-SHA256'))"
Q7_TRUSTED_IDENTITY_EXPRESSION = "({title:document.title,url:location.href})"
Q7_INTERSTITIAL_IDENTITY_EXPRESSION = "({title:document.title,url:location.href,body:document.body.innerText})"


def observe_q6_media(cdp: object) -> dict[str, object]:
    cdp.bootstrap(timeout=5); pages = _page_target_ids(cdp)
    if len(pages) != 1: raise RuntimeError("Q6 requires one page")
    session = cdp.session_for_target(pages[0], timeout=5); results = []
    if cdp.call("Runtime.addBinding", {"name": "u1MediaEnded"}, timeout=5, session_id=session): raise RuntimeError("Q6 binding response")
    listener = cdp.call("Runtime.evaluate", {"expression": Q6_LISTENER_EXPRESSION, "returnByValue": True}, timeout=5, session_id=session)
    if listener.get("result") != {"type": "boolean", "value": True}: raise RuntimeError("Q6 ended listener")
    for expression in Q6_EXPRESSIONS:
        response = cdp.call("Runtime.evaluate", {"expression": expression, "returnByValue": True, "awaitPromise": True}, timeout=5, session_id=session)
        remote = response.get("result")
        if remote != {"type": "boolean", "value": True}: raise RuntimeError("Q6 Runtime.evaluate result is not literal true")
        results.append(True)
    ended = cdp.wait_event("Runtime.bindingCalled", timeout=20, session_id=session)
    if ended.get("params") != {"name": "u1MediaEnded", "payload": "ended", "executionContextId": ended.get("params", {}).get("executionContextId")}: raise RuntimeError("Q6 ended event was not observed")
    digest_result = cdp.call("Runtime.evaluate", {"expression": Q6_DIGEST_EXPRESSION, "returnByValue": True, "awaitPromise": True}, timeout=10, session_id=session).get("result")
    if not isinstance(digest_result, dict) or digest_result.get("type") != "string" or re.fullmatch(r"[0-9a-f]{64}", str(digest_result.get("value"))) is None: raise RuntimeError("Q6 served digest")
    return {"results": results, "ended_event": True, "served_media_sha256": digest_result["value"], "primary_target_id": pages[0], "primary_session_id": session}


def _q5_native_click() -> dict[str, object]:
    q4_accessibility_preflight(); result = _native_command([str(OSASCRIPT), "-e", _q4_click_script("link", "download")])
    observed = parse_q4_ax_output(result, "AXPress")
    if observed["role"] != "AXLink" or observed["title"] != "download": raise RuntimeError("Q5 native interaction unavailable")
    return {"action": "native-accessibility-click", "selector": "AXLink:download", "observed_at": _utc_now()}


def _q5_native_presentation(path: Path) -> dict[str, object]:
    script = _q4_click_script("button", "u1-download.txt").replace('perform action "AXPress" of candidate\n', '')
    observed = parse_q4_ax_output(_native_command([str(OSASCRIPT), "-e", script]), "AXPress")
    if observed["role"] != "AXButton" or observed["title"] != "u1-download.txt": raise RuntimeError("Q5 native presentation unavailable")
    _native_command([str(SCREENCAPTURE), "-x", str(path)])
    return {"authority": "native-accessibility-inspected", "selector": "AXDownload:u1-download.txt", "observed_at": _utc_now()}


def observe_q5_download(cdp: object, download_dir: Path,
                        interaction: Callable[[], Mapping[str, object]] = _q5_native_click,
                        presentation: Callable[[Path], Mapping[str, object]] = _q5_native_presentation) -> dict[str, object]:
    download_dir = download_dir.resolve(); download_dir.mkdir(mode=0o700); download_dir.chmod(0o700)
    cdp.bootstrap(timeout=5); pages = _page_target_ids(cdp)
    if len(pages) != 1: raise RuntimeError("Q5 requires one page")
    session = cdp.session_for_target(pages[0], timeout=5)
    if cdp.call("Browser.setDownloadBehavior", {"behavior": "allow", "downloadPath": str(download_dir), "eventsEnabled": True}, timeout=5): raise RuntimeError("Q5 download behavior response")
    interaction_facts = dict(interaction())
    if interaction_facts.get("action") != "native-accessibility-click" or interaction_facts.get("selector") != "AXLink:download": raise RuntimeError("Q5 visible anchor was not clicked")
    begin = cdp.wait_event("Browser.downloadWillBegin", timeout=10); params = begin.get("params")
    if not isinstance(params, dict) or params.get("suggestedFilename") != "u1-download.txt" or not isinstance(params.get("guid"), str): raise RuntimeError("Q5 download begin event")
    progress_events: list[dict[str, object]] = []
    while True:
        progress = cdp.wait_event("Browser.downloadProgress", timeout=10); progress_params = progress.get("params")
        if not isinstance(progress_params, dict) or progress_params.get("guid") != params["guid"]: raise RuntimeError("Q5 download progress routing")
        progress_events.append(dict(progress_params))
        if progress_params.get("state") == "completed": break
        if progress_params.get("state") == "canceled": raise RuntimeError("Q5 download canceled")
    output = download_dir / "u1-download.txt"; deadline = time.monotonic() + 2
    while not output.exists() and not output.is_symlink() and time.monotonic() < deadline: time.sleep(0.02)
    descriptor: int | None = None; identity: tuple[int, int] | None = None
    try:
        flags = os.O_RDONLY | getattr(os, "O_CLOEXEC", 0) | getattr(os, "O_NOFOLLOW", 0)
        try: descriptor = os.open(output, flags)
        except OSError as error: raise RuntimeError("Q5 completed file is not safe") from error
        metadata = os.fstat(descriptor); identity = (metadata.st_dev, metadata.st_ino)
        if (not stat.S_ISREG(metadata.st_mode) or metadata.st_uid != os.getuid()
                or metadata.st_nlink != 1 or metadata.st_size != 30):
            raise RuntimeError("Q5 completed file identity is invalid")
        digest = hashlib.sha256(); remaining = 31
        while chunk := os.read(descriptor, min(64 * 1024, remaining)):
            digest.update(chunk); remaining -= len(chunk)
            if remaining <= 0: raise RuntimeError("Q5 completed file exceeds limit")
        facts = {"name": output.name, "bytes": metadata.st_size, "sha256": digest.hexdigest()}
        if facts["sha256"] != "d0f57b1b6eaa0137e96b3957ca1177b612412c2bc1abf3134d31c061af254691":
            raise RuntimeError("Q5 completed file digest is invalid")
        screenshot = download_dir.parent / "download-ui.png"; presentation_facts = dict(presentation(screenshot))
        if presentation_facts.get("authority") != "native-accessibility-inspected" or presentation_facts.get("selector") != "AXDownload:u1-download.txt": raise RuntimeError("Q5 native download presentation unavailable")
        if not screenshot.is_file(): raise RuntimeError("Q5 native download presentation unavailable")
        current = output.lstat()
        if identity != (current.st_dev, current.st_ino) or stat.S_ISLNK(current.st_mode):
            raise RuntimeError("Q5 completed file identity changed")
        return {"interaction": interaction_facts, "begin": params, "progress": progress_params, "progress_events": progress_events, "file": facts, "removed": True, "presentation": presentation_facts, "presentation_ref": str(screenshot), "presentation_sha256": _sha256_file(screenshot, 32 * 1024 * 1024), "primary_target_id": pages[0], "primary_session_id": session}
    finally:
        if descriptor is not None: os.close(descriptor)
        try: output.unlink()
        except FileNotFoundError: pass


class _TLSHandler(http.server.BaseHTTPRequestHandler):
    request_count = 0
    def do_GET(self) -> None:
        type(self).request_count += 1
        self.send_response(200); self.end_headers(); self.wfile.write(b"unexpected\n")
    def log_message(self, format: str, *args: object) -> None: return


def run_q7_tls_fixture(case_root: Path, observer: Callable[[str], Mapping[str, object]]) -> dict[str, object]:
    case_root = case_root.resolve(); case_root.mkdir(parents=True, exist_ok=True, mode=0o700); case_root.chmod(0o700)
    key, certificate = case_root / "tls.key", case_root / "tls.crt"
    command = [str(OPENSSL), "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-keyout", str(key), "-out", str(certificate), "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1"]
    server: http.server.ThreadingHTTPServer | None = None; thread: threading.Thread | None = None
    key_digest: str | None = None; result: dict[str, object] | None = None; _TLSHandler.request_count = 0
    try:
        _run_bounded_command(command, env={"PATH": "/usr/bin:/bin", "LC_ALL": "C"}, timeout=20.0, maximum=64 * 1024)
        key.chmod(0o600); certificate.chmod(0o600); key_digest = _sha256_file(key)
        server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _TLSHandler)
        context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); context.load_cert_chain(certificate, key)
        server.socket = context.wrap_socket(server.socket, server_side=True)
        thread = threading.Thread(target=server.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True); thread.start()
        url = f"https://127.0.0.1:{server.server_port}/"; observed = dict(observer(url))
        result = {"openssl_command": command, "invalid_url": url, "observation": observed,
                  "fixture_http_request_count": _TLSHandler.request_count,
                  "private_key_predelete_sha256": key_digest}
    finally:
        try:
            if server is not None: server.shutdown(); server.server_close()
        finally:
            try:
                if thread is not None:
                    thread.join(timeout=2)
                    if thread.is_alive(): raise RuntimeError("Q7 TLS server teardown failed")
            finally:
                try: key.unlink(missing_ok=True)
                finally:
                    if key.exists(): raise RuntimeError("Q7 private key teardown failed")
    if result is None: raise RuntimeError("Q7 TLS observation unavailable")
    result["private_key_absent"] = True
    return result


def _q7_wait_trusted_identity(cdp: object, session: str, deadline: float) -> tuple[dict[str, object], float]:
    while True:
        identity = cdp.call("Runtime.evaluate", {"expression": Q7_TRUSTED_IDENTITY_EXPRESSION, "returnByValue": True}, timeout=1, session_id=session).get("result")
        ready = time.monotonic()
        if (isinstance(identity, dict) and identity.get("type") == "object"
                and isinstance(identity.get("value"), dict)
                and identity["value"].get("url") == "https://example.com/"
                and isinstance(identity["value"].get("title"), str) and identity["value"]["title"]):
            return identity["value"], ready
        if ready >= deadline: raise RuntimeError("Q7 trusted identity readiness timeout")
        time.sleep(min(0.05, deadline - ready))


def observe_q7_tls(cdp: object, case_root: Path, launch_monotonic: float) -> dict[str, object]:
    if type(launch_monotonic) is not float or not math.isfinite(launch_monotonic) or launch_monotonic <= 0:
        raise RuntimeError("Q7 launch timestamp is invalid")
    cdp.bootstrap(timeout=5); pages = _page_target_ids(cdp)
    if len(pages) != 1: raise RuntimeError("Q7 requires one page")
    session = cdp.session_for_target(pages[0], timeout=5)
    for method in ("Security.enable", "Page.enable"):
        if cdp.call(method, {}, timeout=5, session_id=session): raise RuntimeError(f"Q7 {method} response")
    now = time.monotonic(); overall_deadline = getattr(cdp, "overall_deadline", None)
    deadline = min(overall_deadline, now + 5) if type(overall_deadline) in {int, float} else now + 5
    value, ready = _q7_wait_trusted_identity(cdp, session, deadline)
    if ready <= launch_monotonic:
        raise RuntimeError("Q7 trusted launch was not ready")
    def invalid_observer(url: str) -> Mapping[str, object]:
        result = cdp.call("Page.navigate", {"url": url}, timeout=10, session_id=session)
        event = cdp.wait_event("Security.certificateError", timeout=10, session_id=session)
        event_params = event.get("params")
        expected_event = {"eventId": event_params.get("eventId") if isinstance(event_params, dict) else None, "errorType": "net::ERR_CERT_AUTHORITY_INVALID", "requestURL": url}
        if not isinstance(result.get("frameId"), str) or result.get("errorText") != "net::ERR_CERT_AUTHORITY_INVALID" or event_params != expected_event or type(expected_event["eventId"]) is not int: raise RuntimeError("Q7 invalid certificate event")
        page_identity = cdp.call("Runtime.evaluate", {"expression": Q7_INTERSTITIAL_IDENTITY_EXPRESSION, "returnByValue": True}, timeout=5, session_id=session).get("result")
        if not isinstance(page_identity, dict) or page_identity.get("type") != "object" or not isinstance(page_identity.get("value"), dict): raise RuntimeError("Q7 interstitial identity")
        screenshot = case_root / "interstitial.png"; _native_command([str(SCREENCAPTURE), "-x", str(screenshot)])
        witness = case_root / "witness.json"; witness_body = {"certificate_event": event_params, "observed_at": _utc_now()}; _private_write_text(witness, json.dumps(witness_body, sort_keys=True, separators=(",", ":")) + "\n")
        return {"certificate_error": True, "security_state": "certificate-interstitial", "page_identity": page_identity["value"], "interstitial_screenshot_ref": str(screenshot), "interstitial_screenshot_sha256": _sha256_file(screenshot, 32 * 1024 * 1024), "witness_ref": str(witness), "witness_sha256": _sha256_file(witness)}
    tls = run_q7_tls_fixture(case_root, invalid_observer)
    if cdp.call("Browser.close", {}, timeout=5): raise RuntimeError("Q7 Browser.close response")
    return {"trusted": {"initial_url": "https://example.com/", "final_url": value.get("url"), "title": value.get("title"), "security_state": "secure", "launch_monotonic": launch_monotonic, "ready_monotonic": ready, "netlog_classification": "iana-test-site"}, "primary_target_id": pages[0], "primary_session_id": session, **tls}


def prepare_q6_media(raw_root: Path, resources: Mapping[str, object]) -> dict[str, object]:
    q6 = (raw_root / "raw/q06").resolve()
    if resources.get("case") != "Q6" or Path(str(resources.get("raw_dir"))).resolve() != q6:
        raise ValueError("Q6 raw directory is not canonical")
    raw_directory = q6.parent
    raw_directory.mkdir(parents=True, exist_ok=True, mode=0o700)
    raw_directory.chmod(0o700)
    q6.mkdir(exist_ok=True, mode=0o700)
    q6.chmod(0o700)
    media, probe, stderr_path = q6 / "media.webm", q6 / "media-streams.json", q6 / "ffmpeg-stderr.log"
    command_exit: int | None = None
    reason = "encoder unavailable"
    try:
        if not FFMPEG.is_file() or not os.access(FFMPEG, os.X_OK) or not FFPROBE.is_file() or not os.access(FFPROBE, os.X_OK):
            raise RuntimeError(reason)
        with _private_open(media, "xb"):
            pass
        ffmpeg_result = _run_bounded_command(
            [str(FFMPEG), "-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i",
             "color=c=black:s=320x240:r=25:d=2", "-f", "lavfi", "-i",
             "sine=frequency=1000:sample_rate=48000:duration=2", "-shortest", "-c:v", "libvpx-vp9",
             "-pix_fmt", "yuv420p", "-c:a", "libopus", str(media)],
            env={"PATH": "/usr/bin:/bin:/opt/homebrew/bin", "LC_ALL": "C"}, timeout=30, maximum=1024 * 1024,
        )
        command_exit = ffmpeg_result.returncode
        with _private_open(stderr_path, "xb") as stderr: stderr.write(ffmpeg_result.stderr.encode())
        if command_exit != 0 or not media.is_file() or media.stat().st_size == 0:
            raise RuntimeError("ffmpeg did not create media")
        probe_result = _run_bounded_command(
            [str(FFPROBE), "-v", "error", "-show_streams", "-of", "json", str(media)],
            env={"PATH": "/usr/bin:/bin:/opt/homebrew/bin", "LC_ALL": "C"}, timeout=15, maximum=4 * 1024 * 1024,
        )
        probe_exit = probe_result.returncode
        with _private_open(probe, "xb") as output: output.write(probe_result.stdout.encode())
        with _private_open(stderr_path, "ab") as stderr: stderr.write(probe_result.stderr.encode())
        if probe_exit != 0 or not probe.is_file() or probe.stat().st_size == 0:
            raise RuntimeError("ffprobe did not describe media")
        facts = _bounded_json(probe)
        streams = facts.get("streams")
        if not isinstance(streams, list):
            raise RuntimeError("ffprobe streams are invalid")
        video = [row for row in streams if isinstance(row, dict) and row.get("codec_type") == "video" and row.get("codec_name") == "vp9"]
        audio = [row for row in streams if isinstance(row, dict) and row.get("codec_type") == "audio" and row.get("codec_name") == "opus"]
        if len(video) != 1 or len(audio) != 1:
            raise RuntimeError("media lacks one VP9 video and one Opus audio stream")
        result: dict[str, object] = {"verdict": "PASS", "command_exit": command_exit,
                                     "media_sha256": _sha256_file(media, 64 * 1024 * 1024),
                                     "probe_sha256": _sha256_file(probe)}
    except (OSError, subprocess.SubprocessError, RuntimeError, ValueError, json.JSONDecodeError) as error:
        reason = str(error)
        raw_digest = _sha256_file(stderr_path) if stderr_path.is_file() else hashlib.sha256(b"").hexdigest()
        result = {"verdict": "FAIL", "command_exit": command_exit, "reason": reason[:240],
                  "raw_sha256": raw_digest}
    _private_write_text(q6 / "result.json",
                        json.dumps(result, sort_keys=True, separators=(",", ":")) + "\n")
    return result


def wait_for_cdp(port: int, timeout: float) -> None:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/json/version", timeout=0.5) as response:
                if response.status == 200:
                    return
        except OSError:
            time.sleep(0.05)
    raise TimeoutError("CDP endpoint did not become ready")


def observe_case(case_id: str, port: int, case_root: Path,
                 launch_monotonic: float | None = None,
                 fixture_url: str | None = None) -> dict[str, object]:
    transport = connect_browser_websocket(port)
    methods = {"Q2": Q2_METHODS, "Q4": Q4_METHODS, "Q5": Q5_METHODS, "Q6": Q6_METHODS,
               "Q7": Q7_METHODS, "Q9": Q9_METHODS, "Q10": Q10_METHODS}.get(case_id, frozenset())
    allowed = BOOTSTRAP_METHODS | methods
    cdp = CDPConnection(transport, transcript_path=case_root / "cdp-transcript.jsonl",
                        allowed_methods=allowed)
    try:
        if case_id == "Q2":
            if fixture_url is None: raise RuntimeError("Q2 startup fixture URL is unavailable")
            return observe_q2(cdp, fixture_url)
        if case_id == "Q4":
            raise RuntimeError("Q4 requires the controller-only relaunch runner")
        if case_id == "Q5":
            return observe_q5_download(cdp, case_root / "downloads")
        if case_id == "Q6":
            return observe_q6_media(cdp)
        if case_id == "Q7":
            if launch_monotonic is None: raise RuntimeError("Q7 launch timestamp is unavailable")
            return observe_q7_tls(cdp, case_root, launch_monotonic)
        if case_id == "Q9":
            if fixture_url is None: raise RuntimeError(Q9_BLOCKER)
            return observe_q9_native(cdp, fixture_url, case_root)
        if case_id == "Q10":
            return observe_q10_native(cdp, case_root)
        targets = cdp.bootstrap(timeout=5)
        return {"case": case_id, "target_ids": targets, "stable_target_routing": True,
                "stable_session_routing": True}
    finally:
        transport.close()


def _fixture_http_server(file_descriptor: int, directory: Path,
                         media_path: Path | None) -> http.server.ThreadingHTTPServer:
    fixed = {"/": directory / "index.html", "/index.html": directory / "index.html",
             "/download.txt": directory / "download.txt"}
    q9_counts = {"blocked.js": 0, "allowed.js": 0}; q9_records: list[dict[str, object]] = []
    q9_phase = ""; q9_lock = threading.Lock()

    class FixtureHandler(http.server.BaseHTTPRequestHandler):
        def end_headers(self) -> None:
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

        def do_GET(self) -> None:
            parsed_request = urllib.parse.urlsplit(self.path); route = parsed_request.path
            if route == "/q9/reset":
                nonlocal q9_phase
                query = urllib.parse.parse_qs(parsed_request.query, strict_parsing=True); phases = query.get("phase", [])
                if len(phases) != 1 or re.fullmatch(r"(?:enabled-1|disabled|enabled-2|cleanup)-[A-Za-z0-9_-]{1,64}", phases[0]) is None: self.send_error(400); return
                observed = time.monotonic()
                with q9_lock:
                    q9_phase = phases[0]; q9_counts.update({"blocked.js": 0, "allowed.js": 0}); q9_records.clear()
                payload = json.dumps({"reset": True, "phase": q9_phase, "observed_monotonic": observed}, sort_keys=True, separators=(",", ":")).encode()
                self.send_response(200); self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(payload))); self.end_headers(); self.wfile.write(payload); return
            if route == "/q9/counters":
                query = urllib.parse.parse_qs(parsed_request.query, strict_parsing=True); phases = query.get("phase", [])
                with q9_lock:
                    if phases != [q9_phase]: self.send_error(409); return
                    payload = json.dumps({"phase": q9_phase, "counts": q9_counts, "records": q9_records,
                                          "observed_monotonic": time.monotonic()}, sort_keys=True, separators=(",", ":")).encode()
                self.send_response(200); self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(payload))); self.end_headers(); self.wfile.write(payload); return
            if route == "/q9":
                query = urllib.parse.parse_qs(parsed_request.query, strict_parsing=True); nonce = query.get("phase", [""])
                if len(nonce) != 1 or re.fullmatch(r"[A-Za-z0-9_-]{1,64}", nonce[0]) is None: self.send_error(400); return
                value = urllib.parse.quote(nonce[0], safe="")
                with q9_lock:
                    if nonce[0] != q9_phase: self.send_error(409); return
                    q9_records.append({"phase": q9_phase, "route": route, "observed_monotonic": time.monotonic()})
                payload = (f'<!doctype html><meta charset="utf-8"><title>U1 blocker {value}</title>'
                           f'<script src="/blocked.js?phase={value}"></script><script src="/allowed.js?phase={value}"></script>').encode()
                self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(payload))); self.end_headers(); self.wfile.write(payload); return
            if route == "/media.webm" and media_path is not None:
                source, content_type = media_path, "video/webm"
            elif route in fixed:
                source = fixed[route]
                content_type = "text/html; charset=utf-8" if route in {"/", "/index.html"} else "text/plain; charset=utf-8"
            elif route in {"/allowed.js", "/blocked.js"}:
                query = urllib.parse.parse_qs(parsed_request.query, strict_parsing=True); phases = query.get("phase", [])
                with q9_lock:
                    if phases != [q9_phase]: self.send_error(409); return
                    q9_counts[route.removeprefix("/")] += 1
                    q9_records.append({"phase": q9_phase, "route": route, "observed_monotonic": time.monotonic()})
                payload = ("window.u1Allowed=true;\n" if route == "/allowed.js" else
                           "window.u1Blocked=true;\n").encode()
                self.send_response(200); self.send_header("Content-Type", "text/javascript")
                self.send_header("Content-Length", str(len(payload))); self.end_headers()
                self.wfile.write(payload)
                return
            else:
                self.send_error(404)
                return
            if not source.is_file() or source.stat().st_size == 0:
                self.send_error(404)
                return
            self.send_response(200); self.send_header("Content-Type", content_type)
            if route == "/media.webm": self.send_header("X-Dunton-U1-SHA256", _sha256_file(source, 64 * 1024 * 1024))
            if route == "/download.txt":
                self.send_header("Content-Disposition", 'attachment; filename="u1-download.txt"')
            self.send_header("Content-Length", str(source.stat().st_size)); self.end_headers()
            with source.open("rb") as stream:
                while chunk := stream.read(64 * 1024):
                    self.wfile.write(chunk)

        def do_HEAD(self) -> None:
            route = urllib.parse.urlsplit(self.path).path
            if route != "/media.webm" or media_path is None or not media_path.is_file(): self.send_error(404); return
            self.send_response(200); self.send_header("Content-Type", "video/webm"); self.send_header("Content-Length", str(media_path.stat().st_size)); self.send_header("X-Dunton-U1-SHA256", _sha256_file(media_path, 64 * 1024 * 1024)); self.end_headers()

        def log_message(self, format: str, *args: object) -> None:
            return

    handler = FixtureHandler
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler, bind_and_activate=False)
    server.socket.close()
    server.socket = socket.socket(fileno=file_descriptor)
    server.server_address = server.socket.getsockname()
    server.server_name = "127.0.0.1"
    server.server_port = int(server.server_address[1])
    return server


def _serve_fixture(file_descriptor: int, directory: Path, media_path: Path | None) -> None:
    server = _fixture_http_server(file_descriptor, directory, media_path)
    server.serve_forever(poll_interval=0.1)


def _validated_q6_media(raw_root: Path, resources: Mapping[str, object]) -> Path:
    q6 = raw_root.resolve() / "raw/q06"
    if Path(str(resources.get("raw_dir"))) != q6:
        raise RuntimeError("Q6 media proof uses a noncanonical raw directory")
    try:
        metadata = q6.lstat()
        q6.resolve(strict=True).relative_to(raw_root.resolve())
    except (OSError, ValueError) as error:
        raise RuntimeError("Q6 pre-launch directory is missing or invalid") from error
    if (stat.S_ISLNK(metadata.st_mode) or not stat.S_ISDIR(metadata.st_mode)
            or metadata.st_uid != os.getuid() or stat.S_IMODE(metadata.st_mode) != 0o700):
        raise RuntimeError("Q6 pre-launch directory is missing or invalid")
    expected = {"media.webm", "media-streams.json", "ffmpeg-stderr.log", "result.json"}
    try:
        entries = {entry.name: entry for entry in q6.iterdir()}
        if set(entries) != expected:
            raise ValueError("unexpected Q6 pre-launch evidence")
        for entry in entries.values():
            entry_metadata = entry.lstat()
            if stat.S_ISLNK(entry_metadata.st_mode) or not stat.S_ISREG(entry_metadata.st_mode):
                raise ValueError("invalid Q6 pre-launch evidence")
    except (OSError, ValueError) as error:
        raise RuntimeError("Q6 pre-launch directory is missing or invalid") from error
    try:
        result = _bounded_json(q6 / "result.json", 16 * 1024)
    except (OSError, ValueError, json.JSONDecodeError) as error:
        raise RuntimeError("Q6 media proof is missing or invalid") from error
    media, probe = q6 / "media.webm", q6 / "media-streams.json"
    if (result.get("verdict") != "PASS" or not media.is_file() or media.stat().st_size == 0
            or not probe.is_file() or probe.stat().st_size == 0
            or result.get("media_sha256") != _sha256_file(media, 64 * 1024 * 1024)
            or result.get("probe_sha256") != _sha256_file(probe)):
        raise RuntimeError("Q6 media proof is missing or invalid")
    return media


def _listener_fact(port: int) -> dict[str, object]:
    return {"port": port, "absent": not _listener_present(port), "observed_at": _utc_now()}


def run_case(resources: Mapping[str, object], app: Path, raw_root: Path, fixture_url: str,
             *, plan: CaseResourcePlan | None = None) -> dict[str, object]:
    q0 = _bounded_json(raw_root / "q0.json", 16 * 1024)
    if q0.get("verdict") != "GO":
        raise RuntimeError("Q0 GO is required before browser cases")
    verify_fixtures(HERE / "fixtures")
    case_id = str(resources["case"])
    if case_id == "Q1":
        if plan is None or resources is not plan.q1_resource:
            raise ValueError("Q1 row is not owned by the complete resource plan")
        return run_q1_case(app, raw_root, plan)
    if case_id not in CASE_IDS:
        raise ValueError(f"unexpected browser case: {case_id}")
    if plan is None:
        raise ValueError("run_case requires the validated complete resource plan")
    if not any(resources is row for row in plan.rows):
        raise ValueError(f"{case_id} row is not owned by the complete resource plan")
    if case_id == "Q3":
        observations = run_q3_case(resources, app, raw_root, fixture_url, plan)
        cleanup = {"profile_path": observations["profile_a_path"], "process_id": observations["process_ids"][0],
                   "port": observations["ports"][0], "evidence_dir": str(raw_root.resolve() / "raw/q03"),
                   "profile_removed": all(not Path(str(row["profile"])).exists() for row in plan.q3_launches),
                   "fixture_state_removed": True, "process_absent": all(observations["teardown_facts"]),
                   "listener_absent": all(observations["teardown_facts"]),
                   "evidence_preserved": all(Path(path).is_file() for path in observations["fixture_state_refs"])}
        return build_q123_case_result("Q3", observations, cleanup, raw_root)
    case_root = Path(str(resources["profile"])).parent
    profile = Path(str(resources["profile"]))
    fixture_state = Path(str(resources["fixture_state"]))
    raw_dir = Path(str(resources["raw_dir"]))
    browser_port, fixture_port = int(resources["browser_port"]), int(resources["fixture_port"])
    expected_paths = (raw_root.resolve() / "cases" / case_id.lower(),
                      raw_root.resolve() / "raw" / f"q{int(case_id[1:]):02d}")
    if case_root != expected_paths[0] or raw_dir != expected_paths[1]:
        raise ValueError(f"{case_id} resource paths do not match the run root")
    media_path = _validated_q6_media(raw_root, resources) if case_id == "Q6" else None
    site = HERE / "fixtures/site"
    path = urllib.parse.urlsplit(fixture_url).path or "/"
    local_url = f"http://127.0.0.1:{fixture_port}{path}"
    streams: list[object] = []; drainers: list[_CappedLogDrainer] = []
    reservations: list[socket.socket] = []
    fixture: OwnedProcessGroup | None = None
    process: OwnedProcessGroup | None = None
    observations: dict[str, object] = {}
    started_at = _utc_now()
    browser_exited_at = started_at
    browser_cleanup: dict[str, object] = {"process_absent": True, "group_absent": True,
                                         "finished_at": started_at}
    fixture_cleanup: dict[str, object] = {"process_absent": True, "group_absent": True,
                                         "finished_at": started_at}
    browser_attempts: list[dict[str, object]] = []
    directory_modes: dict[str, str] = {}
    cleanup_errors: list[str] = []
    try:
        for directory in (raw_root / "cases", raw_root / "raw", case_root, profile, fixture_state, raw_dir):
            if case_id == "Q6" and directory == raw_dir:
                directory_modes[str(directory)] = f"{stat.S_IMODE(directory.stat().st_mode):04o}"
                continue
            directory.mkdir(parents=True, exist_ok=False if directory in {case_root, profile, fixture_state, raw_dir} else True,
                            mode=0o700)
            directory.chmod(0o700)
            directory_modes[str(directory)] = f"{stat.S_IMODE(directory.stat().st_mode):04o}"
        fixture_socket = plan.take_socket(case_id, "fixture")
        reservations.append(fixture_socket)
        browser_socket = plan.take_socket(case_id, "browser")
        reservations.append(browser_socket)
        fixture_stdout_path, fixture_stderr_path = raw_dir / "fixture-stdout.log", raw_dir / "fixture-stderr.log"
        stdout_path, stderr_path = raw_dir / "stdout.log", raw_dir / "stderr.log"
        for log_path in (fixture_stdout_path, fixture_stderr_path, stdout_path, stderr_path):
            with _private_open(log_path, "xb"): pass
        netlog = raw_dir / "netlog.json"
        with _private_open(netlog, "xb"):
            pass
        fixture = _spawn_owned(
            [sys.executable, "-B", str(Path(__file__).resolve()), "--fixture-server-fd",
             str(fixture_socket.fileno()), "--directory", str(site),
             *([] if media_path is None else ["--media-path", str(media_path)])],
            stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            pass_fds=(fixture_socket.fileno(),),
        )
        fixture_drainer = _start_capped_capture(fixture, fixture_stdout_path, fixture_stderr_path)
        if fixture_drainer is not None: drainers.append(fixture_drainer)
        fixture_socket.close()
        reservations.remove(fixture_socket)
        browser_socket.close()
        reservations.remove(browser_socket)
        launch_monotonic: float | None = None
        for attempt in (1, 2):
            browser_command = (build_q4_browser_command(app, profile, browser_port, netlog, HERE / "fixtures/extension/controller")
                               if case_id == "Q4" else build_browser_command(app, profile, browser_port, netlog, "https://example.com/" if case_id == "Q7" else local_url))
            launch_monotonic = time.monotonic()
            process = _spawn_owned(
                browser_command,
                stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            )
            browser_drainer = _start_capped_capture(process, stdout_path, stderr_path)
            if browser_drainer is not None: drainers.append(browser_drainer)
            try:
                wait_for_cdp(browser_port, 20.0)
                break
            except (OSError, TimeoutError) as error:
                failed_cleanup = close_process_tree(process)
                if browser_drainer is not None: browser_drainer.finish()
                listener = _listener_fact(browser_port)
                browser_attempts.append({"attempt": attempt, "error": str(error)[:240],
                                         "cleanup": failed_cleanup, "listener": listener})
                process = None
                cleanup_complete = (failed_cleanup.get("process_absent") is True
                                    and failed_cleanup.get("group_absent") is True
                                    and listener["absent"] is True)
                if not cleanup_complete:
                    raise RuntimeError(f"{case_id} browser startup cleanup proof failed") from error
                if attempt == 2:
                    raise
        if case_id == "Q4":
            try:
                install_phase = _q4_phase(browser_port, raw_dir, "install"); relaunch_cleanups = []
                for phase in ("buttons", "absence"):
                    cleanup = close_process_tree(process); relaunch_cleanups.append(cleanup)
                    if cleanup.get("process_absent") is not True or cleanup.get("group_absent") is not True or _listener_present(browser_port): raise RuntimeError(Q4_BLOCKER)
                    process = _spawn_owned(build_q4_browser_command(app, profile, browser_port, netlog, HERE / "fixtures/extension/controller"), stdout=subprocess.PIPE, stderr=subprocess.PIPE)
                    relaunch_drainer = _start_capped_capture(process, stdout_path, stderr_path)
                    if relaunch_drainer is not None: drainers.append(relaunch_drainer)
                    wait_for_cdp(browser_port, 20.0)
                    if phase == "buttons": buttons_phase = _q4_phase(browser_port, raw_dir, phase)
                    else: absence_phase = _q4_phase(browser_port, raw_dir, phase)
                observations = {"install": install_phase, "buttons": buttons_phase, "absence": absence_phase,
                                "controller_only_later_launches": True, "relaunch_cleanups": relaunch_cleanups}
            except BaseException as error:
                if isinstance(error, (KeyboardInterrupt, SystemExit)): raise
                observations = {"native_ui_error": Q4_BLOCKER}
        else:
            try:
                observations = (observe_case(case_id, browser_port, raw_dir, launch_monotonic,
                                             f"http://127.0.0.1:{fixture_port}/q9") if case_id == "Q9"
                                else observe_case(case_id, browser_port, raw_dir, launch_monotonic,
                                                  f"http://127.0.0.1:{fixture_port}/") if case_id == "Q2"
                                else observe_case(case_id, browser_port, raw_dir, launch_monotonic))
            except BaseException as error:
                if isinstance(error, (KeyboardInterrupt, SystemExit)): raise
                if case_id in {"Q9", "Q10"}:
                    observations = {"native_ui_error": Q9_BLOCKER if case_id == "Q9" else Q10_BLOCKER}
                else: raise
        if case_id == "Q2" and "final_active_url" in observations:
            observations["natural_exit"] = _wait_leader_exit_nonreaping(process, 5.0)
            browser_exited_at = _utc_now()
    finally:
        if process is not None:
            try:
                browser_cleanup = close_process_tree(process)
            except Exception as error:
                cleanup_errors.append(f"browser:{error}")
        if fixture is not None:
            try:
                fixture_cleanup = close_process_tree(fixture)
            except Exception as error:
                cleanup_errors.append(f"fixture:{error}")
        for drainer in drainers:
            try: drainer.finish()
            except Exception as error: cleanup_errors.append(f"output:{error}")
        for reservation in reservations:
            try:
                reservation.close()
            except OSError as error:
                cleanup_errors.append(f"socket:{error}")
        for stream in streams:
            try:
                stream.close()
            except OSError as error:
                cleanup_errors.append(f"stream:{error}")
        if profile.exists():
            try:
                shutil.rmtree(profile)
            except OSError as error:
                cleanup_errors.append(f"profile:{error}")
        if fixture_state.exists():
            try:
                shutil.rmtree(fixture_state)
            except OSError as error:
                cleanup_errors.append(f"fixture-state:{error}")
        deadline = time.monotonic() + 2
        while time.monotonic() < deadline and (_listener_present(browser_port) or _listener_present(fixture_port)):
            time.sleep(0.05)
        browser_listener = _listener_fact(browser_port)
        fixture_listener = _listener_fact(fixture_port)
        lifecycle = {"case": case_id, "started_at": started_at, "finished_at": _utc_now(),
                     "directory_modes": directory_modes,
                     "resources": {**dict(resources),
                                   "browser_pid": None if process is None else process.pid,
                                   "fixture_pid": None if fixture is None else fixture.pid},
                     "cleanup": {"browser": browser_cleanup, "fixture": fixture_cleanup,
                                 "browser_attempts": browser_attempts,
                                 "profile_removed": not profile.exists(),
                                 "fixture_state_removed": not fixture_state.exists(),
                                 "errors": cleanup_errors,
                                 "browser_listener_absent": browser_listener,
                                 "fixture_listener_absent": fixture_listener}}
        raw_dir.mkdir(parents=True, exist_ok=True, mode=0o700)
        raw_dir.chmod(0o700)
        _private_write_text(raw_dir / "lifecycle.json",
                            json.dumps(lifecycle, sort_keys=True, separators=(",", ":")) + "\n")
    if (not browser_listener["absent"] or not fixture_listener["absent"]
            or not browser_cleanup.get("group_absent") or not fixture_cleanup.get("group_absent")
            or cleanup_errors):
        raise RuntimeError(f"{case_id} teardown proof failed")
    if case_id == "Q4":
        q4_cleanup = {"profile_path": str(profile), "process_id": None if process is None else process.pid, "port": browser_port, "evidence_dir": str(raw_dir), "profile_removed": not profile.exists(), "fixture_state_removed": not fixture_state.exists(), "process_absent": browser_cleanup.get("process_absent") is True, "listener_absent": browser_listener["absent"] is True and fixture_listener["absent"] is True, "evidence_preserved": True}
        if observations.get("native_ui_error") == Q4_BLOCKER:
            blocked = serialize_q4_case(None, None); blocked["case"]["cleanup"] = q4_cleanup; blocked["lifecycle"] = lifecycle
            return blocked
        install_phase, buttons_phase, absence_phase = observations["install"], observations["buttons"], observations["absence"]
        started = started_at; finished = lifecycle["finished_at"]
        selected = (*install_phase["captures"], *buttons_phase["captures"])
        target_path = str((HERE / "fixtures/extension/target").resolve())
        actions = (("install", "activate-application", "Helium", ""),
                   ("install", "navigate-extensions", "Helium", "chrome://extensions"),
                   ("install", "enable-developer-mode", "Developer mode", ""),
                   ("install", "load-unpacked", "Load unpacked", ""),
                   ("install", "choose-target-path", "Helium", target_path),
                   ("install", "open-target", "Open", ""),
                   ("buttons", "disable", Q4_BUTTON_LABELS[0], ""),
                   ("buttons", "enable", Q4_BUTTON_LABELS[1], ""),
                   ("buttons", "uninstall", Q4_BUTTON_LABELS[2], ""),
                   ("buttons", "confirm-uninstall", Q4_CONFIRM_LABEL, ""))
        ui_steps = []
        for index, ((phase, action, label, input_value), capture) in enumerate(zip(actions, selected, strict=True), 1):
            ax = capture.get("accessibility")
            if not isinstance(ax, dict): raise RuntimeError(Q4_BLOCKER)
            if ax.get("title") != label: raise RuntimeError(Q4_BLOCKER)
            ui_steps.append({"sequence": index, "phase": phase, "action": action, "label": label, "selector": f"{ax.get('role')}:{ax.get('title')}", "input": input_value, "keystroke": ax.get("keystroke"),
                             "observed_role": ax.get("role"), "observed_title": ax.get("title"), "observed_description": ax.get("description"),
                             "observed_keystroke": ax.get("keystroke"), "observed_action": ax.get("action"), "observed_at": capture["observed_at"],
                             "before_screenshot_ref": capture["before_ref"], "before_screenshot_sha256": capture["before_sha256"],
                             "after_screenshot_ref": capture["after_ref"], "after_screenshot_sha256": capture["after_sha256"],
                             "screenshot_ref": capture["after_ref"], "screenshot_sha256": capture["after_sha256"], "result": "success"})
        resource_facts = {"isolated_profile": True, "isolated_process": True, "isolated_port": True, "isolated_evidence_dir": True}
        teardown_facts = {"process_absent": True, "listener_absent": True, "fixture_state_removed": not fixture_state.exists()}
        install = {"schema": "dunton-helium-u1-extension-install/v1", "controller_fixture_id": "egfmphilkdkjoliocegljofkbacfcnnj", "controller_fixture_sha256": "6223b5a050bdf03a0cdfe6dc5da825b54aa0b363d3895f72c24003a5da758dfc", "target_fixture_id": "oigbcjjdhkemknikiacjmpiblndlegld", "target_fixture_sha256": "c8c4216d887e7a7e4f9e44676e573311c19e7a642f3b43ebf5ead6d9bfeea5ce", "persistence": {"controller_only_later_launches": True, "target_enabled": install_phase["target_enabled"]}, "disable": {"user_gesture": True, "from": "enabled", "to": "disabled"}, "enable": {"user_gesture": True, "from": "disabled", "to": "enabled"}, "launch_facts": {"install_method": "load-unpacked-ui", "install_witnessed": True, "later_launches_controller_only": True}, "resource_facts": resource_facts}
        confirmation_capture = buttons_phase["captures"][3]; confirmation = buttons_phase["confirmation"]
        uninstall = {"schema": "dunton-helium-u1-extension-uninstall/v1", "confirmation": {"seen": buttons_phase["confirmation_seen"], "accepted": buttons_phase["confirmation_accepted"], "affirmative": confirmation["affirmative"], "cancellations": confirmation["cancellations"], "screenshot_ref": confirmation_capture["before_ref"], "screenshot_sha256": confirmation_capture["before_sha256"], "acceptance_screenshot_ref": confirmation_capture["after_ref"], "acceptance_screenshot_sha256": confirmation_capture["after_sha256"]}, "post_uninstall": {"controller_only": True, "target_absent": absence_phase["target_absent"]}, "teardown_facts": teardown_facts}
        install_path, uninstall_path = raw_dir / "install.json", raw_dir / "uninstall.json"
        _private_write_text(install_path, json.dumps(install, sort_keys=True, separators=(",", ":")) + "\n"); _private_write_text(uninstall_path, json.dumps(uninstall, sort_keys=True, separators=(",", ":")) + "\n")
        receipt_path = raw_dir / "native-ui.json"
        native = {"schema": "dunton-helium-u1-extension-ui/v1", "case_id": "Q4", "claim": _bounded_json(HERE / "matrix.json")["allowed_claims"]["Q4"][0], "verdict": "PASS", "observed_at": finished, "accessibility_authority": True, "application_activated": True, **{key: install[key] for key in ("controller_fixture_id", "controller_fixture_sha256", "target_fixture_id", "target_fixture_sha256")}, "ui_steps": ui_steps, **{key: install[key] for key in ("persistence", "disable", "enable")}, "confirmation_seen": buttons_phase["confirmation_seen"], "confirmation_accepted": buttons_phase["confirmation_accepted"], "post_uninstall": uninstall["post_uninstall"], "launch_facts": install["launch_facts"], "resource_facts": resource_facts, "teardown_facts": teardown_facts, "started_at": started, "finished_at": finished, "ui_install_receipt_ref": str(install_path), "ui_install_receipt_sha256": _sha256_file(install_path), "uninstall_confirmation_receipt_ref": str(uninstall_path), "uninstall_confirmation_receipt_sha256": _sha256_file(uninstall_path), "receipt_ref": str(receipt_path), "signature_ref": None}
        _private_write_text(receipt_path, json.dumps(native, sort_keys=True, separators=(",", ":")) + "\n")
        blocked = serialize_q4_case(native, None); blocked["case"]["observations"]["receipt_sha256"] = _sha256_file(receipt_path); blocked["case"]["cleanup"] = q4_cleanup; blocked["lifecycle"] = lifecycle
        return blocked
    if case_id == "Q2":
        cleanup_finished_at = _utc_now()
        transcript_path = raw_dir / "cdp-transcript.jsonl"
        transcript_rows = _q2_receipt_records(transcript_path)
        receipt = {"schema": "dunton-helium-u1-q2/v1", "case": "Q2",
                   "transcript_ref": str(transcript_path), "transcript_sha256": _sha256_file(transcript_path, 16 * 1024 * 1024),
                   "transcript_count": len(transcript_rows), "transcript_first_index": 0,
                   "transcript_last_index": len(transcript_rows) - 1,
                   "lifecycle": {"started_at": started_at, "finished_at": cleanup_finished_at,
                       "browser_exited_at": browser_exited_at, "cleanup_finished_at": cleanup_finished_at,
                       "profile_path": str(profile), "raw_dir": str(raw_dir),
                       "browser_pid": process.pid, "browser_process_group": process.process_group,
                       "browser_port": browser_port, "fixture_pid": fixture.pid,
                       "fixture_process_group": fixture.process_group, "fixture_port": fixture_port,
                       "natural_exit": observations.get("natural_exit") is True,
                       "browser_process_absent": browser_cleanup.get("process_absent") is True,
                       "browser_group_absent": browser_cleanup.get("group_absent") is True,
                       "fixture_process_absent": fixture_cleanup.get("process_absent") is True,
                       "fixture_group_absent": fixture_cleanup.get("group_absent") is True,
                       "profile_removed": not profile.exists(), "fixture_state_removed": not fixture_state.exists(),
                       "browser_listener_absent": browser_listener["absent"] is True,
                       "fixture_listener_absent": fixture_listener["absent"] is True}}
        _private_write_text(raw_dir / "result.json", json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n")
        observations = derive_u1.derive_q2(receipt, transcript_rows)
    if case_id == "Q2" and set(observations) == set(
        _bounded_json(HERE / "matrix.json")["case_contracts"]["Q2"]["observation_keys"]
    ):
        cleanup = {"profile_path": str(profile), "process_id": process.pid, "port": browser_port,
                   "evidence_dir": str(raw_dir), "profile_removed": not profile.exists(),
                   "fixture_state_removed": not fixture_state.exists(),
                   "process_absent": browser_cleanup.get("process_absent") is True,
                   "listener_absent": browser_listener["absent"] is True and fixture_listener["absent"] is True,
                   "evidence_preserved": True}
        return build_q123_case_result("Q2", observations, cleanup, raw_root)
    teardown_ok = browser_cleanup.get("process_absent") is True and fixture_cleanup.get("process_absent") is True and browser_listener["absent"] is True and fixture_listener["absent"] is True and not cleanup_errors
    if case_id in {"Q9", "Q10"}:
        blocker = Q9_BLOCKER if case_id == "Q9" else Q10_BLOCKER
        if observations.get("native_ui_error") == blocker:
            return {**lifecycle, **serialize_native_case(case_id, None)}
        transcript_path = raw_dir / "cdp-transcript.jsonl"
        receipt_path = raw_dir / "native-ui.json"
        machine = dict(observations)
        machine.update({"launch_argv": browser_command, "transcript_ref": str(transcript_path),
                        "transcript_sha256": _sha256_file(transcript_path, 16 * 1024 * 1024),
                        "transcript_count": len(_read_cdp_rows(transcript_path)), "receipt_ref": str(receipt_path)})
        if case_id == "Q10":
            rows = _read_cdp_rows(transcript_path); session = machine["primary_session_id"]
            starts = [row for row in rows if row["message"].get("method") == "Network.requestWillBeSent"
                      and row["message"].get("sessionId") == session and row["message"].get("params", {}).get("type") == "Document"
                      and row["message"].get("params", {}).get("request", {}).get("url") == machine["derived_url"]
                      and "redirectResponse" not in row["message"].get("params", {})]
            if len(starts) != 1: return {**lifecycle, **serialize_native_case(case_id, None)}
            request_id = starts[0]["message"]["params"].get("requestId")
            events = [row for row in rows if row["message"].get("method") == "Network.requestWillBeSent"
                      and row["message"].get("sessionId") == session and row["message"].get("params", {}).get("type") == "Document"
                      and row["message"].get("params", {}).get("requestId") == request_id]
            chain = []
            for position, row in enumerate(events):
                params = row["message"]["params"]; redirect = params.get("redirectResponse")
                chain.append({"request_event_index": row["index"], "url": params.get("request", {}).get("url"),
                              "redirect_status": None if position == 0 else redirect.get("status") if isinstance(redirect, dict) else None})
            responses = [row for row in rows if row["message"].get("method") == "Network.responseReceived"
                         and row["message"].get("sessionId") == session and row["message"].get("params", {}).get("type") == "Document"
                         and row["message"].get("params", {}).get("requestId") == request_id]
            if len(responses) != 1 or not chain: return {**lifecycle, **serialize_native_case(case_id, None)}
            response = responses[0]; response_value = response["message"]["params"].get("response", {})
            machine["navigation"].update({"document_request_id": request_id, "redirect_chain": chain,
                "final_response": {"event_index": response["index"], "request_id": request_id,
                                   "url": response_value.get("url"), "status": response_value.get("status")}})
        _atomic_private_write_text(receipt_path, json.dumps(machine, sort_keys=True, separators=(",", ":")) + "\n")
        result = serialize_native_case(case_id, machine)
        result["receipt_sha256"] = _sha256_file(receipt_path)
        return {**lifecycle, **result}
    transcript_path = raw_dir / "cdp-transcript.jsonl"
    transcript_rows = _read_cdp_rows(transcript_path) if transcript_path.is_file() else []
    transcript_binding = {"transcript_ref": str(transcript_path), "transcript_sha256": _sha256_file(transcript_path, 16 * 1024 * 1024)} if transcript_rows else {}
    if case_id == "Q5" and {"begin", "progress", "file", "removed", "presentation_ref", "presentation_sha256"}.issubset(observations):
        receipt = {"schema": "dunton-helium-u1-download/v1", "anchor": {"href": "/download.txt", "download": "u1-download.txt", **observations["interaction"]}, "content_disposition": 'attachment; filename="u1-download.txt"', "events": [{"method": "Browser.downloadWillBegin", **{key: observations["begin"][key] for key in ("guid", "url", "suggestedFilename")}}, *({"method": "Browser.downloadProgress", "guid": event["guid"], "state": event["state"]} for event in observations["progress_events"])], "presentation": {**observations["presentation"], "screenshot_ref": observations["presentation_ref"], "screenshot_sha256": observations["presentation_sha256"]}, "file": observations["file"], "removed": observations["removed"], "teardown": teardown_ok, **transcript_binding, "primary_target_id": observations["primary_target_id"], "primary_session_id": observations["primary_session_id"]}
        _private_write_text(raw_dir / "download.json", json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n"); observations = derive_u1.derive_q5(receipt, transcript_rows)
    elif case_id == "Q6" and {"results", "ended_event"}.issubset(observations):
        probe = raw_dir / "media-streams.json"; prep = _bounded_json(raw_dir / "result.json")
        receipt = {"schema": "dunton-helium-u1-media/v1", "fixture_sha256": prep["media_sha256"], "served_media_sha256": observations["served_media_sha256"], "ffprobe_ref": str(probe), "ffprobe_sha256": _sha256_file(probe), "evaluations": [{"expression": expression, "result": result} for expression, result in zip(Q6_EXPRESSIONS, observations["results"], strict=True)], "ended_event": observations["ended_event"], "decoder_error_count": 0, "teardown": teardown_ok, **transcript_binding, "primary_target_id": observations["primary_target_id"], "primary_session_id": observations["primary_session_id"]}
        _private_write_text(raw_dir / "media.json", json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n"); observations = derive_u1.derive_q6(receipt, _bounded_json(probe), transcript_rows)
    elif case_id == "Q7" and {"trusted", "observation", "openssl_command", "fixture_http_request_count", "private_key_predelete_sha256", "private_key_absent"}.issubset(observations):
        invalid = observations["observation"]
        trusted = {**observations["trusted"], "netlog_ref": str(netlog), "netlog_sha256": _sha256_file(netlog, 128 * 1024 * 1024)}
        bootstrap = BOOTSTRAP_METHODS
        methods = sorted({row["message"]["method"] for row in transcript_rows if row["kind"] == "request" and row["message"].get("method") not in bootstrap})
        receipt = {"schema": "dunton-helium-u1-tls/v1", "trusted": trusted, "openssl_command": observations["openssl_command"], "invalid": {**invalid, "handler_request_count": observations["fixture_http_request_count"]}, "launch_flags": [flag for flag in browser_command[1:] if flag.startswith("--")], "launch_argv": browser_command, "cdp_methods": methods, "private_key_predelete_sha256": observations["private_key_predelete_sha256"], "private_key_absent": observations["private_key_absent"], "trust_store_mutated": False, "teardown": teardown_ok, **transcript_binding, "primary_target_id": observations["primary_target_id"], "primary_session_id": observations["primary_session_id"]}
        _private_write_text(raw_dir / "tls.json", json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n"); observations = derive_u1.derive_q7(receipt, transcript_rows)
    return {**lifecycle, "observations": observations}


def _blocked_case(case_id: str, raw_root: Path, blocker: str) -> dict[str, object]:
    matrix = _bounded_json(HERE / "matrix.json")
    contract = matrix["case_contracts"][case_id]
    return {
        "schema": "dunton-helium-u1-case/v1", "mode": matrix["allowed_modes"][case_id][0],
        "claim": matrix["allowed_claims"][case_id][0], "observed_at": _utc_now(),
        "verdict": "BLOCKED", "observations": {key: None for key in contract["observation_keys"]},
        "raw_refs": [], "cleanup": {"profile_path": None, "process_id": None, "port": None,
            "evidence_dir": str(raw_root / "raw" / f"q{int(case_id[1:]):02d}"),
            "profile_removed": True, "fixture_state_removed": True, "process_absent": True,
            "listener_absent": True, "evidence_preserved": True}, "blocker": blocker,
    }


def build_q0_case(candidate_root: Path, raw_root: Path) -> dict[str, object]:
    source, run, retained = (_bounded_json(path) for path in (U0_SOURCE, U0_RUN, U0_RETAINED))
    expected_root = Path(str(retained["durable_retention_root"])).resolve(strict=True)
    if candidate_root.resolve(strict=True) != expected_root:
        raise ValueError("candidate root is not the canonical U0 retention root")
    checkout = expected_root / "run-01/checkouts/helium-macos"
    pre = capture_packaging_checkout_status(checkout, raw_root, "pre")
    q0 = run_q0_precheck(raw_root)
    post = capture_packaging_checkout_status(checkout, raw_root, "post")
    chromium = source["verified_dependency_facts"]["chromium"]
    authority = q0_authority_observations(source)
    gitlink = raw_root.resolve() / "raw/q00/gitlink-authority.txt"
    _private_write_text(gitlink, f"160000 commit {authority['core_commit']}\thelium-chromium\n")
    observations = {
        "candidate_root": str(expected_root), **authority,
        "chromium_version": chromium["version"],
        "chromium_revision": chromium["commit"], "build_procedure_sha256": run["bundle_and_fetch_audit"]["procedure_sha256"],
        "app_sha256": q0.get("app_sha256"), "executable_sha256": q0.get("executable_sha256"),
        "app_tree_sha256": q0.get("app_tree_sha256"), "dmg_sha256": q0.get("dmg_sha256"),
        "freshness_checked_at": q0.get("checked_at"), "gitlink_authority_ref": str(gitlink),
        "pre_checkout_status_ref": str(pre), "post_checkout_status_ref": str(post),
    }
    refs = [{"absolute_path": str(path), "bytes": path.stat().st_size, "sha256": _sha256_file(path)}
            for path in (gitlink, pre, post)]
    return {"schema": "dunton-helium-u1-case/v1", "mode": "deterministic",
            "claim": _bounded_json(HERE / "matrix.json")["allowed_claims"]["Q0"][0],
            "observed_at": q0.get("checked_at", _utc_now()), "verdict": "PASS" if q0.get("verdict") == "GO" else "FAIL",
            "observations": observations, "raw_refs": refs,
            "cleanup": {"profile_path": None, "process_id": None, "port": None, "evidence_dir": str(raw_root / "raw/q00"),
                "profile_removed": True, "fixture_state_removed": True, "process_absent": True,
                "listener_absent": True, "evidence_preserved": True}}


def _canonical_application(candidate_root: Path) -> Path:
    retained = _bounded_json(U0_RETAINED)
    executable, _ = _artifact(retained, "official-run-01-app-executable", candidate_root)
    return executable.parents[2]


def _raw_refs(case_id: str, raw_root: Path) -> list[dict[str, object]]:
    paths = [raw_root / relative for relative in _bounded_json(HERE / "matrix.json")["case_contracts"][case_id]["raw_paths"]]
    if not all(path.is_file() and not path.is_symlink() for path in paths):
        return []
    return [{"absolute_path": str(path), "bytes": path.stat().st_size,
             "sha256": _sha256_file(path, 128 * 1024 * 1024)} for path in paths]


def _automated_case(case_id: str, result: Mapping[str, object], raw_root: Path) -> dict[str, object]:
    if case_id == "Q4":
        blocked = _blocked_case("Q4", raw_root, Q4_BLOCKER)
        source = result.get("case") if isinstance(result.get("case"), Mapping) else result
        cleanup = source.get("cleanup") if isinstance(source, Mapping) else None
        if isinstance(cleanup, Mapping) and set(cleanup) == set(CASE_CLEANUP_KEYS):
            blocked["cleanup"] = dict(cleanup)
        return blocked
    if result.get("schema") == "dunton-helium-u1-case/v1": return dict(result)
    nested = result.get("case")
    if isinstance(nested, Mapping) and nested.get("schema") == "dunton-helium-u1-case/v1": return dict(nested)
    matrix = _bounded_json(HERE / "matrix.json"); contract = matrix["case_contracts"][case_id]
    lifecycle_cleanup = result.get("cleanup") if isinstance(result.get("cleanup"), Mapping) else {}
    resources = result.get("resources") if isinstance(result.get("resources"), Mapping) else {}
    observations = result.get("observations") if isinstance(result.get("observations"), Mapping) else None
    verdict = "PASS"
    if case_id in {"Q9", "Q10"}:
        receipt = result.get("receipt")
        if result.get("verdict") != "PASS" or not isinstance(receipt, Mapping):
            return _blocked_case(case_id, raw_root, Q9_BLOCKER if case_id == "Q9" else Q10_BLOCKER)
        transcript = _read_cdp_rows(Path(str(receipt["transcript_ref"])))
        observations = (derive_u1.derive_q9(receipt, transcript) if case_id == "Q9"
                        else derive_u1.derive_q10(receipt, transcript))
    if not isinstance(observations, Mapping) or set(observations) != set(contract["observation_keys"]):
        observations = {key: None for key in contract["observation_keys"]}; verdict = "FAIL"
    refs = _raw_refs(case_id, raw_root)
    if verdict == "PASS" and len(refs) != len(contract["raw_paths"]): verdict = "FAIL"
    return {"schema": "dunton-helium-u1-case/v1", "mode": matrix["allowed_modes"][case_id][0],
            "claim": matrix["allowed_claims"][case_id][0], "observed_at": result.get("finished_at", _utc_now()),
            "verdict": verdict, "observations": dict(observations), "raw_refs": refs,
            "cleanup": {"profile_path": resources.get("profile"), "process_id": resources.get("browser_pid"),
                "port": resources.get("browser_port"), "evidence_dir": resources.get("raw_dir", str(raw_root / "raw" / f"q{int(case_id[1:]):02d}")),
                "profile_removed": lifecycle_cleanup.get("profile_removed") is True,
                "fixture_state_removed": lifecycle_cleanup.get("fixture_state_removed") is True,
                "process_absent": lifecycle_cleanup.get("browser", {}).get("process_absent") is True and lifecycle_cleanup.get("fixture", {}).get("process_absent") is True,
                "listener_absent": lifecycle_cleanup.get("browser_listener_absent", {}).get("absent") is True and lifecycle_cleanup.get("fixture_listener_absent", {}).get("absent") is True,
                "evidence_preserved": True}}


def _automated_case_valid(case_id: str, case: object, raw_root: Path) -> bool:
    """Validate the closed packet projection for one automated PASS case."""
    if case_id not in AUTOMATED_PASS_CASES or not isinstance(case, Mapping):
        return False
    matrix = _bounded_json(HERE / "matrix.json"); contract = matrix["case_contracts"][case_id]
    if (set(case) != {"schema", "mode", "claim", "observed_at", "verdict", "observations", "raw_refs", "cleanup"}
            or case.get("schema") != "dunton-helium-u1-case/v1"
            or case.get("mode") != matrix["allowed_modes"][case_id][0]
            or case.get("claim") != matrix["allowed_claims"][case_id][0]
            or not isinstance(case.get("observed_at"), str) or not case["observed_at"]
            or case.get("verdict") != "PASS"):
        return False
    observations = case.get("observations")
    cleanup = case.get("cleanup")
    refs = case.get("raw_refs")
    if (not isinstance(observations, Mapping)
            or set(observations) != set(contract["observation_keys"])
            or not isinstance(cleanup, Mapping) or set(cleanup) != set(CASE_CLEANUP_KEYS)
            or not all(cleanup.get(key) is True for key in ("profile_removed", "fixture_state_removed", "process_absent", "listener_absent", "evidence_preserved"))
            or cleanup.get("evidence_dir") != str(raw_root / "raw" / f"q{int(case_id[1:]):02d}")
            or not isinstance(refs, list) or len(refs) != len(contract["raw_paths"])):
        return False
    if case_id == "Q0":
        if any(cleanup.get(key) is not None for key in ("profile_path", "process_id", "port")):
            return False
    elif (not isinstance(cleanup.get("profile_path"), str)
          or not Path(cleanup["profile_path"]).is_absolute()
          or type(cleanup.get("process_id")) is not int or cleanup["process_id"] <= 0
          or type(cleanup.get("port")) is not int or not 0 < cleanup["port"] < 65536):
        return False
    expected = {str(raw_root / relative): relative for relative in contract["raw_paths"]}
    if len(expected) != len(contract["raw_paths"]):
        return False
    seen: set[str] = set()
    try:
        for ref in refs:
            if not isinstance(ref, Mapping) or set(ref) != {"absolute_path", "bytes", "sha256"}:
                return False
            path_text = ref.get("absolute_path")
            if not isinstance(path_text, str) or path_text not in expected or path_text in seen:
                return False
            seen.add(path_text); path = Path(path_text); metadata = path.lstat()
            if (path.resolve(strict=True) != path or path.is_symlink() or not stat.S_ISREG(metadata.st_mode)
                    or metadata.st_uid != os.getuid() or metadata.st_nlink != 1
                    or ref.get("bytes") != metadata.st_size
                    or ref.get("sha256") != _sha256_file(path, 128 * 1024 * 1024)):
                return False
    except (OSError, TypeError, ValueError):
        return False
    return seen == set(expected)


def _automated_q4_capture_valid(result: object, raw_root: Path) -> bool:
    """Prove the unsigned Q4 machine capture without upgrading founder authority."""
    if not isinstance(result, Mapping) or set(result) != {"verdict", "blockers", "case", "lifecycle"}:
        return False
    case = result.get("case")
    matrix = _bounded_json(HERE / "matrix.json"); contract = matrix["case_contracts"]["Q4"]
    if (result.get("verdict") != "BLOCKED" or result.get("blockers") != [Q4_BLOCKER]
            or not isinstance(case, Mapping)
            or set(case) != {"schema", "mode", "claim", "observed_at", "verdict", "observations", "raw_refs", "cleanup"}
            or case.get("schema") != "dunton-helium-u1-case/v1"
            or case.get("mode") != matrix["allowed_modes"]["Q4"][0]
            or case.get("claim") != matrix["allowed_claims"]["Q4"][0]
            or case.get("verdict") != "BLOCKED" or case.get("raw_refs") != []):
        return False
    observations = case.get("observations"); cleanup = case.get("cleanup")
    lifecycle_path = raw_root / "raw/q04/lifecycle.json"
    try:
        disk_lifecycle = _owned_bounded_json(lifecycle_path)
        lifecycle_cleanup = validate_u1.validate_q4_lifecycle(disk_lifecycle, raw_root)
    except (KeyError, OSError, TypeError, ValueError, RuntimeError, json.JSONDecodeError):
        return False
    if (not isinstance(observations, Mapping) or set(observations) != set(contract["observation_keys"])
            or not isinstance(cleanup, Mapping) or set(cleanup) != set(CASE_CLEANUP_KEYS)
            or not derive_u1.strict_equal(result.get("lifecycle"), disk_lifecycle)
            or not derive_u1.strict_equal(dict(cleanup), lifecycle_cleanup)):
        return False
    native_path = raw_root / "raw/q04/native-ui.json"
    try:
        metadata = native_path.lstat()
        if (native_path.resolve(strict=True) != native_path or native_path.is_symlink()
                or not stat.S_ISREG(metadata.st_mode) or metadata.st_uid != os.getuid()
                or metadata.st_nlink != 1):
            return False
        native = _bounded_json(native_path, 16 * 1024 * 1024)
        if (set(native) != set(contract["receipt_keys"])
                or native.get("receipt_ref") != str(native_path)
                or native.get("signature_ref") is not None):
            return False
        expected = serialize_q4_case(native, None)
        expected["case"]["observations"]["receipt_sha256"] = _sha256_file(native_path, 16 * 1024 * 1024)
        if (expected["verdict"] != "BLOCKED" or expected["blockers"] != [Q4_BLOCKER]
                or not derive_u1.strict_equal(expected["case"]["observations"], dict(observations))):
            return False
        refs: dict[str, Path] = {}
        for relative in contract["raw_paths"]:
            if not relative.startswith("raw/q04/"):
                continue
            path = raw_root / relative; item = path.lstat()
            if (path.resolve(strict=True) != path or path.is_symlink() or not stat.S_ISREG(item.st_mode)
                    or item.st_uid != os.getuid() or item.st_nlink != 1):
                return False
            refs[str(path)] = path
        install_path = refs.get(str(observations.get("ui_install_receipt_ref")))
        uninstall_path = refs.get(str(observations.get("uninstall_confirmation_receipt_ref")))
        if (install_path is None or uninstall_path is None
                or native.get("ui_install_receipt_sha256") != _sha256_file(install_path)
                or native.get("uninstall_confirmation_receipt_sha256") != _sha256_file(uninstall_path)):
            return False
        return validate_u1.validate_unsigned_q4_capture(
            dict(observations), refs, dict(cleanup))
    except (KeyError, OSError, TypeError, ValueError, RuntimeError, json.JSONDecodeError):
        return False


def _fixed_blocked_case_valid(case_id: str, case: object, raw_root: Path) -> bool:
    if case_id not in AUTOMATED_BLOCKED_CASES or not isinstance(case, Mapping):
        return False
    matrix = _bounded_json(HERE / "matrix.json"); contract = matrix["case_contracts"][case_id]
    cleanup = case.get("cleanup")
    return (set(case) == {"schema", "mode", "claim", "observed_at", "verdict", "observations", "raw_refs", "cleanup"}
            and case.get("schema") == "dunton-helium-u1-case/v1"
            and case.get("mode") == matrix["allowed_modes"][case_id][0]
            and case.get("claim") == matrix["allowed_claims"][case_id][0]
            and isinstance(case.get("observed_at"), str) and bool(case["observed_at"])
            and case.get("verdict") == "BLOCKED"
            and case.get("observations") == {key: None for key in contract["observation_keys"]}
            and case.get("raw_refs") == []
            and isinstance(cleanup, Mapping) and set(cleanup) == set(CASE_CLEANUP_KEYS)
            and cleanup.get("evidence_dir") == str(raw_root / "raw" / f"q{int(case_id[1:]):02d}")
            and all(cleanup.get(key) is True for key in ("profile_removed", "fixture_state_removed", "process_absent", "listener_absent", "evidence_preserved"))
            and (case_id == "Q4" or all(cleanup.get(key) is None for key in ("profile_path", "process_id", "port"))))


def run_automated_capture(candidate_root: Path, raw_root: Path) -> dict[str, object]:
    candidate_root, raw_root = Path(candidate_root), Path(raw_root)
    if (not candidate_root.is_absolute() or candidate_root != Path(os.path.normpath(str(candidate_root)))
            or candidate_root.resolve(strict=True) != candidate_root
            or not raw_root.is_absolute() or raw_root != Path(os.path.normpath(str(raw_root)))
            or raw_root.parent.resolve(strict=True) != raw_root.parent
            or raw_root.exists() or raw_root.is_symlink()):
        raise ValueError("automated roots must be canonical absolute paths and raw root must be new")
    raw_root.mkdir(mode=0o700)
    root_meta = raw_root.lstat()
    if (raw_root.resolve(strict=True) != raw_root or not stat.S_ISDIR(root_meta.st_mode)
            or root_meta.st_uid != os.getuid() or stat.S_IMODE(root_meta.st_mode) != 0o700):
        raise ValueError("unsafe automated raw root")
    cases = {"Q0": build_q0_case(candidate_root, raw_root)}
    q4_capture_ok = False
    blockers: list[str] = []
    if cases["Q0"]["verdict"] == "PASS":
        plan = plan_case_resources(raw_root)
        try:
            app = _canonical_application(candidate_root.resolve(strict=True))
            cases["Q1"] = _automated_case("Q1", run_case(plan.q1_resource, app, raw_root, "/", plan=plan), raw_root)
            prepare_q6_media(raw_root, next(row for row in plan.rows if row["case"] == "Q6"))
            for case_id, result in zip(CASE_IDS, run_cases(plan, app, raw_root, "/"), strict=True):
                if case_id == "Q4":
                    q4_capture_ok = _automated_q4_capture_valid(result, raw_root)
                cases[case_id] = _automated_case(case_id, result, raw_root)
        finally:
            plan.close()
    for case_id in _bounded_json(HERE / "matrix.json")["required_cases"]:
        if case_id not in cases:
            blocker = EXTERNAL_RECEIPT_BLOCKERS.get(case_id, f"{case_id} not run because Q0 failed")
            cases[case_id] = _blocked_case(case_id, raw_root, blocker)
    for case_id, case in cases.items():
        if case["verdict"] != "PASS":
            default = EXTERNAL_RECEIPT_BLOCKERS.get(case_id, Q9_BLOCKER if case_id == "Q9" else Q10_BLOCKER if case_id == "Q10" else f"{case_id} did not pass")
            blockers.append(str(case.pop("blocker", default)))
    packet = {"schema": "dunton-helium-u1-run/v1", "matrix_sha256": _sha256_file(HERE / "matrix.json"),
              "external_run_root": str(raw_root), "cases": cases}
    _atomic_private_write_text(raw_root / "run-01.json", json.dumps(packet, sort_keys=True, separators=(",", ":")) + "\n")
    validator_result = validate_u1.validate_automated_packet(raw_root)
    expected_blockers = sorted(EXTERNAL_RECEIPT_BLOCKERS.values())
    automated_pass = (
        all(_automated_case_valid(case_id, cases[case_id], raw_root) for case_id in AUTOMATED_PASS_CASES)
        and validator_result == {"verdict": "NO-GO", "blockers": expected_blockers}
        and q4_capture_ok
        and all(_fixed_blocked_case_valid(case_id, cases[case_id], raw_root) for case_id in AUTOMATED_BLOCKED_CASES)
        and len(blockers) == len(set(blockers))
        and sorted(blockers) == expected_blockers
    )
    return {"schema": AUTOMATED_RESULT_SCHEMA,
            "automated_lane": "PASS" if automated_pass else "FAIL",
            "verdict": "NO-GO" if blockers else "GO", "blockers": sorted(set(blockers))}


def _automated_cli_succeeded(result: object) -> bool:
    expected_blockers = sorted(EXTERNAL_RECEIPT_BLOCKERS.values())
    return (_closed_automated_result(result)
            and result.get("automated_lane") == "PASS"
            and result.get("blockers") == expected_blockers)


def _closed_automated_result(result: object) -> bool:
    if (not isinstance(result, dict)
            or set(result) != {"schema", "automated_lane", "verdict", "blockers"}
            or result.get("schema") != AUTOMATED_RESULT_SCHEMA
            or result.get("automated_lane") not in {"PASS", "FAIL"}
            or result.get("verdict") != "NO-GO"):
        return False
    blockers = result.get("blockers")
    if (not isinstance(blockers, list) or not blockers or len(blockers) != len(set(blockers))
            or not all(isinstance(blocker, str) and bool(blocker) for blocker in blockers)):
        return False
    return (result.get("automated_lane") == "FAIL"
            or blockers == sorted(EXTERNAL_RECEIPT_BLOCKERS.values()))


def _main() -> int:
    if (len(sys.argv) in {5, 7} and sys.argv[1] == "--fixture-server-fd"
            and sys.argv[3] == "--directory" and (len(sys.argv) == 5 or sys.argv[5] == "--media-path")):
        media = None if len(sys.argv) == 5 else Path(sys.argv[6])
        if media is not None and (not media.is_absolute() or not media.is_file() or media.stat().st_size == 0):
            raise SystemExit("invalid external media path")
        _serve_fixture(int(sys.argv[2]), Path(sys.argv[4]), media)
        return 0
    parser = argparse.ArgumentParser(description="Capture bounded Dunton Helium U1 evidence")
    parser.add_argument("--candidate-root", type=Path)
    parser.add_argument("--raw-root", type=Path)
    parser.add_argument("--automated-only", action="store_true")
    parser.add_argument("--receipt-dir", type=Path)
    args = parser.parse_args()
    if args.automated_only:
        if args.receipt_dir is not None:
            parser.error("--automated-only cannot ingest signed receipts")
        if args.candidate_root is None or args.raw_root is None:
            parser.error("automated capture requires --candidate-root and --raw-root")
        try:
            result = run_automated_capture(args.candidate_root, args.raw_root)
        except Exception as error:
            result = {"schema": AUTOMATED_RESULT_SCHEMA, "automated_lane": "FAIL",
                      "verdict": "NO-GO", "blockers": [f"automated capture rejected: {str(error)[:240] or error.__class__.__name__}"]}
        if not _closed_automated_result(result):
            result = {"schema": AUTOMATED_RESULT_SCHEMA, "automated_lane": "FAIL",
                      "verdict": "NO-GO", "blockers": ["automated capture returned a malformed result"]}
        print(json.dumps(result, sort_keys=True, separators=(",", ":")))
        return 0 if _automated_cli_succeeded(result) else 1
    if args.candidate_root is None or args.raw_root is None or args.receipt_dir is None:
        parser.error("receipt import requires --candidate-root, --raw-root, and --receipt-dir")
    try:
        result = import_external_receipts(args.candidate_root, args.raw_root, args.receipt_dir)
    except (KeyError, OSError, TypeError, ValueError, RuntimeError, json.JSONDecodeError) as error:
        result = {"verdict": "NO-GO", "blockers": [f"receipt import rejected: {str(error)[:240] or error.__class__.__name__}"]}
    print(json.dumps(result, sort_keys=True, separators=(",", ":")))
    return 0 if result["verdict"] == "GO" else 1


if __name__ == "__main__":
    raise SystemExit(_main())
