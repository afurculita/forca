from __future__ import annotations

import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import struct
import sys
import tempfile
import unittest
from unittest import mock

try:
    from . import validate_evidence as evidence
except ImportError:
    import validate_evidence as evidence

sys.modules.setdefault("validate_evidence", evidence)


PACKAGE = Path(__file__).resolve().parent
FEATURE = PACKAGE.parent


class EvidenceValidatorTest(unittest.TestCase):
    @staticmethod
    def minimal_arm64_execute(*commands: bytes) -> bytes:
        command_bytes = b"".join(commands)
        return struct.pack("<IiiIIIII", 0xFEEDFACF, 0x0100000C, 0, 0x2, len(commands), len(command_bytes), 0, 0) + command_bytes + b"\0" * 8

    @staticmethod
    def segment_64() -> bytes:
        return struct.pack("<II16sQQQQiiII", 0x19, 72, b"__TEXT\0", 0, 0x1000, 0, 0, 7, 5, 0, 0)

    @staticmethod
    def main_command(entry_offset: int = 128) -> bytes:
        return struct.pack("<IIQQ", 0x80000028, 24, entry_offset, 0)

    def copy_package(self, destination: Path) -> None:
        for name in (*evidence.RECORDS, "README.md", "verdict.json"):
            source = PACKAGE / name
            target = destination / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target)

    def read(self, path: Path) -> dict[str, object]:
        return json.loads(path.read_text(encoding="utf-8"))

    def write(self, path: Path, value: object) -> None:
        path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf-8")

    def test_frozen_tree_scanner_writes_canonical_complete_ledgers(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            core = root / "core"
            packaging = root / "packaging"
            output = root / "output"

            fixtures = {
                core: {
                    "LICENSE": "core licence\n",
                    "patches/series": "upstream-fixes/z-last.patch\n",
                    "patches/upstream-fixes/z-last.patch": "fetch https://example.invalid/input\n",
                    "resources/logo.png": b"\x89PNG\r\n\x1a\n",
                    "resources/logo.svg": "<svg/>\n",
                    "runtime.txt": "const endpoint = new URL('https://example.invalid');\nplain https://example.org/\n",
                },
                packaging: {
                    "LICENSE.ungoogled_chromium": "packaging licence\n",
                    "patches/series": "upstream-fixes/a-first.patch\n",
                    "patches/upstream-fixes/a-first.patch": "patch body\n",
                    "resources/app.icns": b"\x00\x01\x02\x03",
                },
            }
            origins = {
                core: "https://github.com/imputnet/helium.git",
                packaging: "https://github.com/imputnet/helium-macos.git",
            }
            commits: dict[Path, str] = {}
            for repository, files in fixtures.items():
                for relative, contents in files.items():
                    target = repository / relative
                    target.parent.mkdir(parents=True, exist_ok=True)
                    if isinstance(contents, bytes):
                        target.write_bytes(contents)
                    else:
                        target.write_text(contents, encoding="utf-8")
                subprocess.run(["git", "init", "-q", repository], check=True)
                subprocess.run(["git", "-C", repository, "remote", "add", "origin", origins[repository]], check=True)
                subprocess.run(["git", "-C", repository, "add", "."], check=True)
                subprocess.run(
                    ["git", "-C", repository, "-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", "fixture"],
                    check=True,
                )
                commits[repository] = subprocess.run(
                    ["git", "-C", repository, "rev-parse", "HEAD"],
                    check=True,
                    capture_output=True,
                    text=True,
                ).stdout.strip()

            scan = subprocess.run(
                [
                    sys.executable,
                    PACKAGE / "validate_evidence.py",
                    "--scan-frozen-tree",
                    "--core-root",
                    core,
                    "--packaging-root",
                    packaging,
                    "--output-root",
                    output,
                ],
                capture_output=True,
                text=True,
            )
            self.assertEqual(0, scan.returncode, scan.stderr)

            scans = output / "frozen-tree-scans"
            expected_counts = {
                "patches.jsonl": 4,
                "licences-notices.jsonl": 2,
                "source-assets.jsonl": 3,
                "endpoints.jsonl": 5,
            }
            for name, expected_count in expected_counts.items():
                lines = (scans / name).read_text(encoding="utf-8").splitlines()
                self.assertEqual(expected_count, len(lines))
                self.assertEqual(sorted(lines), lines)
                self.assertEqual(lines, [json.dumps(json.loads(line), sort_keys=True) for line in lines])

            patches = [json.loads(line) for line in (scans / "patches.jsonl").read_text(encoding="utf-8").splitlines()]
            upstream = [row for row in patches if row["series_path"] == "patches/upstream-fixes"]
            self.assertEqual([0, 1], sorted(row["series_index"] for row in upstream))
            self.assertEqual({commits[core], commits[packaging]}, {row["commit"] for row in patches})

            endpoints = [json.loads(line) for line in (scans / "endpoints.jsonl").read_text(encoding="utf-8").splitlines()]
            self.assertEqual(
                {("binary-unrepresentable", "build"), ("constructed", "build"), ("constructed", "runtime"), ("literal", "runtime")},
                {(row["candidate_kind"], row["phase"]) for row in endpoints},
            )

    def captured_run_one_identity(self, root: Path) -> dict[str, object]:
        host_identity = "1" * 64
        operator_id = "run-01-operator"
        attestation = root / "runs/run-01-identity-attestation.md"
        attestation.write_text(f"I attest this binds the original Run 01 stable host identity {host_identity} to canonical operator {operator_id}.\n", encoding="utf-8")
        record = {"schema_version": 1, "record_id": "run-01-canonical-identity", "run_id": "run-01", "status": "captured", "stable_host_identity_sha256": host_identity, "canonical_operator_id": operator_id, "attestation": {"path": "runs/run-01-identity-attestation.md", "sha256": evidence.digest(attestation)}}
        self.write(root / "runs/run-01-identity.json", record)
        return record

    def completed_run_two_fixture(self, root: Path, *, capture_run_one_identity: bool = True) -> dict[str, object]:
        if capture_run_one_identity:
            self.captured_run_one_identity(root)
        else:
            self.write(root / "runs/run-01-identity.json", evidence.RUN_ONE_IDENTITY_NOT_CAPTURED)
        identity = self.read(root / "runs/run-01-identity.json")
        custody = root / "runs" / "run-02-custody"
        files = {
            "operator-packet.md": (root / "run-02-operator-packet.md").read_text(encoding="utf-8"),
            "run-01-identity.json": (root / "runs/run-01-identity.json").read_text(encoding="utf-8"),
            "host/fingerprint.txt": "run-02-physical-arm64-host\n",
            "host/stable-identity.txt": "derivation_version=dunton-helium-run-02-io-platform-uuid-v1\nio_platform_uuid_sha256=" + "2" * 64 + "\n",
            "toolchain/fingerprint.txt": "Xcode test fixture\n",
            "metadata/checkout-identities.txt": f"core={evidence.CORE}\npackaging={evidence.PACKAGING}\n",
            "logs/official-build.log": "[57102/57102] LINK Helium\n",
            "metadata/build-timing.txt": "entrypoint=./build.sh arm64\nexit_code=0\n",
            "artifacts/Helium.app/Contents/MacOS/Helium": "fixture executable\n",
            "artifacts/Helium.dmg": "fixture dmg\n",
            "artifacts/executable-file.txt": "Helium: Mach-O 64-bit executable arm64\n",
            "artifacts/dmg-verify.txt": "hdiutil: verify: checksum of partition is VALID\n",
            "smoke/browser.pid": "4242\n",
            "smoke/cdp-version.json": '{"Browser":"Helium/151.0.0.0","Protocol-Version":"1.3","webSocketDebuggerUrl":"ws://127.0.0.1:9510/devtools/browser/fixture"}\n',
            "smoke/cdp-targets-initial.json": '[{"type":"page","url":"https://example.com/","title":"Example Domain"}]\n',
            "smoke/cdp-targets-two-tabs.json": '[{"type":"page","url":"https://example.com/","title":"Example Domain"},{"type":"page","url":"https://example.org/","title":"Example Domain"}]\n',
            "smoke/cdp-targets-final.json": '[{"type":"page","url":"https://example.com/","title":"Example Domain"}]\n',
            "smoke/natural-shutdown.txt": "browser_close_acknowledged=true\nfallback_cleanup=false\nchild_exited=true\n",
            "smoke/post-close-process.txt": "post_close_process_absent=true\n",
            "smoke/crash-reports.txt": "",
            "smoke/fatal-log-scan.txt": "",
            "smoke/chromium-netlog.json": "{\"constants\":{}}\n",
            "smoke/child-process.txt": " 4242 1 /fixture/Helium.app/Contents/MacOS/Helium --user-data-dir=/fixture/smoke/profile\n",
            "smoke/port-ownership.txt": "Helium 4242 fixture 9u IPv4 0x0 0t0 TCP 127.0.0.1:9510 (LISTEN)\n",
            "comparison/run-01-difference.md": "\n".join([
                "| Item | Run 01 | Run 02 | Result | Explanation |",
                "| --- | --- | --- | --- | --- |",
                "| host fingerprint | prior | current | different | distinct physical Mac |",
                "| toolchain fingerprint | prior | current | different | Xcode revision changed |",
                "| exact pins | prior | current | same | exact commits matched |",
                "| executable SHA-256 | prior | current | different | independent rebuild output |",
                "| bundle tree SHA-256 | prior | current | different | independent rebuild output |",
                "| DMG SHA-256 | prior | current | different | independent rebuild output |",
                "",
            ]),
            "completion-candidate.json": "{\"status\":\"unreviewed-candidate\"}\n",
            "maintainer-review.md": f"# Maintainer review\n\nReviewed by: fixture-maintainer\n\nI independently reviewed the operator capture and approve this Run 02 custody evidence.\nRun 01 identity SHA-256: {evidence.digest(root / 'runs/run-01-identity.json')}\nRun 01 stable host identity SHA-256: {identity.get('stable_host_identity_sha256', 'missing')}\nRun 01 canonical operator: {identity.get('canonical_operator_id', 'missing')}\n",
        }
        for relative, contents in files.items():
            target = custody / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(contents, encoding="utf-8")
        bundle_file = custody / "artifacts/Helium.app/Contents/MacOS/Helium"
        bundle_file.write_bytes(self.minimal_arm64_execute(self.segment_64(), self.main_command()))
        info = custody / "artifacts/Helium.app/Contents/Info.plist"
        info.parent.mkdir(parents=True, exist_ok=True)
        info.write_text("<?xml version=\"1.0\"?><plist version=\"1.0\"></plist>\n", encoding="utf-8")
        tree_manifest = custody / "artifacts/app-files.sha256"
        tree_manifest.write_text("".join(f"{evidence.digest(path)}  {path.relative_to(custody / 'artifacts/Helium.app').as_posix()}\n" for path in sorted(path for path in (custody / "artifacts/Helium.app").rglob("*") if path.is_file())), encoding="utf-8")
        files["artifacts/app-files.sha256"] = tree_manifest.read_text(encoding="utf-8")
        entries = []
        for target in sorted(path for path in custody.rglob("*") if path.is_file()):
            relative = target.relative_to(root).as_posix()
            entries.append({"path": relative, "size": target.stat().st_size, "sha256": evidence.digest(target)})
        manifest = custody / "custody-manifest.json"
        self.write(manifest, {"schema_version": 1, "entries": entries})
        def relative(path: str) -> str:
            return f"runs/run-02-custody/{path}"
        def sha(path: str) -> str:
            return evidence.digest(custody / path)
        return {
            "schema_version": 1, "run_id": "run-02", "mode": "independent-replay", "status": "passed", "attempted": True, "reason": "completed",
            "completion": {
                "operator_packet": {"path": "run-02-operator-packet.md", "sha256": evidence.digest(root / "run-02-operator-packet.md")},
                "run_01_identity": {"path": "runs/run-01-identity.json", "sha256": evidence.digest(root / "runs/run-01-identity.json")},
                "machine": {"architecture": "arm64", "distinct_from_run_01": True, "stable_host_identity_path": relative("host/stable-identity.txt"), "stable_host_identity_file_sha256": sha("host/stable-identity.txt"), "stable_host_identity_sha256": "2" * 64, "toolchain_path": relative("toolchain/fingerprint.txt"), "toolchain_sha256": sha("toolchain/fingerprint.txt")},
                "operator": {"id": "run-02-operator", "run_01_operator_id": identity.get("canonical_operator_id"), "distinct_from_run_01": True, "attestation": "I am the different human operator from Run 01 and used a different physical Apple Silicon Mac."},
                "source_pair": {"core_commit": evidence.CORE, "packaging_commit": evidence.PACKAGING},
                "build": {"status": "passed", "exit_code": 0, "command": "./build.sh arm64", "clean_trees": True, "log_path": relative("logs/official-build.log"), "log_sha256": sha("logs/official-build.log"), "timing_path": relative("metadata/build-timing.txt"), "timing_sha256": sha("metadata/build-timing.txt")},
                "smoke": {"status": "passed", "browser_pid_path": relative("smoke/browser.pid"), "cdp_version_path": relative("smoke/cdp-version.json"), "https_page_path": relative("smoke/cdp-targets-initial.json"), "second_tab_path": relative("smoke/cdp-targets-two-tabs.json"), "final_tab_path": relative("smoke/cdp-targets-final.json"), "natural_shutdown_path": relative("smoke/natural-shutdown.txt"), "post_close_process_path": relative("smoke/post-close-process.txt"), "crash_scan_path": relative("smoke/crash-reports.txt"), "fatal_log_path": relative("smoke/fatal-log-scan.txt"), "netlog_path": relative("smoke/chromium-netlog.json"), "child_process_path": relative("smoke/child-process.txt"), "port_ownership_path": relative("smoke/port-ownership.txt"), "evidence_sha256": {key: sha(path) for key, path in {"browser_pid_path": "smoke/browser.pid", "cdp_version_path": "smoke/cdp-version.json", "https_page_path": "smoke/cdp-targets-initial.json", "second_tab_path": "smoke/cdp-targets-two-tabs.json", "final_tab_path": "smoke/cdp-targets-final.json", "natural_shutdown_path": "smoke/natural-shutdown.txt", "post_close_process_path": "smoke/post-close-process.txt", "crash_scan_path": "smoke/crash-reports.txt", "fatal_log_path": "smoke/fatal-log-scan.txt", "netlog_path": "smoke/chromium-netlog.json", "child_process_path": "smoke/child-process.txt", "port_ownership_path": "smoke/port-ownership.txt"}.items()}},
                "artifacts": {"executable_path": relative("artifacts/Helium.app/Contents/MacOS/Helium"), "executable_sha256": sha("artifacts/Helium.app/Contents/MacOS/Helium"), "bundle_manifest_path": relative("artifacts/app-files.sha256"), "bundle_manifest_sha256": sha("artifacts/app-files.sha256"), "dmg_path": relative("artifacts/Helium.dmg"), "dmg_sha256": sha("artifacts/Helium.dmg"), "executable_file_path": relative("artifacts/executable-file.txt"), "executable_file_sha256": sha("artifacts/executable-file.txt"), "dmg_verify_path": relative("artifacts/dmg-verify.txt"), "dmg_verify_sha256": sha("artifacts/dmg-verify.txt"), "comparison_path": relative("comparison/run-01-difference.md"), "comparison_sha256": sha("comparison/run-01-difference.md")},
                "custody_manifest": {"path": relative("custody-manifest.json"), "sha256": evidence.digest(manifest)},
                "candidate": {"path": relative("completion-candidate.json"), "sha256": sha("completion-candidate.json")},
                "maintainer_review": {"path": relative("maintainer-review.md"), "sha256": sha("maintainer-review.md")},
            },
        }

    def reseal_run_two_custody(self, root: Path, run: dict[str, object]) -> None:
        completion = run["completion"]
        assert isinstance(completion, dict)
        manifest_path = root / "runs/run-02-custody/custody-manifest.json"
        manifest = self.read(manifest_path)
        for entry in manifest["entries"]:
            target = root / entry["path"]
            entry["size"] = target.stat().st_size
            entry["sha256"] = evidence.digest(target)
        self.write(manifest_path, manifest)
        completion["custody_manifest"]["sha256"] = evidence.digest(manifest_path)
        for section, pairs in (("machine", (("stable_host_identity_path", "stable_host_identity_file_sha256"), ("toolchain_path", "toolchain_sha256"))), ("build", (("log_path", "log_sha256"), ("timing_path", "timing_sha256"))), ("artifacts", (("executable_path", "executable_sha256"), ("bundle_manifest_path", "bundle_manifest_sha256"), ("dmg_path", "dmg_sha256"), ("executable_file_path", "executable_file_sha256"), ("dmg_verify_path", "dmg_verify_sha256"), ("comparison_path", "comparison_sha256")))):
            for path_key, sha_key in pairs:
                completion[section][sha_key] = evidence.digest(root / completion[section][path_key])
        for key, path in completion["smoke"].items():
            if key.endswith("_path"):
                completion["smoke"]["evidence_sha256"][key] = evidence.digest(root / path)
        for section in ("candidate", "maintainer_review"):
            completion[section]["sha256"] = evidence.digest(root / completion[section]["path"])

    def retention_fixture(self, root: Path) -> tuple[Path, Path, dict[str, dict[str, object]], list[dict[str, object]]]:
        custody = root / "custody"
        custody.mkdir()
        entries: list[dict[str, object]] = []
        for index, identifier in enumerate(sorted(evidence.RETENTION_ENTRY_IDS)):
            relative_path = f"objects/{index}.bin"
            target = custody / relative_path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(b"retained input")
            entries.append({"id": identifier, "relative_path": relative_path, "size": 14, "sha256": evidence.digest(target)})
        manifest = custody / "retention-manifest.json"
        self.write(manifest, {"schema_version": 1, "sealed_build_log_sha256": evidence.OFFICIAL_BUILD_LOG_SHA256, "entry_count": 22, "entries": entries})
        artifacts = {"input-retention-manifest": {"kind": "source-input-retention-manifest", "role": "build-source-retention-manifest", "path": str(manifest), "size": manifest.stat().st_size, "sha256": evidence.digest(manifest)}}
        return custody, manifest, artifacts, entries

    # // @story dunton/helium-upstream-baseline/US-05
    # // @story dunton/helium-upstream-baseline/US-06
    def test_official_run_is_mode_discriminated_and_smoke_uses_raw_attempt_04_evidence(self) -> None:
        result = evidence.evaluate(PACKAGE)
        self.assertEqual(result["official_build"], "passed")
        self.assertEqual(result["stories"]["US-05"], "satisfied")
        self.assertEqual(result["stories"]["US-06"], "satisfied")
        self.assertNotIn("run-01:blocked-run-semantic-evidence-invalid", result["blockers"])

    # // @story dunton/helium-upstream-baseline/US-03
    # // @story dunton/helium-upstream-baseline/US-04
    # // @story dunton/helium-upstream-baseline/US-08
    def test_verdict_scopes_keep_distribution_obligations_visible_without_blocking_baseline(self) -> None:
        result = evidence.evaluate(PACKAGE)
        baseline = result["verdicts"]["baseline"]
        distribution = result["verdicts"]["distribution"]

        self.assertEqual(baseline, {"verdict": "GO", "blockers": []})
        self.assertNotIn("source:runtime-fetch-closure-unresolved", baseline["blockers"])
        self.assertNotIn("ledger-unknown:unknown:f002e0cb1783aaeae1c081c108600a2f19bc41bc81210fa208604df2f08a6eda", baseline["blockers"])
        self.assertNotIn("ledger-unknown:unknown:57008f4a8dd84fdbfc54630db21e8dffd4a1f2f710aa8d4a41a6aa686b416bac", baseline["blockers"])
        self.assertIn("ledger-unknown:unknown:57008f4a8dd84fdbfc54630db21e8dffd4a1f2f710aa8d4a41a6aa686b416bac", distribution["blockers"])
        self.assertIn("ledger-unknown:unknown:f002e0cb1783aaeae1c081c108600a2f19bc41bc81210fa208604df2f08a6eda", distribution["blockers"])
        self.assertIn("distribution:assets-require-replacement:32", distribution["blockers"])

    def test_structural_evidence_stories_are_satisfied_inside_a_bounded_no_go(self) -> None:
        result = evidence.evaluate(PACKAGE)

        self.assertEqual(result["verdict"], "GO")
        self.assertEqual(result["stories"]["US-03"], "satisfied")
        self.assertEqual(result["stories"]["US-04"], "satisfied")
        self.assertEqual(result["stories"]["US-08"], "satisfied")

    def test_structural_story_evidence_fails_closed_when_records_are_incomplete(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            ledger_path = root / "inherited-ledger.json"
            ledger = self.read(ledger_path)
            ledger["unknowns"][0].pop("disposition")
            self.write(ledger_path, ledger)
            self.assertEqual(evidence.evaluate(root)["stories"]["US-03"], "blocked")

        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            ledger_path = root / "inherited-ledger.json"
            ledger = self.read(ledger_path)
            ledger["assets"][0].pop("disposition")
            self.write(ledger_path, ledger)
            self.assertEqual(evidence.evaluate(root)["stories"]["US-04"], "blocked")

        self.assertFalse(evidence.us08_verdict_valid("NO-GO", ["blocker"], {}))
        self.assertFalse(evidence.us08_verdict_valid("NO-GO", ["missing"], {
            "baseline": {"verdict": "NO-GO", "blockers": ["other"]},
            "distribution": {"verdict": "NO-GO", "blockers": ["blocker"]},
        }))

    # // @story dunton/helium-upstream-baseline/US-01
    def test_official_pin_metadata_binding_blocks_us01_when_metadata_pin_drifts(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            inventory_path = root / "source-inventory.json"
            inventory = self.read(inventory_path)
            release_metadata = next(row for row in inventory["primary_metadata"] if row["artifact_id"] == "helium-release-metadata")
            release_metadata["peeled_commit"] = "0" * 40
            self.write(inventory_path, inventory)

            result = evidence.evaluate(root)

            self.assertIn("source:official-pins-invalid", result["blockers"])
            self.assertEqual(result["stories"]["US-01"], "blocked")

        self.assertEqual(evidence.evaluate(PACKAGE)["stories"]["US-01"], "satisfied")

    # // @story dunton/helium-upstream-baseline/US-01
    def test_source_authority_accepts_the_approved_mixed_pair_and_rejects_drift(self) -> None:
        authority = {
            "core": {
                "kind": "release-tag",
                "repository": "https://github.com/imputnet/helium.git",
                "release_tag": "0.16.2",
                "commit": "b0cbc001d3798950f1eef654bd0e747c18fd6f43",
                "tree": "507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf",
                "observed_ref": "refs/tags/0.16.2",
                "observed_ref_commit": "b0cbc001d3798950f1eef654bd0e747c18fd6f43",
                "captured_at": "2026-08-29T12:00:00Z",
                "commit_message": "release: helium 0.16.2",
            },
            "packaging": {
                "kind": "exact-commit",
                "repository": "https://github.com/imputnet/helium-macos.git",
                "commit": "e03ee6d666be4a82e37d91b431df7bddf615839e",
                "tree": "143f06008938ed6faba6f039c8e6e1878240025a",
                "version_hint": "0.16.2.1",
                "observed_ref": "refs/heads/main",
                "observed_ref_commit": "e03ee6d666be4a82e37d91b431df7bddf615839e",
                "captured_at": "2026-08-29T12:00:00Z",
                "commit_message": "update: helium 0.16.2.1",
            },
            "packaging_core_gitlink": "b0cbc001d3798950f1eef654bd0e747c18fd6f43",
        }
        self.assertEqual([], evidence.source_authority_errors(authority))
        self.assertEqual([], evidence.approved_candidate_authority_errors(authority))
        observations = evidence.source_authority_observations({"source_authority": authority})
        self.assertEqual("release-tag", observations["core_authority_kind"])
        self.assertEqual("exact-commit", observations["packaging_authority_kind"])
        self.assertIsNone(observations["packaging_tag"])
        self.assertEqual("https://github.com/imputnet/helium-macos/commit/e03ee6d666be4a82e37d91b431df7bddf615839e", observations["packaging_release_url"])

        duplicate_surfaces = {
            "source_authority": authority,
            "selected_pair": {
                "core": {"repository": authority["core"]["repository"], "commit": authority["core"]["commit"], "tree": authority["core"]["tree"], "tag": authority["core"]["release_tag"]},
                "packaging": {"repository": authority["packaging"]["repository"], "commit": authority["packaging"]["commit"], "tree": authority["packaging"]["tree"], "version_hint": authority["packaging"]["version_hint"], "manifest_artifact_id": "packaging-core-pin", "manifest_field": "submodule.helium-chromium", "manifest_path": ".gitmodules"},
            },
            "selected_pair_relation": {"core_repository": authority["core"]["repository"], "core_tag": authority["core"]["release_tag"], "packaging_repository": authority["packaging"]["repository"], "packaging_version_hint": authority["packaging"]["version_hint"], "packaging_manifest_artifact_id": "packaging-core-pin"},
            "primary_metadata": [
                {"artifact_id": "helium-tag-refs", "kind": "tag-refs", "repository": authority["core"]["repository"]},
                {"artifact_id": "helium-release-metadata", "kind": "release-metadata", "repository": authority["core"]["repository"], "tag": authority["core"]["release_tag"], "version": authority["core"]["release_tag"], "peeled_commit": authority["core"]["commit"], "tree": authority["core"]["tree"]},
                {"artifact_id": "helium-macos-commit-metadata", "kind": "commit-metadata", "repository": authority["packaging"]["repository"], "commit": authority["packaging"]["commit"], "tree": authority["packaging"]["tree"], "version_hint": authority["packaging"]["version_hint"]},
            ],
            "authority_classes": [{"id": "latest-stable-source-pair", "status": "present", "selected_commit": authority["packaging"]["commit"], "derived_input_ids": [f"git:{authority['core']['repository']}@{authority['core']['commit']}", f"git:{authority['packaging']['repository']}@{authority['packaging']['commit']}"]}, {"id": "build-source-closure", "status": "present", "selected_commit": authority["packaging"]["commit"], "derived_input_ids": []}],
            "inputs": [
                {"id": f"git:{authority['core']['repository']}@{authority['core']['commit']}", "revision": authority["core"]["commit"], "source_url": authority["core"]["repository"]},
                {"id": f"git:{authority['packaging']['repository']}@{authority['packaging']['commit']}", "revision": authority["packaging"]["commit"], "source_url": authority["packaging"]["repository"]},
                {"id": "closure:attempt-12", "revision": "derived", "source_url": "local"},
            ],
        }
        self.assertEqual("0.16.2/e03ee6d666be4a82e37d91b431df7bddf615839e", evidence.source_authority_observations(duplicate_surfaces)["selected_pair"])
        for surface, mutate in (
            ("selected_pair", lambda value: value["selected_pair"]["packaging"].update({"version_hint": "0.15.7"})),
            ("selected_pair_relation", lambda value: value["selected_pair_relation"].update({"packaging_version_hint": "0.15.7"})),
            ("primary_metadata", lambda value: value["primary_metadata"][1].update({"version_hint": "0.15.7"})),
            ("authority_classes", lambda value: value["authority_classes"][0].update({"derived_input_ids": ["git:https://github.com/imputnet/helium-macos.git@0.15.7"]})),
            ("inputs", lambda value: value["inputs"][1].update({"revision": "0" * 40})),
        ):
            with self.subTest(surface=surface):
                stale = json.loads(json.dumps(duplicate_surfaces)); mutate(stale)
                with self.assertRaises(ValueError):
                    evidence.source_authority_observations(stale)
                self.assertFalse(evidence.us01_official_pins_valid(stale))

        duplicate = json.loads(json.dumps(authority))
        duplicate["selected_pair"] = {
            "core": {"repository": authority["core"]["repository"], "commit": "0" * 40, "tree": authority["core"]["tree"], "tag": authority["core"]["release_tag"]},
            "packaging": {"repository": authority["packaging"]["repository"], "commit": authority["packaging"]["commit"], "tree": authority["packaging"]["tree"]},
        }
        with self.assertRaisesRegex(ValueError, "selected pair"):
            evidence.source_authority_observations({"source_authority": authority, "selected_pair": duplicate["selected_pair"]})
        duplicate["selected_pair"]["core"]["commit"] = authority["core"]["commit"]
        duplicate["selected_pair"]["packaging"]["tag"] = "0.16.2.1"
        self.assertFalse(evidence.us01_official_pins_valid({"source_authority": authority, "selected_pair": duplicate["selected_pair"]}))

        mutations = (
            ("moved ref", lambda value: value["packaging"].update({"observed_ref_commit": "0" * 40})),
            ("mismatched gitlink", lambda value: value.update({"packaging_core_gitlink": "0" * 40})),
            ("fabricated packaging tag", lambda value: value["packaging"].update({"release_tag": "0.16.2.1"})),
            ("malformed authority", lambda value: value["core"].pop("captured_at")),
            ("published tag at another commit", lambda value: value["packaging"].update({"kind": "release-tag", "release_tag": "0.16.2.1", "commit": "0" * 40, "observed_ref": "refs/tags/0.16.2.1", "observed_ref_commit": "0" * 40})),
        )
        for name, mutate in mutations:
            with self.subTest(name=name):
                changed = json.loads(json.dumps(authority))
                mutate(changed)
                self.assertTrue(evidence.source_authority_errors(changed) or evidence.approved_candidate_authority_errors(changed))

    # // @story dunton/helium-upstream-baseline/US-01
    def test_top_level_evaluate_accepts_the_approved_authority_pair(self) -> None:
        authority = {
            "core": {"kind": "release-tag", "repository": "https://github.com/imputnet/helium.git", "release_tag": "0.16.2", "commit": "b0cbc001d3798950f1eef654bd0e747c18fd6f43", "tree": "507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf", "observed_ref": "refs/tags/0.16.2", "observed_ref_commit": "b0cbc001d3798950f1eef654bd0e747c18fd6f43", "captured_at": "2026-08-29T12:00:00Z", "commit_message": "release: helium 0.16.2"},
            "packaging": {"kind": "exact-commit", "repository": "https://github.com/imputnet/helium-macos.git", "commit": "e03ee6d666be4a82e37d91b431df7bddf615839e", "tree": "143f06008938ed6faba6f039c8e6e1878240025a", "version_hint": "0.16.2.1", "observed_ref": "refs/heads/main", "observed_ref_commit": "e03ee6d666be4a82e37d91b431df7bddf615839e", "captured_at": "2026-08-29T12:00:00Z", "commit_message": "update: helium 0.16.2.1"},
            "packaging_core_gitlink": "b0cbc001d3798950f1eef654bd0e747c18fd6f43",
        }
        expected_pair = {"core_commit": authority["core"]["commit"], "packaging_commit": authority["packaging"]["commit"]}
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            inventory = self.read(root / "source-inventory.json")
            inventory["source_authority"] = authority
            for key in ("selected_pair", "selected_pair_relation", "primary_metadata", "authority_classes", "inputs"):
                inventory.pop(key, None)
            closure = inventory["verified_source_closure"]
            closure.update(expected_pair)
            retained = self.read(root / "retained-artifacts.json")
            artifact = next(row for row in retained["artifacts"] if row["id"] == "current-source-closure-summary")
            summary = self.read(Path(artifact["path"]))
            summary.update(expected_pair)
            summary_path = root / "candidate-closure-summary.json"
            self.write(summary_path, summary)
            artifact.update({"path": str(summary_path), "size": summary_path.stat().st_size, "sha256": evidence.digest(summary_path)})
            closure["artifact_sha256"] = artifact["sha256"]
            self.write(root / "source-inventory.json", inventory)
            self.write(root / "retained-artifacts.json", retained)
            run_one = self.read(root / "runs/run-01.json"); run_one["source_pair"] = expected_pair
            self.write(root / "runs/run-01.json", run_one)
            run_two = self.read(root / "runs/run-02.json"); run_two["requirements"]["same_pinned_pair"] = expected_pair
            self.write(root / "runs/run-02.json", run_two)
            procedure = (root / "build-procedure.md").read_text(encoding="utf-8")
            (root / "build-procedure.md").write_text(procedure.replace(evidence.CORE, expected_pair["core_commit"]).replace(evidence.PACKAGING, expected_pair["packaging_commit"]), encoding="utf-8")
            run_one = self.read(root / "runs/run-01.json")
            audit_artifact = next(row for row in retained["artifacts"] if row["id"] == run_one["bundle_and_fetch_audit"]["artifact_id"])
            audit_path = root / evidence.AUDIT_RECORD
            audit_artifact["path"] = str(audit_path)
            artifacts = {row["id"]: row for row in retained["artifacts"]}
            audit_path.write_text(json.dumps(evidence.bundle_fetch_audit(root, artifacts), indent=2, sort_keys=True) + "\n", encoding="utf-8")
            audit_artifact.update({"size": audit_path.stat().st_size, "sha256": evidence.digest(audit_path)})
            expected_audit = evidence.bundle_fetch_audit(root, artifacts)
            run_one["bundle_and_fetch_audit"] = {"status": expected_audit["status"], "artifact_id": audit_artifact["id"], "artifact_sha256": audit_artifact["sha256"], "application_sha256": expected_audit["application_sha256"], "procedure_sha256": expected_audit["procedure_sha256"], "audit_closure_sha256": expected_audit["audit_closure_sha256"], "observed_artifact_ids": expected_audit["observed_artifact_ids"], "unresolved": expected_audit["unresolved"]}
            self.write(root / "runs/run-01.json", run_one)
            self.write(root / "retained-artifacts.json", retained)
            with mock.patch.object(evidence, "CONSISTENCY_SEALS", {}):
                result = evidence.evaluate(root)
        self.assertEqual("GO", result["verdicts"]["baseline"]["verdict"], result["blockers"])

    # // @story dunton/helium-upstream-baseline/US-04
    def test_run_one_bundle_fetch_audit_closes_build_inputs_without_claiming_runtime_semantics(self) -> None:
        retained = self.read(PACKAGE / "retained-artifacts.json")
        artifacts = {row["id"]: row for row in retained["artifacts"]}

        audit = evidence.bundle_fetch_audit(PACKAGE, artifacts)

        self.assertEqual(audit["status"], "complete")
        self.assertEqual(audit["application_sha256"], evidence.APP_SHA256)
        self.assertEqual(audit["bundle"], {"entry_count": 329, "manifest_sha256": evidence.BUNDLE_SHA256})
        expected_observed = [
            identifier
            for role in ("application-executable", "application-manifest", "official-build-log", "smoke-network-log")
            for identifier in sorted(
                identifier
                for identifier, artifact in artifacts.items()
                if artifact.get("kind") == "official-run-evidence" and artifact.get("role") == role
            )
        ]
        self.assertEqual(audit["observed_artifact_ids"], expected_observed)
        self.assertEqual(audit["unresolved"], [])
        self.assertRegex(audit["audit_closure_sha256"], r"^[0-9a-f]{64}$")

    def test_runtime_case_parser_reports_page_exposure_without_claiming_opt_in_trigger(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            case_root = Path(temporary) / "secure-dns"
            case_root.mkdir()
            self.write(case_root / "cdp-probe.json", {
                "url": "chrome://settings/security",
                "title": "Settings – Network and security",
                "body": "",
            })
            (case_root / "chromium-netlog.json").write_bytes(b'{"events":[]}')
            (case_root / "pre-close-process.txt").write_text("123 Helium --user-data-dir=/isolated\n", encoding="utf-8")
            (case_root / "post-close-process.txt").write_text("", encoding="utf-8")

            parsed = evidence.parse_runtime_case(case_root)

            self.assertEqual(parsed["case_id"], "secure-dns")
            self.assertEqual(parsed["page"], "chrome://settings/security")
            self.assertTrue(parsed["netlog_present"])
            self.assertTrue(parsed["clean_shutdown"])
            self.assertEqual(parsed["semantic_trigger"], "not-proven")
            self.assertEqual(parsed["errors"], [])

            (case_root / "chromium-netlog.json").unlink()
            self.assertEqual(evidence.parse_runtime_case(case_root)["errors"], ["netlog-missing"])

    def test_retention_manifest_requires_every_recorded_input_byte(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            payload = root / "payload.bin"
            payload.write_bytes(b"retained input")
            manifest = root / "retention-manifest.json"
            self.write(manifest, {
                "schema_version": 1,
                "sealed_build_log_sha256": evidence.OFFICIAL_BUILD_LOG_SHA256,
                "entries": [{"id": "input:one", "relative_path": "payload.bin", "size": 14, "sha256": evidence.digest(payload)}],
            })
            artifacts = {"input-retention-manifest": {"kind": "source-input-retention-manifest", "role": "build-source-retention-manifest", "path": str(manifest), "size": manifest.stat().st_size, "sha256": evidence.digest(manifest)}}

            self.assertEqual(evidence.retention_manifest_errors(artifacts), ["source-input-retention:manifest-entry-count-invalid"])

            prior = payload.stat()
            payload.write_bytes(b"retained inpuT")
            os.utime(payload, ns=(prior.st_atime_ns, prior.st_mtime_ns))
            self.assertEqual(evidence.retention_manifest_errors(artifacts), ["source-input-retention:manifest-entry-count-invalid"])

    def test_retention_manifest_rejects_a_symlinked_leaf(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            custody = root / "custody"
            custody.mkdir()
            outside = root / "outside.bin"
            outside.write_bytes(b"retained input")
            entries = []
            for index, identifier in enumerate(sorted(evidence.RETENTION_ENTRY_IDS)):
                relative_path = f"objects/{index}.bin"
                target = custody / relative_path
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(b"retained input")
                entries.append({"id": identifier, "relative_path": relative_path, "size": 14, "sha256": evidence.digest(target)})
            (custody / entries[0]["relative_path"]).unlink()
            os.symlink(outside, custody / entries[0]["relative_path"])
            manifest = custody / "retention-manifest.json"
            self.write(manifest, {"schema_version": 1, "sealed_build_log_sha256": evidence.OFFICIAL_BUILD_LOG_SHA256, "entry_count": 22, "entries": entries})
            artifacts = {"input-retention-manifest": {"kind": "source-input-retention-manifest", "role": "build-source-retention-manifest", "path": str(manifest), "size": manifest.stat().st_size, "sha256": evidence.digest(manifest)}}

            self.assertEqual(evidence.retention_manifest_errors(artifacts), ["source-input-retention:entry-path-invalid"])

    def test_retention_manifest_rejects_symlinked_custody_components_and_manifest(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            custody, manifest, artifacts, entries = self.retention_fixture(root)
            objects = custody / "objects"
            outside_objects = root / "outside-objects"
            objects.rename(outside_objects)
            os.symlink(outside_objects, objects)
            self.assertEqual(evidence.retention_manifest_errors(artifacts), ["source-input-retention:entry-path-invalid"])

        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            custody, manifest, artifacts, entries = self.retention_fixture(root)
            real_manifest = root / "real-retention-manifest.json"
            manifest.rename(real_manifest)
            os.symlink(real_manifest, manifest)
            artifacts["input-retention-manifest"]["size"] = real_manifest.stat().st_size
            artifacts["input-retention-manifest"]["sha256"] = evidence.digest(real_manifest)
            self.assertEqual(evidence.retention_manifest_errors(artifacts), ["source-input-retention:manifest-path-invalid"])

        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            custody, manifest, artifacts, entries = self.retention_fixture(root)
            linked_root = root / "linked-custody"
            custody.rename(root / "real-custody")
            os.symlink(root / "real-custody", linked_root)
            artifacts["input-retention-manifest"]["path"] = str(linked_root / "retention-manifest.json")
            self.assertEqual(evidence.retention_manifest_errors(artifacts), ["source-input-retention:manifest-path-invalid"])

    def test_retention_manifest_requires_entry_count_to_be_exactly_twenty_two(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            custody, manifest, artifacts, entries = self.retention_fixture(root)
            record = self.read(manifest)
            record["entry_count"] = 999
            self.write(manifest, record)
            artifacts["input-retention-manifest"]["size"] = manifest.stat().st_size
            artifacts["input-retention-manifest"]["sha256"] = evidence.digest(manifest)
            self.assertEqual(evidence.retention_manifest_errors(artifacts), ["source-input-retention:manifest-entry-count-invalid"])

    def test_retention_manifest_rejects_duplicate_normalized_paths(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            custody, manifest, artifacts, entries = self.retention_fixture(root)
            record = self.read(manifest)
            record["entries"][1]["relative_path"] = record["entries"][0]["relative_path"]
            self.write(manifest, record)
            artifacts["input-retention-manifest"]["size"] = manifest.stat().st_size
            artifacts["input-retention-manifest"]["sha256"] = evidence.digest(manifest)
            self.assertEqual(evidence.retention_manifest_errors(artifacts), ["source-input-retention:manifest-entry-path-duplicate"])

    def test_duplicate_retained_artifact_ids_make_evidence_malformed_and_block_us02(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            retained_path = root / "retained-artifacts.json"
            retained = self.read(retained_path)
            duplicate = dict(retained["artifacts"][-1])
            duplicate["id"] = retained["artifacts"][0]["id"]
            retained["artifacts"].append(duplicate)
            self.write(retained_path, retained)

            result = evidence.evaluate(root)

            self.assertEqual(result["status"], "malformed")
            self.assertIn("retained-artifacts.json:duplicate-artifact-id", result["malformed"])
            self.assertEqual(result["stories"]["US-02"], "blocked")

    # // @story dunton/helium-upstream-baseline/US-02
    def test_public_source_closure_rejects_noncanonical_retention_or_mapping_and_blocks_us02(self) -> None:
        """US-02 binds the current 174-file closure summary and its sealed bytes."""
        for mutation in ("summary-missing-file", "summary-extra-file", "summary-bytes-drift", "summary-path-duplicate", "summary-status-drift", "summary-sha-invalid"):
            with self.subTest(mutation=mutation), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary)
                self.copy_package(root)
                retained_path = root / "retained-artifacts.json"
                retained = self.read(retained_path)
                artifact = next(row for row in retained["artifacts"] if row["id"] == "current-source-closure-summary")
                summary_path = root / "current-source-closure-summary.json"
                shutil.copy2(artifact["path"], summary_path)
                artifact["path"] = str(summary_path)
                summary = self.read(summary_path)
                if mutation == "summary-missing-file":
                    summary["files"].pop()
                elif mutation == "summary-extra-file":
                    summary["files"].append(dict(summary["files"][0]))
                elif mutation == "summary-bytes-drift":
                    summary["files"][0]["bytes"] += 1
                elif mutation == "summary-path-duplicate":
                    summary["files"][1]["path"] = summary["files"][0]["path"]
                elif mutation == "summary-status-drift":
                    summary["status"] = "FAIL"
                else:
                    summary["files"][0]["sha256"] = "0" * 64
                self.write(summary_path, summary)
                artifact["size"] = summary_path.stat().st_size
                artifact["sha256"] = evidence.digest(summary_path)
                self.write(retained_path, retained)

                result = evidence.evaluate(root)
                self.assertIn("source:build-input-closure-invalid", result["blockers"])
                self.assertEqual(result["stories"]["US-02"], "blocked")

        self.assertEqual(evidence.evaluate(PACKAGE)["stories"]["US-02"], "satisfied")

    # // @story dunton/helium-upstream-baseline/US-04
    def test_downstream_asset_and_known_service_obligations_do_not_remain_baseline_unknowns(self) -> None:
        ledger = self.read(PACKAGE / "inherited-ledger.json")

        self.assertEqual(sum(row["disposition"] == "replace" for row in ledger["assets"]), 32)
        self.assertFalse(any(row["disposition"] == "release-blocking" for row in ledger["assets"]))
        self.assertFalse(any(row["category"] == "asset-rights" for row in ledger["unknowns"]))
        default_service = next(row for row in ledger["endpoints"] if row["source_location"] == "patches/helium/core/services-prefs.patch:560")
        self.assertEqual(default_service["disposition"], "disable")

    # // @story dunton/helium-upstream-baseline/US-04
    # // @story dunton/helium-upstream-baseline/US-08
    def test_run_one_complete_build_source_audit_is_hash_bound_without_claiming_runtime_semantics(self) -> None:
        result = evidence.evaluate(PACKAGE)
        run = self.read(PACKAGE / "runs/run-01.json")
        retained = self.read(PACKAGE / "retained-artifacts.json")
        artifact = next(row for row in retained["artifacts"] if row["id"] == "official-run-01-bundle-fetch-audit")

        self.assertNotIn("run-01:bundle-fetch-audit-invalid", result["blockers"])
        self.assertEqual(run["bundle_and_fetch_audit"]["status"], "complete")
        self.assertEqual(run["bundle_and_fetch_audit"]["artifact_id"], artifact["id"])
        self.assertEqual(run["bundle_and_fetch_audit"]["artifact_sha256"], artifact["sha256"])
        self.assertEqual(run["bundle_and_fetch_audit"]["unresolved"], [])

    # // @story dunton/helium-upstream-baseline/US-03
    # // @story dunton/helium-upstream-baseline/US-04
    # // @story dunton/helium-upstream-baseline/US-05
    # // @story dunton/helium-upstream-baseline/US-06
    # // @story dunton/helium-upstream-baseline/US-08
    def test_prd_marks_machine_checkable_evidence_stories_as_unit(self) -> None:
        prd = (FEATURE / "PRD.md").read_text(encoding="utf-8")
        for story in ("01", "02", "03", "04", "05", "06", "08"):
            self.assertRegex(prd, rf"(?s)\*\*US-{story}\*\*.*?\*\*Verification:\*\* unit")
        self.assertRegex(prd, r"(?s)\*\*US-07\*\*.*?\*\*Verification:\*\* unit")

    def test_check_rejects_an_appended_contradictory_readme(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            evidence.derive(root)
            (root / "README.md").write_text((root / "README.md").read_text(encoding="utf-8") + "\nOfficial release was blocked by PCH.\n", encoding="utf-8")
            check = subprocess.run([sys.executable, str(root / "validate_evidence.py"), "--check"], capture_output=True, text=True, check=False)
            self.assertEqual(check.returncode, 1)
            self.assertIn("stale-generated-output:README.md", check.stderr)

    # // @story dunton/helium-upstream-baseline/US-08
    def test_check_rejects_duplicate_json_and_unknown_existing_schema_versions(self) -> None:
        for mutation in ("duplicate-key", "unknown-schema"):
            with self.subTest(mutation=mutation), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary)
                self.copy_package(root)
                inventory_path = root / "source-inventory.json"
                if mutation == "duplicate-key":
                    inventory_path.write_text('{"schema_version":1,"schema_version":1}\n', encoding="utf-8")
                else:
                    inventory = self.read(inventory_path)
                    inventory["schema_version"] = 999
                    self.write(inventory_path, inventory)
                evidence.derive(root)
                result = evidence.evaluate(root)
                check = subprocess.run([sys.executable, str(root / "validate_evidence.py"), "--check"], capture_output=True, text=True, check=False)

                self.assertEqual(result["status"], "malformed")
                self.assertEqual(check.returncode, 1)
                self.assertIn("evidence-status:malformed", check.stderr)

        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            evidence.derive(root)
            check = subprocess.run([sys.executable, str(root / "validate_evidence.py"), "--check"], capture_output=True, text=True, check=False)
            self.assertEqual(check.returncode, 0)

    def test_all_loaded_root_records_require_known_schema_versions(self) -> None:
        records = (
            "source-inventory.json",
            "inherited-ledger.json",
            "retained-artifacts.json",
            "runs/run-01.json",
            "runs/run-02.json",
            "audits/run-01-bundle-fetch-audit.json",
        )
        for name in records:
            for mutation in ("missing", "unknown"):
                with self.subTest(name=name, mutation=mutation), tempfile.TemporaryDirectory() as temporary:
                    root = Path(temporary)
                    self.copy_package(root)
                    path = root / name
                    record = self.read(path)
                    if mutation == "missing":
                        record.pop("schema_version", None)
                    else:
                        record["schema_version"] = 999
                    self.write(path, record)

                    result = evidence.evaluate(root)
                    self.assertEqual(result["status"], "malformed")
                    self.assertIn(f"{name}:schema-version", result["malformed"])
                    check = subprocess.run([sys.executable, str(root / "validate_evidence.py"), "--check"], capture_output=True, text=True, check=False)
                    self.assertEqual(check.returncode, 1)

    def test_contradictory_official_procedure_is_semantically_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            procedure = root / "build-procedure.md"
            procedure.write_text(procedure.read_text(encoding="utf-8") + "\nPCH blocked the official release.\n", encoding="utf-8")
            self.assertIn("procedure-contradicts-official-release", evidence.evaluate(root)["blockers"])

    def test_pending_smoke_wording_is_semantically_rejected(self) -> None:
        self.assertIn("procedure-contradicts-official-release", evidence.procedure_errors("Smoke remains pending on official-smoke-attempt-05.", {"core_commit": evidence.CORE, "packaging_commit": evidence.PACKAGING}))

    def test_portable_manifests_reject_path_attacks_and_accept_relocation(self) -> None:
        for path in ("/absolute", "", ".", "..", "bundle/../escape", "bundle//ambiguous", "bundle/./ambiguous", "..\\escape", "\\absolute", "C:\\absolute"):
            with self.subTest(path=path):
                self.assertTrue(evidence.validate_manifest_paths([{"path": path}]))
        self.assertTrue(evidence.validate_manifest_paths([{"path": "bundle/Helium"}, {"path": "bundle/Helium"}]))
        relocated = [{"path": "relocated/Helium.app/Contents/MacOS/Helium"}]
        self.assertEqual(evidence.validate_manifest_paths(relocated), [])

    def test_historical_component_artifacts_cannot_satisfy_official_app_dmg_or_pgo_claims(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            run_path = root / "runs/run-01.json"
            run = self.read(run_path)
            run["application"]["artifact_id"] = "run-01-build-log"
            run["dmg"]["artifact_id"] = "run-01-attempt-02-result"
            run["build"]["log_artifact_id"] = "run-01-build-log"
            run["pgo"] = {"status": "claimed", "scope": "component-route"}
            self.write(run_path, run)
            blockers = evidence.evaluate(root)["blockers"]
            self.assertIn("run-01:official-artifact-invalid:artifact_id", blockers)
            self.assertIn("run-01:official-artifact-invalid:log_artifact_id", blockers)
            self.assertIn("run-01:pgo-unproven-or-mis-scoped", blockers)

    def test_official_artifact_role_and_digest_binding_fail_closed(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            retained_path = root / "retained-artifacts.json"
            retained = self.read(retained_path)
            next(row for row in retained["artifacts"] if row["id"] == "official-run-01-app-executable")["sha256"] = "0" * 64
            self.write(retained_path, retained)
            self.assertIn("run-01:artifact-binding-invalid:application", evidence.evaluate(root)["blockers"])

    # // @story dunton/helium-upstream-baseline/US-08
    def test_official_success_does_not_clear_run_two_or_the_scoped_inherited_blockers(self) -> None:
        result = evidence.evaluate(PACKAGE)
        self.assertEqual(result["verdict"], "GO")
        self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})
        self.assertEqual(len([item for item in result["verdicts"]["baseline"]["blockers"] if item.startswith("ledger-unknown:")]), 0)
        self.assertEqual(len([item for item in result["verdicts"]["distribution"]["blockers"] if item.startswith("ledger-unknown:")]), 3)
        self.assertNotIn("ledger:five-inherited-release-blockers-required", result["blockers"])

    # // @story dunton/helium-upstream-baseline/US-07
    def test_not_attempted_optional_replay_packet_satisfies_us07_and_baseline_go(self) -> None:
        result = evidence.evaluate(PACKAGE)

        self.assertEqual(result["status"], "valid")
        self.assertEqual(result["stories"]["US-07"], "satisfied")
        self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})
        self.assertEqual(result["blockers"], [])
        self.assertEqual(result["optional_replay"], {"status": "not-attempted", "errors": []})
        self.assertEqual(result["verdicts"]["distribution"], {
            "verdict": "NO-GO",
            "blockers": [
                "distribution:assets-require-replacement:32",
                "distribution:endpoints-require-remediation:2",
                "ledger-unknown:unknown:57008f4a8dd84fdbfc54630db21e8dffd4a1f2f710aa8d4a41a6aa686b416bac",
                "ledger-unknown:unknown:eea5b86b51929046b9a646850d972a90f867d457b77f880c47569e8e332b3a4c",
                "ledger-unknown:unknown:f002e0cb1783aaeae1c081c108600a2f19bc41bc81210fa208604df2f08a6eda",
            ],
        })

    # // @story dunton/helium-upstream-baseline/US-07
    def test_missing_or_tampered_operator_packet_is_optional_assurance_only(self) -> None:
        for name, mutate, expected in (
            ("missing", lambda root: (root / "run-02-operator-packet.md").unlink(), "run-02:operator-packet-missing"),
            ("tampered", lambda root: (root / "run-02-operator-packet.md").write_text("altered\n", encoding="utf-8"), "run-02:operator-packet-integrity-invalid"),
        ):
            with self.subTest(name=name), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary)
                self.copy_package(root)
                mutate(root)

                result = evidence.evaluate(root)
                self.assertEqual(result["blockers"], [])
                self.assertEqual(result["verdict"], "GO")
                self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})
                self.assertEqual(result["stories"]["US-07"], "satisfied")
                self.assertEqual(result["optional_replay"], {"status": "not-attempted", "errors": []})

    # // @story dunton/helium-upstream-baseline/US-07
    def test_packet_executable_dependencies_are_optional_assurance_evidence(self) -> None:
        for name, relative, mutate, expected in (
            ("capture-missing", "run-02-operator-capture.sh", lambda path: path.unlink(), "run-02:operator-packet-dependency-missing"),
            ("capture-tampered", "run-02-operator-capture.sh", lambda path: path.write_text("altered\n", encoding="utf-8"), "run-02:operator-packet-dependency-integrity-invalid"),
            ("sealer-missing", "run-02-custody-seal.py", lambda path: path.unlink(), "run-02:operator-packet-dependency-missing"),
            ("sealer-tampered", "run-02-custody-seal.py", lambda path: path.write_text("altered\n", encoding="utf-8"), "run-02:operator-packet-dependency-integrity-invalid"),
        ):
            with self.subTest(name=name), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary)
                self.copy_package(root)
                mutate(root / relative)

                result = evidence.evaluate(root)
                self.assertEqual(result["blockers"], [])
                self.assertEqual(result["verdict"], "GO")
                self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})
                self.assertEqual(result["stories"]["US-07"], "satisfied")
                self.assertEqual(result["optional_replay"], {"status": "not-attempted", "errors": []})

    # // @story dunton/helium-upstream-baseline/US-07
    def test_attempted_run_two_untrusted_bundle_and_cdp_shapes_reject_without_crashing(self) -> None:
        for name, relative, contents, expected in (
            ("bundle-utf8", "artifacts/app-files.sha256", b"\xff", "run-02:artifact-hashes-required"),
            ("cdp-scalar", "smoke/cdp-targets-initial.json", b"1\n", "run-02:semantic-evidence-invalid"),
        ):
            with self.subTest(name=name), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary)
                self.copy_package(root)
                run = self.completed_run_two_fixture(root)
                (root / "runs/run-02-custody" / relative).write_bytes(contents)
                self.reseal_run_two_custody(root, run)
                self.write(root / "runs/run-02.json", run)

                result = evidence.evaluate(root)
                self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})
                self.assertIn(expected, result["optional_replay"]["errors"])

    def test_packet_uses_an_absolute_external_run_root_and_capture_validates_it(self) -> None:
        packet = (PACKAGE / "run-02-operator-packet.md").read_text(encoding="utf-8")
        capture = (PACKAGE / "run-02-operator-capture.sh").read_text(encoding="utf-8")

        self.assertIn('RUN02_ROOT="/absolute/path/outside/this/git-worktree/', packet)
        self.assertIn('run root must be absolute and outside the Git worktree', capture)

    def test_generated_readme_renders_optional_replay_assurance_without_revoking_baseline(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            run = self.completed_run_two_fixture(root)
            run["completion"]["build"]["exit_code"] = 1
            self.write(root / "runs/run-02.json", run)

            result = evidence.evaluate(root)
            readme = evidence.generated_outputs(root, result)["README.md"].decode("utf-8")
            self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})
            self.assertIn("## Optional replay assurance", readme)
            self.assertIn("**rejected**", readme)
            self.assertIn("`run-02:build-evidence-required`", readme)

    # // @story dunton/helium-upstream-baseline/US-07
    def test_completed_run_two_cannot_rebind_the_frozen_operator_packet(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            run = self.completed_run_two_fixture(root)
            packet = root / "run-02-operator-packet.md"
            packet.write_text("tampered packet\n", encoding="utf-8")
            custody_packet = root / "runs/run-02-custody/operator-packet.md"
            custody_packet.write_text(packet.read_text(encoding="utf-8"), encoding="utf-8")
            self.reseal_run_two_custody(root, run)
            run["completion"]["operator_packet"]["sha256"] = evidence.digest(packet)
            self.write(root / "runs/run-02.json", run)

            result = evidence.evaluate(root)
            self.assertEqual(result["blockers"], [])
            self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})
            self.assertIn("run-02:operator-packet-sha-invalid", result["optional_replay"]["errors"])

    # // @story dunton/helium-upstream-baseline/US-07
    def test_run_two_optional_replay_requires_exact_canonical_record_shapes(self) -> None:
        not_attempted_cases = (
            ("completion-extra", lambda run: run.update({"completion": {}})),
            ("failure-extra", lambda run: run.update({"failure": "contradictory"})),
        )
        for name, mutate in not_attempted_cases:
            with self.subTest(name=name), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary)
                self.copy_package(root)
                run = self.read(root / "runs/run-02.json")
                mutate(run)
                self.write(root / "runs/run-02.json", run)

                self.assertEqual(evidence.evaluate(root)["optional_replay"], {"status": "rejected", "errors": ["run-02:independent-replay-record-invalid"]})

        completed_cases = (
            ("wrong-reason", lambda run: run.update({"reason": "failed"})),
            ("failure-extra", lambda run: run.update({"failure": "contradictory"})),
            ("unexpected-extra", lambda run: run.update({"unexpected": True})),
        )
        for name, mutate in completed_cases:
            with self.subTest(name=name), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary)
                self.copy_package(root)
                run = self.completed_run_two_fixture(root)
                mutate(run)
                self.write(root / "runs/run-02.json", run)

                self.assertEqual(evidence.evaluate(root)["optional_replay"], {"status": "rejected", "errors": ["run-02:independent-replay-record-invalid"]})

    # // @story dunton/helium-upstream-baseline/US-07
    def test_run_two_completion_rejects_malicious_scalar_and_collection_types_without_crashing(self) -> None:
        for value in (None, 1, []):
            with self.subTest(value=value), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary)
                self.copy_package(root)
                run = self.completed_run_two_fixture(root)
                run["completion"]["run_01_identity"]["sha256"] = value
                self.write(root / "runs/run-02.json", run)

                result = evidence.evaluate(root)
                self.assertEqual(result["optional_replay"]["status"], "rejected")
                self.assertIn("run-02:canonical-run-01-identity-binding-invalid", result["optional_replay"]["errors"])

    # // @story dunton/helium-upstream-baseline/US-07
    def test_invalid_utf8_run_two_root_or_custody_json_fails_closed_without_baseline_revocation(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            (root / "runs/run-02.json").write_bytes(b"\xff")

            result = evidence.evaluate(root)
            self.assertEqual(result["status"], "malformed")
            self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})
            self.assertEqual(result["optional_replay"], {"status": "rejected", "errors": ["run-02:independent-replay-record-invalid"]})

        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            run = self.completed_run_two_fixture(root)
            manifest = root / "runs/run-02-custody/custody-manifest.json"
            manifest.write_bytes(b"\xff")
            run["completion"]["custody_manifest"]["sha256"] = evidence.digest(manifest)
            self.write(root / "runs/run-02.json", run)

            result = evidence.evaluate(root)
            self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})
            self.assertIn("run-02:custody-manifest-invalid", result["optional_replay"]["errors"])

    # // @story dunton/helium-upstream-baseline/US-07
    def test_arbitrary_failed_run_two_record_is_optional_assurance_rejection(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            run = self.read(root / "runs/run-02.json")
            run.update({"status": "failed", "attempted": True})
            self.write(root / "runs/run-02.json", run)

            result = evidence.evaluate(root)
            self.assertEqual(result["optional_replay"], {"status": "rejected", "errors": ["run-02:independent-replay-record-invalid"]})
            self.assertEqual(result["blockers"], [])

    # // @story dunton/helium-upstream-baseline/US-07
    def test_valid_future_completed_run_two_is_optional_assurance_passed_without_verdict_changes(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            self.write(root / "runs/run-02.json", self.completed_run_two_fixture(root))

            result = evidence.evaluate(root)
            self.assertEqual(result["optional_replay"], {"status": "passed", "errors": []})
            self.assertEqual(result["status"], "valid")
            self.assertEqual(result["verdict"], "GO")
            self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})

    # // @story dunton/helium-upstream-baseline/US-07
    def test_invalid_run_two_json_is_malformed_without_revoking_baseline_readiness(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            (root / "runs/run-02.json").write_text("{ invalid\n", encoding="utf-8")

            result = evidence.evaluate(root)
            self.assertEqual(result["status"], "malformed")
            self.assertEqual(result["optional_replay"], {"status": "rejected", "errors": ["run-02:independent-replay-record-invalid"]})
            self.assertEqual(result["verdict"], "GO")
            self.assertEqual(result["blockers"], [])
            self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})

    def test_completed_run_two_requires_independent_operator_packet_and_evidence_contract(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            run_path = root / "runs/run-02.json"
            self.write(run_path, {
                "schema_version": 1,
                "run_id": "run-02",
                "mode": "independent-replay",
                "status": "passed",
                "attempted": True,
                "reason": "completed",
                "completion": {},
            })

            result = evidence.evaluate(root)
            self.assertEqual(result["optional_replay"], {"status": "rejected", "errors": ["run-02:completion-required-fields"]})
            self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})

    def test_completed_run_two_fails_closed_when_custody_files_or_review_are_fabricated(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            run = self.completed_run_two_fixture(root)
            (root / "runs/run-02-custody/smoke/chromium-netlog.json").unlink()
            self.write(root / "runs/run-02.json", run)

            self.assertIn("run-02:custody-files-invalid", evidence.evaluate(root)["optional_replay"]["errors"])

    def test_placeholder_build_binary_and_cdp_records_cannot_satisfy_us07(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            run = self.completed_run_two_fixture(root)
            custody = root / "runs/run-02-custody"
            (custody / "artifacts/Helium.app/Contents/MacOS/Helium").write_bytes(b"fixture executable\n")
            (custody / "logs/official-build.log").write_text("Ninja 1/1\n", encoding="utf-8")
            (custody / "smoke/cdp-targets-initial.json").write_text("[{}]\n", encoding="utf-8")
            self.reseal_run_two_custody(root, run)
            self.write(root / "runs/run-02.json", run)

            result = evidence.evaluate(root)
            self.assertIn("run-02:semantic-evidence-invalid", result["optional_replay"]["errors"])
            self.assertEqual(result["stories"]["US-07"], "satisfied")
            self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})

    def test_capture_hardware_fingerprint_is_allowlisted_and_never_captures_raw_ids(self) -> None:
        source = (PACKAGE / "run-02-operator-capture.sh").read_text(encoding="utf-8")
        self.assertNotIn("system_profiler", source)
        for forbidden in ("Serial Number", "Hardware UUID", "Provisioning UDID"):
            self.assertNotIn(forbidden, source)

    def test_thirty_two_byte_macho_header_cannot_satisfy_us07(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            run = self.completed_run_two_fixture(root)
            custody = root / "runs/run-02-custody"
            (custody / "artifacts/Helium.app/Contents/MacOS/Helium").write_bytes(b"\xcf\xfa\xed\xfe\x0c\x00\x00\x01" + b"\0" * 24)
            self.reseal_run_two_custody(root, run)
            self.write(root / "runs/run-02.json", run)

            self.assertIn("run-02:semantic-evidence-invalid", evidence.evaluate(root)["optional_replay"]["errors"])

    def test_macho_load_commands_require_alignment_minimums_segment_and_entry_point(self) -> None:
        cases = {
            "cmdsize-not-aligned": (self.segment_64(), self.main_command(), struct.pack("<II", 0x12345678, 9) + b"\0"),
            "undersized-lc-main": (self.segment_64(), struct.pack("<II", 0x80000028, 8)),
            "missing-lc-segment-64": (self.main_command(),),
            "missing-lc-main": (self.segment_64(),),
        }
        with tempfile.TemporaryDirectory() as temporary:
            path = Path(temporary) / "Helium"
            path.write_bytes(self.minimal_arm64_execute(self.segment_64(), self.main_command()))
            self.assertTrue(evidence.run_two_macho_arm64_executable_valid(path))
            for name, commands in cases.items():
                with self.subTest(name=name):
                    path.write_bytes(self.minimal_arm64_execute(*commands))
                    self.assertFalse(evidence.run_two_macho_arm64_executable_valid(path))

    def test_bundle_tree_requires_critical_helium_metadata_paths(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            run = self.completed_run_two_fixture(root)
            custody = root / "runs/run-02-custody"
            (custody / "artifacts/Helium.app/Contents/Info.plist").unlink()
            manifest_path = custody / "custody-manifest.json"
            manifest = self.read(manifest_path)
            manifest["entries"] = [entry for entry in manifest["entries"] if not entry["path"].endswith("Contents/Info.plist")]
            self.write(manifest_path, manifest)
            self.reseal_run_two_custody(root, run)
            self.write(root / "runs/run-02.json", run)

            self.assertIn("run-02:artifact-hashes-required", evidence.evaluate(root)["optional_replay"]["errors"])

    def test_only_custody_verified_independent_reviewed_run_two_satisfies_us07_and_baseline(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            self.write(root / "runs/run-02.json", self.completed_run_two_fixture(root))

            result = evidence.evaluate(root)
            self.assertEqual(result["stories"]["US-07"], "satisfied")
            self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})
            self.assertEqual(result["verdict"], "GO")

    def test_run_two_cannot_self_report_independence_when_canonical_run_one_identity_is_unavailable(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            self.write(root / "runs/run-02.json", self.completed_run_two_fixture(root, capture_run_one_identity=False))

            result = evidence.evaluate(root)
            self.assertIn("run-02:canonical-run-01-identity-required", result["optional_replay"]["errors"])
            self.assertEqual(result["stories"]["US-07"], "satisfied")
            self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})

    def test_current_captured_run_one_identity_is_authoritatively_hashed_while_run_two_is_pending(self) -> None:
        result = evidence.evaluate(PACKAGE)

        self.assertEqual(result["status"], "valid")
        self.assertIn("runs/run-01-identity-attestation.md", result["evidence_file_sha256"])
        self.assertEqual(result["stories"]["US-07"], "satisfied")
        self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})

    def test_run_one_identity_accepts_only_the_exact_historical_sentinel_or_verified_capture(self) -> None:
        sentinel = {
            "schema_version": 1,
            "record_id": "run-01-canonical-identity",
            "run_id": "run-01",
            "status": "not-captured",
        }
        cases = (
            ("captured-passed", lambda record: record.update({"status": "passed"}), True),
            ("captured-not-captured-with-extra-fields", lambda record: record.update({"status": "not-captured"}), True),
            ("not-captured-missing-key", lambda record: record.pop("run_id"), True),
            ("not-captured-extra-key", lambda record: record.update({"unexpected": True}), True),
            ("not-captured-content-drift", lambda record: record.update({"record_id": "other"}), True),
            ("exact-not-captured-sentinel", lambda record: None, False),
        )
        for name, mutate, invalid in cases:
            with self.subTest(name=name), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary)
                self.copy_package(root)
                if name.startswith("captured"):
                    self.captured_run_one_identity(root)
                record = self.read(root / "runs/run-01-identity.json") if name.startswith("captured") else dict(sentinel)
                mutate(record)
                self.write(root / "runs/run-01-identity.json", record)

                result = evidence.derive(root)
                check = subprocess.run([sys.executable, "-B", str(root / "validate_evidence.py"), "--check"], cwd=root, capture_output=True, text=True, check=False)
                self.assertEqual(result["status"], "malformed" if invalid else "valid")
                self.assertEqual("run-01:canonical-identity-attestation-invalid" in result["blockers"], invalid)
                self.assertNotEqual(check.returncode, 0) if invalid else self.assertEqual(check.returncode, 0)

    def test_pending_run_two_fails_closed_for_captured_run_one_identity_tampering(self) -> None:
        for name in ("mutated-attestation", "deleted-attestation", "operator-drift"):
            with self.subTest(name=name), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary)
                self.copy_package(root)
                self.captured_run_one_identity(root)
                evidence.derive(root)
                if name == "operator-drift":
                    identity = self.read(root / "runs/run-01-identity.json")
                    identity["canonical_operator_id"] = "drifted-operator"
                    self.write(root / "runs/run-01-identity.json", identity)
                elif name == "mutated-attestation":
                    (root / "runs/run-01-identity-attestation.md").write_text("mutated\n", encoding="utf-8")
                else:
                    (root / "runs/run-01-identity-attestation.md").unlink()

                result = evidence.evaluate(root)
                check = subprocess.run([sys.executable, "-B", str(root / "validate_evidence.py"), "--check"], cwd=root, capture_output=True, text=True, check=False)
                self.assertEqual(result["status"], "malformed")
                self.assertIn("run-01:canonical-identity-attestation-invalid", result["blockers"])
                self.assertNotEqual(check.returncode, 0)

    def test_run_two_must_bind_the_canonical_run_one_identity_record_and_review(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            run = self.completed_run_two_fixture(root)
            run["completion"]["run_01_identity"]["sha256"] = "0" * 64
            self.write(root / "runs/run-02.json", run)

            self.assertIn("run-02:canonical-run-01-identity-binding-invalid", evidence.evaluate(root)["optional_replay"]["errors"])

    def test_completed_run_two_rejects_fake_hashes_same_operator_or_host_pending_comparison_and_bad_smoke(self) -> None:
        cases = (
            ("fake-hash", lambda root, run: run["completion"]["build"].update({"log_sha256": "0" * 64}), "run-02:build-evidence-required"),
            ("same-host", lambda root, run: run["completion"]["machine"].update({"stable_host_identity_sha256": "1" * 64}), "run-02:distinct-machine-fingerprint-required"),
            ("same-operator", lambda root, run: run["completion"]["operator"].update({"run_01_operator_id": run["completion"]["operator"]["id"]}), "run-02:distinct-operator-attestation-required"),
            ("pending-comparison", lambda root, run: (root / "runs/run-02-custody/comparison/run-01-difference.md").write_text("PENDING\n", encoding="utf-8"), "run-02:artifact-difference-explanation-required"),
            ("stale-child", lambda root, run: (root / "runs/run-02-custody/smoke/child-process.txt").write_text("child_pid_matches_executable=false\nchild_pid_matches_profile=false\n", encoding="utf-8"), "run-02:smoke-process-or-crash-evidence-invalid"),
            ("stale-port", lambda root, run: (root / "runs/run-02-custody/smoke/port-ownership.txt").write_text("listener_pid_matches_child=false\n", encoding="utf-8"), "run-02:smoke-process-or-crash-evidence-invalid"),
            ("crash", lambda root, run: (root / "runs/run-02-custody/smoke/crash-reports.txt").write_text("Helium crash report\n", encoding="utf-8"), "run-02:smoke-process-or-crash-evidence-invalid"),
            ("fatal", lambda root, run: (root / "runs/run-02-custody/smoke/fatal-log-scan.txt").write_text("fatal error\n", encoding="utf-8"), "run-02:smoke-process-or-crash-evidence-invalid"),
        )
        for name, mutation, expected in cases:
            with self.subTest(name=name), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary)
                self.copy_package(root)
                run = self.completed_run_two_fixture(root)
                mutation(root, run)
                self.reseal_run_two_custody(root, run)
                if name in {"fake-hash", "same-host"}:
                    mutation(root, run)
                self.write(root / "runs/run-02.json", run)
                self.assertIn(expected, evidence.evaluate(root)["optional_replay"]["errors"])

    def test_completed_run_two_requires_a_normalized_portable_complete_bundle_tree_manifest(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            run = self.completed_run_two_fixture(root)
            tree = root / "runs/run-02-custody/artifacts/app-files.sha256"
            tree.write_text(tree.read_text(encoding="utf-8") + ("0" * 64) + "  /absolute/escape\n", encoding="utf-8")
            self.reseal_run_two_custody(root, run)
            self.write(root / "runs/run-02.json", run)

            self.assertIn("run-02:artifact-hashes-required", evidence.evaluate(root)["optional_replay"]["errors"])

    def test_custody_sealer_writes_portable_relative_paths_and_exact_hashes(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            custody = Path(temporary) / "captured"
            (custody / "host").mkdir(parents=True)
            (custody / "host/fingerprint.txt").write_text("arm64\n", encoding="utf-8")
            result = subprocess.run([sys.executable, str(PACKAGE / "run-02-custody-seal.py"), str(custody), "runs/run-02-custody"], capture_output=True, text=True, check=False)
            self.assertEqual(result.returncode, 0, result.stderr)
            manifest = self.read(custody / "custody-manifest.json")
            self.assertEqual(manifest["entries"], [{"path": "runs/run-02-custody/host/fingerprint.txt", "size": 6, "sha256": evidence.digest(custody / "host/fingerprint.txt")}])

    def test_run_two_custody_rejects_root_manifest_intermediate_and_leaf_symlinks(self) -> None:
        for mode in ("root", "manifest", "intermediate", "leaf"):
            with self.subTest(mode=mode), tempfile.TemporaryDirectory() as temporary:
                real_root = Path(temporary) / "real"
                real_root.mkdir()
                self.copy_package(real_root)
                self.write(real_root / "runs/run-02.json", self.completed_run_two_fixture(real_root))
                evaluation_root = real_root
                custody = real_root / "runs/run-02-custody"
                if mode == "root":
                    evaluation_root = Path(temporary) / "linked-root"
                    os.symlink(real_root, evaluation_root)
                elif mode == "manifest":
                    manifest = custody / "custody-manifest.json"
                    target = custody / "real-manifest.json"
                    manifest.rename(target)
                    os.symlink(target, manifest)
                elif mode == "intermediate":
                    smoke = custody / "smoke"
                    target = custody / "real-smoke"
                    smoke.rename(target)
                    os.symlink(target, smoke)
                else:
                    netlog = custody / "smoke/chromium-netlog.json"
                    target = custody / "smoke/real-netlog.json"
                    netlog.rename(target)
                    os.symlink(target, netlog)

                result = evidence.evaluate(evaluation_root)
                self.assertIn("run-02:custody-symlink-invalid", result["optional_replay"]["errors"])
                self.assertEqual(result["stories"]["US-07"], "satisfied")
                if mode == "root":
                    self.assertIn("run-01:canonical-identity-attestation-invalid", result["blockers"])
                else:
                    self.assertEqual(result["verdicts"]["baseline"], {"verdict": "GO", "blockers": []})

    def test_custody_sealer_rejects_root_manifest_intermediate_and_leaf_symlinks(self) -> None:
        for mode in ("root", "manifest", "intermediate", "leaf"):
            with self.subTest(mode=mode), tempfile.TemporaryDirectory() as temporary:
                outer = Path(temporary)
                custody = outer / "custody"
                (custody / "nested").mkdir(parents=True)
                (custody / "nested/evidence.txt").write_text("evidence\n", encoding="utf-8")
                invocation_root = custody
                if mode == "root":
                    invocation_root = outer / "linked-custody"
                    os.symlink(custody, invocation_root)
                elif mode == "manifest":
                    manifest = custody / "custody-manifest.json"
                    target = custody / "real-manifest.json"
                    target.write_text("{}\n", encoding="utf-8")
                    os.symlink(target, manifest)
                elif mode == "intermediate":
                    nested = custody / "nested"
                    target = custody / "real-nested"
                    nested.rename(target)
                    os.symlink(target, nested)
                else:
                    leaf = custody / "nested/evidence.txt"
                    target = custody / "nested/real-evidence.txt"
                    leaf.rename(target)
                    os.symlink(target, leaf)
                result = subprocess.run([sys.executable, str(PACKAGE / "run-02-custody-seal.py"), str(invocation_root), "runs/run-02-custody"], capture_output=True, text=True, check=False)
                self.assertEqual(result.returncode, 2)

    def test_generated_readme_is_structured_and_never_repeats_the_old_failure_as_official_truth(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            evidence.derive(root)
            readme = (root / "README.md").read_text(encoding="utf-8")
            self.assertIn("Official `./build.sh arm64` build: passed", readme)
            self.assertIn("compact Run 01 build/source closure", readme)
            self.assertIn("Runtime endpoint semantics remain distribution-scoped", readme)
            self.assertNotIn("PCH blocked the official", readme)

    # // @story dunton/helium-upstream-baseline/US-08
    def test_generated_readme_names_both_verdict_scopes_and_their_blockers(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            evidence.derive(root)
            readme = (root / "README.md").read_text(encoding="utf-8")

        self.assertIn("## Baseline verdict", readme)
        self.assertIn("## Distribution verdict", readme)
        self.assertIn("**GO** — unchanged-upstream reproducibility only.", readme)
        self.assertIn("`distribution:assets-require-replacement:32`", readme)

    def test_invalid_run_derives_blocked_readme_not_a_hard_coded_pass(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            run = self.read(root / "runs/run-01.json")
            run["build"]["exit_code"] = 1
            self.write(root / "runs/run-01.json", run)
            evidence.derive(root)
            readme = (root / "README.md").read_text(encoding="utf-8")
            self.assertIn("build: invalid", readme)
            self.assertNotIn("build: passed (exit 0", readme)

    def test_role_substitution_shutdown_tamper_and_sixth_unknown_fail_closed(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            run = self.read(root / "runs/run-01.json")
            run["application"]["artifact_id"] = "official-smoke-attempt-04-title"
            self.write(root / "runs/run-01.json", run)
            self.assertIn("run-01:artifact-binding-invalid:application", evidence.evaluate(root)["blockers"])
            run = self.read(root / "runs/run-01.json")
            run["application"]["artifact_id"] = "official-run-01-app-executable"
            run["smoke"]["artifact_ids"][8] = "official-smoke-initial-target"
            self.write(root / "runs/run-01.json", run)
            self.assertIn("run-01:smoke-contract-invalid", evidence.evaluate(root)["blockers"])
            ledger_path = root / "inherited-ledger.json"
            ledger = self.read(ledger_path)
            ledger["unknowns"].append(ledger["unknowns"][0])
            self.write(ledger_path, ledger)
            self.assertIn("ledger:three-distribution-scope-blockers-required", evidence.evaluate(root)["blockers"])

    def test_nonempty_build_source_unresolved_input_is_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            inventory_path = root / "source-inventory.json"
            inventory = self.read(inventory_path)
            inventory["unresolved_inputs"] = [{"id": "unbound-build-input", "reason": "unbound"}]
            self.write(inventory_path, inventory)
            self.assertIn("source:current-build-input-unresolved-input-invalid", evidence.evaluate(root)["blockers"])

    def test_active_distribution_endpoint_unknown_cannot_repeat_the_superseded_pch_failure(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            ledger_path = root / "inherited-ledger.json"
            ledger = self.read(ledger_path)
            endpoint_audit = next(row for row in ledger["unknowns"] if row["category"] == "endpoint-semantics")
            endpoint_audit["observed_facts"] = "No valid application exists after the upstream PCH failure, so final-bundle and runtime endpoint reconciliation remain unperformed."
            self.write(ledger_path, ledger)
            self.assertIn("ledger:active-unknown-stale-pch-or-no-app-claim", evidence.evaluate(root)["blockers"])

    def test_canonical_unknown_id_category_mapping_cannot_be_swapped(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            ledger_path = root / "inherited-ledger.json"
            ledger = self.read(ledger_path)
            ledger["unknowns"][0]["category"], ledger["unknowns"][1]["category"] = ledger["unknowns"][1]["category"], ledger["unknowns"][0]["category"]
            self.write(ledger_path, ledger)
            self.assertIn("ledger:three-distribution-scope-blockers-required", evidence.evaluate(root)["blockers"])

    def test_current_runtime_fetch_unresolved_input_must_be_the_single_canonical_row(self) -> None:
        for mutation in ("missing", "extra", "rewritten"):
            with self.subTest(mutation=mutation), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary)
                self.copy_package(root)
                inventory_path = root / "source-inventory.json"
                inventory = self.read(inventory_path)
                if mutation == "missing":
                    inventory["unresolved_inputs"] = [{"id": "missing", "reason": "missing"}]
                elif mutation == "extra":
                    inventory["unresolved_inputs"].append({"id": "extra", "reason": "extra"})
                else:
                    inventory["unresolved_inputs"] = [{"id": "rewritten", "reason": "rewritten"}]
                self.write(inventory_path, inventory)
                self.assertIn("source:current-build-input-unresolved-input-invalid", evidence.evaluate(root)["blockers"])

    def test_consistency_seals_reject_single_artifact_mutation_without_authenticity_claims(self) -> None:
        mutations = (
            ("runs/run-01.json", "run-01:consistency-seal-mismatch", lambda record: record["smoke"].__setitem__("acceptance", "attempt05 is authoritative")),
            ("source-inventory.json", "source:consistency-seal-mismatch", lambda record: record["selected_pair"].__setitem__("note", "attempt05 is the primary functional smoke")),
            ("inherited-ledger.json", "ledger:consistency-seal-mismatch", lambda record: next(row for row in record["unknowns"] if row["category"] == "endpoint-semantics").__setitem__("upstream_claims", "The PCH configuration broke compilation and the app was never produced.")),
        )
        for name, expected_blocker, mutate in mutations:
            with self.subTest(name=name), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary)
                self.copy_package(root)
                path = root / name
                record = self.read(path)
                mutate(record)
                self.write(path, record)
                result = evidence.evaluate(root)
                self.assertIn(expected_blocker, result["blockers"])
                if name == "runs/run-01.json":
                    self.assertEqual(result["stories"]["US-05"], "blocked")
                    self.assertEqual(result["stories"]["US-06"], "blocked")

    def test_manifest_failure_attempt05_primary_claim_and_resolved_sixth_unknown_fail_closed(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.copy_package(root)
            inventory_path = root / "source-inventory.json"
            inventory = self.read(inventory_path)
            inventory["official_run_contract"]["portable_bundle_manifest"]["entry_count"] = 323
            self.write(inventory_path, inventory)
            result = evidence.evaluate(root)
            self.assertEqual(result["official_build"], "invalid")
            self.assertEqual(result["stories"]["US-06"], "blocked")
            procedure = root / "build-procedure.md"
            procedure.write_text(procedure.read_text(encoding="utf-8") + "\nAttempt05 is the authoritative smoke result.\n", encoding="utf-8")
            self.assertIn("procedure-contradicts-official-release", evidence.evaluate(root)["blockers"])
            ledger_path = root / "inherited-ledger.json"
            ledger = self.read(ledger_path)
            ledger["unknowns"].append({"id": "unknown:resolved-extra", "category": "patch-provenance", "disposition": "resolved"})
            self.write(ledger_path, ledger)
            self.assertIn("ledger:three-distribution-scope-blockers-required", evidence.evaluate(root)["blockers"])


if __name__ == "__main__":
    unittest.main()
