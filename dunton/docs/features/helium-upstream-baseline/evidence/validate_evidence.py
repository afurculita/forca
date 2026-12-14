#!/usr/bin/env python3
"""Validate the bounded Helium U0 evidence package.

Only portable manifest *entries* use relative paths.  Retained artifact storage
locations deliberately remain absolute local custody records.
"""
from __future__ import annotations

import argparse
from datetime import datetime
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import stat
import struct
import subprocess
import sys

RECORDS = (
    "source-inventory.json", "inherited-ledger.json", "retained-artifacts.json",
    "build-procedure.md", "validate_evidence.py", "test_validate_evidence.py",
    "run-02-operator-packet.md", "run-02-operator-capture.sh", "run-02-custody-seal.py",
    "runs/run-01.json", "runs/run-01-identity.json", "runs/run-01-identity-attestation.md", "runs/run-02.json", "audits/run-01-bundle-fetch-audit.json",
)
AUDIT_RECORD = "audits/run-01-bundle-fetch-audit.json"
CORE = "971d367d47ef82b3b6e3a4454aaf67e82c3e5f03"
PACKAGING = "88cfff0878eaf8891dd1c64f3c0db48778f7a25e"
OFFICIAL_REPOSITORIES = {
    "core": "https://github.com/imputnet/helium.git",
    "packaging": "https://github.com/imputnet/helium-macos.git",
}
APPROVED_CANDIDATE = {
    "core_tag": "0.16.2",
    "core_commit": "b0cbc001d3798950f1eef654bd0e747c18fd6f43",
    "core_tree": "507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf",
    "packaging_commit": "e03ee6d666be4a82e37d91b431df7bddf615839e",
    "packaging_tree": "143f06008938ed6faba6f039c8e6e1878240025a",
    "packaging_ref": "refs/heads/main",
    "packaging_message": "update: helium 0.16.2.1",
    "packaging_version_hint": "0.16.2.1",
}
APP_SHA256 = "0585db142494b72d052d223095a58be90268b0c51322e04e650ded45f6d9108e"
BUNDLE_SHA256 = "3ed834488fbce9597c74281299de0de24b1b42bddf84c63ca2c16e93a071be3c"
DMG_SHA256 = "42beb559aadd058e3f27941ba65a39c1bb072bff40ceb69d641800eeab9729ea"
OFFICIAL_BUILD_LOG_SHA256 = "1348b3cbbe9345a76ca8496f7c3174cb629acac34fffa37e1abeda0f80d687df"
RETENTION_ENTRY_IDS = frozenset({
    "independent-retention:clang-llvmorg-23-init-19482-g53d18800-1.tar.xz", "independent-retention:clang-tidy-llvmorg-23-init-19482-g53d18800-1.tar.xz", "independent-retention:libclang-llvmorg-23-init-19482-g53d18800-1.tar.xz", "independent-retention:llvmobjdump-llvmorg-23-init-19482-g53d18800-1.tar.xz", "independent-retention:node-v24.12.0-darwin-arm64.tar.gz", "independent-retention:node-v24.12.0-darwin-x64.tar.gz", "independent-retention:node-v24.12.0-linux-x64.tar.gz", "independent-retention:node-v24.12.0-win-x64.exe", "independent-retention:nonfree-search-engines-data-202607242007.tar.gz", "independent-retention:onboarding-page-202607301504.tar.gz", "independent-retention:pgo-generation-1786976924523275.decoded.profdata", "independent-retention:pgo-generation-1786976924523275.profdata", "independent-retention:rust-toolchain-b998449636a48e2c4a362809085b600a0174e1f2-2-llvmorg-23-init-19482-g53d18800.tar.xz", "independent-retention:sparkle-v2.9.2.tar.gz", "independent-retention:ublock-origin-1.73.0.zip", "independent-retention:v8-meta.json", "independent-retention:v8-x64-rl.profile", "independent-retention:v8-x64.profile", "independent-retention:v8-x86-rl.profile", "independent-retention:v8-x86.profile", "independent-retention:dawn-go.cipd", "independent-retention:siso.cipd",
})
BUILD_CONSUMED_RETENTION_MAPPING = {
    "cipd:build/siso/mac-arm64@git_revision:7ea15ed68d4aa12fc4aaa50f5446e8549e8f1ce0": "independent-retention:siso.cipd",
    "cipd:infra/3pp/tools/go/mac-arm64@version:3@1.25.0": "independent-retention:dawn-go.cipd",
    "download:chromium-pgo:decoded": "independent-retention:pgo-generation-1786976924523275.decoded.profdata",
    "download:chromium-pgo:gcs-generation-1786976924523275": "independent-retention:pgo-generation-1786976924523275.profdata",
    "download:helium-core:onboarding": "independent-retention:onboarding-page-202607301504.tar.gz",
    "download:helium-core:search_engines_data": "independent-retention:nonfree-search-engines-data-202607242007.tar.gz",
    "download:helium-core:ublock_origin": "independent-retention:ublock-origin-1.73.0.zip",
    "download:helium-macos:sparkle": "independent-retention:sparkle-v2.9.2.tar.gz",
    "download:node:v24.12.0:darwin-arm64": "independent-retention:node-v24.12.0-darwin-arm64.tar.gz",
    "download:node:v24.12.0:darwin-x64": "independent-retention:node-v24.12.0-darwin-x64.tar.gz",
    "download:node:v24.12.0:linux-x64": "independent-retention:node-v24.12.0-linux-x64.tar.gz",
    "download:node:v24.12.0:win-x64": "independent-retention:node-v24.12.0-win-x64.exe",
    "download:v8-builtins-pgo:15.1.206.21:meta.json": "independent-retention:v8-meta.json",
    "download:v8-builtins-pgo:15.1.206.21:x64-rl.profile": "independent-retention:v8-x64-rl.profile",
    "download:v8-builtins-pgo:15.1.206.21:x64.profile": "independent-retention:v8-x64.profile",
    "download:v8-builtins-pgo:15.1.206.21:x86-rl.profile": "independent-retention:v8-x86-rl.profile",
    "download:v8-builtins-pgo:15.1.206.21:x86.profile": "independent-retention:v8-x86.profile",
    "toolchain:clang-tidy:Mac_arm64:llvmorg-23-init-19482-g53d18800-1": "independent-retention:clang-tidy-llvmorg-23-init-19482-g53d18800-1.tar.xz",
    "toolchain:clang:Mac_arm64:llvmorg-23-init-19482-g53d18800-1": "independent-retention:clang-llvmorg-23-init-19482-g53d18800-1.tar.xz",
    "toolchain:libclang:Mac_arm64:llvmorg-23-init-19482-g53d18800-1": "independent-retention:libclang-llvmorg-23-init-19482-g53d18800-1.tar.xz",
    "toolchain:llvmobjdump:Mac_arm64:llvmorg-23-init-19482-g53d18800-1": "independent-retention:llvmobjdump-llvmorg-23-init-19482-g53d18800-1.tar.xz",
    "toolchain:rust:Mac_arm64:b998449636a48e2c4a362809085b600a0174e1f2-2-llvmorg-23-init-19482-g53d18800": "independent-retention:rust-toolchain-b998449636a48e2c4a362809085b600a0174e1f2-2-llvmorg-23-init-19482-g53d18800.tar.xz",
}
EXPECTED_SCHEMA_VERSIONS = {
    "source-inventory.json": 1,
    "inherited-ledger.json": 1,
    "retained-artifacts.json": 1,
    "runs/run-01.json": 1,
    "runs/run-01-identity.json": 1,
    "runs/run-02.json": 1,
    AUDIT_RECORD: 1,
}
RUN_ONE_IDENTITY_NOT_CAPTURED = {
    "schema_version": 1,
    "record_id": "run-01-canonical-identity",
    "run_id": "run-01",
    "status": "not-captured",
}
UNKNOWN_CATEGORIES = {
    "patch-provenance", "licence-and-corresponding-source", "endpoint-semantics",
}
UNKNOWN_IDS = {
    "unknown:57008f4a8dd84fdbfc54630db21e8dffd4a1f2f710aa8d4a41a6aa686b416bac",
    "unknown:eea5b86b51929046b9a646850d972a90f867d457b77f880c47569e8e332b3a4c",
    "unknown:f002e0cb1783aaeae1c081c108600a2f19bc41bc81210fa208604df2f08a6eda",
}
UNKNOWN_CONTRACT = {
    "unknown:57008f4a8dd84fdbfc54630db21e8dffd4a1f2f710aa8d4a41a6aa686b416bac": ("patch-provenance", "release-blocking"),
    "unknown:eea5b86b51929046b9a646850d972a90f867d457b77f880c47569e8e332b3a4c": ("licence-and-corresponding-source", "release-blocking"),
    "unknown:f002e0cb1783aaeae1c081c108600a2f19bc41bc81210fa208604df2f08a6eda": ("endpoint-semantics", "release-blocking"),
}
ALLOWED_DISPOSITIONS = {"retain", "replace", "disable", "release-blocking"}
BASELINE_UNKNOWN_CATEGORIES: set[str] = set()
DISTRIBUTION_UNKNOWN_CATEGORIES = {"patch-provenance", "licence-and-corresponding-source", "endpoint-semantics"}
CURRENT_UNRESOLVED_INPUTS: list[object] = []
CONSISTENCY_SEALS = {
    "runs/run-01.json": ("run-01:consistency-seal-mismatch", "7bb6e547890232d31ba5de2465986ba09769119bdf183458e95c8ae5780339d6"),
    "source-inventory.json": ("source:consistency-seal-mismatch", "3d0bbe0d248a4a7496f343ef4c0367404c88d57760a0d785aaf5147a7f1b7ca6"),
    "inherited-ledger.json": ("ledger:consistency-seal-mismatch", "fe1e88ec952a6a9e9483b6c6b6e0077a8418a204fe84133ba592e65c5236ff89"),
}
SMOKE_SPECS = (
    ("official-smoke-attempt-04-title", "smoke-title", "f77cf74cf51b43a98bcce8a86a857bc8b5c83264c9881df3faf7a319a9e02c3e", 984),
    ("official-smoke-attempt-04-two-tabs", "smoke-two-tabs", "5585af6a4374436a6651b11386f64d5f11b521c7ce25ca4efb43f94f6d106001", 1432),
    ("official-smoke-attempt-04-close-second", "smoke-close-second-tab", "f7d37b3f68fff769cc78d081bae820f6c882137e351c16f507791a0d8ad05149", 17),
    ("official-smoke-attempt-04-final-tab", "smoke-final-tab", "f77cf74cf51b43a98bcce8a86a857bc8b5c83264c9881df3faf7a319a9e02c3e", 984),
    ("official-smoke-attempt-04-browser-close", "smoke-browser-close-ack", "d5ec256b4043e205b62c593baa88ff383eebd1eab22bde818061dae44ca9d3a5", 32),
    ("official-smoke-attempt-04-cleanup", "smoke-cleanup-status", "bde294368bfed77c2cddf8cec271d398aee9cdbab3b26e1059281bd33adb0120", 12),
    ("official-smoke-attempt-04-crash-reports", "smoke-crash-report-scan", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", 0),
    ("official-smoke-attempt-04-fatal-log-scan", "smoke-fatal-log-scan", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", 0),
    ("official-smoke-attempt-04-post-close-process", "smoke-post-close-process", "f10c7d484d06e35ba9bc91f6a4c8aac510105c3a21fe589370478b15758e1bbd", 31),
    ("official-smoke-attempt-04-post-close-listener", "smoke-post-close-listener", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", 0),
    ("official-smoke-attempt-04-post-close-state", "smoke-post-close-state", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", 0),
)
_RETENTION_DIGEST_CACHE: dict[Path, tuple[int, int, int, int, str]] = {}


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _sha1(value: object) -> bool:
    return isinstance(value, str) and re.fullmatch(r"[0-9a-f]{40}", value) is not None


def _captured_at(value: object) -> bool:
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z", value):
        return False
    try:
        datetime.fromisoformat(value[:-1] + "+00:00")
    except ValueError:
        return False
    return True


def source_authority_errors(authority: object) -> list[str]:
    """Validate the immutable source pair captured by Task 2, without I/O."""
    if not isinstance(authority, dict) or set(authority) != {"core", "packaging", "packaging_core_gitlink"}:
        return ["authority:shape"]
    errors: list[str] = []
    expected_kinds = {"core": "release-tag", "packaging": "exact-commit"}
    for role, expected_kind in expected_kinds.items():
        record = authority.get(role)
        common = {"kind", "repository", "commit", "tree", "observed_ref", "observed_ref_commit", "captured_at", "commit_message"}
        expected_keys = common | ({"release_tag"} if expected_kind == "release-tag" else {"version_hint"})
        if not isinstance(record, dict) or set(record) != expected_keys:
            errors.append(f"authority:{role}:shape")
            continue
        if record.get("kind") != expected_kind:
            errors.append(f"authority:{role}:kind")
        if record.get("repository") != OFFICIAL_REPOSITORIES[role]:
            errors.append(f"authority:{role}:repository")
        if not _sha1(record.get("commit")) or not _sha1(record.get("tree")):
            errors.append(f"authority:{role}:object")
        if record.get("observed_ref_commit") != record.get("commit"):
            errors.append(f"authority:{role}:moved-ref")
        if not _captured_at(record.get("captured_at")):
            errors.append(f"authority:{role}:captured-at")
        if not isinstance(record.get("commit_message"), str) or not record["commit_message"]:
            errors.append(f"authority:{role}:commit-message")
        if expected_kind == "release-tag":
            tag = record.get("release_tag")
            if not isinstance(tag, str) or not tag or record.get("observed_ref") != f"refs/tags/{tag}":
                errors.append(f"authority:{role}:release-tag")
        else:
            if not isinstance(record.get("observed_ref"), str) or not record["observed_ref"].startswith("refs/"):
                errors.append(f"authority:{role}:observed-ref")
            if not isinstance(record.get("version_hint"), str) or not re.fullmatch(r"\d+\.\d+\.\d+(?:\.\d+)?", record["version_hint"]):
                errors.append(f"authority:{role}:version-hint")
    core = authority.get("core")
    if not isinstance(core, dict) or authority.get("packaging_core_gitlink") != core.get("commit"):
        errors.append("authority:packaging-core-gitlink")
    return sorted(set(errors))


def approved_candidate_authority_errors(authority: object) -> list[str]:
    """Bind a new capture to the sole approved 0.16.2 core/exact-packaging pair."""
    errors = source_authority_errors(authority)
    if not isinstance(authority, dict):
        return errors
    core = authority.get("core")
    packaging = authority.get("packaging")
    if not isinstance(core, dict) or any(core.get(key) != value for key, value in (
        ("release_tag", APPROVED_CANDIDATE["core_tag"]),
        ("commit", APPROVED_CANDIDATE["core_commit"]),
        ("tree", APPROVED_CANDIDATE["core_tree"]),
    )):
        errors.append("authority:approved-core")
    if not isinstance(packaging, dict) or any(packaging.get(key) != value for key, value in (
        ("kind", "exact-commit"),
        ("commit", APPROVED_CANDIDATE["packaging_commit"]),
        ("tree", APPROVED_CANDIDATE["packaging_tree"]),
        ("observed_ref", APPROVED_CANDIDATE["packaging_ref"]),
        ("commit_message", APPROVED_CANDIDATE["packaging_message"]),
        ("version_hint", APPROVED_CANDIDATE["packaging_version_hint"]),
    )):
        errors.append("authority:approved-packaging")
    return sorted(set(errors))


def _authority_duplicate_errors(inventory: dict[str, object], authority: dict[str, object]) -> list[str]:
    """Reject stale authority copies without treating unrelated closure evidence as authority."""
    core, packaging = authority["core"], authority["packaging"]
    assert isinstance(core, dict) and isinstance(packaging, dict)
    core_input = f"git:{core['repository']}@{core['commit']}"
    packaging_input = f"git:{packaging['repository']}@{packaging['commit']}"
    errors: list[str] = []

    def exact_object(value: object, expected: dict[str, object], allowed: set[str] | None = None) -> bool:
        return (isinstance(value, dict) and set(value).issubset(allowed or set(expected))
                and all(value.get(key) == expected_value for key, expected_value in expected.items()))

    pair = inventory.get("selected_pair")
    if pair is not None:
        core_pair = {"repository": core["repository"], "commit": core["commit"], "tree": core["tree"], "tag": core["release_tag"]}
        packaging_pair = {"repository": packaging["repository"], "commit": packaging["commit"], "tree": packaging["tree"], "version_hint": packaging["version_hint"], "manifest_artifact_id": "packaging-core-pin", "manifest_field": "submodule.helium-chromium", "manifest_path": ".gitmodules"}
        if not isinstance(pair, dict) or set(pair) != {"core", "packaging"} or not exact_object(pair.get("core"), core_pair) or not exact_object(pair.get("packaging"), packaging_pair):
            errors.append("authority:selected pair:duplicate")

    relation = inventory.get("selected_pair_relation")
    if relation is not None:
        expected_relation = {"core_repository": core["repository"], "core_tag": core["release_tag"], "packaging_repository": packaging["repository"], "packaging_version_hint": packaging["version_hint"], "packaging_manifest_artifact_id": "packaging-core-pin"}
        if not exact_object(relation, expected_relation):
            errors.append("authority:selected pair relation:duplicate")

    metadata = inventory.get("primary_metadata")
    expected_metadata = {
        "helium-release-metadata": {"artifact_id": "helium-release-metadata", "kind": "release-metadata", "repository": core["repository"], "tag": core["release_tag"], "version": core["release_tag"], "peeled_commit": core["commit"], "tree": core["tree"]},
        "helium-macos-commit-metadata": {"artifact_id": "helium-macos-commit-metadata", "kind": "commit-metadata", "repository": packaging["repository"], "commit": packaging["commit"], "tree": packaging["tree"], "version_hint": packaging["version_hint"]},
    }
    if metadata is not None:
        if not isinstance(metadata, list):
            errors.append("authority:primary_metadata:duplicate")
        else:
            for identifier, expected in expected_metadata.items():
                rows = [row for row in metadata if isinstance(row, dict) and row.get("artifact_id") == identifier]
                if len(rows) != 1 or not exact_object(rows[0], expected):
                    errors.append("authority:primary_metadata:duplicate"); break
            identity_fields = {"tag", "version", "commit", "peeled_commit", "tree", "revision"}
            if any(
                isinstance(row, dict)
                and row.get("artifact_id") not in expected_metadata
                and row.get("repository") in {core["repository"], packaging["repository"]}
                and any(field in row for field in identity_fields)
                for row in metadata
            ):
                errors.append("authority:primary_metadata:duplicate")

    classes = inventory.get("authority_classes")
    expected_class = {"id": "latest-stable-source-pair", "status": "present", "selected_commit": packaging["commit"], "derived_input_ids": [core_input, packaging_input]}
    if classes is not None:
        rows = [row for row in classes if isinstance(row, dict) and row.get("id") == expected_class["id"]] if isinstance(classes, list) else []
        if len(rows) != 1 or not exact_object(rows[0], expected_class, set(expected_class) | {"evidence_artifact_ids", "parser"}):
            errors.append("authority:authority_classes:duplicate")

    inputs = inventory.get("inputs")
    expected_inputs = {
        core_input: {"id": core_input, "revision": core["commit"], "source_url": core["repository"]},
        packaging_input: {"id": packaging_input, "revision": packaging["commit"], "source_url": packaging["repository"]},
    }
    if inputs is not None:
        if not isinstance(inputs, list):
            errors.append("authority:inputs:duplicate")
        else:
            for identifier, expected in expected_inputs.items():
                rows = [row for row in inputs if isinstance(row, dict) and row.get("id") == identifier]
                if len(rows) != 1 or not exact_object(rows[0], expected, set(expected) | {"evidence_artifact_id", "role"}):
                    errors.append("authority:inputs:duplicate"); break
            official_prefixes = tuple(f"git:{repository}@" for repository in (core["repository"], packaging["repository"]))
            if any(
                isinstance(row, dict)
                and (row.get("source_url") in {core["repository"], packaging["repository"]}
                     or (isinstance(row.get("id"), str) and row["id"].startswith(official_prefixes)))
                and row.get("id") not in expected_inputs
                for row in inputs
            ):
                errors.append("authority:inputs:duplicate")
    return sorted(set(errors))


def source_authority_observations(inventory: object) -> dict[str, object]:
    """Project an authority record into Q0's kind-aware, non-release-assuming fields."""
    if not isinstance(inventory, dict):
        raise ValueError("source inventory is invalid")
    authority = inventory.get("source_authority")
    if authority is None:
        pair = inventory.get("selected_pair")
        if not isinstance(pair, dict) or not isinstance(pair.get("core"), dict) or not isinstance(pair.get("packaging"), dict):
            raise ValueError("legacy source pair is invalid")
        core, packaging = pair["core"], pair["packaging"]
        return {
            "selected_pair": f"{core.get('tag')}/{packaging.get('tag')}",
            "core_release_url": f"{core.get('repository', '').removesuffix('.git')}/releases/tag/{core.get('tag')}",
            "core_tag": core.get("tag"), "core_commit": core.get("commit"), "core_tree": core.get("tree"),
            "packaging_release_url": f"{packaging.get('repository', '').removesuffix('.git')}/releases/tag/{packaging.get('tag')}",
            "packaging_tag": packaging.get("tag"), "packaging_commit": packaging.get("commit"), "packaging_tree": packaging.get("tree"),
            "core_authority_kind": "release-tag", "core_authority_ref": f"refs/tags/{core.get('tag')}",
            "packaging_authority_kind": "release-tag", "packaging_authority_ref": f"refs/tags/{packaging.get('tag')}",
            "macos_core_gitlink": core.get("commit"),
        }
    errors = source_authority_errors(authority)
    if errors:
        raise ValueError(",".join(errors))
    assert isinstance(authority, dict)
    duplicate_errors = _authority_duplicate_errors(inventory, authority)
    if duplicate_errors:
        raise ValueError(",".join(duplicate_errors))
    core, packaging = authority["core"], authority["packaging"]
    assert isinstance(core, dict) and isinstance(packaging, dict)
    selected_pair = inventory.get("selected_pair")
    if selected_pair is not None:
        if not isinstance(selected_pair, dict) or set(selected_pair) != {"core", "packaging"}:
            raise ValueError("selected pair is invalid")
        selected_core, selected_packaging = selected_pair.get("core"), selected_pair.get("packaging")
        if not isinstance(selected_core, dict) or not isinstance(selected_packaging, dict):
            raise ValueError("selected pair is invalid")
        core_expected = {"repository": core["repository"], "commit": core["commit"], "tree": core["tree"], "tag": core["release_tag"]}
        packaging_expected = {"repository": packaging["repository"], "commit": packaging["commit"], "tree": packaging["tree"]}
        if any(selected_core.get(key) != value for key, value in core_expected.items()) or any(selected_packaging.get(key) != value for key, value in packaging_expected.items()):
            raise ValueError("selected pair disagrees with source authority")
        if "tag" in selected_packaging:
            raise ValueError("selected pair has fabricated packaging tag")
    relation = inventory.get("selected_pair_relation")
    if relation is not None:
        if not isinstance(relation, dict):
            raise ValueError("selected pair relation is invalid")
        expected_relation = {"core_repository": core["repository"], "core_tag": core["release_tag"], "packaging_repository": packaging["repository"]}
        if any(relation.get(key) != value for key, value in expected_relation.items()) or "packaging_tag" in relation:
            raise ValueError("selected pair relation disagrees with source authority")
    packaging_tag = packaging.get("release_tag") if packaging["kind"] == "release-tag" else None
    packaging_url = (f"{packaging['repository'].removesuffix('.git')}/releases/tag/{packaging_tag}"
                     if packaging_tag is not None else f"{packaging['repository'].removesuffix('.git')}/commit/{packaging['commit']}")
    return {
        "selected_pair": f"{core['release_tag']}/{packaging_tag or packaging['commit']}",
        "core_release_url": f"{core['repository'].removesuffix('.git')}/releases/tag/{core['release_tag']}",
        "core_tag": core["release_tag"], "core_commit": core["commit"], "core_tree": core["tree"],
        "packaging_release_url": packaging_url, "packaging_tag": packaging_tag,
        "packaging_commit": packaging["commit"], "packaging_tree": packaging["tree"],
        "core_authority_kind": core["kind"], "core_authority_ref": core["observed_ref"],
        "packaging_authority_kind": packaging["kind"], "packaging_authority_ref": packaging["observed_ref"],
        "macos_core_gitlink": authority["packaging_core_gitlink"],
    }


def expected_source_pair(inventory: object) -> dict[str, str]:
    """Return the validated authority pair, using legacy pins only without authority."""
    if not isinstance(inventory, dict) or inventory.get("source_authority") is None:
        return {"core_commit": CORE, "packaging_commit": PACKAGING}
    observations = source_authority_observations(inventory)
    core_commit = observations.get("core_commit")
    packaging_commit = observations.get("packaging_commit")
    if not _sha1(core_commit) or not _sha1(packaging_commit):
        raise ValueError("source authority commits are invalid")
    return {"core_commit": core_commit, "packaging_commit": packaging_commit}


def git_output(root: Path, *args: str, binary: bool = False) -> bytes | str:
    result = subprocess.run(
        ["git", "-C", root, *args],
        check=True,
        capture_output=True,
        text=not binary,
    )
    return result.stdout


def scan_frozen_tree(core_root: Path, packaging_root: Path, output_root: Path) -> dict[str, int]:
    repositories = (
        (core_root.resolve(), "https://github.com/imputnet/helium.git"),
        (packaging_root.resolve(), "https://github.com/imputnet/helium-macos.git"),
    )
    scans: dict[str, list[dict[str, object]]] = {
        "patches": [],
        "licences-notices": [],
        "source-assets": [],
        "endpoints": [],
    }
    patch_candidates: list[tuple[str, str, int, str, str]] = []

    for rank, (root, repository) in enumerate(repositories):
        if not root.is_dir():
            raise ValueError(f"missing-repository-root:{root}")
        origin = str(git_output(root, "remote", "get-url", "origin")).strip()
        if origin != repository:
            raise ValueError(f"unexpected-origin:{origin}")
        commit = str(git_output(root, "rev-parse", "HEAD")).strip()
        if not re.fullmatch(r"[0-9a-f]{40}", commit):
            raise ValueError(f"invalid-commit:{commit}")
        if str(git_output(root, "status", "--porcelain", "--untracked-files=no", "--ignore-submodules=dirty")).strip():
            raise ValueError(f"tracked-tree-not-pristine:{root}")

        tracked = git_output(root, "ls-files", "-z", binary=True)
        assert isinstance(tracked, bytes)
        for encoded in tracked.split(b"\0"):
            if not encoded:
                continue
            relative = encoded.decode("utf-8")
            relative_path = PurePosixPath(relative)
            path = root.joinpath(*relative_path.parts)
            if not path.is_file():
                continue
            component = relative_path.parts[0]

            if relative.endswith(".patch") or relative == "patches/series":
                patch_candidates.append((str(relative_path.parent), relative, rank, repository, commit))

            if re.fullmatch(r"(?:LICEN[CS]E|NOTICE|COPYING)(?:[._-].*)?", relative_path.name, re.IGNORECASE):
                scans["licences-notices"].append({
                    "commit": commit,
                    "component": component,
                    "document_kind": "licence-or-notice",
                    "path": relative,
                    "repository": repository,
                    "source_kind": "file",
                })

            asset_kind = relative_path.suffix.lower().removeprefix(".")
            if asset_kind in {"icns", "png", "svg"}:
                scans["source-assets"].append({
                    "asset_kind": asset_kind,
                    "commit": commit,
                    "component": component,
                    "path": relative,
                    "repository": repository,
                    "source_kind": "file",
                })

            if asset_kind in {"icns", "png"}:
                scans["endpoints"].append({
                    "candidate_kind": "binary-unrepresentable",
                    "commit": commit,
                    "component": component,
                    "expression": relative,
                    "line": 0,
                    "path": relative,
                    "phase": "build",
                    "repository": repository,
                    "representable": False,
                    "source_kind": "file",
                })
                continue

            try:
                lines = path.read_text(encoding="utf-8").splitlines()
            except UnicodeDecodeError:
                continue
            for line_number, line in enumerate(lines, 1):
                expression = line.strip()
                if re.search(r"\b(?:fetch|curl|wget)\b", expression, re.IGNORECASE):
                    candidate_kind, phase = "constructed", "build"
                elif re.search(r"\burl\s*\(", expression, re.IGNORECASE):
                    candidate_kind, phase = "constructed", "runtime"
                elif re.search(r"\b[a-z][a-z0-9+.-]*://", expression, re.IGNORECASE):
                    candidate_kind, phase = "literal", "runtime"
                else:
                    continue
                scans["endpoints"].append({
                    "candidate_kind": candidate_kind,
                    "commit": commit,
                    "component": component,
                    "expression": expression,
                    "line": line_number,
                    "path": relative,
                    "phase": phase,
                    "repository": repository,
                    "representable": True,
                    "source_kind": "file",
                })

    for series_path in sorted({candidate[0] for candidate in patch_candidates}):
        group = sorted(
            (candidate for candidate in patch_candidates if candidate[0] == series_path),
            key=lambda candidate: (candidate[1], candidate[2]),
        )
        for series_index, (_, relative, _, repository, commit) in enumerate(group):
            scans["patches"].append({
                "commit": commit,
                "component": PurePosixPath(relative).parts[0],
                "path": relative,
                "repository": repository,
                "series_index": series_index,
                "series_path": series_path,
                "source_kind": "file",
            })

    destination = output_root.resolve() / "frozen-tree-scans"
    destination.mkdir(parents=True, exist_ok=True)
    counts: dict[str, int] = {}
    for name, rows in scans.items():
        lines = sorted(json.dumps(row, sort_keys=True) for row in rows)
        (destination / f"{name}.jsonl").write_text("".join(f"{line}\n" for line in lines), encoding="utf-8")
        counts[name] = len(lines)
    return counts


def retained_digest(path: Path) -> str:
    """Avoid repeatedly hashing unchanged multi-gigabyte custody objects in one check run."""
    stat = path.stat()
    cached = _RETENTION_DIGEST_CACHE.get(path)
    marker = (stat.st_ino, stat.st_size, stat.st_mtime_ns, stat.st_ctime_ns)
    if cached is not None and cached[:4] == marker:
        return cached[4]
    value = digest(path)
    _RETENTION_DIGEST_CACHE[path] = (*marker, value)
    return value


class DuplicateKeyError(ValueError):
    pass


def unique_object(pairs: list[tuple[str, object]]) -> dict[str, object]:
    value: dict[str, object] = {}
    for key, item in pairs:
        if key in value:
            raise DuplicateKeyError(key)
        value[key] = item
    return value


def load(root: Path, name: str, malformed: list[str]) -> object:
    try:
        return json.loads((root / name).read_text(encoding="utf-8"), object_pairs_hook=unique_object)
    except (OSError, UnicodeError, json.JSONDecodeError, DuplicateKeyError):
        malformed.append(name)
        return {}


def consistency_seal_errors(root: Path) -> list[str]:
    errors: list[str] = []
    for name, (blocker, expected_sha256) in CONSISTENCY_SEALS.items():
        try:
            if digest(root / name) != expected_sha256:
                errors.append(blocker)
        except OSError:
            errors.append(blocker)
    return errors


def portable_path_error(value: object) -> str | None:
    if not isinstance(value, str) or not value:
        return "empty"
    if "\\" in value or re.match(r"^[A-Za-z]:", value):
        return "windows-or-backslash"
    path = PurePosixPath(value)
    if path.is_absolute():
        return "absolute"
    if value == "." or not path.parts or any(part in ("", ".", "..") for part in path.parts):
        return "dot-or-parent"
    if path.as_posix() != value:
        return "non-canonical"
    return None


def validate_manifest_paths(entries: object) -> list[str]:
    """Return fail-closed errors for portable path manifests."""
    if not isinstance(entries, list):
        return ["manifest-entries-invalid"]
    errors: list[str] = []
    seen: set[str] = set()
    for index, entry in enumerate(entries):
        path = entry.get("path") if isinstance(entry, dict) else None
        problem = portable_path_error(path)
        if problem:
            errors.append(f"manifest-path-{problem}:{index}")
            continue
        assert isinstance(path, str)
        normalized = PurePosixPath(path).as_posix()
        if normalized in seen:
            errors.append(f"manifest-path-duplicate:{normalized}")
        seen.add(normalized)
    return errors


def procedure_errors(text: str, expected_pair: dict[str, str] | None) -> list[str]:
    if expected_pair is None:
        return ["procedure-source-authority-invalid"]
    required = ("./build.sh arm64", expected_pair["core_commit"], expected_pair["packaging_commit"])
    forbidden = (
        "source ./dev.sh", "source dev.sh", "he setup", "he build",
        "PCH blocked the official", "no valid .app", "no app exists",
        "smoke remains pending", "passing smoke claim requires", "attempt05 is the authoritative", "attempt05 is the primary", "attempt05 is the functional smoke",
    )
    errors = ["procedure-missing-official-command" for item in required if item not in text]
    errors += ["procedure-contradicts-official-release" for item in forbidden if item.lower() in text.lower()]
    return sorted(set(errors))


def artifact_text(identifier: str, artifacts: dict[str, dict[str, object]]) -> str | None:
    artifact = artifacts.get(identifier, {})
    if artifact.get("kind") != "official-run-evidence" or not isinstance(artifact.get("path"), str):
        return None
    try:
        return Path(artifact["path"]).read_text(encoding="utf-8")
    except OSError:
        return None


def artifact_matches(artifacts: dict[str, dict[str, object]], identifier: object, role: str, sha256: str | None = None, size: int | None = None) -> bool:
    artifact = artifacts.get(identifier) if isinstance(identifier, str) else None
    if not isinstance(artifact, dict) or artifact.get("kind") != "official-run-evidence" or artifact.get("role") != role or not isinstance(artifact.get("path"), str):
        return False
    try:
        path = Path(artifact["path"])
        if artifact.get("size") != path.stat().st_size or artifact.get("sha256") != digest(path):
            return False
    except OSError:
        return False
    return (sha256 is None or artifact.get("sha256") == sha256) and (size is None or artifact.get("size") == size)


def portable_manifest_errors(contract: object, artifacts: dict[str, dict[str, object]]) -> list[str]:
    if not isinstance(contract, dict): return ["manifest-contract-invalid"]
    identifier = contract.get("artifact_id")
    if not artifact_matches(artifacts, identifier, "application-manifest", BUNDLE_SHA256, 76241) or contract.get("format") != "jsonl-tree-v1" or contract.get("manifest_sha256") != BUNDLE_SHA256:
        return ["manifest-contract-invalid"]
    try:
        lines = Path(artifacts[identifier]["path"]).read_text(encoding="utf-8").splitlines()
    except (OSError, KeyError): return ["manifest-contract-invalid"]
    entries: list[dict[str, object]] = []
    errors: list[str] = []
    for line in lines:
        try:
            row = json.loads(line, object_pairs_hook=unique_object)
        except (json.JSONDecodeError, DuplicateKeyError):
            errors.append("manifest-entry-malformed")
            continue
        if not isinstance(row, dict) or not isinstance(row.get("path"), str) or row.get("type") not in {"file", "directory", "symlink"}:
            errors.append("manifest-entry-malformed")
            continue
        entries.append(row)
    errors += validate_manifest_paths(entries)
    by_path = {entry["path"]: entry for entry in entries}
    app = by_path.get("Contents/MacOS/Helium", {})
    info = by_path.get("Contents/Info.plist", {})
    if len(entries) != 329 or len(by_path) != 329 or contract.get("entry_count") != 329 or app.get("sha256") != APP_SHA256 or info.get("sha256") != "55ee129bfa7387444d6bf9a94d140bf896e1623510354879df65d861c9851def": errors.append("manifest-content-invalid")
    return errors


def audit_closure_sha256(root: Path) -> str:
    """Hash the recorded inputs for accidental-drift consistency checks."""
    payload = {
        name: digest(root / name)
        for name in ("source-inventory.json", "inherited-ledger.json", "build-procedure.md")
    }
    return hashlib.sha256(json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def bundle_fetch_audit(root: Path, artifacts: dict[str, dict[str, object]]) -> dict[str, object]:
    """Derive bounded facts from recorded Run 01 bytes without authenticity claims."""
    observed = [
        identifier
        for role in ("application-executable", "application-manifest", "official-build-log", "smoke-network-log")
        for identifier in sorted(
            identifier
            for identifier, artifact in artifacts.items()
            if artifact.get("kind") == "official-run-evidence" and artifact.get("role") == role
        )
    ]
    bundle_entries = 0
    manifest = next(
        (
            artifact
            for artifact in artifacts.values()
            if artifact.get("kind") == "official-run-evidence" and artifact.get("role") == "application-manifest"
        ),
        {},
    )
    if isinstance(manifest.get("path"), str):
        try:
            bundle_entries = len(Path(manifest["path"]).read_text(encoding="utf-8").splitlines())
        except OSError:
            bundle_entries = 0
    return {
        "schema_version": 1,
        "run_id": "run-01",
        "status": "complete",
        "application_sha256": APP_SHA256,
        "procedure_sha256": digest(root / "build-procedure.md"),
        "audit_closure_sha256": audit_closure_sha256(root),
        "observed_artifact_ids": observed,
        "observed_artifact_sha256": {
            identifier: artifacts.get(identifier, {}).get("sha256")
            for identifier in observed
        },
        "bundle": {"entry_count": bundle_entries, "manifest_sha256": BUNDLE_SHA256},
        "unresolved": [],
    }


def bundle_fetch_audit_errors(root: Path, run: object, artifacts: dict[str, dict[str, object]]) -> list[str]:
    if not isinstance(run, dict):
        return ["run-01:bundle-fetch-audit-invalid"]
    expected = bundle_fetch_audit(root, artifacts)
    audit = run.get("bundle_and_fetch_audit")
    if not isinstance(audit, dict):
        return ["run-01:bundle-fetch-audit-invalid"]
    identifier = audit.get("artifact_id")
    artifact = artifacts.get(identifier) if isinstance(identifier, str) else None
    if not isinstance(artifact, dict) or artifact.get("kind") != "derived-evidence" or artifact.get("role") != "bundle-fetch-audit" or not isinstance(artifact.get("path"), str):
        return ["run-01:bundle-fetch-audit-invalid"]
    try:
        audit_path = Path(artifact["path"])
        if artifact.get("size") != audit_path.stat().st_size or artifact.get("sha256") != digest(audit_path):
            return ["run-01:bundle-fetch-audit-invalid"]
        if audit_path.read_bytes() != (json.dumps(expected, indent=2, sort_keys=True).encode() + b"\n"):
            return ["run-01:bundle-fetch-audit-invalid"]
    except OSError:
        return ["run-01:bundle-fetch-audit-invalid"]
    expected_binding = {
        "status": expected["status"],
        "artifact_id": identifier,
        "artifact_sha256": artifact["sha256"],
        "application_sha256": expected["application_sha256"],
        "procedure_sha256": expected["procedure_sha256"],
        "audit_closure_sha256": expected["audit_closure_sha256"],
        "observed_artifact_ids": expected["observed_artifact_ids"],
        "unresolved": expected["unresolved"],
    }
    return [] if audit == expected_binding else ["run-01:bundle-fetch-audit-invalid"]


def parse_runtime_case(case_root: Path) -> dict[str, object]:
    """Report only the lifecycle facts captured by one isolated runtime case."""
    errors: list[str] = []
    probe_path = case_root / "cdp-probe.json"
    try:
        probe = json.loads(probe_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        probe = {}
        errors.append("cdp-probe-invalid")
    page = probe.get("url") if isinstance(probe, dict) and isinstance(probe.get("url"), str) else None
    if page is None:
        errors.append("page-missing")
    netlog = case_root / "chromium-netlog.json"
    netlog_present = netlog.is_file() and netlog.stat().st_size > 0
    if not netlog_present:
        errors.append("netlog-missing")
    try:
        pre_close = (case_root / "pre-close-process.txt").read_text(encoding="utf-8")
        post_close = (case_root / "post-close-process.txt").read_text(encoding="utf-8")
    except OSError:
        pre_close, post_close = "", "Helium"
        errors.append("shutdown-evidence-missing")
    return {
        "case_id": case_root.name,
        "page": page,
        "netlog_present": netlog_present,
        "netlog_sha256": digest(netlog) if netlog_present else None,
        "clean_shutdown": "Helium" in pre_close and "Helium" not in post_close,
        "semantic_trigger": "not-proven",
        "errors": errors,
    }


def retention_manifest_errors(artifacts: dict[str, dict[str, object]]) -> list[str]:
    """Fail closed unless the immutable source-input manifest expands to live bytes."""
    artifact = artifacts.get("input-retention-manifest")
    if not isinstance(artifact, dict) or artifact.get("kind") != "source-input-retention-manifest" or artifact.get("role") != "build-source-retention-manifest":
        return ["source-input-retention:manifest-artifact-invalid"]
    try:
        manifest_path_value = artifact.get("path")
        if not isinstance(manifest_path_value, str):
            return ["source-input-retention:manifest-artifact-invalid"]
        manifest_path = Path(manifest_path_value)
        manifest_stat = manifest_path.lstat()
        custody_root = manifest_path.parent
        root_stat = custody_root.lstat()
        if stat.S_ISLNK(manifest_stat.st_mode) or not stat.S_ISDIR(root_stat.st_mode) or stat.S_ISLNK(root_stat.st_mode):
            return ["source-input-retention:manifest-path-invalid"]
        if artifact.get("size") != manifest_stat.st_size or artifact.get("sha256") != digest(manifest_path):
            return ["source-input-retention:manifest-artifact-invalid"]
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"), object_pairs_hook=unique_object)
    except (OSError, KeyError, json.JSONDecodeError, DuplicateKeyError):
        return ["source-input-retention:manifest-artifact-invalid"]
    entries = manifest.get("entries") if isinstance(manifest, dict) else None
    if not isinstance(manifest, dict) or manifest.get("schema_version") != 1 or manifest.get("sealed_build_log_sha256") != OFFICIAL_BUILD_LOG_SHA256 or not isinstance(entries, list):
        return ["source-input-retention:manifest-schema-invalid"]
    if manifest.get("entry_count") != len(entries) or len(entries) != len(RETENTION_ENTRY_IDS) or manifest.get("entry_count") != 22:
        return ["source-input-retention:manifest-entry-count-invalid"]
    seen: set[str] = set()
    seen_paths: set[str] = set()
    for entry in entries:
        if not isinstance(entry, dict) or not isinstance(entry.get("id"), str) or entry["id"] in seen or not isinstance(entry.get("relative_path"), str) or portable_path_error(entry["relative_path"]) or not isinstance(entry.get("size"), int) or not isinstance(entry.get("sha256"), str):
            return ["source-input-retention:manifest-entry-invalid"]
        seen.add(entry["id"])
        normalized_path = PurePosixPath(entry["relative_path"]).as_posix()
        if normalized_path in seen_paths:
            return ["source-input-retention:manifest-entry-path-duplicate"]
        seen_paths.add(normalized_path)
        path = manifest_path.parent / entry["relative_path"]
        try:
            current = custody_root
            for part in PurePosixPath(entry["relative_path"]).parts:
                current /= part
                if stat.S_ISLNK(current.lstat().st_mode):
                    return ["source-input-retention:entry-path-invalid"]
            custody_root_real = custody_root.resolve(strict=True)
            path_real = path.resolve(strict=True)
            path_real.relative_to(custody_root_real)
            if path.stat().st_size != entry["size"] or retained_digest(path) != entry["sha256"]:
                return ["source-input-retention:entry-byte-mismatch"]
        except (OSError, RuntimeError, ValueError):
            return ["source-input-retention:entry-byte-mismatch"]
    if seen != RETENTION_ENTRY_IDS:
        return ["source-input-retention:canonical-entry-set-invalid"]
    return []


def retained_artifact_errors(retained: object) -> list[str]:
    if not isinstance(retained, dict) or not isinstance(retained.get("artifacts"), list):
        return []
    seen: set[str] = set()
    for row in retained["artifacts"]:
        if isinstance(row, dict) and isinstance(row.get("id"), str):
            identifier = row["id"]
            if identifier in seen:
                return ["retained-artifacts.json:duplicate-artifact-id"]
            seen.add(identifier)
    return []


def source_closure_errors(inventory: object, artifacts: dict[str, dict[str, object]], expected_pair: dict[str, str] | None) -> list[str]:
    if expected_pair is None:
        return ["source:build-input-closure-invalid"]
    if not isinstance(inventory, dict) or inventory.get("unresolved_inputs") != []:
        return ["source:current-build-input-unresolved-input-invalid"]
    closure = inventory.get("verified_source_closure")
    if not isinstance(closure, dict) or closure.get("unresolved_inputs", []) != [] or closure.get("status") not in {"valid-complete", "complete", "PASS", "passed"}:
        return ["source:build-input-closure-invalid"]
    artifact_id = closure.get("artifact_id", closure.get("closure_artifact_id"))
    if artifact_id is not None:
        artifact = artifacts.get(artifact_id) if isinstance(artifact_id, str) else None
        if not isinstance(artifact, dict) or not isinstance(artifact.get("path"), str) or artifact.get("kind") not in {"source-closure-evidence", "source-closure-manifest", "derived-evidence", "official-run-evidence"}:
            return ["source:build-input-closure-invalid"]
        try:
            path = Path(artifact["path"])
            if artifact.get("size") != path.stat().st_size or artifact.get("sha256") != digest(path) or closure.get("artifact_sha256") != artifact.get("sha256"):
                return ["source:build-input-closure-invalid"]
            summary = json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique_object)
            files = summary.get("files") if isinstance(summary, dict) else None
            if not isinstance(files, list) or len(files) != 174 or summary.get("status") != "PASS" or summary.get("core_commit") != expected_pair["core_commit"] or summary.get("packaging_commit") != expected_pair["packaging_commit"] or summary.get("cipd_package_count") != 15:
                return ["source:build-input-closure-invalid"]
            if sum(row.get("bytes", -1) for row in files if isinstance(row, dict)) != 1972181767:
                return ["source:build-input-closure-invalid"]
            paths = [row.get("path") for row in files if isinstance(row, dict)]
            if len(paths) != 174 or len(set(paths)) != 174 or any(portable_path_error(value) for value in paths):
                return ["source:build-input-closure-invalid"]
            if any(not isinstance(row.get("bytes"), int) or not isinstance(row.get("sha256"), str) or re.fullmatch(r"[0-9a-f]{64}", row["sha256"]) is None for row in files if isinstance(row, dict)):
                return ["source:build-input-closure-invalid"]
        except (OSError, UnicodeError, json.JSONDecodeError, DuplicateKeyError):
            return ["source:build-input-closure-invalid"]
    return []


def smoke_errors(smoke: object, artifacts: dict[str, dict[str, object]]) -> list[str]:
    if not isinstance(smoke, dict):
        return ["run-01:smoke-raw-evidence-invalid"]
    expected_ids = [
        "official-smoke-status", "official-smoke-launch-command",
        "official-smoke-initial-target", "official-smoke-two-tabs",
        "official-smoke-close-second-tab", "official-smoke-final-target",
        "official-smoke-natural-shutdown", "official-smoke-browser-exit",
        "official-smoke-child-process", "official-smoke-port-ownership",
        "official-smoke-post-close-process", "official-smoke-post-close-listener",
        "official-smoke-crash-reports", "official-smoke-fatal-log-scan",
        "official-smoke-network-log", "official-smoke-isolation-conclusion",
        "official-smoke-runner",
    ]
    if smoke.get("artifact_ids") != expected_ids or smoke.get("status") != "passed" or smoke.get("mode") != "clean-profile-upstream-test-switch" or smoke.get("credential_backend") != "mock-in-memory-keychain" or smoke.get("switch") != "--use-mock-keychain":
        return ["run-01:smoke-contract-invalid"]
    specs = (
        (expected_ids[0], "smoke-status", "c26de83abdc9496cd1301470918ec39ecca1cf389ef0ae1c6504da1800d1c431", 5),
        (expected_ids[1], "smoke-launch-command", "df9ce334fa83dca6f844c8006d2fb5eed76de8213afb5368b5681d985bd402a2", 686),
        (expected_ids[2], "smoke-initial-target", "f77cf74cf51b43a98bcce8a86a857bc8b5c83264c9881df3faf7a319a9e02c3e", 984),
        (expected_ids[3], "smoke-two-tabs", "5585af6a4374436a6651b11386f64d5f11b521c7ce25ca4efb43f94f6d106001", 1432),
        (expected_ids[4], "smoke-close-second-tab", "f7d37b3f68fff769cc78d081bae820f6c882137e351c16f507791a0d8ad05149", 17),
        (expected_ids[5], "smoke-final-target", "f77cf74cf51b43a98bcce8a86a857bc8b5c83264c9881df3faf7a319a9e02c3e", 984),
        (expected_ids[6], "smoke-natural-shutdown", "d5ec256b4043e205b62c593baa88ff383eebd1eab22bde818061dae44ca9d3a5", 32),
        (expected_ids[7], "smoke-browser-exit", "bde294368bfed77c2cddf8cec271d398aee9cdbab3b26e1059281bd33adb0120", 12),
        (expected_ids[8], "smoke-child-process", "c7f0529c3160d37ad58eaf290126dcda8a4ed8be5aff57083596032566c6ab15", 697),
        (expected_ids[9], "smoke-port-ownership", "f786dcb22e3acfcafcc94818d801dc45438b2cea3026cd1b800616ca95f49664", 168),
        (expected_ids[10], "smoke-post-close-process", "f10c7d484d06e35ba9bc91f6a4c8aac510105c3a21fe589370478b15758e1bbd", 31),
        (expected_ids[11], "smoke-post-close-listener", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", 0),
        (expected_ids[12], "smoke-crash-reports", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", 0),
        (expected_ids[13], "smoke-fatal-log-scan", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", 0),
        (expected_ids[14], "smoke-network-log", "501f2488386f5486cb0f57e52bcad9205b5bfd16a50b81bd382e385af83957ac", 270352),
    )
    if not all(artifact_matches(artifacts, *spec) for spec in specs):
        return ["run-01:smoke-contract-invalid"]
    conclusion = artifacts.get(expected_ids[15], {})
    runner = artifacts.get(expected_ids[16], {})
    for artifact, kind, role, sha256, size in (
        (conclusion, "derived-evidence", "smoke-scope-conclusion", "e1bd954867f4bb29178358a507c1f9c12afd233bd0ece1aaffe9144856934ca4", 2787),
        (runner, "procedure", "smoke-runner", "d203805584943034b478a419a3d82a3d88594faafe73311bd029556bb127d642", 9546),
    ):
        try:
            path = Path(artifact["path"])
            if artifact.get("kind") != kind or artifact.get("role") != role or artifact.get("sha256") != sha256 or artifact.get("size") != size or path.stat().st_size != size or digest(path) != sha256:
                return ["run-01:smoke-contract-invalid"]
        except (KeyError, OSError):
            return ["run-01:smoke-contract-invalid"]
    values = {identifier: artifact_text(identifier, artifacts) for identifier in expected_ids[:15]}
    try:
        initial = json.loads(values[expected_ids[2]] or "null")
        tabs = json.loads(values[expected_ids[3]] or "null")
        final = json.loads(values[expected_ids[5]] or "null")
    except json.JSONDecodeError:
        return ["run-01:smoke-raw-evidence-invalid"]
    pages = lambda value: [row for row in value if isinstance(row, dict) and row.get("type") == "page"] if isinstance(value, list) else []
    initial_pages, tab_pages, final_pages = pages(initial), pages(tabs), pages(final)
    checks = (
        any(row.get("title") == "Example Domain" and row.get("url") == "https://example.com/" for row in initial_pages),
        {row.get("url") for row in tab_pages} >= {"https://example.com/", "https://example.org/"},
        "Target is closing" in (values[expected_ids[4]] or ""),
        len(final_pages) == 1 and final_pages[0].get("url") == "https://example.com/",
        "browser_close_acknowledged=true" in (values[expected_ids[6]] or ""),
        (values[expected_ids[7]] or "").strip() == "exit_code=0",
        "--use-mock-keychain" in (values[expected_ids[1]] or "") and "--remote-debugging-port=49470" in (values[expected_ids[1]] or ""),
        "Helium.app/Contents/MacOS/Helium" in (values[expected_ids[8]] or "") and "--remote-debugging-port=49470" in (values[expected_ids[8]] or ""),
        "49470" in (values[expected_ids[9]] or ""),
        "post_close_process_absent=true" in (values[expected_ids[10]] or ""),
        (values[expected_ids[11]] or "") == "",
        (values[expected_ids[12]] or "") == "",
        (values[expected_ids[13]] or "") == "",
        len(values[expected_ids[14]] or "") > 0,
    )
    return [] if all(checks) else ["run-01:smoke-raw-evidence-invalid"]


def official_run_errors(run: object, artifacts: dict[str, dict[str, object]], expected_pair: dict[str, str] | None) -> list[str]:
    if not isinstance(run, dict):
        return ["run-01:malformed"]
    errors: list[str] = []
    if run.get("mode") != "official-release": errors.append("run-01:mode-invalid")
    if run.get("status") != "passed": errors.append("run-01:status-invalid")
    if run.get("architecture") != "arm64" or run.get("command") != "./build.sh arm64": errors.append("run-01:command-invalid")
    if expected_pair is None or run.get("source_pair") != expected_pair: errors.append("run-01:source-pair-invalid")
    if (run.get("started_at"), run.get("finished_at"), run.get("elapsed_seconds")) != ("2026-08-25T01:07:08Z", "2026-08-25T04:20:43Z", 11615): errors.append("run-01:timing-invalid")
    build = run.get("build")
    if not isinstance(build, dict) or {key: build.get(key) for key in ("status", "exit_code", "gn_targets", "ninja_completed", "ninja_total")} != {"status": "passed", "exit_code": 0, "gn_targets": 31276, "ninja_completed": 57102, "ninja_total": 57102}: errors.append("run-01:official-build-invalid")
    if run.get("clean_trees") != {"packaging_before": True, "packaging_after": True, "core_before": True, "core_after": True}: errors.append("run-01:clean-tree-invalid")
    application, dmg = run.get("application"), run.get("dmg")
    if not isinstance(application, dict) or not isinstance(application.get("path"), str) or not application["path"].endswith("Helium.app") or application.get("executable_sha256") != APP_SHA256 or application.get("bundle_manifest_sha256") != BUNDLE_SHA256 or application.get("adhoc_signed") is not True or application.get("notarization_credentials_requested") is not False: errors.append("run-01:application-invalid")
    if not isinstance(dmg, dict) or not isinstance(dmg.get("path"), str) or not dmg["path"].endswith("helium_151.0.7922.173-7.1_macos.dmg") or dmg.get("sha256") != DMG_SHA256: errors.append("run-01:dmg-invalid")
    for owner, key in ((application, "artifact_id"), (application, "bundle_manifest_artifact_id"), (dmg, "artifact_id"), (build, "log_artifact_id") if isinstance(build, dict) else ({}, "")):
        identifier = owner.get(key) if isinstance(owner, dict) else None
        if not isinstance(identifier, str) or artifacts.get(identifier, {}).get("kind") != "official-run-evidence": errors.append(f"run-01:official-artifact-invalid:{key}")
    expected = ((application, "artifact_id", "application-executable", APP_SHA256, 69952, "application"), (application, "bundle_manifest_artifact_id", "application-manifest", BUNDLE_SHA256, 76241, "manifest"), (dmg, "artifact_id", "distribution-dmg", DMG_SHA256, 116593930, "dmg"), (build, "log_artifact_id", "official-build-log", OFFICIAL_BUILD_LOG_SHA256, 8239426, "build"))
    for owner, key, role, sha256, size, label in expected:
        if not isinstance(owner, dict) or not artifact_matches(artifacts, owner.get(key), role, sha256, size): errors.append(f"run-01:artifact-binding-invalid:{label}")
    if run.get("pgo") != {"status": "not-claimed", "scope": "official-release"}: errors.append("run-01:pgo-unproven-or-mis-scoped")
    errors.extend(smoke_errors(run.get("smoke"), artifacts))
    historical = run.get("historical_diagnostics")
    paths = historical.get("paths") if isinstance(historical, dict) else None
    if not isinstance(historical, dict) or not isinstance(paths, list) or not paths or any(not isinstance(path, str) or not path.startswith("run-01/") for path in paths) or "diagnostic only" not in str(historical.get("summary", "")): errors.append("run-01:historical-diagnostics-not-ineligible")
    return errors


RUN02_CUSTODY_PREFIX = "runs/run-02-custody/"
RUN_TWO_PACKET_SHA256 = "a570e77a4b37e07279ea7d27cb7c0c9e535e8aca3377d07d7c50dd9c7e19cd5f"
RUN_TWO_PACKET_DEPENDENCIES = {
    "run-02-operator-capture.sh": "5e299be20b7d70ee4a3f19c2458be0c34f89a8c85e6d70ea9832471a7366f2c2",
    "run-02-custody-seal.py": "c7cf89bd465a551c6b250e9bcf8c4883a7ccae34cf518b4b9d6ac2bbcfd77c3a",
}
RUN02_CUSTODY_REQUIRED = frozenset({
    "operator-packet.md",
    "run-01-identity.json",
    "host/fingerprint.txt", "host/stable-identity.txt", "toolchain/fingerprint.txt", "metadata/checkout-identities.txt",
    "logs/official-build.log", "metadata/build-timing.txt",
    "artifacts/Helium.app/Contents/MacOS/Helium", "artifacts/app-files.sha256", "artifacts/Helium.dmg", "artifacts/executable-file.txt", "artifacts/dmg-verify.txt",
    "smoke/browser.pid", "smoke/cdp-version.json", "smoke/cdp-targets-initial.json", "smoke/cdp-targets-two-tabs.json", "smoke/cdp-targets-final.json", "smoke/natural-shutdown.txt", "smoke/post-close-process.txt",
    "smoke/crash-reports.txt", "smoke/fatal-log-scan.txt", "smoke/chromium-netlog.json",
    "smoke/child-process.txt", "smoke/port-ownership.txt", "comparison/run-01-difference.md",
    "completion-candidate.json", "maintainer-review.md",
})


def run_two_path_has_symlink(root: Path, target: Path) -> bool:
    try:
        relative = target.relative_to(root)
    except ValueError:
        return True
    current = root
    for part in (".", *relative.parts):
        if part != ".":
            current /= part
        try:
            if stat.S_ISLNK(current.lstat().st_mode):
                return True
        except OSError:
            return True
    return False


def run_two_custody_files(root: Path, custody_root: Path) -> list[Path] | None:
    if run_two_path_has_symlink(root, custody_root):
        return None
    files: list[Path] = []
    pending = [custody_root]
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


def run_two_file_matches(root: Path, manifest: dict[str, dict[str, object]], path: object, sha256: object) -> bool:
    if not isinstance(path, str) or portable_path_error(path) or not isinstance(sha256, str) or re.fullmatch(r"[0-9a-f]{64}", sha256) is None:
        return False
    entry = manifest.get(path)
    target = root / path
    return isinstance(entry, dict) and not run_two_path_has_symlink(root, target) and target.is_file() and entry.get("sha256") == sha256 and entry.get("size") == target.stat().st_size and digest(target) == sha256


def run_two_custody_manifest_errors(root: Path, custody: object) -> tuple[list[str], dict[str, dict[str, object]]]:
    if not isinstance(custody, dict) or set(custody) != {"path", "sha256"}:
        return ["run-02:custody-manifest-invalid"], {}
    path, sha256 = custody.get("path"), custody.get("sha256")
    if not isinstance(path, str) or not path.startswith(RUN02_CUSTODY_PREFIX) or not isinstance(sha256, str) or re.fullmatch(r"[0-9a-f]{64}", sha256) is None:
        return ["run-02:custody-manifest-invalid"], {}
    custody_root = root / "runs/run-02-custody"
    manifest_path = root / path
    files = run_two_custody_files(root, custody_root)
    if files is None or run_two_path_has_symlink(root, manifest_path):
        return ["run-02:custody-symlink-invalid"], {}
    if not manifest_path.is_file() or digest(manifest_path) != sha256:
        return ["run-02:custody-manifest-invalid"], {}
    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"), object_pairs_hook=unique_object)
    except (UnicodeError, DuplicateKeyError, json.JSONDecodeError):
        return ["run-02:custody-manifest-invalid"], {}
    entries = manifest.get("entries") if isinstance(manifest, dict) and manifest.get("schema_version") == 1 else None
    if not isinstance(entries, list):
        return ["run-02:custody-manifest-invalid"], {}
    by_path = {entry.get("path"): entry for entry in entries if isinstance(entry, dict) and isinstance(entry.get("path"), str)}
    if len(by_path) != len(entries) or any(set(entry) != {"path", "size", "sha256"} for entry in entries if isinstance(entry, dict)):
        return ["run-02:custody-manifest-invalid"], {}
    actual = {candidate.relative_to(root).as_posix() for candidate in files if candidate != manifest_path}
    expected = set(by_path)
    if expected != actual or not RUN02_CUSTODY_REQUIRED.issubset({entry.removeprefix(RUN02_CUSTODY_PREFIX) for entry in expected if entry.startswith(RUN02_CUSTODY_PREFIX)}):
        return ["run-02:custody-files-invalid"], {}
    if any(not run_two_file_matches(root, by_path, entry.get("path"), entry.get("sha256")) or not isinstance(entry.get("size"), int) or entry["size"] < 0 for entry in entries):
        return ["run-02:custody-files-invalid"], {}
    return [], by_path


def run_two_comparison_valid(text: str) -> bool:
    required = ("host fingerprint", "toolchain fingerprint", "exact pins", "executable SHA-256", "bundle tree SHA-256", "DMG SHA-256")
    rows: list[list[str]] = []
    for line in text.splitlines():
        if line.startswith("|"):
            columns = [column.strip() for column in line.strip().strip("|").split("|")]
            if columns and columns[0] not in {"Item", "---"} and not all(set(column) <= {"-", ":"} for column in columns):
                rows.append(columns)
    return "PENDING" not in text and len(rows) == 6 and tuple(row[0] for row in rows) == required and all(len(row) == 5 and row[3] in {"same", "different"} and bool(row[4]) for row in rows)


def run_two_bundle_manifest_valid(root: Path, executable_path: object, manifest_path: object) -> bool:
    if not isinstance(executable_path, str) or not isinstance(manifest_path, str) or not executable_path.endswith(".app/Contents/MacOS/Helium"):
        return False
    app_root = root / executable_path.removesuffix("/Contents/MacOS/Helium")
    manifest = root / manifest_path
    if not app_root.is_dir() or not manifest.is_file():
        return False
    try:
        rows: list[tuple[str, str]] = []
        for line in manifest.read_text(encoding="utf-8").splitlines():
            match = re.fullmatch(r"([0-9a-f]{64})  (.+)", line)
            if match is None or portable_path_error(match.group(2)):
                return False
            rows.append((match.group(1), match.group(2)))
        paths = [path for _, path in rows]
        if not rows or paths != sorted(set(paths)):
            return False
        if not {"Contents/Info.plist", "Contents/MacOS/Helium"}.issubset(paths):
            return False
        actual = sorted(candidate.relative_to(app_root).as_posix() for candidate in app_root.rglob("*") if candidate.is_file())
        if paths != actual:
            return False
        return all(digest(app_root / path) == sha256 for sha256, path in rows)
    except (OSError, UnicodeError):
        return False


def run_two_macho_arm64_executable_valid(path: Path) -> bool:
    try:
        data = path.read_bytes()
        if len(data) < 32:
            return False
        magic, cpu_type, _cpu_subtype, file_type, command_count, command_bytes, _flags, _reserved = struct.unpack("<IiiIIIII", data[:32])
        if (magic, cpu_type, file_type) != (0xFEEDFACF, 0x0100000C, 0x2) or command_count == 0 or command_bytes < command_count * 8 or 32 + command_bytes > len(data):
            return False
        offset = 32
        command_end = 32 + command_bytes
        minimum_sizes = {
            0x2: 24, 0xB: 80, 0xC: 24, 0x18: 24, 0x19: 72,
            0x1B: 24, 0x1D: 16, 0x1F: 24, 0x20: 24, 0x22: 48,
            0x23: 24, 0x24: 16, 0x26: 16, 0x29: 16, 0x2B: 16,
            0x2D: 12, 0x32: 24, 0x8000001C: 12, 0x80000028: 24,
        }
        has_segment_64 = False
        has_entry_point = False
        for _ in range(command_count):
            command, command_size = struct.unpack("<II", data[offset:offset + 8])
            minimum_size = minimum_sizes.get(command, 8)
            if command_size < minimum_size or command_size % 8 != 0 or offset + command_size > command_end:
                return False
            if command == 0x19:
                section_count = struct.unpack("<I", data[offset + 64:offset + 68])[0]
                if command_size < 72 + section_count * 80:
                    return False
                has_segment_64 = True
            if command == 0x80000028:
                entry_offset = struct.unpack("<Q", data[offset + 8:offset + 16])[0]
                if entry_offset >= len(data):
                    return False
                has_entry_point = True
            offset += command_size
        return offset == command_end and has_segment_64 and has_entry_point
    except (OSError, struct.error):
        return False


def canonical_run_one_identity(root: Path, record: object) -> dict[str, object] | None:
    if not isinstance(record, dict) or record.get("status") != "captured":
        return None
    required = {"schema_version", "record_id", "run_id", "status", "stable_host_identity_sha256", "canonical_operator_id", "attestation"}
    attestation = record.get("attestation")
    if set(record) != required or record.get("schema_version") != 1 or record.get("record_id") != "run-01-canonical-identity" or record.get("run_id") != "run-01" or not isinstance(attestation, dict) or set(attestation) != {"path", "sha256"}:
        return None
    host, operator = record.get("stable_host_identity_sha256"), record.get("canonical_operator_id")
    if not isinstance(host, str) or re.fullmatch(r"[0-9a-f]{64}", host) is None or not isinstance(operator, str) or not operator.strip():
        return None
    path, sha256 = attestation.get("path"), attestation.get("sha256")
    if not isinstance(path, str) or path != "runs/run-01-identity-attestation.md" or not isinstance(sha256, str) or re.fullmatch(r"[0-9a-f]{64}", sha256) is None:
        return None
    target = root / path
    if run_two_path_has_symlink(root, target) or not target.is_file() or digest(target) != sha256:
        return None
    text = target.read_text(encoding="utf-8")
    if host not in text or operator not in text or "original Run 01" not in text:
        return None
    return record


def run_one_identity_errors(root: Path, record: object) -> list[str]:
    if record == RUN_ONE_IDENTITY_NOT_CAPTURED or canonical_run_one_identity(root, record) is not None:
        return []
    return ["run-01:canonical-identity-attestation-invalid"]


def run_two_completion_errors(run: dict[str, object], root: Path, run_one_identity: object, expected_pair: dict[str, str] | None) -> list[str]:
    completion = run.get("completion")
    if not isinstance(completion, dict):
        return ["run-02:completion-required-fields"]
    required = {"operator_packet", "run_01_identity", "machine", "operator", "source_pair", "build", "smoke", "artifacts", "custody_manifest", "candidate", "maintainer_review"}
    if set(completion) != required or any(not isinstance(completion.get(key), dict) for key in required):
        return ["run-02:completion-required-fields"]

    packet = completion["operator_packet"]
    identity_binding = completion["run_01_identity"]
    machine = completion["machine"]
    operator = completion["operator"]
    source_pair = completion["source_pair"]
    build = completion["build"]
    smoke = completion["smoke"]
    artifacts = completion["artifacts"]
    candidate = completion["candidate"]
    review = completion["maintainer_review"]
    assert all(isinstance(value, dict) for value in (packet, identity_binding, machine, operator, source_pair, build, smoke, artifacts, candidate, review))

    errors: list[str] = []
    custody_errors, custody_files = run_two_custody_manifest_errors(root, completion["custody_manifest"])
    errors.extend(custody_errors)
    if custody_errors:
        return errors
    identity = canonical_run_one_identity(root, run_one_identity)
    if identity is None:
        return ["run-02:canonical-run-01-identity-required"]
    packet_path = root / "run-02-operator-packet.md"
    captured_packet = custody_files.get(f"{RUN02_CUSTODY_PREFIX}operator-packet.md", {})
    if packet != {"path": "run-02-operator-packet.md", "sha256": RUN_TWO_PACKET_SHA256} or not packet_path.is_file() or digest(packet_path) != RUN_TWO_PACKET_SHA256 or captured_packet.get("sha256") != RUN_TWO_PACKET_SHA256:
        errors.append("run-02:operator-packet-sha-invalid")
    identity_path = root / "runs/run-01-identity.json"
    captured_identity = custody_files.get(f"{RUN02_CUSTODY_PREFIX}run-01-identity.json", {})
    if identity_binding != {"path": "runs/run-01-identity.json", "sha256": digest(identity_path) if identity_path.is_file() else None} or captured_identity.get("sha256") != identity_binding.get("sha256"):
        errors.append("run-02:canonical-run-01-identity-binding-invalid")
    machine_paths = (("stable_host_identity_path", "stable_host_identity_file_sha256"), ("toolchain_path", "toolchain_sha256"))
    stable_identity_path = root / str(machine.get("stable_host_identity_path"))
    try:
        stable_identity = dict(line.split("=", 1) for line in stable_identity_path.read_text(encoding="utf-8").splitlines() if "=" in line)
    except (OSError, UnicodeError):
        stable_identity = {}
    if machine.get("architecture") != "arm64" or machine.get("distinct_from_run_01") is not True or any(not run_two_file_matches(root, custody_files, machine.get(path), machine.get(sha)) for path, sha in machine_paths) or stable_identity != {"derivation_version": "dunton-helium-run-02-io-platform-uuid-v1", "io_platform_uuid_sha256": machine.get("stable_host_identity_sha256")} or not isinstance(machine.get("stable_host_identity_sha256"), str) or re.fullmatch(r"[0-9a-f]{64}", machine["stable_host_identity_sha256"]) is None or machine.get("stable_host_identity_sha256") == identity.get("stable_host_identity_sha256"):
        errors.append("run-02:distinct-machine-fingerprint-required")
    if operator.get("distinct_from_run_01") is not True or not isinstance(operator.get("id"), str) or not operator["id"].strip() or operator.get("id") == identity.get("canonical_operator_id") or operator.get("run_01_operator_id") != identity.get("canonical_operator_id") or not isinstance(operator.get("attestation"), str) or "different human operator from Run 01" not in operator["attestation"]:
        errors.append("run-02:distinct-operator-attestation-required")
    if expected_pair is None or source_pair != expected_pair:
        errors.append("run-02:exact-pins-required")
    required_build = {"status": "passed", "exit_code": 0, "command": "./build.sh arm64", "clean_trees": True}
    build_hashes = ("log_sha256", "timing_sha256")
    if any(build.get(key) != value for key, value in required_build.items()) or any(not run_two_file_matches(root, custody_files, build.get(path), build.get(sha)) for path, sha in (("log_path", "log_sha256"), ("timing_path", "timing_sha256"))) or any(not isinstance(build.get(key), str) or re.fullmatch(r"[0-9a-f]{64}", build[key]) is None for key in build_hashes):
        errors.append("run-02:build-evidence-required")
    required_smoke_paths = ("browser_pid_path", "cdp_version_path", "https_page_path", "second_tab_path", "final_tab_path", "natural_shutdown_path", "post_close_process_path", "crash_scan_path", "fatal_log_path", "netlog_path", "child_process_path", "port_ownership_path")
    smoke_hashes = smoke.get("evidence_sha256")
    if smoke.get("status") != "passed" or not isinstance(smoke_hashes, dict) or set(smoke_hashes) != set(required_smoke_paths) or any(not run_two_file_matches(root, custody_files, smoke.get(key), smoke_hashes.get(key)) for key in required_smoke_paths):
        errors.append("run-02:smoke-evidence-required")
    artifact_pairs = (("executable_path", "executable_sha256"), ("bundle_manifest_path", "bundle_manifest_sha256"), ("dmg_path", "dmg_sha256"), ("executable_file_path", "executable_file_sha256"), ("dmg_verify_path", "dmg_verify_sha256"))
    if any(not run_two_file_matches(root, custody_files, artifacts.get(path), artifacts.get(sha)) for path, sha in artifact_pairs) or not run_two_bundle_manifest_valid(root, artifacts.get("executable_path"), artifacts.get("bundle_manifest_path")):
        errors.append("run-02:artifact-hashes-required")
    def text(path: object, missing: str = "") -> str:
        if not isinstance(path, str):
            return missing
        target = root / path
        try:
            return target.read_text(encoding="utf-8") if target.is_file() else missing
        except (OSError, UnicodeError):
            return missing

    comparison_path, comparison_sha256 = artifacts.get("comparison_path"), artifacts.get("comparison_sha256")
    comparison_text = text(comparison_path)
    if not run_two_file_matches(root, custody_files, comparison_path, comparison_sha256) or not run_two_comparison_valid(comparison_text):
        errors.append("run-02:artifact-difference-explanation-required")
    child_text = text(smoke.get("child_process_path"))
    port_text = text(smoke.get("port_ownership_path"))
    shutdown_text = text(smoke.get("natural_shutdown_path"))
    post_close_text = text(smoke.get("post_close_process_path"))
    crash_text = text(smoke.get("crash_scan_path"))
    fatal_text = text(smoke.get("fatal_log_path"), "missing")
    try:
        browser_pid = (root / str(smoke.get("browser_pid_path"))).read_text(encoding="utf-8").strip()
        version = json.loads((root / str(smoke.get("cdp_version_path"))).read_text(encoding="utf-8"))
        initial = json.loads((root / str(smoke.get("https_page_path"))).read_text(encoding="utf-8"))
        two_tabs = json.loads((root / str(smoke.get("second_tab_path"))).read_text(encoding="utf-8"))
        final_tabs = json.loads((root / str(smoke.get("final_tab_path"))).read_text(encoding="utf-8"))
        executable_bytes = (root / str(artifacts.get("executable_path"))).read_bytes()
        mach_o = run_two_macho_arm64_executable_valid(root / str(artifacts.get("executable_path")))
        websocket = version.get("webSocketDebuggerUrl") if isinstance(version, dict) else None
        websocket_match = re.fullmatch(r"ws://127\.0\.0\.1:(\d+)/.+", websocket) if isinstance(websocket, str) else None
        cdp_ok = isinstance(version, dict) and isinstance(version.get("Browser"), str) and version["Browser"].startswith("Helium/") and isinstance(version.get("Protocol-Version"), str) and version["Protocol-Version"] and websocket_match is not None
        pages = lambda value: [item for item in value if isinstance(item, dict) and item.get("type") == "page"] if isinstance(value, list) else []
        tabs_ok = all(isinstance(value, list) for value in (initial, two_tabs, final_tabs)) and any(page.get("url") == "https://example.com/" and page.get("title") == "Example Domain" for page in pages(initial)) and {page.get("url") for page in pages(two_tabs)} >= {"https://example.com/", "https://example.org/"} and len(pages(final_tabs)) == 1 and pages(final_tabs)[0].get("url") == "https://example.com/"
        process_ok = browser_pid.isdigit() and websocket_match is not None and re.search(rf"(?m)^\s*{re.escape(browser_pid)}\s+.*Helium.*--user-data-dir=", child_text) is not None and re.search(rf"(?m)^\S+\s+{re.escape(browser_pid)}\s+.*\bTCP\s+[^\s]*:{re.escape(websocket_match.group(1))}\s+\(LISTEN\)$", port_text) is not None
        build_log = (root / str(build.get("log_path"))).read_text(encoding="utf-8")
        timing = (root / str(build.get("timing_path"))).read_text(encoding="utf-8")
        build_ok = re.search(r"(?m)^\[57102/57102\]\s+", build_log) is not None and not re.search(r"(?im)(FAILED|ninja: build stopped|^error:)", build_log) and "entrypoint=./build.sh arm64" in timing and "exit_code=0" in timing
        executable_file = (root / str(artifacts.get("executable_file_path"))).read_text(encoding="utf-8")
        dmg_verify = (root / str(artifacts.get("dmg_verify_path"))).read_text(encoding="utf-8")
        artifact_ok = mach_o and re.search(r"Mach-O.*arm64", executable_file, re.I) is not None and "hdiutil: verify:" in dmg_verify and "VALID" in dmg_verify
    except (OSError, UnicodeError, ValueError, json.JSONDecodeError, struct.error):
        cdp_ok = tabs_ok = process_ok = build_ok = artifact_ok = False
    if not (cdp_ok and tabs_ok and process_ok and build_ok and artifact_ok):
        errors.append("run-02:semantic-evidence-invalid")
    if not process_ok or "browser_close_acknowledged=true" not in shutdown_text or "fallback_cleanup=false" not in shutdown_text or "post_close_process_absent=true" not in post_close_text or crash_text or fatal_text:
        errors.append("run-02:smoke-process-or-crash-evidence-invalid")
    if not run_two_file_matches(root, custody_files, candidate.get("path"), candidate.get("sha256")):
        errors.append("run-02:candidate-evidence-invalid")
    else:
        try:
            candidate_json = json.loads((root / str(candidate["path"])).read_text(encoding="utf-8"), object_pairs_hook=unique_object)
        except (UnicodeError, DuplicateKeyError, json.JSONDecodeError):
            candidate_json = {}
        if not isinstance(candidate_json, dict) or candidate_json.get("status") != "unreviewed-candidate" or "maintainer_review" in candidate_json:
            errors.append("run-02:candidate-evidence-invalid")
    if not run_two_file_matches(root, custody_files, review.get("path"), review.get("sha256")):
        errors.append("run-02:maintainer-review-required")
    else:
        try:
            review_text = (root / str(review["path"])).read_text(encoding="utf-8")
        except (OSError, UnicodeError):
            review_text = ""
        identity_sha256 = identity_binding.get("sha256")
        stable_host_identity = identity.get("stable_host_identity_sha256")
        canonical_operator = identity.get("canonical_operator_id")
        if not all(isinstance(value, str) for value in (identity_sha256, stable_host_identity, canonical_operator)) or "# Maintainer review" not in review_text or "Reviewed by:" not in review_text or "independently reviewed the operator capture" not in review_text or identity_sha256 not in review_text or stable_host_identity not in review_text or canonical_operator not in review_text or "unreviewed-candidate" in review_text:
            errors.append("run-02:maintainer-review-required")
    return errors


def run_two_packet_errors(root: Path) -> list[str]:
    packet = root / "run-02-operator-packet.md"
    if not packet.is_file():
        return ["run-02:operator-packet-missing"]
    if digest(packet) != RUN_TWO_PACKET_SHA256:
        return ["run-02:operator-packet-integrity-invalid"]
    for name, expected_sha256 in RUN_TWO_PACKET_DEPENDENCIES.items():
        dependency = root / name
        if not dependency.is_file():
            return ["run-02:operator-packet-dependency-missing"]
        if digest(dependency) != expected_sha256:
            return ["run-02:operator-packet-dependency-integrity-invalid"]
    return []


def optional_replay(run: object, root: Path, run_one_identity: object, expected_pair: dict[str, str] | None) -> dict[str, object]:
    if expected_pair is None:
        return {"status": "rejected", "errors": ["run-02:source-authority-invalid"]}
    expected = {"schema_version": 1, "run_id": "run-02", "mode": "independent-replay", "status": "not-attempted", "attempted": False, "reason": "independent-second-physical-apple-silicon-mac-and-human-operator-unavailable", "historical_feasibility_artifact_id": "run-02-feasibility", "historical_feasibility_status": "diagnostic-only", "requirements": {"physical_host": "different Apple Silicon Mac from Run 01", "operator": "independent human operator", "same_pinned_pair": expected_pair}}
    if run == expected:
        return {"status": "not-attempted", "errors": []}
    completed_keys = {"schema_version", "run_id", "mode", "status", "attempted", "reason", "completion"}
    if isinstance(run, dict) and set(run) == completed_keys and run.get("schema_version") == 1 and run.get("run_id") == "run-02" and run.get("mode") == "independent-replay" and run.get("status") == "passed" and run.get("attempted") is True and run.get("reason") == "completed":
        errors = sorted(set(run_two_completion_errors(run, root, run_one_identity, expected_pair)))
        return {"status": "passed" if not errors else "rejected", "errors": errors}
    return {"status": "rejected", "errors": ["run-02:independent-replay-record-invalid"]}


def scoped_verdicts(blockers: list[str], unknowns: list[object], ledger: object) -> dict[str, dict[str, object]]:
    """Separate unchanged-upstream proof from derivative distribution duties."""
    unknown_by_id = {
        row.get("id"): row for row in unknowns
        if isinstance(row, dict) and isinstance(row.get("id"), str)
    }
    baseline: list[str] = []
    distribution: list[str] = []
    for blocker in blockers:
        if not blocker.startswith("ledger-unknown:"):
            baseline.append(blocker)
            continue
        row = unknown_by_id.get(blocker.removeprefix("ledger-unknown:"))
        category = row.get("category") if isinstance(row, dict) else None
        if category in BASELINE_UNKNOWN_CATEGORIES:
            baseline.append(blocker)
        elif category in DISTRIBUTION_UNKNOWN_CATEGORIES:
            distribution.append(blocker)
        else:
            baseline.append(blocker)

    for identifier, row in unknown_by_id.items():
        if row.get("disposition") != "release-blocking":
            continue
        category = row.get("category")
        if category in DISTRIBUTION_UNKNOWN_CATEGORIES:
            distribution.append(f"ledger-unknown:{identifier}")
        elif category in BASELINE_UNKNOWN_CATEGORIES:
            baseline.append(f"ledger-unknown:{identifier}")

    assets = ledger.get("assets", []) if isinstance(ledger, dict) else []
    asset_replacements = sum(
        1 for row in assets
        if isinstance(row, dict) and row.get("disposition") in {"replace", "release-blocking"}
    )
    if asset_replacements:
        distribution.append(f"distribution:assets-require-replacement:{asset_replacements}")
    endpoints = ledger.get("endpoints", []) if isinstance(ledger, dict) else []
    endpoint_remediation = sum(
        1 for row in endpoints
        if isinstance(row, dict) and row.get("disposition") in {"replace", "disable", "release-blocking"}
    )
    if endpoint_remediation:
        distribution.append(f"distribution:endpoints-require-remediation:{endpoint_remediation}")
    return {
        "baseline": {"verdict": "NO-GO" if baseline else "GO", "blockers": sorted(set(baseline))},
        "distribution": {"verdict": "NO-GO" if distribution else "GO", "blockers": sorted(set(distribution))},
    }


def us03_inventory_valid(ledger: object) -> bool:
    if not isinstance(ledger, dict):
        return False
    patches = ledger.get("patches")
    licences = ledger.get("licences_and_notices")
    unknowns = ledger.get("unknowns")
    if not all(isinstance(rows, list) and rows for rows in (patches, licences, unknowns)):
        return False
    classified = [*patches, *licences]
    if any(
        not isinstance(row, dict)
        or not isinstance(row.get("id"), str)
        or not isinstance(row.get("provenance"), str)
        or row.get("disposition") not in ALLOWED_DISPOSITIONS
        for row in classified
    ):
        return False
    return all(
        isinstance(row, dict)
        and isinstance(row.get("id"), str)
        and isinstance(row.get("category"), str)
        and isinstance(row.get("provenance"), str)
        and row.get("disposition") == "release-blocking"
        for row in unknowns
    )


def us04_disposition_valid(ledger: object) -> bool:
    if not isinstance(ledger, dict):
        return False
    assets = ledger.get("assets")
    endpoints = ledger.get("endpoints")
    if not all(isinstance(rows, list) and rows for rows in (assets, endpoints)):
        return False
    return all(
        isinstance(row, dict)
        and isinstance(row.get("id"), str)
        and isinstance(row.get("provenance"), str)
        and row.get("disposition") in ALLOWED_DISPOSITIONS
        for row in [*assets, *endpoints]
    )


def us01_official_pins_valid(inventory: object) -> bool:
    if not isinstance(inventory, dict):
        return False
    if "source_authority" in inventory:
        try:
            source_authority_observations(inventory)
        except ValueError:
            return False
        return not approved_candidate_authority_errors(inventory["source_authority"])
    metadata = inventory.get("primary_metadata")
    selected_pair = inventory.get("selected_pair")
    relation = inventory.get("selected_pair_relation")
    authority_classes = inventory.get("authority_classes")
    inputs = inventory.get("inputs")
    if not all(isinstance(value, (list, dict)) for value in (metadata, selected_pair, relation, authority_classes, inputs)):
        return False
    assert isinstance(metadata, list)
    assert isinstance(selected_pair, dict)
    assert isinstance(relation, dict)
    assert isinstance(authority_classes, list)
    assert isinstance(inputs, list)

    metadata_by_id = {
        row.get("artifact_id"): row
        for row in metadata
        if isinstance(row, dict) and isinstance(row.get("artifact_id"), str)
    }
    core = selected_pair.get("core")
    packaging = selected_pair.get("packaging")
    core_metadata = metadata_by_id.get("helium-release-metadata")
    packaging_metadata = metadata_by_id.get("helium-macos-release-metadata-page-1")
    if not all(isinstance(value, dict) for value in (core, packaging, core_metadata, packaging_metadata)):
        return False
    assert isinstance(core, dict)
    assert isinstance(packaging, dict)
    assert isinstance(core_metadata, dict)
    assert isinstance(packaging_metadata, dict)

    expected_core = {
        "repository": "https://github.com/imputnet/helium.git",
        "tag": "0.15.7",
        "version": "0.15.7",
        "commit": CORE,
    }
    expected_packaging = {
        "repository": "https://github.com/imputnet/helium-macos.git",
        "tag": "0.15.7.1",
        "version": "0.15.7.1",
        "commit": PACKAGING,
    }
    for selected, metadata_row, expected in (
        (core, core_metadata, expected_core),
        (packaging, packaging_metadata, expected_packaging),
    ):
        if any(selected.get(key) != value for key, value in expected.items()):
            return False
        if any(metadata_row.get(key) != value for key, value in expected.items() if key != "commit") or metadata_row.get("peeled_commit") != expected["commit"]:
            return False

    if relation != {
        "core_repository": expected_core["repository"],
        "core_tag": expected_core["tag"],
        "core_version": expected_core["version"],
        "packaging_repository": expected_packaging["repository"],
        "packaging_tag": expected_packaging["tag"],
        "packaging_version": expected_packaging["version"],
        "packaging_manifest_artifact_id": "packaging-core-pin",
    }:
        return False

    authority = next((row for row in authority_classes if isinstance(row, dict) and row.get("id") == "latest-stable-source-pair"), None)
    core_input_id = f"git:https://github.com/imputnet/helium.git@{CORE}"
    packaging_input_id = f"git:https://github.com/imputnet/helium-macos.git@{PACKAGING}"
    if not isinstance(authority, dict) or authority.get("selected_commit") != PACKAGING or authority.get("derived_input_ids") != [core_input_id, packaging_input_id]:
        return False
    input_by_id = {row.get("id"): row for row in inputs if isinstance(row, dict) and isinstance(row.get("id"), str)}
    core_input = input_by_id.get(core_input_id)
    if not isinstance(core_input, dict) or core_input.get("revision") != CORE:
        return False
    packaging_input = input_by_id.get(packaging_input_id)
    return isinstance(packaging_input, dict) and packaging_input.get("revision") == PACKAGING


def us08_verdict_valid(verdict: object, blockers: object, verdicts: object) -> bool:
    if not isinstance(verdict, str) or not isinstance(blockers, list) or any(not isinstance(item, str) for item in blockers):
        return False
    if not isinstance(verdicts, dict) or set(verdicts) != {"baseline", "distribution"}:
        return False
    baseline = verdicts["baseline"]
    distribution = verdicts["distribution"]
    if not isinstance(baseline, dict) or not isinstance(distribution, dict):
        return False
    baseline_blockers = baseline.get("blockers")
    distribution_blockers = distribution.get("blockers")
    if not isinstance(baseline_blockers, list) or not isinstance(distribution_blockers, list) or any(not isinstance(item, str) for item in [*baseline_blockers, *distribution_blockers]):
        return False
    if verdict != baseline.get("verdict") or blockers != baseline_blockers:
        return False
    if (baseline.get("verdict") == "GO") != (not baseline_blockers):
        return False
    if distribution.get("verdict") != "NO-GO" or not distribution_blockers:
        return False
    return True


def evaluate(root: Path) -> dict[str, object]:
    malformed: list[str] = []
    inventory = load(root, "source-inventory.json", malformed)
    ledger = load(root, "inherited-ledger.json", malformed)
    retained = load(root, "retained-artifacts.json", malformed)
    run1 = load(root, "runs/run-01.json", malformed)
    run1_identity = load(root, "runs/run-01-identity.json", malformed)
    run2 = load(root, "runs/run-02.json", malformed)
    audit = load(root, AUDIT_RECORD, malformed)
    blockers: list[str] = []
    blockers.extend(consistency_seal_errors(root))
    records = {
        "source-inventory.json": inventory,
        "inherited-ledger.json": ledger,
        "retained-artifacts.json": retained,
        "runs/run-01.json": run1,
        "runs/run-01-identity.json": run1_identity,
        "runs/run-02.json": run2,
        AUDIT_RECORD: audit,
    }
    for name, expected_version in EXPECTED_SCHEMA_VERSIONS.items():
        record = records[name]
        if not isinstance(record, dict) or record.get("schema_version") != expected_version:
            malformed.append(f"{name}:schema-version")
    duplicate_artifact_errors = retained_artifact_errors(retained)
    malformed.extend(duplicate_artifact_errors)
    artifacts = {} if duplicate_artifact_errors else ({row.get("id"): row for row in retained.get("artifacts", []) if isinstance(row, dict) and isinstance(row.get("id"), str)} if isinstance(retained, dict) else {})
    blockers.extend("source:retained-artifacts-duplicate-id" for _ in duplicate_artifact_errors)
    try:
        expected_pair = expected_source_pair(inventory)
    except ValueError:
        expected_pair = None
    if not us01_official_pins_valid(inventory): blockers.append("source:official-pins-invalid")
    blockers.extend(source_closure_errors(inventory, artifacts, expected_pair))
    contract = inventory.get("official_run_contract", {}) if isinstance(inventory, dict) else {}
    historical_baseline = inventory.get("historical_baseline") if isinstance(inventory, dict) else None
    if not isinstance(historical_baseline, dict) or historical_baseline.get("core_version") != "0.15.6" or historical_baseline.get("packaging_version") != "0.15.6.1" or historical_baseline.get("disposition") != "superseded-feasibility-evidence":
        blockers.append("source:historical-route-not-explicitly-ineligible")
    procedure = (root / "build-procedure.md").read_text(encoding="utf-8") if (root / "build-procedure.md").is_file() else ""
    blockers.extend(procedure_errors(procedure, expected_pair))
    blockers.extend(official_run_errors(run1, artifacts, expected_pair))
    blockers.extend(bundle_fetch_audit_errors(root, run1, artifacts))
    manifest = inventory.get("official_run_contract", {}).get("portable_bundle_manifest", {}) if isinstance(inventory, dict) else {}
    blockers.extend(f"run-01:{item}" for item in portable_manifest_errors(manifest, artifacts))
    identity_errors = run_one_identity_errors(root, run1_identity)
    blockers.extend(identity_errors)
    malformed.extend(f"runs/run-01-identity.json:{item.removeprefix('run-01:')}" for item in identity_errors)
    optional = optional_replay(run2, root, run1_identity, expected_pair)
    unknowns = ledger.get("unknowns", []) if isinstance(ledger, dict) else []
    release_unknowns = [row for row in unknowns if isinstance(row, dict) and row.get("disposition") == "release-blocking"]
    categories = {row.get("category") for row in release_unknowns}
    if len(unknowns) != 3 or len(release_unknowns) != 3 or categories != UNKNOWN_CATEGORIES or {row.get("id") for row in release_unknowns} != UNKNOWN_IDS or {row.get("id"): (row.get("category"), row.get("disposition")) for row in release_unknowns} != UNKNOWN_CONTRACT: blockers.append("ledger:three-distribution-scope-blockers-required")
    if any("pch failure" in str(row.get("observed_facts", "")).lower() or "no valid application exists" in str(row.get("observed_facts", "")).lower() or "no app exists" in str(row.get("observed_facts", "")).lower() for row in release_unknowns): blockers.append("ledger:active-unknown-stale-pch-or-no-app-claim")
    blockers = sorted(set(blockers))
    verdicts = scoped_verdicts(blockers, unknowns, ledger)
    run_one_valid = not any(item.startswith("run-01:") for item in blockers)
    run_two_valid = not any(item.startswith("run-02:") for item in blockers)
    baseline_malformed = [item for item in malformed if not item.startswith("runs/run-02.json")]
    stories = {
        "US-01": "satisfied" if not any(item == "source:official-pins-invalid" for item in blockers) else "blocked",
        "US-02": "satisfied" if not any(item.startswith("source:") or item.startswith("source-input-retention:") for item in blockers) else "blocked",
        "US-03": "satisfied" if not baseline_malformed and us03_inventory_valid(ledger) else "blocked",
        "US-04": "satisfied" if not baseline_malformed and us04_disposition_valid(ledger) else "blocked",
        "US-05": "satisfied" if run_one_valid else "blocked",
        "US-06": "satisfied" if run_one_valid else "blocked",
        "US-07": "satisfied" if run_two_valid else "blocked",
        "US-08": "satisfied" if not baseline_malformed and us08_verdict_valid(verdicts["baseline"]["verdict"], blockers, verdicts) else "blocked",
    }
    return {"schema_version": 2, "status": "malformed" if malformed else "valid", "verdict": verdicts["baseline"]["verdict"], "verdicts": verdicts, "blockers": blockers, "malformed": malformed, "stories": stories, "optional_replay": optional, "official_build": "passed" if run_one_valid else "invalid", "evidence_file_sha256": {name: digest(root / name) for name in RECORDS if (root / name).is_file()}}


def generated_outputs(root: Path, result: dict[str, object]) -> dict[str, bytes]:
    verdict = json.dumps(result, indent=2, sort_keys=True).encode() + b"\n"
    build = result.get("official_build", "invalid")
    smoke = result.get("stories", {}).get("US-06", "blocked") if isinstance(result.get("stories"), dict) else "blocked"
    verdicts = result.get("verdicts", {}) if isinstance(result.get("verdicts"), dict) else {}
    baseline = verdicts.get("baseline", {}) if isinstance(verdicts.get("baseline"), dict) else {}
    distribution = verdicts.get("distribution", {}) if isinstance(verdicts.get("distribution"), dict) else {}
    optional = result.get("optional_replay", {}) if isinstance(result.get("optional_replay"), dict) else {}
    baseline_blockers = baseline.get("blockers", []) if isinstance(baseline.get("blockers"), list) else []
    distribution_blockers = distribution.get("blockers", []) if isinstance(distribution.get("blockers"), list) else []
    optional_errors = optional.get("errors", []) if isinstance(optional.get("errors"), list) else []
    lines = ["# Helium upstream baseline evidence", "", "## Structured outcome", "", f"- Official `./build.sh arm64` build: {build}" + (" (exit 0; GN 31,276; Ninja 57,102/57,102)." if build == "passed" else "."), f"- Run 01 smoke: {smoke}" + (" by canonical raw `run-01/smoke` artifacts using `--use-mock-keychain`." if smoke == "satisfied" else "."), "- The mock/in-memory Keychain smoke proves startup, HTTPS navigation, tab lifecycle, and shutdown only; it does not prove real macOS Keychain integration, credential persistence, or default end-user launch behavior.", "- Failed no-switch attempts and the superseded 0.15.6 run remain historical diagnostic evidence only.", "- The compact Run 01 build/source closure is bound to the current candidate closure artifact and sealed build log. Runtime endpoint semantics remain distribution-scoped and do not claim source-input closure.", "", "## Optional replay assurance", "", f"**{optional.get('status', 'rejected')}** — independent Run 02 execution is optional assurance and does not alter baseline readiness.", ""] + [f"- `{error}`" for error in optional_errors if isinstance(error, str)] + ["", "## Baseline verdict", "", f"**{baseline.get('verdict', 'NO-GO')}** — unchanged-upstream reproducibility only.", ""] + [f"- `{blocker}`" for blocker in baseline_blockers] + ["", "## Distribution verdict", "", f"**{distribution.get('verdict', 'NO-GO')}** — Dunton derivative and public-distribution obligations.", ""] + [f"- `{blocker}`" for blocker in distribution_blockers] + ["", "In-file SHA-256 digests are consistency seals: they detect accidental or single-artifact drift, not coordinated changes by an authorized editor. Git commit/release attestation is the later external integrity boundary.", "", "Baseline readiness does not clear the distribution NO-GO."]
    retained = load(root, "retained-artifacts.json", [])
    duplicate_artifact_errors = retained_artifact_errors(retained)
    artifacts = {} if duplicate_artifact_errors else ({row.get("id"): row for row in retained.get("artifacts", []) if isinstance(row, dict) and isinstance(row.get("id"), str)} if isinstance(retained, dict) else {})
    audit = json.dumps(bundle_fetch_audit(root, artifacts), indent=2, sort_keys=True).encode() + b"\n"
    return {AUDIT_RECORD: audit, "verdict.json": verdict, "README.md": ("\n".join(lines) + "\n").encode()}


def derive(root: Path) -> dict[str, object]:
    result = evaluate(root)
    outputs = generated_outputs(root, result)
    (root / AUDIT_RECORD).parent.mkdir(parents=True, exist_ok=True)
    (root / AUDIT_RECORD).write_bytes(outputs[AUDIT_RECORD])
    result = evaluate(root)
    for name, payload in generated_outputs(root, result).items():
        (root / name).parent.mkdir(parents=True, exist_ok=True)
        (root / name).write_bytes(payload)
    return result


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--derive", action="store_true")
    parser.add_argument("--scan-frozen-tree", action="store_true")
    parser.add_argument("--core-root", type=Path)
    parser.add_argument("--packaging-root", type=Path)
    parser.add_argument("--output-root", type=Path)
    args = parser.parse_args()
    if args.scan_frozen_tree:
        if args.check or args.derive:
            parser.error("--scan-frozen-tree cannot be combined with --check or --derive")
        if args.core_root is None or args.packaging_root is None or args.output_root is None:
            parser.error("--scan-frozen-tree requires --core-root, --packaging-root, and --output-root")
        print(json.dumps(scan_frozen_tree(args.core_root, args.packaging_root, args.output_root), indent=2, sort_keys=True))
        return 0
    if args.core_root is not None or args.packaging_root is not None or args.output_root is not None:
        parser.error("tree roots require --scan-frozen-tree")
    root = Path(__file__).resolve().parent
    result = evaluate(root)
    if args.derive:
        derive(root)
    if args.check:
        for name, expected in generated_outputs(root, result).items():
            if not (root / name).is_file() or (root / name).read_bytes() != expected:
                print(f"stale-generated-output:{name}", file=sys.stderr)
                return 1
        if result.get("status") != "valid":
            print(f"evidence-status:{result.get('status')}", file=sys.stderr)
            return 1
    print(json.dumps(result, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
