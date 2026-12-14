import copy
import csv
import hashlib
import inspect
import io
import json
import os
import re
import shutil
import signal
import socket
import stat
import struct
import subprocess
import sys
import tempfile
import threading
import time
import unittest
import warnings
import zipfile
import urllib.error
import urllib.request
from unittest import mock
from datetime import datetime, timedelta, timezone
from pathlib import Path, PurePosixPath
from typing import Callable

try:
    from . import derive_u1
    from . import run_u1 as runner
    from . import validate_u1 as validator
except ImportError:
    import derive_u1
    import run_u1 as runner
    import validate_u1 as validator

sys.modules.setdefault("derive_u1", derive_u1)
sys.modules.setdefault("run_u1", runner)
sys.modules.setdefault("validate_u1", validator)
validate = validator.validate
CDPConnection = runner.CDPConnection
WebSocketTransport = runner.WebSocketTransport
build_browser_command = runner.build_browser_command
close_process_tree = runner.close_process_tree
ensure_unique_case_resources = runner.ensure_unique_case_resources
read_upgrade_response = runner.read_upgrade_response
prepare_q6_media = runner.prepare_q6_media
plan_case_resources = runner.plan_case_resources
require_current_pair = runner.require_current_pair
run_q0_precheck = runner.run_q0_precheck
run_cases = runner.run_cases
validate_case_resource_table = runner.validate_case_resource_table
verify_fixtures = runner.verify_fixtures


HERE = Path(__file__).resolve().parent
EVIDENCE = HERE.parent
MATRIX = HERE / "matrix.json"
U0_RUN = EVIDENCE / "runs" / "run-01.json"
U0_SOURCE = EVIDENCE / "source-inventory.json"
U0_RETAINED = EVIDENCE / "retained-artifacts.json"
REPOSITORY = HERE.parents[6]
README = HERE / "README.md"
ACTIVE_PLAN = HERE.parent.parent / ".work/plans/2026-08-25-02-prove-unchanged-helium-quality-matrix.md"


def task7_section() -> str:
    plan = ACTIVE_PLAN.read_text(encoding="utf-8")
    return plan.split("### Task 7:", 1)[1].split("### Task 8:", 1)[0]


def task7_shell_blocks() -> list[str]:
    return re.findall(r"```sh\n(.*?)```", task7_section(), flags=re.DOTALL)


def task7_test_procedure(candidate: Path) -> tuple[str, Path, Path]:
    procedure = "\n".join(task7_shell_blocks())
    procedure, replacements = re.subn(
        r"(?m)^CANDIDATE_ROOT=.*$", f"CANDIDATE_ROOT={candidate}", procedure, count=1
    )
    if replacements != 1:
        raise AssertionError("Task 7 must assign CANDIDATE_ROOT exactly once")
    run_matches = re.findall(r'(?m)^RUN_ROOT="\$CANDIDATE_ROOT/u1/(run-[0-9]+)"$', procedure)
    log_matches = re.findall(r'(?m)^LOG_ROOT="\$CANDIDATE_ROOT/u1/(run-[0-9]+-operator-logs)"$', procedure)
    if len(run_matches) != 1 or len(log_matches) != 1:
        raise AssertionError("Task 7 must expose one numbered run root and matching log root")
    run_name = run_matches[0]
    if log_matches[0] != f"{run_name}-operator-logs":
        raise AssertionError("Task 7 run and log attempts must match")
    return procedure, candidate / "u1" / run_name, candidate / "u1" / log_matches[0]


def task4_transcript(messages: list[tuple[str, dict[str, object]]]) -> list[dict[str, object]]:
    rows = []
    for index, (kind, message) in enumerate(messages):
        encoded = json.dumps(message, sort_keys=True, separators=(",", ":")).encode()
        rows.append({"index": index, "at": f"2026-08-25T12:00:{index:02d}Z", "kind": kind,
                     "message": message, "sha256": hashlib.sha256(encoded).hexdigest()})
    return rows


def bound_transcript(extra: list[tuple[str, dict[str, object]]], target: str = "p", session: str = "s") -> list[dict[str, object]]:
    return task4_transcript([("request", {"id": 1, "method": "Target.attachToTarget", "params": {"targetId": target, "flatten": True}}),
                             ("response", {"id": 1, "result": {"sessionId": session}}), *extra])


def cdp_target_info(target_id: str, target_type: str = "page", **updates: object) -> dict[str, object]:
    return {"targetId": target_id, "type": target_type, "title": "", "url": "about:blank",
            "attached": False, **updates}


def realistic_q7_transcript(receipt: dict[str, object]) -> list[dict[str, object]]:
    invalid = receipt["invalid"]; trusted = receipt["trusted"]
    extra = [
        ("request", {"id": 2, "method": "Security.enable", "params": {}, "sessionId": "s"}), ("response", {"id": 2, "result": {}, "sessionId": "s"}),
        ("request", {"id": 3, "method": "Page.enable", "params": {}, "sessionId": "s"}), ("response", {"id": 3, "result": {}, "sessionId": "s"}),
        ("request", {"id": 5, "method": "Runtime.evaluate", "params": {"expression": runner.Q7_TRUSTED_IDENTITY_EXPRESSION, "returnByValue": True}, "sessionId": "s"}), ("response", {"id": 5, "result": {"result": {"type": "object", "value": {"title": trusted["title"], "url": trusted["final_url"]}}}, "sessionId": "s"}),
        ("request", {"id": 6, "method": "Page.navigate", "params": {"url": invalid["url"]}, "sessionId": "s"}), ("response", {"id": 6, "result": {"frameId": "f", "errorText": "net::ERR_CERT_AUTHORITY_INVALID"}, "sessionId": "s"}),
        ("event", {"method": "Security.certificateError", "params": {"eventId": 7, "errorType": "net::ERR_CERT_AUTHORITY_INVALID", "requestURL": invalid["url"]}, "sessionId": "s"}),
        ("request", {"id": 7, "method": "Runtime.evaluate", "params": {"expression": runner.Q7_INTERSTITIAL_IDENTITY_EXPRESSION, "returnByValue": True}, "sessionId": "s"}), ("response", {"id": 7, "result": {"result": {"type": "object", "value": invalid["page_identity"]}}, "sessionId": "s"}),
        ("request", {"id": 8, "method": "Browser.close", "params": {}}), ("response", {"id": 8, "result": {}}),
    ]
    return bound_transcript(extra)


def chromium_netlog_constants(event_type_count: int = 629) -> dict[str, object]:
    selected = ["URL_REQUEST_START_JOB", "TCP_CONNECT_ATTEMPT", "UDP_CONNECT", "UDP_BYTES_SENT"]
    event_types = {name: index for index, name in enumerate(selected)}
    event_types.update({f"UNSELECTED_EVENT_{index:04d}": index for index in range(len(selected), event_type_count)})
    return {
        "logFormatVersion": 1,
        "logEventTypes": event_types,
        "logSourceType": {"NONE": 0, "URL_REQUEST": 1, "SOCKET": 2},
        "logEventPhase": {"PHASE_NONE": 0, "PHASE_BEGIN": 1, "PHASE_END": 2},
    }


def chromium_netlog_event(
    constants: dict[str, object], event_name: str, phase_name: str, *,
    params: dict[str, object] | None = None, source_id: int = -1,
    source_type_name: str = "URL_REQUEST", time_value: object = "613184508",
    start_time: object = "613184500",
) -> dict[str, object]:
    event_types = constants["logEventTypes"]
    phases = constants["logEventPhase"]
    source_types = constants["logSourceType"]
    assert isinstance(event_types, dict) and isinstance(phases, dict) and isinstance(source_types, dict)
    event = {
        "time": time_value,
        "source": {"id": source_id, "type": source_types[source_type_name], "start_time": start_time},
        "type": event_types[event_name],
        "phase": phases[phase_name],
    }
    if params is not None:
        event["params"] = params
    return event


def chromium_netlog(*events: dict[str, object], constants: dict[str, object] | None = None) -> dict[str, object]:
    value = constants or chromium_netlog_constants()
    return {"constants": value, "events": list(events)}


class NetLogParserTests(unittest.TestCase):
    def valid_document(self) -> dict[str, object]:
        constants = chromium_netlog_constants()
        return chromium_netlog(
            chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN",
                                  params={"url": "https://example.com/"}),
            constants=constants,
        )

    def test_extracts_only_event_type_aware_destinations_from_authentic_shapes(self) -> None:
        constants = chromium_netlog_constants()
        events = [
            chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN",
                                  params={"url": "https://EXAMPLE.com/path", "bytes": "x" * 5_240}),
            chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN",
                                  params={"url": "wss://services.helium.imput.net/socket"}, source_id=-2),
            chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN",
                                  params={"url": "https://cdn.example.net/asset"}, source_id=-3),
            chromium_netlog_event(constants, "TCP_CONNECT_ATTEMPT", "PHASE_BEGIN",
                                  params={"address": "93.184.216.34:443"}, source_id=-4, source_type_name="SOCKET"),
            chromium_netlog_event(constants, "TCP_CONNECT_ATTEMPT", "PHASE_BEGIN",
                                  params={"address": "[2001:0db8:0:0:0:0:0:1]:443"}, source_id=-5, source_type_name="SOCKET"),
            chromium_netlog_event(constants, "UDP_CONNECT", "PHASE_BEGIN",
                                  params={"address": "1.1.1.1:443"}, source_id=-6, source_type_name="SOCKET"),
            chromium_netlog_event(constants, "UDP_CONNECT", "PHASE_BEGIN",
                                  params={"address": "8.8.8.8:53"}, source_id=-7, source_type_name="SOCKET"),
            chromium_netlog_event(constants, "UDP_BYTES_SENT", "PHASE_NONE",
                                  params={"address": "[2606:4700:4700::1111]:443"}, source_id=-8, source_type_name="SOCKET"),
            chromium_netlog_event(constants, "UDP_BYTES_SENT", "PHASE_NONE",
                                  params={"address": "9.9.9.9:53"}, source_id=-9, source_type_name="SOCKET"),
            chromium_netlog_event(constants, "UNSELECTED_EVENT_0004", "PHASE_NONE", params={
                "url": "(probe)", "host": "https://diagnostic.example/", "hostname": "ignored.example",
                "address": "127.0.0.1:9222", "dns_result": {"address": "203.0.113.9:443"},
            }, source_id=-10),
            chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_END",
                                  params={"url": "https://wrong-phase.example/"}, source_id=-11),
            chromium_netlog_event(constants, "UNSELECTED_EVENT_0005", "PHASE_NONE", source_id=-12),
        ]
        self.assertEqual(derive_u1.netlog_hosts(chromium_netlog(*events, constants=constants)), [
            "1.1.1.1", "2001:db8::1", "2606:4700:4700::1111", "8.8.8.8", "9.9.9.9",
            "93.184.216.34", "cdn.example.net", "example.com", "services.helium.imput.net",
        ])

    def test_selected_authority_fields_fail_closed(self) -> None:
        cases = [
            ("URL_REQUEST_START_JOB", "PHASE_BEGIN", {"url": "ftp://example.com/"}, "netlog URL"),
            ("URL_REQUEST_START_JOB", "PHASE_BEGIN", {"url": "https:///missing-host"}, "netlog URL"),
            ("URL_REQUEST_START_JOB", "PHASE_BEGIN", {"url": 7}, "netlog URL"),
            ("TCP_CONNECT_ATTEMPT", "PHASE_BEGIN", {"address": "example.com:443"}, "netlog address"),
            ("TCP_CONNECT_ATTEMPT", "PHASE_BEGIN", {"address": "2001:db8::1:443"}, "netlog address"),
            ("UDP_CONNECT", "PHASE_BEGIN", {"address": "1.2.3.4:0"}, "netlog address"),
            ("UDP_CONNECT", "PHASE_BEGIN", {"address": "1.2.3.4:65536"}, "netlog address"),
            ("UDP_BYTES_SENT", "PHASE_NONE", {"address": "[not-an-ip]:443"}, "netlog address"),
        ]
        for event_name, phase_name, params, error in cases:
            with self.subTest(event=event_name, params=params), self.assertRaisesRegex(ValueError, error):
                constants = chromium_netlog_constants()
                derive_u1.netlog_hosts(chromium_netlog(
                    chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN",
                                          params={"url": "https://valid.example/"}),
                    chromium_netlog_event(constants, event_name, phase_name, params=params, source_id=-2),
                    constants=constants,
                ))

    def test_required_selected_authority_cannot_be_omitted(self) -> None:
        cases = [
            ("URL_REQUEST_START_JOB", None, "netlog URL"),
            ("URL_REQUEST_START_JOB", {}, "netlog URL"),
            ("URL_REQUEST_START_JOB", {"address": "1.2.3.4:443"}, "netlog URL"),
            ("TCP_CONNECT_ATTEMPT", None, "netlog address"),
            ("TCP_CONNECT_ATTEMPT", {}, "netlog address"),
            ("TCP_CONNECT_ATTEMPT", {"url": "https://ignored.example/"}, "netlog address"),
            ("UDP_CONNECT", None, "netlog address"),
            ("UDP_CONNECT", {}, "netlog address"),
            ("UDP_CONNECT", {"url": "https://ignored.example/"}, "netlog address"),
        ]
        for event_name, params, error in cases:
            constants = chromium_netlog_constants()
            bad = chromium_netlog_event(constants, event_name, "PHASE_BEGIN", params=params, source_id=-2)
            valid = chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN",
                                          params={"url": "https://valid.example/"})
            with self.subTest(event=event_name, params=params), self.assertRaisesRegex(ValueError, error):
                derive_u1.netlog_hosts(chromium_netlog(valid, bad, constants=constants))

        constants = chromium_netlog_constants()
        optional = chromium_netlog_event(constants, "UDP_BYTES_SENT", "PHASE_NONE", params=None, source_id=-2)
        valid = chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN",
                                      params={"url": "https://valid.example/"})
        self.assertEqual(derive_u1.netlog_hosts(chromium_netlog(valid, optional, constants=constants)), ["valid.example"])

    def test_selected_events_only_contribute_in_authoritative_phases(self) -> None:
        constants = chromium_netlog_constants()
        events = [
            chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_END", params={"url": "(probe)"}),
            chromium_netlog_event(constants, "TCP_CONNECT_ATTEMPT", "PHASE_NONE", params={"address": "local"}, source_id=-2),
            chromium_netlog_event(constants, "UDP_CONNECT", "PHASE_END", params={"address": "dns-result"}, source_id=-3),
            chromium_netlog_event(constants, "UDP_BYTES_SENT", "PHASE_BEGIN", params={"address": "generic"}, source_id=-4),
            chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN",
                                  params={"url": "https://selected.example/"}, source_id=-5),
        ]
        self.assertEqual(derive_u1.netlog_hosts(chromium_netlog(*events, constants=constants)), ["selected.example"])

    def test_registry_contract_rejects_invalid_or_unknown_ids(self) -> None:
        mutations: list[tuple[str, Callable[[dict[str, object]], None], str]] = [
            ("bool format", lambda d: d["constants"].update({"logFormatVersion": True}), "logFormatVersion"),
            ("wrong format", lambda d: d["constants"].update({"logFormatVersion": 2}), "logFormatVersion"),
            ("duplicate event value", lambda d: d["constants"]["logEventTypes"].update({"DUPLICATE": 0}), "logEventTypes"),
            ("event value hole", lambda d: d["constants"]["logEventTypes"].update({"UNSELECTED_EVENT_0004": 630}), "logEventTypes"),
            ("bool event value", lambda d: d["constants"]["logEventTypes"].update({"URL_REQUEST_START_JOB": True}), "logEventTypes"),
            ("empty event name", lambda d: d["constants"]["logEventTypes"].update({"": 629}), "logEventTypes"),
            ("long event name", lambda d: d["constants"]["logEventTypes"].update({"X" * 129: 629}), "logEventTypes"),
            ("missing selected event", lambda d: d["constants"]["logEventTypes"].pop("UDP_CONNECT"), "logEventTypes"),
            ("missing phase", lambda d: d["constants"]["logEventPhase"].pop("PHASE_END"), "logEventPhase"),
            ("duplicate phase value", lambda d: d["constants"]["logEventPhase"].update({"DUPLICATE": 0}), "logEventPhase"),
            ("unknown event id", lambda d: d["events"][0].update({"type": 9000}), "event types"),
            ("unknown phase id", lambda d: d["events"][0].update({"phase": 9000}), "event types"),
            ("unknown source id", lambda d: d["events"][0]["source"].update({"type": 9000}), "event types"),
        ]
        for name, mutate, error in mutations:
            document = self.valid_document()
            mutate(document)
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, error):
                derive_u1.netlog_hosts(document)
        document = self.valid_document()
        document["events"][0]["params"]["items"] = [0] * 10_001
        with self.assertRaisesRegex(ValueError, "netlog array"):
            derive_u1.netlog_hosts(document)
        document = self.valid_document()
        nested: object = 0
        for _ in range(13):
            nested = {"child": nested}
        document["events"][0]["params"]["nested"] = nested
        with self.assertRaisesRegex(ValueError, "netlog depth"):
            derive_u1.netlog_hosts(document)

        for count, registry_name in ((0, "logEventTypes"), (4097, "logEventTypes")):
            document = self.valid_document()
            document["constants"][registry_name] = {f"EVENT_{index}": index for index in range(count)}
            with self.subTest(count=count), self.assertRaisesRegex(ValueError, registry_name):
                derive_u1.netlog_hosts(document)
        document = self.valid_document()
        document["constants"]["logSourceType"] = {f"SOURCE_{index}": index for index in range(257)}
        with self.assertRaisesRegex(ValueError, "logSourceType"):
            derive_u1.netlog_hosts(document)

    def test_source_schema_id_and_time_contract(self) -> None:
        for source_id in (-2_147_483_648, -1, 1, 2_147_483_647):
            document = self.valid_document()
            document["events"][0]["source"]["id"] = source_id
            with self.subTest(valid_source_id=source_id):
                self.assertEqual(derive_u1.netlog_hosts(document), ["example.com"])
        for source_id in (0, -2_147_483_649, 2_147_483_648, True):
            document = self.valid_document()
            document["events"][0]["source"]["id"] = source_id
            with self.subTest(invalid_source_id=source_id), self.assertRaisesRegex(ValueError, "source id"):
                derive_u1.netlog_hosts(document)
        for key, value in (("start_time", " 1"), ("start_time", "1e3"), ("start_time", True), ("time", ".1")):
            document = self.valid_document()
            target = document["events"][0]["source"] if key == "start_time" else document["events"][0]
            target[key] = value
            with self.subTest(key=key, value=value), self.assertRaisesRegex(ValueError, "event (start_)?time"):
                derive_u1.netlog_hosts(document)
        for key in ("time", "start_time"):
            for value in (str(-2**63), "-1", "0", str(2**63 - 1)):
                document = self.valid_document()
                target = document["events"][0] if key == "time" else document["events"][0]["source"]
                target[key] = value
                with self.subTest(key=key, valid=value):
                    self.assertEqual(derive_u1.netlog_hosts(document), ["example.com"])
            for value in (0, 1, -1, 1.0, True, "", "01", "-0", "+1", "1.0", "1e3",
                          str(-2**63 - 1), str(2**63)):
                document = self.valid_document()
                target = document["events"][0] if key == "time" else document["events"][0]["source"]
                target[key] = value
                with self.subTest(key=key, invalid=value), self.assertRaisesRegex(ValueError, "event (start_)?time"):
                    derive_u1.netlog_hosts(document)
        document = self.valid_document()
        document["events"][0]["source"].pop("start_time")
        with self.assertRaisesRegex(ValueError, "netlog source"):
            derive_u1.netlog_hosts(document)
        for target, key in (("event", "extra"), ("source", "extra")):
            document = self.valid_document()
            row = document["events"][0] if target == "event" else document["events"][0]["source"]
            row[key] = 1
            with self.subTest(exact_schema=target), self.assertRaisesRegex(ValueError, f"netlog {target}"):
                derive_u1.netlog_hosts(document)

    def test_params_are_optional_and_opaque_values_remain_scoped_and_bounded(self) -> None:
        constants = chromium_netlog_constants()
        absent = chromium_netlog_event(constants, "UNSELECTED_EVENT_0004", "PHASE_NONE", params=None)
        valid = chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN",
                                      params={"url": "https://example.com/", "diagnostic": "x" * 4_096,
                                              "bytes": "y" * (64 * 1_024)}, source_id=-2)
        self.assertEqual(derive_u1.netlog_hosts(chromium_netlog(absent, valid, constants=constants)), ["example.com"])

        mutations: list[tuple[str, Callable[[dict[str, object]], None], str]] = [
            ("generic string", lambda d: d["events"][0]["params"].update({"diagnostic": "x" * 4_097}), "netlog string"),
            ("bytes string", lambda d: d["events"][0]["params"].update({"bytes": "x" * (64 * 1_024 + 1)}), "netlog string"),
            ("params width", lambda d: d["events"][0].update({"params": {f"key-{index}": index for index in range(257)}}), "netlog object"),
            ("constants width", lambda d: d["constants"].update({f"extra-{index}": index for index in range(253)}), "netlog constants"),
        ]
        for name, mutate, error in mutations:
            document = self.valid_document()
            mutate(document)
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, error):
                derive_u1.netlog_hosts(document)


class RawDerivationContractTests(unittest.TestCase):
    def test_q8_controls_are_derived_only_from_closed_ax_outputs(self) -> None:
        rows = []
        roles = ("AXTab", "AXTextField", "AXButton", "AXButton", "AXButton")
        operations = ("Control-Tab", "Command-L", "VoiceOver-Control-Option-Space", "VoiceOver-Control-Option-Space", "VoiceOver-Control-Option-Space")
        for index, (control, role, operation) in enumerate(zip(("tab strip", "omnibox", "profile control", "extension UI", "download UI"), roles, operations, strict=True), 1):
            script = f"canonical script {index}\n"
            before = {"role": role, "title": f"Observed {index}", "description": "", "value": "", "focused": False, "visible": True}
            after = {**before, "focused": True}
            if control == "tab strip":
                before.update({"title": "Tab A", "value": "selected"}); after.update({"title": "Tab B", "value": "selected"})
                post = {"kind": "selected-tab-change", "prior_identity": "AXTab:Tab A", "result_identity": "AXTab:Tab B"}
            elif control == "omnibox":
                post = {"kind": "focus-transition", "prior_identity": "AXTab:Tab B", "result_identity": f"{role}:Observed {index}"}
            else:
                label = {"profile control": "Profile menu", "extension UI": "Extensions popover", "download UI": "Downloads window"}[control]
                post = {"kind": "surface-appeared", "surface_role": "AXWindow", "surface_label": label,
                        "surface_window": f"window-{index}", "before_visible": False, "after_visible": True}
            post_fields = list(post.values())
            raw_fields = ["true", "true", *[str(before[key]).lower() if type(before[key]) is bool else before[key] for key in ("role", "title", "description", "value", "focused", "visible")], *[str(after[key]).lower() if type(after[key]) is bool else after[key] for key in ("role", "title", "description", "value", "focused", "visible")], *[str(value).lower() if type(value) is bool else value for value in post_fields]]
            rows.append({"sequence": index, "control": control, "focus_position": index,
                "keyboard_operation": operation, "osascript_path": "/usr/bin/osascript",
                "script_ref": "/raw/q08/ax-capture.applescript", "script": script, "script_bytes": len(script.encode()), "script_sha256": hashlib.sha256(script.encode()).hexdigest(),
                "started_at": f"2026-08-25T12:00:{index * 2:02d}Z", "finished_at": f"2026-08-25T12:00:{index * 2 + 1:02d}Z",
                "rc": 0, "stdout": chr(30).join(raw_fields) + "\n", "voiceover_process_running": True, "voiceover_enabled": True,
                "before": before, "after": after, "postcondition": post})
        canonical = rows[0]["script"].encode()
        for row in rows:
            row["script"] = canonical.decode(); row["script_bytes"] = len(canonical); row["script_sha256"] = hashlib.sha256(canonical).hexdigest()
        derived = derive_u1.derive_q8_controls(rows, "/raw/q08/ax-capture.applescript", canonical)
        self.assertEqual(["Tab B", "Observed 2", "Observed 3", "Observed 4", "Observed 5"], [row["name"] for row in derived])
        for mutation in (
            lambda values: values[0].update({"rc": 1}),
            lambda values: values[1]["after"].update({"role": "AXButton"}),
            lambda values: values[2]["after"].update({"focused": False}),
            lambda values: values[3]["postcondition"].update({"surface_label": "unrelated"}),
            lambda values: values[4].update({"voiceover_process_running": False}),
            lambda values: values[0]["after"].update({"title": "invented outside stdout"}),
            lambda values: values[0]["postcondition"].update({"result_identity": "AXTab:Tab A"}),
            lambda values: values[1]["postcondition"].update({"prior_identity": "AXTextField:Observed 2"}),
            lambda values: values[2]["postcondition"].update({"surface_label": "Downloads window"}),
            lambda values: values[3]["postcondition"].update({"surface_role": "AXButton"}),
            lambda values: values[4]["postcondition"].update({"before_visible": True}),
        ):
            changed = copy.deepcopy(rows); mutation(changed)
            with self.assertRaises(ValueError): derive_u1.derive_q8_controls(changed, "/raw/q08/ax-capture.applescript", canonical)
        prompts_only = copy.deepcopy(rows); prompts_only[0]["postcondition"] = {"kind": "witness-prompt", "answer": "yes"}
        with self.assertRaises(ValueError): derive_u1.derive_q8_controls(prompts_only, "/raw/q08/ax-capture.applescript", canonical)
        literal_true = copy.deepcopy(rows); literal_true[0]["action_observed"] = True
        with self.assertRaises(ValueError): derive_u1.derive_q8_controls(literal_true, "/raw/q08/ax-capture.applescript", canonical)
        arbitrary = copy.deepcopy(rows)
        replacement = b"-- attacker-controlled but self-consistent\n"
        for row in arbitrary:
            row.update({"script": replacement.decode(), "script_bytes": len(replacement),
                        "script_sha256": hashlib.sha256(replacement).hexdigest()})
        with self.assertRaises(ValueError): derive_u1.derive_q8_controls(arbitrary, "/raw/q08/ax-capture.applescript", canonical)

    def test_task4_authority_holes_fail_closed(self) -> None:
        blocked = runner.serialize_q4_case(None, None)
        self.assertEqual("BLOCKED", blocked["verdict"])
        self.assertEqual([runner.Q4_BLOCKER], blocked["blockers"])
        native = {"schema": "dunton-helium-u1-extension-ui/v1", "verdict": "PASS", "accessibility_authority": True, "confirmation_seen": True, "confirmation_accepted": True, "receipt_ref": "/raw/q04/native.json", "signature_ref": None}
        self.assertEqual("BLOCKED", runner.serialize_q4_case(native, {"verified": True})["verdict"])

    @staticmethod
    def _q7_receipt() -> dict[str, object]:
        return {"schema": "dunton-helium-u1-tls/v1", "trusted": {"initial_url": "https://example.com/", "final_url": "https://example.com/", "title": "Example Domain", "security_state": "secure", "launch_monotonic": 1.0, "ready_monotonic": 2.0, "netlog_classification": "iana-test-site", "netlog_ref": "/raw/q07/netlog.json", "netlog_sha256": "2" * 64}, "openssl_command": ["/usr/bin/openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-keyout", "/run/raw/q07/tls.key", "-out", "/run/raw/q07/tls.crt", "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1"], "invalid": {"url": "https://127.0.0.1:24443/", "certificate_error": True, "security_state": "certificate-interstitial", "page_identity": {"title": "Privacy error", "url": "https://127.0.0.1:24443/", "body": "Your connection is not private"}, "interstitial_screenshot_ref": "/raw/q07/interstitial.png", "interstitial_screenshot_sha256": "e" * 64, "witness_ref": "/raw/q07/witness.json", "witness_sha256": "f" * 64, "handler_request_count": 0}, "launch_flags": ["--use-mock-keychain"], "cdp_methods": ["Security.enable", "Page.enable", "Page.navigate", "Runtime.evaluate", "Browser.close"], "private_key_predelete_sha256": "1" * 64, "private_key_absent": True, "trust_store_mutated": False, "teardown": True, "transcript_ref": "/raw/q07/cdp-transcript.jsonl", "transcript_sha256": "3" * 64, "primary_target_id": "p", "primary_session_id": "s", "launch_argv": ["/app/Helium", "--use-mock-keychain", "https://example.com/"]}

    def test_q5_q6_require_raw_transcript_and_inspected_native_authority(self) -> None:
        q5 = {"schema": "dunton-helium-u1-download/v1", "anchor": {"action": "programmatic-click", "href": "/download.txt", "download": "u1-download.txt"}, "content_disposition": 'attachment; filename="u1-download.txt"', "events": [], "presentation": {"authority": "screenshot-only", "screenshot_ref": "/raw/q05/download-ui.png", "screenshot_sha256": "a" * 64}, "file": {"name": "u1-download.txt", "bytes": 30, "sha256": "d0f57b1b6eaa0137e96b3957ca1177b612412c2bc1abf3134d31c061af254691"}, "removed": True, "teardown": True, "transcript_ref": "/raw/q05/cdp-transcript.jsonl", "transcript_sha256": "1" * 64, "primary_target_id": "p", "primary_session_id": "s"}
        with self.assertRaises(ValueError): derive_u1.derive_q5(q5, [])
        with self.assertRaises(ValueError): derive_u1.derive_q6({"schema": "dunton-helium-u1-media/v1"}, {}, [])
    def test_claim_only_q1_q2_q3_documents_are_not_evidence(self) -> None:
        contract = json.loads(MATRIX.read_text(encoding="utf-8"))["case_contracts"]["Q1"]
        for function, arguments in (
            (derive_u1.derive_q1, ({}, [], {}, {}, contract, "/samples", "/netlog")),
            (derive_u1.derive_q2, ({"observations": {"natural_exit": True}}, [])),
            (derive_u1.derive_q3, ([{}, {}, {}], {})),
        ):
            with self.subTest(function=function.__name__), self.assertRaises(ValueError):
                function(*arguments)

    def test_q5_q6_q7_are_derived_from_closed_raw_receipts(self) -> None:
        q5 = {"schema": "dunton-helium-u1-download/v1", "anchor": {"action": "click", "href": "/download.txt", "download": "u1-download.txt"}, "content_disposition": 'attachment; filename="u1-download.txt"', "events": [{"method": "Browser.downloadWillBegin", "guid": "g", "url": "http://127.0.0.1/download.txt", "suggestedFilename": "u1-download.txt"}, {"method": "Browser.downloadProgress", "guid": "g", "state": "completed"}], "presentation": {"screenshot_ref": "/raw/q05/download-ui.png", "screenshot_sha256": "a" * 64}, "file": {"name": "u1-download.txt", "bytes": 30, "sha256": "d0f57b1b6eaa0137e96b3957ca1177b612412c2bc1abf3134d31c061af254691"}, "removed": True, "teardown": True}
        q5["anchor"].update({"action": "native-accessibility-click", "selector": "AXLink:download", "observed_at": "2026-08-25T12:00:01Z"}); q5["presentation"].update({"authority": "native-accessibility-inspected", "selector": "AXDownload:u1-download.txt", "observed_at": "2026-08-25T12:00:20Z"}); q5.update({"transcript_ref": "/raw/q05/cdp-transcript.jsonl", "transcript_sha256": "1" * 64, "primary_target_id": "p", "primary_session_id": "s"})
        q5_transcript = bound_transcript([("request", {"id": 2, "method": "Browser.setDownloadBehavior", "params": {"behavior": "allow", "downloadPath": "/tmp/downloads", "eventsEnabled": True}}), ("response", {"id": 2, "result": {}}), *[("event", {"method": event["method"], "params": {key: value for key, value in event.items() if key != "method"}}) for event in q5["events"]]])
        self.assertEqual(["Browser.downloadWillBegin", "Browser.downloadProgress"], derive_u1.derive_q5(q5, q5_transcript)["browser_events"])
        with self.assertRaises(ValueError): derive_u1.derive_q5({**q5, "direct_navigation": True}, q5_transcript)
        with self.assertRaises(ValueError): derive_u1.derive_q5({**q5, "anchor": {**q5["anchor"], "action": "programmatic-click"}}, q5_transcript)
        with self.assertRaises(ValueError): derive_u1.derive_q5({**q5, "presentation": {**q5["presentation"], "authority": "screenshot-only"}}, q5_transcript)
        q6 = {"schema": "dunton-helium-u1-media/v1", "fixture_sha256": "c" * 64, "ffprobe_ref": "/raw/q06/media-streams.json", "ffprobe_sha256": "d" * 64, "evaluations": [{"expression": expression, "result": True} for expression in runner.Q6_EXPRESSIONS], "ended_event": True, "decoder_error_count": 0, "teardown": True}
        q6.update({"served_media_sha256": q6["fixture_sha256"], "transcript_ref": "/raw/q06/cdp-transcript.jsonl", "transcript_sha256": "2" * 64, "primary_target_id": "p", "primary_session_id": "s"})
        q6_extra = [("request", {"id": 2, "method": "Runtime.addBinding", "params": {"name": "u1MediaEnded"}, "sessionId": "s"}), ("response", {"id": 2, "result": {}, "sessionId": "s"}), ("request", {"id": 3, "method": "Runtime.evaluate", "params": {"expression": runner.Q6_LISTENER_EXPRESSION, "returnByValue": True}, "sessionId": "s"}), ("response", {"id": 3, "result": {"result": {"type": "boolean", "value": True}}, "sessionId": "s"})]
        for index, expression in enumerate(runner.Q6_EXPRESSIONS, 4): q6_extra.extend((("request", {"id": index, "method": "Runtime.evaluate", "params": {"expression": expression, "returnByValue": True, "awaitPromise": True}, "sessionId": "s"}), ("response", {"id": index, "result": {"result": {"type": "boolean", "value": True}}, "sessionId": "s"})))
        q6_extra.extend((("request", {"id": 7, "method": "Runtime.evaluate", "params": {"expression": runner.Q6_DIGEST_EXPRESSION, "returnByValue": True, "awaitPromise": True}, "sessionId": "s"}), ("response", {"id": 7, "result": {"result": {"type": "string", "value": q6["served_media_sha256"]}}, "sessionId": "s"})))
        q6_transcript = bound_transcript([*q6_extra[:-2], ("event", {"method": "Runtime.bindingCalled", "params": {"name": "u1MediaEnded", "payload": "ended"}, "sessionId": "s"}), *q6_extra[-2:]])
        probe = {"streams": [{"codec_name": "vp9", "codec_type": "video"}, {"codec_name": "opus", "codec_type": "audio"}]}
        self.assertEqual(["play", "pause", "play", "ended"], derive_u1.derive_q6(q6, probe, q6_transcript)["events"])
        with self.assertRaises(ValueError): derive_u1.derive_q6({**q6, "evaluations": [q6["evaluations"][1], q6["evaluations"][0], q6["evaluations"][2]]}, probe, q6_transcript)
        no_binding = task4_transcript([(row["kind"], row["message"]) for row in q6_transcript if row["message"].get("method") != "Runtime.addBinding" and row["message"].get("id") != 2])
        with self.assertRaises(ValueError): derive_u1.derive_q6(q6, probe, no_binding)
        no_await = copy.deepcopy(q6_transcript); next(row for row in no_await if row["message"].get("params", {}).get("expression") == runner.Q6_EXPRESSIONS[0])["message"]["params"].pop("awaitPromise")
        rejected = copy.deepcopy(q6_transcript); next(row for row in rejected if row["message"].get("id") == 4 and row["kind"] == "response")["message"]["result"] = {"exceptionDetails": {"text": "play rejected"}}
        for mutation in (no_await, rejected):
            closed = task4_transcript([(row["kind"], row["message"]) for row in mutation])
            with self.assertRaises(ValueError): derive_u1.derive_q6(q6, probe, closed)
        q7 = self._q7_receipt(); q7_transcript = realistic_q7_transcript(q7)
        self.assertTrue(derive_u1.derive_q7(q7, q7_transcript)["certificate_error"])
        with self.assertRaises(ValueError): derive_u1.derive_q7({**q7, "cdp_methods": q7["cdp_methods"] + ["Security.setIgnoreCertificateErrors"]}, q7_transcript)
        for flag in ("--allow-insecure-localhost", "--ignore-certificate-errors", "--ignore-certificate-errors-spki-list=x"):
            with self.subTest(flag=flag), self.assertRaises(ValueError):
                derive_u1.derive_q7({**q7, "launch_flags": [flag], "launch_argv": ["/app/Helium", flag, "https://example.com/"]}, q7_transcript)
        with self.assertRaises(ValueError): derive_u1.derive_q7({**q7, "cdp_methods": []}, q7_transcript)
        mutations = []
        empty_params = copy.deepcopy(q7_transcript); empty_params[6]["message"]["params"] = {}; mutations.append(empty_params)
        mutations.append([row for row in q7_transcript if row["message"].get("method") != "Security.certificateError"])
        wrong_outcome = copy.deepcopy(q7_transcript); wrong_outcome[9]["message"]["result"]["errorText"] = "net::ERR_FAILED"; mutations.append(wrong_outcome)
        evil_session = copy.deepcopy(q7_transcript); evil_session[6]["message"]["sessionId"] = "evil"; evil_session[7]["message"]["sessionId"] = "evil"; mutations.append(evil_session)
        for messages in mutations:
            closed = task4_transcript([(row["kind"], row["message"]) for row in messages])
            with self.assertRaises(ValueError): derive_u1.derive_q7(q7, closed)

    def test_q6_runtime_sequence_requires_literal_boolean_results(self) -> None:
        cdp = mock.Mock(targets={"p": cdp_target_info("p")})
        cdp.bootstrap.return_value = ("p",); cdp.session_for_target.return_value = "s"
        cdp.call.side_effect = [{}, {"result": {"type": "boolean", "value": True}}, *([{"result": {"type": "boolean", "value": True}}] * 3), {"result": {"type": "string", "value": "a" * 64}}]
        cdp.wait_event.return_value = {"params": {"name": "u1MediaEnded", "payload": "ended", "executionContextId": 7}}
        self.assertEqual([True, True, True], runner.observe_q6_media(cdp)["results"])
        self.assertEqual([call.args[1]["expression"] for call in cdp.call.call_args_list[2:5]], list(runner.Q6_EXPRESSIONS))
        self.assertEqual(2, sum("await video.play()" in expression for expression in runner.Q6_EXPRESSIONS))
        self.assertTrue(all(expression.startswith("(async () =>") for expression in (runner.Q6_EXPRESSIONS[0], runner.Q6_EXPRESSIONS[2])))


class U1RunnerContractTests(unittest.TestCase):
    def test_automated_pass_cases_require_pass_cleanup_and_bound_raw_refs(self) -> None:
        self.assertTrue(hasattr(runner, "_automated_case_valid"), "closed automated case predicate is missing")
        matrix = runner._bounded_json(MATRIX)
        with tempfile.TemporaryDirectory() as temporary:
            raw = Path(temporary).resolve()
            for case_id in runner.AUTOMATED_PASS_CASES:
                with self.subTest(case_id=case_id):
                    contract = matrix["case_contracts"][case_id]
                    refs = []
                    for relative in contract["raw_paths"]:
                        path = raw / relative; path.parent.mkdir(parents=True, exist_ok=True)
                        path.write_bytes(f"{case_id}:{relative}\n".encode())
                        refs.append({"absolute_path": str(path), "bytes": path.stat().st_size,
                                     "sha256": file_digest(path)})
                    cleanup = {"profile_path": None if case_id == "Q0" else str(raw / "profiles" / case_id),
                               "process_id": None if case_id == "Q0" else 100 + int(case_id[1:]),
                               "port": None if case_id == "Q0" else 20000 + int(case_id[1:]),
                               "evidence_dir": str(raw / "raw" / f"q{int(case_id[1:]):02d}"),
                               "profile_removed": True, "fixture_state_removed": True,
                               "process_absent": True, "listener_absent": True,
                               "evidence_preserved": True}
                    case = {"schema": "dunton-helium-u1-case/v1",
                            "mode": matrix["allowed_modes"][case_id][0],
                            "claim": matrix["allowed_claims"][case_id][0],
                            "observed_at": "2026-08-25T12:00:00Z", "verdict": "PASS",
                            "observations": {key: None for key in contract["observation_keys"]},
                            "raw_refs": refs, "cleanup": cleanup}
                    self.assertTrue(runner._automated_case_valid(case_id, case, raw))
                    for mutation in (
                        lambda value: value.update({"verdict": "FAIL"}),
                        lambda value: value["cleanup"].update({"listener_absent": False}),
                        lambda value: value["raw_refs"].pop(),
                        lambda value: value["raw_refs"][0].update({"sha256": "0" * 64}),
                    ):
                        changed = copy.deepcopy(case); mutation(changed)
                        self.assertFalse(runner._automated_case_valid(case_id, changed, raw))

    def test_automated_only_cli_reaches_q0_without_receipt_import(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            base = Path(temporary).resolve()
            (base / "candidate").mkdir()
            raw_root = base / "run-03"
            log_root = base / "run-03-operator-logs"; log_root.mkdir(mode=0o700)
            stdout_path, stderr_path = log_root / "automated.stdout.json", log_root / "automated.stderr.log"
            self.assertFalse(raw_root.exists())
            harness = """
import stat, sys
from pathlib import Path
from unittest import mock
import run_u1

candidate_root, raw_root = map(Path, sys.argv[1:])

def reached_q0(candidate, output_root):
    if output_root != raw_root or candidate != candidate_root:
        raise RuntimeError("raw root binding changed")
    if not raw_root.is_dir() or stat.S_IMODE(raw_root.stat().st_mode) != 0o700:
        raise RuntimeError("raw root was not privately created")
    raise RuntimeError("AUTOMATED_Q0_REACHED")

with mock.patch.object(run_u1, "build_q0_case", side_effect=reached_q0), mock.patch.object(
    run_u1, "import_external_receipts", side_effect=RuntimeError("RECEIPT_IMPORT_REACHED")
):
    sys.argv = ["run_u1.py", "--candidate-root", str(candidate_root),
                "--raw-root", str(raw_root), "--automated-only"]
    raise SystemExit(run_u1._main())
"""
            with stdout_path.open("x", encoding="utf-8") as stdout, stderr_path.open("x", encoding="utf-8") as stderr:
                result = subprocess.run(
                    [sys.executable, "-c", harness, str(base / "candidate"), str(raw_root)],
                    cwd=HERE, stdout=stdout, stderr=stderr, text=True, timeout=10,
                )
            stdout = stdout_path.read_text(encoding="utf-8"); stderr = stderr_path.read_text(encoding="utf-8")
            self.assertEqual(1, result.returncode)
            self.assertIn("AUTOMATED_Q0_REACHED", stdout)
            self.assertNotIn("RECEIPT_IMPORT_REACHED", stdout + stderr)
            self.assertNotIn("current-account ceremony", stderr)
            self.assertEqual(0o700, stat.S_IMODE(raw_root.stat().st_mode))
            self.assertEqual(0o700, stat.S_IMODE(log_root.stat().st_mode))
            self.assertEqual([], [path for path in raw_root.rglob("*") if path.name in {stdout_path.name, stderr_path.name}])
            self.assertEqual({stdout_path, stderr_path}, set(log_root.iterdir()))

    def test_automated_only_cli_accepts_the_closed_intermediate_result(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            base = Path(temporary).resolve(); candidate = base / "candidate"; candidate.mkdir()
            raw_root = base / "raw"
            harness = """
import sys
from pathlib import Path
from unittest import mock
import run_u1

candidate, raw = map(Path, sys.argv[1:])
closed = {"schema":run_u1.AUTOMATED_RESULT_SCHEMA, "automated_lane":"PASS", "verdict":"NO-GO",
          "blockers":sorted(run_u1.EXTERNAL_RECEIPT_BLOCKERS.values())}
with mock.patch.object(run_u1, "run_automated_capture", return_value=closed), mock.patch.object(
    run_u1, "import_external_receipts", side_effect=RuntimeError("RECEIPT_IMPORT_REACHED")):
    sys.argv = ["run_u1.py", "--candidate-root", str(candidate), "--raw-root", str(raw), "--automated-only"]
    raise SystemExit(run_u1._main())
"""
            result = subprocess.run([sys.executable, "-c", harness, str(candidate), str(raw_root)],
                                    cwd=HERE, capture_output=True, text=True, timeout=10)
            self.assertEqual(0, result.returncode, (result.stdout, result.stderr))
            status = json.loads(result.stdout)
            self.assertEqual("dunton-helium-u1-automated-result/v1", status["schema"])
            self.assertEqual("PASS", status["automated_lane"])
            self.assertEqual("NO-GO", status["verdict"])
            self.assertNotIn("RECEIPT_IMPORT_REACHED", result.stdout + result.stderr)
            self.assertEqual(sorted(runner.EXTERNAL_RECEIPT_BLOCKERS.values()), status["blockers"])

    def test_cli_modes_reject_ambiguity_and_help_launches_nothing(self) -> None:
        command = [sys.executable, str(HERE / "run_u1.py")]
        help_result = subprocess.run(command + ["--help"], capture_output=True, text=True, timeout=10)
        self.assertEqual(0, help_result.returncode)
        self.assertIn("--automated-only", help_result.stdout)
        mixed = subprocess.run(command + ["--candidate-root", "/tmp/candidate", "--raw-root", "/tmp/raw",
                                          "--automated-only", "--receipt-dir", "/tmp/receipts"],
                               capture_output=True, text=True, timeout=10)
        self.assertEqual(2, mixed.returncode)
        self.assertIn("--automated-only cannot ingest signed receipts", mixed.stderr)
        missing = subprocess.run(command + ["--automated-only"], capture_output=True, text=True, timeout=10)
        self.assertEqual(2, missing.returncode)
        self.assertIn("requires --candidate-root and --raw-root", missing.stderr)

    def test_automated_cli_normalizes_malformed_results_and_exceptions_to_lane_fail(self) -> None:
        harness = """
import json, sys
from pathlib import Path
from unittest import mock
import run_u1

mode, candidate, raw = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
effect = AssertionError("unexpected executor exception") if mode == "exception" else None
expected = sorted(run_u1.EXTERNAL_RECEIPT_BLOCKERS.values())
value = {"schema":run_u1.AUTOMATED_RESULT_SCHEMA,"automated_lane":"PASS","verdict":"NO-GO","blockers":expected}
if mode == "malformed": value = {"verdict":"NO-GO","blockers":[]}
elif mode == "missing-blocker": value["blockers"] = expected[:-1]
elif mode == "duplicate-blocker": value["blockers"] = expected + [expected[-1]]
elif mode == "unexpected-blocker": value["blockers"] = expected[:-1] + ["unexpected"]
elif mode == "unexpected-state": value["verdict"] = "GO"
with mock.patch.object(run_u1, "run_automated_capture", side_effect=effect, return_value=value):
    sys.argv = ["run_u1.py", "--candidate-root", str(candidate), "--raw-root", str(raw), "--automated-only"]
    raise SystemExit(run_u1._main())
"""
        with tempfile.TemporaryDirectory() as temporary:
            base = Path(temporary).resolve(); candidate = base / "candidate"; candidate.mkdir()
            for mode in ("malformed", "exception", "missing-blocker", "duplicate-blocker",
                         "unexpected-blocker", "unexpected-state"):
                with self.subTest(mode=mode):
                    result = subprocess.run([sys.executable, "-c", harness, mode, str(candidate), str(base / mode)],
                                            cwd=HERE, capture_output=True, text=True, timeout=10)
                    self.assertEqual(1, result.returncode)
                    status = json.loads(result.stdout)
                    self.assertEqual("dunton-helium-u1-automated-result/v1", status["schema"])
                    self.assertEqual("FAIL", status["automated_lane"])
                    self.assertEqual("NO-GO", status["verdict"])
                    self.assertTrue(status["blockers"])

    def test_automated_failure_closes_plan_and_keeps_exact_raw_root(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            base = Path(temporary).resolve(); candidate = base / "candidate"; candidate.mkdir(); raw = base / "raw"
            matrix = runner._bounded_json(MATRIX)
            q0 = {"schema": "dunton-helium-u1-case/v1", "mode": matrix["allowed_modes"]["Q0"][0],
                  "claim": matrix["allowed_claims"]["Q0"][0], "observed_at": "2026-08-25T12:00:00Z",
                  "verdict": "PASS", "observations": {}, "raw_refs": [], "cleanup": {}}
            seen: list[Path] = []
            class Plan:
                q1_resource = {"case": "Q1"}; rows = [{"case": case} for case in runner.CASE_IDS]
                def close(self) -> None: seen.append(raw)
            with mock.patch("run_u1.build_q0_case", return_value=q0), mock.patch(
                "run_u1.plan_case_resources", return_value=Plan()), mock.patch(
                "run_u1._canonical_application", return_value=Path("/app")), mock.patch(
                "run_u1.run_case", side_effect=RuntimeError("case failed")):
                with self.assertRaisesRegex(RuntimeError, "case failed"):
                    runner.run_automated_capture(candidate, raw)
            self.assertEqual([raw], seen)
            self.assertEqual(0o700, stat.S_IMODE(raw.stat().st_mode))
            self.assertFalse((raw / "run-01.json").exists())

    def test_automated_rejects_existing_empty_private_root_before_q0_without_mutation(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            base = Path(temporary).resolve(); candidate = base / "candidate"; candidate.mkdir()
            raw = base / "run-03"; raw.mkdir(mode=0o700)
            before = raw.lstat(); contents = tuple(raw.iterdir())
            self.assertEqual(os.getuid(), before.st_uid)
            with mock.patch("run_u1.build_q0_case") as q0:
                with self.assertRaisesRegex(ValueError, "raw root must be new"):
                    runner.run_automated_capture(candidate, raw)
            q0.assert_not_called()
            after = raw.lstat()
            self.assertEqual((before.st_dev, before.st_ino), (after.st_dev, after.st_ino))
            self.assertEqual(0o700, stat.S_IMODE(after.st_mode))
            self.assertEqual(contents, tuple(raw.iterdir()))

    def test_automated_adapter_never_accepts_unsigned_q4_pass_envelopes(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            raw = Path(temporary).resolve()
            matrix = runner._bounded_json(MATRIX)
            forged = {"schema": "dunton-helium-u1-case/v1", "mode": matrix["allowed_modes"]["Q4"][0],
                      "claim": matrix["allowed_claims"]["Q4"][0], "observed_at": "2026-08-25T12:00:00Z",
                      "verdict": "PASS", "observations": {}, "raw_refs": [],
                      "cleanup": {"profile_path": "/tmp/q4", "process_id": 44, "port": 24444,
                          "evidence_dir": str(raw / "raw/q04"), "profile_removed": True,
                          "fixture_state_removed": True, "process_absent": True,
                          "listener_absent": True, "evidence_preserved": True}}
            for result in (forged, {"verdict": "PASS", "case": forged}):
                with self.subTest(shape=set(result)):
                    adapted = runner._automated_case("Q4", result, raw)
                    self.assertEqual("BLOCKED", adapted["verdict"])
                    self.assertEqual(forged["cleanup"], adapted["cleanup"])
                    self.assertTrue(all(value is None for value in adapted["observations"].values()))

    def test_native_shared_root_is_created_sticky_and_never_repairs_foreign_state(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary) / "Helium-U1"
            runner.ensure_native_shared_root(root)
            self.assertEqual(0o1733, stat.S_IMODE(root.lstat().st_mode))
            self.assertEqual(os.getuid(), root.lstat().st_uid)
            (root / "foreign-sibling").mkdir()
            runner.ensure_native_shared_root(root)
            (root / "foreign-sibling").rmdir()
            root.chmod(0o733)
            with self.assertRaises(ValueError):
                runner.ensure_native_shared_root(root)
            root.chmod(0o1733); root.rmdir(); root.symlink_to(Path(temporary))
            with self.assertRaises(ValueError):
                runner.ensure_native_shared_root(root)

    def test_atomic_import_publication_leaves_no_go_at_every_fault_boundary(self) -> None:
        packet = b'{"schema":"packet-v2"}\n'
        for fault in ("before-packet-rename", "after-packet-rename", "before-validation", "before-final-verdict"):
            with self.subTest(fault=fault), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary).resolve(); root.chmod(0o700)
                (root / "run-01.json").write_bytes(b'{"schema":"old"}\n')
                (root / "verdict.json").write_bytes(b'{"verdict":"GO"}\n')
                os.chmod(root / "run-01.json", 0o600); os.chmod(root / "verdict.json", 0o600)
                with self.assertRaises(runner.ImportPublicationFault):
                    runner.publish_import_atomically(root, packet, lambda _: {"verdict": "GO", "blockers": []}, fault=fault)
                verdict = json.loads((root / "verdict.json").read_text(encoding="utf-8"))
                self.assertEqual("NO-GO", verdict["verdict"])
                if (root / "run-01.json").read_bytes() == packet:
                    self.assertEqual(hashlib.sha256(packet).hexdigest(), verdict["packet_sha256"])
                self.assertFalse(any(path.name.endswith(".tmp") for path in root.iterdir()))

    def test_import_publication_and_consumer_reject_concurrent_packet_replacement(self) -> None:
        packet = b'{"schema":"packet-v2"}\n'
        for stage in ("during-validation", "before-final-verdict", "after-final-verdict"):
            with self.subTest(stage=stage), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary).resolve(); root.chmod(0o700)
                (root / "run-01.json").write_bytes(b'{"schema":"old"}\n'); os.chmod(root / "run-01.json", 0o600)
                replacement = b'{"schema":"raced"}\n'
                def replace() -> None:
                    raced = root / ".raced"
                    raced.write_bytes(replacement); raced.chmod(0o600); os.replace(raced, root / "run-01.json")
                def validate(_: Path) -> dict[str, object]:
                    if stage == "during-validation": replace()
                    return {"verdict": "GO", "blockers": []}
                def hook(name: str) -> None:
                    if name == stage: replace()
                result = runner.publish_import_atomically(root, packet, validate, hook=hook)
                self.assertEqual("NO-GO", result["verdict"])
                with self.assertRaises(ValueError): runner.load_import_verdict(root)
                self.assertFalse(any(path.name.endswith(".tmp") or path.name == ".raced" for path in root.iterdir()))

        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary).resolve(); root.chmod(0o700)
            (root / "run-01.json").write_bytes(b'{}\n'); os.chmod(root / "run-01.json", 0o600)
            result = runner.publish_import_atomically(root, packet, lambda _: {"verdict": "GO", "blockers": []})
            self.assertEqual("GO", runner.load_import_verdict(root)["verdict"])
            (root / "run-01.json").write_bytes(b'{"changed":true}\n')
            with self.assertRaises(ValueError): runner.load_import_verdict(root)

    def test_import_publication_serializes_cooperating_writers_for_the_whole_transaction(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary).resolve(); root.chmod(0o700)
            first_entered = threading.Event(); release_first = threading.Event(); second_entered = threading.Event()
            results: list[dict[str, object]] = []

            def first_validator(_: Path) -> dict[str, object]:
                first_entered.set()
                self.assertTrue(release_first.wait(5))
                return {"verdict": "GO", "blockers": []}

            def second_validator(_: Path) -> dict[str, object]:
                second_entered.set()
                return {"verdict": "GO", "blockers": []}

            first = threading.Thread(target=lambda: results.append(
                runner.publish_import_atomically(root, b'{"writer":1}\n', first_validator)))
            second = threading.Thread(target=lambda: results.append(
                runner.publish_import_atomically(root, b'{"writer":2}\n', second_validator)))
            first.start(); self.assertTrue(first_entered.wait(5)); second.start()
            self.assertFalse(second_entered.wait(0.1))
            release_first.set(); first.join(5); second.join(5)
            self.assertFalse(first.is_alive() or second.is_alive())
            self.assertEqual(2, len(results)); self.assertTrue(all(result["verdict"] == "GO" for result in results))
            self.assertEqual(hashlib.sha256(b'{"writer":2}\n').hexdigest(), runner.load_import_verdict(root)["packet_sha256"])

    def test_receipt_import_cli_projects_valid_receipts_and_blocks_tamper_or_wrong_root(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            base = Path(temporary).resolve()
            private_key = base / "ephemeral-founder"
            subprocess.run(["/usr/bin/ssh-keygen", "-q", "-t", "ed25519", "-N", "", "-f", str(private_key)], check=True)
            public_key = Path(str(private_key) + ".pub")
            run_root = base / "run"; run_root.mkdir(mode=0o700)
            fixture = ValidPacket(run_root, private_key, public_key)
            fixture.root.chmod(0o700); (fixture.root / "receipts").chmod(0o700)
            module = base / "module"; module.mkdir(mode=0o700)
            for name in ("run_u1.py", "validate_u1.py", "derive_u1.py"):
                shutil.copy2(HERE / name, module / name)
            shutil.copy2(fixture.matrix_path, module / "matrix.json")
            shutil.copy2(public_key, module / "founder-signing-key.pub")
            public = public_key.read_text(encoding="utf-8").strip()
            (module / "founder-allowed-signers").write_text(
                f"dunton-u1-founder {public}\n", encoding="utf-8")
            original_validator_file = validator.__file__
            try:
                validator.__file__ = str(module / "validate_u1.py")
                for case in ("Q4", "Q8", "Q11", "Q12"):
                    validator.validate_external_receipt(case, fixture.root / "receipts")
            finally:
                validator.__file__ = original_validator_file
            candidate = Path(fixture.packet["cases"]["Q0"]["observations"]["candidate_root"])
            command = [sys.executable, str(module / "run_u1.py"), "--candidate-root", str(candidate),
                       "--raw-root", str(fixture.root), "--receipt-dir", str(fixture.root / "receipts")]
            clean_env = {"PATH": "/usr/bin:/bin", "LC_ALL": "C", "PYTHONNOUSERSITE": "1"}
            probe = subprocess.run([sys.executable, "-c", "import validate_u1; print(validate_u1.__file__); validate_u1.validate_external_receipt('Q4', __import__('pathlib').Path(__import__('sys').argv[1]))", str(fixture.root / "receipts")], cwd=module, env=clean_env, capture_output=True, text=True)
            self.assertEqual(0, probe.returncode, (probe.stdout, probe.stderr))
            result = subprocess.run(command, cwd=module, env=clean_env, capture_output=True, text=True, timeout=30)
            self.assertEqual(1, result.returncode)  # copied validator lacks the canonical U0 tree
            imported = json.loads((fixture.root / "run-01.json").read_text(encoding="utf-8"))
            self.assertTrue(all(imported["cases"][case]["verdict"] == "PASS"
                                for case in ("Q4", "Q8", "Q11", "Q12")),
                            (result.stdout, {case: imported["cases"][case]["verdict"] for case in ("Q4", "Q8", "Q11", "Q12")}))

            q08 = fixture.root / "receipts/q08.json"; q08.write_bytes(q08.read_bytes() + b" ")
            result = subprocess.run(command, cwd=module, env=clean_env, capture_output=True, text=True, timeout=30)
            self.assertEqual(1, result.returncode)
            imported = json.loads((fixture.root / "run-01.json").read_text(encoding="utf-8"))
            self.assertEqual("BLOCKED", imported["cases"]["Q8"]["verdict"], (result.stdout, result.stderr))
            self.assertIn(runner.EXTERNAL_RECEIPT_BLOCKERS["Q8"], json.loads(result.stdout)["blockers"])

            wrong = base / "wrong-receipts"; wrong.mkdir(mode=0o700)
            wrong_result = subprocess.run(command[:-1] + [str(wrong)], cwd=module, env=clean_env, capture_output=True, text=True, timeout=30)
            self.assertEqual(1, wrong_result.returncode)
            self.assertIn("not the run receipt directory", wrong_result.stdout)

    def test_native_capture_script_is_fail_closed_and_syntax_valid(self) -> None:
        script = HERE / "native_capture.sh"
        self.assertTrue(script.is_file())
        self.assertEqual(0, subprocess.run(["/bin/bash", "-n", str(script)], capture_output=True).returncode)
        content = script.read_text(encoding="utf-8")
        for required in (
            "set -euo pipefail", "umask 077", "PATH='/usr/bin:/bin:/usr/sbin:/sbin'",
            "IFS=$'\\n\\t'", "/usr/bin/ditto", "/usr/bin/open -W -n",
            "/usr/bin/security find-generic-password", "/usr/bin/security delete-generic-password",
            "/Users/Shared/Helium-U1/", "fresh_account_attestation", "44,0,0,0,0,0,44",
        ):
            self.assertIn(required, content)
        for forbidden in ("sudo ", "security -g", "security -w", "dump-keychain", "add-generic-password", "rm -rf"):
            self.assertNotIn(forbidden, content)
        self.assertNotIn("argv[-4:]", content)
        self.assertNotIn("for token in argv", content)
        embedded = re.search(r"script=r'''(.*?)'''", content, re.DOTALL)
        self.assertIsNotNone(embedded)
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "ax-capture.applescript"
            source.write_text(embedded.group(1), encoding="utf-8")
            compiled = subprocess.run(["/usr/bin/osacompile", "-o", str(Path(directory) / "ax.scpt"), str(source)], capture_output=True, text=True)
            self.assertEqual(0, compiled.returncode, compiled.stderr)
        help_result = subprocess.run([str(script), "--help"], capture_output=True, text=True)
        self.assertEqual(0, help_result.returncode)
        self.assertIn("witness", help_result.stdout.lower())

    def test_native_q8_evidence_block_runs_on_apple_python_and_rejects_sequence_length_drift(self) -> None:
        content = (HERE / "native_capture.sh").read_text(encoding="utf-8")
        embedded = re.search(r"# Machine facts.*?<<'PY'\n(.*?)\nPY\n\nu1_require_identity", content, re.DOTALL)
        self.assertIsNotNone(embedded)
        production_code = embedded.group(1)

        def execute(row_count: int, time_count: int) -> tuple[subprocess.CompletedProcess[str], Path, tempfile.TemporaryDirectory[str]]:
            temporary = tempfile.TemporaryDirectory(); root = Path(temporary.name).resolve()
            for directory in ("raw/q08", "raw/q11", "raw/q12", "receipts"):
                (root / directory).mkdir(parents=True, exist_ok=True)
            app = root / "stage/Helium.app"; executable = app / "Contents/MacOS/Helium"
            executable.parent.mkdir(parents=True); executable.write_bytes(b"helium\n")
            ax_script = root / "raw/q08/ax-capture.applescript"; ax_script.write_bytes(b"-- canonical AX collector\n")
            (root / "raw/q08/capture.sh").write_bytes(b"#!/bin/bash\n")
            controls = ("tab strip", "omnibox", "profile control", "extension UI", "download UI", "extra")
            roles = ("AXTab", "AXTextField", "AXButton", "AXButton", "AXButton", "AXButton")
            operations = ("Control-Tab", "Command-L", *("VoiceOver-Control-Option-Space",) * 4)
            rows = []
            for index, (control, role, operation) in enumerate(zip(controls, roles, operations), 1):
                before = {"role": role, "title": f"Observed {index}", "description": "", "value": "", "focused": False, "visible": True}
                after = dict(before); after["focused"] = True
                if control == "tab strip":
                    before.update({"title": "Tab A", "value": "selected"}); after.update({"title": "Tab B", "value": "selected"})
                    post = {"kind": "selected-tab-change", "prior_identity": "AXTab:Tab A", "result_identity": "AXTab:Tab B"}
                elif control == "omnibox":
                    post = {"kind": "focus-transition", "prior_identity": "AXTab:Tab B", "result_identity": "AXTextField:Observed 2"}
                else:
                    label = {"profile control": "Profile menu", "extension UI": "Extensions popover",
                             "download UI": "Downloads window", "extra": "Extra window"}[control]
                    post = {"kind": "surface-appeared", "surface_role": "AXWindow", "surface_label": label,
                            "surface_window": f"AXWindow:{label}", "before_visible": False, "after_visible": True}
                state_fields = lambda state: [str(state[key]).lower() if type(state[key]) is bool else state[key]
                                               for key in ("role", "title", "description", "value", "focused", "visible")]
                post_fields = [str(value).lower() if type(value) is bool else value for value in post.values()]
                rows.append({"sequence": index, "control": control, "focus_position": index,
                    "keyboard_operation": operation, "osascript_path": "/usr/bin/osascript", "script_ref": str(ax_script),
                    "script": ax_script.read_text(encoding="utf-8"), "script_bytes": ax_script.stat().st_size,
                    "script_sha256": file_digest(ax_script), "started_at": f"2026-08-25T12:00:{index * 2:02d}Z",
                    "finished_at": f"2026-08-25T12:00:{index * 2 + 1:02d}Z", "rc": 0,
                    "stdout": chr(30).join(["true", "true", *state_fields(before), *state_fields(after), *post_fields]) + "\n",
                    "voiceover_process_running": True, "voiceover_enabled": True, "before": before, "after": after,
                    "postcondition": post})
                (root / f"raw/q08/control-{index:02d}-before.png").write_bytes(b"before")
                (root / f"raw/q08/control-{index:02d}-after.png").write_bytes(b"after")
            (root / "raw/q08/transcript.jsonl").write_text(
                "".join(json.dumps(row, sort_keys=True, separators=(",", ":")) + "\n" for row in rows[:row_count]), encoding="utf-8")
            archive_bytes = io.BytesIO()
            with zipfile.ZipFile(archive_bytes, "w") as archive:
                archive.writestr("u1-archive-manifest.json", b'{}\n')
            for case in ("q11", "q12"):
                for name in ("reference-manifest.json", "pre-manifest.json", "post-manifest.json", "capture.sh"):
                    (root / "raw" / case / name).write_bytes((name + "\n").encode())
                (root / "raw" / case / "transfer.zip").write_bytes(archive_bytes.getvalue())
            q8_times = "|".join(f"2026-08-25T12:01:{index:02d}Z" for index in range(time_count))
            command_times = "|".join(f"2026-08-25T12:02:{index:02d}Z" for index in range(7))
            spans = "2026-08-25T12:03:00Z,2026-08-25T12:03:01Z|2026-08-25T12:03:02Z,2026-08-25T12:03:03Z"
            args = [str(root), "native-run-01", str(app), "a" * 64, "2026-08-25T12:00:00Z", "2026-08-25T12:00:01Z",
                    "2026-08-25T12:00:02Z", "2026-08-25T12:00:03Z", "2026-08-25T12:00:04Z", "2026-08-25T12:00:05Z",
                    "2026-08-25T12:00:06Z", "2026-08-25T12:00:07Z", "0", command_times, "44|0|0|0|0|0|44", spans,
                    "2026-08-25T12:00:08Z", "2026-08-25T12:01:10Z", q8_times, "b" * 64, "c" * 64]
            result = subprocess.run(["/usr/bin/python3", "-", *args], input=production_code, text=True, capture_output=True)
            return result, root, temporary

        result, root, temporary = execute(5, 5)
        try:
            self.assertEqual(0, result.returncode, result.stderr)
            evidence = json.loads((root / "raw/q08/accessibility.json").read_text(encoding="utf-8"))
            self.assertEqual(5, len(evidence["controls"]))
            self.assertTrue((root / "receipts/q08.unsigned.json").is_file())
        finally:
            temporary.cleanup()
        for row_count, time_count in ((4, 5), (6, 5), (5, 4), (5, 6)):
            with self.subTest(row_count=row_count, time_count=time_count):
                result, root, temporary = execute(row_count, time_count)
                try:
                    self.assertEqual(70, result.returncode, result.stderr)
                    self.assertFalse((root / "raw/q08/accessibility.json").exists())
                    self.assertFalse((root / "receipts/q08.unsigned.json").exists())
                finally:
                    temporary.cleanup()

    def test_every_embedded_python_block_compiles_with_pinned_apple_python(self) -> None:
        content = (HERE / "native_capture.sh").read_text(encoding="utf-8")
        blocks = re.findall(r"/usr/bin/python3\s+-[^\n]*?(?:\\\n[^\n]*)*<<'PY'\n(.*?)\nPY", content, re.DOTALL)
        self.assertEqual(8, len(blocks))
        compiler = "import sys; compile(sys.stdin.read(), '<native_capture.sh>', 'exec')"
        for index, block in enumerate(blocks, 1):
            with self.subTest(block=index):
                result = subprocess.run(["/usr/bin/python3", "-c", compiler], input=block, text=True, capture_output=True)
                self.assertEqual(0, result.returncode, result.stderr)
        inline = re.findall(r"/usr/bin/python3 -c '([^']*)'", content)
        self.assertEqual(2, len(inline))
        for index, code in enumerate(inline, 1):
            with self.subTest(inline=index):
                result = subprocess.run(["/usr/bin/python3", "-c", code], capture_output=True, text=True)
                self.assertEqual(0, result.returncode, result.stderr)
                self.assertTrue(result.stdout.strip())

    def test_native_capture_deadlines_and_owned_process_cleanup_are_closed(self) -> None:
        script = HERE / "native_capture.sh"; content = script.read_text(encoding="utf-8")
        for required in ("prompt_timeout_seconds=300", "launch_timeout_seconds=900",
                         "prompt_for_launch", "launch_deadline", "proc_pidpath", "mib=(ctypes.c_int*3)(1,49,pid)",
                         "u1pc_identity", "terminate_tracked", "u1pc_signal TERM", "u1pc_signal KILL",
                         "tracked_absent", "cleanup_stage=0"):
            self.assertIn(required, content)
        self.assertNotRegex(content, r"(?m)^\s*IFS= read -r (?!-t)")
        base = [str(script), "--archive", "/no/archive", "--archive-sha256", "0" * 64,
                "--reference-manifest", "/no/manifest", "--run-nonce", "test-run",
                "--output-root", "/no/output"]
        for option in ("--prompt-timeout-seconds", "--launch-timeout-seconds"):
            result = subprocess.run([*base, option, "0"], capture_output=True, text=True, timeout=5)
            self.assertEqual(64, result.returncode, (option, result.stderr))
        clock = ["/usr/bin/python3", "-c", "import time; print(time.clock_gettime(time.CLOCK_MONOTONIC))"]
        first = float(subprocess.run(clock, check=True, capture_output=True, text=True).stdout)
        time.sleep(0.05)
        second = float(subprocess.run(clock, check=True, capture_output=True, text=True).stdout)
        self.assertGreater(second - first, 0.04)

    def test_q12_abnormal_cleanup_uses_exact_security_commands_and_preserves_status(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary).resolve(); state = root / "item"; evidence = root / "cleanup.json"
            fake = root / "security"
            fake.write_text("""#!/bin/bash
set -eu
state=$U1_FAKE_KEYCHAIN_STATE
if [[ $1 == find-generic-password && $2 == -s && $3 == 'Helium Storage Key' && $4 == -a && $5 == Helium && $# -eq 5 ]]; then
  [[ -e $state ]] && exit 0 || exit 44
fi
if [[ $1 == delete-generic-password && $2 == -s && $3 == 'Helium Storage Key' && $4 == -a && $5 == Helium && $# -eq 5 ]]; then
  [[ -e $state ]] || exit 44
  rm "$state"; exit 0
fi
exit 99
""", encoding="utf-8"); fake.chmod(0o700); state.touch()
            command = "source \"$1\"; u1_security=$2; export U1_FAKE_KEYCHAIN_STATE=$3; set +e; u1q12_cleanup_exact 23 $4; rc=$?; set -e; [[ $rc -eq 23 && ! -e $3 ]]"
            result = subprocess.run(["/bin/bash", "-c", command, "q12-cleanup-test", str(HERE / "native_capture.sh"), str(fake), str(state), str(evidence)], capture_output=True, text=True)
            self.assertEqual(0, result.returncode, result.stderr)
            self.assertEqual({"schema": "dunton-helium-u1-keychain-abnormal-cleanup/v1", "preserved_status": 23, "delete_rc": 0, "final_find_rc": 44, "absence_proven": True}, json.loads(evidence.read_text(encoding="utf-8")))

    def test_pinned_stage_rename_replace_is_retained_not_removed(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            shared = Path(temporary).resolve() / "Helium-U1"; shared.mkdir(mode=0o700); shared.chmod(0o1733)
            stage = shared / "run"; app = stage / "Helium.app"; app.mkdir(parents=True)
            command = r'''source "$1"
shared_root=$2; stage_root=$3; staged_app="$stage_root/Helium.app"
shared_identity=$(u1_identity "$shared_root" directory)
u1pc_python=/usr/bin/python3; u1pc_ps=/bin/ps; u1pc_open=/usr/bin/open; u1pc_pids=(); u1pc_groups=(); u1pc_images=(); u1pc_kinds=()
stage_identity=$(u1_identity "$stage_root" directory); app_identity=$(u1_identity "$staged_app" directory)
/bin/mv "$stage_root" "$stage_root-old"; /bin/mkdir -p "$staged_app"
if u1pc_remove_stage; then exit 90; fi
[[ -d $stage_root && -d $stage_root-old ]]
'''
            result = subprocess.run(["/bin/bash", "-c", command, "stage-race", str(HERE / "native_capture.sh"), str(shared), str(stage)], capture_output=True, text=True)
            self.assertEqual(0, result.returncode, result.stderr)


    def test_native_process_controller_dynamic_matrix(self) -> None:
        matrix_started = time.monotonic()
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary).resolve(); harness = root / "harness.sh"
            fixture_source = root / "fixture.c"; fixture = root / "fixture"
            fixture_source.write_text(r"""
#include <errno.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/wait.h>
#include <unistd.h>

static void record_pid(void) {
  const char *path = getenv("U1_FIXTURE_PID_LOG");
  if (path == NULL) return;
  FILE *stream = fopen(path, "a");
  if (stream == NULL) _exit(91);
  fprintf(stream, "%d\n", getpid());
  if (fclose(stream) != 0) _exit(92);
}

static void finish(int signal_number) { (void)signal_number; _exit(0); }

static pid_t spawn_worker(const char *path, int separate_group) {
  pid_t pid = fork();
  if (pid != 0) return pid;
  if (separate_group && setsid() < 0) _exit(93);
  execl(path, path, (char *)NULL);
  _exit(94);
}

int main(int argc, char **argv) {
  const char *scenario = getenv("U1_FIXTURE_SCENARIO");
  if (scenario == NULL) scenario = "foreign";
  record_pid();
  if (argc == 4 && strcmp(argv[1], "-W") == 0 && strcmp(argv[2], "-n") == 0) {
    char main_path[4096], helper_path[4096];
    if (snprintf(main_path, sizeof(main_path), "%s/Contents/MacOS/Helium", argv[3]) >= (int)sizeof(main_path)) return 95;
    if (snprintf(helper_path, sizeof(helper_path), "%s/Contents/Frameworks/Helper", argv[3]) >= (int)sizeof(helper_path)) return 95;
    pid_t main_pid = spawn_worker(main_path, strcmp(scenario, "separate") == 0);
    pid_t helper_pid = -1;
    if (strcmp(scenario, "separate") == 0) helper_pid = spawn_worker(helper_path, 1);
    int status = 0;
    if (waitpid(main_pid, &status, 0) < 0) return 96;
    if (helper_pid > 0 && waitpid(helper_pid, &status, 0) < 0) return 96;
    return WIFEXITED(status) ? WEXITSTATUS(status) : 128 + WTERMSIG(status);
  }
  if (strcmp(scenario, "normal") == 0) return 7;
  if (strcmp(scenario, "ignoring") == 0 || strcmp(scenario, "cleanup-failure") == 0) {
    signal(SIGHUP, SIG_IGN); signal(SIGINT, SIG_IGN); signal(SIGTERM, SIG_IGN);
  } else {
    signal(SIGHUP, finish); signal(SIGINT, finish); signal(SIGTERM, finish);
  }
  for (;;) pause();
}
""", encoding="utf-8")
            subprocess.run(
                ["/usr/bin/cc", "-O0", "-Wall", "-Wextra", "-Werror", "-o", str(fixture), str(fixture_source)],
                check=True, capture_output=True, text=True, timeout=10,
            )

            all_fixture_pids: set[int] = set()

            def running(pids: set[int]) -> set[int]:
                live = set()
                for pid in pids:
                    result = subprocess.run(
                        ["/bin/ps", "-p", str(pid), "-o", "stat="], capture_output=True, text=True,
                    )
                    if result.returncode == 0 and result.stdout.strip() and not result.stdout.strip().startswith("Z"):
                        live.add(pid)
                return live

            def read_pids(path: Path) -> set[int]:
                if not path.exists(): return set()
                return {int(value) for value in path.read_text(encoding="utf-8").splitlines() if value.isdigit()}

            def assert_no_fixture_residue() -> None:
                self.assertFalse(running(all_fixture_pids), "a prior dynamic case left its exact fixture PID alive")

            data_stage = root / "data-stage"; data_app = data_stage / "Helium.app"
            data_app.mkdir(parents=True); data_fifo = data_app / "payload"
            os.mkfifo(data_fifo)
            data_process = subprocess.Popen(
                ["/bin/cat", str(data_fifo)], stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL, start_new_session=True,
            )
            try:
                probe = subprocess.run(
                    ["/bin/bash", "-c", """
source "$1"
staged_app=$2; u1pc_python=/usr/bin/python3; u1pc_ps=/bin/ps; u1pc_open=/usr/bin/open
u1pc_pids=(); u1pc_groups=(); u1pc_images=(); u1pc_kinds=()
u1pc_track_candidates
printf '%s\n' "${u1pc_pids[@]-}"
""", "u1-data-argument-probe", str(HERE / "native_capture.sh"), str(data_app)],
                    check=True, capture_output=True, text=True, timeout=5,
                )
                self.assertNotIn(
                    str(data_process.pid), probe.stdout.splitlines(),
                    "an unrelated executable was owned from its staged-app data argument",
                )
                self.assertIsNone(data_process.poll())
            finally:
                if data_process.poll() is None:
                    os.kill(data_process.pid, signal.SIGTERM)
                data_process.wait(timeout=2)

            wrong_stage = root / "wrong-stage"; wrong_app = wrong_stage / "Helium.app"
            wrong_app.mkdir(parents=True); wrong_pid_log = root / "wrong-pids"
            wrong_process = subprocess.Popen(
                ["wrong-prefix", "/usr/bin/open", "-W", "-n", str(wrong_app)],
                executable=str(fixture), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                start_new_session=True,
                env={**os.environ, "U1_FIXTURE_SCENARIO": "foreign", "U1_FIXTURE_PID_LOG": str(wrong_pid_log)},
            )
            wrong_kill_log = root / "wrong-kill.log"; wrong_kill = root / "wrong-kill"
            wrong_kill.write_text(f"#!/bin/bash\necho \"$*\" >> {wrong_kill_log}\nexit 0\n", encoding="utf-8")
            wrong_kill.chmod(0o700)
            try:
                wrong_probe = subprocess.run(
                    ["/bin/bash", "-c", """
source "$1"
staged_app=$2; u1pc_python=/usr/bin/python3; u1pc_ps=/bin/ps; u1pc_open=/usr/bin/open
u1pc_kill=$3; u1pc_pids=("$4"); u1pc_groups=("$5"); u1pc_images=(""); u1pc_kinds=("open")
if u1pc_signal TERM; then exit 1; fi
""", "u1-wrong-launcher-probe", str(HERE / "native_capture.sh"), str(wrong_app),
                     str(wrong_kill), str(wrong_process.pid), str(os.getpgid(wrong_process.pid))],
                    capture_output=True, text=True, timeout=5,
                )
                self.assertEqual(0, wrong_probe.returncode, wrong_probe.stderr)
                self.assertIsNone(wrong_process.poll())
                self.assertFalse(wrong_kill_log.exists(), "wrong-prefix launcher was signalled")
            finally:
                if wrong_process.poll() is None:
                    os.kill(wrong_process.pid, signal.SIGTERM)
                    time.sleep(0.05)
                if wrong_process.poll() is None: os.kill(wrong_process.pid, signal.SIGKILL)
                wrong_process.wait(timeout=2)
            all_fixture_pids.update(read_pids(wrong_pid_log)); assert_no_fixture_residue()

            harness.write_text("""#!/bin/bash
source "$1"
[[ ${DUNTON_U1_TRACE-0} == 1 ]] && set -x
scenario=$2; shared_root=$3; stage_root=$4; staged_app="$stage_root/Helium.app"
shared_identity=$(u1_identity "$shared_root" directory)
stage_identity=$(u1_identity "$stage_root" directory); app_identity=$(u1_identity "$staged_app" directory)
u1pc_open=$5; u1pc_kill=$6; receipt=$7
u1pc_python=/usr/bin/python3; u1pc_ps=/bin/ps; u1pc_sleep=/bin/sleep
u1pc_term_grace=0.2; u1pc_kill_grace=0.2; launch_timeout_seconds=$8
u1pc_pids=(); u1pc_groups=(); u1pc_images=(); u1pc_kinds=(); u1pc_forced=0
finish_signal() { code=$1; trap - HUP INT TERM; u1pc_terminate || code=70; u1pc_remove_stage || code=70; exit "$code"; }
trap 'finish_signal 129' HUP
trap 'finish_signal 130' INT
trap 'finish_signal 143' TERM
u1pc_start
echo READY
set +e; u1pc_wait; code=$?; set -e
if [[ $scenario == normal && $code -eq 7 ]]; then u1pc_remove_stage; : > "$receipt"; fi
if [[ $scenario != normal ]]; then u1pc_remove_stage || code=70; fi
exit "$code"
""", encoding="utf-8"); harness.chmod(0o700)

            def executable(path: Path, body: str) -> None:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text("#!/bin/bash\n" + body, encoding="utf-8"); path.chmod(0o700)

            def run(scenario: str, *, signal_value: int | None = None, ignoring: bool = False,
                    separate: bool = False, broken_kill: bool = False) -> tuple[int, Path, Path, str]:
                assert_no_fixture_residue()
                shared = root / f"shared-{scenario}-{signal_value or 0}"; stage = shared / "run"
                app = stage / "Helium.app"; app.mkdir(parents=True, mode=0o700)
                main = app / "Contents/MacOS/Helium"; helper = app / "Contents/Frameworks/Helper"
                main.parent.mkdir(parents=True); helper.parent.mkdir(parents=True)
                shutil.copy2(fixture, main); shutil.copy2(fixture, helper)
                fake_open = root / f"open-{scenario}-{signal_value or 0}"
                shutil.copy2(fixture, fake_open); fake_open.chmod(0o700)
                kill_log = root / f"kill-{scenario}-{signal_value or 0}.log"
                fake_kill = root / f"kill-{scenario}-{signal_value or 0}"
                action = "exit 0" if broken_kill else "exec /bin/kill \"$@\""
                executable(fake_kill, f"echo \"$*\" >> {kill_log}\nif [[ $1 == -0 ]]; then exec /bin/kill \"$@\"; fi\n{action}\n")
                receipt = root / f"receipt-{scenario}-{signal_value or 0}"
                pid_log = root / f"pids-{scenario}-{signal_value or 0}.log"
                fixture_scenario = "ignoring" if ignoring else "separate" if separate else scenario
                process = subprocess.Popen([str(harness), str(HERE / "native_capture.sh"), scenario,
                    str(shared), str(stage), str(fake_open), str(fake_kill), str(receipt),
                    "5" if signal_value else "2" if scenario == "normal" else "0.5"], stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                    text=True, start_new_session=True,
                    env={**os.environ, "DUNTON_U1_TRACE": "0", "U1_FIXTURE_SCENARIO": fixture_scenario,
                         "U1_FIXTURE_PID_LOG": str(pid_log)})
                self.assertEqual("READY", process.stdout.readline().strip())
                if signal_value is not None: process.send_signal(signal_value)
                try:
                    process.wait(timeout=10); stderr = ""
                except subprocess.TimeoutExpired as error:
                    os.kill(process.pid, signal.SIGKILL); process.wait(timeout=2)
                    detail = process.stderr.read(); process.stdout.close(); process.stderr.close()
                    self.fail(f"controller timeout: {error}\n{detail[-12000:]}")
                process.stdout.close(); process.stderr.close()
                case_pids = read_pids(pid_log); all_fixture_pids.update(case_pids)
                if broken_kill:
                    self.assertTrue(running(case_pids), "cleanup-failure fixture did not retain its validated process")
                    for pid in running(case_pids):
                        try: os.kill(pid, signal.SIGKILL)
                        except ProcessLookupError: pass
                deadline = time.monotonic() + 2
                while running(case_pids) and time.monotonic() < deadline: time.sleep(0.02)
                self.assertFalse(running(case_pids), f"{scenario} left an exact fixture PID")
                log = (kill_log.read_text(encoding="utf-8") if kill_log.exists() else "") + stderr
                return process.returncode, stage, receipt, log

            prefix_stage = root / "prefix-shared/run"
            prefix_app = prefix_stage / "Helium.app"
            collision_app = prefix_stage / "Helium.app-evil"
            collision = collision_app / "Contents/MacOS/Helium"
            prefix_app.mkdir(parents=True); collision.parent.mkdir(parents=True)
            shutil.copy2(fixture, collision); collision.chmod(0o700)
            collision_pid_log = root / "collision-pids"
            collision_process = subprocess.Popen(
                [str(collision)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                start_new_session=True, env={**os.environ, "U1_FIXTURE_SCENARIO": "foreign",
                                             "U1_FIXTURE_PID_LOG": str(collision_pid_log)},
            )
            try:
                snapshot = subprocess.run(
                    ["/bin/bash", "-c", """
source "$1"
staged_app=$2; u1pc_python=/usr/bin/python3; u1pc_ps=/bin/ps; u1pc_open=/usr/bin/open
u1pc_snapshot
""", "u1-prefix-probe", str(HERE / "native_capture.sh"), str(prefix_app)],
                    check=True, capture_output=True, text=True, timeout=5,
                )
                self.assertEqual("", snapshot.stdout.strip(),
                                 "prefix-collision executable was treated as staged-app owned")
                self.assertIsNone(collision_process.poll())
            finally:
                if collision_process.poll() is None:
                    os.kill(collision_process.pid, signal.SIGTERM)
                collision_process.wait(timeout=2)
            all_fixture_pids.update(read_pids(collision_pid_log)); assert_no_fixture_residue()

            code, stage, receipt, _ = run("normal")
            self.assertEqual(7, code, _); self.assertFalse(stage.exists()); self.assertTrue(receipt.exists())
            for number in (signal.SIGHUP, signal.SIGINT, signal.SIGTERM):
                code, stage, receipt, _ = run("signal", signal_value=number)
                self.assertEqual({signal.SIGHUP:129, signal.SIGINT:130, signal.SIGTERM:143}[number], code)
                self.assertFalse(stage.exists()); self.assertFalse(receipt.exists())
            code, stage, receipt, _ = run("separate", separate=True)
            self.assertEqual(124, code, _); self.assertFalse(stage.exists()); self.assertFalse(receipt.exists())
            code, stage, receipt, log = run("ignoring", ignoring=True)
            self.assertEqual(124, code); self.assertIn("-KILL", log); self.assertFalse(stage.exists()); self.assertFalse(receipt.exists())
            code, stage, receipt, _ = run("cleanup-failure", broken_kill=True)
            self.assertEqual(70, code); self.assertTrue(stage.exists()); self.assertFalse(receipt.exists())
        self.assertLess(time.monotonic() - matrix_started, 30, "dynamic controller matrix exceeded 30 seconds")

    def test_transfer_archive_preserves_original_0700_and_only_archive_is_readable(self) -> None:
        self.assertTrue(hasattr(runner, "create_native_transfer_archive"))
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary).resolve(); app = root / "Helium.app"; app.mkdir(mode=0o700)
            executable = app / "Helium"; executable.write_bytes(b"helium\n"); executable.chmod(0o700)
            subprocess.run(["/usr/bin/xattr", "-c", str(executable)], check=True)
            row = {"path":"Helium","type":"file","mode":"0700","bytes":7,
                   "sha256":hashlib.sha256(b"helium\n").hexdigest(),"target":None,
                   "xattrs_sha256":xattrs_digest(executable)}
            reference = root / "reference.json"
            reference.write_text(json.dumps({"schema":"dunton-helium-u1-app-manifest/v1",
                "u0_app_tree_sha256":"a"*64,"entries":[row]}) + "\n", encoding="utf-8")
            archive = root / "transfer.zip"
            result = runner.create_native_transfer_archive(app, reference, archive)
            self.assertEqual(0o700, stat.S_IMODE(app.stat().st_mode))
            self.assertEqual(0o644, stat.S_IMODE(archive.stat().st_mode))
            self.assertEqual(file_digest(archive), result["transfer_archive_sha256"])
            with zipfile.ZipFile(archive) as value:
                self.assertIn("u1-archive-manifest.json", value.namelist())

    def test_transfer_archive_rejects_reference_drift_and_hardlinks(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary).resolve(); app = root / "Helium.app"; app.mkdir(mode=0o700)
            source = app / "Helium"; source.write_bytes(b"helium\n"); source.chmod(0o700)
            subprocess.run(["/usr/bin/xattr", "-c", str(source)], check=True)
            row = {"path":"Helium","type":"file","mode":"0700","bytes":7,
                   "sha256":"0"*64,"target":None,"xattrs_sha256":xattrs_digest(source)}
            reference = root / "reference.json"
            reference.write_text(json.dumps({"schema":"dunton-helium-u1-app-manifest/v1",
                "u0_app_tree_sha256":"a"*64,"entries":[row]}) + "\n", encoding="utf-8")
            with self.assertRaises(ValueError):
                runner.create_native_transfer_archive(app, reference, root / "drift.zip")
            row["sha256"] = hashlib.sha256(b"helium\n").hexdigest()
            reference.write_text(json.dumps({"schema":"dunton-helium-u1-app-manifest/v1",
                "u0_app_tree_sha256":"a"*64,"entries":[row]}) + "\n", encoding="utf-8")
            os.link(source, app / "Helium-hardlink")
            with self.assertRaises(ValueError):
                runner.create_native_transfer_archive(app, reference, root / "hardlink.zip")

    def test_external_signed_receipt_ingestion_uses_only_fixed_names_and_blocks_missing(self) -> None:
        self.assertTrue(hasattr(runner, "ingest_external_signed_receipts"))
        with tempfile.TemporaryDirectory() as temporary:
            receipt_dir = Path(temporary).resolve()
            (receipt_dir / "q8.json").write_text("{}\n", encoding="utf-8")
            result = runner.ingest_external_signed_receipts(receipt_dir)
        self.assertEqual({"Q4", "Q8", "Q11", "Q12"}, set(result))
        self.assertEqual(
            {
                "Q4": ["Q4 native UI receipt unavailable"],
                "Q8": ["Q8 accessibility receipt unavailable"],
                "Q11": ["Q11 native launch receipt unavailable"],
                "Q12": ["Q12 native Keychain receipt unavailable"],
            },
            {case_id: row["blockers"] for case_id, row in result.items()},
        )
        self.assertTrue(all(row["verdict"] == "BLOCKED" and row["receipt"] is None for row in result.values()))

    def test_native_import_never_cleans_before_all_receipts_validate(self) -> None:
        self.assertTrue(hasattr(runner, "finalize_native_receipt_import"))
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary).resolve(); receipts = root / "receipts"; receipts.mkdir(mode=0o700)
            archive = root / "transfer.zip"; archive.write_bytes(b"transfer\n"); archive.chmod(0o644)
            result = runner.finalize_native_receipt_import(receipts, archive)
            self.assertEqual("BLOCKED", result["verdict"])
            self.assertTrue(archive.is_file())
    def test_q9_phase_matrix_requires_exact_requests_and_execution(self) -> None:
        enabled = {"blocked_request": False, "blocked_execution": False,
                   "allowed_request": True, "allowed_execution": True}
        disabled = {key: True for key in enabled}
        self.assertTrue(runner.q9_phase_matrix_valid(enabled, disabled, enabled))
        phases = (enabled, disabled, enabled)
        for phase_index, phase in enumerate(phases):
            for key in phase:
                mutated = [dict(value) for value in phases]
                mutated[phase_index][key] = not phase[key]
                with self.subTest(phase=phase_index, key=key):
                    self.assertFalse(runner.q9_phase_matrix_valid(*mutated))

    def test_q10_scanner_preserves_string_markers_and_removes_jsonc_syntax(self) -> None:
        source = (b'[// line\n{"u":"https://en.wikipedia.org/?q={searchTerms}&x=//not",'
                  b'"ts":["w"],"s":"Wiki \\\"/* literal */\\\" \\\\ path",},'
                  b'/* block */]')
        rows, facts = runner.parse_bangs_jsonc(source)
        self.assertEqual("https://en.wikipedia.org/?q={searchTerms}&x=//not", rows[0]["u"])
        self.assertEqual('Wiki "/* literal */" \\ path', rows[0]["s"])
        self.assertEqual({"comments": True, "escapes": True,
                          "trailing_commas": True, "schema_valid": True}, facts)
        for invalid in (b'["unterminated', b'[/* unterminated', b'[]x', b'[{"f":NaN}]'):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                runner.parse_bangs_jsonc(invalid)
        with self.assertRaises(ValueError):
            runner.parse_bangs_jsonc(b"[]", maximum=1)

    def test_q10_jsonc_comments_cannot_join_tokens_and_numbers_are_finite(self) -> None:
        for invalid in (b"1/*c*/2", b"1e400", b"[1e400]", b'{"nested":{"value":1e400}}'):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                runner.parse_bangs_jsonc(invalid)
        value, facts = runner.parse_bangs_jsonc(b'["escaped \\/\\/* marker",/*c*/ 2]')
        self.assertEqual(["escaped //* marker", 2], value)
        self.assertTrue(facts["comments"])

    def test_q10_jsonc_deep_arrays_and_objects_fail_closed(self) -> None:
        for depth in (900, 1100, 2000):
            for content in (b"[" * depth + b"0" + b"]" * depth,
                            b'{"x":' * depth + b"0" + b"}" * depth):
                with self.subTest(depth=depth, kind=content[:1]), self.assertRaises(ValueError):
                    runner.parse_bangs_jsonc(content)

    def test_q10_jsonc_depth_and_node_limits_are_closed_and_live_sized(self) -> None:
        at_depth = b"[" * derive_u1.MAX_JSON_DEPTH + b"0" + b"]" * derive_u1.MAX_JSON_DEPTH
        value, _ = runner.parse_bangs_jsonc(at_depth)
        self.assertIsInstance(value, list)
        with self.assertRaises(ValueError):
            runner.parse_bangs_jsonc(b"[" + at_depth + b"]")
        at_nodes = json.dumps([0] * (derive_u1.MAX_JSON_NODES - 1), separators=(",", ":")).encode()
        self.assertEqual(derive_u1.MAX_JSON_NODES - 1, len(runner.parse_bangs_jsonc(at_nodes)[0]))
        over_nodes = json.dumps([0] * derive_u1.MAX_JSON_NODES, separators=(",", ":")).encode()
        with self.assertRaises(ValueError):
            runner.parse_bangs_jsonc(over_nodes)

        current_rows = [{"s": f"Site {index}", "u": "https://example.com/?q={searchTerms}", "ts": [f"t{index}"]}
                        for index in range(10_729)]
        parsed, _ = runner.parse_bangs_jsonc(json.dumps(current_rows, separators=(",", ":")).encode())
        self.assertEqual(10_729, len(parsed))

    def test_q10_catalogue_selects_one_schema_valid_wikipedia_row(self) -> None:
        selected = {"s": "Wikipedia", "ts": ["w", "wiki"],
                    "u": "https://en.wikipedia.org/wiki/Special:Search?search={searchTerms}"}
        index, row, digest = runner.select_wikipedia_bang([
            {"s": "Other", "ts": ["o"], "u": "https://example.com/?q={searchTerms}"}, selected])
        self.assertEqual((1, selected), (index, row))
        self.assertEqual(hashlib.sha256(json.dumps(selected, sort_keys=True, separators=(",", ":")).encode()).hexdigest(), digest)
        for invalid in ([], [selected, selected], [{**selected, "extra": True}],
                        [{**selected, "u": "http://wikipedia.org/?q={searchTerms}"}],
                        [{**selected, "ts": ["w", 1]}]):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                runner.select_wikipedia_bang(invalid)

    def test_q9_and_q10_native_scripts_bind_visible_controls_and_bounded_waits(self) -> None:
        q9 = "\n".join(runner.q9_native_scripts("http://127.0.0.1:1234/q9"))
        self.assertIn("chrome-extension://blockjmkbacgjkknlgpkjjiijinjdanf/dashboard.html#1p-filters.html", q9)
        self.assertIn("My filters", q9); self.assertIn("Apply changes", q9)
        self.assertIn("||127.0.0.1/blocked.js$script", q9)
        self.assertIn("@@||127.0.0.1/allowed.js$script", q9)
        self.assertIn("uBlock Origin", q9); self.assertIn('key code 36', q9)
        self.assertNotIn("repeat with attempt from 1 to 201", q9)
        q10 = runner.q10_suggestion_script("Wikipedia", "https://en.wikipedia.org/wiki/Special:Search?search=cats")
        self.assertIn("repeat with attempt from 1 to 40", q10)
        self.assertIn("Wikipedia", q10); self.assertIn("https://en.wikipedia.org/wiki/Special:Search?search=cats", q10)
        self.assertIn("ambiguous Wikipedia suggestion", q10)
        self.assertNotIn("entire contents", q9 + q10)
        self.assertIn("maximumDepth", q9 + q10)
        self.assertIn("maximumNodes", q9 + q10)

    def test_native_omnibox_observes_the_actual_focused_control_and_exact_value(self) -> None:
        script = runner._native_omnibox_script("!w cats", submit=False)
        self.assertNotIn('return "AXTextField"', script)
        self.assertIn('AXFocusedUIElement', script)
        self.assertIn('observedValue is not "!w cats"', script)
        self.assertIn('observedFocused is not true', script)

    def test_q9_q10_receipts_fail_closed_with_fixed_blockers(self) -> None:
        self.assertEqual([runner.Q9_BLOCKER], runner.serialize_native_case("Q9", None)["blockers"])
        self.assertEqual([runner.Q10_BLOCKER], runner.serialize_native_case("Q10", None)["blockers"])
        with self.assertRaises(ValueError):
            runner.serialize_native_case("Q8", None)

    def test_q9_q10_reject_claim_only_and_synthetic_two_toggle_receipts(self) -> None:
        q9 = {"schema": "dunton-helium-u1-q9-native-ui/v1", "verdict": "PASS",
              "accessibility_preflight": True, "application_activated": True,
              "ui_steps": [{"action": "disable"}, {"action": "enable"}],
              "captures": [{"ref": "/tmp/a", "sha256": "0" * 64}],
              "cleanup_verified": True, "receipt_ref": "/tmp/q9.json"}
        q10 = {"schema": "dunton-helium-u1-q10-native-ui/v1", "verdict": "PASS",
               "accessibility_preflight": True, "application_activated": True,
               "ui_steps": [{"action": "observe-suggestion"}, {"action": "press-return"}],
               "captures": [{"ref": "/tmp/a", "sha256": "0" * 64}],
               "cleanup_verified": True, "receipt_ref": "/tmp/q10.json"}
        self.assertEqual([runner.Q9_BLOCKER], runner.serialize_native_case("Q9", q9)["blockers"])
        self.assertEqual([runner.Q10_BLOCKER], runner.serialize_native_case("Q10", q10)["blockers"])

    def test_q10_fetch_binds_exact_response_to_private_bangs_file(self) -> None:
        body = b'[{"s":"Wikipedia","ts":["w"],"u":"https://en.wikipedia.org/?q={searchTerms}"}]'
        class Response(io.BytesIO):
            status = 200
            headers = {"Content-Type": "application/json"}
            def geturl(self): return runner.Q10_CATALOGUE_URL
            def __enter__(self): return self
            def __exit__(self, *_args): self.close()
        with tempfile.TemporaryDirectory() as directory:
            raw = Path(directory).resolve(); raw.chmod(0o700)
            opener = mock.Mock(); opener.open.return_value = Response(body)
            with mock.patch("run_u1.urllib.request.build_opener", return_value=opener) as built:
                facts = runner.fetch_q10_catalogue(raw)
            self.assertEqual(2, len(built.call_args.args)); opener.open.assert_called_once()
            self.assertEqual(runner.Q10_CATALOGUE_URL, opener.open.call_args.args[0].full_url)
            self.assertEqual(raw / "bangs.json", Path(facts["catalogue_ref"]))
            self.assertEqual(body, (raw / "bangs.json").read_bytes())
            self.assertEqual(len(body), facts["catalogue_bytes"])
            self.assertEqual(hashlib.sha256(body).hexdigest(), facts["catalogue_sha256"])
        with tempfile.TemporaryDirectory() as directory:
            raw = Path(directory).resolve(); raw.chmod(0o700)
            opener = mock.Mock(); opener.open.return_value = Response(b"x" * 5)
            with mock.patch("run_u1.urllib.request.build_opener", return_value=opener):
                with self.assertRaises(ValueError): runner.fetch_q10_catalogue(raw, maximum=4)

    def test_q10_fetch_uses_one_deadline_for_open_and_all_reads(self) -> None:
        class SlowResponse(io.BytesIO):
            status = 200
            headers = {"Content-Type": "application/json"}
            def geturl(self): return runner.Q10_CATALOGUE_URL
            def __enter__(self): return self
            def __exit__(self, *_args): self.close()
        with tempfile.TemporaryDirectory() as directory:
            raw = Path(directory).resolve(); raw.chmod(0o700)
            opener = mock.Mock(); opener.open.return_value = SlowResponse(b"[]")
            with mock.patch("run_u1.urllib.request.build_opener", return_value=opener), \
                 mock.patch("run_u1.time.monotonic", side_effect=[0.0, 0.1, 19.9, 20.1]):
                with self.assertRaises(TimeoutError): runner.fetch_q10_catalogue(raw)
            self.assertAlmostEqual(19.9, opener.open.call_args.kwargs["timeout"])
            self.assertFalse((raw / "bangs.json").exists())

    def test_native_transition_binds_observed_ax_facts_and_before_after_hashes(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve(); root.chmod(0o700)
            calls: list[list[str]] = []
            def command(argv: list[str], timeout: float = 20.0) -> str:
                calls.append(argv)
                if argv[0] == str(runner.SCREENCAPTURE): Path(argv[-1]).write_bytes(str(len(calls)).encode()); return ""
                return "AXButton\tApply changes\tApply filters\t\tAXPress\n"
            with mock.patch.object(runner, "_native_command", side_effect=command):
                result = runner.capture_native_transition("Q9", "apply", "script", root, 1, "AXPress")
            self.assertEqual("AXButton", result["observed_role"])
            self.assertEqual("Apply changes", result["observed_title"])
            self.assertNotEqual(result["before_screenshot_sha256"], result["after_screenshot_sha256"])
            self.assertEqual(3, len(calls))
            self.assertTrue(Path(result["before_screenshot_ref"]).is_file())
        with self.assertRaisesRegex(RuntimeError, runner.Q10_BLOCKER):
            runner.capture_native_transition("Q10", "bad", "script", Path("/missing"), 1, "AXPress")

    def test_q9_ceremony_runs_exact_phases_and_cleanup_preserves_primary_failure(self) -> None:
        actions: list[str] = []; probes: list[str] = []
        def transition(name: str, _script: str, action: str) -> dict[str, object]:
            actions.append(name)
            description = "Click to disable uBlock Origin on this site" if name == "observe-power" else ""
            observed_action = "AXObserve" if action == "AXConditional" else action
            return {"action": name, "observed_role": "AXButton", "observed_title": name,
                    "observed_description": description, "observed_action": observed_action}
        enabled = {"blocked_request": False, "blocked_execution": False, "allowed_request": True, "allowed_execution": True}
        disabled = {key: True for key in enabled}
        def probe(phase: str) -> dict[str, bool]: probes.append(phase); return disabled if phase == "disabled" else enabled
        receipt = runner.run_q9_ceremony("http://127.0.0.1:1/q9", transition, probe, lambda: True)
        self.assertEqual(["enabled-1", "disabled", "enabled-2"], probes)
        self.assertTrue(runner.q9_phase_matrix_valid(receipt["phases"]["enabled-1"], receipt["phases"]["disabled"], receipt["phases"]["enabled-2"]))
        self.assertTrue(receipt["cleanup_verified"]); self.assertIn("cleanup-apply", actions)
        def fail(_phase: str) -> dict[str, bool]: raise AssertionError("primary")
        with self.assertRaisesRegex(AssertionError, "primary"):
            runner.run_q9_ceremony("http://127.0.0.1:1/q9", transition, fail, lambda: True)
        self.assertEqual("cleanup-restore-original", actions[-1])

    def test_q9_every_power_press_failure_restores_the_observed_original_state(self) -> None:
        enabled = {"blocked_request": False, "blocked_execution": False, "allowed_request": True, "allowed_execution": True}
        disabled = {key: True for key in enabled}
        for original, failure in (("enabled", "disable"), ("enabled", "enable"),
                                  ("disabled", "normalize-enabled"), ("disabled", "cleanup-restore-original")):
            for timing in ("before", "after"):
                with self.subTest(original=original, failure=failure, timing=timing):
                    state = original; injected = False
                    def transition(name: str, _script: str, action: str) -> dict[str, object]:
                        nonlocal state, injected
                        target = ("enabled" if name in {"normalize-enabled", "enable"} else "disabled" if name == "disable"
                                  else original if name in {"cleanup-restore-original", "cleanup-emergency-restore"} else None)
                        if name == failure and not injected and timing == "before": injected = True; raise AssertionError(f"{failure}-before")
                        pressed = target is not None and state != target
                        before = state
                        if pressed: state = target
                        if name == failure and not injected and timing == "after": injected = True; raise AssertionError(f"{failure}-after")
                        description = f"Click to {'disable' if state == 'enabled' else 'enable'} uBlock Origin power"
                        observed = "AXPress" if pressed else "AXObserve" if action == "AXConditional" else action
                        return {"observed_role": "AXButton", "observed_title": "power", "observed_description": description,
                                "observed_value": f"before={before};after={state}", "observed_action": observed}
                    def probe(name: str) -> dict[str, bool]: return disabled if name == "disabled" else enabled
                    with self.assertRaisesRegex(AssertionError, failure):
                        runner.run_q9_ceremony("http://127.0.0.1:1/q9", transition, probe, lambda: state == original)
                    self.assertEqual(original, state)

    def test_q10_ceremony_binds_catalogue_row_visible_suggestion_and_return(self) -> None:
        body = b'[// c\n{"s":"Wikipedia","ts":["w"],"u":"https://en.wikipedia.org/wiki/Special:Search?search={searchTerms}",},]'
        with tempfile.TemporaryDirectory() as directory:
            raw = Path(directory).resolve(); raw.chmod(0o700); catalogue = raw / "bangs.json"; catalogue.write_bytes(body)
            facts = {"catalogue_url": runner.Q10_CATALOGUE_URL, "catalogue_status": 200,
                     "catalogue_ref": str(catalogue), "catalogue_bytes": len(body),
                     "catalogue_sha256": hashlib.sha256(body).hexdigest(), "catalogue_fetched_at": "2026-08-25T12:00:00Z"}
            def transition(name: str, _script: str, action: str) -> dict[str, object]:
                title = "Wikipedia cats https://en.wikipedia.org/wiki/Special:Search?search=cats" if name == "observe-suggestion" else "Helium"
                return {"action": name, "observed_role": "AXRow" if name == "observe-suggestion" else "AXTextField",
                        "observed_title": title, "observed_description": "", "observed_action": action}
            result = runner.run_q10_ceremony(raw, transition,
                lambda: ("https://en.wikipedia.org/wiki/Special:Search?search=cats", "https://en.wikipedia.org/wiki/Cat"),
                lambda _raw: facts, lambda: True)
            self.assertEqual("!w cats", result["omnibox_input"])
            self.assertEqual(0, result["wikipedia_index"])
            self.assertEqual(result["derived_url"], result["initial_request_url"])
            self.assertTrue(result["cleanup_verified"])

    def test_q9_phase_probe_resets_then_uses_nonce_and_binds_counters_to_dom(self) -> None:
        cdp = mock.Mock(); cdp.call.return_value = {"result": {"type": "object", "value": {
            "ready": "complete", "url": "http://127.0.0.1:2/q9?phase=enabled-1-nonce",
            "allowed": True, "blocked": False}}}
        requests: list[str] = []; transitions: list[str] = []
        def get(url: str) -> dict[str, object]:
            requests.append(url)
            if "/reset?" in url:
                return {"reset": True, "phase": "enabled-1-nonce", "observed_monotonic": 1.0}
            return {"phase": "enabled-1-nonce", "counts": {"allowed.js": 1, "blocked.js": 0},
                    "records": [{"phase": "enabled-1-nonce", "route": "/q9", "observed_monotonic": 2.0},
                                {"phase": "enabled-1-nonce", "route": "/allowed.js", "observed_monotonic": 3.0}],
                    "observed_monotonic": 4.0}
        result = runner.q9_phase_probe(cdp, "s", "http://127.0.0.1:2/q9", "enabled-1", "nonce",
                                       lambda url: transitions.append(url), get)
        self.assertEqual(["http://127.0.0.1:2/q9/reset?phase=enabled-1-nonce",
                          "http://127.0.0.1:2/q9/counters?phase=enabled-1-nonce"], requests)
        self.assertEqual(["http://127.0.0.1:2/q9?phase=enabled-1-nonce"], transitions)
        self.assertEqual({"blocked_request": False, "blocked_execution": False,
                          "allowed_request": True, "allowed_execution": True}, result)

    def test_q4_confirmation_accepts_normal_two_button_dialog_only(self) -> None:
        self.assertEqual(json.loads(MATRIX.read_text())["case_contracts"]["Q4"]["uninstall_affirmative_label"], runner.Q4_CONFIRM_LABEL)
        parsed = runner.parse_q4_confirmation_output("AXButton\tRemove\tRemove this extension\t\tAXPress\nCANCEL\tAXButton\tCancel\tCancel removal\t\tAXPress")
        self.assertEqual("Remove", parsed["affirmative"]["title"])
        self.assertEqual("Cancel", parsed["cancellations"][0]["title"])
        for output in ("", "AXButton\tRemove\t\tAXPress", "AXButton\tRemove\tdesc\t\tAXPress"):
            with self.subTest(output=output), self.assertRaisesRegex(RuntimeError, runner.Q4_BLOCKER):
                runner.parse_q4_confirmation_output(output)

    def test_q4_accessibility_observation_is_closed_and_carries_observed_control_facts(self) -> None:
        expected = {"role": "AXButton", "title": "Disable U1 target", "description": "Disable target extension", "keystroke": "", "action": "AXPress"}
        self.assertEqual(expected, runner.parse_q4_ax_output("AXButton\tDisable U1 target\tDisable target extension\t\tAXPress", "AXPress"))
        for output in ("", "AXButton\tDisable U1 target\t\tAXPress", "AXButton\tWrong\tDescription\t\tAXPress\textra"):
            with self.subTest(output=output), self.assertRaisesRegex(RuntimeError, runner.Q4_BLOCKER):
                runner.parse_q4_ax_output(output, "AXPress")
        script = runner._q4_click_script("button", "Disable U1 target")
        self.assertIn("entire contents", script)
        self.assertIn('attribute "AXRole"', script)
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "target"; target.mkdir()
            scripts = runner.q4_ui_scripts(target)
        self.assertEqual(9, len(scripts))
        self.assertNotEqual(scripts[4], scripts[5])

    def test_q4_ax_parser_enforces_each_closed_action_contract(self) -> None:
        outputs = {
            "AXPress": "AXButton\tLoad unpacked\tLoad extension\t\tAXPress",
            "AXRaise": "AXApplication\tHelium\tHelium browser\t\tAXRaise",
            "AXKeystroke": "AXApplication\tHelium\tHelium browser\tCommand-L;chrome://extensions;Return\tAXKeystroke",
        }
        for action, output in outputs.items():
            with self.subTest(action=action):
                self.assertEqual(action, runner.parse_q4_ax_output(output, action)["action"])
                wrong = next(candidate for candidate in outputs if candidate != action)
                with self.assertRaisesRegex(RuntimeError, runner.Q4_BLOCKER):
                    runner.parse_q4_ax_output(output, wrong)
        with self.assertRaisesRegex(RuntimeError, runner.Q4_BLOCKER):
            runner.parse_q4_ax_output(outputs["AXPress"], "AXShowMenu")

    def test_q4_script_partition_is_exact_and_contract_driven(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "target"; target.mkdir()
            steps = runner._q4_script_steps(target)
        install, buttons = runner._q4_partition_script_steps(steps)
        self.assertEqual(6, len(install)); self.assertEqual(3, len(buttons))
        self.assertEqual(["activate-application", "open-target"], [install[0][0], install[-1][0]])
        self.assertEqual(["disable", "uninstall"], [buttons[0][0], buttons[-1][0]])
        mutations = (steps[:-1], (*steps, steps[-1]), (*steps[:5], steps[6], steps[5], *steps[7:]))
        for mutation in mutations:
            with self.subTest(length=len(mutation)), self.assertRaisesRegex(RuntimeError, runner.Q4_BLOCKER):
                runner._q4_partition_script_steps(mutation)

    def test_q7_trusted_identity_poll_is_bounded_and_uses_primary_session(self) -> None:
        cdp = mock.Mock()
        cdp.call.side_effect = [{"result": {"type": "object", "value": {"title": "", "url": "about:blank"}}}, {"result": {"type": "object", "value": {"title": "Example Domain", "url": "https://example.com/"}}}]
        with mock.patch("run_u1.time.monotonic", side_effect=[1.0, 1.1]), mock.patch("run_u1.time.sleep"):
            value, ready = runner._q7_wait_trusted_identity(cdp, "primary", 2.0)
        self.assertEqual("Example Domain", value["title"]); self.assertEqual(1.1, ready)
        self.assertTrue(all(call.kwargs["session_id"] == "primary" for call in cdp.call.call_args_list))
        timed_out = mock.Mock(); timed_out.call.return_value = {"result": {"type": "object", "value": {"title": "", "url": "about:blank"}}}
        with mock.patch("run_u1.time.monotonic", return_value=3.0), self.assertRaisesRegex(RuntimeError, "readiness timeout"):
            runner._q7_wait_trusted_identity(timed_out, "primary", 2.0)

    def test_q7_observer_records_real_navigation_certificate_and_identity_results(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory); cdp = mock.Mock(targets={"p": cdp_target_info("p")})
            invalid_url = "https://127.0.0.1:24443/"; invalid_identity = {"title": "Privacy error", "url": invalid_url, "body": "Your connection is not private"}
            cdp.bootstrap.return_value = ("p",); cdp.session_for_target.return_value = "s"
            cdp.call.side_effect = [{}, {}, {"result": {"type": "object", "value": {"title": "Example Domain", "url": "https://example.com/"}}}, {"frameId": "f", "errorText": "net::ERR_CERT_AUTHORITY_INVALID"}, {"result": {"type": "object", "value": invalid_identity}}, {}]
            cdp.wait_event.return_value = {"method": "Security.certificateError", "params": {"eventId": 7, "errorType": "net::ERR_CERT_AUTHORITY_INVALID", "requestURL": invalid_url}, "sessionId": "s"}
            def fixture(_root: Path, observer: Callable[[str], object]) -> dict[str, object]: return {"observation": observer(invalid_url)}
            def native(command: list[str]) -> str: Path(command[-1]).write_bytes(b"screen"); return ""
            with mock.patch.object(runner, "run_q7_tls_fixture", side_effect=fixture), mock.patch.object(runner, "_native_command", side_effect=native):
                result = runner.observe_q7_tls(cdp, root, 123.0)
            self.assertEqual(invalid_identity, result["observation"]["page_identity"])
            self.assertEqual(123.0, result["trusted"]["launch_monotonic"])
            self.assertEqual({"url": invalid_url}, cdp.call.call_args_list[3].args[1])
            self.assertFalse(any(call.args[0] == "Page.navigate" and call.args[1].get("url") == "https://example.com/" for call in cdp.call.call_args_list))

    def test_q4_native_contract_uses_only_absolute_bounded_tools_and_controller_launch(self) -> None:
        command = runner.build_q4_browser_command(Path("/Applications/Helium.app"), Path("/p"), 9222, Path("/n"), Path("/controller"))
        self.assertIn("--load-extension=/controller", command)
        self.assertFalse(any("target" in value for value in command))
        self.assertEqual(Path("/usr/bin/osascript"), runner.OSASCRIPT)
        self.assertEqual(Path("/usr/sbin/screencapture"), runner.SCREENCAPTURE)
        self.assertLessEqual(runner.Q4_UI_TIMEOUT, 20)

    def test_fixture_download_response_has_exact_attachment_header(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory); (root / "index.html").write_text("x"); (root / "download.txt").write_bytes(b"Dunton U1 controlled download\n")
            sock = socket.socket(); sock.bind(("127.0.0.1", 0)); sock.listen(); port = sock.getsockname()[1]
            server = runner._fixture_http_server(sock.detach(), root, None); thread = threading.Thread(target=server.serve_forever, daemon=True); thread.start()
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{port}/download.txt") as response:
                    self.assertEqual('attachment; filename="u1-download.txt"', response.headers["Content-Disposition"])
            finally: server.shutdown(); server.server_close(); thread.join()

    def test_q9_fixture_has_separate_resettable_request_counters_and_phase_markers(self) -> None:
        listener = socket.socket(); listener.bind(("127.0.0.1", 0)); listener.listen(4)
        server = runner._fixture_http_server(listener.detach(), HERE / "fixtures/site", None)
        thread = threading.Thread(target=server.serve_forever, daemon=True); thread.start()
        base = f"http://127.0.0.1:{server.server_port}"
        try:
            with urllib.request.urlopen(base + "/q9/reset?phase=enabled-1-a") as response:
                self.assertEqual("enabled-1-a", json.load(response)["phase"])
            with urllib.request.urlopen(base + "/q9?phase=enabled-1-a") as response:
                page = response.read().decode()
            self.assertIn('/blocked.js?phase=enabled-1-a', page)
            self.assertIn('/allowed.js?phase=enabled-1-a', page)
            for script in ("blocked.js", "allowed.js"):
                urllib.request.urlopen(f"{base}/{script}?phase=enabled-1-a").close()
            with urllib.request.urlopen(base + "/q9/counters?phase=enabled-1-a") as response:
                receipt = json.load(response)
            self.assertEqual({"allowed.js": 1, "blocked.js": 1}, receipt["counts"])
            self.assertEqual(["/q9", "/blocked.js", "/allowed.js"], [row["route"] for row in receipt["records"]])
            urllib.request.urlopen(base + "/q9/reset?phase=cleanup-b").close()
            with urllib.request.urlopen(base + "/q9/counters?phase=cleanup-b") as response:
                self.assertEqual({"allowed.js": 0, "blocked.js": 0}, json.load(response)["counts"])
        finally: server.shutdown(); server.server_close(); thread.join(timeout=2)

    def test_q5_observer_requires_click_then_ordered_events_and_removes_file(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory); cdp = mock.Mock(targets={"p": cdp_target_info("p")})
            cdp.bootstrap.return_value = ("p",); cdp.session_for_target.return_value = "s"
            cdp.call.side_effect = [{}]
            events = iter([{"params": {"guid": "g", "url": "http://127.0.0.1/download.txt", "suggestedFilename": "u1-download.txt"}}, {"params": {"guid": "g", "state": "completed"}}])
            def next_event(*_args: object, **_kwargs: object) -> dict[str, object]:
                event = next(events)
                if event["params"].get("state") == "completed": (root / "downloads/u1-download.txt").write_bytes(b"Dunton U1 controlled download\n")
                return event
            cdp.wait_event.side_effect = next_event
            def click() -> dict[str, object]: return {"action": "native-accessibility-click", "selector": "AXLink:download", "observed_at": "2026-08-25T12:00:10Z"}
            def present(path: Path) -> dict[str, object]: path.write_bytes(b"screen"); return {"authority": "native-accessibility-inspected", "selector": "AXDownload:u1-download.txt", "observed_at": "2026-08-25T12:00:20Z"}
            result = runner.observe_q5_download(cdp, root / "downloads", click, present)
            self.assertTrue(result["removed"]); self.assertEqual(30, result["file"]["bytes"])
            self.assertFalse((root / "downloads/u1-download.txt").exists())

    def test_q5_derivation_accepts_sessionless_download_command_and_multi_progress_lifecycle(self) -> None:
        receipt = {
            "schema": "dunton-helium-u1-download/v1",
            "anchor": {"action": "native-accessibility-click", "href": "/download.txt", "download": "u1-download.txt", "selector": "AXLink:download", "observed_at": "2026-08-25T12:00:01Z"},
            "content_disposition": 'attachment; filename="u1-download.txt"',
            "events": [
                {"method": "Browser.downloadWillBegin", "guid": "g", "url": "http://127.0.0.1/download.txt", "suggestedFilename": "u1-download.txt"},
                {"method": "Browser.downloadProgress", "guid": "g", "state": "inProgress"},
                {"method": "Browser.downloadProgress", "guid": "g", "state": "completed"},
            ],
            "presentation": {"authority": "native-accessibility-inspected", "selector": "AXDownload:u1-download.txt", "observed_at": "2026-08-25T12:00:20Z", "screenshot_ref": "/raw/q05/download-ui.png", "screenshot_sha256": "a" * 64},
            "file": {"name": "u1-download.txt", "bytes": 30, "sha256": "d0f57b1b6eaa0137e96b3957ca1177b612412c2bc1abf3134d31c061af254691"},
            "removed": True, "teardown": True, "transcript_ref": "/raw/q05/cdp-transcript.jsonl", "transcript_sha256": "1" * 64,
            "primary_target_id": "p", "primary_session_id": "s",
        }
        messages = [
            ("request", {"id": 2, "method": "Browser.setDownloadBehavior", "params": {"behavior": "allow", "downloadPath": "/tmp/downloads", "eventsEnabled": True}}),
            ("response", {"id": 2, "result": {}}),
            *(("event", {"method": event["method"], "params": {key: value for key, value in event.items() if key != "method"}}) for event in receipt["events"]),
        ]
        transcript = bound_transcript(messages)
        self.assertTrue(derive_u1.derive_q5(receipt, transcript)["browser_completed"])
        for mutate in (
            lambda rows: rows[4]["message"]["params"].update({"guid": "wrong"}),
            lambda rows: rows.append(copy.deepcopy(rows[-1])),
            lambda rows: rows[5]["message"]["params"].update({"state": "queued"}),
            lambda rows: rows[-1]["message"]["params"].update({"state": "canceled"}),
        ):
            changed = copy.deepcopy(transcript); mutate(changed)
            changed = task4_transcript([(row["kind"], row["message"]) for row in changed])
            with self.subTest(mutate=mutate), self.assertRaises(ValueError):
                derive_u1.derive_q5(receipt, changed)

    def test_q5_download_rejects_symlinks_and_cleans_file_after_presentation_failure(self) -> None:
        def cdp_for(output_action: Callable[[], None]) -> mock.Mock:
            cdp = mock.Mock(targets={"p": cdp_target_info("p")})
            cdp.bootstrap.return_value = ("p",); cdp.session_for_target.return_value = "s"; cdp.call.return_value = {}
            events = iter([{"params": {"guid": "g", "url": "http://127.0.0.1/download.txt", "suggestedFilename": "u1-download.txt"}}, {"params": {"guid": "g", "state": "completed"}}])
            def next_event(*_args: object, **_kwargs: object) -> dict[str, object]:
                event = next(events)
                if event["params"].get("state") == "completed": output_action()
                return event
            cdp.wait_event.side_effect = next_event
            return cdp
        click = lambda: {"action": "native-accessibility-click", "selector": "AXLink:download", "observed_at": "2026-08-25T12:00:10Z"}
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory); downloads = root / "downloads"; target = root / "target"; target.write_bytes(b"Dunton U1 controlled download\n")
            with self.assertRaises(RuntimeError):
                runner.observe_q5_download(cdp_for(lambda: (downloads / "u1-download.txt").symlink_to(target)), downloads, click, lambda _path: {})
            self.assertFalse((downloads / "u1-download.txt").exists()); self.assertTrue(target.exists())
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory); downloads = root / "downloads"; output = downloads / "u1-download.txt"
            with self.assertRaisesRegex(RuntimeError, "presentation"):
                runner.observe_q5_download(cdp_for(lambda: output.write_bytes(b"Dunton U1 controlled download\n")), downloads, click, lambda _path: (_ for _ in ()).throw(RuntimeError("presentation failed")))
            self.assertFalse(output.exists())
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory); downloads = root / "downloads"; output = downloads / "u1-download.txt"; replacement = root / "replacement"; replacement.write_bytes(b"replacement")
            def replace_during_presentation(path: Path) -> dict[str, object]:
                output.unlink(); output.symlink_to(replacement); path.write_bytes(b"screen")
                return {"authority": "native-accessibility-inspected", "selector": "AXDownload:u1-download.txt", "observed_at": "2026-08-25T12:00:20Z"}
            with self.assertRaisesRegex(RuntimeError, "identity changed"):
                runner.observe_q5_download(cdp_for(lambda: output.write_bytes(b"Dunton U1 controlled download\n")), downloads, click, replace_during_presentation)
            self.assertFalse(output.exists()); self.assertTrue(replacement.exists())

    def test_q7_tls_fixture_always_removes_private_key_on_observer_failure(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            with self.assertRaisesRegex(RuntimeError, "observer failed"):
                runner.run_q7_tls_fixture(root, lambda _url: (_ for _ in ()).throw(RuntimeError("observer failed")))
            self.assertFalse((root / "tls.key").exists()); self.assertTrue((root / "tls.crt").is_file())
    @staticmethod
    def websocket_frame(payload: bytes, *, opcode: int = 1, final: bool = True,
                        masked: bool = False) -> bytes:
        first = (0x80 if final else 0) | opcode
        marker = 0x80 if masked else 0
        if len(payload) < 126:
            header = bytes((first, marker | len(payload)))
        elif len(payload) <= 0xFFFF:
            header = bytes((first, marker | 126)) + struct.pack("!H", len(payload))
        else:
            header = bytes((first, marker | 127)) + struct.pack("!Q", len(payload))
        if not masked:
            return header + payload
        key = b"mask"
        return header + key + bytes(value ^ key[index % 4] for index, value in enumerate(payload))

    def test_current_pair_requires_exact_tags(self) -> None:
        self.assertIsNone(require_current_pair(
            {"helium": "0.15.7", "helium_macos": "0.15.7.1"},
            "0.15.7",
            "0.15.7.1",
        ))
        with self.assertRaisesRegex(RuntimeError, "^U0 refresh required:"):
            require_current_pair(
                {"helium": "0.15.8", "helium_macos": "0.15.7.1"},
                "0.15.7",
                "0.15.7.1",
            )

    def test_unique_case_resources_reject_missing_and_reuse(self) -> None:
        base = {
            "case": "Q2", "profile": "p1", "browser_port": 18001,
            "browser_process": 1, "fixture_port": 19001,
            "fixture_process": 2, "fixture_state": "s1", "raw_dir": "r1",
        }
        other = {
            "case": "Q3", "profile": "p2", "browser_port": 18002,
            "browser_process": 3, "fixture_port": 19002,
            "fixture_process": 4, "fixture_state": "s2", "raw_dir": "r2",
        }
        self.assertIsNone(ensure_unique_case_resources([base, other]))
        reused = dict(other, case="Q4", profile="p1")
        with self.assertRaisesRegex(ValueError, "^Q4 reuses profile p1$"):
            ensure_unique_case_resources([base, reused])
        missing = dict(other, case="Q5")
        del missing["fixture_process"]
        with self.assertRaisesRegex(ValueError, "^Q5 missing fixture_process$"):
            ensure_unique_case_resources([missing])

    def test_complete_resource_table_is_exact_and_rejects_cross_case_reuse(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            plan = plan_case_resources(Path(directory))
            self.addCleanup(plan.close)
            self.assertEqual(tuple(row["case"] for row in plan.rows),
                             ("Q2", "Q3", "Q4", "Q5", "Q6", "Q7", "Q9", "Q10"))
            self.assertIsNone(validate_case_resource_table(plan.rows))
            self.assertEqual(
                tuple(Path(str(row["raw_dir"])).name for row in plan.rows),
                ("q02", "q03", "q04", "q05", "q06", "q07", "q09", "q10"),
            )
            rows = [dict(row) for row in plan.rows]
            rows[-1]["raw_dir"] = rows[0]["raw_dir"]
            with self.assertRaisesRegex(ValueError, "Q10 reuses raw_dir"):
                validate_case_resource_table(rows)

    def test_invalid_complete_table_prevents_every_launch(self) -> None:
        rows = [{"case": case} for case in ("Q2", "Q3")]
        with mock.patch("run_u1.run_case") as launch:
            with self.assertRaisesRegex(ValueError, "case table must contain exactly"):
                run_cases(rows, Path("/app"), Path("/raw"), "/")
        launch.assert_not_called()

    def test_run_case_rejects_a_row_not_owned_by_the_complete_plan(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            (root / "q0.json").write_text('{"verdict":"GO"}\n', encoding="utf-8")
            plan = plan_case_resources(root)
            self.addCleanup(plan.close)
            with self.assertRaisesRegex(ValueError, "row is not owned"):
                runner.run_case(dict(plan.rows[0]), Path("/Applications/Helium.app"), root, "/", plan=plan)

    def test_exact_fixtures_have_pinned_ids_and_hashes(self) -> None:
        facts = verify_fixtures(HERE / "fixtures")
        self.assertEqual(facts["controller_id"], "egfmphilkdkjoliocegljofkbacfcnnj")
        self.assertEqual(facts["target_id"], "oigbcjjdhkemknikiacjmpiblndlegld")
        self.assertEqual(facts["download_bytes"], 30)
        self.assertEqual(len(facts["files"]), 8)
        for digest in facts["files"].values():
            self.assertRegex(digest, r"^[0-9a-f]{64}$")
        with tempfile.TemporaryDirectory() as directory:
            copied = Path(directory) / "fixtures"
            shutil.copytree(HERE / "fixtures", copied)
            with (copied / "site/index.html").open("a", encoding="utf-8") as stream:
                stream.write("<!-- changed -->")
            with self.assertRaisesRegex(RuntimeError, "fixture content changed"):
                verify_fixtures(copied)

    def test_upgrade_preserves_frame_bytes_after_split_headers(self) -> None:
        frame = self.websocket_frame(b'{"id":1}')
        sock = mock.Mock()
        sock.recv.side_effect = [b"HTTP/1.1 101 Switching", b" Protocols\r\nUpgrade: websocket\r\n\r\n" + frame]
        headers, buffered = read_upgrade_response(sock, 4096)
        self.assertIn(b"101 Switching Protocols", headers)
        self.assertEqual(buffered, frame)

    def test_websocket_handles_fragmentation_control_frames_and_lengths(self) -> None:
        text = json.dumps({"method": "Target.targetCreated", "params": {"value": "x" * 140}}).encode()
        wire = (
            self.websocket_frame(text[:19], final=False)
            + self.websocket_frame(b"ping", opcode=9)
            + self.websocket_frame(text[19:], opcode=0)
        )
        sock = mock.Mock()
        sock.recv.side_effect = [wire[:1], wire[1:5], wire[5:37], wire[37:]]
        transport = WebSocketTransport(sock, max_message_size=1024)
        self.assertEqual(transport.receive_json(1.0)["method"], "Target.targetCreated")
        self.assertTrue(sock.sendall.call_args.args[0].startswith(b"\x8a"))

    def test_websocket_rejects_masked_server_and_oversize_messages(self) -> None:
        masked = mock.Mock()
        masked.recv.side_effect = [self.websocket_frame(b"{}", masked=True)]
        with self.assertRaisesRegex(RuntimeError, "masked server frame"):
            WebSocketTransport(masked).receive_json(1.0)
        large = mock.Mock()
        large.recv.side_effect = [self.websocket_frame(b"x" * 65)]
        with self.assertRaisesRegex(RuntimeError, "message exceeds"):
            WebSocketTransport(large, max_message_size=64).receive_json(1.0)

    def test_cdp_routes_interleaved_events_and_rejects_mismatched_response_ids(self) -> None:
        transport = mock.Mock()
        transport.receive_json.side_effect = [
            {"method": "Target.targetCreated", "params": {"targetInfo": cdp_target_info("t1")}, "sessionId": "s1"},
            {"id": 99, "result": {"wrong": True}},
        ]
        cdp = CDPConnection(transport, overall_timeout=2.0)
        with self.assertRaisesRegex(RuntimeError, "response id mismatch"):
            cdp.call("Target.createTarget", {"url": "about:blank"}, session_id="s1", timeout=1.0)
        self.assertEqual(cdp.events[0]["params"]["targetInfo"]["targetId"], "t1")
        with self.assertRaisesRegex(ValueError, "method is not allowed"):
            cdp.call("Browser.getVersion", {}, timeout=1.0)

    def test_cdp_post_transition_snapshot_reconciles_only_identity_compatible_live_targets(self) -> None:
        primary = {**cdp_target_info("primary", attached=True), "url": "https://example.com/"}
        transport = mock.Mock()
        transport.receive_json.return_value = {
            "id": 1, "result": {"targetInfos": [{**primary, "title": "Example Domain"}]},
        }
        cdp = CDPConnection(transport)
        cdp._bootstrapped = True
        cdp.targets = {"primary": primary}
        cdp.sessions = {"primary": "session-primary"}

        cdp.reconcile_targets(
            "primary", "session-primary", "https://example.com/", timeout=0.1,
        )

        self.assertEqual(cdp.targets["primary"]["title"], "Example Domain")
        self.assertEqual(transport.send_json.call_args.args[0]["method"], "Target.getTargets")
        with self.assertRaisesRegex(RuntimeError, "outside bootstrap or reconciliation"):
            cdp.call("Target.getTargets", {}, timeout=0.1)

    def test_cdp_post_transition_snapshot_rejects_registry_identity_session_and_url_drift(self) -> None:
        base = {**cdp_target_info("primary", attached=True), "url": "https://example.com/"}

        def connection(infos: list[dict[str, object]], *, sessions: dict[str, str] | None = None) -> CDPConnection:
            transport = mock.Mock()
            transport.receive_json.return_value = {"id": 1, "result": {"targetInfos": infos}}
            cdp = CDPConnection(transport); cdp._bootstrapped = True
            cdp.targets = {"primary": copy.deepcopy(base)}
            cdp.sessions = {"primary": "session-primary"} if sessions is None else sessions
            return cdp

        mutations = {
            "stale URL": ([{**base, "url": "https://example.org/"}], None),
            "missing target": ([], None),
            "extra target": ([base, cdp_target_info("extra", attached=True)], None),
            "duplicate target": ([base, copy.deepcopy(base)], None),
            "detached target": ([{**base, "attached": False}], None),
            "type mutation": ([{**base, "type": "service_worker"}], None),
            "identity mutation": ([{**base, "parentId": "parent"}], None),
            "session loss": ([base], {}),
            "session set mismatch": ([base], {"primary": "session-primary", "ghost": "session-ghost"}),
        }
        for name, (infos, sessions) in mutations.items():
            with self.subTest(name=name), self.assertRaises(RuntimeError):
                connection(copy.deepcopy(infos), sessions=sessions).reconcile_targets(
                    "primary", "session-primary", "https://example.com/", timeout=0.1,
                )

    def test_cdp_post_transition_audit_rejects_contradictory_primary_metadata_before_snapshot(self) -> None:
        expected = {**cdp_target_info("primary", attached=True), "url": "https://example.com/"}
        transport = mock.Mock()
        transport.receive_json.side_effect = [
            {"method": "Target.targetInfoChanged", "params": {"targetInfo": {
                **expected, "url": "https://wrong.invalid/",
            }}},
            {"id": 1, "result": {"targetInfos": [expected]}},
        ]
        cdp = CDPConnection(transport); cdp._bootstrapped = True
        cdp.targets = {"primary": copy.deepcopy(expected)}
        cdp.sessions = {"primary": "session-primary"}
        cdp.reconcile_targets("primary", "session-primary", expected["url"], timeout=0.1)
        with self.assertRaisesRegex(RuntimeError, "contradictory Q2 primary target metadata"):
            cdp.audit_transition_settlement(
                "session-primary", "frame-primary", "loader-primary", expected["url"],
                "Navigation", expected, after_sequence=0, commit_sequence=0,
            )

        previous = {**expected, "url": "https://example.org/"}
        transport = mock.Mock()
        transport.receive_json.side_effect = [
            {"method": "Target.targetInfoChanged", "params": {"targetInfo": previous}},
            {"id": 1, "result": {"targetInfos": [expected]}},
        ]
        cdp = CDPConnection(transport); cdp._bootstrapped = True
        cdp.targets = {"primary": copy.deepcopy(previous)}; cdp.sessions = {"primary": "session-primary"}
        cdp.reconcile_targets("primary", "session-primary", expected["url"], timeout=0.1)
        cdp.audit_transition_settlement(
            "session-primary", "frame-primary", "loader-primary", expected["url"],
            "Navigation", previous, after_sequence=0, commit_sequence=1,
        )

        transport = mock.Mock()
        transport.receive_json.side_effect = [
            {"method": "Target.targetInfoChanged", "params": {"targetInfo": previous}},
            {"method": "Target.targetInfoChanged", "params": {"targetInfo": expected}},
            {"id": 1, "result": {"targetInfos": [expected]}},
        ]
        cdp = CDPConnection(transport); cdp._bootstrapped = True
        cdp.targets = {"primary": copy.deepcopy(previous)}; cdp.sessions = {"primary": "session-primary"}
        cdp.reconcile_targets("primary", "session-primary", expected["url"], timeout=0.1)
        with self.assertRaisesRegex(RuntimeError, "contradictory Q2 primary target metadata"):
            cdp.audit_transition_settlement(
                "session-primary", "frame-primary", "loader-primary", expected["url"],
                "Navigation", previous, after_sequence=0, commit_sequence=0,
            )

    def test_cdp_rejects_bool_stale_and_future_response_ids(self) -> None:
        for response_id in (True, 0, 2):
            with self.subTest(response_id=response_id):
                transport = mock.Mock()
                transport.receive_json.return_value = {"id": response_id, "result": {}}
                with self.assertRaisesRegex(RuntimeError, "response id"):
                    CDPConnection(transport).call(
                        "Target.createTarget", {"url": "about:blank"}, timeout=0.1
                    )

    def test_cdp_pending_events_are_bounded_by_count_and_bytes(self) -> None:
        for kwargs, messages in (
            ({"max_pending_events": 1}, [
                {"method": "one"}, {"method": "two"}, {"id": 1, "result": {}}
            ]),
            ({"max_pending_event_bytes": 20}, [
                {"method": "event", "params": {"value": "x" * 40}}, {"id": 1, "result": {}}
            ]),
        ):
            with self.subTest(kwargs=kwargs):
                transport = mock.Mock()
                transport.receive_json.side_effect = messages
                with self.assertRaisesRegex(RuntimeError, "pending CDP events exceed limit"):
                    CDPConnection(transport, **kwargs).call(
                        "Target.createTarget", {"url": "about:blank"}, timeout=0.1
                    )

    def test_cdp_transcript_enforces_validator_record_cap_before_retention(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "transcript.jsonl"; cdp = CDPConnection(mock.Mock(), transcript_path=path)
            for index in range(512):
                cdp._record("event", {"method": "Test.event", "params": {"index": index}})
            with self.assertRaisesRegex(RuntimeError, "transcript record count exceeds limit"):
                cdp._record("event", {"method": "Test.event", "params": {"index": 512}})
            self.assertEqual(512, len(path.read_text().splitlines()))

    def test_websocket_validates_close_payload_and_always_closes_socket(self) -> None:
        invalid = (b"x", struct.pack("!H", 1005), struct.pack("!H", 1000) + b"\xff")
        for payload in invalid:
            with self.subTest(payload=payload):
                sock = mock.Mock()
                sock.recv.return_value = self.websocket_frame(payload, opcode=8)
                with self.assertRaisesRegex(RuntimeError, "WebSocket close"):
                    WebSocketTransport(sock).receive_json(0.1)
        sock = mock.Mock()
        sock.sendall.side_effect = OSError("send failed")
        with self.assertRaisesRegex(OSError, "send failed"):
            WebSocketTransport(sock).close()
        sock.close.assert_called_once_with()

    def test_websocket_close_does_not_mask_active_exception(self) -> None:
        sock = mock.Mock()
        sock.sendall.side_effect = OSError("close send failed")
        try:
            raise ValueError("original")
        except ValueError:
            WebSocketTransport(sock).close()
        sock.close.assert_called_once_with()

    def test_run_cases_iterates_rows_owned_by_copied_plan(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            original = plan_case_resources(Path(directory))
            rows = [dict(row) for row in original.rows]
            original.close()
            owned = runner.CaseResourcePlan([dict(row) for row in rows], {})
            seen: list[object] = []
            with mock.patch("run_u1._reserve_resource_table", return_value=owned), mock.patch(
                "run_u1.run_case", side_effect=lambda row, *_args, plan, **_kwargs: seen.append(row) or {}
            ):
                run_cases(rows, Path("/app"), Path(directory), "/")
            self.assertEqual(seen, list(owned.rows))

    def test_q0_and_cdp_outputs_are_private_under_public_umask(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            prior = os.umask(0o022)
            try:
                with mock.patch("run_u1._perform_q0_checks", return_value={"verdict": "GO"}):
                    run_q0_precheck(root)
                transport = mock.Mock()
                transport.receive_json.side_effect = [
                    {"id": 1, "result": {"targetId": "created"}},
                    {"method": "Target.targetCreated", "params": {"targetInfo": cdp_target_info("created")}},
                ]
                CDPConnection(transport, transcript_path=root / "cdp.jsonl").call(
                    "Target.createTarget", {"url": "about:blank"}, timeout=0.1
                )
            finally:
                os.umask(prior)
            self.assertEqual(stat.S_IMODE((root / "q0.json").stat().st_mode), 0o600)
            self.assertEqual(stat.S_IMODE((root / "cdp.jsonl").stat().st_mode), 0o600)
            target = root / "target"
            target.write_text("do not overwrite")
            (root / "linked.jsonl").symlink_to(target)
            with self.assertRaises(OSError):
                CDPConnection(transport, transcript_path=root / "linked.jsonl").call(
                    "Target.createTarget", {"url": "about:blank"}, timeout=0.1
                )
            self.assertEqual(target.read_text(), "do not overwrite")

    def test_release_fetch_has_fixed_authority_and_no_implicit_proxy_or_redirect(self) -> None:
        response = mock.MagicMock()
        response.__enter__.return_value = response
        response.status = 200
        response.geturl.return_value = "https://api.github.com/repos/imputnet/helium/releases"
        response.headers.get.return_value = "application/json; charset=utf-8"
        response.read.return_value = b'[{"tag_name":"1.2.3","draft":false,"prerelease":false}]'
        opener = mock.Mock()
        opener.open.return_value = response
        with mock.patch("run_u1.urllib.request.build_opener", return_value=opener) as build:
            self.assertEqual(runner.fetch_latest_release("imputnet/helium"), "1.2.3")
        self.assertTrue(any(isinstance(item, urllib.request.ProxyHandler) for item in build.call_args.args))
        self.assertEqual(build.call_args.args[0].proxies, {})
        with self.assertRaisesRegex(ValueError, "repository"):
            runner.fetch_latest_release("imputnet/helium/../evil")

    def test_git_authority_uses_allowlisted_environment_and_exact_https_repository(self) -> None:
        completed = mock.Mock(stdout="a" * 40 + "\trefs/tags/v1\n")
        with mock.patch("run_u1._run_git", return_value=completed) as invoke:
            self.assertEqual(runner._resolve_exact_tag("https://github.com/imputnet/helium.git", "v1"), "a" * 40)
        command = invoke.call_args.args[0]
        self.assertEqual(command[:2], ["ls-remote", "--tags"])
        with self.assertRaisesRegex(ValueError, "repository URL"):
            runner._resolve_exact_tag("https://github.com/imputnet/helium.git@evil.test/x", "v1")
        result = subprocess.CompletedProcess(["/usr/bin/git", "version"], 0, "git version\n", "")
        with mock.patch("run_u1._run_bounded_command", return_value=result) as invoke:
            self.assertIs(runner._run_git(["version"]), result)
        environment = invoke.call_args.kwargs["env"]
        self.assertEqual(environment, runner.GIT_ENV)
        self.assertFalse(set(environment) & {"HTTP_PROXY", "HTTPS_PROXY", "GIT_CONFIG"})
        self.assertEqual(invoke.call_args.args[0][0], "/usr/bin/git")
        self.assertEqual(invoke.call_args.kwargs["maximum"], 1024 * 1024)

    def test_optional_exact_tag_allows_absence_but_requires_the_approved_commit_when_present(self) -> None:
        repository, tag, commit = "https://github.com/imputnet/helium-macos.git", "0.16.2.1", "e03ee6d666be4a82e37d91b431df7bddf615839e"
        absent = subprocess.CompletedProcess([], 0, "", "")
        matching = subprocess.CompletedProcess([], 0, f"{commit}\trefs/tags/{tag}^{{}}\n", "")
        with mock.patch("run_u1._run_git", side_effect=[absent, matching]) as invoke:
            self.assertIsNone(runner._resolve_optional_exact_tag(repository, tag))
            self.assertEqual(commit, runner._resolve_optional_exact_tag(repository, tag))
        self.assertEqual(invoke.call_args_list[0].args[0], ["ls-remote", "--tags", repository, f"refs/tags/{tag}", f"refs/tags/{tag}^{{}}"])
        with mock.patch("run_u1._resolve_optional_exact_tag", return_value=None):
            self.assertIsNone(runner._require_optional_exact_tag_commit(repository, tag, commit))
        with mock.patch("run_u1._resolve_optional_exact_tag", return_value="0" * 40):
            with self.assertRaisesRegex(RuntimeError, "packaging release tag commit mismatch"):
                runner._require_optional_exact_tag_commit(repository, tag, commit)

    def test_q0_commit_tree_resolver_rejects_tree_drift(self) -> None:
        checkout, commit = Path("/canonical/checkout"), "e03ee6d666be4a82e37d91b431df7bddf615839e"
        tree = "143f06008938ed6faba6f039c8e6e1878240025a"
        with mock.patch("run_u1._run_git", return_value=subprocess.CompletedProcess([], 0, tree + "\n", "")) as invoke:
            self.assertEqual(tree, runner._checked_out_commit_tree(checkout, commit))
        self.assertEqual(invoke.call_args.args[0], ["rev-parse", f"{commit}^{{tree}}"])
        with mock.patch("run_u1._run_git", return_value=subprocess.CompletedProcess([], 0, "0" * 40 + "\n", "")):
            with self.assertRaisesRegex(RuntimeError, "candidate tree mismatch"):
                runner._require_checked_out_commit_tree(checkout, commit, tree, "packaging")

    def test_q0_core_checkout_requires_head_and_direct_clean_status(self) -> None:
        checkout, commit = Path("/canonical/checkout/helium-chromium"), "b0cbc001d3798950f1eef654bd0e747c18fd6f43"
        with mock.patch("run_u1._run_git", side_effect=[
            subprocess.CompletedProcess([], 0, commit + "\n", ""),
            subprocess.CompletedProcess([], 0, "", ""),
        ]) as invoke:
            runner._require_clean_checkout_at_commit(checkout, commit, "core")
        self.assertEqual(invoke.call_args_list[0].args[0], ["rev-parse", "HEAD"])
        self.assertEqual(invoke.call_args_list[1].args[0], ["status", "--porcelain=v1", "--untracked-files=all", "--ignore-submodules=none"])
        self.assertTrue(all(call.kwargs["cwd"] == checkout for call in invoke.call_args_list))
        with mock.patch("run_u1._run_git", return_value=subprocess.CompletedProcess([], 0, "0" * 40 + "\n", "")):
            with self.assertRaisesRegex(RuntimeError, "core checkout commit mismatch"):
                runner._require_clean_checkout_at_commit(checkout, commit, "core")
        with mock.patch("run_u1._run_git", side_effect=[
            subprocess.CompletedProcess([], 0, commit + "\n", ""),
            subprocess.CompletedProcess([], 0, " M chromium.cc\n", ""),
        ]):
            with self.assertRaisesRegex(RuntimeError, "core checkout is dirty"):
                runner._require_clean_checkout_at_commit(checkout, commit, "core")

    def test_q0_mismatch_writes_only_compact_no_go_and_stops(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            with mock.patch("run_u1._perform_q0_checks", side_effect=RuntimeError("digest mismatch")):
                result = run_q0_precheck(root)
            self.assertEqual(result["verdict"], "NO-GO")
            self.assertEqual(sorted(path.relative_to(root).as_posix() for path in root.rglob("*")), ["q0.json"])
            self.assertEqual(json.loads((root / "q0.json").read_text())["reason"], "digest mismatch")

    def test_q0_checkout_status_hooks_use_fixed_git_command_and_private_exact_paths(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            clean = subprocess.CompletedProcess([], 0, "", "")
            with mock.patch("run_u1._run_git", return_value=clean) as invoke:
                pre = runner.capture_packaging_checkout_status(Path("/canonical/checkout"), root, "pre")
                post = runner.capture_packaging_checkout_status(Path("/canonical/checkout"), root, "post")
            self.assertEqual((pre, post), (root / "raw/q00/pre-status.txt", root / "raw/q00/post-status.txt"))
            self.assertEqual(invoke.call_args_list[0].args[0], ["status", "--porcelain=v1", "--untracked-files=all"])
            self.assertTrue(all(stat.S_IMODE(path.stat().st_mode) == 0o600 and path.stat().st_size == 0 for path in (pre, post)))
            with self.assertRaisesRegex(ValueError, "phase"):
                runner.capture_packaging_checkout_status(Path("/canonical/checkout"), root, "during")

    def test_q0_rejects_an_exact_tag_commit_mismatch_before_rehash(self) -> None:
        with mock.patch("run_u1.fetch_latest_release", side_effect=["0.15.7", "0.15.7.1"]), mock.patch("run_u1._resolve_exact_tag", return_value="0" * 40):
            with self.assertRaisesRegex(RuntimeError, "exact tag commit mismatch"):
                runner._perform_q0_checks()

    def test_q0_exact_commit_checks_the_contract_version_hint_without_release_api_inference(self) -> None:
        authority = {
            "core": {"kind": "release-tag", "repository": "https://github.com/imputnet/helium.git", "release_tag": "0.16.2", "commit": "b0cbc001d3798950f1eef654bd0e747c18fd6f43", "tree": "507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf", "observed_ref": "refs/tags/0.16.2", "observed_ref_commit": "b0cbc001d3798950f1eef654bd0e747c18fd6f43", "captured_at": "2026-08-29T12:00:00Z", "commit_message": "release: helium 0.16.2"},
            "packaging": {"kind": "exact-commit", "repository": "https://github.com/imputnet/helium-macos.git", "commit": "e03ee6d666be4a82e37d91b431df7bddf615839e", "tree": "143f06008938ed6faba6f039c8e6e1878240025a", "version_hint": "0.16.2.1", "observed_ref": "refs/heads/main", "observed_ref_commit": "e03ee6d666be4a82e37d91b431df7bddf615839e", "captured_at": "2026-08-29T12:00:00Z", "commit_message": "update: helium 0.16.2.1"},
            "packaging_core_gitlink": "b0cbc001d3798950f1eef654bd0e747c18fd6f43",
        }
        with mock.patch("run_u1._bounded_json", side_effect=[{"source_authority": authority}, {}, {}]), \
             mock.patch("run_u1.fetch_latest_release", return_value="0.16.2"), \
             mock.patch("run_u1._resolve_exact_tag", return_value=authority["core"]["commit"]), \
             mock.patch("run_u1._resolve_optional_exact_tag", return_value="0" * 40) as tags:
            with self.assertRaisesRegex(RuntimeError, "packaging release tag commit mismatch"):
                runner._perform_q0_checks()
        self.assertEqual(tags.call_args.args, ("https://github.com/imputnet/helium-macos.git", "0.16.2.1"))

    def test_q0_app_manifest_rehash_detects_same_size_content_change(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            app, manifest = Path(directory) / "Helium.app", Path(directory) / "manifest.jsonl"
            app.mkdir()
            with manifest.open("w", encoding="utf-8") as stream:
                for index in range(329):
                    path = app / f"member-{index:03d}"
                    path.write_bytes(b"a")
                    path.chmod(0o600)
                    stream.write(json.dumps({"bytes": 1, "mode": "0600", "path": path.name,
                                             "sha256": hashlib.sha256(b"a").hexdigest(), "type": "file"}) + "\n")
            self.assertEqual(runner._verify_app_manifest(app, manifest), 329)
            (app / "member-100").write_bytes(b"b")
            with self.assertRaisesRegex(RuntimeError, "U0 app file mismatch"):
                runner._verify_app_manifest(app, manifest)

    def test_browser_command_is_isolated_and_uses_no_shell(self) -> None:
        command = build_browser_command(Path("/Applications/Helium.app"), Path("/tmp/u1 profile"), 18001, Path("/tmp/net log.json"), "http://127.0.0.1:19001/")
        self.assertEqual(command[0], "/Applications/Helium.app/Contents/MacOS/Helium")
        self.assertIn("--use-mock-keychain", command)
        self.assertIn("--user-data-dir=/tmp/u1 profile", command)
        self.assertIn("--remote-debugging-port=18001", command)

    def test_q1_recomputes_strict_nearest_rank_summaries_and_matrix_classification(self) -> None:
        samples = [{"cpu": index, "rss_bytes": index * 1024} for index in range(1, 31)]
        self.assertEqual(
            runner.summarize_q1_samples(samples),
            ({"min": 1, "median": 15.5, "max": 30, "p95": 29},
             {"min": 1024, "median": 15872.0, "max": 30720, "p95": 29696}),
        )
        contract = json.loads(MATRIX.read_text(encoding="utf-8"))["case_contracts"]["Q1"]
        self.assertEqual(runner.classify_q1_destinations(
            ["example.org", "127.0.0.1", "services.helium.imput.net", "updates.invalid"],
            contract,
        ), [
            {"host": "127.0.0.1", "classification": "controlled-fixture", "rationale": "loopback U1 fixture"},
            {"host": "example.org", "classification": "iana-test-site", "rationale": "IANA reserved test site"},
            {"host": "services.helium.imput.net", "classification": "helium-catalogue", "rationale": "inherited Helium bang catalogue"},
            {"host": "updates.invalid", "classification": "observed-other", "rationale": "observed browser traffic; no U1 approval claim"},
        ])
        with self.assertRaisesRegex(ValueError, "strict numbers"):
            runner.summarize_q1_samples([*samples[:-1], {"cpu": True, "rss_bytes": 1}])
        with self.assertRaisesRegex(ValueError, "destination host"):
            runner.classify_q1_destinations(["https://example.com/"], contract)
        with tempfile.TemporaryDirectory() as directory:
            netlog = Path(directory).resolve() / "netlog.json"
            constants = chromium_netlog_constants()
            events = [
                chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN",
                                      params={"url": "https://example.com/path"}),
                chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN",
                                      params={"url": "https://services.helium.imput.net/"}, source_id=-2),
                chromium_netlog_event(constants, "TCP_CONNECT_ATTEMPT", "PHASE_BEGIN",
                                      params={"address": "127.0.0.1:443"}, source_id=-3, source_type_name="SOCKET"),
            ]
            netlog.write_text(json.dumps(chromium_netlog(*events, constants=constants)), encoding="utf-8")
            self.assertEqual(runner.extract_q1_netlog_hosts(netlog),
                             ["127.0.0.1", "example.com", "services.helium.imput.net"])

    def test_authentic_netlog_numeric_string_time_and_optional_params_are_bounded(self) -> None:
        constants = chromium_netlog_constants()
        authentic = chromium_netlog(
            chromium_netlog_event(constants, "UNSELECTED_EVENT_0004", "PHASE_NONE", time_value="613184508"),
            chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN", source_id=-2,
                                  time_value="613184509", params={"url": "https://example.com/"}),
            constants=constants,
        )
        self.assertEqual(derive_u1.netlog_hosts(authentic), ["example.com"])
        for invalid in ("", " 1", "+1", "1.", ".1", "1e3", "nan", "inf"):
            broken = copy.deepcopy(authentic); broken["events"][0]["time"] = invalid
            with self.subTest(time=invalid), self.assertRaisesRegex(ValueError, "netlog event time"):
                derive_u1.netlog_hosts(broken)

    def test_resource_paths_reject_lexical_aliases_before_collision_checks(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            plan = plan_case_resources(Path(directory)); self.addCleanup(plan.close)
            rows = [dict(row) for row in plan.rows]
            rows[1]["profile"] = rows[0]["profile"] + "/../" + Path(str(rows[0]["profile"])).name
            with self.assertRaisesRegex(ValueError, "canonical absolute"):
                runner.validate_case_resource_table(rows)

    def test_q1_writes_exactly_thirty_post_settle_complete_tree_samples_privately(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            raw = Path(directory).resolve() / "raw/q01"
            sleeps: list[float] = []
            sampled: list[int] = []

            def sample(pid: int) -> dict[str, int]:
                sampled.append(pid)
                return {"cpu": len(sampled), "rss_bytes": len(sampled) * 10}

            observations = runner.capture_q1_process_samples(
                4321, raw, sampler=sample, sleeper=sleeps.append
            )
            self.assertEqual(sleeps, [5, *([1] * 29)])
            self.assertEqual(sampled, [4321] * 30)
            self.assertEqual(observations["sample_count"], 30)
            self.assertEqual(observations["process_tree_samples_ref"], str(raw / "process-samples.csv"))
            self.assertEqual(stat.S_IMODE(raw.stat().st_mode), 0o700)
            self.assertEqual(stat.S_IMODE((raw / "process-samples.csv").stat().st_mode), 0o600)
            rows = list(csv.DictReader((raw / "process-samples.csv").read_text(encoding="utf-8").splitlines()))
            self.assertEqual(len(rows), 30)
            self.assertTrue(all(row["after_settle"] == "true" for row in rows))

    def test_q1_artifact_measurements_are_bound_to_exact_329_row_u0_tree(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve(); app = root / "Helium.app"
            executable = app / "Contents/MacOS/Helium"; executable.parent.mkdir(parents=True)
            manifest = root / "app-bundle-manifest.jsonl"; dmg = root / "helium.dmg"
            rows = []
            for index in range(329):
                relative = "Contents/MacOS/Helium" if index == 0 else f"member-{index:03d}"
                path = app / relative; path.parent.mkdir(parents=True, exist_ok=True); path.write_bytes(b"x")
                rows.append({"bytes": 1, "mode": f"{stat.S_IMODE(path.stat().st_mode):04o}", "path": relative,
                             "sha256": hashlib.sha256(b"x").hexdigest(), "type": "file"})
            manifest.write_text("".join(json.dumps(row) + "\n" for row in rows), encoding="utf-8")
            dmg.write_bytes(b"dmg")
            measured = runner.measure_q1_artifacts(app, executable, manifest, dmg)
            self.assertEqual(measured["app_bytes"], 329)
            self.assertEqual(measured["executable_bytes"], 1)
            self.assertEqual(measured["app_tree_bytes"], manifest.stat().st_size)
            self.assertEqual(measured["dmg_bytes"], 3)
            manifest.write_text("".join(json.dumps(row) + "\n" for row in rows[:-1]), encoding="utf-8")
            with self.assertRaisesRegex(RuntimeError, "row count mismatch"):
                runner.measure_q1_artifacts(app, executable, manifest, dmg)

    def test_q2_uses_real_history_and_stable_routed_target_identities(self) -> None:
        fixture_url = "http://127.0.0.1:25102/"
        class SemanticCDP:
            def __init__(self, primary_failure: tuple[str, str] | None = None) -> None:
                self.targets = {"primary": {**cdp_target_info("primary", attached=True), "url": fixture_url}}
                self.sessions = {"primary": "session-primary"}
                self.history = [fixture_url]
                self.current = 0
                self.calls: list[str] = []
                self.recorded: list[tuple[str, dict[str, object]]] = []
                self.pending: list[tuple[int, dict[str, object]]] = []
                self.sequence = 0
                self.transition = 0
                self.entry_ids = [7, 11, 12]
                self.history_reads = 0
                self.unstable_history_ids = False
                self.hidden_history_entry = False
                self.stale_target_url = False
                self.primary_failure = primary_failure

            def _inject_primary_event(self, method: str) -> None:
                if method in {"Target.detachedFromTarget", "Target.targetInfoChanged"}:
                    self.targets["primary"]["attached"] = False; self.sessions.pop("primary")
                elif method == "Target.targetDestroyed":
                    self.targets.pop("primary"); self.sessions.pop("primary")
                else:
                    raise AssertionError(method)

            def bootstrap(self, *, timeout: float) -> tuple[str, ...]:
                return ("primary",)

            def session_for_target(self, target_id: str, *, timeout: float) -> str:
                return self.sessions[target_id]

            def event_sequence_checkpoint(self) -> int:
                return self.sequence

            def reconcile_targets(self, target_id: str, session_id: str, url: str, *, timeout: float) -> None:
                self.calls.append("Target.getTargets")
                if (self.sessions.get(target_id) != session_id
                        or self.targets[target_id]["attached"] is not True
                        or self.targets[target_id]["url"] != url):
                    raise RuntimeError("Q2 primary target URL did not settle")

            def call(self, method: str, params: dict[str, object], *, timeout: float,
                     session_id: str | None = None) -> dict[str, object]:
                self.calls.append(method)
                self.recorded.append((method, dict(params)))
                if method in {"Page.enable", "Page.setLifecycleEventsEnabled"}: return {}
                if method == "Page.navigate":
                    self.history = self.history[:self.current + 1] + [str(params["url"])]
                    self.current += 1; self.transition += 1
                    self._transition(str(params["url"]), f"loader-{self.transition}")
                    return {"frameId": "frame-primary", "loaderId": f"loader-{self.transition}"}
                if method == "Page.getNavigationHistory":
                    self.history_reads += 1
                    ids = [7, 21, 12] if self.unstable_history_ids and self.history_reads > 2 else self.entry_ids
                    entries: list[object] = [
                        {"id": ids[index], "url": url, "userTypedURL": url, "title": url, "transitionType": "typed"}
                        for index, url in enumerate(self.history)
                    ]
                    if self.hidden_history_entry and self.history_reads >= 3: entries.append("hidden")
                    return {"currentIndex": self.current, "entries": entries}
                if method == "Page.navigateToHistoryEntry":
                    self.current = self.entry_ids.index(int(params["entryId"])); self.transition += 1
                    self._transition(self.history[self.current], f"loader-{self.transition}")
                    return {}
                if method == "Page.reload":
                    self.transition += 1; self._transition(self.history[self.current], f"loader-{self.transition}")
                    return {}
                if method == "Target.createTarget":
                    self.targets["created"] = cdp_target_info("created", attached=True)
                    self.sessions["created"] = "session-created"
                    return {"targetId": "created"}
                if method == "Target.closeTarget":
                    if self.primary_failure and self.primary_failure[0] == "close-response":
                        self._inject_primary_event(self.primary_failure[1])
                    if not self.primary_failure or self.primary_failure[0] != "destruction-wait":
                        self.targets.pop(str(params["targetId"])); self.sessions.pop(str(params["targetId"]), None)
                    return {"success": True}
                if method == "Browser.close":
                    if self.primary_failure and self.primary_failure[0] == "browser-close-response":
                        self._inject_primary_event(self.primary_failure[1])
                    return {}
                raise AssertionError(method)

            def _transition(self, url: str, loader: str) -> None:
                if not self.stale_target_url:
                    self.targets["primary"]["url"] = url
                    self.sequence += 1
                    self.pending.append((self.sequence, {"method": "Target.targetInfoChanged", "params": {
                        "targetInfo": {**cdp_target_info("primary", attached=True), "url": url}}}))
                for method, params in (
                    ("Page.frameNavigated", {"frame": {"id": "frame-primary", "loaderId": loader,
                        "url": url, "securityOrigin": url.rstrip("/"), "mimeType": "text/html"},
                        "type": "Navigation"}),
                    ("Page.lifecycleEvent", {"frameId": "frame-primary", "loaderId": loader,
                        "name": "load", "timestamp": float(self.sequence + 2)}),
                ):
                    self.sequence += 1
                    self.pending.append((self.sequence, {"method": method, "params": params,
                                                         "sessionId": "session-primary"}))

            def wait_event_with_sequence(self, method: str, *, timeout: float,
                                         session_id: str | None = None, after_sequence: int = 0,
                                         predicate: Callable[[dict[str, object]], bool] | None = None,
                                         ) -> tuple[int, dict[str, object]]:
                if method == "Target.targetDestroyed" and self.primary_failure and self.primary_failure[0] == "destruction-wait":
                    self._inject_primary_event(self.primary_failure[1])
                    self.targets.pop("created"); self.sessions.pop("created")
                    return self.sequence + 1, {"method": method, "params": {"targetId": "created"}}
                for index, (sequence, event) in enumerate(self.pending):
                    if (sequence > after_sequence and event["method"] == method
                            and event.get("sessionId") == session_id
                            and (predicate is None or predicate(event))):
                        self.pending.pop(index); return sequence, event
                raise TimeoutError(method)

        cdp = SemanticCDP()
        observations = runner.observe_q2(cdp, fixture_url)
        self.assertEqual(observations["initial_active_url"], fixture_url)
        self.assertEqual(observations["history_urls"], [fixture_url, "https://example.com/", "https://example.org/"])
        self.assertEqual((observations["initial_page_target_count"], observations["peak_page_target_count"], observations["final_page_target_count"]), (1, 2, 1))
        self.assertEqual(observations["created_target_id"], observations["closed_target_id"])
        self.assertEqual(cdp.calls, ["Page.enable", "Page.setLifecycleEventsEnabled", "Page.getNavigationHistory", "Page.navigate", "Target.getTargets",
                                    "Page.navigate", "Target.getTargets", "Page.getNavigationHistory",
                                    "Page.navigateToHistoryEntry", "Target.getTargets", "Page.getNavigationHistory",
                                    "Page.navigateToHistoryEntry", "Target.getTargets", "Page.getNavigationHistory", "Page.reload", "Target.getTargets", "Page.getNavigationHistory",
                                    "Target.createTarget", "Target.closeTarget", "Browser.close"])
        exercised_ids = [params["entryId"] for method, params in getattr(cdp, "recorded", [])
                         if method == "Page.navigateToHistoryEntry"]
        self.assertEqual(exercised_ids, [11, 12])

        duplicate = SemanticCDP(); duplicate.entry_ids = [7, 7, 12]
        with self.assertRaises((RuntimeError, TimeoutError)): runner.observe_q2(duplicate, fixture_url)
        self.assertNotIn("Page.navigateToHistoryEntry", duplicate.calls)

        unstable = SemanticCDP(); unstable.unstable_history_ids = True
        with self.assertRaisesRegex(RuntimeError, "navigation history"):
            runner.observe_q2(unstable, fixture_url)

        hidden = SemanticCDP(); hidden.hidden_history_entry = True
        with self.assertRaisesRegex(RuntimeError, "navigation history"):
            runner.observe_q2(hidden, fixture_url)
        self.assertNotIn("Page.reload", hidden.calls)

        stale_target = SemanticCDP(); stale_target.stale_target_url = True
        with self.assertRaisesRegex(RuntimeError, "primary target URL"):
            runner.observe_q2(stale_target, fixture_url)

        for failure in (("close-response", "Target.detachedFromTarget"),
                        ("destruction-wait", "Target.targetInfoChanged"),
                        ("browser-close-response", "Target.targetDestroyed")):
            with self.subTest(primary_failure=failure):
                failed = SemanticCDP(failure)
                transport = mock.Mock()
                with (mock.patch.object(runner, "connect_browser_websocket", return_value=transport),
                      mock.patch.object(runner, "CDPConnection", return_value=failed),
                      self.assertRaisesRegex(RuntimeError, "Q2 primary target/session mapping was lost")):
                    runner.observe_case("Q2", 9222, Path("/private/tmp/u1-q2-primary-loss"),
                                        fixture_url=fixture_url)
                transport.close.assert_called_once_with()
                self.assertNotIn("Target.attachToTarget", failed.calls)
                self.assertEqual(failed.calls.count("Target.closeTarget"), 1)
                self.assertLessEqual(failed.calls.count("Browser.close"), 1)

    def test_q2_waits_for_correlated_commit_and_lifecycle_before_next_command(self) -> None:
        fixture_url = "http://127.0.0.1:25102/"
        class Run06CDP:
            def __init__(self) -> None:
                self.targets = {"primary": {**cdp_target_info("primary", attached=True), "url": fixture_url}}
                self.sessions = {"primary": "session-primary"}
                self.calls: list[str] = []
                self.pending: list[tuple[int, dict[str, object]]] = []
                self.sequence = 0
                self.current = 0
                self.history = [fixture_url]
                self.committed_loader: str | None = None
                self.transition = 0
                self.selected_sequences: list[int] = []
                self._transition_events("https://example.com/", "loader-1", update_target=False)
                self.precommand_event_ceiling = self.sequence

            def bootstrap(self, *, timeout: float) -> tuple[str, ...]:
                return ("primary",)

            def session_for_target(self, target_id: str, *, timeout: float) -> str:
                return self.sessions[target_id]

            def assert_target_session(self, target_id: str, session_id: str) -> None:
                if self.sessions.get(target_id) != session_id or self.targets[target_id]["attached"] is not True:
                    raise RuntimeError("lost primary target/session")

            def event_sequence_checkpoint(self) -> int:
                return self.sequence

            def _event(self, method: str, params: dict[str, object], *, routed: bool = True) -> None:
                self.sequence += 1
                event = {"method": method, "params": params}
                if routed: event["sessionId"] = "session-primary"
                self.pending.append((self.sequence, event))

            def _transition_events(self, url: str, loader: str, *, update_target: bool = True,
                                   bfcache: bool = False) -> None:
                if update_target:
                    self.targets["primary"]["url"] = url
                    self._event("Target.targetInfoChanged", {"targetInfo": {
                        **cdp_target_info("primary", attached=True), "url": url}}, routed=False)
                self._event("Page.lifecycleEvent", {"frameId": "frame-primary", "loaderId": "stale-loader",
                                                     "name": "load", "timestamp": float(self.sequence + 1)})
                self._event("Page.frameNavigated", {"frame": {"id": "frame-primary", "loaderId": loader,
                    "url": url, "securityOrigin": url.rstrip("/"),
                    "securityOriginDetails": {"isLocalhost": False}, "mimeType": "text/html"},
                    "type": "BackForwardCacheRestore" if bfcache else "Navigation"})
                if not bfcache:
                    self._event("Page.lifecycleEvent", {"frameId": "frame-primary", "loaderId": loader,
                                                         "name": "load", "timestamp": float(self.sequence + 1)})

            def reconcile_targets(self, target_id: str, session_id: str, url: str, *, timeout: float) -> None:
                self.calls.append("Target.getTargets")
                self.assert_target_session(target_id, session_id)
                if self.targets[target_id]["url"] != url:
                    raise RuntimeError("snapshot URL")
                self.committed_loader = f"loader-{self.transition}"

            def call_page(self, target_id: str, session_id: str, method: str,
                          params: dict[str, object], *, timeout: float) -> dict[str, object]:
                self.assert_target_session(target_id, session_id)
                return self.call(method, params, timeout=timeout, session_id=session_id)

            def call(self, method: str, params: dict[str, object], *, timeout: float,
                     session_id: str | None = None) -> dict[str, object]:
                if method.startswith("Page.") and method not in {"Page.enable", "Page.setLifecycleEventsEnabled"}:
                    if self.transition and self.committed_loader != f"loader-{self.transition}":
                        raise AssertionError(f"{method} issued before loader-{self.transition} settled")
                self.calls.append(method)
                if method in {"Page.enable", "Page.setLifecycleEventsEnabled"}: return {}
                if method == "Page.navigate":
                    self.transition += 1; self.current = self.transition
                    self.history.append(str(params["url"]))
                    loader = f"loader-{self.transition}"
                    if self.transition == 1:
                        self._event("Page.loadEventFired", {"timestamp": 0.5})
                    self._transition_events(str(params["url"]), loader)
                    return {"frameId": "frame-primary", "loaderId": loader}
                if method == "Page.getNavigationHistory":
                    return {"currentIndex": self.current, "entries": [
                        {"id": index + 10, "url": url, "userTypedURL": url, "title": url,
                         "transitionType": "typed"} for index, url in enumerate(self.history)]}
                if method == "Page.navigateToHistoryEntry":
                    self.transition += 1; self.current = int(params["entryId"]) - 10
                    self._transition_events(self.history[self.current], f"loader-{self.transition}", bfcache=True)
                    return {}
                if method == "Page.reload":
                    self.transition += 1
                    self._transition_events(self.history[self.current], f"loader-{self.transition}")
                    return {}
                if method == "Target.createTarget":
                    self.targets["created"] = cdp_target_info("created", attached=True)
                    self.sessions["created"] = "session-created"
                    return {"targetId": "created"}
                if method == "Target.closeTarget":
                    self.targets.pop(str(params["targetId"])); self.sessions.pop(str(params["targetId"])); return {"success": True}
                if method == "Browser.close": return {}
                raise AssertionError(method)

            def wait_event(self, method: str, *, timeout: float,
                           session_id: str | None = None) -> dict[str, object]:
                for index, (_, event) in enumerate(self.pending):
                    if event["method"] == method and event.get("sessionId") == session_id:
                        return self.pending.pop(index)[1]
                raise TimeoutError(method)

            def wait_event_with_sequence(self, method: str, *, timeout: float,
                                         session_id: str | None = None,
                                         after_sequence: int = 0,
                                         predicate: Callable[[dict[str, object]], bool] | None = None,
                                         ) -> tuple[int, dict[str, object]]:
                for index, (sequence, event) in enumerate(self.pending):
                    if (sequence > after_sequence and event["method"] == method
                            and event.get("sessionId") == session_id
                            and (predicate is None or predicate(event))):
                        self.pending.pop(index)
                        if method == "Page.lifecycleEvent":
                            self.committed_loader = str(event["params"]["loaderId"])
                        self.selected_sequences.append(sequence)
                        return sequence, event
                raise TimeoutError(method)

        cdp = Run06CDP()
        observations = runner.observe_q2(cdp, fixture_url)
        self.assertEqual(observations["final_active_url"], "https://example.org/")
        self.assertEqual(cdp.committed_loader, "loader-5")
        self.assertTrue(cdp.selected_sequences)
        self.assertGreater(min(cdp.selected_sequences), cdp.precommand_event_ceiling)
        self.assertEqual(cdp.calls[:6], ["Page.enable", "Page.setLifecycleEventsEnabled",
                                        "Page.getNavigationHistory", "Page.navigate", "Target.getTargets", "Page.navigate"])
        back = cdp.calls.index("Page.navigateToHistoryEntry")
        self.assertEqual(cdp.calls[back:back + 4], ["Page.navigateToHistoryEntry", "Target.getTargets",
                                                   "Page.getNavigationHistory", "Page.navigateToHistoryEntry"])
        self.assertNotIn("Target.attachToTarget", cdp.calls)

    def test_q2_bfcache_history_commit_settles_without_load_then_reconciles_snapshot(self) -> None:
        expected_url = "https://example.com/"
        class BFCacheCDP:
            def __init__(self) -> None:
                self.targets = {"primary": {**cdp_target_info("primary", attached=True), "url": expected_url}}
                self.sessions = {"primary": "session-primary"}
                self.reconciled: list[str] = []

            def assert_target_session(self, target_id: str, session_id: str) -> None:
                if self.sessions.get(target_id) != session_id:
                    raise RuntimeError("lost session")

            def wait_event_with_sequence(self, method: str, **kwargs: object) -> tuple[int, dict[str, object]]:
                if method != "Page.frameNavigated":
                    raise TimeoutError(method)
                event = {"method": method, "sessionId": "session-primary", "params": {
                    "type": "BackForwardCacheRestore", "frame": {
                        "id": "frame-primary", "loaderId": "loader-bfcache", "url": expected_url,
                    },
                }}
                predicate = kwargs.get("predicate")
                if not callable(predicate) or not predicate(event):
                    raise TimeoutError(method)
                return 9, event

            def reconcile_targets(self, target_id: str, session_id: str, url: str, *, timeout: float) -> None:
                self.assert_target_session(target_id, session_id)
                if url != expected_url:
                    raise RuntimeError("wrong snapshot URL")
                self.reconciled.append(url)

        cdp = BFCacheCDP()
        loader = runner._q2_settle_new_loader(
            cdp, "primary", "session-primary", "frame-primary", "loader-before",
            expected_url, dict(cdp.targets["primary"]), after_sequence=3, transition_kind="history",
        )
        self.assertEqual(loader, "loader-bfcache")
        self.assertEqual(cdp.reconciled, [expected_url])

        with self.assertRaisesRegex(RuntimeError, "BFCache restore is invalid"):
            runner._q2_settle_new_loader(
                BFCacheCDP(), "primary", "session-primary", "frame-primary", "loader-before",
                expected_url, {**cdp_target_info("primary", attached=True), "url": expected_url},
                after_sequence=3, transition_kind="reload",
            )
        with self.assertRaisesRegex(RuntimeError, "BFCache restore is invalid"):
            runner._q2_settle(
                BFCacheCDP(), "primary", "session-primary", "frame-primary", "loader-bfcache",
                expected_url, {**cdp_target_info("primary", attached=True), "url": expected_url},
                after_sequence=3,
            )

    def test_q2_rejects_noncanonical_or_mismatched_startup_fixture_urls(self) -> None:
        cdp = mock.Mock()
        for url in ("https://127.0.0.1:25102/", "http://localhost:25102/",
                    "http://127.0.0.1/", "http://127.0.0.1:25102/path",
                    "http://127.0.0.1:25102/?query=1", "http://127.0.0.1:25102/#fragment"):
            with self.subTest(url=url), self.assertRaisesRegex(RuntimeError, "startup fixture URL"):
                runner.observe_q2(cdp, url)
        cdp.bootstrap.return_value = ("primary",)
        cdp.targets = {"primary": {**cdp_target_info("primary", attached=True),
                                    "url": "http://127.0.0.1:25102/"}}
        cdp.sessions = {"primary": "session-primary"}
        with self.assertRaisesRegex(RuntimeError, "startup target URL"):
            runner.observe_q2(cdp, "http://127.0.0.1:25103/")

    def test_q3_exact_profiles_persist_a_without_leaking_to_b_and_preflight_every_resource(self) -> None:
        root = Path("/private/tmp/u1-q3").resolve()
        launches = [
            {"launch": "A1", "profile": str(root / "profile-a"), "browser_port": 22001,
             "fixture_port": 23001, "fixture_state": str(root / "state-a1")},
            {"launch": "A2", "profile": str(root / "profile-a"), "browser_port": 22002,
             "fixture_port": 23002, "fixture_state": str(root / "state-a2")},
            {"launch": "B1", "profile": str(root / "profile-b"), "browser_port": 22003,
             "fixture_port": 23003, "fixture_state": str(root / "state-b1")},
        ]
        storage: dict[str, str] = {}
        next_pid = iter((5101, 5102, 5103))

        def launch(row: dict[str, object], expression: str, expected: str | None) -> dict[str, object]:
            profile = str(row["profile"])
            if "setItem" in expression:
                storage[profile] = "A"; value: object = "A"
            else:
                value = storage.get(profile)
            self.assertEqual(value, expected)
            return {"pid": next(next_pid), "port": row["browser_port"],
                    "fixture_state_ref": row["fixture_state"], "value": value,
                    "cleanup": {"process_absent": True, "group_absent": True,
                                "listener_absent": True, "fixture_absent": True}}

        observations = runner.observe_q3(launches, launch)
        self.assertEqual(observations["a_launch_1_write"], "A")
        self.assertEqual(observations["a_launch_2_read"], "A")
        self.assertIsNone(observations["b_launch_read"])
        self.assertEqual(len(set(observations["process_ids"])), 3)
        malformed = [dict(row) for row in launches]; malformed[2]["browser_port"] = 22002
        invoked: list[object] = []
        with self.assertRaisesRegex(ValueError, "Q3 reuses browser_port"):
            runner.observe_q3(malformed, lambda *_args: invoked.append(True) or {})
        self.assertEqual(invoked, [])

    def test_q3_runtime_evaluate_accepts_only_structured_string_or_null_results(self) -> None:
        fixture_url = runner.Q3_STORAGE_ORIGIN
        missing_autoattach = mock.Mock(targets={"page": cdp_target_info("page", url=fixture_url)})
        missing_autoattach.bootstrap.return_value = ("page",); missing_autoattach.sessions = {}
        with self.assertRaisesRegex(RuntimeError, "Q3 automatic page session"):
            runner.evaluate_q3_launch(missing_autoattach, "A1", runner.Q3_EXPRESSIONS[0], fixture_url, "A")
        missing_autoattach.call.assert_not_called()
        cdp = mock.Mock(targets={"page": cdp_target_info("page", url=fixture_url, attached=True)})
        cdp.bootstrap.return_value = ("page",)
        cdp.sessions = {"page": "session"}
        cdp.call.side_effect = [
            {}, {}, {"frameId": "frame", "loaderId": "loader"}, {"result": {"type": "string", "value": "A"}}, {},
        ]
        cdp.event_sequence_checkpoint.return_value = 10
        cdp.wait_event_with_sequence.side_effect = [(11, {"method": "Page.frameNavigated", "params": {"frame": {"id": "frame", "loaderId": "loader", "url": fixture_url}, "type": "Navigation"}, "sessionId": "session"}), (12, {"method": "Page.lifecycleEvent", "params": {"frameId": "frame", "loaderId": "loader", "name": "load", "timestamp": 1.0}, "sessionId": "session"})]
        self.assertEqual(runner.evaluate_q3_launch(cdp, "A1", runner.Q3_EXPRESSIONS[0], fixture_url, "A"), "A")
        self.assertEqual([call.args[0] for call in cdp.call.call_args_list], ["Page.enable", "Page.setLifecycleEventsEnabled", "Page.navigate", "Runtime.evaluate", "Browser.close"])
        a2 = mock.Mock(targets={"page": cdp_target_info("page", url=fixture_url, attached=True)})
        a2.bootstrap.return_value = ("page",); a2.sessions = {"page": "session"}
        a2.call.side_effect = [{}, {}, {"frameId": "frame", "loaderId": "loader"}, {"result": {"type": "string", "value": "A"}}, {}]
        a2.event_sequence_checkpoint.return_value = 10; a2.wait_event_with_sequence.side_effect = [(11, {"method": "Page.frameNavigated", "params": {"frame": {"id": "frame", "loaderId": "loader", "url": fixture_url}, "type": "Navigation"}, "sessionId": "session"}), (12, {"method": "Page.lifecycleEvent", "params": {"frameId": "frame", "loaderId": "loader", "name": "load", "timestamp": 1.0}, "sessionId": "session"})]
        self.assertEqual(runner.evaluate_q3_launch(a2, "A2", runner.Q3_EXPRESSIONS[1], fixture_url, "A"), "A")
        null = mock.Mock(targets={"page": cdp_target_info("page", url=fixture_url, attached=True)})
        null.bootstrap.return_value = ("page",); null.sessions = {"page": "session"}
        null.call.side_effect = [{}, {}, {"frameId": "frame", "loaderId": "loader"}, {"result": {"type": "object", "subtype": "null", "value": None}}, {}]
        null.event_sequence_checkpoint.return_value = 10; null.wait_event_with_sequence.side_effect = [(11, {"method": "Page.frameNavigated", "params": {"frame": {"id": "frame", "loaderId": "loader", "url": fixture_url}, "type": "Navigation"}, "sessionId": "session"}), (12, {"method": "Page.lifecycleEvent", "params": {"frameId": "frame", "loaderId": "loader", "name": "load", "timestamp": 1.0}, "sessionId": "session"})]
        self.assertIsNone(runner.evaluate_q3_launch(null, "B1", runner.Q3_EXPRESSIONS[2], fixture_url, None))
        malformed = mock.Mock(targets={"page": cdp_target_info("page", url=fixture_url, attached=True)})
        malformed.bootstrap.return_value = ("page",)
        malformed.sessions = {"page": "session"}
        malformed.call.side_effect = [{}, {}, {"frameId": "frame", "loaderId": "loader"}, {"result": {"type": "boolean", "value": True}}]
        malformed.event_sequence_checkpoint.return_value = 10; malformed.wait_event_with_sequence.side_effect = [(11, {"method": "Page.frameNavigated", "params": {"frame": {"id": "frame", "loaderId": "loader", "url": fixture_url}, "type": "Navigation"}, "sessionId": "session"}), (12, {"method": "Page.lifecycleEvent", "params": {"frameId": "frame", "loaderId": "loader", "name": "load", "timestamp": 1.0}, "sessionId": "session"})]
        with self.assertRaisesRegex(RuntimeError, "Q3 Runtime.evaluate"):
            runner.evaluate_q3_launch(malformed, "B1", runner.Q3_EXPRESSIONS[2], fixture_url, None)

    def test_q3_requires_a_loaded_committed_canonical_fixture_before_evaluation(self) -> None:
        fixture_url = runner.Q3_STORAGE_ORIGIN
        unexpected = mock.Mock()
        with self.assertRaisesRegex(RuntimeError, "Q3 expression"):
            runner.evaluate_q3_launch(unexpected, "A1", "document.title", fixture_url, "A")
        unexpected.bootstrap.assert_not_called()
        wrong = mock.Mock(targets={"page": cdp_target_info("page", url="https://example.org/")})
        wrong.bootstrap.return_value = ("page",)
        with self.assertRaisesRegex(RuntimeError, "Q3 stable origin target"):
            runner.evaluate_q3_launch(wrong, "A1", runner.Q3_EXPRESSIONS[0], fixture_url, "A")
        wrong.call.assert_not_called()
        unloaded = mock.Mock(targets={"page": cdp_target_info("page", url=fixture_url, attached=True)})
        unloaded.bootstrap.return_value = ("page",); unloaded.sessions = {"page": "session"}
        unloaded.call.side_effect = [{}, {}, {"frameId": "frame", "loaderId": "loader"}]
        unloaded.event_sequence_checkpoint.return_value = 10; unloaded.wait_event_with_sequence.side_effect = TimeoutError("not loaded")
        with self.assertRaisesRegex(RuntimeError, "Q3 stable origin document"):
            runner.evaluate_q3_launch(unloaded, "A1", runner.Q3_EXPRESSIONS[0], fixture_url, "A")
        self.assertNotIn("Runtime.evaluate", [call.args[0] for call in unloaded.call.call_args_list])

    def test_q3_result_decoder_accepts_only_pinned_remote_object_containers(self) -> None:
        self.assertEqual(derive_u1.decode_q3_result_container({"result": {"type": "string", "value": "A"}}, "A"), "A")
        self.assertIsNone(derive_u1.decode_q3_result_container({"result": {"type": "object", "subtype": "null", "value": None}}, None))
        for result in (
            {"result": {"type": "string", "value": "A", "description": "extra"}},
            {"result": {"type": "object", "subtype": "null"}},
            {"result": {"type": "object", "subtype": "null", "value": None, "objectId": "1"}},
            {"result": {"type": "boolean", "value": True}},
            {"result": {"type": "string", "value": "B"}},
            {"exceptionDetails": {"text": "SecurityError"}, "result": {"type": "string", "value": "A"}},
        ):
            with self.subTest(result=result):
                with self.assertRaises(ValueError):
                    derive_u1.decode_q3_result_container(result, "A")

    def test_q3_adapter_consumes_three_preallocated_owned_rows_and_preflights_before_launch(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            plan = plan_case_resources(root); self.addCleanup(plan.close)
            q3 = next(row for row in plan.rows if row["case"] == "Q3")
            occupied_ports = {int(row[key]) for row in plan.rows for key in ("browser_port", "fixture_port")}
            launch_ports = {int(row[key]) for row in plan.q3_launches for key in ("browser_port", "fixture_port")}
            self.assertEqual(len(plan.q3_launches), 3)
            self.assertFalse(occupied_ports & launch_ports)
            seen: list[str] = []

            def owned(row: dict[str, object], *_args: object, expression: str, **_kwargs: object) -> dict[str, object]:
                seen.append(str(row["launch"])); index = len(seen)
                return {"pid": 6000 + index, "port": row["browser_port"],
                        "fixture_state_ref": row["fixture_state"],
                        "value": "A" if row["launch"] in {"A1", "A2"} else None,
                        "cleanup": {"process_absent": True, "group_absent": True,
                                    "listener_absent": True, "fixture_absent": True}}

            derived_q3 = {"profile_a_path": plan.q3_launches[0]["profile"], "profile_b_path": plan.q3_launches[2]["profile"],
                          "a_launch_1_write": "A", "a_launch_2_read": "A", "b_launch_read": None,
                          "process_ids": [6001, 6002, 6003], "ports": [row["browser_port"] for row in plan.q3_launches],
                          "fixture_state_refs": [row["fixture_state"] for row in plan.q3_launches], "teardown_facts": [True, True, True]}
            receipt_rows = [{"launch": row["launch"], "profile_path": row["profile"], "raw_dir": row["raw_dir"],
                             "fixture_state_ref": row["fixture_state"], "browser_pid": 6001 + index,
                             "browser_process_group": 6101 + index, "browser_port": row["browser_port"],
                             "fixture_pid": 6201 + index, "fixture_process_group": 6301 + index,
                             "fixture_port": row["fixture_port"],
                             "transcript_ref": str(Path(row["raw_dir"]) / "cdp.jsonl")}
                            for index, row in enumerate(plan.q3_launches)]
            with mock.patch("run_u1._run_q3_owned_launch", side_effect=owned), mock.patch(
                "run_u1._bounded_json", side_effect=receipt_rows
            ), mock.patch("run_u1._read_cdp_rows", return_value=[]), mock.patch(
                "run_u1.derive_u1.derive_q3", return_value=derived_q3
            ):
                result = runner.run_q3_case(q3, Path("/app"), root, "/", plan)
            self.assertEqual(seen, ["A1", "A2", "B1"])
            self.assertEqual(result["teardown_facts"], [True, True, True])
            invalid = [dict(row) for row in plan.q3_launches]
            invalid[2]["fixture_state"] = invalid[1]["fixture_state"]
            broken = runner.CaseResourcePlan([dict(row) for row in plan.rows], {}, invalid)
            invoked: list[object] = []
            with mock.patch("run_u1._run_q3_owned_launch", side_effect=lambda *_a, **_k: invoked.append(True)):
                with self.assertRaisesRegex(ValueError, "Q3 reuses fixture_state"):
                    runner.run_q3_case(broken.rows[1], Path("/app"), root, "/", broken)
            self.assertEqual(invoked, [])

    def test_q1_adapter_uses_preplanned_owned_resource_and_compact_builder_recomputes_verdict(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve(); (root / "q0.json").write_text('{"verdict":"GO"}\n')
            plan = plan_case_resources(root); self.addCleanup(plan.close)
            q1 = plan.q1_resource
            all_other_ports = {int(row[key]) for row in (*plan.rows, *plan.q3_launches)
                               for key in ("browser_port", "fixture_port") if key in row}
            self.assertNotIn(q1["browser_port"], all_other_ports)
            raw = root / "raw/q01"; raw.mkdir(parents=True)
            samples = raw / "process-samples.csv"
            with samples.open("w", newline="") as stream:
                writer = csv.DictWriter(stream, fieldnames=["sample_index", "after_settle", "cpu", "rss_bytes"]); writer.writeheader()
                for index in range(1, 31): writer.writerow({"sample_index": index, "after_settle": "true", "cpu": index, "rss_bytes": index * 10})
            constants = chromium_netlog_constants()
            netlog_document = chromium_netlog(chromium_netlog_event(
                constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN", params={"url": "https://example.com/"},
            ), constants=constants)
            netlog = raw / "netlog.json"; netlog.write_text(json.dumps(netlog_document))
            observations = {"app_bytes": 329, "executable_bytes": 1, "app_tree_bytes": 10, "dmg_bytes": 3,
                            "launch_to_cdp_ms": 10.0, "launch_to_first_https_ms": 20.0, "settle_seconds": 5,
                            "sample_interval_seconds": 1, "sample_count": 30,
                            "process_tree_samples_ref": str(samples), "cpu": {"min": 1.0, "median": 15.5, "max": 30.0, "p95": 29.0},
                            "rss_bytes": {"min": 10.0, "median": 155.0, "max": 300.0, "p95": 290.0},
                            "netlog_ref": str(netlog), "network_destinations": [{"host": "example.com", "classification": "iana-test-site", "rationale": "IANA reserved test site"}]}
            binding = {key: observations[key] for key in ("app_bytes", "executable_bytes", "app_tree_bytes", "dmg_bytes")}
            binding.update({"app_sha256": "a" * 64, "executable_sha256": "a" * 64,
                            "app_tree_sha256": "b" * 64, "dmg_sha256": "c" * 64})
            (raw / "measurements.json").write_text(json.dumps({"schema": "dunton-helium-u1-measurement/v1",
                "started_at": "2026-08-25T10:00:00Z", "cdp_ready_at": "2026-08-25T10:00:00.010Z",
                "https_ready_at": "2026-08-25T10:00:00.020Z", "launch_to_cdp_ms": 10.0,
                "launch_to_first_https_ms": 20.0, "settle_seconds": 5,
                "sample_interval_seconds": 1, "sample_count": 30, "artifact_binding": binding,
                "lifecycle": {"case": "Q1", "started_at": "2026-08-25T10:00:00Z",
                    "browser_exited_at": "2026-08-25T10:00:31Z", "cleanup_finished_at": "2026-08-25T10:00:32Z",
                    "finished_at": "2026-08-25T10:00:32Z", "profile_path": q1["profile"], "raw_dir": str(raw),
                    "fixture_state_ref": q1["fixture_state"],
                    "browser_pid": 7001, "browser_process_group": 7001, "browser_port": q1["browser_port"],
                    "fixture_pid": 7002, "fixture_process_group": 7002, "fixture_port": q1["fixture_port"],
                    "natural_exit": True, "browser_process_absent": True, "browser_group_absent": True,
                    "fixture_process_absent": True, "fixture_group_absent": True, "browser_listener_absent": True,
                    "fixture_listener_absent": True, "profile_removed": True, "fixture_state_removed": True}}))
            cleanup = {"profile_path": q1["profile"], "process_id": 7001, "port": q1["browser_port"],
                       "evidence_dir": str(raw), "profile_removed": True, "fixture_state_removed": True,
                       "process_absent": True, "listener_absent": True, "evidence_preserved": True}
            with mock.patch("run_u1._run_q1_owned_measurement", return_value=(observations, cleanup)) as measure:
                result = runner.run_q1_case(Path("/app"), root, plan)
            measure.assert_called_once()
            self.assertEqual(result["verdict"], "PASS")
            self.assertEqual([Path(ref["absolute_path"]).name for ref in result["raw_refs"]], ["measurements.json", "netlog.json", "process-samples.csv"])
            bad = copy.deepcopy(observations); bad["cpu"]["p95"] = 30
            self.assertEqual(runner.build_q123_case_result("Q1", bad, cleanup, root)["verdict"], "FAIL")
            bad = copy.deepcopy(observations); bad["network_destinations"][0]["classification"] = "observed-other"
            self.assertEqual(runner.build_q123_case_result("Q1", bad, cleanup, root)["verdict"], "FAIL")

    def test_q2_q3_compact_builders_fail_closed_on_extra_or_claimed_boolean_fields(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve(); (root / "raw/q02").mkdir(parents=True); (root / "raw/q03").mkdir(parents=True)
            fixture_url = "http://127.0.0.1:25102/"
            q2 = {"initial_active_url": fixture_url, "final_active_url": "https://example.org/",
                  "history_urls": [fixture_url, "https://example.com/", "https://example.org/"], "history_current_index": 2,
                  "initial_page_target_count": 1, "peak_page_target_count": 2, "final_page_target_count": 1,
                  "created_target_id": "created", "closed_target_id": "created", "stable_target_routing": True,
                  "stable_session_routing": True, "reload_event": True, "load_event": True, "natural_exit": True,
                  "process_residue": False, "listener_residue": False}
            cleanup = {"profile_path": str(root / "profile"), "process_id": 1, "port": 22001,
                       "evidence_dir": str(root / "raw/q02"), "profile_removed": True, "fixture_state_removed": True,
                       "process_absent": True, "listener_absent": True, "evidence_preserved": True}
            self.assertEqual(runner.build_q123_case_result("Q2", q2, cleanup, root)["verdict"], "FAIL")
            q2["extra"] = True
            self.assertEqual(runner.build_q123_case_result("Q2", q2, cleanup, root)["verdict"], "FAIL")
            states = []
            for index in range(3):
                path = root / f"raw/q03/state-{index}.json"; path.write_text("{}\n"); states.append(str(path))
            q3 = {"profile_a_path": str(root / "profile-a"), "profile_b_path": str(root / "profile-b"),
                  "a_launch_1_write": "A", "a_launch_2_read": "A", "b_launch_read": None,
                  "process_ids": [11, 12, 13], "ports": [22011, 22012, 22013],
                  "fixture_state_refs": states, "teardown_facts": [True, True, True]}
            cleanup.update({"profile_path": q3["profile_a_path"], "process_id": 11, "port": 22011,
                            "evidence_dir": str(root / "raw/q03")})
            self.assertEqual(runner.build_q123_case_result("Q3", q3, cleanup, root)["verdict"], "FAIL")
            q3["process_ids"][0] = True
            self.assertEqual(runner.build_q123_case_result("Q3", q3, cleanup, root)["verdict"], "FAIL")

    def test_process_tree_cleanup_escalates_after_natural_close_timeout(self) -> None:
        process = mock.Mock(pid=4321)
        order: list[str] = []
        process.wait.side_effect = lambda timeout: order.append("wait") or 0
        killed = False
        def signal_group(_group: int, sent: int) -> None:
            nonlocal killed
            if sent in {signal.SIGTERM, signal.SIGKILL}:
                order.append(f"group:{sent}")
            if sent == signal.SIGKILL:
                killed = True
            elif sent == 0 and killed:
                raise ProcessLookupError
        with mock.patch("run_u1.os.getpgid", return_value=4321), mock.patch("run_u1.os.getpgrp", return_value=9999):
            owned = runner._bind_process_group(process)
        with mock.patch("run_u1.os.getpgrp", return_value=9999), mock.patch(
            "run_u1._leader_exited_nonreaping", return_value=False
        ), mock.patch("run_u1.os.kill", side_effect=lambda *_args: order.append("leader:TERM")), mock.patch(
            "run_u1.os.killpg", side_effect=signal_group
        ) as killpg:
            facts = close_process_tree(owned, natural_timeout=0.01)
        self.assertIn(mock.call(4321, signal.SIGKILL), killpg.call_args_list)
        self.assertLess(order.index(f"group:{signal.SIGKILL}"), order.index("wait"))
        self.assertTrue(facts["process_absent"])
        self.assertTrue(facts["group_absent"])
        self.assertIn("terminate_requested_at", facts)
        self.assertIn("tree_killed_at", facts)

    def test_process_tree_cleanup_terminates_descendants_after_leader_exited(self) -> None:
        process = mock.Mock(pid=4322)
        process.wait.return_value = 0
        terminated = False
        def signal_group(_group: int, sent: int) -> None:
            nonlocal terminated
            if sent == signal.SIGTERM:
                terminated = True
            elif sent == 0 and terminated:
                raise ProcessLookupError
        with mock.patch("run_u1.os.getpgid", return_value=4322), mock.patch("run_u1.os.getpgrp", return_value=9999):
            owned = runner._bind_process_group(process)
        with mock.patch("run_u1.os.getpgrp", return_value=9999), mock.patch(
            "run_u1._leader_exited_nonreaping", return_value=True
        ), mock.patch(
            "run_u1.os.killpg", side_effect=signal_group
        ) as killpg:
            facts = close_process_tree(owned, natural_timeout=0.01)
        sent = [call.args[1] for call in killpg.call_args_list]
        self.assertEqual(sent[:2], [0, signal.SIGTERM])
        self.assertTrue(all(value == 0 for value in sent[2:]))
        self.assertTrue(facts["group_absent"])
        process.wait.assert_called_once()

    def test_bounded_owned_command_timeout_removes_real_descendant_group(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            identities = Path(directory) / "identities"
            code = (
                "import os,pathlib,subprocess,sys,time; "
                "p=subprocess.Popen([sys.executable,'-c','import time; time.sleep(60)']); "
                "pathlib.Path(sys.argv[1]).write_text(f'{os.getpid()} {p.pid}'); time.sleep(60)"
            )
            with self.assertRaises(subprocess.TimeoutExpired):
                runner._run_bounded_command(
                    [sys.executable, "-c", code, str(identities)],
                    env={"PATH": "/usr/bin:/bin"}, timeout=0.2, maximum=4096,
                )
            leader, descendant = (int(value) for value in identities.read_text().split())
            with self.assertRaises(ProcessLookupError):
                os.killpg(leader, 0)
            for pid in (leader, descendant):
                with self.assertRaises(ProcessLookupError):
                    os.kill(pid, 0)

    def test_bounded_owned_command_overflow_and_error_leave_no_process_group(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            identities = Path(directory) / "identities"
            code = (
                "import os,pathlib,subprocess,sys,time; "
                "p=subprocess.Popen([sys.executable,'-c','import time; time.sleep(60)']); "
                "pathlib.Path(sys.argv[1]).write_text(f'{os.getpid()} {p.pid}'); "
                "sys.stdout.write('x'*8192); sys.stdout.flush(); time.sleep(60)"
            )
            with self.assertRaisesRegex(RuntimeError, "output exceeds limit"):
                runner._run_bounded_command([sys.executable, "-c", code, str(identities)], env={"PATH": "/usr/bin:/bin"}, timeout=3, maximum=1024)
            leader, descendant = (int(value) for value in identities.read_text().split())
            for pid in (leader, descendant):
                with self.assertRaises(ProcessLookupError): os.kill(pid, 0)
        with self.assertRaises(subprocess.CalledProcessError):
            runner._run_bounded_command([sys.executable, "-c", "raise SystemExit(7)"], env={"PATH": "/usr/bin:/bin"}, timeout=2, maximum=1024)

    def test_live_log_drainer_keeps_draining_after_cap_and_reports_overflow(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory); stdout_path, stderr_path = root / "stdout", root / "stderr"
            for path in (stdout_path, stderr_path): path.write_bytes(b"")
            owned = runner._spawn_owned([sys.executable, "-c", "import sys; sys.stdout.write('x'*8192); sys.stdout.flush()"], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            drainer = runner._CappedLogDrainer(owned, stdout_path, stderr_path, maximum=1024)
            self.assertTrue(runner._wait_leader_exit_nonreaping(owned, 2))
            cleanup = close_process_tree(owned)
            with self.assertRaisesRegex(RuntimeError, "output capture failed"): drainer.finish()
            self.assertTrue(cleanup["process_absent"]); self.assertTrue(cleanup["group_absent"])
            self.assertEqual(1024, stdout_path.stat().st_size); self.assertEqual(0, stderr_path.stat().st_size)

    def test_process_group_handle_rejects_arbitrary_process_and_kills_real_descendant(self) -> None:
        with self.assertRaisesRegex(TypeError, "owned process group"):
            close_process_tree(mock.Mock(pid=1234), natural_timeout=0.01)
        with tempfile.TemporaryDirectory() as directory:
            pid_file = Path(directory) / "grandchild.pid"
            code = (
                "import pathlib,subprocess,sys,time; "
                "p=subprocess.Popen([sys.executable,'-c','import time; time.sleep(60)']); "
                "pathlib.Path(sys.argv[1]).write_text(str(p.pid)); time.sleep(60)"
            )
            owned = runner._spawn_owned([sys.executable, "-c", code, str(pid_file)])
            try:
                deadline = time.monotonic() + 3
                while not pid_file.exists() and time.monotonic() < deadline:
                    time.sleep(0.01)
                self.assertTrue(pid_file.exists())
                descendant = int(pid_file.read_text())
                facts = close_process_tree(owned, natural_timeout=0.5)
                self.assertTrue(facts["process_absent"])
                self.assertTrue(facts["group_absent"])
                with self.assertRaises(ProcessLookupError):
                    os.killpg(owned.process_group, 0)
            finally:
                if runner._process_group_present(owned.process_group):
                    os.killpg(owned.process_group, signal.SIGKILL)
                try:
                    os.kill(descendant, 0)
                except (UnboundLocalError, ProcessLookupError):
                    pass

    def test_owned_spawn_fixes_session_and_private_child_umask(self) -> None:
        process = mock.Mock(pid=4323)
        owned = mock.Mock()
        with mock.patch("run_u1.subprocess.Popen", return_value=process) as spawn, mock.patch(
            "run_u1._bind_process_group", return_value=owned
        ):
            self.assertIs(runner._spawn_owned(["/safe/program"]), owned)
        self.assertTrue(spawn.call_args.kwargs["start_new_session"])
        self.assertEqual(spawn.call_args.kwargs["umask"], 0o077)
        with self.assertRaisesRegex(ValueError, "policy is fixed"):
            runner._spawn_owned(["/safe/program"], umask=0o022)

    def test_q6_missing_encoder_fails_without_creating_media(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            plan = plan_case_resources(root)
            self.addCleanup(plan.close)
            q6 = next(row for row in plan.rows if row["case"] == "Q6")
            with mock.patch("run_u1.FFMPEG", root / "missing-ffmpeg"), mock.patch("run_u1.FFPROBE", root / "missing-ffprobe"):
                result = prepare_q6_media(root, q6)
            self.assertEqual(result["verdict"], "FAIL")
            self.assertFalse((root / "raw/q06/media.webm").exists())
            self.assertEqual(json.loads((root / "raw/q06/result.json").read_text())["command_exit"], None)
            self.assertEqual(stat.S_IMODE((root / "raw/q06").stat().st_mode), 0o700)

    def test_q6_media_rejects_a_noncanonical_planned_raw_directory(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            plan = plan_case_resources(root)
            self.addCleanup(plan.close)
            q6 = dict(next(row for row in plan.rows if row["case"] == "Q6"))
            q6["raw_dir"] = str(root / "raw/q6")
            with self.assertRaisesRegex(ValueError, "Q6 raw directory is not canonical"):
                prepare_q6_media(root, q6)

    def test_fixture_server_serves_external_q6_media_only_on_exact_route(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            media = Path(directory) / "media.webm"
            media.write_bytes(b"external-vp9-opus")
            for exposed in (media, None):
                listener = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
                listener.bind(("127.0.0.1", 0)); listener.listen(4)
                server = runner._fixture_http_server(listener.detach(), HERE / "fixtures/site", exposed)
                thread = threading.Thread(target=server.serve_forever, daemon=True); thread.start()
                base = f"http://127.0.0.1:{server.server_port}"
                try:
                    if exposed is not None:
                        with urllib.request.urlopen(base + "/media.webm", timeout=2) as response:
                            self.assertEqual(response.read(64), b"external-vp9-opus")
                            self.assertEqual(response.headers["Cache-Control"], "no-store")
                    else:
                        with self.assertRaises(urllib.error.HTTPError) as error:
                            urllib.request.urlopen(base + "/media.webm", timeout=2)
                        self.assertEqual(error.exception.code, 404)
                        self.assertEqual(error.exception.headers["Cache-Control"], "no-store")
                        error.exception.close()
                    with self.assertRaises(urllib.error.HTTPError) as error:
                        urllib.request.urlopen(base + "/%2e%2e/media.webm", timeout=2)
                    self.assertEqual(error.exception.code, 404)
                    self.assertEqual(error.exception.headers["Cache-Control"], "no-store")
                    error.exception.close()
                finally:
                    server.shutdown(); server.server_close(); thread.join(timeout=2)

    def test_target_increment_serializes_storage_updates_without_network(self) -> None:
        source = (HERE / "fixtures/extension/target/target.js").read_text()
        self.assertIn("incrementChain", source)
        self.assertIn("chrome.storage.local.get", source)
        self.assertNotIn("fetch(", source)

    def test_q6_fixture_launch_requires_prior_media_and_ffprobe_proof(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            (root / "q0.json").write_text('{"verdict":"GO"}\n', encoding="utf-8")
            plan = plan_case_resources(root); self.addCleanup(plan.close)
            q6 = next(row for row in plan.rows if row["case"] == "Q6")
            with mock.patch("run_u1._spawn_owned") as spawn:
                with self.assertRaisesRegex(RuntimeError, "Q6 (media proof|pre-launch directory)"):
                    runner.run_case(q6, Path("/Applications/Helium.app"), root, "/", plan=plan)
            spawn.assert_not_called()

    def test_q6_prepared_media_reaches_fixture_and_browser_launch(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            (root / "q0.json").write_text('{"verdict":"GO"}\n', encoding="utf-8")
            plan = plan_case_resources(root); self.addCleanup(plan.close)
            q6 = next(row for row in plan.rows if row["case"] == "Q6")
            ffmpeg, ffprobe = root / "ffmpeg", root / "ffprobe"
            for tool in (ffmpeg, ffprobe):
                tool.write_bytes(b"tool"); tool.chmod(0o700)

            def encode(command: list[str], **_kwargs: object) -> subprocess.CompletedProcess[str]:
                if command[0] == str(ffmpeg):
                    Path(command[-1]).write_bytes(b"vp9-opus-media")
                    stdout = ""
                else:
                    stdout = '{"streams":[{"codec_type":"video","codec_name":"vp9"},{"codec_type":"audio","codec_name":"opus"}]}'
                return subprocess.CompletedProcess(command, 0, stdout, "")

            fixture, browser = mock.Mock(pid=6101), mock.Mock(pid=6102)
            cleanup = {"process_absent": True, "group_absent": True, "finished_at": "now"}
            with mock.patch("run_u1.FFMPEG", ffmpeg), mock.patch("run_u1.FFPROBE", ffprobe), mock.patch(
                "run_u1._run_bounded_command", side_effect=encode
            ):
                self.assertEqual(prepare_q6_media(root, q6)["verdict"], "PASS")
            with mock.patch("run_u1._spawn_owned", side_effect=[fixture, browser]) as spawn, mock.patch(
                "run_u1.wait_for_cdp"
            ), mock.patch("run_u1.observe_case", return_value={"stable": True}), mock.patch(
                "run_u1.close_process_tree", return_value=cleanup
            ), mock.patch("run_u1._listener_present", return_value=False):
                result = runner.run_case(q6, Path("/Applications/Helium.app"), root, "/", plan=plan)
            self.assertEqual(spawn.call_count, 2)
            self.assertEqual(result["observations"], {"stable": True})
            self.assertTrue((root / "raw/q06/media.webm").is_file())
            for path in (root / "raw/q06").iterdir():
                if path.is_file():
                    self.assertEqual(stat.S_IMODE(path.stat().st_mode), 0o600, path.name)

    def test_q6_rejects_unexpected_or_unsafe_prepared_directory(self) -> None:
        for mutation in ("unexpected-entry", "wrong-mode", "symlink"):
            with self.subTest(mutation=mutation), tempfile.TemporaryDirectory() as directory:
                root = Path(directory).resolve()
                (root / "q0.json").write_text('{"verdict":"GO"}\n', encoding="utf-8")
                plan = plan_case_resources(root); self.addCleanup(plan.close)
                q6 = next(row for row in plan.rows if row["case"] == "Q6")
                q6_dir = Path(str(q6["raw_dir"]))
                q6_dir.mkdir(parents=True, mode=0o700)
                media, probe = q6_dir / "media.webm", q6_dir / "media-streams.json"
                media.write_bytes(b"vp9-opus-media")
                probe.write_bytes(b'{"streams":[]}')
                (q6_dir / "ffmpeg-stderr.log").write_bytes(b"")
                (q6_dir / "result.json").write_text(json.dumps({
                    "verdict": "PASS", "media_sha256": hashlib.sha256(media.read_bytes()).hexdigest(),
                    "probe_sha256": hashlib.sha256(probe.read_bytes()).hexdigest(),
                }), encoding="utf-8")
                if mutation == "unexpected-entry":
                    (q6_dir / "unexpected.txt").write_text("no", encoding="utf-8")
                elif mutation == "wrong-mode":
                    q6_dir.chmod(0o755)
                else:
                    target = root / "prepared-q6"; q6_dir.rename(target)
                    q6_dir.symlink_to(target, target_is_directory=True)
                with mock.patch("run_u1._spawn_owned", side_effect=AssertionError("must not launch")) as spawn:
                    with self.assertRaisesRegex(RuntimeError, "Q6 pre-launch directory"):
                        runner.run_case(q6, Path("/Applications/Helium.app"), root, "/", plan=plan)
                spawn.assert_not_called()

    def test_cdp_call_timeout_and_session_mismatch_fail_closed(self) -> None:
        timed_out = mock.Mock()
        timed_out.receive_json.side_effect = TimeoutError("socket deadline")
        with self.assertRaises(TimeoutError):
            CDPConnection(timed_out).call("Target.createTarget", {"url": "about:blank"}, timeout=0.01)
        mismatch = mock.Mock()
        mismatch.receive_json.return_value = {"id": 1, "sessionId": "other", "result": {}}
        with self.assertRaisesRegex(RuntimeError, "session mismatch"):
            CDPConnection(mismatch).call("Target.createTarget", {"url": "about:blank"}, session_id="expected", timeout=0.1)

    def test_cdp_bootstrap_is_one_time_and_retains_stable_target_session(self) -> None:
        transport = mock.Mock()
        target = cdp_target_info("t1")
        transport.receive_json.side_effect = [
            {"method": "Target.targetCreated", "params": {"targetInfo": target}},
            {"id": 1, "result": {}}, {"id": 2, "result": {}},
            {"id": 3, "result": {"targetInfos": [target]}},
            {"id": 4, "result": {"sessionId": "s1"}},
        ]
        cdp = CDPConnection(transport)
        self.assertEqual(cdp.bootstrap(timeout=1), ("t1",))
        self.assertEqual(cdp.session_for_target("t1", timeout=1), "s1")
        self.assertEqual(cdp.session_for_target("t1", timeout=1), "s1")
        with self.assertRaisesRegex(RuntimeError, "bootstrap already completed"):
            cdp.bootstrap(timeout=1)
        with self.assertRaisesRegex(RuntimeError, "discovery method outside bootstrap"):
            cdp.call("Target.getTargets", {}, timeout=1)

    def test_cdp_bootstrap_accepts_run_03_target_metadata_updates_and_background_target(self) -> None:
        page_id = "A903D63FD3FCE20D82DDD5C60E602F67"
        background_id = "E0400354DDEA971DFB601E49BC5BB77B"
        page_session = "8EF3BEDE838EEDFA9AB1B5061A8FCDCC"
        background_session = "6C39F1FC37198CC447CC44D7FBA1072C"
        context_id = "8BA5ECDA1CC83433918318C1B6089802"
        page = {"attached": True, "browserContextId": context_id, "canAccessOpener": False,
                "targetId": page_id, "title": "", "type": "page", "url": "https://example.com/"}
        background = {"attached": True, "browserContextId": context_id, "canAccessOpener": False,
                      "targetId": background_id, "title": "uBlock Origin", "type": "background_page",
                      "url": "chrome-extension://blockjmkbacgjkknlgpkjjiijinjdanf/background.html"}
        transport = mock.Mock()
        transport.receive_json.side_effect = [
            {"method": "Target.targetCreated", "params": {"targetInfo": {**page, "attached": False}}},
            {"method": "Target.targetCreated", "params": {"targetInfo": {**background, "attached": False}}},
            {"id": 1, "result": {}},
            {"method": "Target.targetInfoChanged", "params": {"targetInfo": page}},
            {"method": "Target.attachedToTarget", "params": {"sessionId": page_session,
                "targetInfo": page, "waitingForDebugger": False}},
            {"method": "Target.targetInfoChanged", "params": {"targetInfo": background}},
            {"method": "Target.attachedToTarget", "params": {"sessionId": background_session,
                "targetInfo": background, "waitingForDebugger": False}},
            {"id": 2, "result": {}},
            {"method": "Target.targetInfoChanged", "params": {"targetInfo": background}},
            {"id": 3, "result": {"targetInfos": [page, background]}},
        ]
        cdp = CDPConnection(transport)

        self.assertEqual((page_id, background_id), cdp.bootstrap(timeout=1))
        self.assertEqual([page_id], runner._page_target_ids(cdp))
        self.assertEqual({page_id: page_session, background_id: background_session}, cdp.sessions)
        self.assertEqual(page, cdp.targets[page_id])
        self.assertEqual(background, cdp.targets[background_id])
        self.assertEqual(10, cdp.message_count)

    def test_cdp_bootstrap_reconciles_run_13_snapshot_metadata_without_losing_target_sessions(self) -> None:
        page_id, background_id = "run13-page", "run13-background"
        page_session, background_session = "run13-page-session", "run13-background-session"
        page = {**cdp_target_info(page_id, attached=True), "browserContextId": "run13-context",
                "title": "example.com", "url": "https://example.com/"}
        background = {**cdp_target_info(background_id, "background_page", attached=True),
                      "browserContextId": "run13-context", "title": "uBlock Origin",
                      "url": "chrome-extension://ublock/background.html"}
        snapshot_page = {**page, "title": "Example Domain"}
        transport = mock.Mock()
        transport.receive_json.side_effect = [
            {"method": "Target.targetCreated", "params": {"targetInfo": {**page, "attached": False}}},
            {"method": "Target.targetCreated", "params": {"targetInfo": {**background, "attached": False}}},
            {"id": 1, "result": {}},
            {"method": "Target.attachedToTarget", "params": {"sessionId": page_session,
                "targetInfo": page, "waitingForDebugger": False}},
            {"method": "Target.attachedToTarget", "params": {"sessionId": background_session,
                "targetInfo": background, "waitingForDebugger": False}},
            {"id": 2, "result": {}},
            {"method": "Target.targetInfoChanged", "params": {"targetInfo": page}},
            {"id": 3, "result": {"targetInfos": [snapshot_page, background]}},
        ]

        cdp = CDPConnection(transport)

        self.assertEqual((page_id, background_id), cdp.bootstrap(timeout=1))
        self.assertEqual({page_id: page_session, background_id: background_session}, cdp.sessions)
        self.assertEqual({page_id, background_id}, set(cdp.targets))
        self.assertEqual(snapshot_page, cdp.targets[page_id])
        self.assertEqual(background, cdp.targets[background_id])

    def test_cdp_bootstrap_rejects_target_type_refinement_before_adopting_snapshot(self) -> None:
        target = {**cdp_target_info("bootstrap-other", "other", attached=True),
                  "browserContextId": "bootstrap-context"}
        snapshot = {**target, "type": "background_page", "title": "uBlock Origin",
                    "url": "chrome-extension://ublock/background.html"}
        transport = mock.Mock()
        transport.receive_json.side_effect = [
            {"method": "Target.targetCreated", "params": {"targetInfo": {**target, "attached": False}}},
            {"id": 1, "result": {}},
            {"method": "Target.attachedToTarget", "params": {"sessionId": "bootstrap-session",
                "targetInfo": target, "waitingForDebugger": False}},
            {"id": 2, "result": {}},
            {"id": 3, "result": {"targetInfos": [snapshot]}},
        ]
        cdp = CDPConnection(transport)

        with self.assertRaisesRegex(RuntimeError, "target metadata identity mismatch"):
            cdp.bootstrap(timeout=1)

        self.assertEqual({"bootstrap-other": target}, cdp.targets)
        self.assertEqual({"bootstrap-other": "bootstrap-session"}, cdp.sessions)
        self.assertFalse(cdp._bootstrapped)
        self.assertFalse(cdp._bootstrapping)

    def test_cdp_routes_run_04_other_to_background_page_refinement_during_browser_close(self) -> None:
        primary_id = "A903D63FD3FCE20D82DDD5C60E602F67"
        primary_session = "32B2AC56DF11DB1BE5EA39C17B19A613"
        target_id = "C1396269C75F7A606F49C02326D77C43"
        target_session = "EFFDD2479680EDB99B1EE604BBE489A3"
        context_id = "7660125B280F9E9486BDCAE521F3420C"
        provisional = {"attached": False, "browserContextId": context_id,
                       "canAccessOpener": False, "targetId": target_id,
                       "title": "", "type": "other", "url": ""}
        attached = {**provisional, "attached": True}
        refined = {**attached, "title": "uBlock Origin", "type": "background_page",
                   "url": "chrome-extension://blockjmkbacgjkknlgpkjjiijinjdanf/background.html"}
        tail = [
            {"method": "Page.frameStoppedLoading",
             "params": {"frameId": "DE2F60EC6FE7957482C0EE4432A5A22D"},
             "sessionId": primary_session},
            {"method": "Target.targetCreated", "params": {"targetInfo": provisional}},
            {"method": "Target.targetInfoChanged", "params": {"targetInfo": attached}},
            {"method": "Target.attachedToTarget", "params": {"sessionId": target_session,
                "targetInfo": attached, "waitingForDebugger": False}},
            {"method": "Target.targetInfoChanged", "params": {"targetInfo": refined}},
        ]
        primary = cdp_target_info(primary_id, attached=True)
        transport = mock.Mock()
        transport.receive_json.side_effect = [*tail, {"id": 1, "result": {}}]
        with tempfile.TemporaryDirectory() as directory:
            transcript = Path(directory) / "cdp.jsonl"
            cdp = CDPConnection(transport, transcript_path=transcript,
                                allowed_methods=runner.BOOTSTRAP_METHODS | {"Browser.close"})
            cdp._bootstrapped = True
            cdp.targets[primary_id] = primary
            cdp.sessions[primary_id] = primary_session

            self.assertEqual({}, cdp.call("Browser.close", {}, timeout=1))

            self.assertEqual(primary, cdp.targets[primary_id])
            self.assertEqual(refined, cdp.targets[target_id])
            self.assertEqual([primary_id], runner._page_target_ids(cdp))
            self.assertEqual({primary_id: primary_session, target_id: target_session}, cdp.sessions)
            rows = [json.loads(line) for line in transcript.read_text().splitlines()]
            self.assertEqual(
                [("request", {"id": 1, "method": "Browser.close", "params": {}}),
                 *(("event", event) for event in tail),
                 ("response", {"id": 1, "result": {}})],
                [(row["kind"], row["message"]) for row in rows],
            )

    def test_cdp_target_updates_reject_identity_laundering_and_duplicate_creation(self) -> None:
        for mutation in ({"type": "background_page"}, {"browserContextId": "context-b"},
                         {"parentId": "parent"}, {"openerId": "opener"},
                         {"openerFrameId": "opener-frame"}, {"parentFrameId": "frame"}):
            with self.subTest(mutation=mutation):
                cdp = CDPConnection(mock.Mock())
                cdp._route({"method": "Target.targetCreated", "params": {"targetInfo":
                    cdp_target_info("target", browserContextId="context-a")}})
                changed = cdp_target_info("target", browserContextId="context-a"); changed.update(mutation)
                with self.assertRaisesRegex(RuntimeError, "target metadata identity mismatch"):
                    cdp._route({"method": "Target.targetInfoChanged", "params": {"targetInfo": changed}})
        cdp = CDPConnection(mock.Mock())
        created = {"method": "Target.targetCreated", "params": {"targetInfo": cdp_target_info("target")}}
        cdp._route(created)
        with self.assertRaisesRegex(RuntimeError, "duplicate target creation"):
            cdp._route(created)

    def test_cdp_target_type_refinement_is_one_way_and_excludes_page_and_browser(self) -> None:
        rejected = (("other", "page"), ("other", "browser"),
                    ("background_page", "service_worker"),
                    ("background_page", "other"), ("background_page", "page"))
        for current_type, changed_type in rejected:
            with self.subTest(current=current_type, changed=changed_type):
                cdp = CDPConnection(mock.Mock())
                cdp._route({"method": "Target.targetCreated", "params": {"targetInfo":
                    cdp_target_info("target", current_type)}})
                with self.assertRaisesRegex(RuntimeError, "target metadata identity mismatch"):
                    cdp._route({"method": "Target.targetInfoChanged", "params": {"targetInfo":
                        cdp_target_info("target", changed_type)}})

        cdp = CDPConnection(mock.Mock())
        cdp._route({"method": "Target.targetCreated", "params": {"targetInfo":
            cdp_target_info("target", "other")}})
        cdp.sessions["target"] = "session"
        refined = cdp_target_info("target", "background_page", attached=True)
        cdp._route({"method": "Target.targetInfoChanged", "params": {"targetInfo": refined}})
        self.assertEqual({"target": "session"}, cdp.sessions)
        with self.assertRaisesRegex(RuntimeError, "target metadata identity mismatch"):
            cdp._route({"method": "Target.targetInfoChanged", "params": {"targetInfo":
                cdp_target_info("target", "service_worker", attached=True)}})

        for malformed_type in (None, "", " ", []):
            with self.subTest(malformed_type=malformed_type):
                malformed = cdp_target_info("malformed", "other")
                malformed["type"] = malformed_type
                with self.assertRaisesRegex(RuntimeError, "invalid CDP target metadata"):
                    CDPConnection(mock.Mock())._route({"method": "Target.targetCreated",
                        "params": {"targetInfo": malformed}})

    def test_cdp_target_updates_accept_mutable_capability_subtype_and_embedder_metadata(self) -> None:
        cdp = CDPConnection(mock.Mock())
        initial = cdp_target_info("target", canAccessOpener=False)
        cdp._route({"method": "Target.targetCreated", "params": {"targetInfo": initial}})
        changed = {**initial, "canAccessOpener": True, "subtype": "prerender", "embedderData": {"kind": "tab"}}
        cdp._route({"method": "Target.targetInfoChanged", "params": {"targetInfo": changed}})
        self.assertEqual(changed, cdp.targets["target"])

    def test_cdp_page_calls_fail_loud_after_primary_detach_destroy_or_attached_false(self) -> None:
        invalidations = (
            {"method": "Target.detachedFromTarget", "params": {"sessionId": "session", "targetId": "primary"}},
            {"method": "Target.targetDestroyed", "params": {"targetId": "primary"}},
            {"method": "Target.targetInfoChanged", "params": {"targetInfo":
                cdp_target_info("primary", attached=False)}},
        )
        for event in invalidations:
            with self.subTest(method=event["method"]):
                transport = mock.Mock()
                transport.receive_json.return_value = {"id": 1, "result": {}, "sessionId": "session"}
                cdp = CDPConnection(transport, allowed_methods=runner.BOOTSTRAP_METHODS | runner.Q2_METHODS)
                cdp.targets["primary"] = cdp_target_info("primary", attached=True)
                cdp.sessions["primary"] = "session"; cdp._bootstrapped = True
                cdp._route(event)
                with self.assertRaisesRegex(RuntimeError, "target/session mapping|stable page"):
                    cdp.call_page("primary", "session", "Page.navigate", {"url": "https://example.com/"}, timeout=1)
                transport.send_json.assert_not_called()

    def test_cdp_retains_a_secondary_session_until_its_matching_detach_after_attached_false(self) -> None:
        transport = mock.Mock()
        transport.receive_json.return_value = {"id": 1, "result": {}, "sessionId": "secondary-session"}
        cdp = CDPConnection(transport, allowed_methods=runner.BOOTSTRAP_METHODS | runner.Q2_METHODS)
        cdp.targets["secondary"] = cdp_target_info("secondary", attached=True)
        cdp.sessions["secondary"] = "secondary-session"; cdp._bootstrapped = True

        cdp._route({"method": "Target.targetInfoChanged", "params": {"targetInfo":
            cdp_target_info("secondary", attached=False)}})
        self.assertEqual("secondary-session", cdp.sessions["secondary"])
        with self.assertRaisesRegex(RuntimeError, "stable session identity"):
            cdp.call("Page.navigate", {"url": "https://example.com/"}, timeout=1,
                     session_id="secondary-session")
        transport.send_json.assert_not_called()
        cdp._route({"method": "Target.detachedFromTarget", "params": {
            "sessionId": "secondary-session", "targetId": "secondary"}})

        self.assertFalse(cdp.targets["secondary"]["attached"])
        self.assertNotIn("secondary", cdp.sessions)

    def test_cdp_detach_rejects_wrong_unknown_cross_target_and_duplicate_bindings(self) -> None:
        cases = (
            ("wrong session", {"sessionId": "unknown", "targetId": "first"}),
            ("unknown target", {"sessionId": "first-session", "targetId": "unknown"}),
            ("cross target", {"sessionId": "second-session", "targetId": "first"}),
            ("duplicate", {"sessionId": "first-session", "targetId": "first"}),
        )
        for name, params in cases:
            with self.subTest(name=name):
                cdp = CDPConnection(mock.Mock())
                cdp.targets = {"first": cdp_target_info("first", attached=True),
                               "second": cdp_target_info("second", attached=True)}
                cdp.sessions = {"first": "first-session", "second": "second-session"}
                if name == "duplicate":
                    cdp._route({"method": "Target.detachedFromTarget", "params": params})
                with self.assertRaisesRegex(RuntimeError, "target/session mapping mismatch"):
                    cdp._route({"method": "Target.detachedFromTarget", "params": params})

    def test_cdp_create_target_accepts_event_before_or_after_response_with_valid_page_registry(self) -> None:
        target = cdp_target_info("created")
        event = {"method": "Target.targetCreated", "params": {"targetInfo": target}}
        response = {"id": 1, "result": {"targetId": "created"}}
        for name, messages in (("event-before-response", [event, response]),
                               ("response-before-event", [response, event])):
            with self.subTest(name=name):
                transport = mock.Mock(); transport.receive_json.side_effect = messages
                cdp = CDPConnection(transport)
                self.assertEqual({"targetId": "created"},
                                 cdp.call("Target.createTarget", {"url": "about:blank"}, timeout=1))
                self.assertEqual(["created"], runner._page_target_ids(cdp))
                self.assertEqual([event], cdp.events)
                self.assertEqual(2, cdp.message_count)

    def test_cdp_create_target_preserves_unrelated_event_while_waiting_for_creation(self) -> None:
        target = cdp_target_info("created")
        unrelated = {"method": "Page.loadEventFired", "params": {"timestamp": 1.0}, "sessionId": "other"}
        created = {"method": "Target.targetCreated", "params": {"targetInfo": target}}
        transport = mock.Mock(); transport.receive_json.side_effect = [
            {"id": 1, "result": {"targetId": "created"}}, unrelated, created]
        cdp = CDPConnection(transport)
        cdp.call("Target.createTarget", {"url": "about:blank"}, timeout=1)
        self.assertEqual([unrelated, created], cdp.events)
        self.assertEqual(["created"], runner._page_target_ids(cdp))

    def test_cdp_create_target_waits_for_delayed_flattened_auto_attachment_without_attach_request(self) -> None:
        created_info = cdp_target_info("created")
        attached_info = cdp_target_info("created", attached=True)
        transport = mock.Mock(); transport.receive_json.side_effect = [
            {"id": 1, "result": {"targetId": "created"}},
            {"method": "Target.targetCreated", "params": {"targetInfo": created_info}},
            {"method": "Target.attachedToTarget", "params": {"sessionId": "session-created",
                "targetInfo": attached_info, "waitingForDebugger": False}},
        ]
        cdp = CDPConnection(transport)
        result = cdp.call("Target.createTarget", {"url": "about:blank"}, timeout=1)
        self.assertTrue(hasattr(cdp, "wait_for_auto_attachment"))
        self.assertEqual(cdp.wait_for_auto_attachment(str(result["targetId"]), timeout=1), "session-created")
        self.assertEqual([message["method"] for message in transport.send_json.call_args.args
                          if isinstance(message, dict)], ["Target.createTarget"])

    def test_cdp_create_target_times_out_without_matching_creation_event(self) -> None:
        transport = mock.Mock(); transport.receive_json.side_effect = [
            {"id": 1, "result": {"targetId": "created"}}, TimeoutError("socket deadline")]
        with self.assertRaisesRegex(TimeoutError, "socket deadline"):
            CDPConnection(transport).call("Target.createTarget", {"url": "about:blank"}, timeout=1)

    def test_cdp_bootstrap_rejects_malformed_updates_and_nonidentical_target_sets(self) -> None:
        target = cdp_target_info("target")
        malformed = {key: value for key, value in target.items() if key != "attached"}
        cdp = CDPConnection(mock.Mock()); cdp.targets["target"] = target
        with self.assertRaisesRegex(RuntimeError, "invalid CDP target metadata"):
            cdp._route({"method": "Target.targetInfoChanged", "params": {"targetInfo": malformed}})
        cases = {
            "snapshot-only target": [{"id": 1, "result": {}}, {"id": 2, "result": {}},
                {"id": 3, "result": {"targetInfos": [target]}}],
            "event-only target": [{"method": "Target.targetCreated", "params": {"targetInfo": target}},
                {"id": 1, "result": {}}, {"id": 2, "result": {}},
                {"id": 3, "result": {"targetInfos": []}}],
            "duplicate snapshot target": [{"method": "Target.targetCreated", "params": {"targetInfo": target}},
                {"id": 1, "result": {}}, {"id": 2, "result": {}},
                {"id": 3, "result": {"targetInfos": [target, target]}}],
        }
        for name, messages in cases.items():
            with self.subTest(name=name):
                transport = mock.Mock(); transport.receive_json.side_effect = messages
                with self.assertRaises(RuntimeError):
                    CDPConnection(transport).bootstrap(timeout=1)

    def test_cdp_attachment_events_require_known_matching_target_and_nonempty_unique_session(self) -> None:
        valid = cdp_target_info("target", attached=True)
        cases = (
            (CDPConnection(mock.Mock()), valid, "session", "unknown attached target"),
            (CDPConnection(mock.Mock()), valid, "", "invalid attached session"),
        )
        cases[1][0].targets["target"] = cdp_target_info("target")
        for cdp, info, session, error in cases:
            with self.subTest(error=error), self.assertRaisesRegex(RuntimeError, error):
                cdp._route({"method": "Target.attachedToTarget", "params": {
                    "targetInfo": info, "sessionId": session, "waitingForDebugger": False}})
        cdp = CDPConnection(mock.Mock()); cdp.targets["target"] = cdp_target_info("target")
        with self.assertRaisesRegex(RuntimeError, "target metadata identity mismatch"):
            cdp._route({"method": "Target.attachedToTarget", "params": {"targetInfo":
                cdp_target_info("target", "background_page", attached=True), "sessionId": "session",
                "waitingForDebugger": False}})

    def test_cdp_attach_response_rejects_a_session_already_bound_to_another_target(self) -> None:
        transport = mock.Mock(); transport.receive_json.return_value = {"id": 1, "result": {"sessionId": "session-1"}}
        cdp = CDPConnection(transport); cdp._bootstrapped = True
        cdp.targets = {"target-1": cdp_target_info("target-1"), "target-2": cdp_target_info("target-2")}
        cdp.sessions = {"target-1": "session-1"}
        with self.assertRaisesRegex(RuntimeError, "target/session mapping mismatch"):
            cdp.session_for_target("target-2", timeout=1)

    def test_page_target_ids_rejects_malformed_or_cross_keyed_registry_entries(self) -> None:
        for targets in ({"map-key": cdp_target_info("embedded-id")},
                        {"target": {"targetId": "target", "type": "page"}}):
            with self.subTest(targets=targets):
                cdp = mock.Mock(targets=targets)
                with self.assertRaisesRegex(RuntimeError, "CDP target map is invalid"):
                    runner._page_target_ids(cdp)

    def test_q2_transcript_reader_retains_every_original_consecutive_row(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            transcript = Path(directory) / "cdp.jsonl"
            transport = mock.Mock()
            primary = cdp_target_info("primary")
            transport.receive_json.side_effect = [
                {"method": "Target.targetCreated", "params": {"targetInfo": primary}},
                {"id": 1, "result": {}}, {"id": 2, "result": {}},
                {"id": 3, "result": {"targetInfos": [primary]}},
            ]
            cdp = CDPConnection(transport, transcript_path=transcript)
            self.assertEqual(cdp.bootstrap(timeout=1), ("primary",))
            rows = [json.loads(line) for line in transcript.read_text().splitlines()]
            self.assertEqual(runner._q2_receipt_records(transcript), rows)
            rows.append(copy.deepcopy(rows[-1]))
            transcript.write_text("".join(json.dumps(row, sort_keys=True, separators=(",", ":")) + "\n" for row in rows))
            with self.assertRaisesRegex(RuntimeError, "transcript row"):
                runner._q2_receipt_records(transcript)

    def test_q2_transcript_stream_cap_plus_one_fails(self) -> None:
        self.assertGreaterEqual(derive_u1.MAX_RECORDS, 256)
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "transcript.jsonl"
            path.write_text("".join(json.dumps({"index": index}) + "\n" for index in range(derive_u1.MAX_RECORDS + 1)))
            with self.assertRaisesRegex(ValueError, "transcript bounds"):
                validator._q2_transcript_rows(path)

    def test_cdp_rejects_conflicting_session_mapping(self) -> None:
        cdp = CDPConnection(mock.Mock())
        cdp.targets["t1"] = cdp_target_info("t1")
        cdp.sessions["t1"] = "s1"
        with self.assertRaisesRegex(RuntimeError, "target/session mapping mismatch"):
            cdp._route({"method": "Target.attachedToTarget", "params": {
                "targetInfo": cdp_target_info("t1", attached=True), "sessionId": "s2",
                "waitingForDebugger": False}})

    def test_cdp_operations_reject_unknown_stable_target_after_bootstrap(self) -> None:
        transport = mock.Mock()
        transport.receive_json.side_effect = [
            {"id": 1, "result": {}}, {"id": 2, "result": {}},
            {"id": 3, "result": {"targetInfos": []}},
        ]
        cdp = CDPConnection(transport)
        cdp.bootstrap(timeout=1)
        with self.assertRaisesRegex(RuntimeError, "unknown stable target identity"):
            cdp.call("Target.closeTarget", {"targetId": "missing"}, timeout=1)

    def test_fixture_spawn_failure_closes_reservations_and_records_cleanup(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            (root / "q0.json").write_text('{"verdict":"GO"}\n', encoding="utf-8")
            plan = plan_case_resources(root)
            self.addCleanup(plan.close)
            row = plan.rows[0]
            with mock.patch("run_u1._spawn_owned", side_effect=OSError("spawn failed")):
                with self.assertRaisesRegex(OSError, "spawn failed"):
                    runner.run_case(row, Path("/Applications/Helium.app"), root, "/", plan=plan)
            lifecycle = json.loads((Path(str(row["raw_dir"])) / "lifecycle.json").read_text())
            self.assertTrue(lifecycle["cleanup"]["browser_listener_absent"]["absent"])
            self.assertTrue(lifecycle["cleanup"]["fixture_listener_absent"]["absent"])
            self.assertEqual(set(lifecycle["directory_modes"].values()), {"0700"})
            for key in ("profile", "fixture_state", "raw_dir"):
                path = Path(str(row[key]))
                if path.exists():
                    self.assertEqual(stat.S_IMODE(path.stat().st_mode), 0o700)

    def test_browser_bind_startup_failure_retries_only_after_full_cleanup(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            (root / "q0.json").write_text('{"verdict":"GO"}\n', encoding="utf-8")
            plan = plan_case_resources(root)
            row = plan.rows[0]
            fixture, first, second = (mock.Mock(pid=value) for value in (5001, 5002, 5003))
            fixture.process_group, first.process_group, second.process_group = 5001, 5002, 5003
            cleanup = {"process_absent": True, "group_absent": True, "finished_at": "now"}
            def observed(_case: str, _port: int, case_root: Path, _launch: float | None,
                         startup_fixture_url: str | None = None) -> dict[str, object]:
                self.assertEqual(startup_fixture_url, f"http://127.0.0.1:{row['fixture_port']}/")
                (case_root / "cdp-transcript.jsonl").write_bytes(b"")
                return {"stable": True, "natural_exit": True}
            with mock.patch("run_u1._spawn_owned", side_effect=[fixture, first, second]) as spawn, mock.patch(
                "run_u1.wait_for_cdp", side_effect=[TimeoutError("bind race"), None]
            ), mock.patch("run_u1.close_process_tree", return_value=cleanup) as close, mock.patch(
                "run_u1._listener_present", return_value=False
            ), mock.patch("run_u1.observe_case", side_effect=observed), mock.patch(
                "run_u1._q2_receipt_records", return_value=[]
            ), mock.patch("run_u1.derive_u1.derive_q2", return_value={"stable": True, "natural_exit": True}):
                result = runner.run_case(row, Path("/Applications/Helium.app"), root, "/", plan=plan)
            self.assertEqual(spawn.call_count, 3)
            self.assertIn(mock.call(first), close.call_args_list)
            self.assertEqual(len(result["cleanup"]["browser_attempts"]), 1)
            plan.close()

    def test_browser_startup_does_not_retry_without_complete_cleanup_proof(self) -> None:
        for missing in ("process_absent", "group_absent"):
            with self.subTest(missing=missing), tempfile.TemporaryDirectory() as directory:
                root = Path(directory).resolve()
                (root / "q0.json").write_text('{"verdict":"GO"}\n', encoding="utf-8")
                plan = plan_case_resources(root)
                self.addCleanup(plan.close)
                row = plan.rows[0]
                fixture, browser = mock.Mock(pid=5101), mock.Mock(pid=5102)
                cleanup = {"process_absent": True, "group_absent": True}
                cleanup[missing] = False
                with mock.patch("run_u1._spawn_owned", side_effect=[fixture, browser]) as spawn, mock.patch(
                    "run_u1.wait_for_cdp", side_effect=TimeoutError("startup failed")
                ), mock.patch("run_u1.close_process_tree", return_value=cleanup), mock.patch(
                    "run_u1._listener_present", return_value=False
                ):
                    with self.assertRaisesRegex(RuntimeError, "startup cleanup proof failed"):
                        runner.run_case(row, Path("/Applications/Helium.app"), root, "/", plan=plan)
                self.assertEqual(spawn.call_count, 2)


def file_digest(path: Path) -> str:
    value = hashlib.sha256()
    with path.open("rb") as stream:
        while chunk := stream.read(1024 * 1024):
            value.update(chunk)
    return value.hexdigest()


def file_bytes(path: Path) -> bytes:
    with path.open("rb") as stream:
        return stream.read()


def command_digest(command: list[str]) -> str:
    return hashlib.sha256(json.dumps(command, separators=(",", ":")).encode()).hexdigest()


def xattrs_digest(path: Path) -> str:
    names = subprocess.run(["/usr/bin/xattr", "-s", str(path)], check=True, capture_output=True, text=True).stdout.splitlines()
    values = []
    for name in names:
        encoded = subprocess.run(["/usr/bin/xattr", "-s", "-px", name, str(path)], check=True, capture_output=True, text=True).stdout
        values.append((name, hashlib.sha256(bytes.fromhex("".join(encoded.split()))).hexdigest()))
    return hashlib.sha256(json.dumps(values, separators=(",", ":")).encode()).hexdigest()


def observations_digest(observations: dict[str, object]) -> str:
    excluded = {"receipt_sha256", "receipt_ref", "signature_ref", "signer_fingerprint", "signer_identity", "signature_namespace"}
    payload = {key: value for key, value in observations.items() if key not in excluded}
    return hashlib.sha256(json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def q4_lifecycle(root: Path, cleanup: dict[str, object]) -> dict[str, object]:
    browser_pid = cleanup["process_id"]; browser_port = cleanup["port"]
    fixture_pid = int(browser_pid) + 1000; fixture_port = int(browser_port) + 1000
    raw_dir = str(root / "raw/q04"); profile = str(root / "cases/q4/profile")
    fixture_state = str(root / "cases/q4/fixture-state")
    process_cleanup = lambda pid: {
        "process_group": pid, "terminate_requested_at": "2026-08-25T11:04:10Z",
        "group_term_requested_at": None, "tree_killed_at": None,
        "finished_at": "2026-08-25T11:04:11Z", "process_absent": True,
        "group_absent": True,
    }
    listener = lambda port: {"port": port, "absent": True, "observed_at": "2026-08-25T11:04:11Z"}
    return {
        "case": "Q4", "started_at": "2026-08-25T11:04:00Z",
        "finished_at": "2026-08-25T11:04:11Z",
        "directory_modes": {path: "0700" for path in (
            str(root / "cases"), str(root / "raw"), str(root / "cases/q4"),
            profile, fixture_state, raw_dir,
        )},
        "resources": {"case": "Q4", "profile": profile, "browser_port": browser_port,
            "browser_process": "browser:Q4", "fixture_port": fixture_port,
            "fixture_process": "fixture:Q4", "fixture_state": fixture_state,
            "raw_dir": raw_dir, "browser_pid": browser_pid, "fixture_pid": fixture_pid},
        "cleanup": {"browser": process_cleanup(browser_pid), "fixture": process_cleanup(fixture_pid),
            "browser_attempts": [], "profile_removed": True, "fixture_state_removed": True,
            "errors": [], "browser_listener_absent": listener(browser_port),
            "fixture_listener_absent": listener(fixture_port)},
    }


class ValidPacket:
    def __init__(self, root: Path, private_key: Path, public_key: Path) -> None:
        self.root = root.resolve()
        self.private_key = private_key
        self.public_key = public_key
        self.matrix = json.loads(MATRIX.read_text(encoding="utf-8"))
        fingerprint = subprocess.run(["ssh-keygen", "-lf", str(public_key), "-E", "sha256"], check=True, capture_output=True, text=True).stdout.split()[1]
        public_key_text = public_key.read_text(encoding="utf-8").strip()
        for case_id in ("Q4", "Q8", "Q11", "Q12"):
            self.matrix["case_contracts"][case_id]["signing_policy"] = {
                "public_key": public_key_text,
                "fingerprint": fingerprint,
                "identity": "dunton-u1-founder",
                "namespace": "dunton-helium-u1",
            }
        self.matrix_path = self.root / "matrix.json"
        self.matrix_path.write_text(json.dumps(self.matrix, indent=2) + "\n", encoding="utf-8")
        self.canonical_matrix_path = self.root / "canonical-matrix.json"
        self.canonical_matrix_path.write_text(json.dumps(self.matrix, indent=2) + "\n", encoding="utf-8")
        self.u0_run = json.loads(U0_RUN.read_text(encoding="utf-8"))
        self.u0_source = json.loads(U0_SOURCE.read_text(encoding="utf-8"))
        self.u0_retained = json.loads(U0_RETAINED.read_text(encoding="utf-8"))
        self.q0_time = datetime(2026, 8, 25, 10, tzinfo=timezone.utc)
        self.now = self.q0_time + timedelta(hours=1)
        self.packet = {
            "schema": "dunton-helium-u1-run/v1",
            "matrix_sha256": file_digest(self.matrix_path),
            "external_run_root": str(self.root),
            "cases": {},
        }
        for index, case_id in enumerate(self.matrix["required_cases"]):
            self.packet["cases"][case_id] = {
                "schema": "dunton-helium-u1-case/v1",
                "mode": self.matrix["allowed_modes"][case_id][0],
                "claim": self.matrix["allowed_claims"][case_id][0],
                "observed_at": self.utc(self.q0_time + timedelta(minutes=index)),
                "verdict": "PASS",
                "observations": {},
                "raw_refs": [],
                "cleanup": {
                    "profile_path": None if case_id in {"Q0", "Q8", "Q11", "Q12"} else str(self.root / "profiles" / case_id),
                    "process_id": None if case_id in {"Q0", "Q8", "Q11", "Q12"} else 4100 + index,
                    "port": None if case_id in {"Q0", "Q8", "Q11", "Q12"} else 24100 + index,
                    "evidence_dir": str(self.root / "evidence" / case_id),
                    "profile_removed": True,
                    "fixture_state_removed": True,
                    "process_absent": True,
                    "listener_absent": True,
                    "evidence_preserved": True,
                },
            }
        self.packet["cases"]["Q1"]["cleanup"].update({"evidence_dir": str(self.root / "raw/q01")})
        self.packet["cases"]["Q2"]["cleanup"].update({"evidence_dir": str(self.root / "raw/q02")})
        self.packet["cases"]["Q3"]["cleanup"].update({"profile_path": str(self.root / "profiles/Q3-A"), "process_id": 301,
            "port": 23001, "evidence_dir": str(self.root / "raw/q03")})
        self._build_observations()
        self._sign_receipts()
        self.write()

    def native_invocation(self, script: str, result: str, second: int, monotonic: float) -> dict[str, object]:
        started = f"2026-08-25T12:01:{second:02d}Z"; finished = f"2026-08-25T12:01:{second:02d}.1Z"
        return {"argv": ["/usr/bin/osascript", "-e", script], "script_sha256": hashlib.sha256(script.encode()).hexdigest(),
                "stdout": result + "\n", "result": result, "started_at": started, "finished_at": finished,
                "started_monotonic": monotonic, "finished_monotonic": monotonic + .1}

    def native_step(self, case: str, sequence: int, action: str, script: str, role: str, title: str,
                    description: str, value: str, keystroke: str, observed_action: str) -> dict[str, object]:
        before = self.add_raw(case, f"{sequence:02d}-{action}-before.png", f"{case}-{sequence}-before".encode())
        after = self.add_raw(case, f"{sequence:02d}-{action}-after.png", f"{case}-{sequence}-after".encode())
        subrole = ""; focused = False
        if 'AXFocusedUIElement' in script:
            match = re.search(r'if observedValue is not "((?:\\.|[^"\\])*)"', script)
            if match is None: raise AssertionError("fixture omnibox script")
            value = bytes(match.group(1), "utf-8").decode("unicode_escape")
            role, subrole, title, description, focused = "AXTextField", "AXSearchField", "Address and search bar", "Address and search bar", True
            result = "\t".join((role, subrole, title, description, value, "true", "true", keystroke, observed_action))
        else:
            result = "\t".join((role, title, description, value, keystroke, observed_action))
        invocation = self.native_invocation(script, result, sequence, 10.0 + sequence)
        return {"sequence": sequence, "action": action, "selector": f"{role}:{title}",
                "observed_role": role, "observed_subrole": subrole, "observed_title": title, "observed_description": description,
                "observed_value": value, "observed_visible": True, "observed_focused": focused, "observed_keystroke": keystroke,
                "observed_action": observed_action, "started_at": invocation["started_at"],
                "finished_at": invocation["finished_at"], "started_monotonic": invocation["started_monotonic"],
                "finished_monotonic": invocation["finished_monotonic"], "osascript": invocation,
                "before_screenshot_ref": before, "before_screenshot_sha256": file_digest(Path(before)),
                "after_screenshot_ref": after, "after_screenshot_sha256": file_digest(Path(after))}

    @staticmethod
    def utc(value: datetime) -> str:
        return value.isoformat().replace("+00:00", "Z")

    def add_raw(self, case_id: str, name: str, content: bytes = b"evidence\n", *, receipt: bool = False) -> str:
        directory = self.root / "receipts" if receipt else self.root / "raw" / f"q{int(case_id[1:]):02d}"
        path = directory / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
        self.packet["cases"][case_id]["raw_refs"].append({
            "absolute_path": str(path), "bytes": path.stat().st_size, "sha256": file_digest(path)
        })
        return str(path)

    def _q2_receipt(self) -> dict[str, object]:
        records: list[dict[str, object]] = []; second = 1
        def record(kind: str, message: dict[str, object]) -> None:
            nonlocal second
            encoded = json.dumps(message, sort_keys=True, separators=(",", ":")).encode()
            records.append({"index": len(records), "at": self.utc(self.q0_time + timedelta(minutes=2, seconds=second)),
                            "kind": kind, "message": message, "sha256": hashlib.sha256(encoded).hexdigest()})
            second += 1
        request_id = 1; session = "session-primary"
        def exchange(method: str, params: dict[str, object], result: dict[str, object], *, routed: bool = True,
                     events: list[dict[str, object]] | None = None) -> None:
            nonlocal request_id
            suffix = {"sessionId": session} if routed else {}
            record("request", {"id": request_id, "method": method, "params": params, **suffix})
            for event in events or []:
                record("event", event)
            record("response", {"id": request_id, "result": result, **suffix}); request_id += 1
        background = {"targetId": "target-background", "type": "background_page", "title": "Helium",
                      "attached": True, "url": "chrome-extension://helium/background.html"}
        fixture_url = "http://127.0.0.1:25102/"
        primary_info = {"targetId": "target-primary", "type": "page", "title": "", "attached": True,
                        "url": fixture_url}
        record("request", {"id": request_id, "method": "Target.setDiscoverTargets", "params": {"discover": True}})
        record("event", {"method": "Target.targetCreated", "params": {"targetInfo": {**background, "attached": False}}})
        record("event", {"method": "Target.targetCreated", "params": {"targetInfo": {**primary_info, "attached": False}}})
        record("response", {"id": request_id, "result": {}}); request_id += 1
        record("request", {"id": request_id, "method": "Target.setAutoAttach", "params": {
            "autoAttach": True, "waitForDebuggerOnStart": False, "flatten": True}})
        record("event", {"method": "Target.attachedToTarget", "params": {"sessionId": "session-background",
            "targetInfo": background, "waitingForDebugger": False}})
        record("event", {"method": "Target.attachedToTarget", "params": {"sessionId": session,
            "targetInfo": primary_info, "waitingForDebugger": False}})
        record("event", {"method": "Target.targetInfoChanged", "params": {"targetInfo": background}})
        record("event", {"method": "Target.targetInfoChanged", "params": {"targetInfo": background}})
        record("response", {"id": request_id, "result": {}}); request_id += 1
        exchange("Target.getTargets", {}, {"targetInfos": [background, primary_info]}, routed=False)
        exchange("Page.enable", {}, {})
        exchange("Page.setLifecycleEventsEnabled", {"enabled": True}, {})
        record("event", {"method": "Page.lifecycleEvent", "params": {"frameId": "frame-primary",
            "loaderId": "fixture-loader", "name": "commit", "timestamp": float(second)}, "sessionId": session})
        exchange("Page.getNavigationHistory", {}, {"currentIndex": 0, "entries": [{"id": 10, "url": fixture_url}]})
        record("event", {"method": "Page.frameStoppedLoading", "params": {"frameId": "frame-primary"}, "sessionId": session})
        def transition(url: str, loader: str, navigation_type: str, *, direct: bool) -> None:
            nonlocal request_id
            method = "Page.navigate" if direct else ("Page.reload" if navigation_type == "reload" else "Page.navigateToHistoryEntry")
            params: dict[str, object] = {"url": url} if direct else ({} if method == "Page.reload" else {"entryId": 11 if url.endswith(".com/") else 12})
            record("request", {"id": request_id, "method": method, "params": params, "sessionId": session})
            record("event", {"method": "Page.lifecycleEvent", "params": {"frameId": "frame-primary",
                "loaderId": "previous-loader", "name": "load", "timestamp": float(second)}, "sessionId": session})
            record("event", {"method": "Page.frameStartedNavigating", "params": {"frameId": "frame-primary",
                "url": url, "loaderId": loader, "navigationType": navigation_type}, "sessionId": session})
            result = {"frameId": "frame-primary", "loaderId": loader, "isDownload": False} if direct else {}
            record("response", {"id": request_id, "result": result, "sessionId": session}); request_id += 1
            for timestamp in (float(second) + .01, float(second) + .02):
                record("event", {"method": "Page.lifecycleEvent", "params": {"frameId": "frame-primary",
                    "loaderId": loader, "name": "load", "timestamp": timestamp}, "sessionId": session})
            record("event", {"method": "Page.frameStartedLoading", "params": {"frameId": "frame-primary"}, "sessionId": session})
            record("event", {"method": "Page.frameStartedLoading", "params": {"frameId": "frame-primary"}, "sessionId": session})
            record("event", {"method": "Page.frameNavigated", "params": {"frame": {"id": "frame-primary",
                "loaderId": loader, "name": "", "url": url, "securityOrigin": url.rstrip("/"),
                "securityOriginDetails": {"isLocalhost": False}, "mimeType": "text/html"},
                "type": "Navigation"}, "sessionId": session})
            record("event", {"method": "Page.lifecycleEvent", "params": {"frameId": "frame-primary",
                "loaderId": loader, "name": "DOMContentLoaded", "timestamp": float(second)}, "sessionId": session})
            record("event", {"method": "Page.lifecycleEvent", "params": {"frameId": "frame-primary",
                "loaderId": loader, "name": "load", "timestamp": float(second)}, "sessionId": session})
            record("event", {"method": "Page.loadEventFired", "params": {"timestamp": float(second)}, "sessionId": session})
            record("event", {"method": "Page.frameStoppedLoading", "params": {"frameId": "frame-primary"}, "sessionId": session})
            record("event", {"method": "Target.targetInfoChanged", "params": {"targetInfo": {
                **primary_info, "title": url, "url": url}}})
            exchange("Target.getTargets", {}, {"targetInfos": [background, {
                **primary_info, "title": url, "url": url,
            }]}, routed=False, events=[{"method": "Page.frameStoppedLoading", "params": {
                "frameId": "frame-primary"}, "sessionId": session}])
        for index, url in enumerate(("https://example.com/", "https://example.org/"), 1):
            transition(url, f"loader-{index}", "differentDocument", direct=True)
        all_entries = [{"id": 10, "url": fixture_url}, {"id": 11, "url": "https://example.com/"}, {"id": 12, "url": "https://example.org/"}]
        exchange("Page.getNavigationHistory", {}, {"currentIndex": 2, "entries": all_entries})
        record("event", {"method": "Target.targetInfoChanged", "params": {"targetInfo": background}})
        record("event", {"method": "Page.frameStoppedLoading", "params": {"frameId": "frame-primary"}, "sessionId": session})
        for current_index, entry_id in ((1, 11), (2, 12)):
            url = (fixture_url, "https://example.com/", "https://example.org/")[current_index]
            transition(url, f"history-loader-{current_index}", "historyDifferentDocument", direct=False)
            exchange("Page.getNavigationHistory", {}, {"currentIndex": current_index, "entries": all_entries})
        transition("https://example.org/", "reload-loader", "reload", direct=False)
        exchange("Page.getNavigationHistory", {}, {"currentIndex": 2, "entries": all_entries})
        secondary = {"targetId": "target-created", "type": "page", "title": "", "attached": False, "url": "about:blank"}
        record("request", {"id": request_id, "method": "Target.createTarget", "params": {"url": "about:blank"}})
        record("response", {"id": request_id, "result": {"targetId": "target-created"}}); request_id += 1
        record("event", {"method": "Target.targetCreated", "params": {"targetInfo": secondary}})
        record("event", {"method": "Target.attachedToTarget", "params": {"sessionId": "session-created",
            "targetInfo": {**secondary, "attached": True}, "waitingForDebugger": False}})
        exchange("Target.closeTarget", {"targetId": "target-created"}, {"success": True}, routed=False)
        record("event", {"method": "Inspector.detached", "params": {"reason": "Render process gone."},
            "sessionId": "session-created"})
        record("event", {"method": "Target.targetInfoChanged", "params": {"targetInfo": secondary}})
        record("event", {"method": "Target.detachedFromTarget", "params": {
            "sessionId": "session-created", "targetId": "target-created"}})
        record("event", {"method": "Target.targetDestroyed", "params": {"targetId": "target-created"}})
        exchange("Browser.close", {}, {}, routed=False, events=[
            {"method": "Page.lifecycleEvent", "params": {"frameId": "frame-primary",
             "loaderId": "reload-loader", "name": name, "timestamp": float(second)}, "sessionId": session}
            for name in ("firstMeaningfulPaintCandidate", "firstContentfulPaint", "firstPaint")
        ])
        lifecycle = {"started_at": self.utc(self.q0_time + timedelta(minutes=2)),
            "browser_exited_at": self.utc(self.q0_time + timedelta(minutes=2, seconds=second + 1)),
            "cleanup_finished_at": self.utc(self.q0_time + timedelta(minutes=2, seconds=second + 2)),
            "finished_at": self.utc(self.q0_time + timedelta(minutes=2, seconds=second + 3)),
            "profile_path": str(self.root / "profiles/Q2"), "raw_dir": str(self.root / "raw/q02"),
            "browser_pid": 4102, "browser_process_group": 5202, "browser_port": 24102,
            "fixture_pid": 6202, "fixture_process_group": 7202, "fixture_port": 25102,
            **{key: True for key in ("natural_exit", "browser_process_absent", "browser_group_absent", "fixture_process_absent", "fixture_group_absent", "profile_removed", "fixture_state_removed", "browser_listener_absent", "fixture_listener_absent")}}
        return {"schema": "dunton-helium-u1-q2/v1", "case": "Q2", "records": records, "lifecycle": lifecycle}

    def _q3_receipts(self) -> list[dict[str, object]]:
        receipts = []; self.q3_transcripts: dict[str, list[dict[str, object]]] = {}
        for index, launch in enumerate(("A1", "A2", "B1")):
            base = self.q0_time + timedelta(minutes=3, seconds=index * 10); session = f"session-{launch}"; request_id = 20 + index * 2
            expression = "localStorage.setItem('u1-profile','A'); localStorage.getItem('u1-profile')" if index == 0 else "localStorage.getItem('u1-profile')"
            remote = {"type": "string", "value": "A"} if index < 2 else {"type": "object", "subtype": "null", "value": None}
            receipts.append({"schema": "dunton-helium-u1-q3-launch/v1", "launch": launch,
                "started_at": self.utc(base), "browser_exited_at": self.utc(base + timedelta(seconds=4)),
                "cleanup_finished_at": self.utc(base + timedelta(seconds=5)), "finished_at": self.utc(base + timedelta(seconds=6)),
                "profile_path": str(self.root / f"profiles/Q3-{'A' if index < 2 else 'B'}"), "raw_dir": str(self.root / f"raw/q03/launch-{launch.lower()}"),
                "fixture_state_ref": str(self.root / f"raw/q03/state-{index}.json"), "browser_pid": 301 + index,
                "browser_process_group": 301 + index, "browser_port": 23001 + index, "fixture_pid": 501 + index,
                "fixture_process_group": 501 + index, "fixture_port": 24001 + index, "target_id": f"target-{launch}", "session_id": session,
                "transcript_ref": str(self.root / f"raw/q03/launch-{launch.lower()}/cdp.jsonl"), "transcript_sha256": "0" * 64,
                "transcript_count": 1, "transcript_first_index": 0, "transcript_last_index": 0,
                "readiness": {"page_enable": {"request": {"id": request_id - 3, "method": "Page.enable", "params": {}, "sessionId": session}, "response": {"id": request_id - 3, "result": {}, "sessionId": session}},
                              "lifecycle": {"request": {"id": request_id - 2, "method": "Page.setLifecycleEventsEnabled", "params": {"enabled": True}, "sessionId": session}, "response": {"id": request_id - 2, "result": {}, "sessionId": session}},
                              "navigate": {"request": {"id": request_id - 1, "method": "Page.navigate", "params": {"url": "https://example.com/"}, "sessionId": session}, "response": {"id": request_id - 1, "result": {"frameId": f"frame-{launch}", "loaderId": f"loader-{launch}"}, "sessionId": session}},
                              "commit": {"method": "Page.frameNavigated", "params": {"frame": {"id": f"frame-{launch}", "loaderId": f"loader-{launch}", "url": "https://example.com/"}, "type": "Navigation"}, "sessionId": session},
                              "load_event": {"method": "Page.lifecycleEvent", "params": {"frameId": f"frame-{launch}", "loaderId": f"loader-{launch}", "name": "load", "timestamp": float(index + 1)}, "sessionId": session}},
                "evaluation": {"request": {"id": request_id, "method": "Runtime.evaluate", "params": {"expression": expression, "returnByValue": True, "awaitPromise": True}, "sessionId": session},
                               "response": {"id": request_id, "result": {"result": remote}, "sessionId": session}},
                "browser_close": {"request": {"id": request_id + 1, "method": "Browser.close", "params": {}},
                                  "response": {"id": request_id + 1, "result": {}}},
                **{key: True for key in ("natural_exit", "browser_process_absent", "browser_group_absent", "fixture_process_absent", "fixture_group_absent", "browser_listener_absent", "fixture_listener_absent")}})
            receipt = receipts[-1]; rows: list[dict[str, object]] = []
            def record(kind: str, message: dict[str, object]) -> None:
                encoded = json.dumps(message, sort_keys=True, separators=(",", ":")).encode()
                rows.append({"index": len(rows), "at": self.utc(base + timedelta(milliseconds=len(rows))), "kind": kind, "message": message, "sha256": hashlib.sha256(encoded).hexdigest()})
            def exchange(request: dict[str, object], response: dict[str, object]) -> None:
                record("request", request); record("response", response)
            target = {"targetId": receipt["target_id"], "type": "page", "title": "Example Domain", "url": "https://example.com/", "attached": False}
            background = {"targetId": f"background-{launch}", "type": "service_worker", "title": "uBlock Origin", "url": "chrome-extension://uBlock/background.js", "attached": False}
            record("request", {"id": 1, "method": "Target.setDiscoverTargets", "params": {"discover": True}})
            record("event", {"method": "Target.targetCreated", "params": {"targetInfo": target}}); record("event", {"method": "Target.targetCreated", "params": {"targetInfo": background}})
            record("response", {"id": 1, "result": {}})
            record("request", {"id": 2, "method": "Target.setAutoAttach", "params": {"autoAttach": True, "waitForDebuggerOnStart": False, "flatten": True}})
            for info, attached_session in ((target, session), (background, f"background-session-{launch}")):
                record("event", {"method": "Target.targetInfoChanged", "params": {"targetInfo": {**info, "attached": True}}})
                record("event", {"method": "Target.attachedToTarget", "params": {"sessionId": attached_session, "targetInfo": {**info, "attached": True}, "waitingForDebugger": False}})
            record("response", {"id": 2, "result": {}})
            exchange({"id": 3, "method": "Target.getTargets", "params": {}}, {"id": 3, "result": {"targetInfos": [{**background, "attached": True}, {**target, "attached": True}]}})
            record("request", receipt["readiness"]["page_enable"]["request"])
            record("event", {"method": "Page.frameStartedNavigating", "params": {"frameId": target["targetId"], "loaderId": f"prior-loader-{launch}", "navigationType": "differentDocument", "url": "https://example.com/"}, "sessionId": session})
            record("response", receipt["readiness"]["page_enable"]["response"])
            record("request", receipt["readiness"]["lifecycle"]["request"])
            for name in ("commit", "DOMContentLoaded", "load", "networkAlmostIdle", "networkIdle"):
                record("event", {"method": "Page.lifecycleEvent", "params": {"frameId": target["targetId"], "loaderId": f"prior-loader-{launch}", "name": name, "timestamp": float(index + 1)}, "sessionId": session})
            record("response", receipt["readiness"]["lifecycle"]["response"])
            record("request", receipt["readiness"]["navigate"]["request"])
            record("event", {"method": "Page.frameStartedNavigating", "params": {"frameId": f"frame-{launch}", "url": "https://example.com/", "loaderId": f"loader-{launch}", "navigationType": "differentDocument"}, "sessionId": session})
            record("response", receipt["readiness"]["navigate"]["response"])
            record("event", receipt["readiness"]["commit"])
            record("event", {"method": "Page.domContentEventFired", "params": {"timestamp": float(index + 1)}, "sessionId": session})
            record("event", {"method": "Page.lifecycleEvent", "params": {"frameId": f"frame-{launch}", "loaderId": f"loader-{launch}", "name": "DOMContentLoaded", "timestamp": float(index + 1)}, "sessionId": session})
            record("event", {"method": "Page.loadEventFired", "params": {"timestamp": float(index + 1)}, "sessionId": session})
            record("event", receipt["readiness"]["load_event"])
            record("event", {"method": "Page.frameStoppedLoading", "params": {"frameId": f"frame-{launch}"}, "sessionId": session})
            exchange(receipt["evaluation"]["request"], receipt["evaluation"]["response"]); exchange(receipt["browser_close"]["request"], receipt["browser_close"]["response"])
            content = b"".join((json.dumps(row, sort_keys=True, separators=(",", ":")) + "\n").encode() for row in rows)
            transcript_ref = self.add_raw("Q3", f"launch-{launch.lower()}/cdp.jsonl", content); Path(transcript_ref).chmod(0o600)
            receipt.update({"transcript_ref": transcript_ref, "transcript_sha256": hashlib.sha256(content).hexdigest(), "transcript_count": len(rows), "transcript_first_index": 0, "transcript_last_index": len(rows) - 1})
            self.q3_transcripts[launch] = rows
        return receipts

    def _build_observations(self) -> None:
        q = self.packet["cases"]
        source_pair = self.u0_source["selected_pair"]
        chromium = self.u0_source["verified_dependency_facts"]["chromium"]
        run = self.u0_run
        q["Q0"]["observations"] = {
            "candidate_root": self.u0_retained["durable_retention_root"],
            **runner.q0_authority_observations(self.u0_source),
            "chromium_version": chromium["version"], "chromium_revision": chromium["commit"],
            "build_procedure_sha256": run["bundle_and_fetch_audit"]["procedure_sha256"],
            "app_sha256": run["bundle_and_fetch_audit"]["application_sha256"], "executable_sha256": run["application"]["executable_sha256"],
            "app_tree_sha256": run["application"]["bundle_manifest_sha256"], "dmg_sha256": run["dmg"]["sha256"],
            "freshness_checked_at": self.utc(self.q0_time),
            "gitlink_authority_ref": self.add_raw("Q0", "gitlink-authority.txt", f'160000 commit {source_pair["core"]["commit"]}\thelium-chromium\n'.encode()),
            "pre_checkout_status_ref": self.add_raw("Q0", "pre-status.txt", b""), "post_checkout_status_ref": self.add_raw("Q0", "post-status.txt", b""),
        }
        samples_path = self.root / "raw" / "q01" / "process-samples.csv"
        samples_path.parent.mkdir(parents=True, exist_ok=True)
        with samples_path.open("w", newline="", encoding="utf-8") as stream:
            writer = csv.DictWriter(stream, fieldnames=["sample_index", "after_settle", "cpu", "rss_bytes"]); writer.writeheader()
            for index in range(1, 31): writer.writerow({"sample_index": index, "after_settle": "true", "cpu": index, "rss_bytes": index * 100})
        sample_ref = self.add_raw("Q1", "process-samples.csv", file_bytes(samples_path))
        u0_manifest_path = Path(next(item["path"] for item in self.u0_retained["artifacts"] if item["id"] == run["application"]["bundle_manifest_artifact_id"]))
        with u0_manifest_path.open(encoding="utf-8") as stream:
            u0_rows = [json.loads(line) for line in stream]
        executable_path = Path(next(item["path"] for item in self.u0_retained["artifacts"] if item["id"] == run["application"]["artifact_id"]))
        dmg_path = Path(next(item["path"] for item in self.u0_retained["artifacts"] if item["id"] == run["dmg"]["artifact_id"]))
        canonical = {"app_bytes": sum(row["bytes"] for row in u0_rows if row["type"] == "file"),
                     "executable_bytes": executable_path.stat().st_size, "app_tree_bytes": u0_manifest_path.stat().st_size,
                     "dmg_bytes": dmg_path.stat().st_size, "app_sha256": run["bundle_and_fetch_audit"]["application_sha256"],
                     "executable_sha256": run["application"]["executable_sha256"],
                     "app_tree_sha256": run["application"]["bundle_manifest_sha256"], "dmg_sha256": run["dmg"]["sha256"]}
        measurement = {"schema": "dunton-helium-u1-measurement/v1", "started_at": self.utc(self.q0_time + timedelta(minutes=1)),
                       "cdp_ready_at": self.utc(self.q0_time + timedelta(minutes=1, milliseconds=100)),
                       "https_ready_at": self.utc(self.q0_time + timedelta(minutes=1, milliseconds=250)),
                       "launch_to_cdp_ms": 100.0, "launch_to_first_https_ms": 250.0,
                       "settle_seconds": 5, "sample_interval_seconds": 1, "sample_count": 30, "artifact_binding": canonical,
                       "lifecycle": {"case": "Q1", "started_at": self.utc(self.q0_time + timedelta(minutes=1)),
                           "browser_exited_at": self.utc(self.q0_time + timedelta(minutes=1, seconds=31)),
                           "cleanup_finished_at": self.utc(self.q0_time + timedelta(minutes=1, seconds=32)),
                           "finished_at": self.utc(self.q0_time + timedelta(minutes=1, seconds=33)),
                           "profile_path": str(self.root / "profiles/Q1"), "raw_dir": str(self.root / "raw/q01"),
                           "fixture_state_ref": str(self.root / "cases/q1/fixture-state"),
                           "browser_pid": 4101, "browser_process_group": 5101, "browser_port": 24101,
                           "fixture_pid": 6101, "fixture_process_group": 7101, "fixture_port": 25101,
                           "natural_exit": True, "browser_process_absent": True, "browser_group_absent": True,
                           "fixture_process_absent": True, "fixture_group_absent": True, "browser_listener_absent": True,
                           "fixture_listener_absent": True, "profile_removed": True, "fixture_state_removed": True}}
        self.add_raw("Q1", "measurements.json", (json.dumps(measurement, sort_keys=True, separators=(",", ":")) + "\n").encode())
        constants = chromium_netlog_constants()
        netlog = chromium_netlog(
            chromium_netlog_event(constants, "TCP_CONNECT_ATTEMPT", "PHASE_BEGIN",
                                  params={"address": "127.0.0.1:443"}, source_type_name="SOCKET"),
            chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN",
                                  params={"url": "https://example.com/"}, source_id=-2),
            chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN",
                                  params={"url": "https://services.helium.imput.net/"}, source_id=-3),
            chromium_netlog_event(constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN",
                                  params={"url": "https://updates.invalid/"}, source_id=-4),
            constants=constants,
        )
        netlog_ref = self.add_raw("Q1", "netlog.json", (json.dumps(netlog) + "\n").encode())
        samples = [{"sample_index": index, "after_settle": True, "cpu": index, "rss_bytes": index * 100} for index in range(1, 31)]
        q["Q1"]["observations"] = derive_u1.derive_q1(measurement, samples, netlog, canonical,
            self.matrix["case_contracts"]["Q1"], sample_ref, netlog_ref)

        q2_receipt = self._q2_receipt(); q2_records = q2_receipt.pop("records")
        transcript_bytes = b"".join((json.dumps(row, sort_keys=True, separators=(",", ":")) + "\n").encode() for row in q2_records)
        transcript_ref = self.add_raw("Q2", "cdp-transcript.jsonl", transcript_bytes)
        Path(transcript_ref).chmod(0o600)
        q2_receipt.update({"transcript_ref": transcript_ref, "transcript_sha256": hashlib.sha256(transcript_bytes).hexdigest(),
                           "transcript_count": len(q2_records), "transcript_first_index": 0,
                           "transcript_last_index": len(q2_records) - 1})
        self.add_raw("Q2", "result.json", (json.dumps(q2_receipt, sort_keys=True, separators=(",", ":")) + "\n").encode())
        q["Q2"]["observations"] = derive_u1.derive_q2(q2_receipt, q2_records)
        q3_receipts = self._q3_receipts()
        for index, receipt in enumerate(q3_receipts):
            self.add_raw("Q3", f"state-{index}.json", (json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n").encode())
        teardown = {"schema": "dunton-helium-u1-q3-teardown/v1", "started_at": self.utc(self.q0_time + timedelta(minutes=3, seconds=27)), "finished_at": self.utc(self.q0_time + timedelta(minutes=3, seconds=28)), "launches": [{key: receipt[key] for key in ("launch", "profile_path", "raw_dir", "fixture_state_ref", "browser_pid", "browser_process_group", "browser_port", "fixture_pid", "fixture_process_group", "fixture_port")} for receipt in q3_receipts], "profiles_removed": [True, True, True], "fixture_states_removed": [True, True, True]}
        self.add_raw("Q3", "teardown.json", (json.dumps(teardown, sort_keys=True, separators=(",", ":")) + "\n").encode())
        q["Q3"]["observations"] = derive_u1.derive_q3(q3_receipts, teardown, [self.q3_transcripts[label] for label in ("A1", "A2", "B1")])
        q4_captures = {}
        for phase, count in (("install", 6), ("buttons", 4)):
            for transition in range(1, count + 1):
                for position in ("before", "after"):
                    name = f"{phase}-{transition:02d}-{position}.png"; q4_captures[name] = self.add_raw("Q4", name, f"{name}\n".encode())
        target_path = str((HERE / "fixtures/extension/target").resolve())
        q4_specs = (("install-01", "install", "activate-application", "Helium", "AXApplication", "", "", "AXRaise"),
                    ("install-02", "install", "navigate-extensions", "Helium", "AXApplication", "chrome://extensions", "Command-L;chrome://extensions;Return", "AXKeystroke"),
                    ("install-03", "install", "enable-developer-mode", "Developer mode", "AXCheckBox", "", "", "AXPress"),
                    ("install-04", "install", "load-unpacked", "Load unpacked", "AXButton", "", "", "AXPress"),
                    ("install-05", "install", "choose-target-path", "Helium", "AXApplication", target_path, f"Command-Shift-G;{target_path};Return", "AXKeystroke"),
                    ("install-06", "install", "open-target", "Open", "AXButton", "", "", "AXPress"),
                    ("buttons-01", "buttons", "disable", "Disable U1 target", "AXButton", "", "", "AXPress"),
                    ("buttons-02", "buttons", "enable", "Enable U1 target", "AXButton", "", "", "AXPress"),
                    ("buttons-03", "buttons", "uninstall", "Uninstall U1 target", "AXButton", "", "", "AXPress"),
                    ("buttons-04", "buttons", "confirm-uninstall", "Remove", "AXButton", "", "", "AXPress"))
        q4_steps = []
        for sequence, (base, phase, action, label, role, input_value, keystroke, observed_action) in enumerate(q4_specs, 1):
            before_ref, after_ref = q4_captures[f"{base}-before.png"], q4_captures[f"{base}-after.png"]
            q4_steps.append({"sequence": sequence, "phase": phase, "action": action, "label": label, "selector": f"{role}:{label}", "input": input_value, "keystroke": keystroke, "observed_role": role, "observed_title": label, "observed_description": "", "observed_keystroke": keystroke, "observed_action": observed_action, "observed_at": self.utc(self.q0_time + timedelta(minutes=4, seconds=sequence)), "before_screenshot_ref": before_ref, "before_screenshot_sha256": file_digest(Path(before_ref)), "after_screenshot_ref": after_ref, "after_screenshot_sha256": file_digest(Path(after_ref)), "screenshot_ref": after_ref, "screenshot_sha256": file_digest(Path(after_ref)), "result": "success"})
        q4 = {"accessibility_authority": True, "application_activated": True, "controller_fixture_id": "egfmphilkdkjoliocegljofkbacfcnnj", "controller_fixture_sha256": "6223b5a050bdf03a0cdfe6dc5da825b54aa0b363d3895f72c24003a5da758dfc", "target_fixture_id": "oigbcjjdhkemknikiacjmpiblndlegld", "target_fixture_sha256": "c8c4216d887e7a7e4f9e44676e573311c19e7a642f3b43ebf5ead6d9bfeea5ce", "ui_steps": q4_steps, "persistence": {"controller_only_later_launches": True, "target_enabled": True}, "disable": {"user_gesture": True, "from": "enabled", "to": "disabled"}, "enable": {"user_gesture": True, "from": "disabled", "to": "enabled"}, "confirmation_seen": True, "confirmation_accepted": True, "post_uninstall": {"controller_only": True, "target_absent": True}, "launch_facts": {"install_method": "load-unpacked-ui", "install_witnessed": True, "later_launches_controller_only": True}, "resource_facts": {"isolated_profile": True, "isolated_process": True, "isolated_port": True, "isolated_evidence_dir": True}, "teardown_facts": {"process_absent": True, "listener_absent": True, "fixture_state_removed": True}, "started_at": self.utc(self.q0_time + timedelta(minutes=4)), "finished_at": self.utc(self.q0_time + timedelta(minutes=4, seconds=11))}
        install = {"schema": "dunton-helium-u1-extension-install/v1", **{key: q4[key] for key in ("controller_fixture_id", "controller_fixture_sha256", "target_fixture_id", "target_fixture_sha256", "persistence", "disable", "enable", "launch_facts", "resource_facts")}}
        uninstall = {"schema": "dunton-helium-u1-extension-uninstall/v1", "confirmation": {"seen": True, "accepted": True, "affirmative": {"role": "AXButton", "title": "Remove", "description": "Remove this extension", "keystroke": "", "action": "AXPress"}, "cancellations": [{"role": "AXButton", "title": "Cancel", "description": "Cancel removal", "keystroke": "", "action": "AXPress"}], "screenshot_ref": q4_captures["buttons-04-before.png"], "screenshot_sha256": file_digest(Path(q4_captures["buttons-04-before.png"])), "acceptance_screenshot_ref": q4_captures["buttons-04-after.png"], "acceptance_screenshot_sha256": file_digest(Path(q4_captures["buttons-04-after.png"]))}, "post_uninstall": q4["post_uninstall"], "teardown_facts": q4["teardown_facts"]}
        q4["ui_install_receipt_ref"] = self.add_raw("Q4", "install.json", (json.dumps(install, sort_keys=True, separators=(",", ":")) + "\n").encode())
        q4["uninstall_confirmation_receipt_ref"] = self.add_raw("Q4", "uninstall.json", (json.dumps(uninstall, sort_keys=True, separators=(",", ":")) + "\n").encode())
        q["Q4"]["observations"] = q4
        def add_transcript(case: str, rows: list[dict[str, object]]) -> tuple[str, str]:
            body = b"".join((json.dumps(row, sort_keys=True, separators=(",", ":")) + "\n").encode() for row in rows)
            return self.add_raw(case, "cdp-transcript.jsonl", body), hashlib.sha256(body).hexdigest()
        q5_shot = self.add_raw("Q5", "download-ui.png"); q5_digest = "d0f57b1b6eaa0137e96b3957ca1177b612412c2bc1abf3134d31c061af254691"
        q5_events = [{"method": "Browser.downloadWillBegin", "guid": "g", "url": "http://127.0.0.1/download.txt", "suggestedFilename": "u1-download.txt"}, {"method": "Browser.downloadProgress", "guid": "g", "state": "completed"}]
        q5_rows = bound_transcript((("request", {"id": 2, "method": "Browser.setDownloadBehavior", "params": {"behavior": "allow", "downloadPath": "/tmp/downloads", "eventsEnabled": True}}), ("response", {"id": 2, "result": {}}), *(('event', {"method": event["method"], "params": {key: value for key, value in event.items() if key != "method"}}) for event in q5_events)))
        q5_transcript, q5_transcript_sha = add_transcript("Q5", q5_rows)
        q5_raw = {"schema": "dunton-helium-u1-download/v1", "anchor": {"action": "native-accessibility-click", "href": "/download.txt", "download": "u1-download.txt", "selector": "AXLink:download", "observed_at": "2026-08-25T12:00:03Z"}, "content_disposition": 'attachment; filename="u1-download.txt"', "events": q5_events, "presentation": {"authority": "native-accessibility-inspected", "selector": "AXDownload:u1-download.txt", "observed_at": "2026-08-25T12:00:20Z", "screenshot_ref": q5_shot, "screenshot_sha256": file_digest(Path(q5_shot))}, "file": {"name": "u1-download.txt", "bytes": 30, "sha256": q5_digest}, "removed": True, "teardown": True, "transcript_ref": q5_transcript, "transcript_sha256": q5_transcript_sha, "primary_target_id": "p", "primary_session_id": "s"}
        self.add_raw("Q5", "download.json", (json.dumps(q5_raw) + "\n").encode()); q["Q5"]["observations"] = derive_u1.derive_q5(q5_raw, q5_rows)
        probe = {"streams": [{"codec_name": "vp9", "codec_type": "video"}, {"codec_name": "opus", "codec_type": "audio"}]}; probe_bytes = (json.dumps(probe) + "\n").encode(); probe_ref = self.add_raw("Q6", "media-streams.json", probe_bytes)
        q6_extra: list[tuple[str, dict[str, object]]] = []
        q6_extra.extend((("request", {"id": 2, "method": "Runtime.addBinding", "params": {"name": "u1MediaEnded"}, "sessionId": "s"}), ("response", {"id": 2, "result": {}, "sessionId": "s"})))
        q6_requests = [(runner.Q6_LISTENER_EXPRESSION, {"type": "boolean", "value": True}), *[(value, {"type": "boolean", "value": True}) for value in runner.Q6_EXPRESSIONS]]
        for request_id, (expression, remote) in enumerate(q6_requests, 3):
            params = {"expression": expression, "returnByValue": True, **({} if expression == runner.Q6_LISTENER_EXPRESSION else {"awaitPromise": True})}
            q6_extra.extend((("request", {"id": request_id, "method": "Runtime.evaluate", "params": params, "sessionId": "s"}), ("response", {"id": request_id, "result": {"result": remote}, "sessionId": "s"})))
        q6_extra.append(("event", {"method": "Runtime.bindingCalled", "params": {"name": "u1MediaEnded", "payload": "ended", "executionContextId": 1}, "sessionId": "s"}))
        q6_extra.extend((("request", {"id": 7, "method": "Runtime.evaluate", "params": {"expression": runner.Q6_DIGEST_EXPRESSION, "returnByValue": True, "awaitPromise": True}, "sessionId": "s"}), ("response", {"id": 7, "result": {"result": {"type": "string", "value": "d" * 64}}, "sessionId": "s"})))
        q6_rows = bound_transcript(q6_extra); q6_transcript, q6_transcript_sha = add_transcript("Q6", q6_rows)
        q6_raw = {"schema": "dunton-helium-u1-media/v1", "fixture_sha256": "d" * 64, "served_media_sha256": "d" * 64, "ffprobe_ref": probe_ref, "ffprobe_sha256": hashlib.sha256(probe_bytes).hexdigest(), "evaluations": [{"expression": expression, "result": True} for expression in runner.Q6_EXPRESSIONS], "ended_event": True, "decoder_error_count": 0, "teardown": True, "transcript_ref": q6_transcript, "transcript_sha256": q6_transcript_sha, "primary_target_id": "p", "primary_session_id": "s"}
        self.add_raw("Q6", "media.json", (json.dumps(q6_raw) + "\n").encode()); q["Q6"]["observations"] = derive_u1.derive_q6(q6_raw, probe, q6_rows)
        interstitial = self.add_raw("Q7", "interstitial.png"); self.add_raw("Q7", "tls.crt")
        invalid_url = "https://127.0.0.1:24443/"; certificate_event = {"eventId": 7, "errorType": "net::ERR_CERT_AUTHORITY_INVALID", "requestURL": invalid_url}
        witness_bytes = (json.dumps({"certificate_event": certificate_event, "observed_at": "2026-08-25T12:00:14Z"}, sort_keys=True, separators=(",", ":")) + "\n").encode(); witness = self.add_raw("Q7", "witness.json", witness_bytes)
        q7_methods = ["Security.enable", "Page.enable", "Page.navigate", "Runtime.evaluate", "Browser.close"]
        q7_raw = {"schema": "dunton-helium-u1-tls/v1", "trusted": {"initial_url": "https://example.com/", "final_url": "https://example.com/", "title": "Example Domain", "security_state": "secure", "launch_monotonic": 1.0, "ready_monotonic": 2.0, "netlog_classification": "iana-test-site"}, "openssl_command": ["/usr/bin/openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-keyout", str(self.root / "raw/q07/tls.key"), "-out", str(self.root / "raw/q07/tls.crt"), "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1"], "invalid": {"url": invalid_url, "certificate_error": True, "security_state": "certificate-interstitial", "page_identity": {"title": "Privacy error", "url": invalid_url, "body": "Your connection is not private"}, "interstitial_screenshot_ref": interstitial, "interstitial_screenshot_sha256": file_digest(Path(interstitial)), "witness_ref": witness, "witness_sha256": file_digest(Path(witness)), "handler_request_count": 0}, "launch_flags": ["--use-mock-keychain"], "launch_argv": ["/app/Helium", "--use-mock-keychain", "https://example.com/"], "cdp_methods": q7_methods, "private_key_predelete_sha256": "1" * 64, "private_key_absent": True, "trust_store_mutated": False, "teardown": True, "primary_target_id": "p", "primary_session_id": "s"}
        q7_rows = realistic_q7_transcript(q7_raw); q7_transcript, q7_transcript_sha = add_transcript("Q7", q7_rows); q7_raw.update({"transcript_ref": q7_transcript, "transcript_sha256": q7_transcript_sha})
        q7_constants = chromium_netlog_constants()
        q7_netlog = chromium_netlog(chromium_netlog_event(
            q7_constants, "URL_REQUEST_START_JOB", "PHASE_BEGIN", params={"url": "https://example.com/"},
        ), constants=q7_constants); q7_netlog_bytes = (json.dumps(q7_netlog) + "\n").encode(); q7_netlog_ref = self.add_raw("Q7", "netlog.json", q7_netlog_bytes)
        q7_raw["trusted"].update({"netlog_ref": q7_netlog_ref, "netlog_sha256": hashlib.sha256(q7_netlog_bytes).hexdigest()})
        self.add_raw("Q7", "tls.json", (json.dumps(q7_raw) + "\n").encode()); q["Q7"]["observations"] = derive_u1.derive_q7(q7_raw, q7_rows)
        native_capture_bytes = b"#!/bin/sh\n/usr/bin/ditto -x -k \"$1\" \"$2\"\n"
        q8_script = self.add_raw("Q8", "capture.sh", native_capture_bytes)
        q8_ax_bytes = b"-- bounded canonical Q8 AX collector\n"
        q8_ax_ref = self.add_raw("Q8", "ax-capture.applescript", q8_ax_bytes)
        q8_transcript_rows = []
        captures = []
        roles = ("AXTab", "AXTextField", "AXButton", "AXButton", "AXButton")
        operations = ("Control-Tab", "Command-L", "VoiceOver-Control-Option-Space", "VoiceOver-Control-Option-Space", "VoiceOver-Control-Option-Space")
        for index, (control_name, role, operation) in enumerate(zip(("tab strip", "omnibox", "profile control", "extension UI", "download UI"), roles, operations, strict=True), 1):
            before = self.add_raw("Q8", f"control-{index:02d}-before.png", f"q8-{index}-before".encode())
            after = self.add_raw("Q8", f"control-{index:02d}-after.png", f"q8-{index}-after".encode())
            script = q8_ax_bytes.decode(); script_sha = hashlib.sha256(q8_ax_bytes).hexdigest()
            observed_at = self.utc(self.q0_time + timedelta(minutes=8, seconds=index * 3))
            before_state = {"role": role, "title": f"Observed {index}", "description": "", "value": "", "focused": False, "visible": True}
            after_state = {**before_state, "focused": True}
            if control_name == "tab strip":
                before_state.update({"title": "Tab A", "value": "selected"}); after_state.update({"title": "Tab B", "value": "selected"})
                postcondition = {"kind": "selected-tab-change", "prior_identity": "AXTab:Tab A", "result_identity": "AXTab:Tab B"}
            elif control_name == "omnibox":
                postcondition = {"kind": "focus-transition", "prior_identity": "AXTab:Tab B", "result_identity": "AXTextField:Observed 2"}
            else:
                label = {"profile control": "Profile menu", "extension UI": "Extensions popover", "download UI": "Downloads window"}[control_name]
                postcondition = {"kind": "surface-appeared", "surface_role": "AXWindow", "surface_label": label,
                    "surface_window": f"window-{index}", "before_visible": False, "after_visible": True}
            state_fields = lambda value: [str(value[key]).lower() if type(value[key]) is bool else value[key] for key in ("role", "title", "description", "value", "focused", "visible")]
            post_fields = [str(value).lower() if type(value) is bool else value for value in postcondition.values()]
            stdout = chr(30).join(["true", "true", *state_fields(before_state), *state_fields(after_state), *post_fields]) + "\n"
            q8_transcript_rows.append({"sequence": index, "control": control_name, "focus_position": index,
                "keyboard_operation": operation, "osascript_path": "/usr/bin/osascript", "script_ref": q8_ax_ref,
                "script": script, "script_bytes": len(q8_ax_bytes), "script_sha256": script_sha,
                "started_at": self.utc(self.q0_time + timedelta(minutes=8, seconds=index * 3 - 2)),
                "finished_at": observed_at, "rc": 0, "stdout": stdout, "voiceover_process_running": True,
                "voiceover_enabled": True, "before": before_state, "after": after_state, "postcondition": postcondition})
            captures.append((before, after, observed_at))
        controls = derive_u1.derive_q8_controls(q8_transcript_rows, q8_ax_ref, q8_ax_bytes)
        machine_controls = []
        for control, row, (before, after, observed_at) in zip(controls, q8_transcript_rows, captures, strict=True):
            machine_controls.append({**control, "script_sha256": row["script_sha256"], "observed_at": observed_at,
                "before_capture_ref": before, "before_capture_sha256": file_digest(Path(before)),
                "after_capture_ref": after, "after_capture_sha256": file_digest(Path(after))})
        q8_transcript_bytes = b"".join((json.dumps(row, sort_keys=True, separators=(",", ":")) + "\n").encode() for row in q8_transcript_rows)
        q8_transcript = self.add_raw("Q8", "transcript.jsonl", q8_transcript_bytes)
        q8_staged = "/Users/Shared/Helium-U1/native-run-01/Helium.app"
        accessibility = {"schema": "dunton-helium-u1-accessibility-evidence/v2", "fresh_account_attestation": True,
            "run_nonce": "native-run-01", "candidate_app_sha256": q["Q0"]["observations"]["app_sha256"],
            "candidate_executable_sha256": q["Q0"]["observations"]["executable_sha256"],
            "launch_argv": ["/usr/bin/open", "-W", "-n", q8_staged], "capture_script_ref": q8_script,
            "capture_script_sha256": file_digest(Path(q8_script)), "transcript_ref": q8_transcript,
            "transcript_sha256": hashlib.sha256(q8_transcript_bytes).hexdigest(), "voiceover_enabled": True,
            "controls": machine_controls, "witness_role": "founder",
            "started_at": self.utc(self.q0_time + timedelta(minutes=8)),
            "finished_at": self.utc(self.q0_time + timedelta(minutes=8, seconds=30))}
        q["Q8"]["observations"] = {"accessibility_receipt_ref": self.add_raw("Q8", "accessibility.json", (json.dumps(accessibility, sort_keys=True, separators=(",", ":")) + "\n").encode()), "voiceover_enabled": True, "controls": controls, "witness_role": "founder", "started_at": self.utc(self.q0_time + timedelta(minutes=8)), "finished_at": self.utc(self.q0_time + timedelta(minutes=8, seconds=30))}
        enabled = {"blocked_request": False, "blocked_execution": False, "allowed_request": True, "allowed_execution": True}; disabled = {key: True for key in enabled}
        filter_text = "\n".join(runner.Q9_FILTER_LINES); fixture_url = "http://127.0.0.1:24109/q9"
        nonces = {name: f"{index:016x}" for index, name in enumerate(("enabled-1", "disabled", "enabled-2", "cleanup"), 1)}
        phase_urls = {name: f"{fixture_url}?phase={name}-{nonce}" for name, nonce in nonces.items()}
        dashboard = f"chrome-extension://{runner.Q9_COMPONENT_ID}/dashboard.html#1p-filters.html"
        q9_specs = [
            ("navigate-filters", runner._native_omnibox_script(dashboard), "AXTextField", "Helium", "", "", "Command-L", "AXKeystroke"),
            ("set-filters", runner._q9_editor_script(filter_text), "AXTextArea", "My filters", "My filters", filter_text, "", "AXKeystroke"),
            ("apply-filters", runner._native_named_script("Apply changes"), "AXButton", "Apply changes", "", "", "", "AXPress"),
            ("open-fixture", runner._native_omnibox_script(fixture_url), "AXTextField", "Helium", "", "", "Command-L", "AXKeystroke"),
            ("open-toolbar", runner._native_named_script("uBlock Origin", contains=True), "AXButton", "uBlock Origin", "", "", "", "AXPress"),
            ("observe-power", runner._native_named_script("power", contains=True, action="AXObserve"), "AXButton", "power", "disable uBlock Origin", "", "", "AXObserve"),
            ("normalize-enabled", runner._q9_restore_power_script("enabled"), "AXButton", "power", "disable uBlock Origin", "before=enabled;after=enabled", "", "AXObserve"),
            ("navigate-enabled-1", runner._native_omnibox_script(phase_urls["enabled-1"]), "AXTextField", "Helium", "", "", "Command-L", "AXKeystroke"),
            ("open-toolbar-disable", runner._native_named_script("uBlock Origin", contains=True), "AXButton", "uBlock Origin", "", "", "", "AXPress"),
            ("disable", runner._native_named_script("power", contains=True), "AXButton", "power", "disable uBlock Origin", "", "", "AXPress"),
            ("navigate-disabled", runner._native_omnibox_script(phase_urls["disabled"]), "AXTextField", "Helium", "", "", "Command-L", "AXKeystroke"),
            ("open-toolbar-enable", runner._native_named_script("uBlock Origin", contains=True), "AXButton", "uBlock Origin", "", "", "", "AXPress"),
            ("enable", runner._native_named_script("power", contains=True), "AXButton", "power", "enable uBlock Origin", "", "", "AXPress"),
            ("navigate-enabled-2", runner._native_omnibox_script(phase_urls["enabled-2"]), "AXTextField", "Helium", "", "", "Command-L", "AXKeystroke"),
            ("cleanup-navigate-filters", runner._native_omnibox_script(dashboard), "AXTextField", "Helium", "", "", "Command-L", "AXKeystroke"),
            ("cleanup-remove-filters", runner._q9_editor_script(""), "AXTextArea", "My filters", "My filters", "", "", "AXKeystroke"),
            ("cleanup-apply", runner._native_named_script("Apply changes"), "AXButton", "Apply changes", "", "", "", "AXPress"),
            ("cleanup-open-fixture", runner._native_omnibox_script(fixture_url), "AXTextField", "Helium", "", "", "Command-L", "AXKeystroke"),
            ("cleanup-open-toolbar", runner._native_named_script("uBlock Origin", contains=True), "AXButton", "uBlock Origin", "", "", "", "AXPress"),
            ("cleanup-restore-original", runner._q9_restore_power_script("enabled"), "AXButton", "power", "disable uBlock Origin", "before=enabled;after=enabled", "", "AXObserve"),
            ("navigate-cleanup", runner._native_omnibox_script(phase_urls["cleanup"]), "AXTextField", "Helium", "", "", "Command-L", "AXKeystroke")]
        q9_steps = [self.native_step("Q9", index, *spec) for index, spec in enumerate(q9_specs, 1)]
        q9_extra: list[tuple[str, dict[str, object]]] = []
        for request_id, name in enumerate(("enabled-1", "disabled", "enabled-2", "cleanup"), 2):
            outcome = disabled if name in {"disabled", "cleanup"} else enabled
            q9_extra.extend((("request", {"id": request_id, "method": "Runtime.evaluate", "params": {"expression": runner.Q9_DOM_EXPRESSION, "returnByValue": True}, "sessionId": "s"}),
                             ("response", {"id": request_id, "result": {"result": {"type": "object", "value": {"ready": "complete", "url": phase_urls[name], "allowed": True, "blocked": outcome["blocked_execution"]}}}, "sessionId": "s"})))
        q9_rows = bound_transcript(q9_extra); q9_transcript, q9_transcript_sha = add_transcript("Q9", q9_rows)
        phases = []
        for index, name in enumerate(("enabled-1", "disabled", "enabled-2", "cleanup")):
            token = f"{name}-{nonces[name]}"; blocked = name in {"disabled", "cleanup"}
            reset_time = (17.5, 20.5, 23.5, 30.5)[index]
            reset = {"reset": True, "phase": token, "observed_monotonic": reset_time}
            records = [{"phase": token, "route": "/q9", "observed_monotonic": reset_time + .6},
                       {"phase": token, "route": "/allowed.js", "observed_monotonic": reset_time + .7}]
            if blocked: records.append({"phase": token, "route": "/blocked.js", "observed_monotonic": reset_time + .8})
            phases.append({"phase": name, "nonce": nonces[name], "url": phase_urls[name],
                "reset_url": fixture_url.removesuffix("/q9") + "/q9/reset?phase=" + token,
                "reset_record": reset, "reset_sha256": hashlib.sha256(json.dumps(reset, sort_keys=True, separators=(",", ":")).encode()).hexdigest(),
                "counters_url": fixture_url.removesuffix("/q9") + "/q9/counters?phase=" + token,
                "counters": {"allowed.js": 1, "blocked.js": 1 if blocked else 0},
                "counters_sha256": hashlib.sha256(json.dumps({"allowed.js": 1, "blocked.js": 1 if blocked else 0}, sort_keys=True, separators=(",", ":")).encode()).hexdigest(),
                "counters_observed_monotonic": reset_time + .9, "server_records": records,
                "server_records_sha256": hashlib.sha256(json.dumps(records, sort_keys=True, separators=(",", ":")).encode()).hexdigest(),
                "dom": {"url": phase_urls[name], "allowed": True, "blocked": blocked},
                "dom_sha256": hashlib.sha256(json.dumps({"url": phase_urls[name], "allowed": True, "blocked": blocked}, sort_keys=True, separators=(",", ":")).encode()).hexdigest(),
                "outcome": disabled if blocked else enabled,
                "observed_monotonic": (18.5, 21.5, 24.5, 31.5)[index]})
        q9_native_ref = str(self.root / "raw/q09/native-ui.json")
        q9_native = {"schema": "dunton-helium-u1-q9-native-ui/v2", "case_id": "Q9", "verdict": "PASS",
                     "preflight": self.native_invocation('tell application "System Events" to UI elements enabled', "true", 0, 1.0),
                     "activation": self.native_invocation('tell application "Helium" to activate', "", 0, 2.0),
                     "component_id": runner.Q9_COMPONENT_ID, "component_state": "enabled", "filter_lines": list(runner.Q9_FILTER_LINES),
                     "fixture_url": fixture_url, "phases": phases, "ui_steps": q9_steps,
                     "cleanup": {"filter_removed": True, "original_state_restored": True, "verified": True},
                     "launch_argv": ["/Applications/Helium.app/Contents/MacOS/Helium", "--remote-debugging-port=24109", fixture_url],
                     "primary_target_id": "p", "primary_session_id": "s", "transcript_ref": q9_transcript,
                     "transcript_sha256": q9_transcript_sha, "transcript_count": len(q9_rows), "receipt_ref": q9_native_ref}
        self.add_raw("Q9", "native-ui.json", (json.dumps(q9_native, sort_keys=True, separators=(",", ":")) + "\n").encode())
        q["Q9"]["observations"] = derive_u1.derive_q9(q9_native, q9_rows)
        q["Q9"]["observations"]["native_ui_receipt_sha256"] = file_digest(Path(q9_native_ref))
        wikipedia_row = {"s": "Wikipedia", "u": "https://en.wikipedia.org/wiki/Special:Search?search={searchTerms}", "ts": ["w"]}
        catalogue_bytes = ("[// JSONC fixture\n{\"s\":\"Other\",\"u\":\"https://example.com/?q={searchTerms}\",\"ts\":[\"x\"]},"
                           "{\"s\":\"Wikipedia\",\"u\":\"https:\\/\\/en.wikipedia.org\\/wiki\\/Special:Search?search={searchTerms}\",\"ts\":[\"w\"],},]\n").encode()
        catalogue_ref = self.add_raw("Q10", "bangs.json", catalogue_bytes)
        derived_url = "https://en.wikipedia.org/wiki/Special:Search?search=cats"
        row_digest = hashlib.sha256(json.dumps(wikipedia_row, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
        q10_specs = [("type-bang", runner._native_omnibox_script("!w cats", submit=False), "AXTextField", "Helium", "", "", "Command-L", "AXKeystroke"),
                     ("observe-suggestion", runner.q10_suggestion_script("Wikipedia", derived_url), "AXRow", f"Wikipedia {derived_url}", "", "", "", "AXObserve"),
                     ("press-return", runner._q4_application_script('tell application "System Events" to key code 36', "Return", "AXKeystroke"), "AXTextField", "Helium", "", "", "Return", "AXKeystroke"),
                     ("capture-loaded", runner._q4_application_script('tell application "Helium" to activate', "", "AXRaise"), "AXApplication", "Helium", "", "", "", "AXRaise")]
        q10_steps = [self.native_step("Q10", index, *spec) for index, spec in enumerate(q10_specs, 1)]
        final_url = "https://en.wikipedia.org/wiki/Cat"
        q10_extra = [("event", {"method": "Network.requestWillBeSent", "params": {"type": "Document", "requestId": "document-1", "request": {"url": derived_url}}, "sessionId": "s"}),
                     ("event", {"method": "Network.requestWillBeSent", "params": {"type": "Document", "requestId": "document-1", "request": {"url": final_url}, "redirectResponse": {"url": derived_url, "status": 302}}, "sessionId": "s"}),
                     ("event", {"method": "Network.responseReceived", "params": {"type": "Document", "requestId": "document-1", "response": {"url": final_url, "status": 200}}, "sessionId": "s"}),
                     ("request", {"id": 2, "method": "Runtime.evaluate", "params": {"expression": runner.Q10_LOCATION_EXPRESSION, "returnByValue": True}, "sessionId": "s"}),
                     ("response", {"id": 2, "result": {"result": {"type": "object", "value": {"url": final_url, "ready": "complete"}}}, "sessionId": "s"})]
        q10_rows = bound_transcript(q10_extra); q10_transcript, q10_transcript_sha = add_transcript("Q10", q10_rows)
        request_indices = [row["index"] for row in q10_rows if row["message"].get("method") == "Network.requestWillBeSent"]
        response_index = next(row["index"] for row in q10_rows if row["message"].get("method") == "Network.responseReceived")
        q10_native_ref = str(self.root / "raw/q10/native-ui.json")
        q10_native = {"schema": "dunton-helium-u1-q10-native-ui/v2", "case_id": "Q10", "verdict": "PASS",
            "preflight": self.native_invocation('tell application "System Events" to UI elements enabled', "true", 0, 1.0),
            "activation": self.native_invocation('tell application "Helium" to activate', "", 0, 2.0),
            "catalogue": {"url": runner.Q10_CATALOGUE_URL, "status": 200, "ref": "bangs.json", "bytes": len(catalogue_bytes),
                          "sha256": hashlib.sha256(catalogue_bytes).hexdigest(), "fetched_at": self.utc(self.q0_time), "root_count": 2,
                          "started_monotonic": 1.0, "finished_monotonic": 2.0, "deadline_seconds": 20.0,
                          "parser_facts": {"comments": True, "escapes": True, "trailing_commas": True, "schema_valid": True}},
            "selection": {"index": 1, "row": wikipedia_row, "row_sha256": row_digest}, "omnibox_input": "!w cats", "derived_url": derived_url,
            "ui_steps": q10_steps, "navigation": {"initial_request_url": derived_url, "final_url": final_url,
                "document_request_id": "document-1", "redirect_chain": [
                    {"request_event_index": request_indices[0], "url": derived_url, "redirect_status": None},
                    {"request_event_index": request_indices[1], "url": final_url, "redirect_status": 302}],
                "final_response": {"event_index": response_index, "request_id": "document-1", "url": final_url, "status": 200},
                "loaded_witness": {"url": final_url, "ready": "complete"}}, "cleanup": {"verified": True},
            "launch_argv": ["/Applications/Helium.app/Contents/MacOS/Helium", "--remote-debugging-port=24110"],
            "primary_target_id": "p", "primary_session_id": "s", "transcript_ref": q10_transcript,
            "transcript_sha256": q10_transcript_sha, "transcript_count": len(q10_rows), "receipt_ref": q10_native_ref}
        self.add_raw("Q10", "native-ui.json", (json.dumps(q10_native, sort_keys=True, separators=(",", ":")) + "\n").encode())
        q["Q10"]["observations"] = derive_u1.derive_q10(q10_native, q10_rows)
        q["Q10"]["observations"]["native_ui_receipt_sha256"] = file_digest(Path(q10_native_ref))
        staged = "/Users/Shared/Helium-U1/native-run-01/Helium.app"
        launch = ["open", "-W", "-n", staged]
        u0_manifest_path = Path(next(item["path"] for item in self.u0_retained["artifacts"] if item["id"] == run["application"]["bundle_manifest_artifact_id"]))
        entries = []
        with u0_manifest_path.open(encoding="utf-8") as stream:
            for line in stream:
                row = json.loads(line)
                entries.append({"path": row["path"], "type": row["type"], "mode": row["mode"], "bytes": row.get("bytes"), "sha256": row.get("sha256"), "target": row.get("target"), "xattrs_sha256": hashlib.sha256(b"[]").hexdigest()})
        manifest = {"schema": "dunton-helium-u1-app-manifest/v1", "u0_app_tree_sha256": run["application"]["bundle_manifest_sha256"], "entries": entries}
        manifest_bytes = (json.dumps(manifest, sort_keys=True, separators=(",", ":")) + "\n").encode()
        archive_manifest = {"schema": "dunton-helium-u1-archive-manifest/v1", "u0_app_tree_sha256": run["application"]["bundle_manifest_sha256"], "entries": [{key: entry[key] for key in ("path", "type", "mode", "bytes", "sha256", "target")} for entry in entries]}
        archive_manifest_bytes = (json.dumps(archive_manifest, sort_keys=True, separators=(",", ":")) + "\n").encode()
        payloads = {"Contents/Info.plist": b"synthetic plist\n", "Contents/MacOS/Helium": b"synthetic executable\n"}
        self.archive_projection = [
            (path, "file", mode, len(content), hashlib.sha256(content).hexdigest(), None)
            for path, mode, content in (("Contents/Info.plist", "0600", payloads["Contents/Info.plist"]), ("Contents/MacOS/Helium", "0700", payloads["Contents/MacOS/Helium"]))
        ] + [("Contents/Current", "symlink", "0700", None, None, "MacOS")]
        with tempfile.TemporaryDirectory() as source_directory:
            source = Path(source_directory) / "Helium.app"
            for path, content in payloads.items():
                target = source / path; target.parent.mkdir(parents=True, exist_ok=True); target.write_bytes(content)
            (source / "Contents/Current").symlink_to("MacOS")
            for directory, _, _ in os.walk(source): Path(directory).chmod(0o700)
            (source / "Contents/Info.plist").chmod(0o600); (source / "Contents/MacOS/Helium").chmod(0o700)
            os.chmod(source / "Contents/Current", 0o700, follow_symlinks=False)
            archive_path = Path(source_directory) / "transfer.zip"
            subprocess.run(["/usr/bin/ditto", "-c", "-k", "--keepParent", str(source), str(archive_path)], check=True)
            with zipfile.ZipFile(archive_path, "a", compression=zipfile.ZIP_STORED) as archive_file:
                member = zipfile.ZipInfo("u1-archive-manifest.json", date_time=(2026, 8, 25, 0, 0, 0)); member.create_system = 3; member.external_attr = (stat.S_IFREG | 0o600) << 16
                archive_file.writestr(member, archive_manifest_bytes)
            archive = file_bytes(archive_path)
        script = native_capture_bytes
        archive_sha256 = hashlib.sha256(archive).hexdigest(); archive_manifest_sha256 = hashlib.sha256(archive_manifest_bytes).hexdigest()
        q11_archive = self.add_raw("Q11", "transfer.zip", archive); q11_script = self.add_raw("Q11", "capture.sh", script)
        q11_extraction_command = ["/usr/bin/ditto", "-x", "-k", q11_archive, "/Users/Shared/Helium-U1/native-run-01"]
        q11_extraction_command_digest = command_digest(q11_extraction_command)
        q11_reference = self.add_raw("Q11", "reference-manifest.json", manifest_bytes); q11_pre = self.add_raw("Q11", "pre-manifest.json", manifest_bytes); q11_post = self.add_raw("Q11", "post-manifest.json", manifest_bytes)
        q11_transcript_value = {"schema": "dunton-helium-u1-extraction/v1", "archive_sha256": archive_sha256, "archive_entry_manifest_sha256": archive_manifest_sha256, "extraction_command_digest": q11_extraction_command_digest, "reference_manifest_sha256": file_digest(Path(q11_reference)), "extracted_manifest_sha256": file_digest(Path(q11_pre)), "staged_app_path": staged, "result": "success"}
        q11_transcript = self.add_raw("Q11", "extraction.json", (json.dumps(q11_transcript_value, sort_keys=True, separators=(",", ":")) + "\n").encode())
        q["Q11"]["observations"] = {"fresh_account_attestation": True, "run_nonce": "native-run-01", "transfer_archive_ref": q11_archive, "transfer_archive_bytes": len(archive), "transfer_archive_sha256": archive_sha256, "archive_entry_manifest_sha256": archive_manifest_sha256, "capture_script_ref": q11_script, "capture_script_bytes": len(script), "capture_script_sha256": hashlib.sha256(script).hexdigest(), "extraction_transcript_ref": q11_transcript, "extraction_transcript_sha256": file_digest(Path(q11_transcript)), "extraction_command": q11_extraction_command, "extraction_command_digest": q11_extraction_command_digest, "staged_app_path": staged, "reference_manifest_ref": q11_reference, "pre_manifest_ref": q11_pre, "post_manifest_ref": q11_post, "launch_command": launch, "launch_command_digest": command_digest(launch), "launch_rc": 0, "launch_started_at": self.utc(self.q0_time + timedelta(minutes=11)), "launch_finished_at": self.utc(self.q0_time + timedelta(minutes=11, seconds=30)), "window_opened_at": self.utc(self.q0_time + timedelta(minutes=11, seconds=5)), "https_navigation_at": self.utc(self.q0_time + timedelta(minutes=11, seconds=10)), "title_observed_at": self.utc(self.q0_time + timedelta(minutes=11, seconds=15)), "quit_at": self.utc(self.q0_time + timedelta(minutes=11, seconds=25)), "window_opened": True, "title_observed": True, "https_navigation": True, "natural_exit": True}
        find = ["security", "find-generic-password", "-s", "Helium Storage Key", "-a", "Helium"]
        delete = ["security", "delete-generic-password", "-s", "Helium Storage Key", "-a", "Helium"]
        commands = [find, launch, find, launch, find, delete, find]
        q12_archive = self.add_raw("Q12", "transfer.zip", archive); q12_script = self.add_raw("Q12", "capture.sh", script)
        q12_extraction_command = ["/usr/bin/ditto", "-x", "-k", q12_archive, "/Users/Shared/Helium-U1/native-run-01"]
        q12_extraction_command_digest = command_digest(q12_extraction_command)
        q12_reference = self.add_raw("Q12", "reference-manifest.json", manifest_bytes); q12_pre = self.add_raw("Q12", "pre-manifest.json", manifest_bytes); q12_post = self.add_raw("Q12", "post-manifest.json", manifest_bytes)
        q12_transcript_value = {"schema": "dunton-helium-u1-extraction/v1", "archive_sha256": archive_sha256, "archive_entry_manifest_sha256": archive_manifest_sha256, "extraction_command_digest": q12_extraction_command_digest, "reference_manifest_sha256": file_digest(Path(q12_reference)), "extracted_manifest_sha256": file_digest(Path(q12_pre)), "staged_app_path": staged, "result": "success"}
        q12_transcript = self.add_raw("Q12", "extraction.json", (json.dumps(q12_transcript_value, sort_keys=True, separators=(",", ":")) + "\n").encode())
        command_timestamps = [self.utc(self.q0_time + timedelta(minutes=12, seconds=index * 5)) for index in range(7)]
        q["Q12"]["observations"] = {"fresh_account_attestation": True, "keychain_service": "Helium Storage Key", "keychain_account": "Helium", "run_nonce": "native-run-01", "transfer_archive_ref": q12_archive, "transfer_archive_bytes": len(archive), "transfer_archive_sha256": archive_sha256, "archive_entry_manifest_sha256": archive_manifest_sha256, "capture_script_ref": q12_script, "capture_script_bytes": len(script), "capture_script_sha256": hashlib.sha256(script).hexdigest(), "extraction_transcript_ref": q12_transcript, "extraction_transcript_sha256": file_digest(Path(q12_transcript)), "extraction_command": q12_extraction_command, "extraction_command_digest": q12_extraction_command_digest, "staged_app_path": staged, "reference_manifest_ref": q12_reference, "pre_manifest_ref": q12_pre, "post_manifest_ref": q12_post, "commands": commands, "command_digests": [command_digest(command) for command in commands], "command_timestamps": command_timestamps, "command_return_codes": [44, 0, 0, 0, 0, 0, 44], "open_spans": [{"command": launch, "started_at": command_timestamps[1], "exited_at": self.utc(self.q0_time + timedelta(minutes=12, seconds=8)), "natural_exit": True}, {"command": launch, "started_at": command_timestamps[3], "exited_at": self.utc(self.q0_time + timedelta(minutes=12, seconds=18)), "natural_exit": True}], "lifecycle": {"initial_missing": True, "write_succeeded": True, "read_after_write": True, "read_after_restart": True, "delete_succeeded": True, "final_missing": True}}

    def _sign_receipts(self) -> None:
        fingerprint = subprocess.run(["ssh-keygen", "-lf", str(self.public_key), "-E", "sha256"], check=True, capture_output=True, text=True).stdout.split()[1]
        for case_id in ("Q4", "Q8", "Q11", "Q12"):
            receipt_name = f"q{int(case_id[1:]):02d}.json"
            case = self.packet["cases"][case_id]
            observations = case["observations"]
            receipt_path_text = str(self.root / "receipts" / receipt_name)
            signature_path_text = receipt_path_text + ".sig"
            observations.update({"receipt_ref": receipt_path_text, "signature_ref": signature_path_text, "signer_fingerprint": fingerprint, "signer_identity": "dunton-u1-founder", "signature_namespace": "dunton-helium-u1"})
            values = {**observations, "schema": self.matrix["case_contracts"][case_id]["receipt_schema"], "case_id": case_id, "claim": case["claim"], "verdict": case["verdict"], "observed_at": case["observed_at"]}
            derived = {
                "ui_install_receipt_sha256": file_digest(Path(observations["ui_install_receipt_ref"])) if case_id == "Q4" else None,
                "uninstall_confirmation_receipt_sha256": file_digest(Path(observations["uninstall_confirmation_receipt_ref"])) if case_id == "Q4" else None,
                "accessibility_receipt_sha256": file_digest(Path(observations["accessibility_receipt_ref"])) if case_id == "Q8" else None,
                "reference_manifest_sha256": file_digest(Path(observations["reference_manifest_ref"])) if case_id in {"Q11", "Q12"} else None,
                "pre_manifest_sha256": file_digest(Path(observations["pre_manifest_ref"])) if case_id in {"Q11", "Q12"} else None,
                "post_manifest_sha256": file_digest(Path(observations["post_manifest_ref"])) if case_id in {"Q11", "Q12"} else None,
            }
            values.update(derived)
            receipt = {key: values[key] for key in self.matrix["case_contracts"][case_id]["receipt_keys"]}
            receipt_bytes = (json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n").encode()
            receipt_path = self.add_raw(case_id, receipt_name, receipt_bytes, receipt=True)
            subprocess.run(["ssh-keygen", "-Y", "sign", "-f", str(self.private_key), "-n", "dunton-helium-u1", receipt_path], check=True, capture_output=True)
            generated_signature = Path(receipt_path + ".sig")
            signature_path = self.add_raw(case_id, receipt_name + ".sig", file_bytes(generated_signature), receipt=True)
            if generated_signature != Path(signature_path): generated_signature.unlink()
            case["observations"]["receipt_sha256"] = hashlib.sha256(receipt_bytes).hexdigest()

    def write(self) -> None:
        (self.root / "run-01.json").write_text(json.dumps(self.packet, indent=2) + "\n", encoding="utf-8")

    def raw_ref(self, case_id: str, path: str) -> dict[str, object]:
        return next(ref for ref in self.packet["cases"][case_id]["raw_refs"] if ref["absolute_path"] == path)

    def refresh_raw(self, case_id: str, path: str) -> None:
        ref = self.raw_ref(case_id, path); target = Path(path)
        ref["bytes"] = target.stat().st_size; ref["sha256"] = file_digest(target)


class ValidateU1Tests(unittest.TestCase):
    def test_q3_run11_interleaved_bootstrap_prefix_is_accepted(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        receipts = fixture._q3_receipts()
        teardown = json.loads((fixture.root / "raw/q03/teardown.json").read_text(encoding="utf-8"))
        rows = fixture.q3_transcripts["A1"]
        discover = next(index for index, row in enumerate(rows) if row["message"].get("method") == "Target.setDiscoverTargets")
        auto = next(index for index, row in enumerate(rows) if row["message"].get("method") == "Target.setAutoAttach")
        self.assertEqual([row["kind"] for row in rows[discover:auto]], ["request", "event", "event", "response"])
        self.assertEqual([row["message"].get("method") for row in rows[auto + 1:auto + 5]],
                         ["Target.targetInfoChanged", "Target.attachedToTarget", "Target.targetInfoChanged", "Target.attachedToTarget"])
        self.assertEqual(derive_u1.derive_q3(receipts, teardown,
                         [fixture.q3_transcripts[label] for label in ("A1", "A2", "B1")])["a_launch_1_write"], "A")

    def test_q3_transcript_authority_rejects_duplicate_and_mismatched_settlement_records(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        receipts = fixture._q3_receipts(); teardown = json.loads((fixture.root / "raw/q03/teardown.json").read_text(encoding="utf-8"))
        base = [copy.deepcopy(fixture.q3_transcripts[label]) for label in ("A1", "A2", "B1")]
        def bind(rows: list[dict[str, object]], receipt: dict[str, object]) -> None:
            for index, row in enumerate(rows): row["index"] = index; row["sha256"] = hashlib.sha256(json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
            content = b"".join((json.dumps(row, sort_keys=True, separators=(",", ":")) + "\n").encode() for row in rows)
            receipt.update({"transcript_sha256": hashlib.sha256(content).hexdigest(), "transcript_count": len(rows), "transcript_first_index": 0, "transcript_last_index": len(rows) - 1})
        for mutate in (
            lambda rows: rows.append(copy.deepcopy(next(row for row in rows if row["message"].get("method") == "Runtime.evaluate"))),
            lambda rows: next(row for row in rows if row["message"].get("method") == "Page.lifecycleEvent")["message"]["params"].update({"timestamp": float("nan")}),
            lambda rows: next(row for row in rows if row["message"].get("method") == "Page.frameNavigated").update({"message": {**next(row for row in rows if row["message"].get("method") == "Page.frameNavigated")["message"], "sessionId": "foreign"}}),
        ):
            transcripts = copy.deepcopy(base); mutated = copy.deepcopy(receipts); mutate(transcripts[0]); bind(transcripts[0], mutated[0])
            with self.assertRaises(ValueError): derive_u1.derive_q3(mutated, teardown, transcripts)

    def test_q3_transcript_consumes_one_ordered_authoritative_protocol(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        receipts = fixture._q3_receipts(); teardown = json.loads((fixture.root / "raw/q03/teardown.json").read_text(encoding="utf-8"))
        base = [copy.deepcopy(fixture.q3_transcripts[label]) for label in ("A1", "A2", "B1")]

        def bind(rows: list[dict[str, object]], receipt: dict[str, object]) -> None:
            for index, row in enumerate(rows):
                row["index"] = index
                row["sha256"] = hashlib.sha256(json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
            content = b"".join((json.dumps(row, sort_keys=True, separators=(",", ":")) + "\n").encode() for row in rows)
            receipt.update({"transcript_sha256": hashlib.sha256(content).hexdigest(), "transcript_count": len(rows),
                            "transcript_first_index": 0, "transcript_last_index": len(rows) - 1})

        def event(rows: list[dict[str, object]], method: str) -> int:
            return next(index for index, row in enumerate(rows) if row["kind"] == "event" and row["message"].get("method") == method)

        def load_event(rows: list[dict[str, object]]) -> int:
            return next(index for index, row in enumerate(rows) if row["kind"] == "event"
                        and row["message"].get("method") == "Page.lifecycleEvent"
                        and row["message"].get("params", {}).get("name") == "load"
                        and row["message"].get("params", {}).get("loaderId") == "loader-A1")

        def request(rows: list[dict[str, object]], method: str) -> int:
            return next(index for index, row in enumerate(rows) if row["kind"] == "request" and row["message"].get("method") == method)

        def response_after(rows: list[dict[str, object]], index: int) -> int:
            return next(position for position in range(index + 1, len(rows)) if rows[position]["kind"] == "response")

        def duplicate_attach(rows: list[dict[str, object]]) -> None:
            position = event(rows, "Target.attachedToTarget")
            rows.insert(position + 1, copy.deepcopy(rows[position]))

        def mixed_attach(rows: list[dict[str, object]]) -> None:
            position = request(rows, "Page.enable")
            attached = next(row for row in rows if row["kind"] == "event" and row["message"].get("method") == "Target.attachedToTarget")
            target = attached["message"]["params"]["targetInfo"]["targetId"]
            session = attached["message"]["params"]["sessionId"]
            rows[position:position] = [
                {**copy.deepcopy(rows[position]), "kind": "request", "message": {"id": 99, "method": "Target.attachToTarget", "params": {"targetId": target, "flatten": True}}},
                {**copy.deepcopy(rows[position]), "kind": "response", "message": {"id": 99, "result": {"sessionId": session}}},
            ]

        def explicit_attach_fallback(rows: list[dict[str, object]]) -> None:
            page_target = "target-A1"
            rows[:] = [row for row in rows if not (
                row["kind"] == "event" and row["message"].get("method") in {"Target.targetInfoChanged", "Target.attachedToTarget"}
                and row["message"].get("params", {}).get("targetInfo", {}).get("targetId") == page_target
            )]
            snapshot = rows[response_after(rows, request(rows, "Target.getTargets"))]["message"]["result"]["targetInfos"]
            for info in snapshot:
                if info["targetId"] == page_target: info["attached"] = False
            position = request(rows, "Page.enable")
            rows[position:position] = [
                {**copy.deepcopy(rows[position]), "kind": "request", "message": {"id": 4, "method": "Target.attachToTarget", "params": {"targetId": page_target, "flatten": True}}},
                {**copy.deepcopy(rows[position]), "kind": "response", "message": {"id": 4, "result": {"sessionId": "session-A1"}}},
            ]

        def duplicate_settlement(rows: list[dict[str, object]], method: str) -> None:
            position = event(rows, method)
            rows.insert(position + 1, copy.deepcopy(rows[position]))

        def duplicate_evaluation(rows: list[dict[str, object]]) -> None:
            position = request(rows, "Runtime.evaluate")
            rows[position + 2:position + 2] = [copy.deepcopy(rows[position]), copy.deepcopy(rows[position + 1])]

        mutations = {
            "load-before-commit": lambda rows: rows.__setitem__(slice(event(rows, "Page.frameNavigated"), load_event(rows) + 1), list(reversed(rows[event(rows, "Page.frameNavigated"):load_event(rows) + 1]))),
            "stale-precommit-load": lambda rows: rows.insert(request(rows, "Page.navigate"), rows.pop(load_event(rows))),
            "commit-before-navigate": lambda rows: rows.insert(request(rows, "Page.navigate"), rows.pop(event(rows, "Page.frameNavigated"))),
            "wrong-session-alongside-valid": lambda rows: rows.insert(event(rows, "Page.frameNavigated"), {**copy.deepcopy(rows[event(rows, "Page.frameNavigated")]), "message": {**copy.deepcopy(rows[event(rows, "Page.frameNavigated")]["message"]), "sessionId": "foreign"}}),
            "wrong-frame-alongside-valid": lambda rows: rows.insert(load_event(rows), {**copy.deepcopy(rows[load_event(rows)]), "message": {**copy.deepcopy(rows[load_event(rows)]["message"]), "params": {**copy.deepcopy(rows[load_event(rows)]["message"]["params"]), "frameId": "foreign"}}}),
            "wrong-loader-alongside-valid": lambda rows: rows.insert(load_event(rows), {**copy.deepcopy(rows[load_event(rows)]), "message": {**copy.deepcopy(rows[load_event(rows)]["message"]), "params": {**copy.deepcopy(rows[load_event(rows)]["message"]["params"]), "loaderId": "foreign"}}}),
            "missing-attach": lambda rows: rows.pop(event(rows, "Target.attachedToTarget")),
            "duplicate-attach": duplicate_attach,
            "mixed-attach": mixed_attach,
            "explicit-attach-fallback": explicit_attach_fallback,
            "malformed-snapshot": lambda rows: rows[response_after(rows, request(rows, "Target.getTargets"))]["message"]["result"].__setitem__("targetInfos", []),
            "request-response-reordered": lambda rows: rows.__setitem__(slice(request(rows, "Page.enable"), response_after(rows, request(rows, "Page.enable")) + 1), list(reversed(rows[request(rows, "Page.enable"):response_after(rows, request(rows, "Page.enable")) + 1]))),
            "duplicate-commit": lambda rows: duplicate_settlement(rows, "Page.frameNavigated"),
            "duplicate-load": lambda rows: rows.insert(load_event(rows) + 1, copy.deepcopy(rows[load_event(rows)])),
            "duplicate-evaluate": duplicate_evaluation,
            "nonfinite-load-timestamp": lambda rows: rows[load_event(rows)]["message"]["params"].__setitem__("timestamp", float("inf")),
            "post-close-event": lambda rows: rows.append({**copy.deepcopy(rows[-1]), "kind": "event", "message": {"method": "Page.reload", "params": {}, "sessionId": "session-A1"}}),
            "extra-command": lambda rows: rows.insert(request(rows, "Runtime.evaluate"), {**copy.deepcopy(rows[request(rows, "Runtime.evaluate")]), "kind": "request", "message": {"id": 98, "method": "Page.reload", "params": {}, "sessionId": "session-A1"}}),
        }
        for label, mutate in mutations.items():
            with self.subTest(label=label):
                transcripts = copy.deepcopy(base); changed = copy.deepcopy(receipts)
                mutate(transcripts[0]); bind(transcripts[0], changed[0])
                with self.assertRaises(ValueError):
                    derive_u1.derive_q3(changed, teardown, transcripts)
        for field, value in (("transcript_sha256", "f" * 64), ("transcript_count", 1),
                             ("transcript_first_index", 1), ("transcript_last_index", 0),
                             ("transcript_ref", str(fixture.root / "raw/q03/other/cdp.jsonl"))):
            with self.subTest(field=field):
                changed = copy.deepcopy(receipts); changed[0][field] = value
                with self.assertRaises(ValueError):
                    derive_u1.derive_q3(changed, teardown, copy.deepcopy(base))
        malformed_index = copy.deepcopy(base); changed = copy.deepcopy(receipts)
        malformed_index[0][0]["index"] = 1
        with self.assertRaises(ValueError):
            derive_u1.derive_q3(changed, teardown, malformed_index)

    def test_q3_receipt_derivation_uses_the_exact_runtime_result_decoder(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        receipts = fixture._q3_receipts()
        teardown = json.loads((fixture.root / "raw/q03/teardown.json").read_text(encoding="utf-8"))
        self.assertIsNone(derive_u1.derive_q3(receipts, teardown, [fixture.q3_transcripts[label] for label in ("A1", "A2", "B1")])["b_launch_read"])
        receipts[2]["evaluation"]["response"]["result"]["exceptionDetails"] = {"text": "SecurityError"}
        with self.assertRaisesRegex(ValueError, "Q3 transcript binding|Q3 Runtime.evaluate"):
            derive_u1.derive_q3(receipts, teardown, [fixture.q3_transcripts[label] for label in ("A1", "A2", "B1")])

    def test_q8_q11_q12_share_exact_native_nonce_path_hashes_and_script(self) -> None:
        for mutation in ("nonce-path", "candidate-hash", "capture-script-hash"):
            with self.subTest(mutation=mutation):
                temporary, fixture = self.fixture()
                try:
                    observations = fixture.packet["cases"]["Q8"]["observations"]
                    machine_path = Path(observations["accessibility_receipt_ref"])
                    machine = json.loads(machine_path.read_text(encoding="utf-8"))
                    if mutation == "nonce-path":
                        machine["run_nonce"] = "other-signed-run"
                        machine["launch_argv"] = ["/usr/bin/open", "-W", "-n", "/Users/Shared/Helium-U1/other-signed-run/Helium.app"]
                    elif mutation == "candidate-hash":
                        machine["candidate_app_sha256"] = "b" * 64
                    else:
                        capture = Path(machine["capture_script_ref"]); capture.write_bytes(b"different exact script\n")
                        fixture.refresh_raw("Q8", str(capture)); machine["capture_script_sha256"] = file_digest(capture)
                    machine_path.write_text(json.dumps(machine, sort_keys=True, separators=(",", ":")) + "\n", encoding="utf-8")
                    fixture.refresh_raw("Q8", str(machine_path))
                    receipt_path = Path(observations["receipt_ref"]); signature_path = Path(observations["signature_ref"])
                    receipt = json.loads(receipt_path.read_text(encoding="utf-8"))
                    receipt["accessibility_receipt_sha256"] = file_digest(machine_path)
                    receipt_bytes = (json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n").encode()
                    receipt_path.write_bytes(receipt_bytes); signature_path.unlink()
                    subprocess.run(["/usr/bin/ssh-keygen", "-Y", "sign", "-f", str(fixture.private_key), "-n", "dunton-helium-u1", str(receipt_path)], check=True, capture_output=True)
                    fixture.refresh_raw("Q8", str(receipt_path)); fixture.refresh_raw("Q8", str(signature_path))
                    observations["receipt_sha256"] = hashlib.sha256(receipt_bytes).hexdigest()
                    self.assertIn("native:cross-case-binding-mismatch", self.check(fixture)["blockers"])
                finally:
                    temporary.cleanup()

    def test_q8_signed_machine_capture_rejects_flags_nonce_and_capture_tamper(self) -> None:
        for mutation in ("flag", "nonce", "capture"):
            with self.subTest(mutation=mutation):
                temporary, fixture = self.fixture()
                receipt_path = Path(fixture.packet["cases"]["Q8"]["observations"]["accessibility_receipt_ref"])
                machine = json.loads(receipt_path.read_text(encoding="utf-8"))
                if mutation == "flag": machine["launch_argv"].insert(1, "--remote-debugging-port=9222")
                elif mutation == "nonce": machine["run_nonce"] = "../unsafe"
                else:
                    capture = Path(machine["controls"][0]["after_capture_ref"])
                    capture.write_bytes(b"tampered\n"); fixture.refresh_raw("Q8", str(capture))
                if mutation != "capture":
                    receipt_path.write_text(json.dumps(machine, sort_keys=True, separators=(",", ":")) + "\n", encoding="utf-8")
                    fixture.refresh_raw("Q8", str(receipt_path))
                self.assertIn("Q8:accessibility-evidence-invalid", self.check(fixture)["blockers"])
                temporary.cleanup()

    def test_q8_validator_rejects_self_consistent_noncanonical_ax_script(self) -> None:
        temporary, fixture = self.fixture()
        try:
            observations = fixture.packet["cases"]["Q8"]["observations"]
            machine_path = Path(observations["accessibility_receipt_ref"])
            machine = json.loads(machine_path.read_text(encoding="utf-8"))
            transcript_path = Path(machine["transcript_ref"])
            rows = [json.loads(line) for line in transcript_path.read_text(encoding="utf-8").splitlines()]
            replacement = b"-- attacker-controlled but internally consistent\n"
            replacement_sha = hashlib.sha256(replacement).hexdigest()
            for row in rows:
                row.update({"script": replacement.decode(), "script_bytes": len(replacement),
                            "script_sha256": replacement_sha})
            transcript_bytes = b"".join((json.dumps(row, sort_keys=True, separators=(",", ":")) + "\n").encode() for row in rows)
            transcript_path.write_bytes(transcript_bytes); fixture.refresh_raw("Q8", str(transcript_path))
            machine["transcript_sha256"] = hashlib.sha256(transcript_bytes).hexdigest()
            for control in machine["controls"]: control["script_sha256"] = replacement_sha
            machine_path.write_text(json.dumps(machine, sort_keys=True, separators=(",", ":")) + "\n", encoding="utf-8")
            fixture.refresh_raw("Q8", str(machine_path))

            receipt_path = Path(observations["receipt_ref"]); signature_path = Path(observations["signature_ref"])
            receipt = json.loads(receipt_path.read_text(encoding="utf-8"))
            receipt["accessibility_receipt_sha256"] = file_digest(machine_path)
            receipt_bytes = (json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n").encode()
            receipt_path.write_bytes(receipt_bytes); signature_path.unlink()
            subprocess.run(["/usr/bin/ssh-keygen", "-Y", "sign", "-f", str(fixture.private_key),
                            "-n", "dunton-helium-u1", str(receipt_path)], check=True, capture_output=True)
            fixture.refresh_raw("Q8", str(receipt_path)); fixture.refresh_raw("Q8", str(signature_path))
            observations["receipt_sha256"] = hashlib.sha256(receipt_bytes).hexdigest()
            self.assertIn("Q8:accessibility-evidence-invalid", self.check(fixture)["blockers"])
        finally:
            temporary.cleanup()

    def test_canonical_founder_signing_authority_is_exact_and_public_only(self) -> None:
        policy = json.loads(MATRIX.read_text(encoding="utf-8"))["case_contracts"]["Q4"]["signing_policy"]
        public_key = HERE / "founder-signing-key.pub"
        allowed_signers = HERE / "founder-allowed-signers"
        self.assertTrue(public_key.is_file())
        self.assertTrue(allowed_signers.is_file())
        self.assertEqual(policy["public_key"] + "\n", public_key.read_text(encoding="utf-8"))
        self.assertEqual(
            f'{policy["identity"]} {policy["public_key"]}\n',
            allowed_signers.read_text(encoding="utf-8"),
        )
        fingerprint = subprocess.run(
            ["/usr/bin/ssh-keygen", "-lf", str(public_key), "-E", "sha256"],
            check=True,
            capture_output=True,
            text=True,
        ).stdout.split()[1]
        self.assertEqual(policy["fingerprint"], fingerprint)
        self.assertEqual([public_key], sorted(path for path in HERE.glob("founder-signing-key*") if path.is_file()))

    def test_founder_authority_rejects_key_identity_and_path_drift(self) -> None:
        policy = json.loads(MATRIX.read_text(encoding="utf-8"))["case_contracts"]["Q4"]["signing_policy"]
        self.assertTrue(hasattr(validator, "_founder_authority"))
        self.assertEqual(
            (HERE / "founder-signing-key.pub", HERE / "founder-allowed-signers"),
            validator._founder_authority(
                policy,
                HERE / "founder-signing-key.pub",
                HERE / "founder-allowed-signers",
            ),
        )
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            for name, content in (
                ("key", policy["public_key"] + " changed\n"),
                ("allowed", f'wrong {policy["public_key"]}\n'),
            ):
                path = root / name
                path.write_text(content, encoding="utf-8")
            with self.assertRaises(ValueError):
                validator._founder_authority(policy, root / "key", HERE / "founder-allowed-signers")
            with self.assertRaises(ValueError):
                validator._founder_authority(policy, HERE / "founder-signing-key.pub", root / "allowed")
            (root / "key-link").symlink_to(HERE / "founder-signing-key.pub")
            with self.assertRaises(ValueError):
                validator._founder_authority(policy, root / "key-link", HERE / "founder-allowed-signers")

    def test_q9_q10_claims_cannot_replace_native_receipt_authority(self) -> None:
        for case_id in ("Q9", "Q10"):
            with self.subTest(case_id=case_id):
                temporary, fixture = self.fixture()
                changed = copy.deepcopy(fixture.packet)
                fixture.packet = changed; observations = changed["cases"][case_id]["observations"]
                path = Path(observations["native_ui_receipt_ref"]); receipt = json.loads(path.read_text())
                receipt["accessibility_preflight"] = False
                path.write_text(json.dumps(receipt) + "\n", encoding="utf-8")
                fixture.refresh_raw(case_id, str(path)); observations["native_ui_receipt_sha256"] = file_digest(path)
                self.assertIn(f"{case_id}:predicate-failed", self.check(fixture)["blockers"])
                temporary.cleanup()

    def test_q10_validator_rejects_non_json_numeric_constants(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        observations = fixture.packet["cases"]["Q10"]["observations"]; path = Path(observations["catalogue_ref"])
        content = b'[{"s":"Wikipedia","ts":["w"],"u":"https://en.wikipedia.org/?q={searchTerms}","f":NaN}]'
        path.write_bytes(content); fixture.refresh_raw("Q10", str(path))
        observations.update({"catalogue_bytes": len(content), "catalogue_sha256": hashlib.sha256(content).hexdigest(), "root_count": 1, "wikipedia_index": 0})
        self.assertIn("Q10:catalogue-invalid", self.check(fixture)["blockers"])
        direct = fixture.root / "raw/q10/non-json-number.json"; direct.write_bytes(b'[{"f":NaN}]'); errors: list[str] = []
        self.assertIsNone(validator._jsonc_load(direct, errors)[0]); self.assertEqual(["Q10:catalogue-invalid"], errors)

    def test_q10_deep_catalogues_are_fixed_serializer_and_packet_blockers(self) -> None:
        for depth in (900, 1100, 2000):
            for kind, content in (("array", b"[" * depth + b"0" + b"]" * depth),
                                  ("object", b'{"x":' * depth + b"0" + b"}" * depth)):
                with self.subTest(depth=depth, kind=kind):
                    temporary, fixture = self.fixture()
                    try:
                        observations = fixture.packet["cases"]["Q10"]["observations"]
                        catalogue = Path(observations["catalogue_ref"]); catalogue.write_bytes(content)
                        fixture.refresh_raw("Q10", str(catalogue))
                        observations.update({"catalogue_bytes": len(content),
                                             "catalogue_sha256": hashlib.sha256(content).hexdigest(),
                                             "root_count": 1})
                        receipt_path = Path(observations["native_ui_receipt_ref"])
                        receipt = json.loads(receipt_path.read_text())
                        receipt["catalogue"].update({"bytes": len(content),
                                                     "sha256": hashlib.sha256(content).hexdigest(),
                                                     "root_count": 1})
                        receipt_path.write_text(json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n")
                        fixture.refresh_raw("Q10", str(receipt_path))
                        observations["native_ui_receipt_sha256"] = file_digest(receipt_path)
                        serialized = runner.serialize_native_case("Q10", receipt)
                        self.assertEqual(("BLOCKED", [runner.Q10_BLOCKER]),
                                         (serialized["verdict"], serialized["blockers"]))
                        self.assertIn("Q10:catalogue-invalid", self.check(fixture)["blockers"])
                    finally:
                        temporary.cleanup()

    @classmethod
    def setUpClass(cls) -> None:
        cls.keys = tempfile.TemporaryDirectory()
        private_key = Path(cls.keys.name) / "founder"
        subprocess.run(["ssh-keygen", "-q", "-t", "ed25519", "-N", "", "-f", str(private_key)], check=True)
        cls.private_key = private_key
        cls.public_key = Path(str(private_key) + ".pub")
        cls.fingerprint = subprocess.run(["ssh-keygen", "-lf", str(cls.public_key), "-E", "sha256"], check=True, capture_output=True, text=True).stdout.split()[1]

    @classmethod
    def tearDownClass(cls) -> None:
        cls.keys.cleanup()

    def fixture(self) -> tuple[tempfile.TemporaryDirectory, ValidPacket]:
        temporary = tempfile.TemporaryDirectory()
        return temporary, ValidPacket(Path(temporary.name), self.private_key, self.public_key)

    def test_automated_q4_requires_valid_unsigned_native_capture_and_cleanup(self) -> None:
        self.assertTrue(hasattr(runner, "_automated_q4_capture_valid"), "Q4 machine predicate is missing")
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        signed = json.loads(Path(fixture.packet["cases"]["Q4"]["observations"]["receipt_ref"]).read_text())
        native_path = fixture.root / "raw/q04/native-ui.json"
        signed.update({"receipt_ref": str(native_path), "signature_ref": None})
        native_path.write_text(json.dumps(signed, sort_keys=True, separators=(",", ":")) + "\n")
        result = runner.serialize_q4_case(signed, None)
        result["case"]["observations"]["receipt_sha256"] = file_digest(native_path)
        result["case"]["cleanup"] = copy.deepcopy(fixture.packet["cases"]["Q4"]["cleanup"])
        result["case"]["cleanup"].update({"profile_path": str(fixture.root / "cases/q4/profile"),
            "evidence_dir": str(fixture.root / "raw/q04")})
        lifecycle = q4_lifecycle(fixture.root, result["case"]["cleanup"])
        lifecycle_path = fixture.root / "raw/q04/lifecycle.json"
        lifecycle_path.write_text(json.dumps(lifecycle, sort_keys=True, separators=(",", ":")) + "\n")
        result["lifecycle"] = lifecycle
        self.assertTrue(runner._automated_q4_capture_valid(result, fixture.root))

        failed = runner.serialize_q4_case(None, None)
        failed["case"]["cleanup"] = copy.deepcopy(result["case"]["cleanup"])
        self.assertFalse(runner._automated_q4_capture_valid(failed, fixture.root))
        for field, value in (
            ("profile_path", str(fixture.root / "cases/q4/other-profile")),
            ("process_id", result["case"]["cleanup"]["process_id"] + 1),
            ("port", result["case"]["cleanup"]["port"] + 1),
            ("evidence_dir", str(fixture.root / "raw/q04-other")),
            *((field, False) for field in ("profile_removed", "fixture_state_removed",
                                           "process_absent", "listener_absent", "evidence_preserved")),
        ):
            with self.subTest(cleanup_field=field):
                changed = copy.deepcopy(result); changed["case"]["cleanup"][field] = value
                self.assertFalse(runner._automated_q4_capture_valid(changed, fixture.root))
        changed = copy.deepcopy(result); changed["lifecycle"]["resources"]["browser_pid"] += 1
        self.assertFalse(runner._automated_q4_capture_valid(changed, fixture.root))
        lifecycle_bytes = lifecycle_path.read_bytes(); lifecycle_path.unlink()
        lifecycle_target = fixture.root / "raw/q04/lifecycle-target.json"
        lifecycle_target.write_bytes(lifecycle_bytes); lifecycle_path.symlink_to(lifecycle_target)
        self.assertFalse(runner._automated_q4_capture_valid(result, fixture.root))
        lifecycle_path.unlink(); os.link(lifecycle_target, lifecycle_path)
        self.assertFalse(runner._automated_q4_capture_valid(result, fixture.root))
        lifecycle_path.unlink(); lifecycle_path.write_bytes(lifecycle_bytes)
        original_native = native_path.read_bytes()
        for digest_field in ("ui_install_receipt_sha256", "uninstall_confirmation_receipt_sha256"):
            with self.subTest(digest_field=digest_field):
                native = json.loads(original_native); native[digest_field] = "0" * 64
                native_path.write_text(json.dumps(native, sort_keys=True, separators=(",", ":")) + "\n")
                rebound = copy.deepcopy(result)
                rebound["case"]["observations"]["receipt_sha256"] = file_digest(native_path)
                self.assertFalse(runner._automated_q4_capture_valid(rebound, fixture.root))
        native_path.write_bytes(original_native)
        native_path.write_bytes(b"{}\n")
        self.assertFalse(runner._automated_q4_capture_valid(result, fixture.root))

    def test_runner_uses_only_public_validator_boundaries_for_automated_proof(self) -> None:
        source = inspect.getsource(runner.run_automated_capture) + inspect.getsource(
            runner._automated_q4_capture_valid)
        self.assertIn("validate_u1.validate_automated_packet(raw_root)", source)
        self.assertIn("validate_u1.validate_unsigned_q4_capture", source)
        self.assertNotIn("validate_u1._", source)
        self.assertEqual(validator.AUTOMATED_AUTHORITY_BLOCKERS,
                         runner.EXTERNAL_RECEIPT_BLOCKERS)

    def test_public_automated_validator_uses_the_common_on_disk_policy(self) -> None:
        self.assertTrue(hasattr(validator, "validate_automated_packet"))
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        expected = dict(validator.AUTOMATED_AUTHORITY_BLOCKERS)
        for case_id, blocker in expected.items():
            case = fixture.packet["cases"][case_id]
            case["verdict"] = "BLOCKED"
            case["observations"] = {
                key: None for key in fixture.matrix["case_contracts"][case_id]["observation_keys"]
            }
            case["raw_refs"] = []
            case["cleanup"].update({
                "profile_path": str(fixture.root / "cases/q4/profile") if case_id == "Q4" else None,
                "process_id": case["cleanup"]["process_id"] if case_id == "Q4" else None,
                "port": case["cleanup"]["port"] if case_id == "Q4" else None,
                "evidence_dir": str(fixture.root / "raw" / f"q{int(case_id[1:]):02d}"),
            })
        lifecycle_path = fixture.root / "raw/q04/lifecycle.json"
        lifecycle = q4_lifecycle(fixture.root, fixture.packet["cases"]["Q4"]["cleanup"])
        lifecycle_path.write_text(json.dumps(lifecycle, sort_keys=True, separators=(",", ":")) + "\n")
        fixture.write()
        inputs = self.validation_inputs(fixture)
        with mock.patch.object(validator, "_default_validation_inputs", return_value=inputs):
            result = validator.validate_automated_packet(fixture.root)
        self.assertEqual({"verdict": "NO-GO", "blockers": sorted(expected.values())}, result)

        automated_packet = copy.deepcopy(fixture.packet)
        for field, value in (
            ("profile_path", None), ("profile_path", "relative/profile"),
            ("profile_path", str(fixture.root / "cases/q4/other-profile")),
            ("process_id", None), ("process_id", 0),
            ("process_id", fixture.packet["cases"]["Q4"]["cleanup"]["process_id"] + 1),
            ("port", None), ("port", 65536),
            ("port", fixture.packet["cases"]["Q4"]["cleanup"]["port"] + 1),
            ("evidence_dir", str(fixture.root / "raw/q04-other")),
            *((field, False) for field in ("profile_removed", "fixture_state_removed",
                                           "process_absent", "listener_absent", "evidence_preserved")),
        ):
            with self.subTest(case_id="Q4", field=field, value=value):
                fixture.packet = copy.deepcopy(automated_packet)
                fixture.packet["cases"]["Q4"]["cleanup"][field] = value
                fixture.write()
                with mock.patch.object(validator, "_default_validation_inputs", return_value=inputs):
                    changed = validator.validate_automated_packet(fixture.root)
                self.assertIn("Q4:automated-projection", changed["blockers"])
        fixture.packet = copy.deepcopy(automated_packet)
        lifecycle_bytes = lifecycle_path.read_bytes()
        changed_lifecycle = copy.deepcopy(lifecycle); changed_lifecycle["resources"]["browser_pid"] += 1
        lifecycle_path.write_text(json.dumps(changed_lifecycle, sort_keys=True, separators=(",", ":")) + "\n")
        fixture.write()
        with mock.patch.object(validator, "_default_validation_inputs", return_value=inputs):
            changed = validator.validate_automated_packet(fixture.root)
        self.assertIn("Q4:automated-projection", changed["blockers"])
        lifecycle_path.write_bytes(lifecycle_bytes)
        lifecycle_target = fixture.root / "raw/q04/validator-lifecycle-target.json"
        lifecycle_target.write_bytes(lifecycle_bytes); lifecycle_path.unlink(); lifecycle_path.symlink_to(lifecycle_target)
        fixture.write()
        with mock.patch.object(validator, "_default_validation_inputs", return_value=inputs):
            changed = validator.validate_automated_packet(fixture.root)
        self.assertIn("Q4:automated-projection", changed["blockers"])
        lifecycle_path.unlink(); lifecycle_path.write_bytes(lifecycle_bytes)
        for case_id in ("Q8", "Q11", "Q12"):
            for field, value in (
                ("profile_path", str(fixture.root / "profiles" / case_id)),
                ("process_id", 200 + int(case_id[1:])),
                ("port", 30000 + int(case_id[1:])),
            ):
                with self.subTest(case_id=case_id, field=field):
                    fixture.packet = copy.deepcopy(automated_packet)
                    fixture.packet["cases"][case_id]["cleanup"][field] = value
                    fixture.write()
                    with mock.patch.object(validator, "_default_validation_inputs", return_value=inputs):
                        changed = validator.validate_automated_packet(fixture.root)
                    self.assertIn(f"{case_id}:automated-projection", changed["blockers"])
        fixture.packet = automated_packet

        def reuse_q1_resources(packet: dict[str, object]) -> None:
            q1 = packet["cases"]["Q1"]["cleanup"]
            packet["cases"]["Q2"]["cleanup"].update({
                key: q1[key] for key in ("profile_path", "process_id", "port", "evidence_dir")
            })

        def reuse_q1_raw_tuple(packet: dict[str, object]) -> None:
            packet["cases"]["Q2"]["raw_refs"].append(
                copy.deepcopy(packet["cases"]["Q1"]["raw_refs"][0]))

        def mismatch_raw_declaration(packet: dict[str, object]) -> None:
            field = fixture.matrix["case_contracts"]["Q1"]["raw_ref_fields"][0]
            packet["cases"]["Q1"]["observations"][field] = "/not/a/declared/raw/ref"

        for label, mutation in (
            ("invalid-time", lambda packet: packet["cases"]["Q2"].update({"observed_at": "invalid"})),
            ("ordering", lambda packet: packet["cases"]["Q2"].update(
                {"observed_at": packet["cases"]["Q0"]["observed_at"]})),
            ("freshness", lambda packet: packet["cases"]["Q0"].update({"observed_at": "2026-08-23T10:00:00Z"})),
            ("resource-reuse", reuse_q1_resources),
            ("raw-tuple-reuse", reuse_q1_raw_tuple),
            ("declaration-mismatch", mismatch_raw_declaration),
            ("missing-case", lambda packet: packet["cases"].pop("Q10")),
            ("extra-case", lambda packet: packet["cases"].update({"Q13": {}})),
            ("missing-authority-blocker", lambda packet: packet["cases"]["Q4"].update({"verdict": "PASS"})),
            ("extra-blocker", lambda packet: packet["cases"]["Q10"].update({"verdict": "BLOCKED"})),
            ("secret", lambda packet: packet["cases"]["Q2"]["observations"].update(
                {"secret": "injected"})),
            ("raw-shape", lambda packet: packet["cases"]["Q2"]["observations"].update(
                {"raw_injection": copy.deepcopy(packet["cases"]["Q2"]["raw_refs"][0])})),
            ("forged-observations", lambda packet: packet["cases"]["Q2"].update(
                {"observations": {key: None for key in fixture.matrix["case_contracts"]["Q2"]["observation_keys"]}})),
        ):
            with self.subTest(label=label):
                original = copy.deepcopy(fixture.packet)
                mutation(fixture.packet); fixture.write()
                with mock.patch.object(validator, "_default_validation_inputs", return_value=inputs):
                    changed = validator.validate_automated_packet(fixture.root)
                self.assertNotEqual(sorted(expected.values()), changed["blockers"])
                fixture.packet = original

    def check(self, fixture: ValidPacket, **overrides: object) -> dict[str, object]:
        fixture.write()
        return self.evaluate_written(fixture, **overrides)

    def evaluate_written(self, fixture: ValidPacket, **overrides: object) -> dict[str, object]:
        arguments = self.validation_inputs(fixture).__dict__.copy()
        arguments.update(overrides)
        inputs = validator._ValidationInputs(**arguments)
        return validator._validate(fixture.root, inputs)

    def validation_inputs(self, fixture: ValidPacket) -> validator._ValidationInputs:
        return validator._ValidationInputs(matrix_path=fixture.matrix_path,
            canonical_matrix_path=fixture.canonical_matrix_path, u0_run_path=U0_RUN,
            u0_source_inventory_path=U0_SOURCE, u0_retained_artifacts_path=U0_RETAINED,
            repository_root=REPOSITORY, now=fixture.now,
            archive_projection=fixture.archive_projection)

    def rewrite_archive(self, fixture: ValidPacket, mutate: Callable[[list[tuple[zipfile.ZipInfo, bytes]]], None]) -> None:
        observations = fixture.packet["cases"]["Q11"]["observations"]
        path = Path(observations["transfer_archive_ref"])
        with zipfile.ZipFile(path) as archive:
            members = [(copy.copy(info), archive.read(info)) for info in archive.infolist()]
        mutate(members)
        stream = io.BytesIO()
        with warnings.catch_warnings():
            warnings.filterwarnings("ignore", message="Duplicate name:.*", category=UserWarning)
            with zipfile.ZipFile(stream, "w", compression=zipfile.ZIP_STORED) as archive:
                for info, content in members: archive.writestr(info, content)
        content = stream.getvalue(); path.write_bytes(content); fixture.refresh_raw("Q11", str(path))
        observations.update({"transfer_archive_bytes": len(content), "transfer_archive_sha256": hashlib.sha256(content).hexdigest()})

    def test_complete_packet_is_go(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        self.assertEqual({"verdict": "GO", "blockers": []}, self.check(fixture))

    def test_runner_shaped_q9_q10_receipts_round_trip_through_strict_serializer(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        for case_id in ("Q9", "Q10"):
            observations = fixture.packet["cases"][case_id]["observations"]
            receipt = json.loads(Path(observations["native_ui_receipt_ref"]).read_text())
            result = runner.serialize_native_case(case_id, receipt)
            self.assertEqual(("PASS", []), (result["verdict"], result["blockers"]))

    def test_q10_serializer_rejects_absolute_catalogue_reference(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        observations = fixture.packet["cases"]["Q10"]["observations"]
        receipt_path = Path(observations["native_ui_receipt_ref"]); receipt = json.loads(receipt_path.read_text())
        receipt["catalogue"]["ref"] = observations["catalogue_ref"]
        receipt_path.write_text(json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n")
        self.assertTrue(Path(receipt["catalogue"]["ref"]).is_absolute())
        result = runner.serialize_native_case("Q10", receipt)
        self.assertEqual(("BLOCKED", [runner.Q10_BLOCKER]), (result["verdict"], result["blockers"]))

    def test_q10_serializer_rehashes_and_revalidates_exact_catalogue_file(self) -> None:
        def blocked(fixture: ValidPacket, receipt: dict[str, object]) -> None:
            receipt_path = Path(fixture.packet["cases"]["Q10"]["observations"]["native_ui_receipt_ref"])
            receipt_path.write_text(json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n")
            result = runner.serialize_native_case("Q10", receipt)
            self.assertEqual(("BLOCKED", [runner.Q10_BLOCKER]), (result["verdict"], result["blockers"]))
        for name in ("missing-ref", "missing-file", "outside", "symlink", "hardlink", "content-digest", "row-index-rebase", "malformed", "oversized"):
            with self.subTest(name=name):
                temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
                observations = fixture.packet["cases"]["Q10"]["observations"]
                receipt = json.loads(Path(observations["native_ui_receipt_ref"]).read_text())
                catalogue = Path(observations["catalogue_ref"])
                if name == "missing-ref": receipt["catalogue"].pop("ref")
                elif name == "missing-file": catalogue.unlink()
                elif name == "outside": receipt["catalogue"]["ref"] = "../bangs.json"
                elif name == "symlink":
                    outside = fixture.root / "outside-bangs.json"; outside.write_bytes(catalogue.read_bytes())
                    catalogue.unlink(); catalogue.symlink_to(outside)
                elif name == "hardlink":
                    outside = fixture.root / "outside-bangs.json"; catalogue.rename(outside); os.link(outside, catalogue)
                elif name == "content-digest": catalogue.write_bytes(catalogue.read_bytes() + b"\n")
                elif name == "row-index-rebase":
                    parsed, _ = runner.parse_bangs_jsonc(catalogue.read_bytes())
                    content = (json.dumps([{"s": "Earlier", "u": "https://example.com/?q={searchTerms}", "ts": ["e"]}, *parsed], separators=(",", ":")) + "\n").encode()
                    catalogue.write_bytes(content); receipt["catalogue"].update({"bytes": len(content), "sha256": hashlib.sha256(content).hexdigest(), "root_count": len(parsed) + 1,
                        "parser_facts": {"comments": False, "escapes": False, "trailing_commas": False, "schema_valid": True}})
                elif name == "malformed": catalogue.write_bytes(b"[/* unterminated")
                else: catalogue.write_bytes(b" " * (4 * 1024 * 1024 + 1))
                blocked(fixture, receipt)

    def test_q9_closed_native_receipt_rejects_order_authority_and_cleanup_tampering(self) -> None:
        mutations = {
            "omitted": lambda r: r["ui_steps"].pop(4),
            "extra": lambda r: r["ui_steps"].append(copy.deepcopy(r["ui_steps"][-1])),
            "duplicate": lambda r: r["ui_steps"].__setitem__(5, copy.deepcopy(r["ui_steps"][4])),
            "reordered": lambda r: r["ui_steps"].__setitem__(slice(4, 6), [r["ui_steps"][5], r["ui_steps"][4]]),
            "cross-wired": lambda r: r["ui_steps"][4].update({key: r["ui_steps"][5][key] for key in ("before_screenshot_ref", "before_screenshot_sha256", "after_screenshot_ref", "after_screenshot_sha256")}),
            "wrong-script": lambda r: r["ui_steps"][2]["osascript"].update({"argv": ["/usr/bin/osascript", "-e", "return 1"], "script_sha256": hashlib.sha256(b"return 1").hexdigest()}),
            "stale-nonce": lambda r: r["phases"][0].update({"nonce": "stale"}),
            "wrong-counter": lambda r: r["phases"][1]["counters"].update({"blocked.js": 0}),
            "missing-cleanup": lambda r: r.pop("cleanup"),
        }
        for name, mutate in mutations.items():
            with self.subTest(name=name):
                temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
                observations = fixture.packet["cases"]["Q9"]["observations"]; path = Path(observations["native_ui_receipt_ref"])
                receipt = json.loads(path.read_text()); mutate(receipt)
                path.write_text(json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n")
                fixture.refresh_raw("Q9", str(path)); observations["native_ui_receipt_sha256"] = file_digest(path)
                self.assertIn("Q9:predicate-failed", self.check(fixture)["blockers"])

    def test_q9_runtime_transcript_rejects_foreign_session_unpaired_ids_and_swapped_responses(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        observations = fixture.packet["cases"]["Q9"]["observations"]
        receipt = json.loads(Path(observations["native_ui_receipt_ref"]).read_text())
        rows = runner._read_cdp_rows(Path(receipt["transcript_ref"]))
        request_indices = [i for i, row in enumerate(rows) if row["message"].get("method") == "Runtime.evaluate"]
        response_indices = [i for i, row in enumerate(rows) if row["message"].get("id") in {2, 3, 4, 5} and "method" not in row["message"]]
        mutations = {
            "foreign-session": lambda copy_rows: copy_rows[request_indices[0]]["message"].update({"sessionId": "foreign"}),
            "wrong-expression": lambda copy_rows: copy_rows[request_indices[0]]["message"]["params"].update({"expression": "location.href"}),
            "unpaired-id": lambda copy_rows: copy_rows[response_indices[0]]["message"].update({"id": 99}),
            "swapped-response": lambda copy_rows: (copy_rows[response_indices[0]]["message"].update({"result": copy.deepcopy(copy_rows[response_indices[1]]["message"]["result"])}),
                                                   copy_rows[response_indices[1]]["message"].update({"result": copy.deepcopy(copy_rows[response_indices[0]]["message"]["result"])})),
        }
        for name, mutate in mutations.items():
            with self.subTest(name=name):
                changed = copy.deepcopy(rows); mutate(changed)
                with self.assertRaises(ValueError): derive_u1.derive_q9(receipt, changed)

    def test_q10_closed_native_receipt_requires_type_bang_suggestion_return_and_loaded_witness(self) -> None:
        mutations = {
            "missing-type-bang": lambda r: r["ui_steps"].pop(0),
            "ambiguous-suggestion-identity": lambda r: r["ui_steps"][1].update({"observed_title": "Wikipedia"}),
            "missing-return": lambda r: r["ui_steps"].pop(2),
            "missing-loaded-capture": lambda r: r["ui_steps"].pop(3),
            "missing-loaded-witness": lambda r: r["navigation"].pop("loaded_witness"),
            "missing-hop": lambda r: r["navigation"]["redirect_chain"].pop(),
            "non-wikipedia-hop": lambda r: r["navigation"]["redirect_chain"][1].update({"url": "https://example.com/redirect"}),
            "non-redirect-status": lambda r: r["navigation"]["redirect_chain"][1].update({"redirect_status": 200}),
            "request-id-change": lambda r: r["navigation"].update({"document_request_id": "foreign"}),
            "non-success-final": lambda r: r["navigation"]["final_response"].update({"status": 302}),
        }
        for name, mutate in mutations.items():
            with self.subTest(name=name):
                temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
                observations = fixture.packet["cases"]["Q10"]["observations"]; path = Path(observations["native_ui_receipt_ref"])
                receipt = json.loads(path.read_text()); mutate(receipt)
                path.write_text(json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n")
                fixture.refresh_raw("Q10", str(path)); observations["native_ui_receipt_sha256"] = file_digest(path)
                self.assertIn("Q10:predicate-failed", self.check(fixture)["blockers"])

    def test_q4_signed_native_transition_sequence_and_ax_facts_fail_closed(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        mutations = {
            "omitted": lambda steps: steps.pop(3),
            "reordered": lambda steps: steps.__setitem__(slice(3, 5), [steps[4], steps[3]]),
            "duplicate": lambda steps: steps.__setitem__(4, copy.deepcopy(steps[3])),
            "cross-wired capture": lambda steps: steps[3].update({key: steps[4][key] for key in ("before_screenshot_ref", "before_screenshot_sha256", "after_screenshot_ref", "after_screenshot_sha256", "screenshot_ref", "screenshot_sha256")}),
            "claimed-vs-observed mismatch": lambda steps: steps[3].update({"label": "Open", "selector": "AXButton:Open"}),
        }
        for name, mutate in mutations.items():
            with self.subTest(name=name):
                fixture.packet = copy.deepcopy(original)
                mutate(fixture.packet["cases"]["Q4"]["observations"]["ui_steps"])
                self.assertIn("Q4:predicate-failed", self.check(fixture)["blockers"])

        fixture.packet = copy.deepcopy(original)
        uninstall_path = Path(fixture.packet["cases"]["Q4"]["observations"]["uninstall_confirmation_receipt_ref"])
        uninstall = json.loads(uninstall_path.read_text(encoding="utf-8"))
        del uninstall["confirmation"]["affirmative"]["role"]
        uninstall_path.write_text(json.dumps(uninstall), encoding="utf-8")
        fixture.refresh_raw("Q4", str(uninstall_path))
        self.assertIn("Q4:ui-evidence-invalid", self.check(fixture)["blockers"])

    def test_q2_accepts_the_canonical_single_primary_registry(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        receipt = json.loads((fixture.root / "raw/q02/result.json").read_text())
        transcript = [json.loads(line) for line in (fixture.root / "raw/q02/cdp-transcript.jsonl").read_text().splitlines()]
        self.assertEqual("target-created", derive_u1.derive_q2(receipt, transcript)["created_target_id"])

    def test_q2_derives_run10_settled_snapshot_and_close_paint_semantics(self) -> None:
        fixture = ValidPacket.__new__(ValidPacket)
        fixture.root = Path("/private/tmp/u1-q2-derivation")
        fixture.q0_time = datetime(2026, 8, 25, 10, tzinfo=timezone.utc)
        raw = fixture._q2_receipt(); transcript = raw.pop("records")
        snapshot_requests = [index for index, row in enumerate(transcript) if row["kind"] == "request"
                             and row["message"].get("method") == "Target.getTargets"]
        snapshot_stops = []
        for request in snapshot_requests[1:]:
            response = next(index for index, row in enumerate(transcript[request + 1:], request + 1)
                            if row["kind"] == "response")
            snapshot_stops.extend(row["message"] for row in transcript[request + 1:response]
                                  if row["message"].get("method") == "Page.frameStoppedLoading")
        self.assertTrue(snapshot_stops)
        self.assertTrue(all(event == {"method": "Page.frameStoppedLoading", "params": {
            "frameId": "frame-primary"}, "sessionId": "session-primary"} for event in snapshot_stops))
        close_request = next(index for index, row in enumerate(transcript) if row["kind"] == "request"
                             and row["message"].get("method") == "Browser.close")
        close_response = next(index for index, row in enumerate(transcript[close_request + 1:], close_request + 1)
                              if row["kind"] == "response")
        self.assertEqual(["firstMeaningfulPaintCandidate", "firstContentfulPaint", "firstPaint"], [
            row["message"]["params"]["name"] for row in transcript[close_request + 1:close_response]
            if row["message"].get("method") == "Page.lifecycleEvent"
        ])
        receipt = {**raw, "transcript_ref": "/private/tmp/u1-q2-derivation/raw/q02/cdp-transcript.jsonl",
            "transcript_sha256": "a" * 64, "transcript_count": len(transcript),
            "transcript_first_index": 0, "transcript_last_index": len(transcript) - 1}
        try:
            observations = derive_u1.derive_q2(receipt, transcript)
        except ValueError as error:
            self.fail(f"Chromium-shaped Q2 transcript was rejected: {error}")
        fixture_url = "http://127.0.0.1:25102/"
        self.assertEqual(fixture_url, observations["initial_active_url"])
        self.assertEqual("https://example.org/", observations["final_active_url"])
        self.assertEqual([fixture_url, "https://example.com/", "https://example.org/"], observations["history_urls"])
        self.assertEqual(2, observations["history_current_index"])
        self.assertEqual((observations["initial_page_target_count"], observations["peak_page_target_count"],
                          observations["final_page_target_count"]), (1, 2, 1))
        self.assertEqual(observations["created_target_id"], observations["closed_target_id"])
        for key in ("stable_target_routing", "stable_session_routing", "reload_event", "load_event", "natural_exit"):
            self.assertIs(True, observations[key])
        for key in ("process_residue", "listener_residue"):
            self.assertIs(False, observations[key])

    def test_q2_accepts_only_bounded_non_authoritative_close_diagnostics(self) -> None:
        fixture = ValidPacket.__new__(ValidPacket)
        fixture.root = Path("/private/tmp/u1-q2-close-diagnostics")
        fixture.q0_time = datetime(2026, 8, 25, 10, tzinfo=timezone.utc)
        raw = fixture._q2_receipt(); baseline = raw.pop("records")

        def refresh(rows: list[dict[str, object]]) -> None:
            for index, row in enumerate(rows):
                row["index"] = index
                row["sha256"] = hashlib.sha256(json.dumps(
                    row["message"], sort_keys=True, separators=(",", ":")
                ).encode()).hexdigest()

        def derive(rows: list[dict[str, object]]) -> dict[str, object]:
            refresh(rows)
            receipt = {**raw, "transcript_ref": "/private/tmp/u1-q2-close-diagnostics/raw/q02/cdp-transcript.jsonl",
                "transcript_sha256": "c" * 64, "transcript_count": len(rows),
                "transcript_first_index": 0, "transcript_last_index": len(rows) - 1}
            return derive_u1.derive_q2(receipt, rows)

        def with_close_paints(*, mature: bool = False) -> list[dict[str, object]]:
            rows = copy.deepcopy(baseline)
            close = next(index for index, row in enumerate(rows)
                         if row["kind"] == "request" and row["message"].get("method") == "Target.closeTarget")
            paints = [{"index": -1, "at": rows[close]["at"], "kind": "event", "message": {
                "method": "Page.lifecycleEvent", "params": {"frameId": "frame-primary",
                "loaderId": "reload-loader", "name": name, "timestamp": 404401.492311},
                "sessionId": "session-primary"}, "sha256": ""}
                for name in ("firstMeaningfulPaintCandidate", "firstContentfulPaint", "firstPaint")]
            rows[close + 1:close + 1] = paints
            rows.insert(close + 3, {"index": -1, "at": rows[close]["at"], "kind": "event", "message": {
                "method": "Target.targetInfoChanged", "params": {"targetInfo": {
                "targetId": "target-created", "type": "page", "title": "about:blank" if mature else "", "attached": True,
                "url": "about:blank"}}}, "sha256": ""})
            if mature:
                next(row for row in rows if row["message"].get("method") == "Target.targetInfoChanged"
                     and row["message"].get("params", {}).get("targetInfo", {}).get("targetId") == "target-created"
                     and row["message"]["params"]["targetInfo"].get("attached") is False)["message"]["params"]["targetInfo"]["title"] = "about:blank"
            browser = next(index for index, row in enumerate(rows)
                           if row["kind"] == "request" and row["message"].get("method") == "Browser.close")
            response = browser + 1
            while rows[response]["kind"] == "event":
                del rows[response]
            return rows

        expected = {"final_active_url": "https://example.org/", "history_urls": [
            "http://127.0.0.1:25102/", "https://example.com/", "https://example.org/"],
            "history_current_index": 2, "final_page_target_count": 1,
            "created_target_id": "target-created", "closed_target_id": "target-created"}
        observations = derive(with_close_paints())
        self.assertEqual(expected, {key: observations[key] for key in expected})
        self.assertEqual(expected, {key: derive(with_close_paints(mature=True))[key] for key in expected})

        def close_paints(rows: list[dict[str, object]]) -> list[dict[str, object]]:
            return [row for row in rows if row["message"].get("method") == "Page.lifecycleEvent"
                    and row["message"].get("params", {}).get("timestamp") == 404401.492311]

        for names in (("firstContentfulPaint", "firstPaint"), ("firstPaint",), ()):
            rows = with_close_paints()
            for paint in close_paints(rows):
                if paint["message"]["params"]["name"] not in names: rows.remove(paint)
            with self.subTest(ordered_close_paints=names):
                self.assertEqual(expected, {key: derive(rows)[key] for key in expected})

        mutations: dict[str, Callable[[list[dict[str, object]]], None]] = {
            "wrong-session": lambda rows: close_paints(rows)[0]["message"].update({"sessionId": "wrong"}),
            "wrong-frame": lambda rows: close_paints(rows)[0]["message"]["params"].update({"frameId": "wrong"}),
            "wrong-loader": lambda rows: close_paints(rows)[0]["message"]["params"].update({"loaderId": "wrong"}),
            "stale-timestamp": lambda rows: close_paints(rows)[0]["message"]["params"].update({"timestamp": 1.0}),
            "nonfinite-timestamp": lambda rows: close_paints(rows)[0]["message"]["params"].update({"timestamp": float("nan")}),
            "regressing-timestamp": lambda rows: close_paints(rows)[2]["message"]["params"].update({"timestamp": 404401.0}),
            "duplicate-paint": lambda rows: rows.insert(next(index for index, row in enumerate(rows)
                if row["message"].get("method") == "Target.closeTarget") + 2, copy.deepcopy(close_paints(rows)[0])),
            "reordered-paint": lambda rows: close_paints(rows)[0]["message"]["params"].update({"name": "firstContentfulPaint"}),
            "reverse-paint": lambda rows: (close_paints(rows)[0]["message"]["params"].update({"name": "firstPaint"}),
                                           close_paints(rows)[2]["message"]["params"].update({"name": "firstMeaningfulPaintCandidate"})),
            "load-lifecycle": lambda rows: close_paints(rows)[0]["message"]["params"].update({"name": "load"}),
            "disallowed-page-method": lambda rows: close_paints(rows)[0]["message"].update({"method": "Page.frameNavigated"}),
            "malformed-timestamp": lambda rows: close_paints(rows)[0]["message"]["params"].update({"timestamp": "404401.492311"}),
            "extra-field": lambda rows: close_paints(rows)[0]["message"]["params"].update({"extra": True}),
            "primary-detach": lambda rows: next(row for row in rows if row["message"].get("method") == "Target.detachedFromTarget")["message"]["params"].update({"targetId": "target-primary"}),
        }
        for name, mutate in mutations.items():
            with self.subTest(name=name):
                rows = with_close_paints(); mutate(rows)
                with self.assertRaises(ValueError): derive(rows)

        post_response = with_close_paints()
        browser_response = next(index for index, row in enumerate(post_response)
                                if row["kind"] == "response" and row["message"].get("id") == 23)
        post_response.insert(browser_response + 1, copy.deepcopy(close_paints(post_response)[0]))
        with self.assertRaises(ValueError): derive(post_response)

        post_target_response = with_close_paints()
        target_close = next(index for index, row in enumerate(post_target_response)
                            if row["kind"] == "request" and row["message"].get("method") == "Target.closeTarget")
        target_response = next(index for index, row in enumerate(post_target_response[target_close + 1:], target_close + 1)
                               if row["kind"] == "response")
        diagnostic = copy.deepcopy(close_paints(post_target_response)[0])
        diagnostic["at"] = post_target_response[target_response]["at"]
        post_target_response.insert(target_response + 1, diagnostic)
        with self.assertRaises(ValueError): derive(post_target_response)

        for method, params in (("Target.targetDestroyed", {"targetId": "target-created"}),
                               ("Inspector.detached", {"reason": "Render process gone."})):
            with self.subTest(browser_close_method=method):
                rows = with_close_paints()
                browser = next(index for index, row in enumerate(rows)
                               if row["kind"] == "request" and row["message"].get("method") == "Browser.close")
                rows.insert(browser + 1, {"index": -1, "at": rows[browser]["at"], "kind": "event",
                    "message": {"method": method, "params": params}, "sha256": ""})
                with self.assertRaises(ValueError): derive(rows)

        def teardown_event(rows: list[dict[str, object]], method: str, attached: bool | None = None) -> dict[str, object]:
            for row in rows:
                message = row["message"]
                if message.get("method") != method: continue
                params = message.get("params", {})
                if method == "Target.targetInfoChanged":
                    info = params.get("targetInfo", {})
                    if info.get("targetId") != "target-created" or (attached is not None and info.get("attached") is not attached): continue
                elif params.get("targetId") != "target-created" and method != "Inspector.detached":
                    continue
                return row
            raise AssertionError(method)

        def remove_event(rows: list[dict[str, object]], method: str, attached: bool | None = None) -> None:
            rows.remove(teardown_event(rows, method, attached))

        def duplicate_event(rows: list[dict[str, object]], method: str, attached: bool | None = None) -> None:
            event = teardown_event(rows, method, attached); rows.insert(rows.index(event) + 1, copy.deepcopy(event))

        chain_mutations: dict[str, Callable[[list[dict[str, object]]], None]] = {
            "missing-inspector": lambda rows: remove_event(rows, "Inspector.detached"),
            "missing-attached-false": lambda rows: remove_event(rows, "Target.targetInfoChanged", False),
            "missing-detach": lambda rows: remove_event(rows, "Target.detachedFromTarget"),
            "missing-destroy": lambda rows: remove_event(rows, "Target.targetDestroyed"),
            "duplicate-attached-false": lambda rows: duplicate_event(rows, "Target.targetInfoChanged", False),
            "wrong-inspector-reason": lambda rows: teardown_event(rows, "Inspector.detached")["message"]["params"].update({"reason": "wrong"}),
            "wrong-inspector-session": lambda rows: teardown_event(rows, "Inspector.detached")["message"].update({"sessionId": "wrong"}),
            "wrong-detach-session": lambda rows: teardown_event(rows, "Target.detachedFromTarget")["message"]["params"].update({"sessionId": "wrong"}),
            "non-idempotent-attached-true": lambda rows: teardown_event(rows, "Target.targetInfoChanged", True)["message"]["params"]["targetInfo"].update({"title": "changed"}),
            "attached-true-url-mutation": lambda rows: teardown_event(rows, "Target.targetInfoChanged", True)["message"]["params"]["targetInfo"].update({"url": "about:other"}),
            "attached-true-optional-mutation": lambda rows: teardown_event(rows, "Target.targetInfoChanged", True)["message"]["params"]["targetInfo"].update({"canAccessOpener": False}),
            "primary-metadata": lambda rows: teardown_event(rows, "Target.targetInfoChanged", False)["message"]["params"]["targetInfo"].update({"targetId": "target-primary"}),
        }
        for name, mutate in chain_mutations.items():
            with self.subTest(chain=name):
                rows = with_close_paints(); mutate(rows)
                with self.assertRaises(ValueError): derive(rows)

        reordered = with_close_paints()
        inspector = teardown_event(reordered, "Inspector.detached")
        attached_false = teardown_event(reordered, "Target.targetInfoChanged", False)
        inspector_index = reordered.index(inspector); attached_false_index = reordered.index(attached_false)
        reordered[inspector_index], reordered[attached_false_index] = attached_false, inspector
        with self.assertRaises(ValueError): derive(reordered)

        direct_destroy = with_close_paints()
        for method, attached in (("Inspector.detached", None), ("Target.targetInfoChanged", False), ("Target.detachedFromTarget", None)):
            remove_event(direct_destroy, method, attached)
        with self.assertRaises(ValueError): derive(direct_destroy)

        metadata_after_detach = with_close_paints()
        attached_false = teardown_event(metadata_after_detach, "Target.targetInfoChanged", False)
        metadata_after_detach.remove(attached_false)
        detached = teardown_event(metadata_after_detach, "Target.detachedFromTarget")
        metadata_after_detach.insert(metadata_after_detach.index(detached) + 1, attached_false)
        with self.assertRaises(ValueError): derive(metadata_after_detach)

        stale_matured_teardown = with_close_paints(mature=True)
        teardown_event(stale_matured_teardown, "Target.targetInfoChanged", False)["message"]["params"]["targetInfo"]["title"] = ""
        with self.assertRaises(ValueError): derive(stale_matured_teardown)

        duplicate_maturation = with_close_paints(mature=True)
        maturation = next(row for row in duplicate_maturation
                         if row["message"].get("method") == "Target.targetInfoChanged"
                         and row["message"].get("params", {}).get("targetInfo", {}).get("targetId") == "target-created"
                         and row["message"]["params"]["targetInfo"].get("attached") is True
                         and row["message"]["params"]["targetInfo"].get("title") == "about:blank")
        duplicate_maturation.insert(duplicate_maturation.index(maturation) + 1, copy.deepcopy(maturation))
        with self.assertRaises(ValueError): derive(duplicate_maturation)

        late_maturation = with_close_paints(mature=True)
        maturation = teardown_event(late_maturation, "Target.targetInfoChanged", True)
        late_maturation.remove(maturation)
        inspector = teardown_event(late_maturation, "Inspector.detached")
        late_maturation.insert(late_maturation.index(inspector) + 1, maturation)
        with self.assertRaises(ValueError): derive(late_maturation)

        post_response_maturation = with_close_paints(mature=True)
        maturation = next(row for row in post_response_maturation
                         if row["message"].get("method") == "Target.targetInfoChanged"
                         and row["message"].get("params", {}).get("targetInfo", {}).get("targetId") == "target-created"
                         and row["message"]["params"]["targetInfo"].get("attached") is True
                         and row["message"]["params"]["targetInfo"].get("title") == "about:blank")
        post_response_maturation.remove(maturation)
        close_request = next(index for index, row in enumerate(post_response_maturation)
                             if row["kind"] == "request" and row["message"].get("method") == "Target.closeTarget")
        close_response = next(index for index, row in enumerate(post_response_maturation[close_request + 1:], close_request + 1)
                              if row["kind"] == "response")
        maturation["at"] = post_response_maturation[close_response]["at"]
        post_response_maturation.insert(close_response + 1, maturation)
        with self.assertRaises(ValueError): derive(post_response_maturation)

        pre_response_teardown = with_close_paints(mature=True)
        close_request = next(index for index, row in enumerate(pre_response_teardown)
                             if row["kind"] == "request" and row["message"].get("method") == "Target.closeTarget")
        close_response = next(index for index, row in enumerate(pre_response_teardown[close_request + 1:], close_request + 1)
                              if row["kind"] == "response")
        teardown = [teardown_event(pre_response_teardown, method, attached) for method, attached in (
            ("Inspector.detached", None), ("Target.targetInfoChanged", False),
            ("Target.detachedFromTarget", None), ("Target.targetDestroyed", None),
        )]
        for event in teardown:
            pre_response_teardown.remove(event)
            event["at"] = pre_response_teardown[close_response]["at"]
        pre_response_teardown[close_response:close_response] = teardown
        with self.assertRaises(ValueError): derive(pre_response_teardown)

        for method, attached in (("Inspector.detached", None), ("Target.targetInfoChanged", False),
                                 ("Target.detachedFromTarget", None), ("Target.targetDestroyed", None)):
            with self.subTest(duplicate_chain_event=method):
                rows = with_close_paints(); duplicate_event(rows, method, attached)
                with self.assertRaises(ValueError): derive(rows)

        for first_method, first_attached, second_method, second_attached in (
                ("Inspector.detached", None, "Target.targetInfoChanged", False),
                ("Target.targetInfoChanged", False, "Target.detachedFromTarget", None),
                ("Target.detachedFromTarget", None, "Target.targetDestroyed", None)):
            with self.subTest(reordered_chain_event=(first_method, second_method)):
                rows = with_close_paints()
                first = teardown_event(rows, first_method, first_attached)
                second = teardown_event(rows, second_method, second_attached)
                first_index = rows.index(first); second_index = rows.index(second)
                rows[first_index], rows[second_index] = second, first
                with self.assertRaises(ValueError): derive(rows)

    def test_q2_derives_bfcache_back_and_forward_without_load_then_requires_snapshot(self) -> None:
        fixture = ValidPacket.__new__(ValidPacket)
        fixture.root = Path("/private/tmp/u1-q2-bfcache")
        fixture.q0_time = datetime(2026, 8, 25, 10, tzinfo=timezone.utc)
        raw = fixture._q2_receipt(); transcript = raw.pop("records")

        for entry_id, recorded_loader, loader in ((11, "history-loader-1", "loader-1"),
                                                   (12, "history-loader-2", "loader-2")):
            start = next(index for index, row in enumerate(transcript)
                         if row["kind"] == "request" and row["message"].get("method") == "Page.navigateToHistoryEntry"
                         and row["message"]["params"].get("entryId") == entry_id)
            end = next(index for index, row in enumerate(transcript[start + 1:], start + 1)
                       if row["kind"] == "request" and row["message"].get("method") == "Target.getTargets")
            for row in transcript[start:end]:
                params = row["message"].get("params", {})
                if params.get("loaderId") == recorded_loader: params["loaderId"] = loader
                frame = params.get("frame")
                if isinstance(frame, dict) and frame.get("loaderId") == recorded_loader:
                    frame["loaderId"] = loader
            commit = next(row for row in transcript[start:end]
                          if row["message"].get("method") == "Page.frameNavigated")
            commit_position = transcript.index(commit)
            commit["message"]["params"]["type"] = "BackForwardCacheRestore"
            if entry_id == 11:
                started = next(row for row in transcript[start:end]
                               if row["message"].get("method") == "Page.frameStartedNavigating")
                started["message"]["params"]["loaderId"] = "provisional-history-loader"
            replayed = next(row for row in transcript[transcript.index(commit) + 1:end]
                            if row["message"].get("method") == "Page.lifecycleEvent"
                            and row["message"]["params"].get("name") == "DOMContentLoaded")
            replayed["message"]["params"]["timestamp"] = 1.0
            transcript[start:end] = [row for row in transcript[start:end]
                                     if not (entry_id == 12 and row["message"].get("method") in {
                                         "Page.frameStartedNavigating", "Page.frameStartedLoading",
                                     }) and not (row["message"].get("method") == "Page.lifecycleEvent"
                                                and row["message"]["params"].get("loaderId") == loader
                                                and row["message"]["params"].get("name") == "load"
                                                and transcript.index(row) > commit_position)]
        for index, row in enumerate(transcript):
            row["index"] = index
            row["sha256"] = hashlib.sha256(json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
        receipt = {**raw, "transcript_ref": "/private/tmp/u1-q2-bfcache/raw/q02/cdp-transcript.jsonl",
            "transcript_sha256": "c" * 64, "transcript_count": len(transcript),
            "transcript_first_index": 0, "transcript_last_index": len(transcript) - 1}

        self.assertEqual("https://example.org/", derive_u1.derive_q2(receipt, transcript)["final_active_url"])

        preserved_high_water = copy.deepcopy(transcript)
        forward = next(index for index, row in enumerate(preserved_high_water)
                       if row["kind"] == "request" and row["message"].get("method") == "Page.navigateToHistoryEntry"
                       and row["message"]["params"].get("entryId") == 12)
        forward_snapshot = next(index for index, row in enumerate(preserved_high_water[forward + 1:], forward + 1)
                                if row["kind"] == "request" and row["message"].get("method") == "Target.getTargets")
        forward_commit = next(index for index in range(forward, forward_snapshot)
                              if preserved_high_water[index]["message"].get("method") == "Page.frameNavigated")
        later_loader_one = next(row for row in preserved_high_water[forward_commit + 1:forward_snapshot]
                               if row["message"].get("method") == "Page.lifecycleEvent")
        later_loader_one["message"]["params"].update({"loaderId": "loader-1", "timestamp": 2.0})
        for row in preserved_high_water:
            row["sha256"] = hashlib.sha256(json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
        with self.assertRaisesRegex(ValueError, "Q2 event timestamp"):
            derive_u1.derive_q2(receipt, preserved_high_water)

        missing_snapshot = copy.deepcopy(transcript)
        snapshot_request = next(index for index, row in enumerate(missing_snapshot)
                                if row["kind"] == "request" and row["message"].get("method") == "Target.getTargets"
                                and index > 20)
        del missing_snapshot[snapshot_request:snapshot_request + 2]
        for index, row in enumerate(missing_snapshot): row["index"] = index
        receipt["transcript_count"] = len(missing_snapshot); receipt["transcript_last_index"] = len(missing_snapshot) - 1
        with self.assertRaises(ValueError):
            derive_u1.derive_q2(receipt, missing_snapshot)

    def test_q2_target_metadata_events_are_optional_order_independent_and_idempotent(self) -> None:
        def authority() -> tuple[dict[str, object], list[dict[str, object]]]:
            fixture = ValidPacket.__new__(ValidPacket); fixture.root = Path("/private/tmp/u1-q2-target-events")
            fixture.q0_time = datetime(2026, 8, 25, 10, tzinfo=timezone.utc)
            raw = fixture._q2_receipt(); rows = raw.pop("records")
            return raw, rows

        def derive(raw: dict[str, object], rows: list[dict[str, object]]) -> dict[str, object]:
            for index, row in enumerate(rows):
                row["index"] = index
                row["sha256"] = hashlib.sha256(json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
            receipt = {**raw, "transcript_ref": "/private/tmp/u1-q2-target-events/raw/q02/cdp-transcript.jsonl",
                "transcript_sha256": "d" * 64, "transcript_count": len(rows),
                "transcript_first_index": 0, "transcript_last_index": len(rows) - 1}
            return derive_u1.derive_q2(receipt, rows)

        for mode in ("zero", "before", "multiple"):
            raw, rows = authority()
            bootstrap_snapshot = next(index for index, row in enumerate(rows)
                                      if row["kind"] == "request" and row["message"].get("method") == "Target.getTargets")
            primary_events = [index for index, row in enumerate(rows) if index > bootstrap_snapshot
                              and row["message"].get("method") == "Target.targetInfoChanged"
                              and row["message"]["params"]["targetInfo"]["targetId"] == "target-primary"]
            if mode == "zero":
                rows[:] = [row for index, row in enumerate(rows) if index not in primary_events]
            else:
                event_index = primary_events[0]
                if mode == "before":
                    event = rows.pop(event_index)
                    commit = next(index for index, row in enumerate(rows)
                                  if row["message"].get("method") == "Page.frameNavigated")
                    event["at"] = rows[commit]["at"]
                    rows.insert(commit, event)
                else:
                    rows.insert(event_index + 1, copy.deepcopy(rows[event_index]))
            with self.subTest(mode=mode):
                self.assertEqual("https://example.org/", derive(raw, rows)["final_active_url"])

    def test_q2_post_transition_snapshot_fails_closed_on_shape_order_and_identity_drift(self) -> None:
        def authority() -> tuple[dict[str, object], list[dict[str, object]]]:
            fixture = ValidPacket.__new__(ValidPacket); fixture.root = Path("/private/tmp/u1-q2-snapshot-negative")
            fixture.q0_time = datetime(2026, 8, 25, 10, tzinfo=timezone.utc)
            raw = fixture._q2_receipt(); return raw, raw.pop("records")

        def post_snapshot(rows: list[dict[str, object]]) -> int:
            requests = [index for index, row in enumerate(rows) if row["kind"] == "request"
                        and row["message"].get("method") == "Target.getTargets"]
            return requests[1]

        def mutate_snapshot(rows: list[dict[str, object]], change: Callable[[list[dict[str, object]], int], None]) -> None:
            change(rows, post_snapshot(rows))

        def snapshot_response(rows: list[dict[str, object]], at: int) -> int:
            return next(index for index, row in enumerate(rows[at + 1:], at + 1)
                        if row["kind"] == "response")

        def snapshot_targets(rows: list[dict[str, object]], at: int) -> list[dict[str, object]]:
            return rows[snapshot_response(rows, at)]["message"]["result"]["targetInfos"]

        mutations: dict[str, Callable[[list[dict[str, object]], int], None]] = {
            "missing": lambda rows, at: rows.__delitem__(slice(at, snapshot_response(rows, at) + 1)),
            "duplicate exchange": lambda rows, at: rows.__setitem__(slice(snapshot_response(rows, at) + 1, snapshot_response(rows, at) + 1), copy.deepcopy(rows[at:snapshot_response(rows, at) + 1])),
            "out of order": lambda rows, at: rows.__setitem__(slice(at, snapshot_response(rows, at) + 1), [rows[snapshot_response(rows, at)], *rows[at:snapshot_response(rows, at)]]),
            "stale URL": lambda rows, at: next(info for info in snapshot_targets(rows, at)
                if info["targetId"] == "target-primary").update({"url": "http://127.0.0.1:25102/"}),
            "missing target": lambda rows, at: snapshot_targets(rows, at).pop(),
            "extra target": lambda rows, at: snapshot_targets(rows, at).append(
                cdp_target_info("extra", attached=True)),
            "duplicate target": lambda rows, at: snapshot_targets(rows, at).append(
                copy.deepcopy(snapshot_targets(rows, at)[-1])),
            "detached": lambda rows, at: next(info for info in snapshot_targets(rows, at)
                if info["targetId"] == "target-primary").update({"attached": False}),
            "type mutation": lambda rows, at: next(info for info in snapshot_targets(rows, at)
                if info["targetId"] == "target-primary").update({"type": "service_worker"}),
            "identity mutation": lambda rows, at: next(info for info in snapshot_targets(rows, at)
                if info["targetId"] == "target-primary").update({"parentId": "parent"}),
        }
        for name, change in mutations.items():
            raw, rows = authority(); mutate_snapshot(rows, change)
            for index, row in enumerate(rows):
                row["index"] = index
                row["sha256"] = hashlib.sha256(json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
            receipt = {**raw, "transcript_ref": "/private/tmp/u1-q2-snapshot-negative/raw/q02/cdp-transcript.jsonl",
                "transcript_sha256": "e" * 64, "transcript_count": len(rows),
                "transcript_first_index": 0, "transcript_last_index": len(rows) - 1}
            with self.subTest(name=name), self.assertRaises(ValueError):
                derive_u1.derive_q2(receipt, rows)

    def test_q2_transition_type_contract_requires_ordinary_load_and_history_only_bfcache(self) -> None:
        def authority() -> tuple[dict[str, object], list[dict[str, object]]]:
            fixture = ValidPacket.__new__(ValidPacket); fixture.root = Path("/private/tmp/u1-q2-transition-type")
            fixture.q0_time = datetime(2026, 8, 25, 10, tzinfo=timezone.utc)
            raw = fixture._q2_receipt(); return raw, raw.pop("records")

        def transition_range(rows: list[dict[str, object]], method: str, *, entry_id: int | None = None) -> tuple[int, int]:
            start = next(index for index, row in enumerate(rows) if row["kind"] == "request"
                         and row["message"].get("method") == method
                         and (entry_id is None or row["message"]["params"].get("entryId") == entry_id))
            end = next(index for index, row in enumerate(rows[start + 1:], start + 1)
                       if row["kind"] == "request" and row["message"].get("method") == "Target.getTargets")
            return start, end

        def remove_loads(rows: list[dict[str, object]], start: int, end: int, loader: str, *, all_loads: bool) -> None:
            commit = next(index for index in range(start, end)
                          if rows[index]["message"].get("method") == "Page.frameNavigated")
            rows[start:end] = [row for index, row in enumerate(rows[start:end], start)
                               if not (row["message"].get("method") == "Page.lifecycleEvent"
                                       and row["message"]["params"].get("loaderId") == loader
                                       and row["message"]["params"].get("name") == "load"
                                       and (all_loads or index > commit))]

        for name in ("history Navigation without later load", "direct BFCache", "reload BFCache", "BFCache with load"):
            raw, rows = authority()
            if name.startswith("history") or name.startswith("BFCache"):
                start, end = transition_range(rows, "Page.navigateToHistoryEntry", entry_id=11); loader = "history-loader-1"
            elif name.startswith("direct"):
                start, end = transition_range(rows, "Page.navigate"); loader = "loader-1"
            else:
                start, end = transition_range(rows, "Page.reload"); loader = "reload-loader"
            commit = next(row for row in rows[start:end] if row["message"].get("method") == "Page.frameNavigated")
            if "BFCache" in name:
                commit["message"]["params"]["type"] = "BackForwardCacheRestore"
            if name != "BFCache with load":
                remove_loads(rows, start, end, loader, all_loads="BFCache" in name)
            for index, row in enumerate(rows):
                row["index"] = index
                row["sha256"] = hashlib.sha256(json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
            receipt = {**raw, "transcript_ref": "/private/tmp/u1-q2-transition-type/raw/q02/cdp-transcript.jsonl",
                "transcript_sha256": "f" * 64, "transcript_count": len(rows),
                "transcript_first_index": 0, "transcript_last_index": len(rows) - 1}
            with self.subTest(name=name), self.assertRaises(ValueError): derive_u1.derive_q2(receipt, rows)

        for loader_case in ("departing", "unrelated"):
            raw, rows = authority()
            start, end = transition_range(rows, "Page.navigateToHistoryEntry", entry_id=11)
            commit_index = next(index for index in range(start, end)
                                if rows[index]["message"].get("method") == "Page.frameNavigated")
            rows[commit_index]["message"]["params"]["type"] = "BackForwardCacheRestore"
            remove_loads(rows, start, end, "history-loader-1", all_loads=False)
            end = next(index for index, row in enumerate(rows[start + 1:], start + 1)
                       if row["kind"] == "request" and row["message"].get("method") == "Target.getTargets")
            loader_id = "loader-2"
            if loader_case == "unrelated":
                loader_id = "unrelated-loader"
                earlier = next(row for row in rows[start:commit_index]
                               if row["message"].get("method") == "Page.lifecycleEvent")
                earlier["message"]["params"].update({"loaderId": loader_id, "name": "networkIdle", "timestamp": 1.0})
            replayed = next(row for row in rows[commit_index + 1:end]
                            if row["message"].get("method") == "Page.lifecycleEvent")
            replayed["message"]["params"].update({"loaderId": loader_id, "timestamp": 0.5})
            for index, row in enumerate(rows):
                row["index"] = index
                row["sha256"] = hashlib.sha256(json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
            receipt = {**raw, "transcript_ref": "/private/tmp/u1-q2-transition-type/raw/q02/cdp-transcript.jsonl",
                "transcript_sha256": "f" * 64, "transcript_count": len(rows),
                "transcript_first_index": 0, "transcript_last_index": len(rows) - 1}
            with self.subTest(loader_case=loader_case), self.assertRaisesRegex(ValueError, "Q2 event timestamp"):
                derive_u1.derive_q2(receipt, rows)

    def test_q2_history_and_reload_malformed_commit_shape_fail_with_value_error(self) -> None:
        def authority() -> tuple[dict[str, object], list[dict[str, object]]]:
            fixture = ValidPacket.__new__(ValidPacket); fixture.root = Path("/private/tmp/u1-q2-malformed-commit")
            fixture.q0_time = datetime(2026, 8, 25, 10, tzinfo=timezone.utc)
            raw = fixture._q2_receipt(); transcript = raw.pop("records")
            return ({**raw, "transcript_ref": "/private/tmp/u1-q2-malformed-commit/raw/q02/cdp-transcript.jsonl",
                "transcript_sha256": "d" * 64, "transcript_count": len(transcript),
                "transcript_first_index": 0, "transcript_last_index": len(transcript) - 1}, transcript)

        for label, method, mutate in (
            ("history", "Page.navigateToHistoryEntry", lambda commit: commit.update({"params": None})),
            ("reload", "Page.reload", lambda commit: commit["params"].update({"frame": None})),
        ):
            with self.subTest(label=label):
                receipt, transcript = authority()
                request = next(index for index, row in enumerate(transcript) if row["kind"] == "request"
                               and row["message"].get("method") == method)
                commit = next(row for row in transcript[request + 1:]
                              if row["message"].get("method") == "Page.frameNavigated")
                mutate(commit["message"])
                for index, row in enumerate(transcript):
                    row["index"] = index
                    row["sha256"] = hashlib.sha256(json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
                with self.assertRaisesRegex(ValueError, f"Q2 {label} commit"):
                    derive_u1.derive_q2(receipt, transcript)

    def test_q2_rejects_corrupted_transition_and_target_registry_correlations(self) -> None:
        def authority() -> tuple[dict[str, object], list[dict[str, object]]]:
            fixture = ValidPacket.__new__(ValidPacket); fixture.root = Path("/private/tmp/u1-q2-negative")
            fixture.q0_time = datetime(2026, 8, 25, 10, tzinfo=timezone.utc)
            raw = fixture._q2_receipt(); transcript = raw.pop("records")
            return ({**raw, "transcript_ref": "/private/tmp/u1-q2-negative/raw/q02/cdp-transcript.jsonl",
                "transcript_sha256": "b" * 64, "transcript_count": len(transcript),
                "transcript_first_index": 0, "transcript_last_index": len(transcript) - 1}, transcript)

        def first(rows: list[dict[str, object]], method: str) -> dict[str, object]:
            return next(row for row in rows if row["message"].get("method") == method)

        def postcommit_load(rows: list[dict[str, object]]) -> dict[str, object]:
            commit = next(index for index, row in enumerate(rows) if row["message"].get("method") == "Page.frameNavigated")
            return next(row for row in rows[commit + 1:] if row["message"].get("method") == "Page.lifecycleEvent"
                        and row["message"]["params"].get("name") == "load")

        def insert_primary_event(rows: list[dict[str, object]], method: str) -> None:
            at = next(index for index, row in enumerate(rows) if row["message"].get("method") == "Page.frameNavigated") + 1
            params = ({"targetId": "target-primary"} if method == "Target.targetDestroyed" else
                      {"sessionId": "session-primary", "targetId": "target-primary"})
            rows.insert(at, copy.deepcopy(rows[at])); rows[at]["kind"] = "event"
            rows[at]["message"] = {"method": method, "params": params}

        def insert_replacement(rows: list[dict[str, object]]) -> None:
            at = next(index for index, row in enumerate(rows) if row["message"].get("method") == "Page.frameNavigated") + 1
            row = copy.deepcopy(rows[at]); row.update({"kind": "event", "message": {"method": "Target.targetCreated",
                "params": {"targetInfo": {"targetId": "replacement", "type": "page", "title": "",
                    "url": "about:blank", "attached": False}}}})
            rows.insert(at, row)

        def reuse_committed_loader(rows: list[dict[str, object]]) -> None:
            start = next(index for index, row in enumerate(rows) if row["message"].get("method") == "Page.navigateToHistoryEntry"
                         and row["message"]["params"].get("entryId") == 11)
            end = next(index for index, row in enumerate(rows[start + 1:], start + 1)
                       if row["kind"] == "request")
            for row in rows[start:end]:
                message = row["message"]; params = message.get("params", {})
                if params.get("loaderId") == "history-loader-1": params["loaderId"] = "loader-2"
                if message.get("method") == "Page.frameNavigated" and params["frame"].get("loaderId") == "history-loader-1":
                    params["frame"]["loaderId"] = "loader-2"

        def settled_after_full_history(rows: list[dict[str, object]]) -> dict[str, object]:
            response = next(index for index, row in enumerate(rows) if row["kind"] == "response"
                            and row["message"].get("result", {}).get("currentIndex") == 2
                            and len(row["message"]["result"].get("entries", [])) == 3)
            return next(row for row in rows[response + 1:] if row["message"].get("method") == "Page.frameStoppedLoading")

        def settled_snapshot_event(rows: list[dict[str, object]]) -> dict[str, object]:
            request = [index for index, row in enumerate(rows) if row["kind"] == "request"
                       and row["message"].get("method") == "Target.getTargets"][1]
            response = next(index for index, row in enumerate(rows[request + 1:], request + 1)
                            if row["kind"] == "response")
            return next(row for row in rows[request + 1:response] if row["kind"] == "event")

        def settled_paint(rows: list[dict[str, object]]) -> dict[str, object]:
            return next(row for row in rows if row["message"].get("method") == "Page.lifecycleEvent"
                        and row["message"].get("params", {}).get("name") == "firstPaint")

        def paint_after_close_response(rows: list[dict[str, object]]) -> None:
            paint = settled_paint(rows); rows.remove(paint)
            response = next(index for index, row in enumerate(rows) if row["kind"] == "response"
                            and row["message"].get("id") == next(request["message"]["id"] for request in rows
                                if request["kind"] == "request" and request["message"].get("method") == "Browser.close"))
            rows.insert(response + 1, paint)

        def navigate_startup(rows: list[dict[str, object]]) -> None:
            next(row for row in rows if row["message"].get("method") == "Page.navigateToHistoryEntry")["message"]["params"]["entryId"] = 10

        def extra_startup_entry(rows: list[dict[str, object]]) -> None:
            snapshot = next(row for row in rows if row["kind"] == "response"
                            and row["message"].get("result", {}).get("currentIndex") == 0)
            snapshot["message"]["result"]["entries"].append({"id": 9, "url": "about:blank"})

        def missing_startup_entry(rows: list[dict[str, object]]) -> None:
            snapshot = next(row for row in rows if row["kind"] == "response"
                            and row["message"].get("result", {}).get("currentIndex") == 0)
            snapshot["message"]["result"]["entries"].clear()

        def settled_primary_detach(rows: list[dict[str, object]]) -> None:
            event = settled_after_full_history(rows)
            event["message"] = {"method": "Target.detachedFromTarget", "params": {
                "sessionId": "session-primary", "targetId": "target-primary"}}

        def hidden_history_entry(rows: list[dict[str, object]]) -> None:
            snapshot = [row for row in rows if row["kind"] == "response"
                        and isinstance(row["message"].get("result"), dict)
                        and "currentIndex" in row["message"]["result"]][1]
            snapshot["message"]["result"]["entries"].append({"id": 13, "url": "about:blank"})

        def retain_fixture_url_after_example_com_commit(rows: list[dict[str, object]]) -> None:
            commit = next(index for index, row in enumerate(rows) if row["message"].get("method") == "Page.frameNavigated"
                          and row["message"]["params"]["frame"].get("url") == "https://example.com/")
            changed = next(row for row in rows[commit + 1:] if row["message"].get("method") == "Target.targetInfoChanged"
                           and row["message"]["params"]["targetInfo"]["targetId"] == "target-primary")
            changed["message"]["params"]["targetInfo"].update({"url": "http://127.0.0.1:25102/"})

        def reorder_start_after_commit(rows: list[dict[str, object]]) -> None:
            start = next(index for index, row in enumerate(rows) if row["message"].get("method") == "Page.frameStartedNavigating")
            commit = next(index for index, row in enumerate(rows) if row["message"].get("method") == "Page.frameNavigated")
            rows[start]["message"], rows[commit]["message"] = rows[commit]["message"], rows[start]["message"]

        def remove_first_transition_loading(rows: list[dict[str, object]]) -> None:
            request = next(index for index, row in enumerate(rows) if row["kind"] == "request"
                           and row["message"].get("method") == "Page.navigate")
            next_request = next(index for index, row in enumerate(rows[request + 1:], request + 1)
                                if row["kind"] == "request")
            rows[request:next_request] = [row for row in rows[request:next_request]
                                          if row["message"].get("method") != "Page.frameStartedLoading"]

        def duplicate_row(rows: list[dict[str, object]], target: dict[str, object]) -> None:
            index = rows.index(target); rows.insert(index + 1, copy.deepcopy(target))

        def change_later_history_id(rows: list[dict[str, object]]) -> None:
            snapshots = [row for row in rows if row["kind"] == "response"
                         and isinstance(row["message"].get("result"), dict)
                         and "currentIndex" in row["message"]["result"]]
            snapshots[1]["message"]["result"]["entries"][0]["id"] = 99

        def duplicate_initial_history_id(rows: list[dict[str, object]]) -> None:
            snapshot = [row for row in rows if row["kind"] == "response"
                        and isinstance(row["message"].get("result"), dict)
                        and "currentIndex" in row["message"]["result"]][1]
            snapshot["message"]["result"]["entries"][1]["id"] = snapshot["message"]["result"]["entries"][0]["id"]

        mutations: dict[str, Callable[[list[dict[str, object]]], None]] = {
            "duplicate-start-navigation": lambda rows: duplicate_row(rows, first(rows, "Page.frameStartedNavigating")),
            "reordered-start-navigation": reorder_start_after_commit,
            "duplicate-commit": lambda rows: duplicate_row(rows, first(rows, "Page.frameNavigated")),
            "duplicate-postcommit-load": lambda rows: duplicate_row(rows, postcommit_load(rows)),
            "unstable-history-entry-id": change_later_history_id,
            "duplicate-history-entry-id": duplicate_initial_history_id,
            "navigate-startup-entry": navigate_startup,
            "extra-startup-entry": extra_startup_entry,
            "missing-startup-entry": missing_startup_entry,
            "hidden-history-entry": hidden_history_entry,
            "wrong-startup-index": lambda rows: next(row for row in rows if row["kind"] == "response"
                and row["message"].get("result", {}).get("currentIndex") == 0)["message"]["result"].update({"currentIndex": 1}),
            "target-url-mismatch": lambda rows: next(row for row in rows if row["message"].get("method") == "Target.attachedToTarget"
                and row["message"]["params"]["targetInfo"]["targetId"] == "target-primary")["message"]["params"]["targetInfo"].update({"url": "about:blank"}),
            "retained-fixture-url-after-example-com-commit": retain_fixture_url_after_example_com_commit,
            "snapshot-settled-wrong-session": lambda rows: settled_snapshot_event(rows)["message"].update({"sessionId": "foreign-session"}),
            "snapshot-settled-wrong-frame": lambda rows: settled_snapshot_event(rows)["message"]["params"].update({"frameId": "foreign-frame"}),
            "snapshot-settled-extra-field": lambda rows: settled_snapshot_event(rows)["message"].update({"extra": True}),
            "foreign-settled-session": lambda rows: settled_after_full_history(rows)["message"].update({"sessionId": "foreign-session"}),
            "foreign-settled-frame": lambda rows: settled_after_full_history(rows)["message"]["params"].update({"frameId": "foreign-frame"}),
            "unexpected-settled-lifecycle": lambda rows: settled_after_full_history(rows)["message"].update({"method": "Page.lifecycleEvent", "params": {"frameId": "frame-primary", "loaderId": "loader-2", "name": "load", "timestamp": 99.0}}),
            "unexpected-settled-commit": lambda rows: settled_after_full_history(rows)["message"].update({"method": "Page.frameNavigated", "params": {"frame": {"id": "frame-primary", "loaderId": "loader-2", "url": "https://example.org/"}}}),
            "foreign-preframe-lifecycle-frame": lambda rows: next(row for row in rows if row["message"].get("method") == "Page.lifecycleEvent"
                and row["message"]["params"].get("name") == "commit")["message"]["params"].update({"frameId": "foreign-frame"}),
            "unexpected-preframe-lifecycle-load": lambda rows: next(row for row in rows if row["message"].get("method") == "Page.lifecycleEvent"
                and row["message"]["params"].get("name") == "commit")["message"]["params"].update({"name": "load"}),
            "paint-wrong-session": lambda rows: settled_paint(rows)["message"].update({"sessionId": "foreign-session"}),
            "paint-wrong-frame": lambda rows: settled_paint(rows)["message"]["params"].update({"frameId": "foreign-frame"}),
            "paint-unknown-loader": lambda rows: settled_paint(rows)["message"]["params"].update({"loaderId": "unknown-loader"}),
            "paint-stale-known-loader": lambda rows: settled_paint(rows)["message"]["params"].update({"loaderId": "loader-1"}),
            "paint-lifecycle-load": lambda rows: settled_paint(rows)["message"]["params"].update({"name": "load"}),
            "paint-extra-field": lambda rows: settled_paint(rows)["message"]["params"].update({"extra": True}),
            "paint-regressing-timestamp": lambda rows: settled_paint(rows)["message"]["params"].update({"timestamp": 0.0}),
            "paint-nonfinite-timestamp": lambda rows: settled_paint(rows)["message"]["params"].update({"timestamp": float("inf")}),
            "paint-after-browser-close-response": paint_after_close_response,
            "settled-primary-detach": settled_primary_detach,
            "wrong-frame": lambda rows: first(rows, "Page.frameNavigated")["message"]["params"]["frame"].update({"id": "foreign-frame"}),
            "wrong-loader": lambda rows: postcommit_load(rows)["message"]["params"].update({"loaderId": "wrong-loader"}),
            "wrong-url": lambda rows: first(rows, "Page.frameNavigated")["message"]["params"]["frame"].update({"url": "https://wrong.invalid/"}),
            "foreign-session": lambda rows: postcommit_load(rows)["message"].update({"sessionId": "foreign-session"}),
            "load-before-commit-only": lambda rows: postcommit_load(rows)["message"]["params"].update({"name": "networkIdle"}),
            "reused-loader": reuse_committed_loader,
            "session-reassignment": lambda rows: next(row for row in rows if row["message"].get("method") == "Target.attachedToTarget"
                and row["message"]["params"]["targetInfo"]["targetId"] == "target-created")["message"]["params"].update({"sessionId": "session-primary"}),
            "foreign-close-inspector-session": lambda rows: next(row for row in rows if row["message"].get("method") == "Inspector.detached"
                )["message"].update({"sessionId": "foreign-session"}),
            "non-genuine-close-inspector-reason": lambda rows: next(row for row in rows if row["message"].get("method") == "Inspector.detached"
                )["message"]["params"].update({"reason": "target_closed"}),
            "duplicate-close-inspector": lambda rows: duplicate_row(rows, next(row for row in rows
                if row["message"].get("method") == "Inspector.detached")),
            "close-inspector-outside-close-exchange": lambda rows: rows.insert(next(index for index, row in enumerate(rows)
                if row["kind"] == "request" and row["message"].get("method") == "Page.enable"), copy.deepcopy(next(row for row in rows
                if row["message"].get("method") == "Inspector.detached"))),
            "extra-close-inspector-event-field": lambda rows: next(row for row in rows if row["message"].get("method") == "Inspector.detached"
                )["message"].update({"extra": True}),
            "extra-close-inspector-param-field": lambda rows: next(row for row in rows if row["message"].get("method") == "Inspector.detached"
                )["message"]["params"].update({"extra": True}),
            "wrong-close-detach-binding": lambda rows: next(row for row in rows if row["message"].get("method") == "Target.detachedFromTarget"
                )["message"]["params"].update({"sessionId": "foreign-session"}),
            "attached-false-primary": lambda rows: first(rows, "Target.targetInfoChanged")["message"]["params"]["targetInfo"].update({"attached": False}),
            "detached-primary": lambda rows: insert_primary_event(rows, "Target.detachedFromTarget"),
            "destroyed-primary": lambda rows: insert_primary_event(rows, "Target.targetDestroyed"),
            "missing-auto-attachment": lambda rows: rows.remove(next(row for row in rows if row["message"].get("method") == "Target.attachedToTarget"
                and row["message"]["params"]["targetInfo"]["targetId"] == "target-created")),
            "replacement-primary": insert_replacement,
        }
        for name, mutate in mutations.items():
            with self.subTest(name=name):
                receipt, transcript = authority(); mutate(transcript)
                for index, row in enumerate(transcript):
                    row["index"] = index
                    row["sha256"] = hashlib.sha256(json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
                receipt.update({"transcript_count": len(transcript), "transcript_last_index": len(transcript) - 1})
                with self.assertRaises(ValueError): derive_u1.derive_q2(receipt, transcript)

        settled_boundary_mutations: dict[str, Callable[[list[dict[str, object]]], None]] = {
            "snapshot-settled-navigation": lambda rows: settled_snapshot_event(rows)["message"].update({"method": "Page.frameStartedNavigating", "params": {"frameId": "frame-primary", "url": "https://example.com/", "loaderId": "loader-1", "navigationType": "differentDocument"}}),
            "snapshot-settled-frame-start": lambda rows: settled_snapshot_event(rows)["message"].update({"method": "Page.frameStartedLoading", "params": {"frameId": "frame-primary"}}),
        }
        for name, mutate in settled_boundary_mutations.items():
            with self.subTest(name=name):
                receipt, transcript = authority(); mutate(transcript)
                for index, row in enumerate(transcript):
                    row["index"] = index
                    row["sha256"] = hashlib.sha256(json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
                receipt.update({"transcript_count": len(transcript), "transcript_last_index": len(transcript) - 1})
                with self.assertRaisesRegex(ValueError, "Q2 unexpected settled event"):
                    derive_u1.derive_q2(receipt, transcript)

    def test_q2_rejects_a_false_primary_snapshot_and_attachment(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        receipt = json.loads((fixture.root / "raw/q02/result.json").read_text())
        transcript = [json.loads(line) for line in (fixture.root / "raw/q02/cdp-transcript.jsonl").read_text().splitlines()]
        snapshot = next(row for row in transcript if row["kind"] == "response" and row["message"].get("id") == 3)
        next(info for info in snapshot["message"]["result"]["targetInfos"] if info["targetId"] == "target-primary")["attached"] = False
        attachment = next(row for row in transcript if row["message"].get("method") == "Target.attachedToTarget"
                          and row["message"]["params"]["targetInfo"]["targetId"] == "target-primary")
        attachment["message"]["params"]["targetInfo"]["attached"] = False
        for row in transcript:
            row["sha256"] = hashlib.sha256(json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
        with self.assertRaisesRegex(ValueError, "Q2 target attachment"):
            derive_u1.derive_q2(receipt, transcript)

    def test_q2_rejects_a_bootstrap_rogue_target_and_reassigned_navigation_events(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        receipt = json.loads((fixture.root / "raw/q02/result.json").read_text())
        transcript = [json.loads(line) for line in (fixture.root / "raw/q02/cdp-transcript.jsonl").read_text().splitlines()]
        snapshot_response = next(index for index, row in enumerate(transcript) if row["kind"] == "response" and row["message"].get("id") == 3)
        rogue = copy.deepcopy(transcript[snapshot_response + 1])
        rogue["kind"] = "event"
        rogue["message"] = {"method": "Target.targetCreated", "params": {"targetInfo": {"targetId": "target-rogue", "type": "page", "title": "", "attached": True, "url": "about:blank"}}}
        transcript.insert(snapshot_response + 1, rogue)
        for row in transcript:
            if row["message"].get("method") == "Target.targetInfoChanged":
                row["message"]["params"]["targetInfo"]["targetId"] = "target-rogue"
        for index, row in enumerate(transcript):
            row["index"] = index
            row["sha256"] = hashlib.sha256(json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
        receipt.update({"transcript_count": len(transcript), "transcript_last_index": len(transcript) - 1})
        with self.assertRaisesRegex(ValueError, "Q2 unknown target info"):
            derive_u1.derive_q2(receipt, transcript)

    def test_q2_rejects_a_duplicate_primary_attachment(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        receipt = json.loads((fixture.root / "raw/q02/result.json").read_text())
        transcript = [json.loads(line) for line in (fixture.root / "raw/q02/cdp-transcript.jsonl").read_text().splitlines()]
        attachment = next(index for index, row in enumerate(transcript) if row["message"].get("method") == "Target.attachedToTarget"
                          and row["message"]["params"]["targetInfo"]["targetId"] == "target-primary")
        transcript.insert(attachment + 1, copy.deepcopy(transcript[attachment]))
        for index, row in enumerate(transcript): row["index"] = index
        receipt.update({"transcript_count": len(transcript), "transcript_last_index": len(transcript) - 1})
        with self.assertRaisesRegex(ValueError, "Q2 target/session reassignment"):
            derive_u1.derive_q2(receipt, transcript)

    def test_q3_process_domains_reject_pid_and_pgid_reuse_in_derivation(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        receipts = [json.loads((fixture.root / f"raw/q03/state-{index}.json").read_text()) for index in range(3)]
        teardown = json.loads((fixture.root / "raw/q03/teardown.json").read_text())
        transcripts = [fixture.q3_transcripts[label] for label in ("A1", "A2", "B1")]

        mutations = (
            ("same-launch PID", 0, "fixture_pid", receipts[0]["browser_pid"]),
            ("cross-launch PID", 1, "fixture_pid", receipts[0]["browser_pid"]),
            ("same-launch PGID", 0, "fixture_process_group", receipts[0]["browser_process_group"]),
            ("cross-launch PGID", 1, "fixture_process_group", receipts[0]["browser_process_group"]),
        )
        for name, index, field, value in mutations:
            with self.subTest(name=name):
                changed = copy.deepcopy(receipts); changed_teardown = copy.deepcopy(teardown)
                changed[index][field] = value; changed_teardown["launches"][index][field] = value
                with self.assertRaisesRegex(ValueError, "Q3 reused"):
                    derive_u1.derive_q3(changed, changed_teardown, transcripts)

    def test_q3_validator_enforces_independent_pid_and_pgid_domains(self) -> None:
        def mutate_lifecycle(fixture: ValidPacket, index: int, field: str, value: int) -> None:
            state_path = fixture.root / f"raw/q03/state-{index}.json"
            teardown_path = fixture.root / "raw/q03/teardown.json"
            state = json.loads(state_path.read_text()); teardown = json.loads(teardown_path.read_text())
            state[field] = value; teardown["launches"][index][field] = value
            state_path.write_text(json.dumps(state), encoding="utf-8")
            teardown_path.write_text(json.dumps(teardown), encoding="utf-8")
            fixture.refresh_raw("Q3", str(state_path)); fixture.refresh_raw("Q3", str(teardown_path))

        for name, index, field, source_index, source_field, blocker in (
            ("same-launch PID", 0, "fixture_pid", 0, "browser_pid", "Q3:resource-reused:pid"),
            ("cross-launch PID", 1, "fixture_pid", 0, "browser_pid", "Q3:resource-reused:pid"),
            ("same-launch PGID", 0, "fixture_process_group", 0, "browser_process_group", "Q3:resource-reused:pgid"),
            ("cross-launch PGID", 1, "fixture_process_group", 0, "browser_process_group", "Q3:resource-reused:pgid"),
        ):
            with self.subTest(name=name):
                temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
                source = json.loads((fixture.root / f"raw/q03/state-{source_index}.json").read_text())[source_field]
                mutate_lifecycle(fixture, index, field, source)
                self.assertIn(blocker, self.check(fixture)["blockers"])

        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        mutate_lifecycle(fixture, 0, "browser_pid", 900)
        mutate_lifecycle(fixture, 2, "browser_process_group", 900)
        fixture.packet["cases"]["Q3"]["observations"]["process_ids"][0] = 900
        fixture.packet["cases"]["Q3"]["cleanup"]["process_id"] = 900
        self.assertEqual("GO", self.check(fixture)["verdict"])

    def test_q1_q2_q3_raw_receipts_are_authority_under_adversarial_mutation(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        q1_path = Path(fixture.packet["cases"]["Q1"]["observations"]["netlog_ref"])
        q2_path = fixture.root / "raw/q02/result.json"
        transcript_path = fixture.root / "raw/q02/cdp-transcript.jsonl"
        q3_path = fixture.root / "raw/q03/state-0.json"
        teardown_path = fixture.root / "raw/q03/teardown.json"
        originals = {path: file_bytes(path) for path in (q1_path, q2_path, transcript_path, q3_path, teardown_path)}

        def mutate(path: Path, change: Callable[[dict[str, object]], None]) -> None:
            document = json.loads(originals[path]); change(document)
            path.write_text(json.dumps(document), encoding="utf-8")
            fixture.refresh_raw("Q1" if path == q1_path else "Q2" if path == q2_path else "Q3", str(path))
            self.assertEqual("NO-GO", self.check(fixture)["verdict"])
            path.write_bytes(originals[path]); fixture.refresh_raw("Q1" if path == q1_path else "Q2" if path == q2_path else "Q3", str(path))

        def mutate_transcript(change: Callable[[list[dict[str, object]]], None]) -> None:
            rows = [json.loads(line) for line in originals[transcript_path].splitlines()]; change(rows)
            for row in rows:
                encoded = json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode(); row["sha256"] = hashlib.sha256(encoded).hexdigest()
            content = b"".join((json.dumps(row, sort_keys=True, separators=(",", ":")) + "\n").encode() for row in rows)
            transcript_path.write_bytes(content)
            result = json.loads(originals[q2_path]); result.update({"transcript_sha256": hashlib.sha256(content).hexdigest(), "transcript_count": len(rows), "transcript_first_index": rows[0]["index"], "transcript_last_index": rows[-1]["index"]})
            q2_path.write_text(json.dumps(result), encoding="utf-8"); fixture.refresh_raw("Q2", str(transcript_path)); fixture.refresh_raw("Q2", str(q2_path))
            self.assertEqual("NO-GO", self.check(fixture)["verdict"])
            transcript_path.write_bytes(originals[transcript_path]); q2_path.write_bytes(originals[q2_path]); fixture.refresh_raw("Q2", str(transcript_path)); fixture.refresh_raw("Q2", str(q2_path))

        history_responses = lambda rows: [row for row in rows if isinstance(row["message"].get("result"), dict) and "currentIndex" in row["message"]["result"]]
        def duplicate_transition_proof(rows: list[dict[str, object]]) -> None:
            index = next(i for i, row in enumerate(rows) if row["message"].get("method") == "Page.frameNavigated")
            rows.insert(index + 1, copy.deepcopy(rows[index]))
            for current, row in enumerate(rows): row["index"] = current
        def duplicate_target_info(rows: list[dict[str, object]]) -> None:
            index = next(i for i, row in enumerate(rows) if row["message"].get("method") == "Target.targetInfoChanged"
                         and row["message"]["params"]["targetInfo"]["targetId"] == "target-primary")
            rows.insert(index + 1, copy.deepcopy(rows[index]))
            for current, row in enumerate(rows): row["index"] = current
        def extra_request(rows: list[dict[str, object]]) -> None:
            index = next(i for i, row in enumerate(rows) if row["message"].get("method") == "Browser.close")
            rows.insert(index, {"index": index, "at": rows[index]["at"], "kind": "request", "message": {"id": 999, "method": "Page.enable", "params": {}, "sessionId": "session-primary"}, "sha256": ""})
            for current, row in enumerate(rows): row["index"] = current
        def target_info_after_destroy(rows: list[dict[str, object]]) -> None:
            index = next(i for i, row in enumerate(rows) if row["message"].get("method") == "Target.targetDestroyed")
            message = {"method": "Target.targetInfoChanged", "params": {"targetInfo": {"targetId": "target-created", "type": "page", "attached": False, "url": "about:blank"}}}
            rows.insert(index + 1, {"index": index + 1, "at": rows[index]["at"], "kind": "event", "message": message, "sha256": ""})
            for current, row in enumerate(rows): row["index"] = current
        transcript_mutations = (
            lambda rows: rows.__delitem__(10),
            lambda rows: rows.insert(10, copy.deepcopy(rows[10])),
            lambda rows: history_responses(rows)[1]["message"]["result"].update({"currentIndex": 1}),
            lambda rows: rows.append({**copy.deepcopy(rows[-1]), "index": len(rows)}),
            lambda rows: next(row for row in rows if row["message"].get("method") == "Page.frameStartedLoading")["message"].update({"sessionId": "wrong-session"}),
            lambda rows: next(row for row in rows if row["message"].get("method") == "Page.frameStoppedLoading")["message"]["params"].update({"frameId": "wrong-frame"}),
            lambda rows: next(row for row in rows if row["message"].get("method") == "Page.frameNavigated")["message"]["params"]["frame"].update({"url": "https://wrong.invalid/"}),
            lambda rows: next(row for row in rows if row["message"].get("method") == "Page.loadEventFired")["message"].update({"method": "Page.unknownEvent"}),
            duplicate_transition_proof,
            lambda rows: next(row for row in rows if row["message"].get("method") == "Target.targetInfoChanged"
                and row["message"]["params"]["targetInfo"]["targetId"] == "target-primary")["message"]["params"]["targetInfo"].update({"attached": False}),
            target_info_after_destroy,
            extra_request,
        )
        for change in transcript_mutations:
            with self.subTest(case="Q2-transcript", mutation=transcript_mutations.index(change)): mutate_transcript(change)
        for change in (lambda d: d["lifecycle"].update({"browser_pid": 999}), lambda d: d["lifecycle"].update({"browser_process_absent": False})):
            mutate(q2_path, change)
        q3_mutations = (
            lambda d: d.update({"profile_path": str(fixture.root / "profiles/wrong")}),
            lambda d: d.update({"browser_pid": 999}), lambda d: d.update({"browser_port": 9999}),
            lambda d: d["evaluation"]["response"]["result"]["result"].update({"value": "B"}),
            lambda d: d.update({"browser_listener_absent": False}),
        )
        for change in q3_mutations:
            with self.subTest(case="Q3", mutation=q3_mutations.index(change)): mutate(q3_path, change)
        mutate(q3_path, lambda d: d.update({"raw_dir": d["profile_path"]}))
        mutate(teardown_path, lambda d: d["fixture_states_removed"].__setitem__(1, False))
        mutate(teardown_path, lambda d: d.update({"profiles_removed": [1, 1, 1]}))
        mutate(teardown_path, lambda d: d.update({"fixture_states_removed": ["yes", "yes", "yes"]}))
        mutate(teardown_path, lambda d: d.update({"profiles_removed": [True, 1, True]}))
        fixture.packet["cases"]["Q3"]["observations"]["teardown_facts"] = [1, 1, 1]
        self.assertEqual("NO-GO", self.check(fixture)["verdict"])
        mutate(q1_path, lambda d: d["events"][1]["params"].update({"url": "https://example.net/"}))
        measurement_path = fixture.root / "raw/q01/measurements.json"
        measurement_original = file_bytes(measurement_path)
        measurement = json.loads(measurement_original); measurement["sample_count"] = 30.0
        measurement_path.write_text(json.dumps(measurement)); fixture.refresh_raw("Q1", str(measurement_path))
        self.assertEqual("NO-GO", self.check(fixture)["verdict"])
        measurement = json.loads(measurement_original); measurement["artifact_binding"]["app_bytes"] = float(measurement["artifact_binding"]["app_bytes"])
        measurement_path.write_text(json.dumps(measurement)); fixture.refresh_raw("Q1", str(measurement_path))
        self.assertEqual("NO-GO", self.check(fixture)["verdict"])
        measurement_path.write_bytes(measurement_original); fixture.refresh_raw("Q1", str(measurement_path))
        fixture.packet["cases"]["Q2"]["observations"]["natural_exit"] = False
        self.assertIn("Q2:raw-observation-mismatch", self.check(fixture)["blockers"])

    def test_q1_q3_cleanup_and_cross_case_fixture_resources_are_receipt_bound(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        fixture.packet["cases"]["Q1"]["cleanup"]["process_id"] = 999
        self.assertIn("Q1:receipt-cleanup-binding", self.check(fixture)["blockers"])
        fixture.packet["cases"]["Q1"]["cleanup"]["process_id"] = 4101
        fixture.packet["cases"]["Q3"]["cleanup"]["fixture_state_removed"] = False
        self.assertIn("Q3:receipt-cleanup-binding", self.check(fixture)["blockers"])
        fixture.packet["cases"]["Q3"]["cleanup"]["fixture_state_removed"] = True
        q2 = json.loads((fixture.root / "raw/q02/result.json").read_text())
        state_path = fixture.root / "raw/q03/state-0.json"; teardown_path = fixture.root / "raw/q03/teardown.json"
        state = json.loads(state_path.read_text()); teardown = json.loads(teardown_path.read_text())
        state["fixture_port"] = q2["lifecycle"]["fixture_port"]; teardown["launches"][0]["fixture_port"] = state["fixture_port"]
        state_path.write_text(json.dumps(state)); teardown_path.write_text(json.dumps(teardown)); fixture.refresh_raw("Q3", str(state_path)); fixture.refresh_raw("Q3", str(teardown_path))
        self.assertIn("Q3:resource-reused:port", self.check(fixture)["blockers"])

    def test_q2_consumes_an_allowed_page_event_before_the_command_response(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        transcript = fixture.root / "raw/q02/cdp-transcript.jsonl"
        rows = [json.loads(line) for line in transcript.read_text().splitlines()]
        request_index = next(index for index, row in enumerate(rows) if row["kind"] == "request" and row["message"].get("method") == "Page.navigate")
        event = rows.pop(request_index + 2); self.assertEqual(event["message"]["method"], "Page.frameStartedNavigating")
        event["at"] = rows[request_index]["at"]
        rows.insert(request_index + 1, event)
        for index, row in enumerate(rows):
            row["index"] = index
            row["sha256"] = hashlib.sha256(json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
        content = b"".join((json.dumps(row, sort_keys=True, separators=(",", ":")) + "\n").encode() for row in rows)
        transcript.write_bytes(content); fixture.refresh_raw("Q2", str(transcript))
        result_path = fixture.root / "raw/q02/result.json"; result = json.loads(result_path.read_text())
        result["transcript_sha256"] = hashlib.sha256(content).hexdigest(); result_path.write_text(json.dumps(result)); fixture.refresh_raw("Q2", str(result_path))
        checked = self.check(fixture); self.assertEqual("GO", checked["verdict"], checked)

    def test_q3_chronology_and_lexical_path_aliases_fail_closed(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        state = fixture.root / "raw/q03/state-1.json"; receipt = json.loads(state.read_text())
        base = fixture.q0_time + timedelta(minutes=2, seconds=40)
        for seconds, key in enumerate(("started_at", "browser_exited_at", "cleanup_finished_at", "finished_at")):
            receipt[key] = fixture.utc(base + timedelta(seconds=seconds))
        state.write_text(json.dumps(receipt), encoding="utf-8"); fixture.refresh_raw("Q3", str(state))
        self.assertEqual("NO-GO", self.check(fixture)["verdict"])

        temporary2, fixture2 = self.fixture(); self.addCleanup(temporary2.cleanup)
        fixture2.packet["cases"]["Q3"]["cleanup"]["profile_path"] = str(fixture2.root / "profiles/../profiles/Q3-A")
        self.assertIn("Q3:cleanup-profile-path", self.check(fixture2)["blockers"])
        ref = fixture2.packet["cases"]["Q1"]["raw_refs"][0]
        ref["absolute_path"] = str(fixture2.root / "raw/q01/../q01/process-samples.csv")
        self.assertIn("Q1:raw-ref:path-not-absolute", self.check(fixture2)["blockers"])

    def test_q1_wall_clock_spacing_cannot_replace_monotonic_elapsed_readings(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        path = fixture.root / "raw/q01/measurements.json"; measurement = json.loads(path.read_text())
        measurement["cdp_ready_at"] = fixture.utc(fixture.q0_time + timedelta(minutes=1, seconds=1))
        measurement["https_ready_at"] = fixture.utc(fixture.q0_time + timedelta(minutes=1, seconds=20))
        measurement["launch_to_cdp_ms"] = 123.0; measurement["launch_to_first_https_ms"] = 456.0
        path.write_text(json.dumps(measurement), encoding="utf-8"); fixture.refresh_raw("Q1", str(path))
        fixture.packet["cases"]["Q1"]["observations"].update({"launch_to_cdp_ms": 123.0, "launch_to_first_https_ms": 456.0})
        self.assertEqual("GO", self.check(fixture)["verdict"])

    def test_public_validate_exposes_only_the_canonical_run_root(self) -> None:
        self.assertEqual(["run_root"], list(inspect.signature(validate).parameters))

    def test_task7_is_terminal_bounded_closure_without_executable_procedure(self) -> None:
        task7 = task7_section()
        normalized = " ".join(task7.split())
        self.assertEqual([], task7_shell_blocks())
        for required in (
            "bounded-closed, inconclusive",
            "Runs `run-01` through `run-14` are immutable and nonreusable",
            "No Run15 was selected or run by this bounded decision",
            "No next unused root is selected by this plan; Run15 is neither authorized nor implied",
            "There is no active root. No next unused root is selected by this plan; Run15 is neither authorized nor implied.",
            "explicit founder decision, a newly amended plan, and an explicitly allocated new immutable root",
            "No `run-01.json`, `verdict.json`, or receipt directory exists for Run14",
        ):
            self.assertIn(required, normalized)
        self.assertNotIn("Run:\\n\\n```sh", task7)
        self.assertNotIn("RUN_ROOT=", task7)
        self.assertNotIn("LOG_ROOT=", task7)
        self.assertNotIn("The current next unused root", task7)

    def test_readme_operator_procedure_is_archived_and_requires_new_authorization(self) -> None:
        readme = " ".join(README.read_text(encoding="utf-8").split())
        for required in (
            "## Archived operator procedure",
            "The operator procedure is closed for this bounded plan.",
            "No root is active now.",
            "explicit founder decision, a newly amended plan, and an explicitly allocated new immutable root",
            "must not reuse Run14 or infer an attempt number",
        ):
            self.assertIn(required, readme)
        self.assertNotIn("RUN_ROOT=/absolute/external/u1/run-N", readme)
        self.assertNotIn("LOG_ROOT=/absolute/external/u1/run-N-operator-logs", readme)
        self.assertNotIn("Replace `N` with a never-used attempt number", readme)
        self.assertNotIn("select the next unused run root", readme)

    def test_public_validate_ignores_a_mutable_matrix_global(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        with mock.patch.object(validator, "CANONICAL_MATRIX_PATH", fixture.matrix_path, create=True):
            result = validate(fixture.root)
        self.assertIn("run-01.json:matrix-sha256", result["blockers"])

    def test_exact_integer_predicate_rejects_boole(self) -> None:
        self.assertTrue(validator._is_int(0))
        self.assertFalse(validator._is_int(False))

    def test_public_validate_rejects_every_dependency_override(self) -> None:
        for keyword in ("matrix_path", "u0_run_path", "u0_source_inventory_path", "u0_retained_artifacts_path", "repository_root", "now", "signature_policy", "archive_projection"):
            with self.subTest(keyword=keyword), self.assertRaises(TypeError):
                validate(Path("/missing"), **{keyword: object()})

    def test_u0_evaluator_failures_are_one_baseline_blocker(self) -> None:
        failures = [SyntaxError(), RuntimeError(), json.JSONDecodeError("bad", "{", 0), SystemExit(2)]
        for failure in failures:
            errors: list[str] = []
            with self.subTest(failure=type(failure).__name__), mock.patch("validate_u1.importlib.util.spec_from_file_location", side_effect=failure):
                validator._canonical_u0_result(Path("/unused"), errors)
            self.assertEqual(["u0:baseline-invalid"], errors)

    def test_opened_file_rejects_file_and_component_replacement(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve(); component = root / "component"; component.mkdir()
            target = component / "value"; target.write_text("original", encoding="utf-8")
            opened = validator._open_beneath(root, target)
            replacement = component / "replacement"; replacement.write_text("changed!", encoding="utf-8"); os.replace(replacement, target)
            with self.assertRaises(OSError): opened.stat()
            target.write_text("original", encoding="utf-8"); opened = validator._open_beneath(root, target)
            old_component = root / "old-component"; component.rename(old_component); component.mkdir(); (component / "value").write_text("original", encoding="utf-8")
            with self.assertRaises(OSError): opened.stat()

    def test_open_beneath_rejects_invalid_forms_before_open(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve(); outside = root.parent / f"{root.name}-outside-probe"
            outside.write_text("must not open", encoding="utf-8"); self.addCleanup(outside.unlink, missing_ok=True)
            invalid = ((Path("relative-root"), Path("relative-root/value")), (root, root), (root, root / ".." / outside.name))
            for candidate_root, target in invalid:
                with self.subTest(root=candidate_root, target=target), mock.patch("validate_u1.os.open", wraps=os.open) as opened:
                    with self.assertRaises((OSError, ValueError)):
                        validator._open_beneath(candidate_root, target)
                    opened.assert_not_called()

    def test_bounded_bytes_rejects_growth_beyond_cap(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory).resolve() / "growth.csv"; path.write_bytes(b"x" * 17)
            opened = validator._open_beneath(path.parent, path)
            with self.assertRaises(ValueError):
                validator._bounded_bytes(opened, 16)

    def test_q1_summary_rejects_the_expected_row_plus_one(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory).resolve() / "samples.csv"
            rows = ["sample_index,after_settle,cpu,rss_bytes", *[f"{index},true,1,1" for index in range(1, 32)]]
            path.write_text("\n".join(rows) + "\n", encoding="utf-8")
            opened = validator._open_beneath(path.parent, path); errors: list[str] = []
            self.assertIsNone(validator._q1_summary(opened, errors))
            self.assertEqual(["Q1:samples-invalid"], errors)

    def test_jsonc_structured_read_is_capped(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "services.jsonc"
            with path.open("wb") as stream:
                stream.seek(validator.STRUCTURED_READ_LIMIT); stream.write(b"x")
            errors: list[str] = []
            self.assertIsNone(validator._jsonc_load(path, errors)[0])
            self.assertEqual(["Q10:catalogue-invalid"], errors)

    def test_signature_verification_uses_timed_absolute_trusted_binary(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        real_run = subprocess.run
        with mock.patch("validate_u1.subprocess.run", wraps=real_run) as run:
            self.check(fixture)
        ssh_calls = [call for call in run.call_args_list if call.args and call.args[0]]
        self.assertTrue(ssh_calls)
        for call in ssh_calls:
            self.assertEqual("/usr/bin/ssh-keygen", call.args[0][0])
            self.assertEqual(validator.SSH_TIMEOUT_SECONDS, call.kwargs["timeout"])

        with mock.patch("validate_u1.subprocess.run", side_effect=subprocess.TimeoutExpired("ssh-keygen", 1)):
            blockers = self.check(fixture)["blockers"]
        self.assertIn("Q4:signing-key-invalid", blockers)

    def test_numeric_fields_reject_boole_table(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        mutations = [
            ("Q1 app bytes", lambda p: p["cases"]["Q1"]["observations"].update({"app_bytes": True}), "Q1:predicate-failed"),
            ("Q1 summary", lambda p: p["cases"]["Q1"]["observations"]["cpu"].update({"min": False}), "Q1:summary-mismatch"),
            ("Q2 count", lambda p: p["cases"]["Q2"]["observations"].update({"initial_page_target_count": True}), "Q2:predicate-failed"),
            ("Q3 pid", lambda p: p["cases"]["Q3"]["observations"]["process_ids"].__setitem__(0, True), "Q3:predicate-failed"),
            ("Q3 port", lambda p: p["cases"]["Q3"]["observations"]["ports"].__setitem__(0, True), "Q3:predicate-failed"),
            ("Q4 sequence", lambda p: p["cases"]["Q4"]["observations"]["ui_steps"][0].update({"sequence": True}), "Q4:predicate-failed"),
            ("Q5 bytes", lambda p: p["cases"]["Q5"]["observations"].update({"fixture_bytes": True, "output_bytes": True}), "Q5:predicate-failed"),
            ("Q6 count", lambda p: p["cases"]["Q6"]["observations"].update({"decoder_error_count": False}), "Q6:predicate-failed"),
            ("Q7 count", lambda p: p["cases"]["Q7"]["observations"].update({"fixture_http_request_count": False}), "Q7:predicate-failed"),
            ("Q8 position", lambda p: p["cases"]["Q8"]["observations"]["controls"][0].update({"focus_position": True}), "Q8:predicate-failed"),
            ("Q10 status", lambda p: p["cases"]["Q10"]["observations"].update({"catalogue_status": True}), "Q10:predicate-failed"),
            ("Q10 index", lambda p: p["cases"]["Q10"]["observations"].update({"wikipedia_index": True}), "Q10:predicate-failed"),
            ("Q11 return code", lambda p: p["cases"]["Q11"]["observations"].update({"launch_rc": False}), "Q11:predicate-failed"),
            ("Q12 return code", lambda p: p["cases"]["Q12"]["observations"]["command_return_codes"].__setitem__(1, False), "Q12:predicate-failed"),
            ("raw bytes", lambda p: p["cases"]["Q6"]["raw_refs"][0].update({"bytes": True}), "Q6:raw-ref:size"),
            ("cleanup pid", lambda p: p["cases"]["Q1"]["cleanup"].update({"process_id": True}), "Q1:cleanup-process-id"),
            ("cleanup port", lambda p: p["cases"]["Q1"]["cleanup"].update({"port": True}), "Q1:cleanup-port"),
        ]
        for name, mutate, blocker in mutations:
            with self.subTest(name=name):
                fixture.packet = copy.deepcopy(original); mutate(fixture.packet)
                self.assertIn(blocker, self.check(fixture)["blockers"])

    def test_native_nonce_is_one_bounded_safe_component(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        for nonce in (".", "..", "a/b", "a\\b", "-leading", "x" * 65):
            with self.subTest(nonce=nonce):
                fixture.packet = copy.deepcopy(original)
                for case_id in ("Q11", "Q12"):
                    observations = fixture.packet["cases"][case_id]["observations"]
                    observations["run_nonce"] = nonce
                    observations["staged_app_path"] = f"/Users/Shared/Helium-U1/{nonce}/Helium.app"
                self.assertIn("Q11:predicate-failed", self.check(fixture)["blockers"])

    def test_public_validate_rejects_a_caller_supplied_matrix_key(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        result = validate(fixture.root)
        self.assertEqual("NO-GO", result["verdict"])
        self.assertEqual("NO-GO", result["verdict"])

    def test_q2_created_tab_is_the_same_nonempty_target_that_closes(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        observations = fixture.packet["cases"]["Q2"]["observations"]
        observations["closed_target_id"] = observations["created_target_id"]
        self.assertNotIn("Q2:predicate-failed", self.check(fixture)["blockers"])

    def test_q10_jsonc_scanner_selects_unique_w_row_at_actual_index(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        observations = fixture.packet["cases"]["Q10"]["observations"]
        row = observations["wikipedia_row"]
        content = ("[\n// unrelated row\n{\"s\":\"Other\",\"u\":\"https://example.com/?q={searchTerms}\",\"ts\":[\"x\"]},\n"
                   "/* selected row */ {\"s\":\"Wikipedia\",\"u\":\"https:\\/\\/en.wikipedia.org\\/wiki\\/Special:Search?search={searchTerms}\",\"ts\":[\"w\"],},\n]\n").encode()
        path_text = observations["catalogue_ref"]
        Path(path_text).write_bytes(content); fixture.refresh_raw("Q10", path_text)
        observations.update({"catalogue_bytes": len(content), "catalogue_sha256": hashlib.sha256(content).hexdigest(), "root_count": 2, "wikipedia_index": 1, "wikipedia_row": row})
        receipt_path = Path(observations["native_ui_receipt_ref"]); receipt = json.loads(receipt_path.read_text())
        receipt["catalogue"].update({"bytes": len(content), "sha256": hashlib.sha256(content).hexdigest(), "root_count": 2})
        receipt_path.write_text(json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n")
        fixture.refresh_raw("Q10", str(receipt_path)); observations["native_ui_receipt_sha256"] = file_digest(receipt_path)
        self.assertNotIn("Q10:catalogue-invalid", self.check(fixture)["blockers"])
        self.assertNotIn("Q10:predicate-failed", self.check(fixture)["blockers"])

    def test_native_reference_must_be_the_full_canonical_u0_projection(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        for case_id in ("Q11", "Q12"):
            path_text = fixture.packet["cases"][case_id]["observations"]["reference_manifest_ref"]
            manifest = json.loads(Path(path_text).read_text(encoding="utf-8")); manifest["entries"] = manifest["entries"][:1]
            Path(path_text).write_text(json.dumps(manifest) + "\n", encoding="utf-8"); fixture.refresh_raw(case_id, path_text)
        blockers = self.check(fixture)["blockers"]
        self.assertIn("Q11:manifest-u0-projection", blockers)
        self.assertIn("Q12:manifest-u0-projection", blockers)

    def test_arbitrary_archive_cannot_be_paired_with_valid_extracted_manifests(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        observations = fixture.packet["cases"]["Q11"]["observations"]
        archive_path = Path(observations["transfer_archive_ref"])
        stream = io.BytesIO()
        with zipfile.ZipFile(stream, "w", compression=zipfile.ZIP_STORED) as archive:
            archive.writestr("u1-archive-manifest.json", b'{"schema":"unrelated"}\n')
        content = stream.getvalue(); archive_path.write_bytes(content); fixture.refresh_raw("Q11", str(archive_path))
        observations.update({"transfer_archive_bytes": len(content), "transfer_archive_sha256": hashlib.sha256(content).hexdigest()})
        self.assertIn("Q11:archive-payload-binding", self.check(fixture)["blockers"])

    def test_manifest_only_archive_cannot_substitute_for_the_app_payload(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        self.rewrite_archive(fixture, lambda members: members.__setitem__(slice(None), [member for member in members if member[0].filename == "u1-archive-manifest.json"]))
        self.assertIn("Q11:archive-payload-binding", self.check(fixture)["blockers"])

    def test_zip_structured_and_symlink_members_are_capped_before_read(self) -> None:
        cases = [
            ("u1-archive-manifest.json", b"x" * (validator.STRUCTURED_READ_LIMIT + 1), "Q11:archive-manifest-binding"),
            ("Helium.app/Contents/Current", b"x" * 4097, "Q11:archive-payload-binding"),
        ]
        for member, content, blocker in cases:
            with self.subTest(member=member):
                temporary, fixture = self.fixture()
                try:
                    self.rewrite_archive(fixture, lambda members: self.replace_zip_member(members, member, content=content))
                    self.assertIn(blocker, self.check(fixture)["blockers"])
                finally:
                    temporary.cleanup()

    def test_archive_payload_tree_fails_closed(self) -> None:
        mutations = {
            "missing member": lambda members: members.__setitem__(slice(None), [member for member in members if member[0].filename != "Helium.app/Contents/Info.plist"]),
            "extra member": lambda members: members.append((self.zip_member("Helium.app/extra", stat.S_IFREG | 0o600), b"extra")),
            "altered bytes": lambda members: self.replace_zip_member(members, "Helium.app/Contents/Info.plist", content=b"changed\n"),
            "altered mode": lambda members: self.replace_zip_member(members, "Helium.app/Contents/Info.plist", mode=stat.S_IFREG | 0o700),
            "altered directory mode": lambda members: self.replace_zip_member(members, "Helium.app/Contents/", mode=stat.S_IFDIR | 0o755),
            "altered symlink": lambda members: self.replace_zip_member(members, "Helium.app/Contents/Current", content=b"Elsewhere"),
            "path escape": lambda members: members.append((self.zip_member("Helium.app/../escape", stat.S_IFREG | 0o600), b"escape")),
            "duplicate": lambda members: members.append((copy.copy(members[-1][0]), members[-1][1])),
        }
        for name, mutate in mutations.items():
            with self.subTest(name=name):
                temporary, fixture = self.fixture()
                try:
                    self.rewrite_archive(fixture, mutate)
                    self.assertIn("Q11:archive-payload-binding", self.check(fixture)["blockers"])
                finally: temporary.cleanup()

    def test_appledouble_magic_does_not_authorize_arbitrary_trailing_bytes(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        self.rewrite_archive(fixture, lambda members: self.replace_appledouble(members, lambda _: b"\x00\x05\x16\x07garbage"))
        self.assertIn("Q11:archive-payload-binding", self.check(fixture)["blockers"])

    def test_appledouble_container_fails_closed(self) -> None:
        def patch(content: bytes, offset: int, value: bytes) -> bytes:
            return content[:offset] + value + content[offset + len(value):]
        mutations = {
            "truncation": lambda content: content[:-1],
            "invalid count and table": lambda content: patch(content, 24, struct.pack(">H", 3)),
            "truncated entry table": lambda content: content[:35],
            "unknown entry id": lambda content: patch(content, 26, struct.pack(">I", 99)),
            "duplicate entry id": lambda content: patch(content, 38, content[26:30]),
            "out of bounds": lambda content: patch(content, 30, struct.pack(">I", len(content) + 1)),
            "overlap": lambda content: patch(content, 42, struct.pack(">I", 51)),
            "trailing bytes": lambda content: content + b"trailing",
            "oversized": lambda content: content + b"\0" * (16 * 1024 * 1024 + 1 - len(content)),
        }
        for name, mutation in mutations.items():
            with self.subTest(name=name):
                temporary, fixture = self.fixture()
                try:
                    self.rewrite_archive(fixture, lambda members: self.replace_appledouble(members, mutation))
                    self.assertIn("Q11:archive-payload-binding", self.check(fixture)["blockers"])
                finally: temporary.cleanup()

    def test_actual_ditto_appledouble_sidecars_are_structurally_accepted(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        archive_path = Path(fixture.packet["cases"]["Q11"]["observations"]["transfer_archive_ref"])
        with zipfile.ZipFile(archive_path) as archive:
            self.assertTrue(any(PurePosixPath(info.filename).name.startswith("._") for info in archive.infolist()))
        self.assertNotIn("Q11:archive-payload-binding", self.check(fixture)["blockers"])

    @staticmethod
    def zip_member(name: str, mode: int) -> zipfile.ZipInfo:
        member = zipfile.ZipInfo(name, date_time=(2026, 8, 25, 0, 0, 0)); member.create_system = 3; member.external_attr = mode << 16
        return member

    @staticmethod
    def replace_zip_member(members: list[tuple[zipfile.ZipInfo, bytes]], name: str, *, content: bytes | None = None, mode: int | None = None) -> None:
        index = next(index for index, member in enumerate(members) if member[0].filename == name)
        info, current = members[index]; info = copy.copy(info)
        if mode is not None: info.external_attr = mode << 16
        members[index] = (info, current if content is None else content)

    @staticmethod
    def replace_appledouble(members: list[tuple[zipfile.ZipInfo, bytes]], mutation: Callable[[bytes], bytes]) -> None:
        index = next(index for index, member in enumerate(members) if PurePosixPath(member[0].filename).name.startswith("._"))
        info, content = members[index]; members[index] = (info, mutation(content))

    def test_q0_is_derived_from_the_three_u0_authority_records(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        source_path = fixture.root / "source-inventory.json"
        inventory = json.loads(U0_SOURCE.read_text(encoding="utf-8"))
        inventory["selected_pair"]["core"]["tag"] = "0.15.7-authority-test"
        inventory["selected_pair_relation"]["core_tag"] = "0.15.7-authority-test"
        source_path.write_text(json.dumps(inventory), encoding="utf-8")
        obs = fixture.packet["cases"]["Q0"]["observations"]
        obs["core_tag"] = "0.15.7-authority-test"
        obs["selected_pair"] = "0.15.7-authority-test/0.15.7.1"
        obs["core_release_url"] = "https://github.com/imputnet/helium/releases/tag/0.15.7-authority-test"
        result = self.check(fixture, u0_source_inventory_path=source_path)
        self.assertIn("u0:baseline-invalid", result["blockers"])

    def test_q0_authority_observations_branch_on_exact_commit_packaging(self) -> None:
        authority = {
            "core": {"kind": "release-tag", "repository": "https://github.com/imputnet/helium.git", "release_tag": "0.16.2", "commit": "b0cbc001d3798950f1eef654bd0e747c18fd6f43", "tree": "507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf", "observed_ref": "refs/tags/0.16.2", "observed_ref_commit": "b0cbc001d3798950f1eef654bd0e747c18fd6f43", "captured_at": "2026-08-29T12:00:00Z", "commit_message": "release: helium 0.16.2"},
            "packaging": {"kind": "exact-commit", "repository": "https://github.com/imputnet/helium-macos.git", "commit": "e03ee6d666be4a82e37d91b431df7bddf615839e", "tree": "143f06008938ed6faba6f039c8e6e1878240025a", "version_hint": "0.16.2.1", "observed_ref": "refs/heads/main", "observed_ref_commit": "e03ee6d666be4a82e37d91b431df7bddf615839e", "captured_at": "2026-08-29T12:00:00Z", "commit_message": "update: helium 0.16.2.1"},
            "packaging_core_gitlink": "b0cbc001d3798950f1eef654bd0e747c18fd6f43",
        }
        observations = runner.q0_authority_observations({"source_authority": authority})
        self.assertEqual("0.16.2/e03ee6d666be4a82e37d91b431df7bddf615839e", observations["selected_pair"])
        self.assertEqual("exact-commit", observations["packaging_authority_kind"])
        self.assertEqual("refs/heads/main", observations["packaging_authority_ref"])
        self.assertIsNone(observations["packaging_tag"])
        self.assertEqual("https://github.com/imputnet/helium-macos/commit/e03ee6d666be4a82e37d91b431df7bddf615839e", observations["packaging_release_url"])

    def test_u0_to_u1_accepts_explicit_authority_with_manifest_and_unrelated_closure_records(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        core = {"kind": "release-tag", "repository": "https://github.com/imputnet/helium.git", "release_tag": "0.16.2", "commit": "b0cbc001d3798950f1eef654bd0e747c18fd6f43", "tree": "507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf", "observed_ref": "refs/tags/0.16.2", "observed_ref_commit": "b0cbc001d3798950f1eef654bd0e747c18fd6f43", "captured_at": "2026-08-29T12:00:00Z", "commit_message": "release: helium 0.16.2"}
        packaging = {"kind": "exact-commit", "repository": "https://github.com/imputnet/helium-macos.git", "commit": "e03ee6d666be4a82e37d91b431df7bddf615839e", "tree": "143f06008938ed6faba6f039c8e6e1878240025a", "version_hint": "0.16.2.1", "observed_ref": "refs/heads/main", "observed_ref_commit": "e03ee6d666be4a82e37d91b431df7bddf615839e", "captured_at": "2026-08-29T12:00:00Z", "commit_message": "update: helium 0.16.2.1"}
        source = copy.deepcopy(fixture.u0_source)
        source.update({
            "source_authority": {"core": core, "packaging": packaging, "packaging_core_gitlink": core["commit"]},
            "selected_pair": {"core": {"repository": core["repository"], "commit": core["commit"], "tree": core["tree"], "tag": core["release_tag"]}, "packaging": {"repository": packaging["repository"], "commit": packaging["commit"], "tree": packaging["tree"], "version_hint": packaging["version_hint"], "manifest_artifact_id": "packaging-core-pin", "manifest_field": "submodule.helium-chromium", "manifest_path": ".gitmodules"}},
            "selected_pair_relation": {"core_repository": core["repository"], "core_tag": core["release_tag"], "packaging_repository": packaging["repository"], "packaging_version_hint": packaging["version_hint"], "packaging_manifest_artifact_id": "packaging-core-pin"},
            "primary_metadata": [{"artifact_id": "helium-tag-refs", "kind": "tag-refs", "repository": core["repository"]}, {"artifact_id": "helium-release-metadata", "kind": "release-metadata", "repository": core["repository"], "tag": core["release_tag"], "version": core["release_tag"], "peeled_commit": core["commit"], "tree": core["tree"]}, {"artifact_id": "helium-macos-commit-metadata", "kind": "commit-metadata", "repository": packaging["repository"], "commit": packaging["commit"], "tree": packaging["tree"], "version_hint": packaging["version_hint"]}],
            "authority_classes": [{"id": "latest-stable-source-pair", "status": "present", "selected_commit": packaging["commit"], "derived_input_ids": [f"git:{core['repository']}@{core['commit']}", f"git:{packaging['repository']}@{packaging['commit']}"]}, {"id": "build-source-closure", "status": "present", "selected_commit": packaging["commit"], "derived_input_ids": ["closure:attempt-12"]}],
            "inputs": [{"id": f"git:{core['repository']}@{core['commit']}", "revision": core["commit"], "source_url": core["repository"]}, {"id": f"git:{packaging['repository']}@{packaging['commit']}", "revision": packaging["commit"], "source_url": packaging["repository"]}, {"id": "closure:attempt-12", "revision": "derived", "source_url": "local"}],
        })
        source_path = fixture.root / "source-inventory.json"
        shutil.copy2(EVIDENCE / "validate_evidence.py", fixture.root / "validate_evidence.py")
        source_path.write_text(json.dumps(source), encoding="utf-8")
        self.assertNotIn("u0:authority-invalid", self.check(fixture, u0_source_inventory_path=source_path)["blockers"])
        for name, mutate in (
            ("selected pair", lambda value: value["selected_pair"]["packaging"].update({"version_hint": "0.15.7"})),
            ("stale metadata", lambda value: value["primary_metadata"].append({"artifact_id": "helium-macos-release-metadata-0.15.7", "kind": "release-metadata", "repository": "https://github.com/imputnet/helium-macos.git", "tag": "0.15.7.1", "version": "0.15.7.1", "peeled_commit": "88cfff0878eaf8891dd1c64f3c0db48778f7a25e"})),
            ("stale Git input", lambda value: value["inputs"].append({"id": "git:https://github.com/imputnet/helium-macos.git@88cfff0878eaf8891dd1c64f3c0db48778f7a25e", "revision": "88cfff0878eaf8891dd1c64f3c0db48778f7a25e", "source_url": "https://github.com/imputnet/helium-macos.git"})),
        ):
            with self.subTest(name=name):
                contradictory = copy.deepcopy(source); mutate(contradictory)
                source_path.write_text(json.dumps(contradictory), encoding="utf-8")
                self.assertIn("u0:authority-invalid", self.check(fixture, u0_source_inventory_path=source_path)["blockers"])

    def test_u0_authority_and_semantic_false_passes_are_rejected(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        mutations = [
            ("Q1 bool is not numeric", lambda: fixture.packet["cases"]["Q1"]["observations"].update({"app_bytes": True}), "Q1:predicate-failed"),
            ("Q2 empty target id", lambda: fixture.packet["cases"]["Q2"]["observations"].update({"created_target_id": "", "closed_target_id": ""}), "Q2:predicate-failed"),
            ("Q2 created and closed IDs differ", lambda: fixture.packet["cases"]["Q2"]["observations"].update({"created_target_id": "target-1", "closed_target_id": "target-2"}), "Q2:predicate-failed"),
            ("Q7 trusted redirect", lambda: fixture.packet["cases"]["Q7"]["observations"].update({"trusted_final_url": "https://example.org/"}), "Q7:predicate-failed"),
            ("Q7 remote invalid TLS", lambda: fixture.packet["cases"]["Q7"]["observations"].update({"invalid_url": "https://invalid.example/"}), "Q7:predicate-failed"),
            ("Q10 unencoded query", lambda: fixture.packet["cases"]["Q10"]["observations"].update({"omnibox_input": "!w cats & dogs", "visible_suggestion_url": "https://en.wikipedia.org/wiki/Special:Search?search=cats & dogs", "initial_request_url": "https://en.wikipedia.org/wiki/Special:Search?search=cats & dogs"}), "Q10:predicate-failed"),
            ("Q10 bad redirect host", lambda: fixture.packet["cases"]["Q10"]["observations"].update({"final_url": "https://wikipedia.org.evil.example/Cat"}), "Q10:predicate-failed"),
        ]
        for name, mutate, expected in mutations:
            with self.subTest(name=name):
                fixture.packet = copy.deepcopy(original)
                mutate()
                self.assertIn(expected, self.check(fixture)["blockers"])

    def test_q10_requires_one_row_selected_from_fresh_catalogue_bytes(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        observations = fixture.packet["cases"]["Q10"]["observations"]
        path_text = observations["catalogue_ref"]
        row = observations["wikipedia_row"]
        content = (json.dumps([row, row], sort_keys=True, separators=(",", ":")) + "\n").encode()
        Path(path_text).write_bytes(content); fixture.refresh_raw("Q10", path_text)
        observations.update({"catalogue_bytes": len(content), "catalogue_sha256": hashlib.sha256(content).hexdigest(), "root_count": 2})
        self.assertIn("Q10:catalogue-invalid", self.check(fixture)["blockers"])

    def test_u0_same_size_restored_mtime_mutation_is_not_cached(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        copied = fixture.root / "u0"
        shutil.copytree(EVIDENCE, copied)
        run_path = copied / "runs" / "run-01.json"
        source_path = copied / "source-inventory.json"
        retained_path = copied / "retained-artifacts.json"
        self.check(fixture, u0_run_path=run_path, u0_source_inventory_path=source_path, u0_retained_artifacts_path=retained_path)
        procedure = copied / "build-procedure.md"
        original_stat = procedure.stat()
        data = bytearray(file_bytes(procedure))
        data[len(data) // 2] ^= 1
        procedure.write_bytes(data)
        os.utime(procedure, ns=(original_stat.st_atime_ns, original_stat.st_mtime_ns))
        self.assertIn(
            "u0:baseline-invalid",
            self.check(fixture, u0_run_path=run_path, u0_source_inventory_path=source_path, u0_retained_artifacts_path=retained_path)["blockers"],
        )

    def test_every_canonical_u0_authority_class_gates_u1(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        copied = fixture.root / "u0-authority"
        shutil.copytree(EVIDENCE, copied)
        source_path = copied / "source-inventory.json"
        original = json.loads(source_path.read_text(encoding="utf-8"))
        mutations = [
            ("primary metadata", lambda value: value["primary_metadata"][2].update({"tag": "0.15.7-tampered"})),
            ("authority classes", lambda value: value["authority_classes"][0].update({"status": "missing"})),
            ("source closure", lambda value: value["verified_source_closure"].update({"status": "FAIL"})),
            ("official run contract", lambda value: value["official_run_contract"].update({"mode": "ad-hoc"})),
        ]
        for name, mutate in mutations:
            with self.subTest(name=name):
                value = copy.deepcopy(original); mutate(value)
                source_path.write_text(json.dumps(value), encoding="utf-8")
                blockers = self.check(
                    fixture,
                    u0_run_path=copied / "runs" / "run-01.json",
                    u0_source_inventory_path=source_path,
                    u0_retained_artifacts_path=copied / "retained-artifacts.json",
                )["blockers"]
                self.assertIn("u0:baseline-invalid", blockers)

    def test_q1_summaries_are_recomputed_from_exactly_thirty_post_settle_samples(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        fixture.packet["cases"]["Q1"]["observations"]["cpu"]["p95"] = 30
        result = self.check(fixture)
        self.assertIn("Q1:summary-mismatch", result["blockers"])

    def test_nested_objects_reject_unknown_keys_at_their_full_path(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        fixture.packet["cases"]["Q4"]["observations"]["persistence"]["injected"] = True
        result = self.check(fixture)
        self.assertIn("Q4:observations.persistence:unknown-key:injected", result["blockers"])

    def test_every_declared_observation_is_required(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        for case_id, contract in fixture.matrix["case_contracts"].items():
            for field in contract["observation_keys"]:
                with self.subTest(case_id=case_id, field=field):
                    fixture.packet = copy.deepcopy(original)
                    del fixture.packet["cases"][case_id]["observations"][field]
                    blocker = f"{case_id}:observations:missing-key:{field}"
                    self.assertIn(blocker, self.check(fixture)["blockers"])

    def test_each_q0_through_q12_pass_predicate_fails_on_semantic_mutation(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        mutations = {
            "Q0": ("core_commit", "0" * 40),
            "Q1": ("launch_to_cdp_ms", 0),
            "Q2": ("peak_page_target_count", 3),
            "Q3": ("b_launch_read", "A"),
            "Q4": ("teardown_facts", False),
            "Q5": ("output_sha256", "0" * 64),
            "Q6": ("decoder_error_count", 1),
            "Q7": ("fixture_http_request_count", 1),
            "Q8": ("voiceover_enabled", False),
            "Q9": ("component_id", "wrong"),
            "Q10": ("catalogue_status", 500),
            "Q11": ("fresh_account_attestation", False),
            "Q12": ("fresh_account_attestation", False),
        }
        for case_id, (field, value) in mutations.items():
            with self.subTest(case_id=case_id):
                fixture.packet = copy.deepcopy(original)
                fixture.packet["cases"][case_id]["observations"][field] = value
                self.assertIn(f"{case_id}:predicate-failed", self.check(fixture)["blockers"])

    def test_packet_and_case_adversarial_mutations_fail_closed(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        mutations = [
            ("extra run key", lambda p: p.update({"extra": True}), "run:unknown-key:extra"),
            ("missing case", lambda p: p["cases"].pop("Q12"), "run:case-set"),
            ("extra case", lambda p: p["cases"].update({"Q13": {}}), "run:case-set"),
            ("extra case key", lambda p: p["cases"]["Q2"].update({"extra": True}), "Q2:unknown-key:extra"),
            ("bad mode", lambda p: p["cases"]["Q2"].update({"mode": "manual"}), "Q2:mode"),
            ("bad claim", lambda p: p["cases"]["Q2"].update({"claim": "browser-is-perfect"}), "Q2:claim"),
            ("invalid verdict", lambda p: p["cases"]["Q2"].update({"verdict": "GO"}), "Q2:verdict-invalid"),
            ("FAIL verdict", lambda p: p["cases"]["Q2"].update({"verdict": "FAIL"}), "Q2:verdict-fail"),
            ("BLOCKED verdict", lambda p: p["cases"]["Q2"].update({"verdict": "BLOCKED"}), "Q2:verdict-blocked"),
            ("bad time", lambda p: p["cases"]["Q2"].update({"observed_at": "2026-08-25T12:00:00+00:00"}), "Q2:observed-at"),
            ("ordering", lambda p: p["cases"]["Q2"].update({"observed_at": p["cases"]["Q0"]["observed_at"]}), "Q0:ordering"),
        ]
        for name, mutate, expected in mutations:
            with self.subTest(name=name):
                fixture.packet = copy.deepcopy(original); mutate(fixture.packet)
                self.assertIn(expected, self.check(fixture)["blockers"])
        fixture.packet = copy.deepcopy(original)
        self.assertIn("Q0:freshness", self.check(fixture, now=fixture.q0_time + timedelta(hours=25))["blockers"])

    def test_malformed_and_duplicate_json_are_blockers_not_tracebacks(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        path = fixture.root / "run-01.json"
        path.write_text("{", encoding="utf-8")
        result = self.evaluate_written(fixture, matrix_path=MATRIX)
        self.assertIn("run-01.json:malformed", result["blockers"])
        body = json.dumps(fixture.packet)
        marker = '"cases": {'
        duplicate = marker + '"Q0":' + json.dumps(fixture.packet["cases"]["Q0"]) + ","
        path.write_text(body.replace(marker, duplicate, 1), encoding="utf-8")
        result = self.evaluate_written(fixture, matrix_path=MATRIX)
        self.assertIn("run-01.json:malformed", result["blockers"])

    def test_wrong_json_container_types_are_blockers_not_tracebacks(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        (fixture.root / "run-01.json").write_text("[]", encoding="utf-8")
        result = self.evaluate_written(fixture, matrix_path=MATRIX)
        self.assertIn("run:object-required", result["blockers"])
        altered = fixture.root / "matrix.json"; altered.write_text(json.dumps({"schema": "dunton-helium-u1-matrix/v1", "required_cases": [], "allowed_modes": [], "allowed_claims": [], "case_contracts": []}), encoding="utf-8")
        fixture.write(); fixture.packet["matrix_sha256"] = file_digest(altered); fixture.write()
        result = self.evaluate_written(fixture, matrix_path=altered)
        self.assertEqual("NO-GO", result["verdict"])
        self.assertIn("matrix:allowed_modes:object-required", result["blockers"])

    def test_matrix_unknown_keys_and_hash_binding_fail_closed(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        altered = fixture.root / "matrix.json"
        matrix = copy.deepcopy(fixture.matrix); matrix["case_contracts"]["Q4"]["injected"] = True
        altered.write_text(json.dumps(matrix), encoding="utf-8")
        fixture.packet["matrix_sha256"] = file_digest(altered)
        blockers = self.check(fixture, matrix_path=altered)["blockers"]
        self.assertIn("matrix:case-contracts.Q4:unknown-key:injected", blockers)
        self.assertIn("matrix:contract", blockers)

    def test_raw_reference_adversarial_mutations_fail_closed(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        mutations = [
            ("missing", lambda p: p["cases"]["Q6"]["raw_refs"].clear(), "Q6:raw-ref-set"),
            ("relative", lambda p: p["cases"]["Q6"]["raw_refs"][0].update({"absolute_path": "relative"}), "Q6:raw-ref:path-not-absolute"),
            ("size", lambda p: p["cases"]["Q6"]["raw_refs"][0].update({"bytes": 999}), "Q6:raw-ref:size"),
            ("hash", lambda p: p["cases"]["Q6"]["raw_refs"][0].update({"sha256": "0" * 64}), "Q6:raw-ref:sha256"),
            ("duplicate tuple", lambda p: p["cases"]["Q6"]["raw_refs"].append(copy.deepcopy(p["cases"]["Q6"]["raw_refs"][0])), "Q6:raw-ref-reused"),
        ]
        for name, mutate, expected in mutations:
            with self.subTest(name=name):
                fixture.packet = copy.deepcopy(original); mutate(fixture.packet)
                self.assertIn(expected, self.check(fixture)["blockers"])
        fixture.packet = copy.deepcopy(original)
        fixture.add_raw("Q6", "extra.txt")
        self.assertIn("Q6:raw-ref-set", self.check(fixture)["blockers"])
        fixture.packet = copy.deepcopy(original)
        real = fixture.root / "linked-real"; real.mkdir(); target = real / "value"; target.write_text("x", encoding="utf-8")
        link = fixture.root / "linked"; link.symlink_to(real, target_is_directory=True)
        ref = fixture.packet["cases"]["Q6"]["raw_refs"][0]; ref.update({"absolute_path": str(link / "value"), "bytes": 1, "sha256": file_digest(target)})
        fixture.packet["cases"]["Q6"]["observations"]["ffprobe_ref"] = str(link / "value")
        self.assertIn("Q6:raw-ref:symlink", self.check(fixture)["blockers"])
        fixture.packet = copy.deepcopy(original)
        with tempfile.TemporaryDirectory() as outside:
            escaped = (Path(outside) / "value").resolve(); escaped.write_text("x", encoding="utf-8")
            ref = fixture.packet["cases"]["Q6"]["raw_refs"][0]; ref.update({"absolute_path": str(escaped), "bytes": 1, "sha256": file_digest(escaped)})
            fixture.packet["cases"]["Q6"]["observations"]["ffprobe_ref"] = str(escaped)
            self.assertIn("Q6:raw-ref:path-escape", self.check(fixture)["blockers"])

    def test_resource_reuse_forbidden_flags_cdp_and_secrets_fail_closed(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        mutations = [
            (lambda p: p["cases"]["Q2"]["cleanup"].update({"profile_path": p["cases"]["Q1"]["cleanup"]["profile_path"]}), "Q2:resource-reused:profile_path"),
            (lambda p: p["cases"]["Q7"]["observations"]["launch_flags"].append("--ignore-certificate-errors"), "Q7:predicate-failed"),
            (lambda p: p["cases"]["Q7"]["observations"]["cdp_methods"].append("Security.setIgnoreCertificateErrors"), "Q7:predicate-failed"),
            (lambda p: p["cases"]["Q5"]["observations"].update({"password": "x"}), "secret-or-identity-field:cases.Q5.observations.password"),
            (lambda p: p["cases"]["Q7"]["observations"].update({"trusted_title": "secret"}), "secret-or-identity-value:cases.Q7.observations.trusted_title"),
        ]
        for mutate, expected in mutations:
            fixture.packet = copy.deepcopy(original); mutate(fixture.packet)
            with self.subTest(expected=expected): self.assertIn(expected, self.check(fixture)["blockers"])

    def test_network_host_classification_and_rationale_rules_fail_closed(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        mutations = [
            ({"host": "https://example.com/", "classification": "iana-test-site", "rationale": "IANA reserved test site"}, "Q1:predicate-failed"),
            ({"host": "example.com", "classification": "observed-other", "rationale": "IANA reserved test site"}, "Q1:predicate-failed"),
            ({"host": "example.com", "classification": "iana-test-site", "rationale": "wrong"}, "Q1:predicate-failed"),
            ({"host": "example.com", "classification": "iana-test-site", "rationale": "IANA reserved test site", "port": 443}, "Q1:observations.network_destinations[0]:unknown-key:port"),
        ]
        for row, expected in mutations:
            with self.subTest(row=row):
                fixture.packet = copy.deepcopy(original)
                fixture.packet["cases"]["Q1"]["observations"]["network_destinations"][0] = row
                self.assertIn(expected, self.check(fixture)["blockers"])

    def test_signature_policy_and_tampering_fail_closed(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        field_mutations = (("signer_fingerprint", "SHA256:wrong", "Q4:signer-fingerprint"), ("signer_identity", "wrong", "Q4:signer-identity"), ("signature_namespace", "wrong", "Q4:signature-namespace"))
        for field, value, expected in field_mutations:
            with self.subTest(field=field):
                fixture.packet = copy.deepcopy(original); fixture.packet["cases"]["Q4"]["observations"][field] = value
                self.assertIn(expected, self.check(fixture)["blockers"])
        fixture.packet = copy.deepcopy(original)
        signature_path = fixture.packet["cases"]["Q4"]["observations"]["signature_ref"]
        Path(signature_path).write_bytes(b"invalid signature\n"); fixture.refresh_raw("Q4", signature_path)
        self.assertIn("Q4:signature-invalid", self.check(fixture)["blockers"])
        fixture.packet = copy.deepcopy(original)
        receipt_path = fixture.packet["cases"]["Q4"]["observations"]["receipt_ref"]
        receipt = json.loads(Path(receipt_path).read_text(encoding="utf-8")); receipt["claim"] = "tampered"
        Path(receipt_path).write_text(json.dumps(receipt) + "\n", encoding="utf-8"); fixture.refresh_raw("Q4", receipt_path)
        fixture.packet["cases"]["Q4"]["observations"]["receipt_sha256"] = file_digest(Path(receipt_path))
        blockers = self.check(fixture)["blockers"]
        self.assertIn("Q4:signature-invalid", blockers); self.assertIn("Q4:receipt-binding", blockers)

    def test_canonical_matrix_rejects_caller_selected_key_and_raw_self_reports(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        self.assertIn("Q4:signer-fingerprint", self.check(fixture, matrix_path=MATRIX)["blockers"])
        with self.assertRaises(TypeError):
            validate(fixture.root, signature_policy=object())

        install_path = Path(fixture.packet["cases"]["Q4"]["observations"]["ui_install_receipt_ref"])
        original_stat = install_path.stat()
        install_path.write_bytes(b"tampered\n")
        os.utime(install_path, ns=(original_stat.st_atime_ns, original_stat.st_mtime_ns))
        fixture.refresh_raw("Q4", str(install_path))
        self.assertIn("Q4:ui-evidence-invalid", self.check(fixture)["blockers"])

        post_path = Path(fixture.packet["cases"]["Q11"]["observations"]["post_manifest_ref"])
        original_stat = post_path.stat()
        post_path.write_bytes(b"different\n")
        os.utime(post_path, ns=(original_stat.st_atime_ns, original_stat.st_mtime_ns))
        fixture.refresh_raw("Q11", str(post_path))
        self.assertIn("Q11:manifest-mismatch", self.check(fixture)["blockers"])

    def test_q0_raw_gitlink_authority_is_exact_and_freshly_hashed(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        path_text = fixture.packet["cases"]["Q0"]["observations"]["gitlink_authority_ref"]
        path = Path(path_text)
        for content, expected in ((b"160000 commit " + b"0" * 40 + b"\thelium-chromium\n", "Q0:gitlink-authority"), (b"", "Q0:gitlink-authority")):
            with self.subTest(content=content):
                fixture.packet = copy.deepcopy(original)
                path.write_bytes(content); fixture.refresh_raw("Q0", path_text)
                self.assertIn(expected, self.check(fixture)["blockers"])
        fixture.packet = copy.deepcopy(original)
        path.unlink()
        self.assertIn("Q0:raw-ref:missing", self.check(fixture)["blockers"])

    def test_case_specific_raw_artifacts_and_native_bindings_reject_tampering(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        mutations = [
            ("Q4", "ui_install_receipt_ref", b"{}\n", "Q4:ui-evidence-invalid"),
            ("Q8", "accessibility_receipt_ref", b"{}\n", "Q8:accessibility-evidence-invalid"),
            ("Q11", "transfer_archive_ref", b"changed archive\n", "Q11:transfer-archive-binding"),
            ("Q11", "capture_script_ref", b"#!/bin/sh\nexit 1\n", "Q11:capture-script-binding"),
            ("Q11", "extraction_transcript_ref", b"{}\n", "Q11:extraction-transcript-invalid"),
            ("Q12", "transfer_archive_ref", b"changed archive\n", "Q12:transfer-archive-binding"),
            ("Q12", "capture_script_ref", b"#!/bin/sh\nexit 1\n", "Q12:capture-script-binding"),
            ("Q12", "extraction_transcript_ref", b"{}\n", "Q12:extraction-transcript-invalid"),
        ]
        original_bytes = {Path(original["cases"][case_id]["observations"][field]): file_bytes(Path(original["cases"][case_id]["observations"][field])) for case_id, field, _, _ in mutations}
        for case_id, field, content, expected in mutations:
            with self.subTest(case_id=case_id, field=field):
                fixture.packet = copy.deepcopy(original)
                for path, data in original_bytes.items(): path.write_bytes(data)
                path_text = fixture.packet["cases"][case_id]["observations"][field]
                Path(path_text).write_bytes(content); fixture.refresh_raw(case_id, path_text)
                self.assertIn(expected, self.check(fixture)["blockers"])

        manifest_fields = ("reference_manifest_ref", "pre_manifest_ref", "post_manifest_ref")
        manifest_bytes = {Path(original["cases"][case_id]["observations"][field]): file_bytes(Path(original["cases"][case_id]["observations"][field])) for case_id in ("Q11", "Q12") for field in manifest_fields}
        for case_id in ("Q11", "Q12"):
            for field in manifest_fields:
                with self.subTest(case_id=case_id, artifact=field):
                    fixture.packet = copy.deepcopy(original)
                    for path, data in manifest_bytes.items(): path.write_bytes(data)
                    path_text = fixture.packet["cases"][case_id]["observations"][field]
                    manifest = json.loads(Path(path_text).read_text(encoding="utf-8")); manifest["entries"][0]["mode"] = "100644"
                    Path(path_text).write_text(json.dumps(manifest) + "\n", encoding="utf-8"); fixture.refresh_raw(case_id, path_text)
                    self.assertIn(f"{case_id}:manifest-mismatch", self.check(fixture)["blockers"])

    def test_q5_q6_q7_raw_authority_rejects_claim_preserving_mutations(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        q7_original = {path.name: path.read_bytes() for path in (fixture.root / "raw/q07").iterdir() if path.is_file()}
        def restore_q7() -> None:
            for name, body in q7_original.items(): (fixture.root / "raw/q07" / name).write_bytes(body)
        for case_id, name, mutate in (
            ("Q5", "download.json", lambda value: value["anchor"].update({"action": "navigate"})),
            ("Q6", "media.json", lambda value: value["evaluations"][1].update({"result": False})),
            ("Q7", "tls.json", lambda value: value["cdp_methods"].append("Security.setIgnoreCertificateErrors")),
        ):
            with self.subTest(case_id=case_id):
                fixture.packet = copy.deepcopy(original); restore_q7(); path = fixture.root / f"raw/q{int(case_id[1:]):02d}" / name
                value = json.loads(path.read_text()); mutate(value); path.write_text(json.dumps(value) + "\n"); fixture.refresh_raw(case_id, str(path))
                self.assertIn(f"{case_id}:predicate-failed", self.check(fixture)["blockers"])

        fixture.packet = copy.deepcopy(original); restore_q7(); netlog_path = fixture.root / "raw/q07/netlog.json"
        netlog = json.loads(netlog_path.read_text()); netlog["events"][0]["params"]["url"] = "https://example.org/"
        netlog_path.write_text(json.dumps(netlog) + "\n"); fixture.refresh_raw("Q7", str(netlog_path))
        self.assertIn("Q7:predicate-failed", self.check(fixture)["blockers"])

        fixture.packet = copy.deepcopy(original); restore_q7(); transcript_path = fixture.root / "raw/q07/cdp-transcript.jsonl"; tls_path = fixture.root / "raw/q07/tls.json"
        rows = [json.loads(line) for line in transcript_path.read_text().splitlines()]
        for row in rows:
            if row["message"].get("id") == 5:
                row["message"]["sessionId"] = "evil"; row["sha256"] = hashlib.sha256(json.dumps(row["message"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
        transcript_path.write_text("".join(json.dumps(row, sort_keys=True, separators=(",", ":")) + "\n" for row in rows)); transcript_sha = file_digest(transcript_path)
        tls = json.loads(tls_path.read_text()); tls["transcript_sha256"] = transcript_sha; tls_path.write_text(json.dumps(tls) + "\n"); fixture.packet["cases"]["Q7"]["observations"]["transcript_sha256"] = transcript_sha
        fixture.refresh_raw("Q7", str(transcript_path)); fixture.refresh_raw("Q7", str(tls_path))
        self.assertIn("Q7:predicate-failed", self.check(fixture)["blockers"])

        fixture.packet = copy.deepcopy(original); restore_q7(); witness_path = fixture.root / "raw/q07/witness.json"; tls_path = fixture.root / "raw/q07/tls.json"
        witness = json.loads(witness_path.read_text()); witness["certificate_event"]["requestURL"] = "https://127.0.0.1:1/"; witness_path.write_text(json.dumps(witness) + "\n"); witness_sha = file_digest(witness_path)
        tls = json.loads(tls_path.read_text()); tls["invalid"]["witness_sha256"] = witness_sha; tls_path.write_text(json.dumps(tls) + "\n")
        fixture.refresh_raw("Q7", str(witness_path)); fixture.refresh_raw("Q7", str(tls_path))
        self.assertIn("Q7:predicate-failed", self.check(fixture)["blockers"])

    def test_post_signature_same_size_restored_mtime_mutation_is_reverified(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        receipt_text = fixture.packet["cases"]["Q12"]["observations"]["receipt_ref"]
        receipt = Path(receipt_text); original_stat = receipt.stat(); content = bytearray(file_bytes(receipt))
        marker = content.index(b'"verdict":"PASS"') + len(b'"verdict":"')
        content[marker] = ord("F")
        receipt.write_bytes(content)
        os.utime(receipt, ns=(original_stat.st_atime_ns, original_stat.st_mtime_ns))
        fixture.refresh_raw("Q12", receipt_text)
        fixture.packet["cases"]["Q12"]["observations"]["receipt_sha256"] = file_digest(receipt)
        blockers = self.check(fixture)["blockers"]
        self.assertIn("Q12:signature-invalid", blockers)
        self.assertIn("Q12:receipt-binding", blockers)

    def test_case_specific_receipts_are_recursively_closed(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        receipt_text = fixture.packet["cases"]["Q12"]["observations"]["receipt_ref"]
        receipt_path = Path(receipt_text)
        receipt = json.loads(receipt_path.read_text(encoding="utf-8")); receipt["lifecycle"]["extra"] = True
        receipt_path.write_text(json.dumps(receipt) + "\n", encoding="utf-8"); fixture.refresh_raw("Q12", receipt_text)
        fixture.packet["cases"]["Q12"]["observations"]["receipt_sha256"] = file_digest(receipt_path)
        blockers = self.check(fixture)["blockers"]
        self.assertIn("Q12:receipt.lifecycle:unknown-key:extra", blockers)
        self.assertIn("Q12:signature-invalid", blockers)

    def test_every_case_specific_receipt_field_is_required(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original_packet = copy.deepcopy(fixture.packet)
        original_receipts = {case_id: file_bytes(Path(fixture.packet["cases"][case_id]["observations"]["receipt_ref"])) for case_id in ("Q4", "Q8", "Q11", "Q12")}
        for case_id in ("Q4", "Q8", "Q11", "Q12"):
            for field in fixture.matrix["case_contracts"][case_id]["receipt_keys"]:
                with self.subTest(case_id=case_id, field=field):
                    fixture.packet = copy.deepcopy(original_packet)
                    receipt_path = Path(fixture.packet["cases"][case_id]["observations"]["receipt_ref"])
                    receipt = json.loads(original_receipts[case_id]); del receipt[field]
                    receipt_path.write_text(json.dumps(receipt) + "\n", encoding="utf-8"); fixture.refresh_raw(case_id, str(receipt_path))
                    fixture.packet["cases"][case_id]["observations"]["receipt_sha256"] = file_digest(receipt_path)
                    blockers = self.check(fixture)["blockers"]
                    self.assertIn(f"{case_id}:receipt:missing-key:{field}", blockers)
                    self.assertIn(f"{case_id}:signature-invalid", blockers)

    def test_arbitrary_signing_key_is_rejected(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        other = fixture.root / "other-key"
        subprocess.run(["ssh-keygen", "-q", "-t", "ed25519", "-N", "", "-f", str(other)], check=True)
        receipt_path = fixture.packet["cases"]["Q4"]["observations"]["receipt_ref"]
        signature_path = fixture.packet["cases"]["Q4"]["observations"]["signature_ref"]
        Path(signature_path).unlink()
        subprocess.run(["ssh-keygen", "-Y", "sign", "-f", str(other), "-n", "dunton-helium-u1", receipt_path], check=True, capture_output=True)
        self.assertEqual(signature_path, receipt_path + ".sig"); fixture.refresh_raw("Q4", signature_path)
        self.assertIn("Q4:signature-invalid", self.check(fixture)["blockers"])

    def test_signed_fresh_account_assertions_cannot_be_removed(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        for case_id in ("Q11", "Q12"):
            with self.subTest(case_id=case_id):
                fixture.packet = copy.deepcopy(original)
                fixture.packet["cases"][case_id]["observations"]["fresh_account_attestation"] = False
                blockers = self.check(fixture)["blockers"]
                self.assertIn(f"{case_id}:predicate-failed", blockers)
                self.assertIn(f"{case_id}:receipt-binding", blockers)

    def test_independent_blockers_are_exhaustive_unique_and_sorted(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        fixture.packet["cases"]["Q1"]["mode"] = "wrong"
        fixture.packet["cases"]["Q2"]["claim"] = "wrong"
        fixture.packet["cases"]["Q3"]["verdict"] = "BLOCKED"
        blockers = self.check(fixture)["blockers"]
        self.assertEqual(sorted(set(blockers)), blockers)
        self.assertIn("Q1:mode", blockers); self.assertIn("Q2:claim", blockers); self.assertIn("Q3:verdict-blocked", blockers)

    def test_remaining_fail_closed_boundaries(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        fixture.packet["cases"]["Q0"]["observations"]["freshness_checked_at"] = fixture.utc(fixture.q0_time - timedelta(hours=25))
        self.assertIn("Q0:freshness-checked-at", self.check(fixture)["blockers"])
        fixture.packet = copy.deepcopy(original)
        fixture.packet["cases"]["Q11"]["observations"]["launch_command"].insert(1, "-g")
        self.assertIn("Q11:predicate-failed", self.check(fixture)["blockers"])
        fixture.packet = copy.deepcopy(original)
        fixture.packet["cases"]["Q12"]["observations"]["open_spans"][0]["command"].insert(1, "-w")
        self.assertIn("Q12:predicate-failed", self.check(fixture)["blockers"])
        for forbidden in ("password", "secret", "credential_value", "username", "hostname", "machine_id", "platform_uuid"):
            with self.subTest(forbidden=forbidden):
                fixture.packet = copy.deepcopy(original); fixture.packet["cases"]["Q5"]["observations"][forbidden] = "redacted"
                self.assertIn(f"secret-or-identity-field:cases.Q5.observations.{forbidden}", self.check(fixture)["blockers"])
        fixture.packet = copy.deepcopy(original)
        fixture.packet["cases"]["Q5"]["observations"]["unexpected_ref"] = {"absolute_path": "/tmp/x", "bytes": 0, "sha256": "0" * 64}
        self.assertIn("raw-reference-at-forbidden-path:cases.Q5.observations.unexpected_ref", self.check(fixture)["blockers"])
        fixture.packet = copy.deepcopy(original); fixture.packet["external_run_root"] = str(REPOSITORY)
        self.assertIn("run:external-root-inside-repository", self.check(fixture)["blockers"])

    def test_q1_rejects_wrong_sample_count_and_settle_marker(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        path_value = fixture.packet["cases"]["Q1"]["observations"]["process_tree_samples_ref"]
        path = Path(path_value); lines = path.read_text(encoding="utf-8").splitlines()
        path.write_text("\n".join(lines[:-1]) + "\n", encoding="utf-8"); fixture.refresh_raw("Q1", path_value)
        self.assertIn("Q1:samples-invalid", self.check(fixture)["blockers"])
        fixture.packet = copy.deepcopy(original)
        path.write_text("\n".join(lines).replace(",true,", ",false,", 1) + "\n", encoding="utf-8"); fixture.refresh_raw("Q1", path_value)
        self.assertIn("Q1:samples-invalid", self.check(fixture)["blockers"])

    def test_u0_retained_authority_record_tampering_fails_closed(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        retained = copy.deepcopy(fixture.u0_retained)
        pin = next(item for item in retained["artifacts"] if item["id"] == "packaging-core-pin")
        pin["sha256"] = "0" * 64
        retained_path = fixture.root / "retained-artifacts.json"; retained_path.write_text(json.dumps(retained), encoding="utf-8")
        blockers = self.check(fixture, u0_retained_artifacts_path=retained_path)["blockers"]
        self.assertIn("u0:retained-artifact-invalid:packaging-core-pin", blockers)

    def test_matrix_hash_mismatch_is_a_blocker(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        fixture.packet["matrix_sha256"] = "0" * 64
        self.assertIn("run-01.json:matrix-sha256", self.check(fixture)["blockers"])

    def test_raw_references_are_restricted_to_matrix_declared_paths(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        old_path = fixture.packet["cases"]["Q6"]["observations"]["ffprobe_ref"]
        wrong = fixture.root / "raw" / "q05" / "wrong.json"; wrong.write_bytes(file_bytes(Path(old_path)))
        ref = fixture.raw_ref("Q6", old_path); ref.update({"absolute_path": str(wrong), "bytes": wrong.stat().st_size, "sha256": file_digest(wrong)})
        fixture.packet["cases"]["Q6"]["observations"]["ffprobe_ref"] = str(wrong)
        self.assertIn("Q6:raw-ref:path-not-allowed", self.check(fixture)["blockers"])

    def test_duplicate_accessibility_controls_and_receipt_keys_fail_closed(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        controls = fixture.packet["cases"]["Q8"]["observations"]["controls"]
        controls[1]["control"] = controls[0]["control"]
        self.assertIn("Q8:predicate-failed", self.check(fixture)["blockers"])
        fixture.packet = copy.deepcopy(original)
        controls = fixture.packet["cases"]["Q8"]["observations"]["controls"]
        controls[1]["focus_position"] = controls[0]["focus_position"]
        self.assertIn("Q8:predicate-failed", self.check(fixture)["blockers"])
        fixture.packet = copy.deepcopy(original)
        receipt_path = fixture.packet["cases"]["Q8"]["observations"]["receipt_ref"]
        receipt = json.loads(Path(receipt_path).read_text(encoding="utf-8")); receipt["extra"] = True
        Path(receipt_path).write_text(json.dumps(receipt) + "\n", encoding="utf-8"); fixture.refresh_raw("Q8", receipt_path)
        fixture.packet["cases"]["Q8"]["observations"]["receipt_sha256"] = file_digest(Path(receipt_path))
        blockers = self.check(fixture)["blockers"]
        self.assertIn("Q8:receipt:unknown-key:extra", blockers); self.assertIn("Q8:signature-invalid", blockers)

    def test_every_nested_declared_key_is_required(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        for case_id, contract in fixture.matrix["case_contracts"].items():
            for declared_path, keys in contract.get("nested_object_keys", {}).items():
                field = declared_path.removesuffix("[]")
                for key in keys:
                    with self.subTest(case_id=case_id, path=declared_path, key=key):
                        fixture.packet = copy.deepcopy(original)
                        target = fixture.packet["cases"][case_id]["observations"][field]
                        if declared_path.endswith("[]"): target = target[0]
                        del target[key]
                        path = f"{case_id}:observations.{field}" + ("[0]" if declared_path.endswith("[]") else "")
                        self.assertIn(f"{path}:missing-key:{key}", self.check(fixture)["blockers"])

    def test_every_observation_value_is_semantically_validated(self) -> None:
        temporary, fixture = self.fixture(); self.addCleanup(temporary.cleanup)
        original = copy.deepcopy(fixture.packet)
        signature_blockers = {"signer_fingerprint": "signer-fingerprint", "signer_identity": "signer-identity", "signature_namespace": "signature-namespace", "receipt_sha256": "receipt-sha256"}
        for case_id, contract in fixture.matrix["case_contracts"].items():
            raw_fields = set(contract.get("raw_ref_fields", []))
            for field in contract["observation_keys"]:
                with self.subTest(case_id=case_id, field=field):
                    fixture.packet = copy.deepcopy(original)
                    invalid_value = "A" if case_id == "Q3" and field == "b_launch_read" else None
                    fixture.packet["cases"][case_id]["observations"][field] = invalid_value
                    blockers = self.check(fixture)["blockers"]
                    if field in raw_fields:
                        expected = f"{case_id}:raw-ref-field:{field}"
                    elif field in signature_blockers:
                        expected = f"{case_id}:{signature_blockers[field]}"
                    elif case_id == "Q0" and field == "freshness_checked_at":
                        expected = "Q0:freshness-checked-at"
                    else:
                        expected = f"{case_id}:predicate-failed"
                    self.assertIn(expected, blockers)


if __name__ == "__main__":
    unittest.main()
