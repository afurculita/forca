"""Fail-closed validator for the Dunton Helium U1 evidence packet."""

from __future__ import annotations

import argparse
import csv
import errno
import hashlib
import ipaddress
import importlib.util
import io
import json
import math
import os
import re
import stat
import subprocess
import statistics
import struct
import tempfile
import zipfile
try:
    from . import derive_u1
except ImportError:
    import derive_u1
from datetime import datetime, timedelta, timezone
from dataclasses import dataclass
from pathlib import Path, PurePosixPath
from typing import Any

MIB = 1024 * 1024
SSH_KEYGEN = Path("/usr/bin/ssh-keygen")
STRUCTURED_READ_LIMIT = 16 * MIB
SSH_TIMEOUT_SECONDS = 10
CASES = tuple(f"Q{i}" for i in range(13))
CASE_KEYS = {"schema", "mode", "claim", "observed_at", "verdict", "observations", "raw_refs", "cleanup"}
REF_KEYS = {"absolute_path", "bytes", "sha256"}
CLEANUP_KEYS = {"profile_path", "process_id", "port", "evidence_dir", "profile_removed", "fixture_state_removed", "process_absent", "listener_absent", "evidence_preserved"}
FORBIDDEN_NAMES = {"password", "secret", "credential_value", "username", "hostname", "machine_id", "platform_uuid"}
FORBIDDEN_FLAGS = {"--ignore-certificate-errors", "--allow-insecure-localhost"}
FORBIDDEN_CDP = {"Security.setIgnoreCertificateErrors", "Security.handleCertificateError"}
AUTOMATED_AUTHORITY_BLOCKERS = {
    "Q4": "Q4 native UI receipt unavailable",
    "Q8": "Q8 accessibility receipt unavailable",
    "Q11": "Q11 native launch receipt unavailable",
    "Q12": "Q12 native Keychain receipt unavailable",
}


class DuplicateKey(ValueError):
    pass


class _OpenedFile:
    def __init__(self, path: Path, descriptors: list[int], links: list[tuple[int, str, os.stat_result]], file_fd: int) -> None:
        self.path, self._descriptors, self._links, self._fd = path, descriptors, links, file_fd
        self._identity = os.fstat(file_fd)

    def __str__(self) -> str:
        return str(self.path)

    def _verify(self) -> None:
        current = os.fstat(self._fd)
        if (current.st_dev, current.st_ino, current.st_size, current.st_mtime_ns, current.st_ctime_ns) != (self._identity.st_dev, self._identity.st_ino, self._identity.st_size, self._identity.st_mtime_ns, self._identity.st_ctime_ns):
            raise OSError("opened file changed")
        for parent, name, expected in self._links:
            actual = os.stat(name, dir_fd=parent, follow_symlinks=False)
            if (actual.st_dev, actual.st_ino) != (expected.st_dev, expected.st_ino):
                raise OSError("path component replaced")

    def stat(self) -> os.stat_result:
        self._verify()
        return os.fstat(self._fd)

    def open(self, mode: str = "r", *, encoding: str | None = None, newline: str | None = None) -> Any:
        self._verify()
        os.lseek(self._fd, 0, os.SEEK_SET)
        return os.fdopen(os.dup(self._fd), mode, encoding=encoding, newline=newline)

    def close(self) -> None:
        descriptors = ([] if self._fd is None else [self._fd]) + list(reversed(self._descriptors))
        self._fd = None
        self._descriptors = []
        for descriptor in descriptors:
            try: os.close(descriptor)
            except OSError: pass

    def __del__(self) -> None:
        self.close()


def _open_beneath(root: Path, path: Path) -> _OpenedFile:
    root, path = Path(root), Path(path)
    if not root.is_absolute() or root != root.resolve(strict=True) or not path.is_absolute():
        raise ValueError("absolute canonical root and absolute target required")
    if any(component in {"", ".", ".."} for component in path.parts[1:]):
        raise ValueError("unsafe target component")
    relative = path.relative_to(root)
    if not relative.parts or relative.is_absolute() or any(component in {"", ".", ".."} for component in relative.parts):
        raise ValueError("safe relative file required")
    flags = os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0)
    directory_flags = flags | getattr(os, "O_DIRECTORY", 0)
    descriptors: list[int] = []
    links: list[tuple[int, str, os.stat_result]] = []
    file_fd: int | None = None
    current = os.open("/", directory_flags)
    descriptors.append(current)
    try:
        for component in root.parts[1:]:
            if stat.S_ISLNK(os.stat(component, dir_fd=current, follow_symlinks=False).st_mode): raise OSError(errno.ELOOP, "symlink")
            child = os.open(component, directory_flags, dir_fd=current)
            expected = os.fstat(child); links.append((current, component, expected))
            descriptors.append(child); current = child
        for component in relative.parts[:-1]:
            if stat.S_ISLNK(os.stat(component, dir_fd=current, follow_symlinks=False).st_mode): raise OSError(errno.ELOOP, "symlink")
            child = os.open(component, directory_flags, dir_fd=current)
            expected = os.fstat(child); links.append((current, component, expected))
            descriptors.append(child); current = child
        if stat.S_ISLNK(os.stat(relative.parts[-1], dir_fd=current, follow_symlinks=False).st_mode): raise OSError(errno.ELOOP, "symlink")
        file_fd = os.open(relative.parts[-1], flags, dir_fd=current)
        expected = os.fstat(file_fd); links.append((current, relative.parts[-1], expected))
        if not stat.S_ISREG(expected.st_mode): raise OSError("regular file required")
        return _OpenedFile(path, descriptors, links, file_fd)
    except BaseException:
        if file_fd is not None: os.close(file_fd)
        for descriptor in reversed(descriptors): os.close(descriptor)
        raise


@dataclass(frozen=True)
class _ValidationInputs:
    matrix_path: Path
    canonical_matrix_path: Path
    u0_run_path: Path
    u0_source_inventory_path: Path
    u0_retained_artifacts_path: Path
    repository_root: Path
    now: datetime
    archive_projection: list[tuple[Any, ...]] | None = None
    founder_public_key_path: Path | None = None
    founder_allowed_signers_path: Path | None = None


@dataclass(frozen=True)
class _ValidationPolicy:
    automated_blockers: dict[str, str] | None = None


_FINAL_POLICY = _ValidationPolicy()
_AUTOMATED_POLICY = _ValidationPolicy(AUTOMATED_AUTHORITY_BLOCKERS)


def _is_int(value: Any) -> bool:
    return type(value) is int


def _is_number(value: Any) -> bool:
    return type(value) in {int, float} and math.isfinite(value)


def _object(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    result: dict[str, Any] = {}
    for key, value in pairs:
        if key in result:
            raise DuplicateKey(key)
        result[key] = value
    return result


def _load(path: Path, blocker: str, errors: list[str]) -> Any:
    try:
        with path.open("rb") as stream:
            content = stream.read(STRUCTURED_READ_LIMIT + 1)
        if len(content) > STRUCTURED_READ_LIMIT:
            raise ValueError("structured input too large")
        value = json.loads(content, object_pairs_hook=_object)
        if hasattr(path, "stat"): path.stat()
        return value
    except FileNotFoundError:
        errors.append(blocker.replace("malformed", "missing"))
    except (OSError, UnicodeError, ValueError, json.JSONDecodeError, DuplicateKey):
        errors.append(blocker)
    return {}


def digest(path: Any) -> str:
    value = hashlib.sha256()
    with path.open("rb") as stream:
        while chunk := stream.read(MIB):
            value.update(chunk)
    if hasattr(path, "stat"): path.stat()
    return value.hexdigest()


def _bounded_bytes(path: Any, limit: int) -> bytes:
    if not _is_int(limit) or limit < 0: raise ValueError("invalid byte limit")
    with path.open("rb") as stream:
        content = stream.read(limit + 1)
    if len(content) > limit: raise ValueError("input too large")
    if hasattr(path, "stat"): path.stat()
    return content


def _founder_authority(policy: dict[str, Any], public_key_path: Path,
                       allowed_signers_path: Path) -> tuple[Path, Path]:
    if (set(policy) != {"public_key", "fingerprint", "identity", "namespace"}
            or not all(isinstance(policy.get(key), str) and policy[key] for key in policy)):
        raise ValueError("invalid founder signing policy")
    paths = (Path(public_key_path), Path(allowed_signers_path))
    if any(not path.is_absolute() for path in paths):
        raise ValueError("founder authority paths must be absolute")
    expected = (
        (policy["public_key"] + "\n").encode(),
        (f'{policy["identity"]} {policy["public_key"]}\n').encode(),
    )
    for path, content in zip(paths, expected, strict=True):
        metadata = path.lstat()
        if (stat.S_ISLNK(metadata.st_mode) or not stat.S_ISREG(metadata.st_mode)
                or metadata.st_uid != os.getuid() or metadata.st_nlink != 1
                or metadata.st_size != len(content)
                or _bounded_bytes(path, 16 * 1024) != content):
            raise ValueError("founder authority drift")
    result = subprocess.run(
        [str(SSH_KEYGEN), "-lf", str(paths[0]), "-E", "sha256"],
        check=True, capture_output=True, text=True, timeout=SSH_TIMEOUT_SECONDS,
    )
    fields = result.stdout.split()
    if len(fields) < 2 or result.stderr or fields[1] != policy["fingerprint"]:
        raise ValueError("founder fingerprint drift")
    return paths


def validate_external_receipt(case_id: str, receipt_dir: Path) -> dict[str, Any]:
    filenames = {"Q4": "q04.json", "Q8": "q08.json", "Q11": "q11.json", "Q12": "q12.json"}
    if case_id not in filenames:
        raise ValueError("unsupported external receipt")
    receipt_dir = Path(receipt_dir)
    if not receipt_dir.is_absolute() or receipt_dir != receipt_dir.resolve(strict=True):
        raise ValueError("receipt directory must be canonical")
    directory = receipt_dir.lstat()
    if (not stat.S_ISDIR(directory.st_mode) or directory.st_uid != os.getuid()
            or stat.S_IMODE(directory.st_mode) != 0o700):
        raise ValueError("unsafe receipt directory")
    receipt_path = receipt_dir / filenames[case_id]
    signature_path = receipt_dir / f"{filenames[case_id]}.sig"
    receipt = _open_beneath(receipt_dir, receipt_path)
    signature = _open_beneath(receipt_dir, signature_path)
    try:
        if receipt.stat().st_size > STRUCTURED_READ_LIMIT or signature.stat().st_size > MIB:
            raise ValueError("external receipt too large")
        matrix = _load(Path(__file__).with_name("matrix.json"), "matrix:malformed", [])
        contract = matrix["case_contracts"][case_id]
        policy = contract["signing_policy"]
        _, allowed_signers = _founder_authority(
            policy,
            Path(__file__).with_name("founder-signing-key.pub"),
            Path(__file__).with_name("founder-allowed-signers"),
        )
        data = _load(receipt, f"{case_id}:receipt-malformed", [])
        keys = contract["receipt_keys"]
        errors: list[str] = []
        if not isinstance(data, dict) or set(data) != set(keys):
            raise ValueError("external receipt schema")
        _nested_allowlists(data, contract.get("receipt_nested_object_keys", {}), f"{case_id}:receipt", errors)
        _secret_scan(data, tuple(), errors)
        if (errors or data.get("schema") != contract["receipt_schema"] or data.get("case_id") != case_id
                or data.get("verdict") != "PASS" or data.get("receipt_ref") != str(receipt_path)
                or data.get("signature_ref") != str(signature_path)):
            raise ValueError("external receipt binding")
        run_root = receipt_dir.parent
        declared = {value for field in contract["raw_ref_fields"] for value in _declared_ref_values(data, field)}
        expected = {str(run_root / relative) for relative in contract["raw_paths"]}
        if ((case_id != "Q8" and declared != expected) or not declared.issubset(expected)
                or any(not isinstance(value, str) or not _canonical_absolute(value) for value in declared)):
            raise ValueError("external raw reference set")
        for value in expected:
            opened = _open_beneath(run_root, Path(value))
            opened.close()

        def verify_hash_bindings(value: Any) -> None:
            if isinstance(value, dict):
                for key, child in value.items():
                    if key.endswith("_ref") and isinstance(child, str) and key[:-4] + "_sha256" in value:
                        opened = _open_beneath(run_root, Path(child))
                        try:
                            if value[key[:-4] + "_sha256"] != digest(opened):
                                raise ValueError("external raw hash")
                        finally:
                            opened.close()
                    verify_hash_bindings(child)
            elif isinstance(value, list):
                for child in value: verify_hash_bindings(child)
        verify_hash_bindings(data)
        with tempfile.NamedTemporaryFile("wb") as signature_file:
            signature_file.write(_bounded_bytes(signature, MIB)); signature_file.flush()
            with receipt.open("rb") as stream:
                result = subprocess.run(
                    [str(SSH_KEYGEN), "-Y", "verify", "-f", str(allowed_signers), "-I", policy["identity"],
                     "-n", policy["namespace"], "-s", signature_file.name],
                    stdin=stream, capture_output=True, timeout=SSH_TIMEOUT_SECONDS,
                )
        if result.returncode != 0:
            raise ValueError("external signature invalid")
        receipt.stat(); signature.stat()
        return data
    finally:
        receipt.close(); signature.close()


def _canonical_u0_result(root: Path, errors: list[str]) -> None:
    validator_path = root / "validate_evidence.py"
    try:
        spec = importlib.util.spec_from_file_location("dunton_helium_u0_validator", validator_path)
        if spec is None or spec.loader is None:
            raise ImportError
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        result = module.evaluate(root)
        baseline = result.get("verdicts", {}).get("baseline", {})
        if result.get("status") != "valid" or result.get("verdict") != "GO" or baseline.get("verdict") != "GO" or baseline.get("blockers"):
            errors.append("u0:baseline-invalid")
    except BaseException as exception:
        if isinstance(exception, (KeyboardInterrupt, GeneratorExit)):
            raise
        errors.append("u0:baseline-invalid")


def _u0_authority_observations(source: dict[str, Any], source_path: Path,
                               errors: list[str]) -> dict[str, Any]:
    try:
        validator_path = source_path.parent / "validate_evidence.py"
        spec = importlib.util.spec_from_file_location("dunton_helium_u0_authority", validator_path)
        if spec is None or spec.loader is None:
            raise ImportError
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        if "source_authority" in source and module.approved_candidate_authority_errors(source["source_authority"]):
            raise ValueError("unapproved candidate authority")
        observations = module.source_authority_observations(source)
        if not isinstance(observations, dict):
            raise ValueError("authority observations")
        return observations
    except (ImportError, OSError, TypeError, ValueError, AttributeError):
        errors.append("u0:authority-invalid")
        return {}


def _u0_binding(run_path: Path, source_path: Path, retained_path: Path, errors: list[str]) -> dict[str, Any]:
    roots = {run_path.parents[1], source_path.parent, retained_path.parent}
    if len(roots) != 1:
        errors.append("u0:baseline-invalid")
    else:
        _canonical_u0_result(next(iter(roots)), errors)
    run = _load(run_path, "u0:run-malformed", errors)
    source = _load(source_path, "u0:source-inventory-malformed", errors)
    retained = _load(retained_path, "u0:retained-artifacts-malformed", errors)
    try:
        if not isinstance(source, dict):
            raise ValueError("source inventory")
        authority_observations = _u0_authority_observations(source, source_path, errors)
        explicit_authority = "source_authority" in source
        if explicit_authority:
            authority = source["source_authority"]
            if not isinstance(authority, dict) or not isinstance(authority.get("core"), dict) or not isinstance(authority.get("packaging"), dict):
                raise ValueError("source authority")
            core = authority["core"]
            packaging = dict(authority["packaging"])
            pair = source.get("selected_pair")
            if isinstance(pair, dict) and isinstance(pair.get("packaging"), dict):
                for key in ("manifest_artifact_id", "manifest_field", "manifest_path"):
                    if key in pair["packaging"]:
                        packaging[key] = pair["packaging"][key]
            relation = source.get("selected_pair_relation")
        else:
            pair = source["selected_pair"]
            core, packaging = pair["core"], pair["packaging"]
            relation = source["selected_pair_relation"]
        chromium = source["verified_dependency_facts"]["chromium"]
        run_pair = run["source_pair"]
        application, audit, dmg_record = run["application"], run["bundle_and_fetch_audit"], run["dmg"]
        artifacts = {item["id"]: item for item in retained["artifacts"]}
        root = Path(retained["durable_retention_root"]).resolve(strict=True)
        required_ids = ("packaging-core-pin", application["artifact_id"], application["bundle_manifest_artifact_id"], dmg_record["artifact_id"])
        if run_pair != {"core_commit": core["commit"], "packaging_commit": packaging["commit"]}:
            errors.append("u0:source-pair-disagreement")
        if explicit_authority:
            if not isinstance(relation, dict) or relation.get("packaging_manifest_artifact_id") != packaging.get("manifest_artifact_id"):
                errors.append("u0:selected-pair-relation-disagreement")
        elif relation != {
                "core_repository": core["repository"], "core_tag": core["tag"], "core_version": core["version"],
                "packaging_manifest_artifact_id": packaging["manifest_artifact_id"],
                "packaging_repository": packaging["repository"], "packaging_tag": packaging["tag"], "packaging_version": packaging["version"],
        }:
            errors.append("u0:selected-pair-relation-disagreement")
        if packaging["manifest_artifact_id"] != relation["packaging_manifest_artifact_id"] or packaging["manifest_artifact_id"] != "packaging-core-pin":
            errors.append("u0:gitlink-authority-disagreement")
        expected_hashes = {
            application["artifact_id"]: application["executable_sha256"],
            application["bundle_manifest_artifact_id"]: application["bundle_manifest_sha256"],
            dmg_record["artifact_id"]: dmg_record["sha256"],
        }
        expected_paths = {
            application["artifact_id"]: root / application["path"] / "Contents" / "MacOS" / "Helium",
            application["bundle_manifest_artifact_id"]: root / "run-01" / "artifacts" / "app-bundle-manifest.jsonl",
            dmg_record["artifact_id"]: root / dmg_record["path"],
            "packaging-core-pin": root / "metadata" / "task-2-gitmodules.txt",
        }
        opened_artifacts: dict[str, _OpenedFile] = {}
        if audit["application_sha256"] != application["executable_sha256"]:
            errors.append("u0:application-hash-disagreement")
        for identifier in required_ids:
            artifact = artifacts[identifier]
            path = Path(artifact["path"])
            opened = _open_beneath(root, path); opened_artifacts[identifier] = opened
            if not _is_int(artifact.get("size")) or opened.stat().st_size != artifact["size"] or digest(opened) != artifact["sha256"]:
                errors.append(f"u0:retained-artifact-invalid:{identifier}")
            if path != expected_paths[identifier]:
                errors.append(f"u0:retained-artifact-path:{identifier}")
            if identifier in expected_hashes and artifact["sha256"] != expected_hashes[identifier]:
                errors.append(f"u0:retained-artifact-disagreement:{identifier}")
        with opened_artifacts["packaging-core-pin"].open(encoding="utf-8") as stream:
            pin_text = stream.read(STRUCTURED_READ_LIMIT + 1)
        if len(pin_text) > STRUCTURED_READ_LIMIT: raise ValueError
        if packaging["manifest_field"] != "submodule.helium-chromium" or packaging["manifest_path"] != ".gitmodules" or f'url = {core["repository"]}' not in pin_text:
            errors.append("u0:gitlink-authority-invalid")
        procedure = run_path.parents[1] / "build-procedure.md"
        opened_procedure = _open_beneath(run_path.parents[1], procedure)
        if digest(opened_procedure) != audit["procedure_sha256"]:
            errors.append("u0:build-procedure-disagreement")
        return {
            "candidate_root": retained["durable_retention_root"],
            **authority_observations,
            "chromium_version": chromium["version"], "chromium_revision": chromium["commit"],
            "build_procedure_sha256": audit["procedure_sha256"], "app_sha256": audit["application_sha256"],
            "executable_sha256": application["executable_sha256"], "app_tree_sha256": application["bundle_manifest_sha256"], "dmg_sha256": dmg_record["sha256"],
            "_u0_manifest_path": opened_artifacts[application["bundle_manifest_artifact_id"]],
            "_u0_executable_bytes": opened_artifacts[application["artifact_id"]].stat().st_size,
            "_u0_dmg_bytes": opened_artifacts[dmg_record["artifact_id"]].stat().st_size,
        }
    except (KeyError, TypeError, OSError, ValueError):
        errors.append("u0:authority-invalid")
        return {}


def _time(value: Any) -> datetime | None:
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z", value):
        return None
    try:
        parsed = datetime.fromisoformat(value[:-1] + "+00:00")
        return parsed if parsed.tzinfo == timezone.utc else None
    except ValueError:
        return None


def _unknown(actual: Any, allowed: set[str], prefix: str, errors: list[str]) -> bool:
    if not isinstance(actual, dict):
        errors.append(f"{prefix}:object-required")
        return True
    for key in sorted(set(actual) - allowed):
        errors.append(f"{prefix}:unknown-key:{key}")
    for key in sorted(allowed - set(actual)):
        errors.append(f"{prefix}:missing-key:{key}")
    return False


def _nested_allowlists(observations: dict[str, Any], declarations: Any, prefix: str, errors: list[str]) -> None:
    if not isinstance(declarations, dict):
        return
    for relative_path, keys in declarations.items():
        if not isinstance(relative_path, str) or not isinstance(keys, list) or not all(isinstance(key, str) for key in keys):
            errors.append(f"{prefix}:nested-schema-invalid")
            continue
        is_array = relative_path.endswith("[]")
        field = relative_path[:-2] if is_array else relative_path
        value = observations.get(field)
        if is_array:
            if not isinstance(value, list):
                errors.append(f"{prefix}.{field}:array-required")
                continue
            for index, row in enumerate(value):
                _unknown(row, set(keys), f"{prefix}.{field}[{index}]", errors)
        else:
            _unknown(value, set(keys), f"{prefix}.{field}", errors)


def _declared_ref_values(observations: dict[str, Any], declaration: str) -> list[Any]:
    if "[]." not in declaration:
        value = observations.get(declaration)
        return value if isinstance(value, list) else [value]
    collection_name, child_name = declaration.split("[].", 1)
    collection = observations.get(collection_name)
    if not isinstance(collection, list): return []
    return [row.get(child_name) if isinstance(row, dict) else None for row in collection]


def _recursive_matrix_keys(actual: Any, expected: Any, prefix: str, errors: list[str]) -> None:
    if isinstance(expected, dict):
        if not isinstance(actual, dict):
            errors.append(f"{prefix}:object-required")
            return
        for key in sorted(set(actual) - set(expected)):
            errors.append(f"{prefix}:unknown-key:{key}")
        for key in sorted(set(expected) - set(actual)):
            errors.append(f"{prefix}:missing-key:{key}")
        for key in set(actual) & set(expected):
            _recursive_matrix_keys(actual[key], expected[key], f"{prefix}.{key}", errors)


def _secret_scan(value: Any, path: tuple[str, ...], errors: list[str]) -> None:
    if isinstance(value, dict):
        for key, child in value.items():
            allowed_q12 = path == ("cases", "Q12", "observations") and ((key == "keychain_service" and child == "Helium Storage Key") or (key == "keychain_account" and child == "Helium"))
            if key.lower() in FORBIDDEN_NAMES and not allowed_q12:
                errors.append("secret-or-identity-field:" + ".".join((*path, key)))
            _secret_scan(child, (*path, key), errors)
    elif isinstance(value, list):
        for index, child in enumerate(value):
            _secret_scan(child, (*path, str(index)), errors)
    elif isinstance(value, str) and value.lower() in FORBIDDEN_NAMES:
        errors.append("secret-or-identity-value:" + ".".join(path))


def _raw_shape_scan(value: Any, path: tuple[str, ...], errors: list[str]) -> None:
    if isinstance(value, dict):
        allowed = len(path) == 4 and path[0] == "cases" and path[1] in CASES and path[2] == "raw_refs" and path[3].isdigit()
        if REF_KEYS.issubset(value) and not allowed:
            errors.append("raw-reference-at-forbidden-path:" + ".".join(path))
        for key, child in value.items():
            _raw_shape_scan(child, (*path, key), errors)
    elif isinstance(value, list):
        for index, child in enumerate(value):
            _raw_shape_scan(child, (*path, str(index)), errors)


def _symlink_component(path: Path) -> bool:
    current = Path(path.anchor)
    for part in path.parts[1:]:
        current /= part
        if current.is_symlink():
            return True
    return False


def _canonical_absolute(value: Any) -> bool:
    return (isinstance(value, str) and value.startswith("/") and value == os.path.normpath(value)
            and "//" not in value and all(part not in {"", ".", ".."} for part in value.split("/")[1:]))


def validate_q4_lifecycle(value: object, run_root: Path) -> dict[str, object]:
    """Validate one Q4 lifecycle and derive its only valid cleanup projection."""
    if not isinstance(value, dict) or set(value) != {
        "case", "started_at", "finished_at", "directory_modes", "resources", "cleanup"
    } or value.get("case") != "Q4":
        raise ValueError("Q4 lifecycle shape")
    started, finished = _time(value.get("started_at")), _time(value.get("finished_at"))
    resources, lifecycle_cleanup = value.get("resources"), value.get("cleanup")
    if (started is None or finished is None or finished < started
            or not isinstance(resources, dict) or set(resources) != {
                "case", "profile", "browser_port", "browser_process", "fixture_port",
                "fixture_process", "fixture_state", "raw_dir", "browser_pid", "fixture_pid"
            } or resources.get("case") != "Q4"
            or not isinstance(lifecycle_cleanup, dict) or set(lifecycle_cleanup) != {
                "browser", "fixture", "browser_attempts", "profile_removed",
                "fixture_state_removed", "errors", "browser_listener_absent",
                "fixture_listener_absent"
            }):
        raise ValueError("Q4 lifecycle contract")
    root = Path(run_root)
    expected_paths = {
        "profile": str(root / "cases/q4/profile"),
        "fixture_state": str(root / "cases/q4/fixture-state"),
        "raw_dir": str(root / "raw/q04"),
    }
    browser_pid, fixture_pid = resources.get("browser_pid"), resources.get("fixture_pid")
    browser_port, fixture_port = resources.get("browser_port"), resources.get("fixture_port")
    if (any(resources.get(key) != expected for key, expected in expected_paths.items())
            or resources.get("browser_process") != "browser:Q4"
            or resources.get("fixture_process") != "fixture:Q4"
            or any(not _is_int(item) or item <= 0 for item in (browser_pid, fixture_pid))
            or browser_pid == fixture_pid
            or any(not _is_int(item) or not 0 < item < 65536 for item in (browser_port, fixture_port))
            or browser_port == fixture_port):
        raise ValueError("Q4 lifecycle resources")
    expected_directories = {
        str(root / "cases"), str(root / "raw"), str(root / "cases/q4"),
        *expected_paths.values(),
    }
    directory_modes = value.get("directory_modes")
    if not isinstance(directory_modes, dict) or set(directory_modes) != expected_directories or set(directory_modes.values()) != {"0700"}:
        raise ValueError("Q4 lifecycle directories")

    def process_cleanup(item: Any, process_id: int | None = None) -> bool:
        if not isinstance(item, dict) or set(item) != {
            "process_group", "terminate_requested_at", "group_term_requested_at",
            "tree_killed_at", "finished_at", "process_absent", "group_absent"
        } or not _is_int(item.get("process_group")) or item["process_group"] <= 0:
            return False
        if process_id is not None and item["process_group"] != process_id:
            return False
        optional_times = (item.get("group_term_requested_at"), item.get("tree_killed_at"))
        return (item.get("process_absent") is True and item.get("group_absent") is True
                and _time(item.get("terminate_requested_at")) is not None
                and _time(item.get("finished_at")) is not None
                and all(item is None or _time(item) is not None for item in optional_times))

    def listener(item: Any, port: int) -> bool:
        return (isinstance(item, dict) and set(item) == {"port", "absent", "observed_at"}
                and item.get("port") == port and item.get("absent") is True
                and _time(item.get("observed_at")) is not None)

    attempts = lifecycle_cleanup.get("browser_attempts")
    if (not process_cleanup(lifecycle_cleanup.get("browser"), browser_pid)
            or not process_cleanup(lifecycle_cleanup.get("fixture"), fixture_pid)
            or lifecycle_cleanup.get("profile_removed") is not True
            or lifecycle_cleanup.get("fixture_state_removed") is not True
            or lifecycle_cleanup.get("errors") != []
            or not listener(lifecycle_cleanup.get("browser_listener_absent"), browser_port)
            or not listener(lifecycle_cleanup.get("fixture_listener_absent"), fixture_port)
            or not isinstance(attempts, list) or len(attempts) > 1):
        raise ValueError("Q4 lifecycle cleanup")
    for index, attempt in enumerate(attempts, 1):
        if (not isinstance(attempt, dict) or set(attempt) != {"attempt", "error", "cleanup", "listener"}
                or attempt.get("attempt") != index or not isinstance(attempt.get("error"), str)
                or not attempt["error"] or len(attempt["error"]) > 240
                or not process_cleanup(attempt.get("cleanup"))
                or not listener(attempt.get("listener"), browser_port)):
            raise ValueError("Q4 lifecycle retry cleanup")
    return {"profile_path": resources["profile"], "process_id": browser_pid,
            "port": browser_port, "evidence_dir": resources["raw_dir"],
            "profile_removed": lifecycle_cleanup["profile_removed"],
            "fixture_state_removed": lifecycle_cleanup["fixture_state_removed"],
            "process_absent": lifecycle_cleanup["browser"]["process_absent"],
            "listener_absent": (lifecycle_cleanup["browser_listener_absent"]["absent"]
                                and lifecycle_cleanup["fixture_listener_absent"]["absent"]),
            "evidence_preserved": True}


def _q4_lifecycle_projection(run_root: Path) -> dict[str, object]:
    path = run_root / "raw/q04/lifecycle.json"
    opened = _open_beneath(run_root, path)
    try:
        metadata = opened.stat()
        if metadata.st_uid != os.getuid() or metadata.st_nlink != 1 or metadata.st_size > STRUCTURED_READ_LIMIT:
            raise ValueError("unsafe Q4 lifecycle")
        lifecycle = _load(opened, "Q4:lifecycle-invalid", [])
        opened.stat()
        return validate_q4_lifecycle(lifecycle, run_root)
    finally:
        opened.close()


def _raw_ref(ref: Any, case_id: str, external: Path | None, errors: list[str]) -> tuple[str, int, str, _OpenedFile] | None:
    prefix = f"{case_id}:raw-ref"
    if _unknown(ref, REF_KEYS, prefix, errors):
        return None
    path_value, size, sha256 = ref.get("absolute_path"), ref.get("bytes"), ref.get("sha256")
    if not _canonical_absolute(path_value):
        errors.append(f"{prefix}:path-not-absolute")
        return None
    path = Path(path_value)
    try:
        if external is None or not path.is_relative_to(external):
            errors.append(f"{prefix}:path-escape"); return None
        opened = _open_beneath(external, path)
        if not _is_int(size) or opened.stat().st_size != size: errors.append(f"{prefix}:size")
        if not isinstance(sha256, str) or not re.fullmatch(r"[0-9a-f]{64}", sha256) or digest(opened) != sha256: errors.append(f"{prefix}:sha256")
        opened.stat()
        return (path_value, size, sha256, opened) if _is_int(size) and isinstance(sha256, str) else None
    except ValueError:
        errors.append(f"{prefix}:path-escape")
        return None
    except OSError as exception:
        errors.append(f"{prefix}:symlink" if exception.errno == errno.ELOOP else f"{prefix}:missing")
        return None


def _host_rule(host: Any, contract: dict[str, Any]) -> tuple[str, str] | None:
    if not isinstance(host, str) or not host or host != host.lower() or host.endswith(".") or any(char in host for char in "/?#@"):
        return None
    if ":" in host and host != "::1":
        try: ipaddress.ip_address(host)
        except ValueError: return None
    elif not re.fullmatch(r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*", host):
        return None
    if re.fullmatch(r"\d+(?:\.\d+){3}", host):
        try: ipaddress.ip_address(host)
        except ValueError: return None
    rules = contract.get("network_rules", {})
    key = "loopback" if host in {"localhost", "127.0.0.1", "::1"} else "iana" if host in {"example.com", "example.org"} else "helium" if host == "services.helium.imput.net" else "other"
    rule = rules.get(key) if isinstance(rules, dict) else None
    return tuple(rule) if isinstance(rule, list) and len(rule) == 2 and all(isinstance(value, str) for value in rule) else None


def _truth(value: Any) -> bool:
    if isinstance(value, bool): return value
    if isinstance(value, list): return bool(value) and all(_truth(item) for item in value)
    if isinstance(value, dict): return bool(value) and all(_truth(item) for item in value.values())
    return False


def _command_digest(command: list[str]) -> str:
    return hashlib.sha256(json.dumps(command, separators=(",", ":")).encode()).hexdigest()


def _observations_digest(observations: dict[str, Any]) -> str:
    excluded = {"receipt_sha256", "receipt_ref", "signature_ref", "signer_fingerprint", "signer_identity", "signature_namespace"}
    payload = {key: value for key, value in observations.items() if key not in excluded}
    return hashlib.sha256(json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def _json_evidence(path: Path | None, blocker: str, errors: list[str]) -> dict[str, Any] | None:
    if path is None:
        errors.append(blocker)
        return None
    value = _load(path, blocker, errors)
    if not isinstance(value, dict):
        errors.append(blocker)
        return None
    return value


def _jsonc_load(path: Path, errors: list[str]) -> tuple[Any, dict[str, bool]]:
    try:
        return derive_u1.parse_bangs_jsonc(_bounded_bytes(path, STRUCTURED_READ_LIMIT), maximum=STRUCTURED_READ_LIMIT)
    except (AttributeError, OSError, UnicodeError, ValueError, json.JSONDecodeError, DuplicateKey):
        errors.append("Q10:catalogue-invalid")
        return None, {"comments": False, "escapes": False, "trailing_commas": False, "schema_valid": False}


def _u0_manifest_projection(path_value: Any, errors: list[str]) -> list[tuple[Any, ...]] | None:
    if not hasattr(path_value, "open"):
        errors.append("u0:app-tree-manifest-invalid"); return None
    rows: list[tuple[Any, ...]] = []
    try:
        total = 0
        with path_value.open(encoding="utf-8") as stream:
            for line in stream:
                total += len(line)
                if total > STRUCTURED_READ_LIMIT: raise ValueError
                row = json.loads(line, object_pairs_hook=_object)
                allowed = {"path", "type", "mode", "bytes", "sha256", "target"}
                if not isinstance(row, dict) or set(row) - allowed or row.get("type") not in {"file", "symlink"}:
                    raise ValueError
                relative = row.get("path")
                if not isinstance(relative, str) or not relative or Path(relative).is_absolute() or ".." in Path(relative).parts or relative != Path(relative).as_posix():
                    raise ValueError
                size = row.get("bytes")
                if row.get("type") == "file" and (not _is_int(size) or size < 0): raise ValueError
                rows.append((relative, row.get("type"), row.get("mode"), size, row.get("sha256"), row.get("target")))
        if len(rows) != 329 or [row[0] for row in rows] != sorted({row[0] for row in rows}): raise ValueError
        return rows
    except (OSError, UnicodeError, ValueError, json.JSONDecodeError, DuplicateKey):
        errors.append("u0:app-tree-manifest-invalid"); return None


def _manifest(path: Path | None, case_id: str, expected_u0_sha256: Any, errors: list[str]) -> dict[str, Any] | None:
    value = _json_evidence(path, f"{case_id}:manifest-invalid", errors)
    if value is None or _unknown(value, {"schema", "u0_app_tree_sha256", "entries"}, f"{case_id}:manifest", errors):
        return None
    entries = value.get("entries")
    if value.get("schema") != "dunton-helium-u1-app-manifest/v1" or value.get("u0_app_tree_sha256") != expected_u0_sha256 or not isinstance(entries, list) or not entries:
        errors.append(f"{case_id}:manifest-invalid")
        return None
    paths: list[str] = []
    for index, entry in enumerate(entries):
        if _unknown(entry, {"path", "type", "mode", "bytes", "sha256", "target", "xattrs_sha256"}, f"{case_id}:manifest.entries[{index}]", errors):
            continue
        relative = entry.get("path")
        safe_path = isinstance(relative, str) and bool(relative) and not Path(relative).is_absolute() and ".." not in Path(relative).parts and relative == Path(relative).as_posix()
        entry_type = entry.get("type")
        mode = entry.get("mode")
        size = entry.get("bytes")
        sha256 = entry.get("sha256")
        target = entry.get("target")
        target_safe = target is None or (isinstance(target, str) and bool(target) and not Path(target).is_absolute() and ".." not in Path(target).parts)
        if not safe_path or entry_type not in {"file", "directory", "symlink"} or not isinstance(mode, str) or re.fullmatch(r"[0-7]{4,6}", mode) is None or (size is not None and (type(size) is not int or size < 0)) or not isinstance(entry.get("xattrs_sha256"), str) or re.fullmatch(r"[0-9a-f]{64}", entry["xattrs_sha256"]) is None or not target_safe:
            errors.append(f"{case_id}:manifest-invalid")
        if entry_type == "file" and (not isinstance(sha256, str) or re.fullmatch(r"[0-9a-f]{64}", sha256) is None or target is not None):
            errors.append(f"{case_id}:manifest-invalid")
        if entry_type == "directory" and (size != 0 or sha256 is not None or target is not None):
            errors.append(f"{case_id}:manifest-invalid")
        if entry_type == "symlink" and (sha256 is not None or not isinstance(target, str)):
            errors.append(f"{case_id}:manifest-invalid")
        if isinstance(relative, str):
            paths.append(relative)
    if paths != sorted(set(paths)):
        errors.append(f"{case_id}:manifest-invalid")
    return value


def _raw_file_binding(case_id: str, obs: dict[str, Any], refs: dict[str, Path], prefix: str, errors: list[str]) -> bool:
    path = refs.get(obs.get(f"{prefix}_ref"))
    if path is None or type(obs.get(f"{prefix}_bytes")) is not int or obs[f"{prefix}_bytes"] != path.stat().st_size or obs.get(f"{prefix}_sha256") != digest(path):
        errors.append(f"{case_id}:{prefix.replace('_', '-')}-binding")
        return False
    return True


def _q1_summary(path: Path, errors: list[str]) -> tuple[dict[str, float], dict[str, float]] | None:
    try:
        text = _bounded_bytes(path, STRUCTURED_READ_LIMIT).decode("utf-8")
        with io.StringIO(text, newline="") as stream:
            reader = csv.DictReader(stream)
            if reader.fieldnames != ["sample_index", "after_settle", "cpu", "rss_bytes"]:
                raise ValueError
            rows = [row for _, row in zip(range(31), reader, strict=False)]
        if len(rows) != 30 or [int(row["sample_index"]) for row in rows] != list(range(1, 31)) or any(row["after_settle"] != "true" for row in rows):
            raise ValueError
        cpu = [float(row["cpu"]) for row in rows]
        rss = [float(row["rss_bytes"]) for row in rows]
        if any(not math.isfinite(value) or value < 0 for value in (*cpu, *rss)):
            raise ValueError
        def summary(values: list[float]) -> dict[str, float]:
            ordered = sorted(values)
            return {"min": min(values), "median": statistics.median(values), "max": max(values), "p95": ordered[math.ceil(0.95 * len(ordered)) - 1]}
        return summary(cpu), summary(rss)
    except (OSError, ValueError, KeyError, TypeError):
        errors.append("Q1:samples-invalid")
        return None


def _raw_named(refs: dict[str, Any], suffix: str) -> Any:
    matches = [value for key, value in refs.items() if key.endswith(suffix)]
    if len(matches) != 1:
        raise ValueError(f"raw receipt not unique: {suffix}")
    return matches[0]


def _q1_sample_rows(path: Any) -> list[dict[str, Any]]:
    text = _bounded_bytes(path, STRUCTURED_READ_LIMIT).decode("utf-8")
    reader = csv.DictReader(io.StringIO(text, newline=""))
    if reader.fieldnames != ["sample_index", "after_settle", "cpu", "rss_bytes"]:
        raise ValueError("Q1 sample columns")
    rows = list(reader)
    return [{"sample_index": int(row["sample_index"]), "after_settle": row["after_settle"] == "true",
             "cpu": float(row["cpu"]), "rss_bytes": float(row["rss_bytes"])} for row in rows]


def _q2_transcript_rows(path: Any) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []; total = 0
    with path.open("r", encoding="utf-8") as stream:
        for index, line in enumerate(stream):
            total += len(line.encode())
            if index >= derive_u1.MAX_RECORDS or total > STRUCTURED_READ_LIMIT or not line.endswith("\n"):
                raise ValueError("Q2 transcript bounds")
            row = json.loads(line, object_pairs_hook=_object)
            if not isinstance(row, dict) or row.get("index") != index: raise ValueError("Q2 transcript indices")
            rows.append(row)
    if not rows: raise ValueError("Q2 transcript empty")
    return rows


def _q1_canonical(q0_binding: dict[str, Any], errors: list[str]) -> dict[str, Any]:
    projection = _u0_manifest_projection(q0_binding.get("_u0_manifest_path"), errors)
    if projection is None:
        raise ValueError("Q1 canonical manifest")
    files = [row for row in projection if row[1] == "file"]
    manifest = q0_binding["_u0_manifest_path"]
    return {"app_bytes": sum(row[3] for row in files),
            "executable_bytes": q0_binding["_u0_executable_bytes"],
            "app_tree_bytes": manifest.stat().st_size,
            "dmg_bytes": q0_binding["_u0_dmg_bytes"],
            "app_sha256": q0_binding["app_sha256"], "executable_sha256": q0_binding["executable_sha256"],
            "app_tree_sha256": q0_binding["app_tree_sha256"], "dmg_sha256": q0_binding["dmg_sha256"]}


def _semantics(case_id: str, obs: dict[str, Any], refs: dict[str, Path], errors: list[str], q0_binding: dict[str, Any], contract: dict[str, Any], archive_projection: list[tuple[Any, ...]] | None, cleanup: dict[str, Any]) -> None:
    ok = True
    if case_id == "Q0":
        ok = bool(q0_binding) and all(key.startswith("_") or obs.get(key) == value for key, value in q0_binding.items())
        gitlink = refs.get(obs.get("gitlink_authority_ref"))
        try:
            if gitlink is None:
                gitlink_bytes = b""
            else:
                with gitlink.open("rb") as stream:
                    gitlink_bytes = stream.read()
        except OSError:
            gitlink_bytes = b""
        match = re.fullmatch(rb"160000 commit ([0-9a-f]{40})\thelium-chromium\n", gitlink_bytes)
        if match is None or match.group(1).decode() != obs.get("core_commit"):
            errors.append("Q0:gitlink-authority")
            ok = False
        for key in ("pre_checkout_status_ref", "post_checkout_status_ref"):
            path = refs.get(obs.get(key)); ok = ok and path is not None and path.stat().st_size == 0
    elif case_id == "Q1":
        measurement = _load(_raw_named(refs, "/raw/q01/measurements.json"), "Q1:measurement-invalid", errors)
        samples = _q1_sample_rows(_raw_named(refs, "/raw/q01/process-samples.csv"))
        netlog = _load(_raw_named(refs, "/raw/q01/netlog.json"), "Q1:netlog-invalid", errors)
        try:
            derived = derive_u1.derive_q1(measurement, samples, netlog, _q1_canonical(q0_binding, errors), contract,
                                         obs.get("process_tree_samples_ref"), obs.get("netlog_ref"))
        except ValueError as error:
            if str(error).startswith("Q1 sample"):
                errors.append("Q1:samples-invalid")
            raise
        if not derive_u1.strict_equal(obs.get("cpu"), derived["cpu"]) or not derive_u1.strict_equal(obs.get("rss_bytes"), derived["rss_bytes"]):
            errors.append("Q1:summary-mismatch")
        lifecycle = measurement["lifecycle"]
        cleanup_bound = lifecycle["profile_path"] == cleanup.get("profile_path") and lifecycle["browser_pid"] == cleanup.get("process_id") and lifecycle["browser_port"] == cleanup.get("port") and lifecycle["raw_dir"] == cleanup.get("evidence_dir") == str(Path(str(_raw_named(refs, "/raw/q01/measurements.json"))).parent) and cleanup.get("profile_removed") is lifecycle["profile_removed"] is True and cleanup.get("fixture_state_removed") is lifecycle["fixture_state_removed"] is True and cleanup.get("process_absent") is (lifecycle["browser_process_absent"] and lifecycle["fixture_process_absent"]) is True and cleanup.get("listener_absent") is (lifecycle["browser_listener_absent"] and lifecycle["fixture_listener_absent"]) is True
        if not cleanup_bound: errors.append("Q1:receipt-cleanup-binding")
        ok = derive_u1.strict_equal(obs, derived) and cleanup_bound
        if not ok: errors.append("Q1:raw-observation-mismatch")
    elif case_id == "Q2":
        receipt_path = _raw_named(refs, "/raw/q02/result.json")
        receipt = _load(receipt_path, "Q2:receipt-invalid", errors)
        transcript_path = _raw_named(refs, "/raw/q02/cdp-transcript.jsonl")
        transcript = _q2_transcript_rows(transcript_path)
        if (receipt.get("transcript_ref") != str(Path(str(receipt_path)).parent / "cdp-transcript.jsonl")
                or receipt.get("transcript_sha256") != digest(transcript_path)
                or stat.S_IMODE(transcript_path.stat().st_mode) != 0o600):
            raise ValueError("Q2 transcript binding")
        derived = derive_u1.derive_q2(receipt, transcript)
        lifecycle = receipt["lifecycle"]
        cleanup_bound = (lifecycle["profile_path"] == cleanup.get("profile_path")
                         and lifecycle["browser_pid"] == cleanup.get("process_id")
                         and lifecycle["browser_port"] == cleanup.get("port")
                         and lifecycle["raw_dir"] == cleanup.get("evidence_dir") == str(Path(str(receipt_path)).parent)
                         and lifecycle["profile_removed"] is cleanup.get("profile_removed") is True
                         and lifecycle["fixture_state_removed"] is cleanup.get("fixture_state_removed") is True
                         and lifecycle["browser_process_absent"] is cleanup.get("process_absent") is True
                         and lifecycle["browser_listener_absent"] is cleanup.get("listener_absent") is True)
        if not cleanup_bound:
            errors.append("Q2:receipt-cleanup-binding")
        ok = derive_u1.strict_equal(obs, derived) and cleanup_bound
        if not ok: errors.append("Q2:raw-observation-mismatch")
    elif case_id == "Q3":
        receipts = [_load(_raw_named(refs, f"/raw/q03/state-{index}.json"), "Q3:receipt-invalid", errors) for index in range(3)]
        teardown = _load(_raw_named(refs, "/raw/q03/teardown.json"), "Q3:teardown-invalid", errors)
        transcripts = []
        for launch, receipt in zip(("a1", "a2", "b1"), receipts, strict=True):
            path = _raw_named(refs, f"/raw/q03/launch-{launch}/cdp.jsonl")
            if (receipt.get("transcript_ref") != str(path) or receipt.get("transcript_sha256") != digest(path)
                    or stat.S_IMODE(path.stat().st_mode) != 0o600):
                raise ValueError("Q3 transcript binding")
            transcripts.append(_q2_transcript_rows(path))
        derived = derive_u1.derive_q3(receipts, teardown, transcripts)
        cleanup_bound = cleanup.get("profile_path") == derived["profile_a_path"] and cleanup.get("process_id") == derived["process_ids"][0] and cleanup.get("port") == derived["ports"][0] and cleanup.get("evidence_dir") == str(Path(str(_raw_named(refs, "/raw/q03/teardown.json"))).parent) and all(cleanup.get(key) is True for key in ("profile_removed", "fixture_state_removed", "process_absent", "listener_absent"))
        if not cleanup_bound: errors.append("Q3:receipt-cleanup-binding")
        ok = derive_u1.strict_equal(obs, derived) and cleanup_bound
        if not ok: errors.append("Q3:raw-observation-mismatch")
    elif case_id == "Q4":
        steps = obs.get("ui_steps", []); started, finished = _time(obs.get("started_at")), _time(obs.get("finished_at"))
        target_path = str((Path(__file__).resolve().parent / "fixtures/extension/target").resolve())
        expected_steps = [
            ("install-01", "install", "activate-application", "Helium", "AXApplication", "", "", "AXRaise"),
            ("install-02", "install", "navigate-extensions", "Helium", "AXApplication", "chrome://extensions", "Command-L;chrome://extensions;Return", "AXKeystroke"),
            ("install-03", "install", "enable-developer-mode", "Developer mode", "AXCheckBox", "", "", "AXPress"),
            ("install-04", "install", "load-unpacked", "Load unpacked", "AXButton", "", "", "AXPress"),
            ("install-05", "install", "choose-target-path", "Helium", "AXApplication", target_path, f"Command-Shift-G;{target_path};Return", "AXKeystroke"),
            ("install-06", "install", "open-target", "Open", "AXButton", "", "", "AXPress"),
            ("buttons-01", "buttons", "disable", "Disable U1 target", "AXButton", "", "", "AXPress"),
            ("buttons-02", "buttons", "enable", "Enable U1 target", "AXButton", "", "", "AXPress"),
            ("buttons-03", "buttons", "uninstall", "Uninstall U1 target", "AXButton", "", "", "AXPress"),
            ("buttons-04", "buttons", "confirm-uninstall", contract.get("uninstall_affirmative_label"), "AXButton", "", "", "AXPress"),
        ]
        steps_ok = isinstance(steps, list) and len(steps) == len(expected_steps)
        step_times: list[datetime] = []
        for index, step in enumerate(steps if isinstance(steps, list) else []):
            screenshot = refs.get(step.get("screenshot_ref")) if isinstance(step, dict) else None
            before = refs.get(step.get("before_screenshot_ref")) if isinstance(step, dict) else None
            after = refs.get(step.get("after_screenshot_ref")) if isinstance(step, dict) else None
            step_time = _time(step.get("observed_at")) if isinstance(step, dict) else None
            if step_time is not None: step_times.append(step_time)
            capture, phase, action, title, role, input_value, keystroke, observed_action = expected_steps[index]
            steps_ok = steps_ok and isinstance(step, dict) and _is_int(step.get("sequence")) and step.get("sequence") == index + 1 and (step.get("phase"), step.get("action"), step.get("label"), step.get("input"), step.get("keystroke")) == (phase, action, title, input_value, keystroke) and step.get("selector") == f'{role}:{title}' and step.get("observed_role") == role and step.get("observed_title") == title == step.get("label") and isinstance(step.get("observed_description"), str) and step.get("observed_keystroke") == keystroke and step.get("observed_action") == observed_action and step_time is not None and before is not None and after is not None and Path(str(step.get("before_screenshot_ref"))).name == f"{capture}-before.png" and Path(str(step.get("after_screenshot_ref"))).name == f"{capture}-after.png" and step.get("before_screenshot_sha256") == digest(before) and step.get("after_screenshot_sha256") == digest(after) and screenshot == after and step.get("screenshot_sha256") == digest(screenshot) and step.get("result") == "success"
        steps_ok = steps_ok and started is not None and finished is not None and [started, *step_times, finished] == sorted(set([started, *step_times, finished]))
        ok = obs.get("accessibility_authority") is True and obs.get("application_activated") is True and obs.get("confirmation_seen") is True and obs.get("confirmation_accepted") is True and started is not None and finished is not None and started < finished and steps_ok and all(isinstance(obs.get(key), str) and bool(obs[key]) for key in ("controller_fixture_id", "target_fixture_id")) and all(isinstance(obs.get(key), str) and re.fullmatch(r"[0-9a-f]{64}", obs[key]) is not None for key in ("controller_fixture_sha256", "target_fixture_sha256")) and obs.get("persistence") == {"controller_only_later_launches": True, "target_enabled": True} and obs.get("disable") == {"user_gesture": True, "from": "enabled", "to": "disabled"} and obs.get("enable") == {"user_gesture": True, "from": "disabled", "to": "enabled"} and obs.get("post_uninstall") == {"controller_only": True, "target_absent": True} and obs.get("launch_facts") == {"install_method": "load-unpacked-ui", "install_witnessed": True, "later_launches_controller_only": True} and _truth(obs.get("resource_facts")) and _truth(obs.get("teardown_facts"))
        ok = ok and obs.get("controller_fixture_id") == "egfmphilkdkjoliocegljofkbacfcnnj" and obs.get("target_fixture_id") == "oigbcjjdhkemknikiacjmpiblndlegld" and obs.get("controller_fixture_sha256") == "6223b5a050bdf03a0cdfe6dc5da825b54aa0b363d3895f72c24003a5da758dfc" and obs.get("target_fixture_sha256") == "c8c4216d887e7a7e4f9e44676e573311c19e7a642f3b43ebf5ead6d9bfeea5ce"
        install = _json_evidence(refs.get(obs.get("ui_install_receipt_ref")), "Q4:ui-evidence-invalid", errors)
        uninstall = _json_evidence(refs.get(obs.get("uninstall_confirmation_receipt_ref")), "Q4:ui-evidence-invalid", errors)
        expected_install = {"schema": "dunton-helium-u1-extension-install/v1", **{key: obs.get(key) for key in ("controller_fixture_id", "controller_fixture_sha256", "target_fixture_id", "target_fixture_sha256", "persistence", "disable", "enable", "launch_facts", "resource_facts")}}
        raw_confirmation = uninstall.get("confirmation", {}) if isinstance(uninstall, dict) and isinstance(uninstall.get("confirmation"), dict) else {}
        expected_uninstall = {"schema": "dunton-helium-u1-extension-uninstall/v1", "confirmation": {key: raw_confirmation.get(key) for key in ("seen", "accepted", "affirmative", "cancellations", "screenshot_ref", "screenshot_sha256", "acceptance_screenshot_ref", "acceptance_screenshot_sha256")}, "post_uninstall": obs.get("post_uninstall"), "teardown_facts": obs.get("teardown_facts")}
        if install != expected_install or uninstall != expected_uninstall:
            errors.append("Q4:ui-evidence-invalid")
            ok = False
        affirmative, cancellations = raw_confirmation.get("affirmative"), raw_confirmation.get("cancellations")
        ax_keys = {"role", "title", "description", "keystroke", "action"}
        if (raw_confirmation.get("seen") is not True or raw_confirmation.get("accepted") is not True
                or not isinstance(affirmative, dict) or set(affirmative) != ax_keys
                or affirmative.get("role") != "AXButton" or affirmative.get("title") != contract.get("uninstall_affirmative_label")
                or not isinstance(affirmative.get("description"), str) or affirmative.get("keystroke") != "" or affirmative.get("action") != "AXPress"
                or not isinstance(cancellations, list) or not cancellations
                or any(not isinstance(value, dict) or set(value) != ax_keys or value.get("role") != "AXButton" or not isinstance(value.get("title"), str) or not value.get("title") or value.get("title") == affirmative.get("title") or not isinstance(value.get("description"), str) or value.get("keystroke") != "" or value.get("action") != "AXPress" for value in cancellations)):
            errors.append("Q4:ui-evidence-invalid")
            ok = False
        for ref_key, digest_key in (("screenshot_ref", "screenshot_sha256"), ("acceptance_screenshot_ref", "acceptance_screenshot_sha256")):
            bound = refs.get(raw_confirmation.get(ref_key))
            if bound is None or raw_confirmation.get(digest_key) != digest(bound):
                errors.append("Q4:ui-evidence-invalid"); ok = False
    elif case_id == "Q5":
        receipt_path = _raw_named(refs, "/raw/q05/download.json"); screenshot_path = _raw_named(refs, "/raw/q05/download-ui.png"); transcript_path = _raw_named(refs, "/raw/q05/cdp-transcript.jsonl")
        receipt = _json_evidence(receipt_path, "Q5:raw-evidence-invalid", errors)
        transcript = _q2_transcript_rows(transcript_path); derived = derive_u1.derive_q5(receipt, transcript)
        presentation = receipt.get("presentation", {}) if isinstance(receipt, dict) else {}
        ok = derive_u1.strict_equal(obs, derived) and transcript_path is not None and receipt.get("transcript_ref") == str(transcript_path) and receipt.get("transcript_sha256") == digest(transcript_path) and screenshot_path is not None and presentation.get("screenshot_ref") == str(screenshot_path) and presentation.get("screenshot_sha256") == digest(screenshot_path)
    elif case_id == "Q6":
        receipt_path = _raw_named(refs, "/raw/q06/media.json"); probe_path = _raw_named(refs, "/raw/q06/media-streams.json"); transcript_path = _raw_named(refs, "/raw/q06/cdp-transcript.jsonl")
        receipt = _json_evidence(receipt_path, "Q6:raw-evidence-invalid", errors); probe = _json_evidence(probe_path, "Q6:ffprobe-invalid", errors)
        transcript = _q2_transcript_rows(transcript_path); derived = derive_u1.derive_q6(receipt, probe, transcript)
        ok = derive_u1.strict_equal(obs, derived) and receipt.get("transcript_ref") == str(transcript_path) and receipt.get("transcript_sha256") == digest(transcript_path) and receipt.get("ffprobe_ref") == str(probe_path) and receipt.get("ffprobe_sha256") == digest(probe_path)
    elif case_id == "Q7":
        receipt_path = _raw_named(refs, "/raw/q07/tls.json"); screenshot_path = _raw_named(refs, "/raw/q07/interstitial.png"); witness_path = _raw_named(refs, "/raw/q07/witness.json"); netlog_path = _raw_named(refs, "/raw/q07/netlog.json"); transcript_path = _raw_named(refs, "/raw/q07/cdp-transcript.jsonl")
        receipt = _json_evidence(receipt_path, "Q7:raw-evidence-invalid", errors); transcript = _q2_transcript_rows(transcript_path); derived = derive_u1.derive_q7(receipt, transcript); invalid = receipt.get("invalid", {}) if isinstance(receipt, dict) else {}; trusted = receipt.get("trusted", {}) if isinstance(receipt, dict) else {}; netlog = _json_evidence(netlog_path, "Q7:netlog-invalid", errors); witness = _json_evidence(witness_path, "Q7:witness-invalid", errors); command = receipt.get("openssl_command", []) if isinstance(receipt, dict) else []; certificate_path = _raw_named(refs, "/raw/q07/tls.crt"); expected_key = str(Path(str(receipt_path)).parent / "tls.key") if receipt_path is not None else ""
        certificate_events = [row["message"].get("params") for row in transcript if row["message"].get("method") == "Security.certificateError"]
        witness_ok = isinstance(witness, dict) and set(witness) == {"certificate_event", "observed_at"} and len(certificate_events) == 1 and witness.get("certificate_event") == certificate_events[0] and _time(witness.get("observed_at")) is not None
        ok = derive_u1.strict_equal(obs, derived) and witness_ok and receipt.get("transcript_ref") == str(transcript_path) and receipt.get("transcript_sha256") == digest(transcript_path) and screenshot_path is not None and witness_path is not None and netlog_path is not None and certificate_path is not None and trusted.get("netlog_ref") == str(netlog_path) and trusted.get("netlog_sha256") == digest(netlog_path) and "example.com" in derive_u1.netlog_hosts(netlog) and command[9] == expected_key and command[11] == str(certificate_path) and not Path(expected_key).exists() and invalid.get("interstitial_screenshot_ref") == str(screenshot_path) and invalid.get("interstitial_screenshot_sha256") == digest(screenshot_path) and invalid.get("witness_ref") == str(witness_path) and invalid.get("witness_sha256") == digest(witness_path)
    elif case_id == "Q8":
        controls = obs.get("controls", []); names = [row.get("control") for row in controls if isinstance(row, dict)]; positions = [row.get("focus_position") for row in controls if isinstance(row, dict)]
        started, finished = _time(obs.get("started_at")), _time(obs.get("finished_at"))
        ok = obs.get("voiceover_enabled") is True and obs.get("witness_role") == "founder" and started is not None and finished is not None and started < finished and names == ["tab strip", "omnibox", "profile control", "extension UI", "download UI"] and all(_is_int(value) for value in positions) and positions == list(range(1, 6))
        accessibility = _json_evidence(refs.get(obs.get("accessibility_receipt_ref")), "Q8:accessibility-evidence-invalid", errors)
        expected_machine_keys = {"schema", "fresh_account_attestation", "run_nonce", "candidate_app_sha256",
            "candidate_executable_sha256", "launch_argv", "capture_script_ref", "capture_script_sha256",
            "transcript_ref", "transcript_sha256", "voiceover_enabled", "controls", "witness_role", "started_at", "finished_at"}
        machine_ok = isinstance(accessibility, dict) and set(accessibility) == expected_machine_keys
        machine_controls = accessibility.get("controls", []) if isinstance(accessibility, dict) else []
        projected_controls = [{key: row.get(key) for key in ("control", "name", "focus_position", "keyboard_operation", "result")}
                              for row in machine_controls if isinstance(row, dict)]
        nonce = accessibility.get("run_nonce") if isinstance(accessibility, dict) else None
        staged = f"/Users/Shared/Helium-U1/{nonce}/Helium.app"
        machine_started = _time(accessibility.get("started_at")) if isinstance(accessibility, dict) else None
        machine_finished = _time(accessibility.get("finished_at")) if isinstance(accessibility, dict) else None
        script_path = refs.get(accessibility.get("capture_script_ref")) if isinstance(accessibility, dict) else None
        transcript_path = refs.get(accessibility.get("transcript_ref")) if isinstance(accessibility, dict) else None
        transcript_rows: list[Any] = []
        try:
            if transcript_path is None: raise ValueError
            with transcript_path.open(encoding="utf-8") as stream:
                transcript_rows = [json.loads(line, object_pairs_hook=_object) for line in stream]
        except (OSError, UnicodeError, ValueError, json.JSONDecodeError, DuplicateKey):
            machine_ok = False
        expected_machine_control_keys = {"control", "name", "focus_position", "keyboard_operation", "result",
            "script_sha256", "observed_at", "before_capture_ref", "before_capture_sha256", "after_capture_ref", "after_capture_sha256"}
        machine_times: list[datetime] = []
        if not isinstance(machine_controls, list) or len(machine_controls) != 5: machine_ok = False
        for index, row in enumerate(machine_controls if isinstance(machine_controls, list) else [], 1):
            if not isinstance(row, dict) or set(row) != expected_machine_control_keys: machine_ok = False; continue
            observed = _time(row.get("observed_at")); before = refs.get(row.get("before_capture_ref")); after = refs.get(row.get("after_capture_ref"))
            if observed is not None: machine_times.append(observed)
            machine_ok = machine_ok and observed is not None and before is not None and after is not None and row.get("before_capture_sha256") == digest(before) and row.get("after_capture_sha256") == digest(after)
        try:
            ax_script_path = _raw_named(refs, "/raw/q08/ax-capture.applescript")
            if ax_script_path is None: raise ValueError
            raw_controls = derive_u1.derive_q8_controls(
                transcript_rows, str(ax_script_path), _bounded_bytes(ax_script_path, STRUCTURED_READ_LIMIT)
            )
        except (KeyError, TypeError, ValueError):
            raw_controls = []
            machine_ok = False
        machine_ok = machine_ok and projected_controls == raw_controls and controls == raw_controls
        machine_ok = machine_ok and ax_script_path is not None and len(transcript_rows) == len(machine_controls)
        if machine_ok:
            canonical_ax_sha256 = digest(ax_script_path)
            machine_ok = all(machine_row.get("script_sha256") == canonical_ax_sha256
                             and transcript_row.get("script_sha256") == canonical_ax_sha256
                             for machine_row, transcript_row in zip(machine_controls, transcript_rows, strict=True))
        machine_ok = machine_ok and bool(accessibility) and accessibility.get("schema") == "dunton-helium-u1-accessibility-evidence/v2" and accessibility.get("fresh_account_attestation") is True and isinstance(nonce, str) and re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", nonce) is not None and accessibility.get("candidate_app_sha256") == q0_binding.get("app_sha256") and accessibility.get("candidate_executable_sha256") == q0_binding.get("executable_sha256") and accessibility.get("launch_argv") == ["/usr/bin/open", "-W", "-n", staged] and script_path is not None and transcript_path is not None and accessibility.get("capture_script_sha256") == digest(script_path) and accessibility.get("transcript_sha256") == digest(transcript_path) and accessibility.get("voiceover_enabled") is obs.get("voiceover_enabled") and projected_controls == controls and accessibility.get("witness_role") == obs.get("witness_role") and accessibility.get("started_at") == obs.get("started_at") and accessibility.get("finished_at") == obs.get("finished_at") and machine_started == started and machine_finished == finished and len(machine_times) == 5 and [started, *machine_times, finished] == sorted(set([started, *machine_times, finished]))
        if not machine_ok:
            errors.append("Q8:accessibility-evidence-invalid")
            ok = False
    elif case_id in {"Q9", "Q10"}:
        qdir = f"q{int(case_id[1:]):02d}"
        native_path = _raw_named(refs, f"/raw/{qdir}/native-ui.json")
        transcript_path = _raw_named(refs, f"/raw/{qdir}/cdp-transcript.jsonl")
        native = _json_evidence(native_path, f"{case_id}:native-ui-invalid", errors)
        transcript = _q2_transcript_rows(transcript_path)
        derived = (derive_u1.derive_q9(native, transcript) if case_id == "Q9"
                   else derive_u1.derive_q10(native, transcript))
        if native_path is None or transcript_path is None:
            ok = False
        else:
            derived["native_ui_receipt_sha256"] = digest(native_path)
            capture_ok = all(
                refs.get(step.get(f"{prefix}_screenshot_ref")) is not None
                and step.get(f"{prefix}_screenshot_sha256") == digest(refs[step[f"{prefix}_screenshot_ref"]])
                for step in native.get("ui_steps", []) if isinstance(step, dict) for prefix in ("before", "after")
            )
            ok = (capture_ok and native.get("receipt_ref") == str(native_path)
                  and native.get("transcript_ref") == str(transcript_path)
                  and native.get("transcript_sha256") == digest(transcript_path)
                  and derive_u1.strict_equal(obs, derived))
            if case_id == "Q10":
                catalogue_path = refs.get(obs.get("catalogue_ref"))
                try:
                    content = _bounded_bytes(catalogue_path, 4 * 1024 * 1024)
                    authority = derive_u1.validate_q10_catalogue_authority(native, content, Path(native["transcript_ref"]).parent)
                    catalogue_ok = (authority["path"] == obs.get("catalogue_ref")
                        and authority["index"] == obs.get("wikipedia_index")
                        and derive_u1.strict_equal(authority["row"], obs.get("wikipedia_row"))
                        and authority["row_sha256"] == obs.get("wikipedia_row_digest")
                        and authority["parser_facts"] == obs.get("parser_facts"))
                except (AttributeError, OSError, TypeError, ValueError): catalogue_ok = False
                if not catalogue_ok: errors.append("Q10:catalogue-invalid")
                ok = ok and catalogue_ok
    elif case_id == "Q11":
        launch = ["open", "-W", "-n", obs.get("staged_app_path")]
        started, finished = _time(obs.get("launch_started_at")), _time(obs.get("launch_finished_at"))
        staged = obs.get("staged_app_path"); nonce = obs.get("run_nonce")
        manifests = [_manifest(refs.get(obs.get(key)), case_id, q0_binding.get("app_tree_sha256"), errors) for key in ("reference_manifest_ref", "pre_manifest_ref", "post_manifest_ref")]
        expected_projection = _u0_manifest_projection(q0_binding.get("_u0_manifest_path"), errors)
        actual_projection = [(entry.get("path"), entry.get("type"), entry.get("mode"), entry.get("bytes"), entry.get("sha256"), entry.get("target")) for entry in manifests[0].get("entries", [])] if manifests[0] else None
        if expected_projection is None or actual_projection != expected_projection: errors.append("Q11:manifest-u0-projection")
        if any(value is None for value in manifests) or not (manifests[0] == manifests[1] == manifests[2]): errors.append("Q11:manifest-mismatch")
        raw_ok = _raw_file_binding(case_id, obs, refs, "transfer_archive", errors) and _raw_file_binding(case_id, obs, refs, "capture_script", errors)
        archive_ok = _archive_binding(case_id, obs, refs, manifests[0], errors, archive_projection)
        witness_times = [_time(obs.get(key)) for key in ("window_opened_at", "https_navigation_at", "title_observed_at", "quit_at")]
        timeline = [started, *witness_times, finished]
        nonce_ok = isinstance(nonce, str) and re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", nonce) is not None
        staged_ok = nonce_ok and staged == f"/Users/Shared/Helium-U1/{nonce}/Helium.app" and Path(staged).is_relative_to(Path("/Users/Shared/Helium-U1"))
        ok = raw_ok and archive_ok and obs.get("fresh_account_attestation") is True and staged_ok and manifests[0] is not None and manifests[0] == manifests[1] == manifests[2] and obs.get("launch_command") == launch and obs.get("launch_command_digest") == _command_digest(launch) and _is_int(obs.get("launch_rc")) and obs.get("launch_rc") == 0 and started is not None and finished is not None and started < finished and all(value is not None for value in witness_times) and timeline == sorted(set(timeline)) and all(obs.get(k) is True for k in ("window_opened", "title_observed", "https_navigation", "natural_exit"))
    elif case_id == "Q12":
        launch = ["open", "-W", "-n", obs.get("staged_app_path")]
        find = ["security", "find-generic-password", "-s", "Helium Storage Key", "-a", "Helium"]
        delete = ["security", "delete-generic-password", "-s", "Helium Storage Key", "-a", "Helium"]
        commands = [find, launch, find, launch, find, delete, find]
        timestamps = [_time(value) for value in obs.get("command_timestamps", [])]
        staged = obs.get("staged_app_path"); nonce = obs.get("run_nonce")
        manifests = [_manifest(refs.get(obs.get(key)), case_id, q0_binding.get("app_tree_sha256"), errors) for key in ("reference_manifest_ref", "pre_manifest_ref", "post_manifest_ref")]
        expected_projection = _u0_manifest_projection(q0_binding.get("_u0_manifest_path"), errors)
        actual_projection = [(entry.get("path"), entry.get("type"), entry.get("mode"), entry.get("bytes"), entry.get("sha256"), entry.get("target")) for entry in manifests[0].get("entries", [])] if manifests[0] else None
        if expected_projection is None or actual_projection != expected_projection: errors.append("Q12:manifest-u0-projection")
        if any(value is None for value in manifests) or not (manifests[0] == manifests[1] == manifests[2]): errors.append("Q12:manifest-mismatch")
        raw_ok = _raw_file_binding(case_id, obs, refs, "transfer_archive", errors) and _raw_file_binding(case_id, obs, refs, "capture_script", errors)
        archive_ok = _archive_binding(case_id, obs, refs, manifests[0], errors, archive_projection)
        spans = obs.get("open_spans", []); span_times = [(_time(span.get("started_at")), _time(span.get("exited_at"))) for span in spans] if isinstance(spans, list) else []
        spans_ok = len(span_times) == 2 and all(start is not None and exit_time is not None and start < exit_time for start, exit_time in span_times) and all(span.get("command") == launch and span.get("natural_exit") is True for span in spans)
        if len(timestamps) == 7 and len(span_times) == 2 and all(value is not None for value in timestamps):
            spans_ok = spans_ok and span_times[0][0] == timestamps[1] and span_times[0][1] < timestamps[2] and span_times[1][0] == timestamps[3] and span_times[1][1] < timestamps[4]
        nonce_ok = isinstance(nonce, str) and re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", nonce) is not None
        staged_ok = nonce_ok and staged == f"/Users/Shared/Helium-U1/{nonce}/Helium.app" and Path(staged).is_relative_to(Path("/Users/Shared/Helium-U1"))
        return_codes = obs.get("command_return_codes")
        ok = raw_ok and archive_ok and obs.get("fresh_account_attestation") is True and staged_ok and manifests[0] is not None and manifests[0] == manifests[1] == manifests[2] and obs.get("keychain_service") == "Helium Storage Key" and obs.get("keychain_account") == "Helium" and obs.get("commands") == commands and obs.get("command_digests") == [_command_digest(command) for command in commands] and isinstance(return_codes, list) and all(_is_int(value) for value in return_codes) and return_codes == [44, 0, 0, 0, 0, 0, 44] and len(timestamps) == 7 and all(value is not None for value in timestamps) and timestamps == sorted(timestamps) and len(set(timestamps)) == 7 and spans_ok and _truth(obs.get("lifecycle"))
    if not ok: errors.append(f"{case_id}:predicate-failed")


def _receipt_expected(case_id: str, case: dict[str, Any], refs: dict[str, Path], schema: str) -> dict[str, Any]:
    obs = case["observations"]
    values: dict[str, Any] = {**obs, "schema": schema, "case_id": case_id, "claim": case.get("claim"), "verdict": case.get("verdict"), "observed_at": case.get("observed_at")}
    derived = {
        "ui_install_receipt_sha256": digest(refs[obs["ui_install_receipt_ref"]]) if case_id == "Q4" else None,
        "uninstall_confirmation_receipt_sha256": digest(refs[obs["uninstall_confirmation_receipt_ref"]]) if case_id == "Q4" else None,
        "accessibility_receipt_sha256": digest(refs[obs["accessibility_receipt_ref"]]) if case_id == "Q8" else None,
        "reference_manifest_sha256": digest(refs[obs["reference_manifest_ref"]]) if case_id in {"Q11", "Q12"} else None,
        "pre_manifest_sha256": digest(refs[obs["pre_manifest_ref"]]) if case_id in {"Q11", "Q12"} else None,
        "post_manifest_sha256": digest(refs[obs["post_manifest_ref"]]) if case_id in {"Q11", "Q12"} else None,
    }
    values.update(derived)
    return {key: values[key] for key in case.get("_receipt_keys", [])}


def _archive_binding(case_id: str, obs: dict[str, Any], refs: dict[str, Path], reference: dict[str, Any] | None, errors: list[str], archive_projection: list[tuple[Any, ...]] | None) -> bool:
    archive_path = refs.get(obs.get("transfer_archive_ref"))
    transcript_path = refs.get(obs.get("extraction_transcript_ref"))
    if archive_path is None or transcript_path is None or reference is None:
        errors.append(f"{case_id}:archive-manifest-binding"); return False
    try:
        projection = [{key: entry.get(key) for key in ("path", "type", "mode", "bytes", "sha256", "target")} for entry in reference["entries"]]
        payload_projection = archive_projection
        if payload_projection is None:
            payload_projection = [tuple(entry.get(key) for key in ("path", "type", "mode", "bytes", "sha256", "target")) for entry in reference["entries"]]
        with archive_path.open("rb") as archive_stream, zipfile.ZipFile(archive_stream) as archive:
            if not _archive_payload_matches(archive, payload_projection):
                errors.append(f"{case_id}:archive-payload-binding"); return False
            manifest_info = archive.getinfo("u1-archive-manifest.json")
            if manifest_info.file_size > STRUCTURED_READ_LIMIT: raise ValueError
            with archive.open(manifest_info) as stream:
                member_bytes = stream.read(STRUCTURED_READ_LIMIT + 1)
            if len(member_bytes) > STRUCTURED_READ_LIMIT: raise ValueError
        archive_path.stat()
        archive_manifest = json.loads(member_bytes, object_pairs_hook=_object)
        expected_archive_manifest = {"schema": "dunton-helium-u1-archive-manifest/v1", "u0_app_tree_sha256": reference["u0_app_tree_sha256"], "entries": projection}
        if archive_manifest != expected_archive_manifest or hashlib.sha256(member_bytes).hexdigest() != obs.get("archive_entry_manifest_sha256"):
            raise ValueError
        expected_command = ["/usr/bin/ditto", "-x", "-k", str(archive_path), str(Path(obs["staged_app_path"]).parent)]
        reference_sha = digest(refs[obs["reference_manifest_ref"]]); pre_sha = digest(refs[obs["pre_manifest_ref"]])
        expected_transcript = {"schema": "dunton-helium-u1-extraction/v1", "archive_sha256": digest(archive_path), "archive_entry_manifest_sha256": obs["archive_entry_manifest_sha256"], "extraction_command_digest": _command_digest(expected_command), "reference_manifest_sha256": reference_sha, "extracted_manifest_sha256": pre_sha, "staged_app_path": obs["staged_app_path"], "result": "success"}
        transcript = _load(transcript_path, f"{case_id}:extraction-transcript-invalid", errors)
        if obs.get("extraction_command") != expected_command or obs.get("extraction_command_digest") != _command_digest(expected_command) or obs.get("extraction_transcript_sha256") != digest(transcript_path) or transcript != expected_transcript:
            errors.append(f"{case_id}:extraction-transcript-invalid"); return False
        return True
    except (KeyError, OSError, TypeError, ValueError, zipfile.BadZipFile, json.JSONDecodeError, DuplicateKey):
        errors.append(f"{case_id}:archive-manifest-binding"); return False


def _archive_payload_matches(archive: zipfile.ZipFile, projection: list[tuple[Any, ...]]) -> bool:
    infos = archive.infolist()
    names = [info.filename for info in infos]
    if len(names) != len(set(names)) or "u1-archive-manifest.json" not in names:
        return False
    expected: dict[str, tuple[Any, ...]] = {f"Helium.app/{row[0]}": row for row in projection}
    if not expected or len(expected) != len(projection):
        return False
    directories = {"Helium.app/"}
    for name in expected:
        parent = PurePosixPath(name).parent
        while str(parent) != ".":
            directories.add(f"{parent}/")
            parent = parent.parent
    allowed = set(expected) | directories | {"u1-archive-manifest.json"}
    for info in infos:
        name = info.filename
        path = PurePosixPath(name)
        if name.startswith("/") or "\\" in name or any(part in {"", ".", ".."} for part in path.parts):
            return False
        if name not in allowed:
            basename = path.name
            counterpart = str(path.with_name(basename[2:])) if basename.startswith("._") else ""
            if counterpart not in expected and f"{counterpart}/" not in directories:
                return False
            mode = info.external_attr >> 16
            with archive.open(info) as stream:
                if info.create_system != 3 or info.file_size > 16 * MIB or not stat.S_ISREG(mode) or not _appledouble_valid(stream, info.file_size):
                    return False
            continue
        if name == "u1-archive-manifest.json":
            continue
        mode = info.external_attr >> 16
        if info.create_system != 3:
            return False
        if name in directories:
            if not info.is_dir() or not stat.S_ISDIR(mode) or mode & 0o7777 != 0o700 or info.file_size != 0:
                return False
            continue
        _, kind, expected_mode, expected_bytes, expected_sha, target = expected[name]
        if mode & 0o7777 != int(expected_mode, 8):
            return False
        expected_size = expected_bytes if kind == "file" else len(target.encode("utf-8")) if isinstance(target, str) else None
        if not _is_int(expected_size) or info.file_size != expected_size:
            return False
        hasher = hashlib.sha256(); size = 0
        with archive.open(info) as stream:
            while chunk := stream.read(MIB):
                size += len(chunk); hasher.update(chunk)
        if kind == "file":
            if not stat.S_ISREG(mode) or size != expected_bytes or hasher.hexdigest() != expected_sha:
                return False
        elif kind == "symlink":
            if info.file_size > 4096:
                return False
            try:
                with archive.open(info) as stream:
                    actual_target = stream.read(4097).decode("utf-8")
            except UnicodeDecodeError:
                return False
            if not stat.S_ISLNK(mode) or actual_target != target:
                return False
        else:
            return False
    return set(names) >= set(expected) | directories | {"u1-archive-manifest.json"}


def _read_exact(stream: Any, size: int) -> bytes | None:
    chunks: list[bytes] = []
    remaining = size
    while remaining:
        chunk = stream.read(min(remaining, 64 * 1024))
        if not chunk:
            return None
        chunks.append(chunk); remaining -= len(chunk)
    return b"".join(chunks)


def _consume_exact(stream: Any, size: int) -> bool:
    remaining = size
    while remaining:
        chunk = stream.read(min(remaining, MIB))
        if not chunk:
            return False
        remaining -= len(chunk)
    return True


def _consume_zeros(stream: Any, size: int) -> bool:
    remaining = size
    while remaining:
        chunk = stream.read(min(remaining, 64 * 1024))
        if not chunk or any(chunk):
            return False
        remaining -= len(chunk)
    return True


def _appledouble_valid(stream: Any, member_size: int) -> bool:
    header = _read_exact(stream, 26)
    if header is None:
        return False
    magic, version = struct.unpack(">II", header[:8]); count = struct.unpack(">H", header[24:])[0]
    if magic != 0x00051607 or version != 0x00020000 or header[8:24] != b"Mac OS X        " or count != 2:
        return False
    table = _read_exact(stream, count * 12)
    if table is None:
        return False
    entries = [struct.unpack(">III", table[index:index + 12]) for index in range(0, len(table), 12)]
    if {entry_id for entry_id, _, _ in entries} != {2, 9}:
        return False
    cursor = 26 + len(table)
    for entry_id, offset, length in sorted(entries, key=lambda entry: (entry[1], entry[0])):
        if offset != cursor or length > member_size - offset:
            return False
        if entry_id == 9:
            if not _finder_info_valid(stream, length, member_size, offset):
                return False
        elif not _consume_exact(stream, length):
            return False
        cursor += length
    return cursor == member_size and stream.read(1) == b""


def _finder_info_valid(stream: Any, length: int, member_size: int, absolute_offset: int) -> bool:
    finder_info = _read_exact(stream, 32)
    if finder_info is None or length < 32:
        return False
    if length == 32:
        return True
    alignment = (4 - (absolute_offset + 32) % 4) % 4
    if not _consume_zeros(stream, alignment):
        return False
    header = _read_exact(stream, 36)
    if header is None or header[:4] != b"ATTR":
        return False
    debug_tag, total_size, data_start, data_length = struct.unpack(">IIII", header[4:20])
    flags, count = struct.unpack(">HH", header[32:36])
    if debug_tag != 0 or total_size != member_size or header[20:32] != b"\0" * 12 or flags != 0 or not 1 <= count <= 1024:
        return False
    consumed = 68 + alignment
    attributes: list[tuple[int, int]] = []
    names: set[str] = set()
    for _ in range(count):
        descriptor = _read_exact(stream, 11)
        if descriptor is None:
            return False
        offset, attr_length, attr_flags, name_length = struct.unpack(">IIHB", descriptor)
        name_bytes = _read_exact(stream, name_length)
        if name_bytes is None or name_length < 2 or not name_bytes.endswith(b"\0") or attr_flags != 0:
            return False
        try:
            name = name_bytes[:-1].decode("utf-8")
        except UnicodeDecodeError:
            return False
        if not re.fullmatch(r"[A-Za-z0-9_.:-]+", name) or name in names:
            return False
        names.add(name); attributes.append((offset, attr_length)); consumed += 11 + name_length
    absolute_consumed = absolute_offset + consumed
    if data_start < absolute_consumed or data_start > absolute_offset + length:
        return False
    if not _consume_zeros(stream, data_start - absolute_consumed):
        return False
    cursor = data_start
    total_payload = 0
    for offset, attr_length in sorted(attributes):
        if offset != cursor or attr_length > member_size - offset or not _consume_exact(stream, attr_length):
            return False
        cursor += attr_length; total_payload += attr_length
    return total_payload == data_length and cursor == absolute_offset + length


def _signature(case_id: str, case: dict[str, Any], refs: dict[str, Path], contract: dict[str, Any], errors: list[str],
               public_key_path: Path | None = None, allowed_signers_path: Path | None = None) -> None:
    obs = case["observations"]
    policy = contract.get("signing_policy")
    if not isinstance(policy, dict) or set(policy) != {"public_key", "fingerprint", "identity", "namespace"} or not all(isinstance(policy.get(key), str) and policy[key] for key in policy):
        errors.append(f"{case_id}:signing-policy")
        return
    trusted_allowed_signers: Path | None = None
    try:
        if not SSH_KEYGEN.is_file(): raise OSError("trusted ssh-keygen missing")
        if public_key_path is not None or allowed_signers_path is not None:
            if public_key_path is None or allowed_signers_path is None: raise ValueError("incomplete founder authority")
            trusted_public_key, trusted_allowed_signers = _founder_authority(policy, public_key_path, allowed_signers_path)
            result = subprocess.run([str(SSH_KEYGEN), "-lf", str(trusted_public_key), "-E", "sha256"], check=True, capture_output=True, text=True, timeout=SSH_TIMEOUT_SECONDS)
        else:
            with tempfile.NamedTemporaryFile("w", encoding="utf-8") as public_key_file:
                public_key_file.write(policy["public_key"] + "\n"); public_key_file.flush()
                result = subprocess.run([str(SSH_KEYGEN), "-lf", public_key_file.name, "-E", "sha256"], check=True, capture_output=True, text=True, timeout=SSH_TIMEOUT_SECONDS)
        fields = result.stdout.split()
        if len(fields) < 2 or result.stderr: raise ValueError("abnormal ssh-keygen output")
        actual_fingerprint = fields[1]
    except (OSError, subprocess.SubprocessError, IndexError, ValueError): errors.append(f"{case_id}:signing-key-invalid"); return
    if actual_fingerprint != policy["fingerprint"] or obs.get("signer_fingerprint") != policy["fingerprint"]: errors.append(f"{case_id}:signer-fingerprint")
    if obs.get("signer_identity") != policy["identity"]: errors.append(f"{case_id}:signer-identity")
    if obs.get("signature_namespace") != policy["namespace"]: errors.append(f"{case_id}:signature-namespace")
    receipt, signature = refs.get(obs.get("receipt_ref")), refs.get(obs.get("signature_ref"))
    if receipt is None or signature is None: errors.append(f"{case_id}:signature-reference"); return
    try:
        if digest(receipt) != obs.get("receipt_sha256"): errors.append(f"{case_id}:receipt-sha256")
        data = _load(receipt, f"{case_id}:receipt-malformed", errors)
        receipt_case = {**case, "_receipt_keys": contract.get("receipt_keys", [])}
        expected = _receipt_expected(case_id, receipt_case, refs, contract.get("receipt_schema", ""))
        receipt_keys = contract.get("receipt_keys")
        if not isinstance(receipt_keys, list) or set(receipt_keys) != set(expected):
            errors.append(f"{case_id}:receipt-contract-invalid")
            receipt_keys = list(expected)
        _unknown(data, set(receipt_keys), f"{case_id}:receipt", errors)
        _nested_allowlists(data, contract.get("receipt_nested_object_keys", {}), f"{case_id}:receipt", errors)
        if data != expected: errors.append(f"{case_id}:receipt-binding")
        with tempfile.NamedTemporaryFile("w", encoding="utf-8") as fallback_allowed_signers, tempfile.NamedTemporaryFile("wb") as signature_file:
            fallback_allowed_signers.write(f'{policy["identity"]} {policy["public_key"]}\n'); fallback_allowed_signers.flush()
            allowed_signers_name = str(trusted_allowed_signers) if trusted_allowed_signers is not None else fallback_allowed_signers.name
            with signature.open("rb") as signature_stream:
                signature_size = 0
                while chunk := signature_stream.read(MIB):
                    signature_size += len(chunk)
                    if signature_size > MIB: raise ValueError("signature too large")
                    signature_file.write(chunk)
            signature_file.flush(); signature.stat()
            with receipt.open("rb") as stream:
                result = subprocess.run([str(SSH_KEYGEN), "-Y", "verify", "-f", allowed_signers_name, "-I", policy["identity"], "-n", policy["namespace"], "-s", signature_file.name], stdin=stream, capture_output=True, timeout=SSH_TIMEOUT_SECONDS)
            receipt.stat()
        verified = result.returncode == 0
        if not verified: errors.append(f"{case_id}:signature-invalid")
    except (KeyError, OSError, TypeError, ValueError, subprocess.SubprocessError): errors.append(f"{case_id}:signature-invalid")


def _validate(run_root: Path, inputs: _ValidationInputs,
              policy: _ValidationPolicy = _FINAL_POLICY) -> dict[str, object]:
    errors: list[str] = []
    run_root = Path(run_root)
    matrix_path = inputs.matrix_path
    q0_binding = _u0_binding(inputs.u0_run_path, inputs.u0_source_inventory_path, inputs.u0_retained_artifacts_path, errors)
    packet_path = run_root / "run-01.json"
    matrix = _load(matrix_path, "matrix.json:malformed", errors)
    packet = _load(packet_path, "run-01.json:malformed", errors)
    if not packet_path.is_file(): return {"verdict": "NO-GO", "blockers": sorted(set(errors))}
    if not isinstance(matrix, dict):
        errors.append("matrix:object-required"); matrix = {}
    if not isinstance(packet, dict):
        errors.append("run:object-required"); packet = {}
    if _unknown(matrix, {"schema", "required_cases", "allowed_modes", "allowed_claims", "case_contracts"}, "matrix", errors): pass
    canonical_path = inputs.canonical_matrix_path
    canonical = _load(canonical_path, "canonical-matrix.json:malformed", errors)
    _recursive_matrix_keys(matrix, canonical, "matrix", errors)
    for field in ("allowed_modes", "allowed_claims", "case_contracts"):
        _unknown(matrix.get(field), set(CASES), f"matrix:{field}", errors)
    if isinstance(matrix.get("case_contracts"), dict) and isinstance(canonical.get("case_contracts"), dict):
        for case_id in CASES:
            contract = matrix["case_contracts"].get(case_id)
            expected = canonical["case_contracts"].get(case_id)
            if isinstance(expected, dict):
                _unknown(contract, set(expected), f"matrix:case-contracts.{case_id}", errors)
                if isinstance(contract, dict) and "nested_object_keys" in expected:
                    nested = contract.get("nested_object_keys")
                    _unknown(nested, set(expected["nested_object_keys"]), f"matrix:case-contracts.{case_id}.nested-object-keys", errors)
    if matrix != canonical: errors.append("matrix:contract")
    if matrix.get("schema") != "dunton-helium-u1-matrix/v1": errors.append("matrix:schema")
    if matrix.get("required_cases") != list(CASES): errors.append("matrix:required-cases")
    try:
        if packet.get("matrix_sha256") != digest(matrix_path): errors.append("run-01.json:matrix-sha256")
    except OSError: errors.append("matrix.json:missing")
    _unknown(packet, {"schema", "matrix_sha256", "external_run_root", "cases"}, "run", errors)
    if packet.get("schema") != "dunton-helium-u1-run/v1": errors.append("run:schema")
    external: Path | None = None
    try:
        external_value = packet.get("external_run_root", "")
        if not _canonical_absolute(external_value): raise ValueError
        lexical = Path(external_value)
        if _symlink_component(lexical): raise ValueError
        external = lexical.resolve(strict=True)
        repo = inputs.repository_root.resolve(strict=True)
        if external == repo or external.is_relative_to(repo): errors.append("run:external-root-inside-repository")
    except (OSError, ValueError, TypeError): errors.append("run:external-root-invalid")
    cases = packet.get("cases")
    if not isinstance(cases, dict): cases = {}; errors.append("run:cases-object-required")
    if set(cases) != set(CASES): errors.append("run:case-set")
    times: dict[str, datetime] = {}; resources: dict[tuple[str, Any], str] = {}; cleanup_resources: dict[tuple[str, Any], str] = {}; tuples: set[tuple[str, int, str]] = set()
    def register_resource(case_id: str, owner: str, kind: str, value: Any) -> None:
        if kind in {"profile_path", "evidence_dir", "fixture_state"} and not _canonical_absolute(value):
            errors.append(f"{case_id}:resource-path-noncanonical:{kind}"); return
        marker = (kind, value); previous = resources.get(marker)
        allowed = kind == "profile_path" and previous == "Q3:A1" and owner == "Q3:A2"
        if previous is not None and not allowed: errors.append(f"{case_id}:resource-reused:{kind}")
        resources[marker] = owner
    allowed_modes = matrix.get("allowed_modes") if isinstance(matrix.get("allowed_modes"), dict) else {}
    allowed_claims = matrix.get("allowed_claims") if isinstance(matrix.get("allowed_claims"), dict) else {}
    case_contracts = matrix.get("case_contracts") if isinstance(matrix.get("case_contracts"), dict) else {}
    for case_id in CASES:
        case = cases.get(case_id)
        if not isinstance(case, dict): continue
        authority_blocker = (policy.automated_blockers or {}).get(case_id)
        automated_blocked = authority_blocker is not None
        _unknown(case, CASE_KEYS, case_id, errors)
        if case.get("schema") != "dunton-helium-u1-case/v1": errors.append(f"{case_id}:schema")
        if case.get("mode") not in allowed_modes.get(case_id, []): errors.append(f"{case_id}:mode")
        if case.get("claim") not in allowed_claims.get(case_id, []): errors.append(f"{case_id}:claim")
        if case.get("verdict") not in {"PASS", "FAIL", "BLOCKED"}: errors.append(f"{case_id}:verdict-invalid")
        elif automated_blocked:
            if case.get("verdict") != "BLOCKED": errors.append(f"{case_id}:automated-projection")
            else: errors.append(authority_blocker)
        elif case.get("verdict") != "PASS": errors.append(f"{case_id}:verdict-{str(case.get('verdict')).lower()}")
        parsed = _time(case.get("observed_at"));
        if parsed is None: errors.append(f"{case_id}:observed-at")
        else: times[case_id] = parsed
        contract = case_contracts.get(case_id, {})
        if not isinstance(contract, dict): contract = {}
        obs = case.get("observations")
        if not isinstance(obs, dict): obs = {}; errors.append(f"{case_id}:observations-object-required")
        _unknown(obs, set(contract.get("observation_keys", [])), f"{case_id}:observations", errors)
        if not automated_blocked:
            _nested_allowlists(obs, contract.get("nested_object_keys", {}), f"{case_id}:observations", errors)
        cleanup = case.get("cleanup"); _unknown(cleanup, CLEANUP_KEYS, f"{case_id}:cleanup", errors)
        if isinstance(cleanup, dict):
            if not all(cleanup.get(k) is True for k in ("profile_removed", "fixture_state_removed", "process_absent", "listener_absent", "evidence_preserved")): errors.append(f"{case_id}:cleanup-failed")
            if cleanup.get("profile_path") is not None and not _canonical_absolute(cleanup["profile_path"]): errors.append(f"{case_id}:cleanup-profile-path")
            if cleanup.get("process_id") is not None and (not _is_int(cleanup["process_id"]) or cleanup["process_id"] <= 0): errors.append(f"{case_id}:cleanup-process-id")
            if cleanup.get("port") is not None and (not _is_int(cleanup["port"]) or not 0 < cleanup["port"] < 65536): errors.append(f"{case_id}:cleanup-port")
            if not _canonical_absolute(cleanup.get("evidence_dir")): errors.append(f"{case_id}:cleanup-evidence-dir")
            for key in ("profile_path", "process_id", "port", "evidence_dir"):
                value = cleanup.get(key)
                if value is not None:
                    marker = (key, value); previous = cleanup_resources.get(marker)
                    if previous is not None and previous != case_id: errors.append(f"{case_id}:resource-reused:{key}")
                    cleanup_resources[marker] = case_id
        if automated_blocked:
            expected_observations = {key: None for key in contract.get("observation_keys", [])}
            expected_evidence_dir = str(run_root / "raw" / f"q{int(case_id[1:]):02d}")
            if case_id == "Q4":
                try:
                    identifiers_valid = (isinstance(cleanup, dict)
                                         and derive_u1.strict_equal(cleanup, _q4_lifecycle_projection(run_root)))
                except (KeyError, OSError, TypeError, ValueError, json.JSONDecodeError):
                    identifiers_valid = False
            else:
                identifiers_valid = isinstance(cleanup, dict) and all(
                    cleanup.get(key) is None for key in ("profile_path", "process_id", "port")
                )
            if (obs != expected_observations or case.get("raw_refs") != []
                    or not isinstance(cleanup, dict)
                    or not identifiers_valid
                    or not all(cleanup.get(key) is True for key in (
                        "profile_removed", "fixture_state_removed", "process_absent",
                        "listener_absent", "evidence_preserved"))
                    or cleanup.get("evidence_dir") != expected_evidence_dir):
                errors.append(f"{case_id}:automated-projection")
        refs_by_path: dict[str, Path] = {}
        actual_raw_paths: set[str] = set()
        allowed_raw_paths = set(contract.get("raw_paths", [])) if isinstance(contract.get("raw_paths"), list) else set()
        raw_refs = case.get("raw_refs")
        if not isinstance(raw_refs, list): raw_refs = []; errors.append(f"{case_id}:raw-refs-list-required")
        for ref in raw_refs:
            item = _raw_ref(ref, case_id, external, errors)
            if item:
                identity = item[:3]
                if identity in tuples: errors.append(f"{case_id}:raw-ref-reused")
                tuples.add(identity); refs_by_path[item[0]] = item[3]
                try:
                    relative = Path(item[0]).relative_to(external).as_posix() if external else ""
                    actual_raw_paths.add(relative)
                    if relative not in allowed_raw_paths: errors.append(f"{case_id}:raw-ref:path-not-allowed")
                except (OSError, ValueError):
                    pass
        if not automated_blocked:
            declared: set[str] = set()
            for field in contract.get("raw_ref_fields", []):
                values = _declared_ref_values(obs, field)
                if not values or not all(isinstance(item, str) for item in values):
                    errors.append(f"{case_id}:raw-ref-field:{field}")
                declared.update(item for item in values if isinstance(item, str))
            if not declared.issubset(set(refs_by_path)) or actual_raw_paths != allowed_raw_paths: errors.append(f"{case_id}:raw-ref-set")
            try:
                _semantics(case_id, obs, refs_by_path, errors, q0_binding, contract, inputs.archive_projection,
                           cleanup if isinstance(cleanup, dict) else {})
            except (TypeError, ValueError, AttributeError, OSError):
                errors.append(f"{case_id}:predicate-failed")
        try:
            lifecycle_rows: list[tuple[str, dict[str, Any]]] = []
            if case_id == "Q1": lifecycle_rows = [("Q1", _load(_raw_named(refs_by_path, "/raw/q01/measurements.json"), "Q1:measurement-invalid", errors)["lifecycle"])]
            elif case_id == "Q2": lifecycle_rows = [("Q2", _load(_raw_named(refs_by_path, "/raw/q02/result.json"), "Q2:receipt-invalid", errors)["lifecycle"])]
            elif case_id == "Q3": lifecycle_rows = [(f"Q3:{label}", _load(_raw_named(refs_by_path, f"/raw/q03/state-{index}.json"), "Q3:receipt-invalid", errors)) for index, label in enumerate(("A1", "A2", "B1"))]
            for owner, lifecycle in lifecycle_rows:
                register_resource(case_id, owner, "profile_path", lifecycle["profile_path"]); register_resource(case_id, owner, "evidence_dir", lifecycle["raw_dir"])
                register_resource(case_id, owner, "pid", lifecycle["browser_pid"]); register_resource(case_id, owner, "pgid", lifecycle["browser_process_group"])
                register_resource(case_id, owner, "port", lifecycle["browser_port"])
                register_resource(case_id, owner, "pid", lifecycle["fixture_pid"]); register_resource(case_id, owner, "pgid", lifecycle["fixture_process_group"]); register_resource(case_id, owner, "port", lifecycle["fixture_port"])
                if case_id in {"Q1", "Q3"}: register_resource(case_id, owner, "fixture_state", lifecycle["fixture_state_ref"])
        except (KeyError, TypeError, ValueError, OSError): errors.append(f"{case_id}:resource-receipt-invalid")
        if contract.get("signed_receipt") and not automated_blocked:
            _signature(case_id, case, refs_by_path, contract, errors,
                       inputs.founder_public_key_path, inputs.founder_allowed_signers_path)
    q11_case, q12_case = cases.get("Q11"), cases.get("Q12")
    q11 = q11_case.get("observations", {}) if isinstance(q11_case, dict) else {}
    q12 = q12_case.get("observations", {}) if isinstance(q12_case, dict) else {}
    native_shared = ("run_nonce", "transfer_archive_bytes", "transfer_archive_sha256", "capture_script_bytes", "capture_script_sha256", "staged_app_path")
    if policy.automated_blockers is None and (not isinstance(q11, dict) or not isinstance(q12, dict) or any(q11.get(key) != q12.get(key) for key in native_shared)):
        errors.append("native:transfer-binding-mismatch")
    elif policy.automated_blockers is None:
        try:
            q11_manifest = next(ref for ref in q11_case["raw_refs"] if isinstance(ref, dict) and ref.get("absolute_path") == q11.get("reference_manifest_ref"))
            q12_manifest = next(ref for ref in q12_case["raw_refs"] if isinstance(ref, dict) and ref.get("absolute_path") == q12.get("reference_manifest_ref"))
            if q11_manifest.get("sha256") != q12_manifest.get("sha256"): errors.append("native:transfer-binding-mismatch")
        except (KeyError, OSError, StopIteration, TypeError):
            errors.append("native:transfer-binding-mismatch")
    if policy.automated_blockers is None:
        try:
            q8_case = cases["Q8"]; q8_observations = q8_case["observations"]
            q8_ref = next(ref for ref in q8_case["raw_refs"] if isinstance(ref, dict)
                          and ref.get("absolute_path") == q8_observations.get("accessibility_receipt_ref"))
            q8_machine = _load(Path(q8_ref["absolute_path"]), "Q8:accessibility-evidence-invalid", errors)
            expected_stage = q11.get("staged_app_path")
            q0_binding_values = cases["Q0"]["observations"]
            if (not isinstance(q8_machine, dict) or q8_machine.get("run_nonce") != q11.get("run_nonce")
                    or q8_machine.get("run_nonce") != q12.get("run_nonce")
                    or q8_machine.get("launch_argv") != ["/usr/bin/open", "-W", "-n", expected_stage]
                    or q8_machine.get("candidate_app_sha256") != q0_binding_values.get("app_sha256")
                    or q8_machine.get("candidate_executable_sha256") != q0_binding_values.get("executable_sha256")
                    or q8_machine.get("capture_script_sha256") != q11.get("capture_script_sha256")
                    or q8_machine.get("capture_script_sha256") != q12.get("capture_script_sha256")):
                errors.append("native:cross-case-binding-mismatch")
        except (KeyError, OSError, StopIteration, TypeError, ValueError):
            errors.append("native:cross-case-binding-mismatch")
    q0 = times.get("Q0"); current = inputs.now
    if q0 is None or current - q0 > timedelta(hours=24) or current < q0: errors.append("Q0:freshness")
    q0_observations = cases.get("Q0", {}).get("observations", {}) if isinstance(cases.get("Q0"), dict) else {}
    freshness_checked = _time(q0_observations.get("freshness_checked_at")) if isinstance(q0_observations, dict) else None
    if freshness_checked is None or freshness_checked != q0 or current - freshness_checked > timedelta(hours=24) or current < freshness_checked:
        errors.append("Q0:freshness-checked-at")
    if q0 is not None and any(case_id not in times or times[case_id] <= q0 for case_id in CASES[1:]): errors.append("Q0:ordering")
    _secret_scan(packet, tuple(), errors)
    _raw_shape_scan(packet, tuple(), errors)
    blockers = sorted(set(errors))
    return {"verdict": "NO-GO" if blockers else "GO", "blockers": blockers}


def _default_validation_inputs() -> _ValidationInputs:
    canonical_matrix_path = Path(__file__).with_name("matrix.json")
    evidence_root = Path(__file__).parent.parent
    return _ValidationInputs(
        matrix_path=canonical_matrix_path,
        canonical_matrix_path=canonical_matrix_path,
        u0_run_path=evidence_root / "runs" / "run-01.json",
        u0_source_inventory_path=evidence_root / "source-inventory.json",
        u0_retained_artifacts_path=evidence_root / "retained-artifacts.json",
        repository_root=Path(__file__).parents[7],
        now=datetime.now(timezone.utc),
        founder_public_key_path=Path(__file__).with_name("founder-signing-key.pub"),
        founder_allowed_signers_path=Path(__file__).with_name("founder-allowed-signers"),
    )


def validate(run_root: Path) -> dict[str, object]:
    return _validate(run_root, _default_validation_inputs(), _FINAL_POLICY)


def validate_automated_packet(run_root: Path) -> dict[str, object]:
    """Validate the published intermediate packet through the common fail-closed path."""
    return _validate(run_root, _default_validation_inputs(), _AUTOMATED_POLICY)


def validate_unsigned_q4_capture(observations: dict[str, Any], refs: dict[str, Path],
                                 cleanup: dict[str, Any]) -> bool:
    """Re-derive an unsigned Q4 machine receipt without granting signature authority."""
    errors: list[str] = []
    try:
        contract = _load(Path(__file__).with_name("matrix.json"), "matrix.json:malformed", errors)["case_contracts"]["Q4"]
        _semantics("Q4", observations, refs, errors, {}, contract, None, cleanup)
    except (KeyError, OSError, TypeError, ValueError, AttributeError):
        return False
    return not errors


def main() -> int:
    parser = argparse.ArgumentParser(); parser.add_argument("run_root", type=Path); args = parser.parse_args()
    result = validate(args.run_root); print(json.dumps(result, indent=2, sort_keys=True)); return 0 if result["verdict"] == "GO" else 1


if __name__ == "__main__": raise SystemExit(main())
