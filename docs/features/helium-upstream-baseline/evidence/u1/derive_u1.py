"""Pure, bounded, fail-closed derivation of U1 raw observations."""

from __future__ import annotations

import hashlib
import ipaddress
import json
import math
import os
import re
import statistics
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable, Mapping, Sequence
from urllib.parse import urlsplit

MAX_RECORDS = 512
MAX_EVENTS = 100_000
MAX_STRING = 4096
MAX_NETLOG_BYTES_STRING = 64 * 1024
MAX_NETLOG_OBJECT_MEMBERS = 256
MAX_NETLOG_ARRAY_ITEMS = 10_000
MAX_NETLOG_DEPTH = 12
MAX_NETLOG_REGISTRY_NAME = 128
MAX_JSON_DEPTH = 64
MAX_JSON_NODES = 250_000
TARGET_INFO_OPTIONAL = {"parentId", "openerId", "canAccessOpener", "openerFrameId", "parentFrameId",
                        "browserContextId", "subtype", "embedderData"}
TARGET_INFO_IDENTITY_FIELDS = {"targetId", "type", "parentId", "openerId", "openerFrameId", "parentFrameId",
                               "browserContextId"}
Q8_CONTROLS = (
    ("tab strip", "AXTab", "Control-Tab"),
    ("omnibox", ("AXTextField", "AXComboBox"), "Command-L"),
    ("profile control", "AXButton", "VoiceOver-Control-Option-Space"),
    ("extension UI", "AXButton", "VoiceOver-Control-Option-Space"),
    ("download UI", "AXButton", "VoiceOver-Control-Option-Space"),
)


def strict_equal(left: Any, right: Any) -> bool:
    if type(left) is not type(right):
        return False
    if isinstance(left, dict):
        return set(left) == set(right) and all(strict_equal(left[key], right[key]) for key in left)
    if isinstance(left, list):
        return len(left) == len(right) and all(strict_equal(a, b) for a, b in zip(left, right, strict=True))
    return left == right


def decode_q3_result_container(value: Any, expected: str | None) -> str | None:
    """Accept exactly the pinned exception-free Q3 Runtime.evaluate result."""
    remote = _exact(value, {"result"}, "Q3 Runtime.evaluate")
    expected_remote: dict[str, Any]
    if expected is None:
        expected_remote = {"type": "object", "subtype": "null", "value": None}
    else:
        expected_remote = {"type": "string", "value": expected}
    if not strict_equal(remote["result"], expected_remote):
        raise ValueError("Q3 Runtime.evaluate result")
    return expected


def _exact(value: Any, keys: set[str], label: str) -> dict[str, Any]:
    if not isinstance(value, dict) or set(value) != keys:
        raise ValueError(f"{label} schema")
    return value


def _closed(value: Any, required: set[str], optional: set[str], label: str) -> dict[str, Any]:
    if not isinstance(value, dict) or not required.issubset(value) or set(value) - required - optional:
        raise ValueError(f"{label} schema")
    return value


def _integer(value: Any, label: str, minimum: int = 1, maximum: int | None = None) -> int:
    if type(value) is not int or value < minimum or (maximum is not None and value > maximum):
        raise ValueError(f"{label} integer")
    return value


def _string(value: Any, label: str, *, absolute: bool = False) -> str:
    if (not isinstance(value, str) or not value or len(value) > MAX_STRING
            or (absolute and (not Path(value).is_absolute() or value != os.path.normpath(value)
                              or "//" in value or any(part in {".", ".."} for part in value.split("/"))))):
        raise ValueError(f"{label} string")
    return value


def _time(value: Any, label: str) -> datetime:
    if not isinstance(value, str) or re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z", value) is None:
        raise ValueError(f"{label} time")
    parsed = datetime.fromisoformat(value[:-1] + "+00:00")
    if parsed.tzinfo != timezone.utc:
        raise ValueError(f"{label} time")
    return parsed


def derive_q8_controls(rows: Any, canonical_script_ref: str, canonical_script_bytes: bytes) -> list[dict[str, Any]]:
    """Derive signable Q8 rows exclusively from closed raw AX command records."""
    if not isinstance(rows, list) or len(rows) != len(Q8_CONTROLS):
        raise ValueError("Q8 raw control count")
    row_keys = {"sequence", "control", "focus_position", "keyboard_operation", "osascript_path",
                "script_ref", "script", "script_bytes", "script_sha256", "started_at", "finished_at", "rc", "stdout",
                "voiceover_process_running", "voiceover_enabled", "before", "after", "postcondition"}
    state_keys = {"role", "title", "description", "value", "focused", "visible"}
    result = []
    previous_finish: datetime | None = None
    for position, (row, expected) in enumerate(zip(rows, Q8_CONTROLS, strict=True), 1):
        value = _exact(row, row_keys, f"Q8 raw control {position}")
        control, role, operation = expected
        before = _exact(value["before"], state_keys, f"Q8 before {position}")
        after = _exact(value["after"], state_keys, f"Q8 after {position}")
        started = _time(value["started_at"], f"Q8 started {position}")
        finished = _time(value["finished_at"], f"Q8 finished {position}")
        script = value["script"]
        stdout = value["stdout"]
        fields = stdout[:-1].split(chr(30)) if isinstance(stdout, str) and stdout.endswith("\n") else []
        def raw_boolean(raw: str) -> bool:
            if raw == "true": return True
            if raw == "false": return False
            raise ValueError("Q8 raw boolean")
        try:
            raw_before = {key: fields[index] for index, key in enumerate(("role", "title", "description", "value"), 2)}
            raw_before.update({"focused": raw_boolean(fields[6]), "visible": raw_boolean(fields[7])})
            raw_after = {key: fields[index] for index, key in enumerate(("role", "title", "description", "value"), 8)}
            raw_after.update({"focused": raw_boolean(fields[12]), "visible": raw_boolean(fields[13])})
            raw_voiceover_process = raw_boolean(fields[0]); raw_voiceover_enabled = raw_boolean(fields[1])
        except (IndexError, TypeError, ValueError):
            raise ValueError("Q8 raw stdout") from None
        if (value["sequence"] != position or value["focus_position"] != position
                or value["control"] != control or value["keyboard_operation"] != operation
                or value["osascript_path"] != "/usr/bin/osascript" or type(value["rc"]) is not int or value["rc"] != 0
                or len(fields) < 17 or not strict_equal(before, raw_before) or not strict_equal(after, raw_after)
                or value["voiceover_process_running"] is not raw_voiceover_process
                or value["voiceover_enabled"] is not raw_voiceover_enabled
                or value["script_ref"] != canonical_script_ref or value["script_bytes"] != len(canonical_script_bytes)
                or not isinstance(script, str) or not script or script.encode() != canonical_script_bytes
                or hashlib.sha256(script.encode()).hexdigest() != value["script_sha256"]
                or value["voiceover_process_running"] is not True or value["voiceover_enabled"] is not True
                or before["role"] not in ((role,) if isinstance(role, str) else role)
                or after["role"] not in ((role,) if isinstance(role, str) else role)
                or before["visible"] is not True or after["visible"] is not True
                or (control != "tab strip" and after["focused"] is not True)
                or not started < finished or (previous_finish is not None and not previous_finish < started)):
            raise ValueError("Q8 raw control authority")
        for state in (before, after):
            if any(not isinstance(state[key], str) for key in ("role", "title", "description", "value")):
                raise ValueError("Q8 AX state")
            if type(state["focused"]) is not bool or type(state["visible"]) is not bool:
                raise ValueError("Q8 AX state")
        post = value["postcondition"]
        if control == "tab strip":
            expected_post = {"kind": "selected-tab-change", "prior_identity": fields[15], "result_identity": fields[16]}
            post_ok = (len(fields) == 17 and strict_equal(post, expected_post) and fields[14] == "selected-tab-change"
                       and post["prior_identity"] != post["result_identity"] and before["title"] != after["title"]
                       and before["value"] == "selected" and after["value"] == "selected")
        elif control == "omnibox":
            expected_post = {"kind": "focus-transition", "prior_identity": fields[15], "result_identity": fields[16]}
            post_ok = (len(fields) == 17 and strict_equal(post, expected_post) and fields[14] == "focus-transition"
                       and post["prior_identity"] != post["result_identity"] and before["focused"] is False and after["focused"] is True
                       and post["result_identity"] == f'{after["role"]}:{after["title"] or after["description"]}')
        else:
            expected_post = {"kind": "surface-appeared", "surface_role": fields[15], "surface_label": fields[16],
                             "surface_window": fields[17], "before_visible": raw_boolean(fields[18]), "after_visible": raw_boolean(fields[19])}
            keyword = {"profile control": "profile", "extension UI": "extension", "download UI": "download"}[control]
            post_ok = (len(fields) == 20 and strict_equal(post, expected_post) and fields[14] == "surface-appeared"
                       and post["surface_role"] in {"AXMenu", "AXPopover", "AXDialog", "AXSheet", "AXWindow"}
                       and keyword in post["surface_label"].lower() and bool(post["surface_window"])
                       and post["before_visible"] is False and post["after_visible"] is True)
        if not post_ok:
            raise ValueError("Q8 control postcondition")
        name = after["title"] or after["description"]
        if not name:
            raise ValueError("Q8 observed control name")
        result.append({"control": control, "name": name, "focus_position": position,
                       "keyboard_operation": operation, "result": "success"})
        previous_finish = finished
    return result


def _host_rule(host: str, contract: Mapping[str, Any]) -> tuple[str, str]:
    if (not host or host != host.lower() or host.endswith(".") or any(char in host for char in "/?#@")
            or len(host) > 253):
        raise ValueError("Q1 host")
    try:
        ipaddress.ip_address(host)
    except ValueError:
        if re.fullmatch(r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*", host) is None:
            raise ValueError("Q1 host")
    key = ("loopback" if host in {"localhost", "127.0.0.1", "::1"}
           else "iana" if host in {"example.com", "example.org"}
           else "helium" if host == "services.helium.imput.net" else "other")
    rules = contract.get("network_rules")
    if not isinstance(rules, dict) or set(rules) != {"loopback", "iana", "helium", "other"}:
        raise ValueError("Q1 network policy")
    rule = rules[key]
    if not isinstance(rule, list) or len(rule) != 2 or not all(isinstance(item, str) for item in rule):
        raise ValueError("Q1 network policy")
    return rule[0], rule[1]


def _bounded_tree(value: Any, depth: int = 0, string_limit: int = MAX_STRING) -> None:
    if depth > MAX_NETLOG_DEPTH:
        raise ValueError("Q1 netlog depth")
    if value is None or isinstance(value, bool) or type(value) in {int, float}:
        if type(value) is float and not math.isfinite(value): raise ValueError("Q1 netlog number")
        return
    if isinstance(value, str):
        if len(value) > string_limit: raise ValueError("Q1 netlog string")
        return
    if isinstance(value, list):
        if len(value) > MAX_NETLOG_ARRAY_ITEMS: raise ValueError("Q1 netlog array")
        for child in value: _bounded_tree(child, depth + 1)
        return
    if isinstance(value, dict):
        if len(value) > MAX_NETLOG_OBJECT_MEMBERS or any(not isinstance(key, str) or not key or len(key) > MAX_NETLOG_REGISTRY_NAME for key in value): raise ValueError("Q1 netlog object")
        for key, child in value.items():
            _bounded_tree(child, depth + 1, MAX_NETLOG_BYTES_STRING if key == "bytes" else MAX_STRING)
        return
    raise ValueError("Q1 netlog value")


def _netlog_registry(constants: Mapping[str, Any], name: str, maximum: int,
                     required: set[str] = frozenset()) -> dict[int, str]:
    registry = constants.get(name)
    if (not isinstance(registry, dict) or not 1 <= len(registry) <= maximum
            or any(not isinstance(key, str) or not key or len(key) > MAX_NETLOG_REGISTRY_NAME for key in registry)
            or any(type(value) is not int for value in registry.values())
            or len(set(registry.values())) != len(registry)
            or set(registry.values()) != set(range(len(registry)))
            or not required.issubset(registry)):
        raise ValueError(f"Q1 {name} registry")
    return {value: key for key, value in registry.items()}


def _netlog_constants(value: Any) -> tuple[dict[int, str], dict[int, str], dict[int, str]]:
    required = {"logFormatVersion", "logEventTypes", "logSourceType", "logEventPhase"}
    if (not isinstance(value, dict) or not required.issubset(value)
            or len(value) > MAX_NETLOG_OBJECT_MEMBERS
            or any(not isinstance(key, str) or not key or len(key) > MAX_NETLOG_REGISTRY_NAME for key in value)):
        raise ValueError("Q1 Chromium netlog constants")
    if type(value["logFormatVersion"]) is not int or value["logFormatVersion"] != 1:
        raise ValueError("Q1 logFormatVersion")
    event_types = _netlog_registry(value, "logEventTypes", 4_096, {
        "URL_REQUEST_START_JOB", "TCP_CONNECT_ATTEMPT", "UDP_CONNECT", "UDP_BYTES_SENT",
    })
    source_types = _netlog_registry(value, "logSourceType", 256)
    phases = _netlog_registry(value, "logEventPhase", 256, {"PHASE_NONE", "PHASE_BEGIN", "PHASE_END"})
    for key, child in value.items():
        if key not in required:
            _bounded_tree(child, 1)
    return event_types, source_types, phases


def _netlog_time(value: Any, label: str) -> None:
    if type(value) is not str or re.fullmatch(r"(?:0|-?[1-9]\d*)", value) is None:
        raise ValueError(f"Q1 netlog event {label}")
    parsed = int(value)
    if not -2**63 <= parsed <= 2**63 - 1:
        raise ValueError(f"Q1 netlog event {label}")


def _netlog_url_host(value: Any) -> str:
    if not isinstance(value, str) or not value or len(value) > MAX_STRING or any(char.isspace() for char in value):
        raise ValueError("Q1 netlog URL")
    try:
        parsed = urlsplit(value)
        port = parsed.port
    except ValueError:
        raise ValueError("Q1 netlog URL") from None
    if parsed.scheme not in {"http", "https", "ws", "wss"} or not parsed.netloc or parsed.hostname is None:
        raise ValueError("Q1 netlog URL")
    if port is not None and not 1 <= port <= 65_535:
        raise ValueError("Q1 netlog URL")
    host = parsed.hostname
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        host = host.lower()
        if (len(host) > 253 or host.endswith(".")
                or re.fullmatch(r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*", host) is None):
            raise ValueError("Q1 netlog URL") from None
        return host
    if "%" in host:
        raise ValueError("Q1 netlog URL")
    return address.compressed.lower()


def _netlog_address(value: Any) -> str:
    if not isinstance(value, str) or not value or len(value) > MAX_STRING:
        raise ValueError("Q1 netlog address")
    match = re.fullmatch(r"(?:([0-9.]+)|\[([^\]]+)\]):([0-9]+)", value)
    if match is None:
        raise ValueError("Q1 netlog address")
    raw_host = match.group(1) or match.group(2)
    try:
        address = ipaddress.ip_address(raw_host)
        port = int(match.group(3))
    except ValueError:
        raise ValueError("Q1 netlog address") from None
    if (match.group(1) is not None and address.version != 4) or (match.group(2) is not None and address.version != 6) or not 1 <= port <= 65_535:
        raise ValueError("Q1 netlog address")
    return address.compressed.lower()


def netlog_hosts(document: Any) -> list[str]:
    if not isinstance(document, dict) or not {"constants", "events"}.issubset(document) or set(document) - {"constants", "events", "polledData"}:
        raise ValueError("Q1 Chromium netlog schema")
    if not isinstance(document["constants"], dict) or not isinstance(document["events"], list) or not 1 <= len(document["events"]) <= MAX_EVENTS:
        raise ValueError("Q1 Chromium netlog schema")
    event_types, source_types, phases = _netlog_constants(document["constants"])
    if "polledData" in document: _bounded_tree(document["polledData"])
    hosts: set[str] = set()
    for event in document["events"]:
        if not isinstance(event, dict) or set(event) not in ({"time", "source", "type", "phase"}, {"time", "source", "type", "phase", "params"}):
            raise ValueError("Q1 netlog event schema")
        row = event
        _netlog_time(row["time"], "time")
        if (type(row["type"]) is not int or row["type"] not in event_types
                or type(row["phase"]) is not int or row["phase"] not in phases):
            raise ValueError("Q1 netlog event types")
        source = _exact(row["source"], {"id", "type", "start_time"}, "Q1 netlog source")
        if type(source["id"]) is not int or source["id"] == 0 or not -2_147_483_648 <= source["id"] <= 2_147_483_647:
            raise ValueError("Q1 source id")
        if type(source["type"]) is not int or source["type"] not in source_types:
            raise ValueError("Q1 netlog event types")
        _netlog_time(source["start_time"], "start_time")
        event_name = event_types[row["type"]]
        phase_name = phases[row["phase"]]
        required_authority = (
            "url" if event_name == "URL_REQUEST_START_JOB" and phase_name == "PHASE_BEGIN"
            else "address" if event_name in {"TCP_CONNECT_ATTEMPT", "UDP_CONNECT"} and phase_name == "PHASE_BEGIN"
            else None
        )
        if required_authority is not None and ("params" not in row or not isinstance(row["params"], dict)):
            raise ValueError(f"Q1 netlog {'URL' if required_authority == 'url' else 'address'}")
        if "params" in row:
            if not isinstance(row["params"], dict): raise ValueError("Q1 netlog event types")
            params = row["params"]
            _bounded_tree(params)
            if required_authority == "url":
                if "url" not in params: raise ValueError("Q1 netlog URL")
                hosts.add(_netlog_url_host(params["url"]))
            elif required_authority == "address":
                if "address" not in params: raise ValueError("Q1 netlog address")
                hosts.add(_netlog_address(params["address"]))
            elif event_name == "UDP_BYTES_SENT" and phase_name == "PHASE_NONE" and "address" in params:
                hosts.add(_netlog_address(params["address"]))
    if not hosts: raise ValueError("Q1 netlog destinations")
    return sorted(hosts)


def derive_q1(measurement: Any, samples: Sequence[Mapping[str, Any]], netlog: Any,
              canonical: Mapping[str, Any], contract: Mapping[str, Any], samples_ref: str,
              netlog_ref: str) -> dict[str, Any]:
    receipt = _exact(measurement, {"schema", "started_at", "cdp_ready_at", "https_ready_at", "launch_to_cdp_ms", "launch_to_first_https_ms", "settle_seconds", "sample_interval_seconds", "sample_count", "artifact_binding", "lifecycle"}, "Q1 measurement")
    if receipt["schema"] != "dunton-helium-u1-measurement/v1": raise ValueError("Q1 measurement schema")
    started, cdp, https = (_time(receipt[key], f"Q1 {key}") for key in ("started_at", "cdp_ready_at", "https_ready_at"))
    if not started < cdp <= https: raise ValueError("Q1 clock order")
    durations = [receipt[key] for key in ("launch_to_cdp_ms", "launch_to_first_https_ms")]
    if any(type(value) not in {int, float} or not math.isfinite(value) or value <= 0 for value in durations) or durations[0] > durations[1]:
        raise ValueError("Q1 monotonic durations")
    if any(type(receipt[key]) is not int for key in ("settle_seconds", "sample_interval_seconds", "sample_count")) or receipt["settle_seconds"] != 5 or receipt["sample_interval_seconds"] != 1 or receipt["sample_count"] != 30: raise ValueError("Q1 sample contract")
    canonical_keys = {"app_bytes", "executable_bytes", "app_tree_bytes", "dmg_bytes", "app_sha256", "executable_sha256", "app_tree_sha256", "dmg_sha256"}
    _exact(canonical, canonical_keys, "Q1 canonical binding")
    if any(type(canonical[key]) is not int or canonical[key] < 1 for key in ("app_bytes", "executable_bytes", "app_tree_bytes", "dmg_bytes")) or not strict_equal(receipt["artifact_binding"], canonical): raise ValueError("Q1 artifact binding")
    lifecycle = _exact(receipt["lifecycle"], {"case", "started_at", "browser_exited_at", "cleanup_finished_at", "finished_at", "profile_path", "raw_dir", "fixture_state_ref", "browser_pid", "browser_process_group", "browser_port", "fixture_pid", "fixture_process_group", "fixture_port", "natural_exit", "browser_process_absent", "browser_group_absent", "fixture_process_absent", "fixture_group_absent", "browser_listener_absent", "fixture_listener_absent", "profile_removed", "fixture_state_removed"}, "Q1 lifecycle")
    lifecycle_times = [_time(lifecycle[key], "Q1 lifecycle") for key in ("started_at", "browser_exited_at", "cleanup_finished_at", "finished_at")]
    if lifecycle["case"] != "Q1" or lifecycle_times != sorted(lifecycle_times) or lifecycle["started_at"] != receipt["started_at"]: raise ValueError("Q1 lifecycle ordering")
    for key in ("profile_path", "raw_dir", "fixture_state_ref"): _string(lifecycle[key], f"Q1 {key}", absolute=True)
    for key in ("browser_pid", "browser_process_group", "fixture_pid", "fixture_process_group"): _integer(lifecycle[key], f"Q1 {key}")
    for key in ("browser_port", "fixture_port"): _integer(lifecycle[key], f"Q1 {key}", 1, 65535)
    if any(lifecycle[key] is not True for key in ("natural_exit", "browser_process_absent", "browser_group_absent", "fixture_process_absent", "fixture_group_absent", "browser_listener_absent", "fixture_listener_absent", "profile_removed", "fixture_state_removed")): raise ValueError("Q1 cleanup")
    if len(samples) != 30: raise ValueError("Q1 samples")
    cpu: list[float | int] = []; rss: list[float | int] = []
    for index, sample in enumerate(samples, 1):
        row = _exact(sample, {"sample_index", "after_settle", "cpu", "rss_bytes"}, "Q1 sample")
        if row["sample_index"] != index or row["after_settle"] is not True: raise ValueError("Q1 sample order")
        for field, target in (("cpu", cpu), ("rss_bytes", rss)):
            value = row[field]
            if type(value) not in {int, float} or not math.isfinite(value) or value < 0: raise ValueError("Q1 sample value")
            target.append(float(value))
    def summary(values: list[float | int]) -> dict[str, float | int]:
        ordered = sorted(values)
        return {"min": ordered[0], "median": statistics.median(ordered), "max": ordered[-1], "p95": ordered[math.ceil(.95 * len(ordered)) - 1]}
    destinations = []
    for host in netlog_hosts(netlog):
        classification, rationale = _host_rule(host, contract)
        destinations.append({"host": host, "classification": classification, "rationale": rationale})
    return {**{key: canonical[key] for key in ("app_bytes", "executable_bytes", "app_tree_bytes", "dmg_bytes")},
            "launch_to_cdp_ms": durations[0], "launch_to_first_https_ms": durations[1],
            "settle_seconds": 5, "sample_interval_seconds": 1, "sample_count": 30,
            "process_tree_samples_ref": _string(samples_ref, "Q1 samples ref", absolute=True), "cpu": summary(cpu), "rss_bytes": summary(rss),
            "netlog_ref": _string(netlog_ref, "Q1 netlog ref", absolute=True), "network_destinations": destinations}


def _record(record: Any, index: int) -> tuple[datetime, str, dict[str, Any]]:
    row = _exact(record, {"index", "at", "kind", "message", "sha256"}, f"record {index}")
    if row["index"] != index: raise ValueError("Q2 transcript indices")
    message = row["message"]
    if not isinstance(message, dict) or len(message) > 8: raise ValueError("record message")
    encoded = json.dumps(message, sort_keys=True, separators=(",", ":")).encode()
    if row["sha256"] != hashlib.sha256(encoded).hexdigest() or row["kind"] not in {"request", "response", "event"}: raise ValueError("record binding")
    return _time(row["at"], f"record {index}"), row["kind"], message


def _lifecycle(value: Any, label: str) -> dict[str, Any]:
    keys = {"started_at", "finished_at", "browser_exited_at", "cleanup_finished_at", "profile_path", "raw_dir", "browser_pid", "browser_process_group", "browser_port", "fixture_pid", "fixture_process_group", "fixture_port", "natural_exit", "browser_process_absent", "browser_group_absent", "fixture_process_absent", "fixture_group_absent", "profile_removed", "fixture_state_removed", "browser_listener_absent", "fixture_listener_absent"}
    row = _exact(value, keys, label)
    times = [_time(row[key], label) for key in ("started_at", "browser_exited_at", "cleanup_finished_at", "finished_at")]
    if times != sorted(times) or times[0] == times[-1]: raise ValueError(f"{label} ordering")
    for key in ("profile_path", "raw_dir"): _string(row[key], key, absolute=True)
    for key in ("browser_pid", "browser_process_group", "fixture_pid", "fixture_process_group"): _integer(row[key], key)
    for key in ("browser_port", "fixture_port"): _integer(row[key], key, 1, 65535)
    for key in ("natural_exit", "browser_process_absent", "browser_group_absent", "fixture_process_absent", "fixture_group_absent", "profile_removed", "fixture_state_removed", "browser_listener_absent", "fixture_listener_absent"):
        if row[key] is not True: raise ValueError(f"{label} cleanup")
    return row


def derive_q2(receipt: Any, transcript: Sequence[Any]) -> dict[str, Any]:
    root = _exact(receipt, {"schema", "case", "transcript_ref", "transcript_sha256", "transcript_count", "transcript_first_index", "transcript_last_index", "lifecycle"}, "Q2 receipt")
    if (root["schema"] != "dunton-helium-u1-q2/v1" or root["case"] != "Q2"
            or not isinstance(transcript, (list, tuple)) or not 1 <= len(transcript) <= MAX_RECORDS
            or root["transcript_count"] != len(transcript) or root["transcript_first_index"] != 0
            or root["transcript_last_index"] != len(transcript) - 1
            or not isinstance(root["transcript_sha256"], str) or re.fullmatch(r"[0-9a-f]{64}", root["transcript_sha256"]) is None):
        raise ValueError("Q2 receipt schema")
    _string(root["transcript_ref"], "Q2 transcript ref", absolute=True)
    lifecycle = _lifecycle(root["lifecycle"], "Q2 lifecycle")
    parsed = [_record(row, index) for index, row in enumerate(transcript)]
    times = [row[0] for row in parsed]
    if times != sorted(times) or times[0] < _time(lifecycle["started_at"], "Q2 start") or times[-1] > _time(lifecycle["browser_exited_at"], "Q2 exit"): raise ValueError("Q2 record ordering")
    cursor = 0; request_ids: set[int] = set(); last_request_id = 0
    registry: dict[str, dict[str, Any]] = {}; sessions: dict[str, str] = {}
    destroyed: set[str] = set(); created_events: set[str] = set()
    primary_target: str | None = None; primary: str | None = None

    def target_info(value: Any, label: str) -> dict[str, Any]:
        info = _closed(value, {"targetId", "type", "title", "url", "attached"}, TARGET_INFO_OPTIONAL, label)
        for key in ("targetId", "type"): _string(info[key], f"{label} {key}")
        for key in ("title", "url"):
            if not isinstance(info[key], str) or len(info[key]) > MAX_STRING: raise ValueError(f"{label} {key}")
        if type(info["attached"]) is not bool: raise ValueError(f"{label} attached")
        for key in ("parentId", "openerId", "openerFrameId", "parentFrameId", "browserContextId"):
            if key in info: _string(info[key], f"{label} {key}")
        if ("canAccessOpener" in info and type(info["canAccessOpener"]) is not bool
                or "subtype" in info and not isinstance(info["subtype"], str)
                or "embedderData" in info and not isinstance(info["embedderData"], dict)):
            raise ValueError(f"{label} metadata")
        return info

    def merge_info(previous: dict[str, Any], changed: dict[str, Any]) -> None:
        identity = {"targetId", "type", "parentId", "openerId", "openerFrameId", "parentFrameId", "browserContextId"}
        for key in identity:
            if (key in previous) != (key in changed): raise ValueError("Q2 target identity reassignment")
            if previous.get(key) == changed.get(key): continue
            if key == "type" and previous["type"] == "other" and changed["type"] not in {"other", "page", "browser"}: continue
            raise ValueError("Q2 target identity reassignment")

    def apply_target(event: dict[str, Any], *, allowed_primary_urls: set[str] | None = None) -> None:
        nonlocal primary_target, primary
        method = event.get("method"); params = event.get("params")
        _exact(event, {"method", "params"}, "Q2 target event")
        if not isinstance(params, dict): raise ValueError("Q2 target event params")
        if method in {"Target.targetCreated", "Target.targetInfoChanged"}:
            info = target_info(_exact(params, {"targetInfo"}, "Q2 target info params")["targetInfo"], "Q2 target info")
            target_id = info["targetId"]
            if method == "Target.targetCreated":
                if target_id in registry or target_id in destroyed or len(registry) >= 16: raise ValueError("Q2 duplicate target creation")
                registry[target_id] = {"info": info, "session": None}; created_events.add(target_id)
                return
            if target_id not in registry or target_id in destroyed: raise ValueError("Q2 unknown target info")
            previous = registry[target_id]
            if previous["info"] == info: return
            merge_info(previous["info"], info)
            if target_id == primary_target:
                if info["attached"] is not True or previous["session"] != primary: raise ValueError("Q2 primary target stability")
                if allowed_primary_urls is not None and info["url"] not in allowed_primary_urls: raise ValueError("Q2 target info URL")
            previous["info"] = info; return
        if method == "Target.attachedToTarget":
            attached = _exact(params, {"sessionId", "targetInfo", "waitingForDebugger"}, "Q2 target attachment")
            session = _string(attached["sessionId"], "Q2 target session")
            info = target_info(attached["targetInfo"], "Q2 attached target")
            target_id = info["targetId"]
            if attached["waitingForDebugger"] is not False or info["attached"] is not True or target_id not in registry:
                raise ValueError("Q2 target attachment")
            current = registry[target_id]; merge_info(current["info"], info)
            if current["session"] is not None or session in sessions: raise ValueError("Q2 target/session reassignment")
            current.update({"info": info, "session": session}); sessions[session] = target_id; return
        if method == "Target.detachedFromTarget":
            detached = _exact(params, {"sessionId", "targetId"}, "Q2 target detachment")
            session = _string(detached["sessionId"], "Q2 detached session")
            target_id = _string(detached["targetId"], "Q2 detached target")
            if target_id == primary_target: raise ValueError("Q2 primary target detached")
            if target_id not in registry or registry[target_id]["session"] != session or sessions.get(session) != target_id:
                raise ValueError("Q2 target/session reassignment")
            registry[target_id]["session"] = None; registry[target_id]["info"] = {**registry[target_id]["info"], "attached": False}
            sessions.pop(session); return
        if method == "Target.targetDestroyed":
            target_id = _string(_exact(params, {"targetId"}, "Q2 target destroyed")["targetId"], "Q2 destroyed target")
            if target_id == primary_target: raise ValueError("Q2 primary target destroyed")
            if target_id not in registry or target_id in destroyed: raise ValueError("Q2 target destroy lifecycle")
            session = registry[target_id]["session"]
            if isinstance(session, str): sessions.pop(session, None)
            registry[target_id]["session"] = None; destroyed.add(target_id); return
        raise ValueError("Q2 unknown target event")

    def exchange_partitioned(method: str, params: dict[str, Any], session: str | None) -> tuple[Any, list[dict[str, Any]], list[dict[str, Any]]]:
        nonlocal cursor, last_request_id
        if cursor >= len(parsed): raise ValueError("Q2 transcript short")
        _, kind, request = parsed[cursor]
        _exact(request, {"id", "method", "params"} | ({"sessionId"} if session is not None else set()), "Q2 request")
        request_id = _integer(request["id"], "Q2 request id")
        if (kind != "request" or request["method"] != method or request["params"] != params
                or request.get("sessionId") != session or request_id in request_ids or request_id <= last_request_id):
            raise ValueError("Q2 request state")
        request_ids.add(request_id); last_request_id = request_id; cursor += 1; before_response = []
        while cursor < len(parsed) and parsed[cursor][1] == "event":
            before_response.append(parsed[cursor][2]); cursor += 1
        if cursor >= len(parsed): raise ValueError("Q2 transcript short")
        _, kind, response = parsed[cursor]
        _exact(response, {"id", "result"} | ({"sessionId"} if session is not None else set()), "Q2 response")
        if kind != "response" or response["id"] != request_id or response.get("sessionId") != session:
            raise ValueError("Q2 response state")
        cursor += 1; after_response = []
        while cursor < len(parsed) and parsed[cursor][1] == "event":
            after_response.append(parsed[cursor][2]); cursor += 1
        return response["result"], before_response, after_response

    def exchange(method: str, params: dict[str, Any], session: str | None) -> tuple[Any, list[dict[str, Any]]]:
        result, before_response, after_response = exchange_partitioned(method, params, session)
        return result, [*before_response, *after_response]

    def apply_target_events(events: list[dict[str, Any]], *, allowed_urls: set[str] | None = None) -> None:
        for event in events:
            if not str(event.get("method", "")).startswith("Target."): raise ValueError("Q2 unexpected page event")
            apply_target(event, allowed_primary_urls=allowed_urls)

    def apply_close_events(before_response: list[dict[str, Any]], after_response: list[dict[str, Any]], target: str) -> None:
        if any(str(event.get("method", "")).startswith("Page.") for event in after_response):
            raise ValueError("Q2 close diagnostic after response")
        close_diagnostics([event for event in before_response if str(event.get("method", "")).startswith("Page.")])
        secondary_session = registry[target]["session"]
        if not isinstance(secondary_session, str) or sessions.get(secondary_session) != target:
            raise ValueError("Q2 close target session")

        matured = False

        def close_target_info(event: dict[str, Any], attached: bool) -> None:
            nonlocal matured
            _exact(event, {"method", "params"}, "Q2 close target metadata")
            if event["method"] != "Target.targetInfoChanged": raise ValueError("Q2 close target metadata")
            info = target_info(_exact(event["params"], {"targetInfo"}, "Q2 close target metadata params")["targetInfo"], "Q2 close target metadata")
            if info["targetId"] != target or info["attached"] is not attached:
                raise ValueError("Q2 close target metadata")
            baseline = registry[target]["info"]
            if attached:
                maturation = {**baseline, "title": "about:blank"}
                if info == maturation and matured: raise ValueError("Q2 close target metadata")
                if info != baseline:
                    if baseline.get("title") != "" or info != maturation:
                        raise ValueError("Q2 close target metadata")
                    matured = True
            elif info != {**baseline, "attached": False}:
                raise ValueError("Q2 close target metadata")
            apply_target(event)

        for event in before_response:
            method = event.get("method")
            if isinstance(method, str) and method.startswith("Page."):
                continue
            if method == "Target.targetInfoChanged":
                close_target_info(event, True)
                continue
            raise ValueError("Q2 close pre-response event")

        state = "attached"
        for event in after_response:
            method = event.get("method")
            if state == "attached" and method == "Inspector.detached":
                _exact(event, {"method", "params", "sessionId"}, "Q2 Inspector detached")
                params = _exact(event["params"], {"reason"}, "Q2 Inspector detached params")
                if event["sessionId"] != secondary_session or params["reason"] != "Render process gone.":
                    raise ValueError("Q2 Inspector detached")
                state = "inspector-detached"
                continue
            if state == "inspector-detached" and method == "Target.targetInfoChanged":
                close_target_info(event, False); state = "attached-false"; continue
            if state == "attached-false" and method == "Target.detachedFromTarget":
                _exact(event, {"method", "params"}, "Q2 close target detachment")
                detached = _exact(event["params"], {"sessionId", "targetId"}, "Q2 close target detachment params")
                if detached["targetId"] != target or detached["sessionId"] != secondary_session:
                    raise ValueError("Q2 close target detachment")
                apply_target(event); state = "detached"; continue
            if state == "detached" and method == "Target.targetDestroyed":
                _exact(event, {"method", "params"}, "Q2 close target destroy")
                if _exact(event["params"], {"targetId"}, "Q2 close target destroy params")["targetId"] != target:
                    raise ValueError("Q2 close target destroy")
                apply_target(event); state = "destroyed"; continue
            raise ValueError("Q2 close teardown")
        if state != "destroyed": raise ValueError("Q2 close teardown")

    result, events = exchange("Target.setDiscoverTargets", {"discover": True}, None)
    if result != {}: raise ValueError("Q2 discovery result")
    apply_target_events(events)
    result, events = exchange("Target.setAutoAttach", {"autoAttach": True, "waitForDebuggerOnStart": False, "flatten": True}, None)
    if result != {}: raise ValueError("Q2 auto attach result")
    apply_target_events(events)
    snapshot_value, events = exchange("Target.getTargets", {}, None); apply_target_events(events)
    snapshot = _exact(snapshot_value, {"targetInfos"}, "Q2 bootstrap snapshot")
    if not isinstance(snapshot["targetInfos"], list) or not 1 <= len(snapshot["targetInfos"]) <= 16:
        raise ValueError("Q2 bootstrap targets")
    snapshot_infos: dict[str, dict[str, Any]] = {}
    for value in snapshot["targetInfos"]:
        info = target_info(value, "Q2 bootstrap target")
        if info["targetId"] in snapshot_infos: raise ValueError("Q2 bootstrap targets")
        snapshot_infos[info["targetId"]] = info
    if set(snapshot_infos) != set(registry): raise ValueError("Q2 bootstrap target registry")
    for target_id, info in snapshot_infos.items():
        if registry[target_id]["info"] != info: raise ValueError("Q2 bootstrap target registry")
    primary_candidates = [target_id for target_id, row in registry.items()
                          if row["info"]["type"] == "page" and row["info"]["attached"] is True
                          and isinstance(row["session"], str)]
    if len(primary_candidates) != 1: raise ValueError("Q2 bootstrap primary attachment")
    primary_target = primary_candidates[0]; primary = registry[primary_target]["session"]
    if sessions.get(primary) != primary_target: raise ValueError("Q2 primary attachment")
    initial_count = 1
    result, events = exchange("Page.enable", {}, primary)
    if result != {}: raise ValueError("Q2 Page.enable result")
    apply_target_events(events)
    result, events = exchange("Page.setLifecycleEventsEnabled", {"enabled": True}, primary)
    if result != {}: raise ValueError("Q2 lifecycle enable result")
    prehistory_events = events
    page_state: dict[str, Any] = {"frame": None, "loader": None, "url": None,
                                  "timestamp": 0.0, "loader_timestamps": {}}
    startup_fixture_url = f"http://127.0.0.1:{lifecycle['fixture_port']}/"
    if registry[primary_target]["info"]["url"] != startup_fixture_url:
        raise ValueError("Q2 startup target URL")
    urls = [startup_fixture_url, "https://example.com/", "https://example.org/"]
    unbound_frames: list[str] = []

    def lifecycle_timestamp(loader_id: str, timestamp: Any, *, allow_replay: bool = False) -> None:
        if type(timestamp) not in {int, float} or not math.isfinite(timestamp):
            raise ValueError("Q2 event timestamp")
        high_water = page_state["loader_timestamps"].get(loader_id)
        if high_water is not None and timestamp < high_water and not allow_replay:
            raise ValueError("Q2 event timestamp")
        page_state["loader_timestamps"][loader_id] = (
            timestamp if high_water is None else max(high_water, timestamp)
        )
        page_state["timestamp"] = max(page_state["timestamp"], timestamp)

    def diagnostic_timestamp(timestamp: Any) -> None:
        if (type(timestamp) not in {int, float} or not math.isfinite(timestamp)
                or timestamp < page_state["timestamp"]):
            raise ValueError("Q2 settled event timestamp")
        page_state["timestamp"] = timestamp

    def close_diagnostics(events: list[dict[str, Any]]) -> None:
        paint_names = ("firstMeaningfulPaintCandidate", "firstContentfulPaint", "firstPaint")
        seen: set[str] = set(); paint_index = -1
        for event in events:
            _exact(event, {"method", "params", "sessionId"}, "Q2 close page diagnostic")
            method = event["method"]
            if event["sessionId"] != primary: raise ValueError("Q2 close diagnostic session")
            params = event["params"]
            if method == "Page.frameStoppedLoading":
                diagnostic = _exact(params, {"frameId"}, "Q2 close frame stopped")
                if method in seen or diagnostic["frameId"] != page_state["frame"]:
                    raise ValueError("Q2 close frame stopped")
            elif method in {"Page.domContentEventFired", "Page.loadEventFired"}:
                diagnostic = _exact(params, {"timestamp"}, "Q2 close diagnostic event")
                if method in seen: raise ValueError("Q2 duplicate close diagnostic")
                diagnostic_timestamp(diagnostic["timestamp"])
            elif method == "Page.lifecycleEvent":
                diagnostic = _exact(params, {"frameId", "loaderId", "name", "timestamp"}, "Q2 close paint lifecycle")
                current_paint_index = paint_names.index(diagnostic["name"]) if diagnostic["name"] in paint_names else -1
                if (diagnostic["frameId"] != page_state["frame"] or diagnostic["loaderId"] != page_state["loader"]
                        or current_paint_index <= paint_index):
                    raise ValueError("Q2 close paint lifecycle")
                diagnostic_timestamp(diagnostic["timestamp"]); paint_index = current_paint_index
            else:
                raise ValueError("Q2 unexpected close diagnostic")
            seen.add(method)

    def settled_events(events: list[dict[str, Any]], *, allow_unbound_frame: bool = False,
                       allow_preframe_lifecycle: bool = False,
                       allowed_primary_urls: set[str] | None = None,
                       allow_target_events: bool = True) -> None:
        for event in events:
            method = event.get("method")
            if isinstance(method, str) and method.startswith("Target."):
                if not allow_target_events: raise ValueError("Q2 unexpected settled target event")
                apply_target(event, allowed_primary_urls=(allowed_primary_urls
                    if allowed_primary_urls is not None else {registry[primary_target]["info"]["url"]}))
                continue
            _exact(event, {"method", "params", "sessionId"}, "Q2 settled page event")
            if event["sessionId"] != primary: raise ValueError("Q2 settled event session")
            params = event["params"]
            if method == "Page.frameStoppedLoading":
                frame_id = _string(_exact(params, {"frameId"}, "Q2 settled frame stopped")["frameId"], "Q2 settled frame")
                if page_state["frame"] is None:
                    if not allow_unbound_frame: raise ValueError("Q2 settled frame unavailable")
                    unbound_frames.append(frame_id)
                elif frame_id != page_state["frame"]:
                    raise ValueError("Q2 settled frame identity")
            elif method == "Page.lifecycleEvent" and allow_preframe_lifecycle and page_state["frame"] is None:
                diagnostic = _exact(params, {"frameId", "loaderId", "name", "timestamp"}, "Q2 preframe lifecycle diagnostic")
                frame_id = _string(diagnostic["frameId"], "Q2 preframe lifecycle frame")
                loader_id = _string(diagnostic["loaderId"], "Q2 preframe lifecycle loader")
                if diagnostic["name"] not in {"commit", "DOMContentLoaded", "init", "networkAlmostIdle", "networkIdle"}:
                    raise ValueError("Q2 unexpected preframe lifecycle diagnostic")
                lifecycle_timestamp(loader_id, diagnostic["timestamp"]); unbound_frames.append(frame_id)
            elif method == "Page.lifecycleEvent":
                diagnostic = _exact(params, {"frameId", "loaderId", "name", "timestamp"}, "Q2 settled paint lifecycle")
                frame_id = _string(diagnostic["frameId"], "Q2 settled paint frame")
                loader_id = _string(diagnostic["loaderId"], "Q2 settled paint loader")
                if (frame_id != page_state["frame"] or loader_id != page_state["loader"]
                        or loader_id not in page_state["loader_timestamps"]
                        or diagnostic["name"] not in {"firstMeaningfulPaintCandidate", "firstContentfulPaint", "firstPaint"}):
                    raise ValueError("Q2 unexpected settled paint lifecycle")
                lifecycle_timestamp(loader_id, diagnostic["timestamp"])
            elif method in {"Page.domContentEventFired", "Page.loadEventFired"}:
                timestamp = _exact(params, {"timestamp"}, "Q2 settled diagnostic event")["timestamp"]
                diagnostic_timestamp(timestamp)
            else:
                raise ValueError("Q2 unexpected settled event")

    settled_events(prehistory_events, allow_unbound_frame=True, allow_preframe_lifecycle=True)

    def reconcile_snapshot(expected_url: str) -> None:
        snapshot_value, events = exchange("Target.getTargets", {}, None)
        settled_events(events, allowed_primary_urls={registry[primary_target]["info"]["url"], expected_url})
        snapshot = _exact(snapshot_value, {"targetInfos"}, "Q2 target snapshot")
        if not isinstance(snapshot["targetInfos"], list) or not 1 <= len(snapshot["targetInfos"]) <= 16:
            raise ValueError("Q2 target snapshot")
        infos: dict[str, dict[str, Any]] = {}
        for value in snapshot["targetInfos"]:
            info = target_info(value, "Q2 target snapshot info")
            if info["targetId"] in infos: raise ValueError("Q2 duplicate target snapshot")
            infos[info["targetId"]] = info
        live = set(registry) - destroyed
        if set(infos) != live: raise ValueError("Q2 target snapshot set")
        for target_id, info in infos.items():
            current = registry[target_id]
            merge_info(current["info"], info)
            session = current["session"]
            if info["attached"] is not True or not isinstance(session, str) or sessions.get(session) != target_id:
                raise ValueError("Q2 target snapshot session")
            current["info"] = info
        if (primary_target not in infos or infos[primary_target]["type"] != "page"
                or infos[primary_target]["attached"] is not True or infos[primary_target]["url"] != expected_url
                or {target_id for target_id, info in infos.items() if info["type"] == "page"}
                    != {primary_target}
                or registry[primary_target]["session"] != primary or sessions.get(primary) != primary_target
                or set(sessions) != {str(registry[target_id]["session"]) for target_id in live}):
            raise ValueError("Q2 primary target snapshot")

    def transition(events: list[dict[str, Any]], expected_url: str, frame_id: str, loader_id: str,
                   previous_loader: str | None, transition_kind: str) -> None:
        if transition_kind not in {"direct", "history", "reload"}: raise ValueError("Q2 transition kind")
        if previous_loader == loader_id: raise ValueError("Q2 reused loader")
        committed = False; started_navigation = 0; postcommit_loads = 0; loading_started = 0; stopped = False
        navigation_type: str | None = None; started_loader: str | None = None
        for event in events:
            method = event.get("method")
            if isinstance(method, str) and method.startswith("Target."):
                if method == "Target.targetInfoChanged":
                    params = event.get("params")
                    value = params.get("targetInfo") if isinstance(params, dict) else None
                    if isinstance(value, dict) and value.get("targetId") == primary_target:
                        current_info = registry[primary_target]["info"]
                        if value != current_info and value.get("url") != expected_url:
                            raise ValueError("Q2 contradictory target info URL")
                apply_target(event, allowed_primary_urls={registry[primary_target]["info"]["url"], expected_url})
                active_pages = {target_id for target_id, row in registry.items()
                                if target_id not in destroyed and row["info"]["type"] == "page"}
                if active_pages != {primary_target}: raise ValueError("Q2 replacement primary")
                continue
            _exact(event, {"method", "params", "sessionId"}, "Q2 page event")
            if event["sessionId"] != primary or not isinstance(event["params"], dict): raise ValueError("Q2 page event session")
            params = event["params"]
            if method == "Page.frameStartedNavigating":
                nav = _exact(params, {"frameId", "url", "loaderId", "navigationType"}, "Q2 frame started navigating")
                _string(nav["loaderId"], "Q2 frame started loader")
                if (nav["frameId"] != frame_id or nav["url"] != expected_url
                        or nav["navigationType"] not in {"reload", "reloadBypassingCache", "restore", "restoreWithPost",
                                                             "historySameDocument", "historyDifferentDocument", "sameDocument", "differentDocument"}):
                    raise ValueError("Q2 frame navigation identity")
                if committed or started_navigation: raise ValueError("Q2 duplicate or reordered frame navigation start")
                started_navigation += 1; started_loader = nav["loaderId"]
            elif method in {"Page.frameStartedLoading", "Page.frameStoppedLoading"}:
                if _exact(params, {"frameId"}, "Q2 frame loading")["frameId"] != frame_id: raise ValueError("Q2 frame identity")
                if method == "Page.frameStartedLoading":
                    if committed: raise ValueError("Q2 reordered frame loading event")
                    loading_started += 1
                else:
                    if stopped: raise ValueError("Q2 duplicate frame loading event")
                    stopped = True
            elif method == "Page.frameNavigated":
                nav = _exact(params, {"frame", "type"}, "Q2 frame navigated")
                if nav["type"] not in {"Navigation", "BackForwardCacheRestore"}:
                    raise ValueError("Q2 frame navigation type")
                frame = _closed(nav["frame"], {"id", "loaderId", "url"}, {"name", "urlFragment", "domainAndRegistry", "securityOrigin",
                    "securityOriginDetails", "mimeType", "unreachableUrl", "adFrameStatus", "secureContextType",
                    "crossOriginIsolatedContextType", "gatedAPIFeatures"}, "Q2 navigated frame")
                if "securityOriginDetails" in frame:
                    details = _exact(frame["securityOriginDetails"], {"isLocalhost"}, "Q2 security origin details")
                    if type(details["isLocalhost"]) is not bool: raise ValueError("Q2 security origin details")
                if (committed or frame["id"] != frame_id
                        or frame["loaderId"] != loader_id or frame["url"] != expected_url):
                    raise ValueError("Q2 frame navigation identity")
                committed = True; navigation_type = nav["type"]
            elif method == "Page.lifecycleEvent":
                lifecycle_event = _exact(params, {"frameId", "loaderId", "name", "timestamp"}, "Q2 lifecycle event")
                if lifecycle_event["frameId"] != frame_id: raise ValueError("Q2 lifecycle frame")
                _string(lifecycle_event["loaderId"], "Q2 lifecycle loader"); _string(lifecycle_event["name"], "Q2 lifecycle name")
                timestamp = lifecycle_event["timestamp"]
                lifecycle_timestamp(
                    lifecycle_event["loaderId"], timestamp,
                    allow_replay=(navigation_type == "BackForwardCacheRestore"
                                  and committed and lifecycle_event["loaderId"] == loader_id),
                )
                if lifecycle_event["loaderId"] == loader_id and lifecycle_event["name"] == "load":
                    if committed:
                        postcommit_loads += 1
                        if postcommit_loads > 1: raise ValueError("Q2 duplicate postcommit lifecycle load")
            elif method in {"Page.domContentEventFired", "Page.loadEventFired"}:
                timestamp = _exact(params, {"timestamp"}, "Q2 diagnostic event")["timestamp"]
                diagnostic_timestamp(timestamp)
            else:
                raise ValueError("Q2 unknown page event")
            if set(sessions) != {str(registry[target_id]["session"]) for target_id in registry
                                if target_id not in destroyed and isinstance(registry[target_id]["session"], str)}:
                raise ValueError("Q2 target/session reassignment")
            if registry[primary_target]["info"]["attached"] is not True or registry[primary_target]["session"] != primary:
                raise ValueError("Q2 primary target stability")
        if not committed:
            raise ValueError("Q2 missing frame navigation commit")
        if navigation_type == "BackForwardCacheRestore":
            if transition_kind != "history": raise ValueError("Q2 BFCache transition kind")
            if postcommit_loads: raise ValueError("Q2 unexpected BFCache lifecycle load")
        else:
            if started_loader is not None and started_loader != loader_id:
                raise ValueError("Q2 frame navigation loader")
            if postcommit_loads != 1: raise ValueError("Q2 missing correlated lifecycle load")
        page_state.update({"frame": frame_id, "loader": loader_id, "url": expected_url})

    def history_at(value: Any, expected_urls: list[str], expected_index: int,
                   expected_ids: list[int] | None = None) -> list[dict[str, Any]]:
        history = _exact(value, {"currentIndex", "entries"}, "Q2 history")
        if (type(history["currentIndex"]) is not int or history["currentIndex"] != expected_index
                or not isinstance(history["entries"], list) or len(history["entries"]) != len(expected_urls)):
            raise ValueError("Q2 history")
        output = []
        for index, entry in enumerate(history["entries"]):
            row = _closed(entry, {"id", "url"}, {"userTypedURL", "title", "transitionType"}, "Q2 history entry")
            _integer(row["id"], "Q2 history id", 1)
            if row["url"] != expected_urls[index]: raise ValueError("Q2 history URL")
            output.append(row)
        ids = [row["id"] for row in output]
        if len(set(ids)) != len(ids) or expected_ids is not None and ids != expected_ids:
            raise ValueError("Q2 history entry identity")
        return output

    initial_history, events = exchange("Page.getNavigationHistory", {}, primary)
    settled_events(events, allow_unbound_frame=True, allow_preframe_lifecycle=True)
    initial_entries = history_at(initial_history, [startup_fixture_url], 0)
    startup_entry_id = initial_entries[0]["id"]
    for url in urls[1:]:
        result, events = exchange("Page.navigate", {"url": url}, primary)
        navigate = _closed(result, {"frameId", "loaderId"}, {"isDownload"}, "Q2 navigate result")
        if "isDownload" in navigate and navigate["isDownload"] is not False:
            raise ValueError("Q2 navigate download result")
        frame_id = _string(navigate["frameId"], "Q2 navigate frame"); loader_id = _string(navigate["loaderId"], "Q2 navigate loader")
        if page_state["frame"] is not None and page_state["frame"] != frame_id: raise ValueError("Q2 navigate frame identity")
        transition(events, url, frame_id, loader_id, page_state["loader"], "direct")
        reconcile_snapshot(url)
    if any(frame_id != page_state["frame"] for frame_id in unbound_frames):
        raise ValueError("Q2 settled frame identity")
    history, events = exchange("Page.getNavigationHistory", {}, primary); settled_events(events)
    entries = history_at(history, urls, 2)
    history_ids = [entry["id"] for entry in entries]
    if history_ids[0] != startup_entry_id: raise ValueError("Q2 startup history entry identity")

    def committed_loader(event: Any, label: str) -> str:
        if not isinstance(event, dict) or event.get("method") != "Page.frameNavigated":
            raise ValueError(f"Q2 {label} commit")
        params = event.get("params")
        if not isinstance(params, dict): raise ValueError(f"Q2 {label} commit")
        frame = params.get("frame")
        if not isinstance(frame, dict): raise ValueError(f"Q2 {label} commit")
        return _string(frame.get("loaderId"), f"Q2 {label} commit loader")

    for expected_index in (1, 2):
        entry = entries[expected_index]
        expected_url = urls[expected_index]; previous_loader = page_state["loader"]
        result, events = exchange("Page.navigateToHistoryEntry", {"entryId": entry["id"]}, primary)
        if result != {}: raise ValueError("Q2 history response")
        commits = [event for event in events if event.get("method") == "Page.frameNavigated"]
        if len(commits) != 1: raise ValueError("Q2 history commit")
        transition(events, expected_url, page_state["frame"], committed_loader(commits[0], "history"), previous_loader, "history")
        reconcile_snapshot(expected_url)
        transition_history, events = exchange("Page.getNavigationHistory", {}, primary); settled_events(events)
        history_at(transition_history, urls, expected_index, history_ids)
    previous_loader = page_state["loader"]; result, events = exchange("Page.reload", {}, primary)
    if result != {}: raise ValueError("Q2 reload response")
    commits = [event for event in events if event.get("method") == "Page.frameNavigated"]
    if len(commits) != 1: raise ValueError("Q2 reload commit")
    transition(events, urls[2], page_state["frame"], committed_loader(commits[0], "reload"), previous_loader, "reload")
    reconcile_snapshot(urls[2])
    final_history, events = exchange("Page.getNavigationHistory", {}, primary); settled_events(events)
    final_entries = history_at(final_history, urls, 2, history_ids)
    created_result, events = exchange("Target.createTarget", {"url": "about:blank"}, None)
    target = _string(_exact(created_result, {"targetId"}, "Q2 create result")["targetId"], "Q2 created target")
    if target in registry: raise ValueError("Q2 target-created event")
    apply_target_events(events)
    if (target not in created_events or target not in registry or registry[target]["info"]["type"] != "page"
            or registry[target]["info"]["url"] != "about:blank" or registry[target]["info"]["attached"] is not True
            or not isinstance(registry[target]["session"], str) or registry[target]["session"] == primary):
        raise ValueError("Q2 missing automatic secondary attachment")
    peak_count = sum(row["info"]["type"] == "page" and target_id not in destroyed for target_id, row in registry.items())
    if peak_count != 2: raise ValueError("Q2 secondary page registry")
    close_result, close_before_response, close_after_response = exchange_partitioned("Target.closeTarget", {"targetId": target}, None)
    if close_result != {"success": True}: raise ValueError("Q2 close result")
    apply_close_events(close_before_response, close_after_response, target)
    if target not in destroyed: raise ValueError("Q2 secondary destroy lifecycle")
    final_count = sum(row["info"]["type"] == "page" and target_id not in destroyed for target_id, row in registry.items())
    if final_count != 1: raise ValueError("Q2 final page registry")
    close, close_before_response, close_after_response = exchange_partitioned("Browser.close", {}, None)
    if close != {}: raise ValueError("Q2 browser close")
    close_diagnostics(close_before_response)
    if close_after_response: raise ValueError("Q2 browser close")
    if cursor != len(parsed): raise ValueError("Q2 extra records")
    final_index = final_history["currentIndex"]
    return {"initial_active_url": startup_fixture_url, "final_active_url": final_entries[final_index]["url"], "history_urls": urls, "history_current_index": final_index,
            "initial_page_target_count": initial_count, "peak_page_target_count": peak_count, "final_page_target_count": final_count,
            "created_target_id": target, "closed_target_id": target, "stable_target_routing": True, "stable_session_routing": True,
            "reload_event": True, "load_event": True, "natural_exit": True, "process_residue": False, "listener_residue": False}


def _q3_readiness(value: Any, session: str) -> None:
    readiness = _exact(value, {"page_enable", "lifecycle", "navigate", "commit", "load_event"}, "Q3 readiness")
    for key, method, params in (
        ("page_enable", "Page.enable", {}),
        ("lifecycle", "Page.setLifecycleEventsEnabled", {"enabled": True}),
        ("navigate", "Page.navigate", {"url": "https://example.com/"}),
    ):
        exchange = _exact(readiness[key], {"request", "response"}, f"Q3 {key}")
        request = _exact(exchange["request"], {"id", "method", "params", "sessionId"}, f"Q3 {key} request")
        response = _exact(exchange["response"], {"id", "result", "sessionId"}, f"Q3 {key} response")
        expected_result: Any = {} if method != "Page.navigate" else response.get("result")
        if (request["method"] != method or request["params"] != params or request["sessionId"] != session
                or response != {"id": request["id"], "result": expected_result, "sessionId": session}):
            raise ValueError("Q3 readiness routing")
        _integer(request["id"], "Q3 readiness id")
    commit = _exact(readiness["commit"], {"method", "params", "sessionId"}, "Q3 commit event")
    event = _exact(readiness["load_event"], {"method", "params", "sessionId"}, "Q3 load event")
    navigate = readiness["navigate"]["response"]["result"]
    if (not isinstance(navigate, dict) or set(navigate) not in ({"frameId", "loaderId"}, {"frameId", "loaderId", "isDownload"})
            or navigate.get("isDownload", False) is not False or not isinstance(navigate["frameId"], str) or not navigate["frameId"]
            or not isinstance(navigate["loaderId"], str) or not navigate["loaderId"]): raise ValueError("Q3 readiness navigate")
    if (not _q3_frame_commit(commit, navigate["frameId"], navigate["loaderId"]) or commit["sessionId"] != session
            or event["sessionId"] != session or not _q3_lifecycle_load(event, navigate["frameId"], navigate["loaderId"])):
        raise ValueError("Q3 readiness load")


def _q3_transcript(receipt: Mapping[str, Any], transcript: Any) -> None:
    if not isinstance(transcript, list) or not 1 <= len(transcript) <= MAX_RECORDS:
        raise ValueError("Q3 transcript")
    encoded = b"".join((json.dumps(row, sort_keys=True, separators=(",", ":")) + "\n").encode() for row in transcript)
    if (receipt["transcript_count"] != len(transcript) or receipt["transcript_first_index"] != 0
            or receipt["transcript_last_index"] != len(transcript) - 1
            or receipt["transcript_sha256"] != hashlib.sha256(encoded).hexdigest()):
        raise ValueError("Q3 transcript binding")
    parsed = [_record(row, index) for index, row in enumerate(transcript)]
    cursor = 0; last_request_id = 0; registry: dict[str, dict[str, Any]] = {}; sessions: dict[str, str] = {}

    def target_info(value: Any, label: str) -> dict[str, Any]:
        info = _closed(value, {"targetId", "type", "title", "url", "attached"}, TARGET_INFO_OPTIONAL, label)
        if (not isinstance(info["targetId"], str) or not info["targetId"] or not isinstance(info["type"], str)
                or not info["type"] or not isinstance(info["title"], str) or not isinstance(info["url"], str)
                or type(info["attached"]) is not bool): raise ValueError(label)
        return info

    target, session = _string(receipt["target_id"], "Q3 target"), _string(receipt["session_id"], "Q3 session")

    def merge_target(info: dict[str, Any]) -> None:
        previous = registry.get(info["targetId"])
        if previous is None: raise ValueError("Q3 unknown target update")
        if (any(previous.get(key) != info.get(key) for key in TARGET_INFO_IDENTITY_FIELDS)
                or previous["attached"] is True and info["attached"] is not True
                or info["targetId"] == target and info["url"] != "https://example.com/"):
            raise ValueError("Q3 target identity")
        registry[info["targetId"]] = info

    def consume_target_event(message: dict[str, Any], *, creation: bool) -> None:
        event = _exact(message, {"method", "params"}, "Q3 target event")
        method, params = event["method"], event["params"]
        if method == "Target.targetCreated":
            if not creation: raise ValueError("Q3 late target creation")
            info = target_info(_exact(params, {"targetInfo"}, "Q3 target created params")["targetInfo"], "Q3 target created")
            if info["targetId"] in registry or info["attached"] is not False: raise ValueError("Q3 target creation")
            registry[info["targetId"]] = info
        elif method == "Target.targetInfoChanged":
            info = target_info(_exact(params, {"targetInfo"}, "Q3 target update params")["targetInfo"], "Q3 target update")
            merge_target(info)
        elif method == "Target.attachedToTarget":
            attached = _exact(params, {"sessionId", "targetInfo", "waitingForDebugger"}, "Q3 target attach params")
            info = target_info(attached["targetInfo"], "Q3 target attach")
            attached_session = _string(attached["sessionId"], "Q3 target attach session")
            if attached["waitingForDebugger"] is not False or info["attached"] is not True or info["targetId"] not in registry:
                raise ValueError("Q3 target attach")
            merge_target(info)
            if info["targetId"] in sessions.values() or attached_session in sessions or len(set(sessions.values())) != len(sessions):
                raise ValueError("Q3 target/session reassignment")
            sessions[attached_session] = info["targetId"]
        elif method in {"Target.detachedFromTarget", "Target.targetDestroyed"}:
            raise ValueError("Q3 target authority lost")
        else: raise ValueError("Q3 unknown target event")

    def take_exchange(expected_request: dict[str, Any], expected_response: dict[str, Any] | None,
                      event_handler: Callable[[dict[str, Any]], None] | None = None,
                      expected_result: Any | None = {}) -> dict[str, Any]:
        nonlocal cursor, last_request_id
        if cursor >= len(parsed) or parsed[cursor][1] != "request" or not strict_equal(parsed[cursor][2], expected_request):
            raise ValueError("Q3 transcript request order")
        request = parsed[cursor][2]; request_id = _integer(request.get("id"), "Q3 request id")
        if request_id <= last_request_id: raise ValueError("Q3 request id order")
        last_request_id = request_id; cursor += 1
        while cursor < len(parsed) and parsed[cursor][1] == "event":
            if event_handler is None: raise ValueError("Q3 unexpected interleaved event")
            event_handler(parsed[cursor][2]); cursor += 1
        if cursor >= len(parsed) or parsed[cursor][1] != "response": raise ValueError("Q3 transcript response order")
        response = parsed[cursor][2]; cursor += 1
        if expected_response is not None:
            if not strict_equal(response, expected_response): raise ValueError("Q3 transcript response binding")
        elif (set(response) != {"id", "result"} or response["id"] != request_id
              or expected_result is not None and response["result"] != expected_result):
            raise ValueError("Q3 bootstrap response")
        return response

    def bootstrap_event(message: dict[str, Any]) -> None: consume_target_event(message, creation=True)
    take_exchange({"id": 1, "method": "Target.setDiscoverTargets", "params": {"discover": True}}, None, bootstrap_event)
    take_exchange({"id": 2, "method": "Target.setAutoAttach", "params": {"autoAttach": True, "waitForDebuggerOnStart": False, "flatten": True}}, None, bootstrap_event)
    snapshot_response = take_exchange({"id": 3, "method": "Target.getTargets", "params": {}}, None, bootstrap_event, None)
    snapshot = _exact(snapshot_response["result"], {"targetInfos"}, "Q3 target snapshot")
    if not isinstance(snapshot["targetInfos"], list) or not 1 <= len(snapshot["targetInfos"]) <= 16: raise ValueError("Q3 target snapshot")
    snapshot_infos = [target_info(value, "Q3 target snapshot info") for value in snapshot["targetInfos"]]
    snapshot_by_id = {info["targetId"]: info for info in snapshot_infos}
    if len(snapshot_by_id) != len(snapshot_infos) or not strict_equal(snapshot_by_id, registry): raise ValueError("Q3 target snapshot reconciliation")
    if target not in registry or registry[target]["type"] != "page" or registry[target]["url"] != "https://example.com/": raise ValueError("Q3 bootstrap page target")
    attached_pages = [info for info in registry.values() if info["type"] == "page" and info["attached"] is True]
    auto = registry[target]["attached"] is True
    if not auto or attached_pages != [registry[target]] or sessions.get(session) != target:
        raise ValueError("Q3 automatic page routing")
    if (sessions.get(session) != target or len(set(sessions.values())) != len(sessions)
            or any(info["attached"] is not (info["targetId"] in sessions.values()) for info in registry.values())):
        raise ValueError("Q3 target/session routing")

    def benign_event(message: dict[str, Any], *, settled: bool) -> None:
        method = message.get("method")
        if isinstance(method, str) and method.startswith("Target."):
            consume_target_event(message, creation=False); return
        event = _exact(message, {"method", "params", "sessionId"}, "Q3 page diagnostic")
        if event["sessionId"] != session or not isinstance(event["params"], dict): raise ValueError("Q3 page diagnostic session")
        params = event["params"]
        expected_frame = receipt["readiness"]["navigate"]["response"]["result"]["frameId"]
        if method in {"Page.domContentEventFired", "Page.loadEventFired"}:
            if set(params) != {"timestamp"} or type(params["timestamp"]) not in {int, float} or not math.isfinite(params["timestamp"]): raise ValueError("Q3 page diagnostic timestamp")
        elif method == "Page.frameStartedNavigating" and not settled:
            diagnostic = _exact(params, {"frameId", "url", "loaderId", "navigationType"}, "Q3 initial navigation diagnostic")
            if (diagnostic["frameId"] != target or diagnostic["url"] != "https://example.com/"
                    or not isinstance(diagnostic["loaderId"], str) or not diagnostic["loaderId"]
                    or not isinstance(diagnostic["navigationType"], str) or not diagnostic["navigationType"]): raise ValueError("Q3 initial navigation diagnostic")
        elif method == "Page.frameStoppedLoading":
            allowed_frames = {expected_frame} if settled else {target, expected_frame}
            if set(params) != {"frameId"} or params["frameId"] not in allowed_frames: raise ValueError("Q3 page diagnostic frame")
        elif method == "Page.lifecycleEvent":
            lifecycle = _exact(params, {"frameId", "loaderId", "name", "timestamp"}, "Q3 lifecycle diagnostic")
            names = {"firstMeaningfulPaintCandidate", "firstContentfulPaint", "firstPaint"} if settled else {
                "init", "commit", "DOMContentLoaded", "networkAlmostIdle", "networkIdle",
                "firstMeaningfulPaintCandidate", "firstContentfulPaint", "firstPaint",
            }
            if not settled and lifecycle["name"] == "load" and lifecycle["loaderId"] != receipt["readiness"]["navigate"]["response"]["result"]["loaderId"]:
                names.add("load")
            allowed_frames = {expected_frame} if settled else {target, expected_frame}
            if (lifecycle["frameId"] not in allowed_frames
                    or not isinstance(lifecycle["loaderId"], str) or not lifecycle["loaderId"]
                    or lifecycle["name"] not in names or type(lifecycle["timestamp"]) not in {int, float}
                    or not math.isfinite(lifecycle["timestamp"])): raise ValueError("Q3 lifecycle diagnostic")
        else: raise ValueError("Q3 unexpected page diagnostic")

    take_exchange(receipt["readiness"]["page_enable"]["request"], receipt["readiness"]["page_enable"]["response"], lambda event: benign_event(event, settled=False))
    take_exchange(receipt["readiness"]["lifecycle"]["request"], receipt["readiness"]["lifecycle"]["response"], lambda event: benign_event(event, settled=False))
    pending: list[dict[str, Any]] = []
    def navigation_event(message: dict[str, Any]) -> None:
        pending.append(message)
    take_exchange(receipt["readiness"]["navigate"]["request"], receipt["readiness"]["navigate"]["response"], navigation_event)
    while cursor < len(parsed) and parsed[cursor][1] == "event":
        navigation_event(parsed[cursor][2]); cursor += 1
    commit = receipt["readiness"]["commit"]; load = receipt["readiness"]["load_event"]
    committed = False; loaded = False
    for event in pending:
        method = event.get("method")
        if isinstance(method, str) and method.startswith("Target."):
            consume_target_event(event, creation=False); continue
        page_event = _exact(event, {"method", "params", "sessionId"}, "Q3 navigation event")
        if page_event["sessionId"] != session: raise ValueError("Q3 navigation session")
        if strict_equal(page_event, commit):
            if committed: raise ValueError("Q3 duplicate commit")
            committed = True
        elif strict_equal(page_event, load):
            if not committed or loaded: raise ValueError("Q3 lifecycle load order")
            loaded = True
        elif page_event["method"] == "Page.frameStartedNavigating":
            params = _exact(page_event["params"], {"frameId", "url", "loaderId", "navigationType"}, "Q3 navigation start")
            expected_frame = receipt["readiness"]["navigate"]["response"]["result"]
            if (params["frameId"] != expected_frame["frameId"] or params["loaderId"] != expected_frame["loaderId"]
                    or params["url"] != "https://example.com/" or not isinstance(params["navigationType"], str)): raise ValueError("Q3 navigation start")
        elif page_event["method"] == "Page.frameStartedLoading":
            if page_event["params"] != {"frameId": receipt["readiness"]["navigate"]["response"]["result"]["frameId"]}: raise ValueError("Q3 navigation loading")
        elif page_event["method"] == "Page.frameNavigated":
            navigation = _exact(page_event["params"], {"frame", "type"}, "Q3 prior navigation diagnostic")
            frame = _closed(navigation["frame"], {"id", "loaderId", "url"}, {
                "name", "urlFragment", "domainAndRegistry", "securityOrigin", "securityOriginDetails", "mimeType",
                "unreachableUrl", "adFrameStatus", "secureContextType", "crossOriginIsolatedContextType", "gatedAPIFeatures",
            }, "Q3 prior navigated frame")
            expected = receipt["readiness"]["navigate"]["response"]["result"]
            if (navigation["type"] != "Navigation" or frame["id"] != expected["frameId"]
                    or frame["url"] != "https://example.com/" or not isinstance(frame["loaderId"], str)
                    or not frame["loaderId"] or frame["loaderId"] == expected["loaderId"]):
                raise ValueError("Q3 prior navigation diagnostic")
        elif page_event["method"] == "Page.lifecycleEvent" and isinstance(page_event.get("params"), dict) and page_event["params"].get("name") == "load":
            lifecycle = _exact(page_event["params"], {"frameId", "loaderId", "name", "timestamp"}, "Q3 stale lifecycle diagnostic")
            expected = receipt["readiness"]["navigate"]["response"]["result"]
            if (committed or lifecycle["frameId"] != expected["frameId"] or lifecycle["name"] != "load"
                    or lifecycle["loaderId"] == expected["loaderId"] or not isinstance(lifecycle["loaderId"], str)
                    or not lifecycle["loaderId"] or type(lifecycle["timestamp"]) not in {int, float}
                    or not math.isfinite(lifecycle["timestamp"])): raise ValueError("Q3 stale lifecycle diagnostic")
        else:
            benign_event(page_event, settled=False)
    if not committed or not loaded: raise ValueError("Q3 transcript settlement")
    take_exchange(receipt["evaluation"]["request"], receipt["evaluation"]["response"], lambda event: benign_event(event, settled=True))
    take_exchange(receipt["browser_close"]["request"], receipt["browser_close"]["response"], lambda event: benign_event(event, settled=True))
    if cursor != len(parsed): raise ValueError("Q3 extra transcript authority")


def _q3_frame_commit(event: Any, frame_id: str, loader_id: str) -> bool:
    params = event.get("params") if isinstance(event, dict) else None
    frame = params.get("frame") if isinstance(params, dict) else None
    return (isinstance(frame, dict) and params.get("type") == "Navigation" and frame.get("id") == frame_id
            and frame.get("loaderId") == loader_id and frame.get("url") == "https://example.com/")


def _q3_lifecycle_load(event: Any, frame_id: str, loader_id: str) -> bool:
    params = event.get("params") if isinstance(event, dict) else None
    return (isinstance(params, dict) and set(params) == {"frameId", "loaderId", "name", "timestamp"}
            and params.get("frameId") == frame_id and params.get("loaderId") == loader_id and params.get("name") == "load"
            and type(params.get("timestamp")) in {int, float} and math.isfinite(params["timestamp"]))


def derive_q3(receipts: Any, teardown: Any, transcripts: Any = None) -> dict[str, Any]:
    if not isinstance(receipts, list) or len(receipts) != 3 or not isinstance(transcripts, list) or len(transcripts) != 3: raise ValueError("Q3 receipt set")
    labels = ["A1", "A2", "B1"]; values: list[str | None] = []; profiles: list[str] = []; raw_dirs: list[str] = []; pids: list[int] = []; ports: list[int] = []; states: list[str] = []; resources: dict[str, set[int | str]] = {key: set() for key in ("pid", "pgid", "browser_port", "fixture_port", "raw_dir", "fixture_state_ref", "target", "session")}; launch_times: list[tuple[datetime, datetime, datetime, datetime]] = []
    for index, receipt in enumerate(receipts):
        keys = {"schema", "launch", "started_at", "finished_at", "profile_path", "raw_dir", "fixture_state_ref", "browser_pid", "browser_process_group", "browser_port", "fixture_pid", "fixture_process_group", "fixture_port", "target_id", "session_id", "transcript_ref", "transcript_sha256", "transcript_count", "transcript_first_index", "transcript_last_index", "readiness", "evaluation", "browser_close", "natural_exit", "browser_exited_at", "cleanup_finished_at", "browser_process_absent", "browser_group_absent", "fixture_process_absent", "fixture_group_absent", "browser_listener_absent", "fixture_listener_absent"}
        row = _exact(receipt, keys, "Q3 receipt")
        if row["schema"] != "dunton-helium-u1-q3-launch/v1" or row["launch"] != labels[index]: raise ValueError("Q3 launch order")
        lifecycle_keys = {"started_at", "finished_at", "browser_exited_at", "cleanup_finished_at", "profile_path", "raw_dir", "browser_pid", "browser_process_group", "browser_port", "fixture_pid", "fixture_process_group", "fixture_port", "natural_exit", "browser_process_absent", "browser_group_absent", "fixture_process_absent", "fixture_group_absent", "browser_listener_absent", "fixture_listener_absent"}
        lifecycle = {key: row[key] for key in lifecycle_keys}; lifecycle.update({"profile_removed": True, "fixture_state_removed": True}); _lifecycle(lifecycle, "Q3 lifecycle")
        ordered = tuple(_time(row[key], "Q3 lifecycle") for key in ("started_at", "browser_exited_at", "cleanup_finished_at", "finished_at"))
        if not ordered[0] < ordered[1] < ordered[2] <= ordered[3]: raise ValueError("Q3 launch chronology")
        launch_times.append(ordered)
        target, session = _string(row["target_id"], "Q3 target"), _string(row["session_id"], "Q3 session")
        transcript_ref = _string(row["transcript_ref"], "Q3 transcript", absolute=True); _sha(row["transcript_sha256"], "Q3 transcript")
        if transcript_ref != str(Path(row["raw_dir"]) / "cdp.jsonl"): raise ValueError("Q3 transcript path")
        _q3_transcript(row, transcripts[index])
        _q3_readiness(row["readiness"], session)
        evaluation = _exact(row["evaluation"], {"request", "response"}, "Q3 evaluation")
        request = _exact(evaluation["request"], {"id", "method", "params", "sessionId"}, "Q3 evaluate request")
        response = _exact(evaluation["response"], {"id", "result", "sessionId"}, "Q3 evaluate response")
        expression = "localStorage.setItem('u1-profile','A'); localStorage.getItem('u1-profile')" if index == 0 else "localStorage.getItem('u1-profile')"
        if request != {"id": request["id"], "method": "Runtime.evaluate", "params": {"expression": expression, "returnByValue": True, "awaitPromise": True}, "sessionId": session} or response["id"] != request["id"] or response["sessionId"] != session: raise ValueError("Q3 evaluation routing")
        _integer(request["id"], "Q3 evaluate id")
        value = decode_q3_result_container(response["result"], "A" if index < 2 else None)
        close = _exact(row["browser_close"], {"request", "response"}, "Q3 close")
        close_request = _exact(close["request"], {"id", "method", "params"}, "Q3 close request"); close_response = _exact(close["response"], {"id", "result"}, "Q3 close response")
        if close_request["method"] != "Browser.close" or close_request["params"] != {} or close_response != {"id": close_request["id"], "result": {}}: raise ValueError("Q3 close")
        _integer(close_request["id"], "Q3 close id")
        profiles.append(row["profile_path"]); raw_dirs.append(row["raw_dir"]); values.append(value); pids.append(row["browser_pid"]); ports.append(row["browser_port"]); states.append(_string(row["fixture_state_ref"], "Q3 state", absolute=True))
        for kind, resource in (("pid", row["browser_pid"]), ("pgid", row["browser_process_group"]), ("browser_port", row["browser_port"]), ("pid", row["fixture_pid"]), ("pgid", row["fixture_process_group"]), ("fixture_port", row["fixture_port"]), ("raw_dir", row["raw_dir"]), ("fixture_state_ref", row["fixture_state_ref"]), ("target", target), ("session", session)):
            if resource in resources[kind]: raise ValueError(f"Q3 reused {kind}")
            resources[kind].add(resource)
    if profiles[0] != profiles[1] or profiles[2] == profiles[0] or len(set(raw_dirs)) != 3 or set(raw_dirs) & set(profiles) or [Path(path).name for path in raw_dirs] != ["launch-a1", "launch-a2", "launch-b1"] or len({Path(path).parent for path in raw_dirs}) != 1: raise ValueError("Q3 profiles and raw directories")
    teardown_row = _exact(teardown, {"schema", "started_at", "finished_at", "launches", "profiles_removed", "fixture_states_removed"}, "Q3 teardown")
    started, finished = _time(teardown_row["started_at"], "Q3 teardown start"), _time(teardown_row["finished_at"], "Q3 teardown finish")
    if teardown_row["schema"] != "dunton-helium-u1-q3-teardown/v1" or started > finished: raise ValueError("Q3 teardown")
    if not (launch_times[0][2] < launch_times[1][0] and launch_times[1][2] < launch_times[2][0]
            and launch_times[2][2] < started <= finished): raise ValueError("Q3 launch chronology")
    if any(not isinstance(values, list) or len(values) != 3 or any(type(value) is not bool or value is not True for value in values) for values in (teardown_row["profiles_removed"], teardown_row["fixture_states_removed"])): raise ValueError("Q3 teardown removal")
    expected_launches = [{key: receipt[key] for key in ("launch", "profile_path", "raw_dir", "fixture_state_ref", "browser_pid", "browser_process_group", "browser_port", "fixture_pid", "fixture_process_group", "fixture_port")} for receipt in receipts]
    if not strict_equal(teardown_row["launches"], expected_launches) or started < max(_time(receipt["cleanup_finished_at"], "Q3 cleanup") for receipt in receipts): raise ValueError("Q3 teardown binding")
    teardown_facts = [profile and state for profile, state in zip(teardown_row["profiles_removed"], teardown_row["fixture_states_removed"], strict=True)]
    return {"profile_a_path": profiles[0], "profile_b_path": profiles[2], "a_launch_1_write": values[0], "a_launch_2_read": values[1], "b_launch_read": values[2], "process_ids": pids, "ports": ports, "fixture_state_refs": states, "teardown_facts": teardown_facts}


def _sha(value: Any, label: str) -> str:
    text = _string(value, label)
    if re.fullmatch(r"[0-9a-f]{64}", text) is None: raise ValueError(label)
    return text


def _task4_transcript(transcript: Any, target_id: Any, session_id: Any) -> tuple[list[dict[str, Any]], list[str]]:
    target, session = _string(target_id, "primary target"), _string(session_id, "primary session")
    if not isinstance(transcript, list) or not transcript or len(transcript) > MAX_RECORDS: raise ValueError("Task4 transcript")
    parsed = [_record(record, index) for index, record in enumerate(transcript)]
    if [row[0] for row in parsed] != sorted(row[0] for row in parsed): raise ValueError("Task4 transcript chronology")
    global_methods = {"Target.setDiscoverTargets", "Target.setAutoAttach", "Target.getTargets", "Target.attachToTarget", "Browser.setDownloadBehavior", "Browser.close"}
    global_events = {"Target.targetCreated", "Target.targetInfoChanged", "Target.attachedToTarget", "Browser.downloadWillBegin", "Browser.downloadProgress"}
    requests: dict[int, dict[str, Any]] = {}; responses: set[int] = set(); methods: list[str] = []; attached = False
    for _at, kind, message in parsed:
        if kind == "request":
            request_id = _integer(message.get("id"), "Task4 request id")
            if request_id in requests or not isinstance(message.get("method"), str) or not isinstance(message.get("params"), dict): raise ValueError("Task4 request")
            if (message["method"] in global_methods and "sessionId" in message) or (message["method"] not in global_methods and message.get("sessionId") != session): raise ValueError("Task4 request session")
            requests[request_id] = message; methods.append(message["method"])
        elif kind == "response":
            request_id = _integer(message.get("id"), "Task4 response id"); request = requests.get(request_id)
            if request is None or request_id in responses or "error" in message or not isinstance(message.get("result"), dict): raise ValueError("Task4 response")
            responses.add(request_id)
            if message.get("sessionId") != request.get("sessionId") and ("sessionId" in message or "sessionId" in request): raise ValueError("Task4 response session")
            if request["method"] == "Target.attachToTarget" and request["params"].get("targetId") == target and message["result"].get("sessionId") == session: attached = True
        elif (message.get("method") in global_events and "sessionId" in message) or (message.get("method") not in global_events and message.get("sessionId") != session): raise ValueError("Task4 event session")
    if not attached or responses != set(requests): raise ValueError("Task4 primary binding")
    return [row[2] for row in parsed], methods


def derive_q5(receipt: Any, transcript: Any) -> dict[str, Any]:
    row = _exact(receipt, {"schema", "anchor", "content_disposition", "events", "presentation", "file", "removed", "teardown", "transcript_ref", "transcript_sha256", "primary_target_id", "primary_session_id"}, "Q5 receipt")
    anchor = _exact(row["anchor"], {"action", "href", "download", "selector", "observed_at"}, "Q5 anchor")
    messages, _ = _task4_transcript(transcript, row["primary_target_id"], row["primary_session_id"])
    events = row["events"]
    if row["schema"] != "dunton-helium-u1-download/v1" or anchor["action"] != "native-accessibility-click" or anchor["href"] != "/download.txt" or anchor["download"] != "u1-download.txt" or anchor["selector"] != "AXLink:download": raise ValueError("Q5 anchor")
    _time(anchor["observed_at"], "Q5 anchor time")
    if row["content_disposition"] != 'attachment; filename="u1-download.txt"' or not isinstance(events, list) or len(events) < 2: raise ValueError("Q5 events")
    begin = _exact(events[0], {"method", "guid", "url", "suggestedFilename"}, "Q5 begin")
    progress_rows = [_exact(event, {"method", "guid", "state"}, "Q5 progress") for event in events[1:]]
    download_url = urlsplit(begin["url"])
    if download_url.scheme != "http" or download_url.hostname not in {"localhost", "127.0.0.1"} or download_url.path != "/download.txt" or download_url.username is not None or download_url.password is not None: raise ValueError("Q5 event URL")
    if (begin["method"] != "Browser.downloadWillBegin" or begin["suggestedFilename"] != "u1-download.txt"
            or any(progress["method"] != "Browser.downloadProgress" or progress["guid"] != begin["guid"] for progress in progress_rows)
            or any(progress["state"] != "inProgress" for progress in progress_rows[:-1])
            or progress_rows[-1]["state"] != "completed"):
        raise ValueError("Q5 event order")
    behavior = [message for message in messages if message.get("method") == "Browser.setDownloadBehavior"]
    if len(behavior) != 1:
        raise ValueError("Q5 download behavior")
    behavior_params = _exact(behavior[0]["params"], {"behavior", "downloadPath", "eventsEnabled"}, "Q5 download behavior")
    if behavior_params["behavior"] != "allow" or behavior_params["eventsEnabled"] is not True or not Path(_string(behavior_params["downloadPath"], "Q5 download path", absolute=True)).is_absolute():
        raise ValueError("Q5 download behavior")
    raw_events = [{"method": message["method"], **message["params"]} for message in messages if message.get("method") in {"Browser.downloadWillBegin", "Browser.downloadProgress"}]
    if raw_events != events: raise ValueError("Q5 raw events")
    presentation = _exact(row["presentation"], {"authority", "selector", "observed_at", "screenshot_ref", "screenshot_sha256"}, "Q5 presentation"); file = _exact(row["file"], {"name", "bytes", "sha256"}, "Q5 file")
    event_times = [_time(record.get("at"), "Q5 transcript event") for record in transcript if isinstance(record, dict) and isinstance(record.get("message"), dict) and record["message"].get("method") in {"Browser.downloadWillBegin", "Browser.downloadProgress"}]
    if presentation["authority"] != "native-accessibility-inspected" or presentation["selector"] != "AXDownload:u1-download.txt" or len(event_times) != len(events) or not _time(anchor["observed_at"], "Q5 anchor") < event_times[0] <= event_times[-1] < _time(presentation["observed_at"], "Q5 presentation"): raise ValueError("Q5 presentation authority")
    _string(presentation["screenshot_ref"], "Q5 screenshot", absolute=True); _sha(presentation["screenshot_sha256"], "Q5 screenshot digest")
    if file["name"] != "u1-download.txt" or _integer(file["bytes"], "Q5 bytes") != 30 or row["removed"] is not True or row["teardown"] is not True: raise ValueError("Q5 result")
    download_digest = _sha(file["sha256"], "Q5 digest")
    if download_digest != "d0f57b1b6eaa0137e96b3957ca1177b612412c2bc1abf3134d31c061af254691": raise ValueError("Q5 fixture digest")
    return {"transcript_ref": _string(row["transcript_ref"], "Q5 transcript", absolute=True), "transcript_sha256": _sha(row["transcript_sha256"], "Q5 transcript digest"), "primary_target_id": _string(row["primary_target_id"], "Q5 target"), "primary_session_id": _string(row["primary_session_id"], "Q5 session"), "fixture_name": "u1-download.txt", "download_name": file["name"], "fixture_bytes": 30, "output_bytes": file["bytes"], "fixture_sha256": download_digest, "output_sha256": download_digest, "browser_events": [event["method"] for event in events], "browser_completed": True, "browser_presented": True, "presentation_screenshot_ref": presentation["screenshot_ref"], "download_removed": True, "teardown_facts": True}


def derive_q6(receipt: Any, ffprobe: Any, transcript: Any) -> dict[str, Any]:
    row = _exact(receipt, {"schema", "fixture_sha256", "served_media_sha256", "ffprobe_ref", "ffprobe_sha256", "evaluations", "ended_event", "decoder_error_count", "teardown", "transcript_ref", "transcript_sha256", "primary_target_id", "primary_session_id"}, "Q6 receipt")
    messages, _ = _task4_transcript(transcript, row["primary_target_id"], row["primary_session_id"])
    expressions = ["(async () => { const video=document.querySelector('#media'); await video.play(); return true; })()", "(() => { const video=document.querySelector('#media'); video.pause(); return true; })()", "(async () => { const video=document.querySelector('#media'); await video.play(); return true; })()"]
    evaluations = row["evaluations"]
    if row["schema"] != "dunton-helium-u1-media/v1" or row["fixture_sha256"] != row["served_media_sha256"] or not isinstance(evaluations, list) or len(evaluations) != 3: raise ValueError("Q6 evaluations")
    for index, value in enumerate(evaluations):
        item = _exact(value, {"expression", "result"}, "Q6 evaluation")
        if item["expression"] != expressions[index] or item["result"] is not True: raise ValueError("Q6 evaluation order")
    requests = {message["id"]: message for message in messages if message.get("method") == "Runtime.evaluate"}
    remote = {message["id"]: message["result"].get("result") for message in messages if message.get("id") in requests and isinstance(message.get("result"), dict)}
    transcript_expressions = [message["params"].get("expression") for message in requests.values()]
    ordered = [requests[request_id]["params"].get("expression") for request_id in requests]
    action_results = [remote.get(request_id) for request_id in requests if requests[request_id]["params"].get("expression") in expressions]
    listener_expression = "(() => { const media=document.querySelector('#media'); media.addEventListener('ended',()=>u1MediaEnded('ended'),{once:true}); return true; })()"
    binding = [message for message in messages if message.get("method") == "Runtime.addBinding"]
    if len(binding) != 1 or binding[0] != {"id": binding[0]["id"], "method": "Runtime.addBinding", "params": {"name": "u1MediaEnded"}, "sessionId": row["primary_session_id"]}: raise ValueError("Q6 binding")
    request_order = [message.get("method") for message in messages if isinstance(message.get("id"), int) and "method" in message]
    action_ids = [request_id for request_id in requests if requests[request_id]["params"].get("expression") in expressions]
    action_pairs = []
    for request_id in action_ids:
        request = requests[request_id]; response = next((message for message in messages if message.get("id") == request_id and "method" not in message), None)
        if request["params"] != {"expression": request["params"]["expression"], "returnByValue": True, "awaitPromise": True} or response is None or response["result"] != {"result": {"type": "boolean", "value": True}}: raise ValueError("Q6 awaited result")
        action_pairs.append((request, response))
    positions = {id(message): index for index, message in enumerate(messages)}
    if any(positions[id(response)] >= positions[id(action_pairs[index + 1][0])] for index, (_request, response) in enumerate(action_pairs[:-1])): raise ValueError("Q6 action chronology")
    listener_id = next(request_id for request_id in requests if requests[request_id]["params"].get("expression") == listener_expression)
    listener_response = next(message for message in messages if message.get("id") == listener_id and "method" not in message)
    binding_response = next(message for message in messages if message.get("id") == binding[0]["id"] and "method" not in message)
    if requests[listener_id]["params"] != {"expression": listener_expression, "returnByValue": True} or listener_response["result"] != {"result": {"type": "boolean", "value": True}} or positions[id(binding_response)] >= positions[id(requests[listener_id])]: raise ValueError("Q6 listener chronology")
    if not binding or request_order.index("Runtime.addBinding") >= request_order.index("Runtime.evaluate") or listener_expression not in ordered or ordered.index(listener_expression) >= ordered.index(expressions[0]) or [value for value in ordered if value in expressions] != expressions or action_results != [{"type": "boolean", "value": True}] * 3: raise ValueError("Q6 raw playback")
    ended_events = [message for message in messages if message.get("method") == "Runtime.bindingCalled" and message.get("params", {}).get("name") == "u1MediaEnded" and message.get("params", {}).get("payload") == "ended"]
    if len(ended_events) != 1 or positions[id(action_pairs[-1][1])] >= positions[id(ended_events[0])]: raise ValueError("Q6 ended event")
    digest_ids = [request_id for request_id in requests if requests[request_id]["params"].get("expression", "").startswith("fetch('/media.webm'")]
    if len(digest_ids) != 1: raise ValueError("Q6 served digest")
    digest_request = requests[digest_ids[0]]; digest_response = next(message for message in messages if message.get("id") == digest_ids[0] and "method" not in message)
    if digest_request["params"] != {"expression": digest_request["params"]["expression"], "returnByValue": True, "awaitPromise": True} or digest_response["result"] != {"result": {"type": "string", "value": row["served_media_sha256"]}} or positions[id(ended_events[0])] >= positions[id(digest_request)]: raise ValueError("Q6 served digest")
    if row["ended_event"] is not True or row["decoder_error_count"] != 0 or type(row["decoder_error_count"]) is not int or row["teardown"] is not True: raise ValueError("Q6 result")
    probe = _exact(ffprobe, {"streams"}, "Q6 ffprobe"); streams = probe["streams"]
    if not isinstance(streams, list): raise ValueError("Q6 streams")
    projected = [{"codec_name": item.get("codec_name"), "codec_type": item.get("codec_type")} for item in streams if isinstance(item, dict)]
    video = [item for item in projected if item == {"codec_name": "vp9", "codec_type": "video"}]; audio = [item for item in projected if item == {"codec_name": "opus", "codec_type": "audio"}]
    if len(video) != 1 or len(audio) != 1: raise ValueError("Q6 codecs")
    return {"transcript_ref": _string(row["transcript_ref"], "Q6 transcript", absolute=True), "transcript_sha256": _sha(row["transcript_sha256"], "Q6 transcript digest"), "primary_target_id": _string(row["primary_target_id"], "Q6 target"), "primary_session_id": _string(row["primary_session_id"], "Q6 session"), "fixture_sha256": _sha(row["fixture_sha256"], "Q6 fixture digest"), "served_media_sha256": _sha(row["served_media_sha256"], "Q6 served digest"), "ffprobe_ref": _string(row["ffprobe_ref"], "Q6 ffprobe ref", absolute=True), "ffprobe_sha256": _sha(row["ffprobe_sha256"], "Q6 ffprobe digest"), "video_codec": video[0], "audio_codec": audio[0], "events": ["play", "pause", "play", "ended"], "evaluation_results": [True, True, True], "decoder_error_count": 0, "teardown_facts": True}


def derive_q7(receipt: Any, transcript: Any) -> dict[str, Any]:
    row = _exact(receipt, {"schema", "trusted", "openssl_command", "invalid", "launch_flags", "cdp_methods", "private_key_predelete_sha256", "private_key_absent", "trust_store_mutated", "teardown", "transcript_ref", "transcript_sha256", "primary_target_id", "primary_session_id", "launch_argv"}, "Q7 receipt")
    messages, executed_methods = _task4_transcript(transcript, row["primary_target_id"], row["primary_session_id"])
    trusted = _exact(row["trusted"], {"initial_url", "final_url", "title", "security_state", "launch_monotonic", "ready_monotonic", "netlog_classification", "netlog_ref", "netlog_sha256"}, "Q7 trusted")
    invalid = _exact(row["invalid"], {"url", "certificate_error", "security_state", "page_identity", "interstitial_screenshot_ref", "interstitial_screenshot_sha256", "witness_ref", "witness_sha256", "handler_request_count"}, "Q7 invalid")
    invalid_identity = _exact(invalid["page_identity"], {"title", "url", "body"}, "Q7 interstitial identity")
    if invalid_identity["url"] != invalid["url"] or not all(isinstance(invalid_identity[field], str) and invalid_identity[field] for field in ("title", "body")): raise ValueError("Q7 interstitial identity")
    requests = {message["id"]: message for message in messages if "method" in message and isinstance(message.get("id"), int)}
    responses = {message["id"]: message for message in messages if "method" not in message and isinstance(message.get("id"), int)}
    navigations = [(request_id, request, responses.get(request_id)) for request_id, request in requests.items() if request["method"] == "Page.navigate"]
    if len(navigations) != 1 or navigations[0][2] is None: raise ValueError("Q7 navigation transcript")
    invalid_nav = navigations[0]
    invalid_result = invalid_nav[2]["result"]
    if invalid_nav[1]["params"] != {"url": invalid["url"]} or not isinstance(invalid_result.get("frameId"), str) or invalid_result.get("errorText") != "net::ERR_CERT_AUTHORITY_INVALID": raise ValueError("Q7 invalid navigation")
    trusted_expression = "({title:document.title,url:location.href})"; interstitial_expression = "({title:document.title,url:location.href,body:document.body.innerText})"
    evaluations = [(request_id, request, responses.get(request_id)) for request_id, request in requests.items() if request["method"] == "Runtime.evaluate"]
    identity_rows: dict[str, list[tuple[dict[str, Any], dict[str, Any]]]] = {trusted_expression: [], interstitial_expression: []}
    if len(evaluations) < 2: raise ValueError("Q7 identity transcript")
    for request_id, request, response in evaluations:
        expression = request["params"].get("expression")
        if request["params"] != {"expression": expression, "returnByValue": True} or expression not in identity_rows or response is None: raise ValueError("Q7 identity request")
        remote = response["result"].get("result")
        if not isinstance(remote, dict) or remote.get("type") != "object" or not isinstance(remote.get("value"), dict): raise ValueError("Q7 identity result")
        identity_rows[expression].append((request, remote["value"]))
    trusted_rows, interstitial_rows = identity_rows[trusted_expression], identity_rows[interstitial_expression]
    if (not trusted_rows or len(interstitial_rows) != 1
            or trusted_rows[-1][1] != {"title": trusted["title"], "url": trusted["final_url"]}
            or any(value == trusted_rows[-1][1] for _request, value in trusted_rows[:-1])
            or interstitial_rows[0][1] != invalid_identity): raise ValueError("Q7 identity transcript")
    certificate_events = [message for message in messages if message.get("method") == "Security.certificateError"]
    expected_certificate = {"eventId": certificate_events[0].get("params", {}).get("eventId") if certificate_events else None, "errorType": "net::ERR_CERT_AUTHORITY_INVALID", "requestURL": invalid["url"]}
    if len(certificate_events) != 1 or certificate_events[0].get("params") != expected_certificate or type(expected_certificate["eventId"]) is not int: raise ValueError("Q7 certificate event")
    positions = {id(message): index for index, message in enumerate(messages)}
    chronology = [trusted_rows[-1][0], invalid_nav[1], certificate_events[0], interstitial_rows[0][0]]
    if None in chronology or [positions[id(message)] for message in chronology] != sorted(positions[id(message)] for message in chronology): raise ValueError("Q7 transcript chronology")
    if row["schema"] != "dunton-helium-u1-tls/v1" or trusted["initial_url"] != trusted["final_url"] or trusted["final_url"] != "https://example.com/" or not trusted["title"] or trusted["security_state"] != "secure" or trusted["netlog_classification"] != "iana-test-site" or type(trusted["launch_monotonic"]) not in {int, float} or type(trusted["ready_monotonic"]) not in {int, float} or trusted["launch_monotonic"] >= trusted["ready_monotonic"]: raise ValueError("Q7 trusted")
    _string(trusted["netlog_ref"], "Q7 netlog ref", absolute=True); _sha(trusted["netlog_sha256"], "Q7 netlog digest")
    command = row["openssl_command"]
    if not isinstance(command, list) or command[:9] != ["/usr/bin/openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-keyout"] or command[-6:] != ["-out", command[-5], "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1"]: raise ValueError("Q7 openssl")
    parsed = urlsplit(invalid["url"])
    if parsed.scheme != "https" or parsed.hostname not in {"localhost", "127.0.0.1"} or invalid["certificate_error"] is not True or invalid["security_state"] != "certificate-interstitial" or invalid["handler_request_count"] != 0 or type(invalid["handler_request_count"]) is not int: raise ValueError("Q7 invalid")
    allowed = {"Security.enable", "Page.enable", "Page.navigate", "Page.captureScreenshot", "Runtime.evaluate", "Browser.close"}
    bootstrap = {"Target.setDiscoverTargets", "Target.setAutoAttach", "Target.getTargets", "Target.attachToTarget"}
    actual = sorted(set(executed_methods) - bootstrap)
    if not isinstance(row["cdp_methods"], list) or not row["cdp_methods"] or sorted(row["cdp_methods"]) != actual or not set(actual).issubset(allowed): raise ValueError("Q7 method set")
    if (not isinstance(row["launch_argv"], list) or not row["launch_argv"]
            or row["launch_argv"] != [str(value) for value in row["launch_argv"]]
            or row["launch_argv"][-1] != "https://example.com/"):
        raise ValueError("Q7 launch argv")
    flags = [value for value in row["launch_argv"][1:] if value.startswith("--")]
    if row["launch_flags"] != flags or any(value == "--allow-insecure-localhost" or value.startswith("--ignore-certificate-errors") for value in flags): raise ValueError("Q7 bypass")
    for field in ("interstitial_screenshot_ref", "witness_ref"): _string(invalid[field], "Q7 ref", absolute=True)
    for field in ("interstitial_screenshot_sha256", "witness_sha256"): _sha(invalid[field], "Q7 digest")
    if row["private_key_absent"] is not True or row["trust_store_mutated"] is not False or row["teardown"] is not True: raise ValueError("Q7 teardown")
    return {"transcript_ref": _string(row["transcript_ref"], "Q7 transcript", absolute=True), "transcript_sha256": _sha(row["transcript_sha256"], "Q7 transcript digest"), "primary_target_id": _string(row["primary_target_id"], "Q7 target"), "primary_session_id": _string(row["primary_session_id"], "Q7 session"), "launch_argv": row["launch_argv"], "trusted_initial_url": trusted["initial_url"], "trusted_final_url": trusted["final_url"], "trusted_title": trusted["title"], "trusted_security_state": trusted["security_state"], "trusted_launch_monotonic": trusted["launch_monotonic"], "trusted_ready_monotonic": trusted["ready_monotonic"], "netlog_classification": trusted["netlog_classification"], "invalid_url": invalid["url"], "certificate_error": True, "invalid_security_state": invalid["security_state"], "interstitial_screenshot_ref": invalid["interstitial_screenshot_ref"], "interstitial_witness_ref": invalid["witness_ref"], "fixture_http_request_count": 0, "launch_flags": row["launch_flags"], "cdp_methods": row["cdp_methods"], "private_key_predelete_sha256": _sha(row["private_key_predelete_sha256"], "Q7 key digest"), "private_key_absent": True, "trust_store_mutated": False, "teardown_facts": True}


Q9_COMPONENT_ID = "blockjmkbacgjkknlgpkjjiijinjdanf"
Q9_FILTER_LINES = ["||127.0.0.1/blocked.js$script", "@@||127.0.0.1/allowed.js$script"]
Q9_PHASES = ("enabled-1", "disabled", "enabled-2")
Q9_ENABLED = {"blocked_request": False, "blocked_execution": False,
              "allowed_request": True, "allowed_execution": True}
Q9_DISABLED = {key: True for key in Q9_ENABLED}
NATIVE_INVOCATION_KEYS = {"argv", "script_sha256", "stdout", "result", "started_at",
                          "finished_at", "started_monotonic", "finished_monotonic"}
NATIVE_STEP_KEYS = {"sequence", "action", "selector", "observed_role", "observed_title",
                    "observed_subrole", "observed_description", "observed_value", "observed_visible", "observed_focused",
                    "observed_keystroke", "observed_action", "started_at", "finished_at",
                    "started_monotonic", "finished_monotonic", "osascript",
                    "before_screenshot_ref", "before_screenshot_sha256",
                    "after_screenshot_ref", "after_screenshot_sha256"}


def native_bounded_ax_prelude() -> str:
    return ('on boundedElements(rootItems, maximumDepth, maximumNodes)\nset collected to {}\nset frontier to rootItems\n'
            'repeat with currentDepth from 0 to maximumDepth\nset followingFrontier to {}\nrepeat with candidateRef in frontier\nset candidate to contents of candidateRef\n'
            'if (count of collected) is greater than or equal to maximumNodes then error "AX node limit"\nset end of collected to candidate\ntry\n'
            'tell application "System Events" to set childItems to UI elements of candidate\nrepeat with childRef in childItems\nset end of followingFrontier to contents of childRef\nend repeat\nend try\n'
            'end repeat\nset frontier to followingFrontier\nif (count of frontier) is 0 then exit repeat\nend repeat\nreturn collected\nend boundedElements\n')


def native_omnibox_script(value: str, *, submit: bool = True) -> str:
    escaped = value.replace("\\", "\\\\").replace('"', '\\"')
    return ('tell application "Helium" to activate\ntell application "System Events" to tell process "Helium"\nkeystroke "l" using command down\n'
            f'keystroke "{escaped}"\nrepeat with attempt from 1 to 40\ntry\nset candidate to value of attribute "AXFocusedUIElement"\nset observedRole to value of attribute "AXRole" of candidate\n'
            'set observedSubrole to value of attribute "AXSubrole" of candidate\nset observedTitle to value of attribute "AXTitle" of candidate\nset observedVisible to value of attribute "AXVisible" of candidate\n'
            'set observedFocused to value of attribute "AXFocused" of candidate\nset observedValue to value of attribute "AXValue" of candidate\nset observedDescription to value of attribute "AXDescription" of candidate\n'
            f'if observedValue is not "{escaped}" then error "focused value mismatch"\nif observedVisible is not true then error "focused control hidden"\nif observedFocused is not true then error "focused control mismatch"\n'
            'if observedRole is not "AXTextField" and observedRole is not "AXComboBox" then error "focused role mismatch"\n'
            + ('key code 36\n' if submit else '') +
            'return observedRole & tab & observedSubrole & tab & observedTitle & tab & observedDescription & tab & observedValue & tab & observedVisible & tab & observedFocused & tab & "Command-L" & tab & "AXKeystroke"\n'
            'on error\ndelay 0.1\nend try\nend repeat\nerror "focused control timeout"\nend tell')


def native_named_script(label: str, *, contains: bool = False, action: str = "AXPress") -> str:
    escaped = label.replace("\\", "\\\\").replace('"', '\\"')
    comparison = f'observedTitle contains "{escaped}" or observedDescription contains "{escaped}"' if contains else f'observedTitle is "{escaped}" or observedDescription is "{escaped}"'
    press = f'perform action "{action}" of candidate\n' if action != "AXObserve" else ""
    return (native_bounded_ax_prelude() + 'tell application "System Events" to tell process "Helium"\nrepeat with attempt from 1 to 40\nset matches to {}\nset hierarchy to my boundedElements(windows, 12, 512)\n'
            'repeat with candidate in hierarchy\ntry\nset observedTitle to value of attribute "AXTitle" of candidate\nset observedDescription to value of attribute "AXDescription" of candidate\n'
            f'if value of attribute "AXRole" of candidate is "AXButton" and value of attribute "AXVisible" of candidate is true and ({comparison}) then set end of matches to candidate\nend try\nend repeat\n'
            'if (count of matches) is 1 then\nset candidate to item 1 of matches\nset observedRole to value of attribute "AXRole" of candidate\nset observedTitle to value of attribute "AXTitle" of candidate\nset observedDescription to value of attribute "AXDescription" of candidate\n'
            + press + f'return observedRole & tab & observedTitle & tab & observedDescription & tab & "" & tab & "{action}"\n'
            f'else if (count of matches) is greater than 1 then\nerror "ambiguous {escaped}"\nend if\ndelay 0.1\nend repeat\nerror "timeout {escaped}"\nend tell')


def native_q9_editor_script(value: str) -> str:
    parts = [part.replace("\\", "\\\\").replace('"', '\\"') for part in value.split("\n")]
    expression = ' & linefeed & '.join(f'"{part}"' for part in parts)
    return (native_bounded_ax_prelude() + 'tell application "System Events" to tell process "Helium"\nrepeat with attempt from 1 to 40\nset matches to {}\nset hierarchy to my boundedElements(windows, 12, 512)\n'
            'repeat with candidate in hierarchy\ntry\nset candidateTitle to value of attribute "AXTitle" of candidate\nset candidateDescription to value of attribute "AXDescription" of candidate\n'
            'if value of attribute "AXRole" of candidate is "AXTextArea" and value of attribute "AXVisible" of candidate is true and (candidateTitle is "My filters" or candidateDescription is "My filters") then set end of matches to candidate\nend try\nend repeat\n'
            f'if (count of matches) is 1 then\nset candidate to item 1 of matches\nset desiredValue to {expression}\nset value of attribute "AXValue" of candidate to desiredValue\n'
            'if value of attribute "AXValue" of candidate is not desiredValue then error "My filters value mismatch"\nreturn (value of attribute "AXRole" of candidate) & tab & "My filters" & tab & "My filters" & tab & desiredValue & tab & "" & tab & "AXKeystroke"\n'
            'else if (count of matches) is greater than 1 then\nerror "ambiguous My filters"\nend if\ndelay 0.1\nend repeat\nerror "timeout My filters"\nend tell')


def native_q10_suggestion_script(title: str, derived_url: str) -> str:
    title_value = title.replace("\\", "\\\\").replace('"', '\\"'); url_value = derived_url.replace("\\", "\\\\").replace('"', '\\"')
    return (native_bounded_ax_prelude() + 'tell application "System Events" to tell process "Helium"\nrepeat with attempt from 1 to 40\nset matches to {}\nset hierarchy to my boundedElements(windows, 12, 512)\n'
            'repeat with candidate in hierarchy\ntry\nset observedTitle to value of attribute "AXTitle" of candidate\nset observedDescription to value of attribute "AXDescription" of candidate\n'
            f'if value of attribute "AXVisible" of candidate is true and (observedTitle contains "{title_value}" or observedDescription contains "{title_value}") and (observedTitle contains "{url_value}" or observedDescription contains "{url_value}") then set end of matches to candidate\n'
            'end try\nend repeat\nif (count of matches) is 1 then\nset candidate to item 1 of matches\nreturn (value of attribute "AXRole" of candidate) & tab & (value of attribute "AXTitle" of candidate) & tab & (value of attribute "AXDescription" of candidate) & tab & "" & tab & "AXObserve"\n'
            'else if (count of matches) is greater than 1 then\nerror "ambiguous Wikipedia suggestion"\nend if\ndelay 0.1\nend repeat\nerror "timeout Wikipedia suggestion"\nend tell')


def native_q9_restore_power_script(desired_state: str) -> str:
    if desired_state not in {"enabled", "disabled"}: raise ValueError("Q9 power state")
    final_verb = "disable" if desired_state == "enabled" else "enable"; other_state = "disabled" if desired_state == "enabled" else "enabled"; other_verb = "enable" if desired_state == "enabled" else "disable"
    return (native_bounded_ax_prelude() + 'set initialState to ""\nset didPress to false\ntell application "System Events" to tell process "Helium"\nrepeat with attempt from 1 to 40\nset matches to {}\nset hierarchy to my boundedElements(windows, 12, 512)\n'
            'repeat with candidate in hierarchy\ntry\nset observedTitle to value of attribute "AXTitle" of candidate\nset observedDescription to value of attribute "AXDescription" of candidate\nif value of attribute "AXRole" of candidate is "AXButton" and value of attribute "AXVisible" of candidate is true and (observedTitle contains "power" or observedDescription contains "power") then set end of matches to candidate\nend try\nend repeat\n'
            'if (count of matches) is 1 then\nset candidate to item 1 of matches\nset observedTitle to value of attribute "AXTitle" of candidate\nset observedDescription to value of attribute "AXDescription" of candidate\n'
            f'if initialState is "" and (observedTitle contains "{final_verb}" or observedDescription contains "{final_verb}") then set initialState to "{desired_state}"\nif initialState is "" and (observedTitle contains "{other_verb}" or observedDescription contains "{other_verb}") then set initialState to "{other_state}"\n'
            f'if initialState is "" then error "unknown power state"\nif observedTitle contains "{final_verb}" or observedDescription contains "{final_verb}" then\nset observedValue to "before=" & initialState & ";after={desired_state}"\n'
            'set observedAction to "AXObserve"\nif didPress then set observedAction to "AXPress"\nreturn (value of attribute "AXRole" of candidate) & tab & observedTitle & tab & observedDescription & tab & observedValue & tab & "" & tab & observedAction\n'
            'end if\nif didPress then error "power state did not restore"\nperform action "AXPress" of candidate\nset didPress to true\ndelay 0.2\nelse if (count of matches) is greater than 1 then\nerror "ambiguous power"\nend if\ndelay 0.1\nend repeat\nerror "timeout power restore"\nend tell')


def native_application_script(commands: str, keystroke: str, action: str) -> str:
    escaped = keystroke.replace("\\", "\\\\").replace('"', '\\"')
    return (commands + '\ntell application "System Events" to tell process "Helium"\nset observedRole to value of attribute "AXRole"\nset observedTitle to value of attribute "AXTitle"\n'
            'try\nset observedDescription to value of attribute "AXDescription"\non error\nset observedDescription to ""\nend try\n'
            f'return observedRole & tab & observedTitle & tab & observedDescription & tab & "{escaped}" & tab & "{action}"\nend tell')


def parse_bangs_jsonc(content: bytes, *, maximum: int = 4 * 1024 * 1024) -> tuple[Any, dict[str, bool]]:
    if type(content) is not bytes or maximum <= 0 or len(content) > maximum:
        raise ValueError("Q10 catalogue size")
    try: text = content.decode("utf-8")
    except UnicodeError as error: raise ValueError("Q10 catalogue encoding") from error
    output: list[str] = []; index = 0; quoted = False; escaped = False; saw_comment = False; saw_escape = False
    while index < len(text):
        char = text[index]; following = text[index + 1] if index + 1 < len(text) else ""
        if quoted:
            output.append(char)
            if escaped: escaped = False; saw_escape = True
            elif char == "\\": escaped = True
            elif char == '"': quoted = False
            index += 1; continue
        if char == '"': quoted = True; output.append(char); index += 1; continue
        if char == "/" and following == "/":
            saw_comment = True; output.append(" "); index += 2
            while index < len(text) and text[index] not in "\r\n": index += 1
            continue
        if char == "/" and following == "*":
            saw_comment = True; output.append(" "); end = text.find("*/", index + 2)
            if end < 0: raise ValueError("Q10 unterminated block comment")
            index = end + 2; continue
        output.append(char); index += 1
    if quoted or escaped: raise ValueError("Q10 unterminated string")
    normalized = "".join(output); output = []; index = 0; quoted = False; escaped = False; saw_trailing = False
    while index < len(normalized):
        char = normalized[index]
        if quoted:
            output.append(char)
            if escaped: escaped = False
            elif char == "\\": escaped = True
            elif char == '"': quoted = False
            index += 1; continue
        if char == '"': quoted = True; output.append(char); index += 1; continue
        if char == ",":
            lookahead = index + 1
            while lookahead < len(normalized) and normalized[lookahead].isspace(): lookahead += 1
            if lookahead < len(normalized) and normalized[lookahead] in "]}":
                saw_trailing = True; index += 1; continue
        output.append(char); index += 1
    def unique_object(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
        row: dict[str, Any] = {}
        for key, value in pairs:
            if key in row: raise ValueError("Q10 duplicate key")
            row[key] = value
        return row
    try:
        value = json.loads("".join(output), object_pairs_hook=unique_object,
                           parse_constant=lambda _value: (_ for _ in ()).throw(ValueError("Q10 non-JSON number")))
    except (json.JSONDecodeError, ValueError, RecursionError) as error:
        raise ValueError("Q10 invalid JSONC") from error
    stack: list[tuple[Any, int]] = [(value, 0)]; node_count = 1
    while stack:
        node, depth = stack.pop()
        if depth > MAX_JSON_DEPTH: raise ValueError("Q10 JSON depth")
        node_type = type(node)
        if node_type is float:
            if not math.isfinite(node): raise ValueError("Q10 non-finite number")
        elif node_type in {str, int, bool} or node is None:
            continue
        elif node_type is list:
            node_count += len(node)
            if node_count > MAX_JSON_NODES: raise ValueError("Q10 JSON nodes")
            stack.extend((item, depth + 1) for item in reversed(node))
        elif node_type is dict:
            if any(type(key) is not str for key in node): raise ValueError("Q10 JSON key")
            node_count += 2 * len(node)  # Count both object keys and values before enqueuing.
            if node_count > MAX_JSON_NODES: raise ValueError("Q10 JSON nodes")
            stack.extend((node[key], depth + 1) for key in reversed(node))
        else:
            raise ValueError("Q10 JSON type")
    return value, {"comments": saw_comment, "escapes": saw_escape,
                   "trailing_commas": saw_trailing, "schema_valid": True}


def select_wikipedia_bang(catalogue: Any) -> tuple[int, dict[str, Any], str]:
    if not isinstance(catalogue, list) or not catalogue: raise ValueError("Q10 catalogue root")
    matches: list[tuple[int, dict[str, Any]]] = []
    for index, value in enumerate(catalogue):
        if not isinstance(value, dict) or not {"u", "ts"}.issubset(value) or set(value) - {"u", "ts", "s", "sc", "f"}:
            raise ValueError("Q10 catalogue row")
        if (not isinstance(value["u"], str) or not value["u"] or not isinstance(value["ts"], list) or not value["ts"]
                or not all(isinstance(trigger, str) and trigger for trigger in value["ts"])):
            raise ValueError("Q10 catalogue row")
        for key in ("s", "sc"):
            if key in value and (not isinstance(value[key], str) or not value[key]): raise ValueError("Q10 catalogue row")
        if "f" in value and type(value["f"]) not in {int, float}: raise ValueError("Q10 catalogue row")
        parsed = urlsplit(value["u"].replace("{searchTerms}", "probe"))
        if ("w" in value["ts"] and "{searchTerms}" in value["u"] and parsed.scheme == "https"
                and (parsed.hostname == "wikipedia.org" or (isinstance(parsed.hostname, str) and parsed.hostname.endswith(".wikipedia.org")))):
            matches.append((index, value))
    if len(matches) != 1: raise ValueError("Q10 Wikipedia row")
    index, row = matches[0]; canonical = json.dumps(row, sort_keys=True, separators=(",", ":")).encode()
    return index, row, hashlib.sha256(canonical).hexdigest()


def validate_q10_catalogue_authority(receipt: Mapping[str, Any], content: bytes, raw_dir: Path) -> dict[str, Any]:
    catalogue_receipt = _exact(receipt.get("catalogue"), {"url", "status", "ref", "bytes", "sha256", "fetched_at", "started_monotonic", "finished_monotonic", "deadline_seconds", "root_count", "parser_facts"}, "Q10 catalogue")
    selection_receipt = _exact(receipt.get("selection"), {"index", "row", "row_sha256"}, "Q10 selection")
    navigation = _exact(receipt.get("navigation"), {"initial_request_url", "final_url", "document_request_id", "redirect_chain", "final_response", "loaded_witness"}, "Q10 navigation")
    if (catalogue_receipt["ref"] != "bangs.json" or not raw_dir.is_absolute()
            or raw_dir.name != "q10" or raw_dir.parent.name != "raw"):
        raise ValueError("Q10 catalogue ref")
    catalogue, parser_facts = parse_bangs_jsonc(content)
    index, row, row_digest = select_wikipedia_bang(catalogue)
    expected_catalogue = {"url": "https://services.helium.imput.net/bangs.json", "status": 200,
                          "ref": "bangs.json", "bytes": len(content), "sha256": hashlib.sha256(content).hexdigest(),
                          "fetched_at": catalogue_receipt["fetched_at"], "started_monotonic": catalogue_receipt["started_monotonic"],
                          "finished_monotonic": catalogue_receipt["finished_monotonic"], "deadline_seconds": catalogue_receipt["deadline_seconds"],
                          "root_count": len(catalogue), "parser_facts": parser_facts}
    _time(catalogue_receipt["fetched_at"], "Q10 catalogue fetched at")
    if (type(catalogue_receipt["started_monotonic"]) not in {int, float} or type(catalogue_receipt["finished_monotonic"]) not in {int, float}
            or type(catalogue_receipt["deadline_seconds"]) not in {int, float} or not 0 < catalogue_receipt["deadline_seconds"] <= 20
            or not catalogue_receipt["started_monotonic"] <= catalogue_receipt["finished_monotonic"] <= catalogue_receipt["started_monotonic"] + catalogue_receipt["deadline_seconds"]):
        raise ValueError("Q10 catalogue timing")
    if not strict_equal(catalogue_receipt, expected_catalogue): raise ValueError("Q10 catalogue binding")
    if not strict_equal(selection_receipt, {"index": index, "row": row, "row_sha256": row_digest}):
        raise ValueError("Q10 selection binding")
    template = row["u"]
    expected_url = template.replace("{searchTerms}", "cats")
    initial = urlsplit(expected_url); final = urlsplit(navigation["final_url"])
    wikipedia = lambda host: host == "wikipedia.org" or (isinstance(host, str) and host.endswith(".wikipedia.org"))
    if (receipt.get("omnibox_input") != "!w cats" or receipt.get("derived_url") != expected_url
            or navigation["initial_request_url"] != expected_url or initial.scheme != "https" or final.scheme != "https"
            or not wikipedia(initial.hostname) or not wikipedia(final.hostname)):
        raise ValueError("Q10 catalogue navigation binding")
    return {"path": str(raw_dir / "bangs.json"), "catalogue": catalogue, "parser_facts": parser_facts,
            "index": index, "row": row, "row_sha256": row_digest, "derived_url": expected_url}


def _native_invocation(value: Any, label: str, expected_script: str | None = None) -> dict[str, Any]:
    row = _exact(value, NATIVE_INVOCATION_KEYS, label)
    argv = row["argv"]
    if (not isinstance(argv, list) or len(argv) != 3 or argv[:2] != ["/usr/bin/osascript", "-e"]
            or not isinstance(argv[2], str) or not argv[2] or len(argv[2]) > 64 * 1024
            or (expected_script is not None and argv[2] != expected_script)
            or row["script_sha256"] != hashlib.sha256(argv[2].encode()).hexdigest()
            or not isinstance(row["stdout"], str) or len(row["stdout"]) > MAX_STRING
            or row["result"] != row["stdout"].rstrip("\n")):
        raise ValueError(f"{label} invocation")
    started = _time(row["started_at"], label); finished = _time(row["finished_at"], label)
    if started > finished:
        raise ValueError(f"{label} wall clock")
    for key in ("started_monotonic", "finished_monotonic"):
        if type(row[key]) not in {int, float} or not math.isfinite(row[key]):
            raise ValueError(f"{label} monotonic")
    if row["started_monotonic"] > row["finished_monotonic"] or row["finished_monotonic"] - row["started_monotonic"] > 20:
        raise ValueError(f"{label} monotonic")
    return row


def _native_authority(row: Mapping[str, Any], transcript: Any, case_id: str) -> tuple[list[dict[str, Any]], Path]:
    if row["case_id"] != case_id or row["verdict"] != "PASS":
        raise ValueError(f"{case_id} verdict")
    preflight_script = 'tell application "System Events" to UI elements enabled'
    preflight = _native_invocation(row["preflight"], f"{case_id} preflight", preflight_script)
    if preflight["result"] != "true": raise ValueError(f"{case_id} preflight")
    activation = _native_invocation(row["activation"], f"{case_id} activation")
    if 'tell application "Helium" to activate' not in activation["argv"][2]:
        raise ValueError(f"{case_id} activation")
    launch = row["launch_argv"]
    if (not isinstance(launch, list) or not launch or not all(isinstance(value, str) and value for value in launch)
            or not Path(launch[0]).is_absolute()):
        raise ValueError(f"{case_id} launch")
    target = _string(row["primary_target_id"], f"{case_id} target")
    session = _string(row["primary_session_id"], f"{case_id} session")
    transcript_ref = Path(_string(row["transcript_ref"], f"{case_id} transcript", absolute=True))
    _sha(row["transcript_sha256"], f"{case_id} transcript digest")
    if not isinstance(transcript, list) or not 1 <= len(transcript) <= MAX_RECORDS or row["transcript_count"] != len(transcript):
        raise ValueError(f"{case_id} transcript count")
    parsed = [_record(value, index) for index, value in enumerate(transcript)]
    messages = [message for _, _, message in parsed]
    attach = [message for message in messages if message.get("method") == "Target.attachToTarget"
              and message.get("params", {}).get("targetId") == target]
    if len(attach) != 1 or not any(message.get("sessionId") == session for message in messages):
        raise ValueError(f"{case_id} target session")
    return transcript, transcript_ref.parent


def _native_steps(value: Any, expected_actions: Sequence[str], raw_dir: Path, case_id: str) -> list[dict[str, Any]]:
    if not isinstance(value, list) or len(value) != len(expected_actions):
        raise ValueError(f"{case_id} native steps")
    rows: list[dict[str, Any]] = []; refs: set[str] = set(); previous = -math.inf
    for sequence, (value_row, action) in enumerate(zip(value, expected_actions, strict=True), 1):
        row = _exact(value_row, NATIVE_STEP_KEYS, f"{case_id} step {sequence}")
        if row["sequence"] != sequence or row["action"] != action:
            raise ValueError(f"{case_id} step order")
        if (not isinstance(row["selector"], str) or row["selector"] != f'{row["observed_role"]}:{row["observed_title"]}'
                or not isinstance(row["observed_role"], str) or not row["observed_role"].startswith("AX")
                or not all(isinstance(row[key], str) for key in ("observed_subrole", "observed_title", "observed_description", "observed_value", "observed_keystroke", "observed_action"))
                or row["observed_visible"] is not True or type(row["observed_focused"]) is not bool):
            raise ValueError(f"{case_id} AX observation")
        invocation = _native_invocation(row["osascript"], f"{case_id} step {sequence}")
        five_fields = (row["observed_role"], row["observed_title"], row["observed_description"],
                       row["observed_keystroke"], row["observed_action"])
        six_fields = (row["observed_role"], row["observed_title"], row["observed_description"],
                      row["observed_value"], row["observed_keystroke"], row["observed_action"])
        nine_fields = (row["observed_role"], row["observed_subrole"], row["observed_title"], row["observed_description"],
                       row["observed_value"], str(row["observed_visible"]).lower(), str(row["observed_focused"]).lower(),
                       row["observed_keystroke"], row["observed_action"])
        if invocation["result"] not in {"\t".join(five_fields), "\t".join(six_fields), "\t".join(nine_fields)}:
            raise ValueError(f"{case_id} step result")
        expected_ax = (row["observed_action"] if action in {"normalize-enabled", "cleanup-restore-original"}
                       else "AXObserve" if action in {"observe-power", "observe-suggestion"}
                       else "AXRaise" if action == "capture-loaded"
                       else "AXKeystroke" if action.startswith("navigate-") or action in {"navigate-filters", "open-fixture", "cleanup-navigate-filters", "cleanup-open-fixture", "type-bang", "press-return", "set-filters", "cleanup-remove-filters"}
                       else "AXPress")
        if row["observed_action"] != expected_ax:
            raise ValueError(f"{case_id} step action")
        if action == "set-filters" and row["observed_value"] != "\n".join(Q9_FILTER_LINES): raise ValueError("Q9 filter input")
        if action == "cleanup-remove-filters" and row["observed_value"] != "": raise ValueError("Q9 filter cleanup")
        if action in {"apply-filters", "cleanup-apply"} and "Apply changes" not in row["observed_title"] + row["observed_description"]: raise ValueError("Q9 apply label")
        if row["started_at"] != invocation["started_at"] or row["finished_at"] != invocation["finished_at"] or row["started_monotonic"] != invocation["started_monotonic"] or row["finished_monotonic"] != invocation["finished_monotonic"]:
            raise ValueError(f"{case_id} step invocation time")
        if row["started_monotonic"] < previous: raise ValueError(f"{case_id} step chronology")
        previous = row["finished_monotonic"]
        for prefix in ("before", "after"):
            ref = _string(row[f"{prefix}_screenshot_ref"], f"{case_id} capture", absolute=True)
            if Path(ref).parent != raw_dir or ref in refs: raise ValueError(f"{case_id} capture containment")
            refs.add(ref); _sha(row[f"{prefix}_screenshot_sha256"], f"{case_id} capture digest")
        rows.append(row)
    return rows


def _phase(value: Any, name: str, fixture_url: str) -> dict[str, Any]:
    row = _exact(value, {"phase", "nonce", "url", "reset_url", "reset_record", "reset_sha256", "counters_url",
                         "counters", "counters_sha256", "counters_observed_monotonic", "server_records", "server_records_sha256",
                         "dom", "dom_sha256", "outcome", "observed_monotonic"}, f"Q9 {name} phase")
    if row["phase"] != name or not isinstance(row["nonce"], str) or re.fullmatch(r"[a-f0-9]{16}", row["nonce"]) is None:
        raise ValueError("Q9 phase identity")
    expected_url = f'{fixture_url}?phase={name}-{row["nonce"]}'
    expected = Q9_DISABLED if name in {"disabled", "cleanup"} else Q9_ENABLED
    phase_token = f'{name}-{row["nonce"]}'
    reset = row["reset_record"]; records = row["server_records"]
    canonical = lambda item: hashlib.sha256(json.dumps(item, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
    records_ok = isinstance(records, list) and len(records) in {2, 3}
    previous = reset.get("observed_monotonic", -math.inf) if isinstance(reset, dict) else -math.inf
    counts = {"allowed.js": 0, "blocked.js": 0}
    if records_ok:
        for record in records:
            records_ok = (records_ok and isinstance(record, dict) and set(record) == {"phase", "route", "observed_monotonic"}
                          and record["phase"] == phase_token and type(record["observed_monotonic"]) in {int, float}
                          and math.isfinite(record["observed_monotonic"]) and record["observed_monotonic"] >= previous)
            if not records_ok: break
            previous = record["observed_monotonic"]
            key = str(record["route"]).removeprefix("/")
            if key in counts: counts[key] += 1
    routes = [record.get("route") for record in records] if isinstance(records, list) and all(isinstance(record, dict) for record in records) else []
    records_ok = records_ok and routes[0] == "/q9" and sorted(routes[1:]) == sorted(["/allowed.js"] + (["/blocked.js"] if expected["blocked_request"] else []))
    if (row["url"] != expected_url or row["reset_url"] != fixture_url.removesuffix("/q9") + "/q9/reset?phase=" + phase_token
            or row["counters_url"] != fixture_url.removesuffix("/q9") + "/q9/counters?phase=" + phase_token
            or not isinstance(reset, dict) or set(reset) != {"reset", "phase", "observed_monotonic"}
            or reset.get("reset") is not True or reset.get("phase") != phase_token or type(reset.get("observed_monotonic")) not in {int, float}
            or not math.isfinite(reset["observed_monotonic"]) or row["reset_sha256"] != canonical(reset)
            or not records_ok or row["server_records_sha256"] != canonical(records) or counts != row["counters"]
            or row["counters_sha256"] != canonical(row["counters"]) or row["dom_sha256"] != canonical(row["dom"])
            or type(row["counters_observed_monotonic"]) not in {int, float} or not math.isfinite(row["counters_observed_monotonic"])
            or previous > row["counters_observed_monotonic"] or row["counters_observed_monotonic"] > row["observed_monotonic"]
            or not strict_equal(row["outcome"], expected)
            or row["counters"] != {"allowed.js": 1, "blocked.js": 1 if expected["blocked_request"] else 0}
            or row["dom"] != {"url": expected_url, "allowed": True, "blocked": expected["blocked_execution"]}
            or type(row["observed_monotonic"]) not in {int, float} or not math.isfinite(row["observed_monotonic"])):
        raise ValueError("Q9 phase authority")
    return row


def _q9_transcript_authority(transcript: Sequence[Any], session: str,
                             phases: Mapping[str, Mapping[str, Any]]) -> None:
    messages = [row["message"] for row in transcript]
    requests = [(index, message) for index, message in enumerate(messages)
                if message.get("method") == "Runtime.evaluate"]
    if len(requests) != len(phases): raise ValueError("Q9 Runtime.evaluate count")
    request_ids: set[int] = set(); previous_response = -1
    for (name, phase), (request_index, request) in zip(phases.items(), requests, strict=True):
        request = _exact(request, {"id", "method", "params", "sessionId"}, "Q9 Runtime.evaluate request")
        request_id = request["id"]
        if type(request_id) is not int or request_id in request_ids or request["sessionId"] != session:
            raise ValueError("Q9 Runtime.evaluate identity")
        request_ids.add(request_id)
        if request["params"] != {"expression": "({ready:document.readyState,url:location.href,allowed:window.u1Allowed===true,blocked:window.u1Blocked===true})", "returnByValue": True}:
            raise ValueError("Q9 Runtime.evaluate request")
        responses = [(index, message) for index, message in enumerate(messages)
                     if message.get("id") == request_id and "method" not in message]
        if len(responses) != 1: raise ValueError("Q9 Runtime.evaluate response pairing")
        response_index, response = responses[0]
        if request_index <= previous_response or response_index <= request_index:
            raise ValueError("Q9 Runtime.evaluate order")
        previous_response = response_index
        response = _exact(response, {"id", "result", "sessionId"}, "Q9 Runtime.evaluate response")
        remote = _exact(response["result"], {"result"}, "Q9 Runtime.evaluate result")["result"]
        remote = _exact(remote, {"type", "value"}, "Q9 Runtime.evaluate remote")
        expected_value = {"ready": "complete", **phase["dom"]}
        if response["sessionId"] != session or remote != {"type": "object", "value": expected_value}:
            raise ValueError(f"Q9 {name} Runtime.evaluate authority")


def derive_q9(receipt: Any, transcript: Any) -> dict[str, Any]:
    keys = {"schema", "case_id", "verdict", "preflight", "activation", "component_id", "component_state",
            "filter_lines", "fixture_url", "phases", "ui_steps", "cleanup", "launch_argv",
            "primary_target_id", "primary_session_id", "transcript_ref", "transcript_sha256",
            "transcript_count", "receipt_ref"}
    row = _exact(receipt, keys, "Q9 receipt")
    if row["schema"] != "dunton-helium-u1-q9-native-ui/v2": raise ValueError("Q9 schema")
    transcript_rows, raw_dir = _native_authority(row, transcript, "Q9")
    if row["component_id"] != Q9_COMPONENT_ID or row["component_state"] not in {"enabled", "disabled"} or row["filter_lines"] != Q9_FILTER_LINES:
        raise ValueError("Q9 component")
    fixture_url = _string(row["fixture_url"], "Q9 fixture")
    parsed_url = urlsplit(fixture_url)
    if parsed_url.scheme != "http" or parsed_url.hostname != "127.0.0.1" or parsed_url.path != "/q9" or parsed_url.query:
        raise ValueError("Q9 fixture")
    phase_rows = row["phases"]
    if not isinstance(phase_rows, list) or [value.get("phase") if isinstance(value, dict) else None for value in phase_rows] != [*Q9_PHASES, "cleanup"]:
        raise ValueError("Q9 phase order")
    phases = {name: _phase(value, name, fixture_url) for name, value in zip((*Q9_PHASES, "cleanup"), phase_rows, strict=True)}
    phase_times = [phase["reset_record"]["observed_monotonic"] for phase in phases.values()]
    if phase_times != sorted(phase_times) or len(set(phase_times)) != len(phase_times): raise ValueError("Q9 phase replay")
    phase_values = list(phases.values())
    if any(phase_values[index]["observed_monotonic"] >= phase_values[index + 1]["reset_record"]["observed_monotonic"] for index in range(len(phase_values) - 1)):
        raise ValueError("Q9 phase chronology")
    _q9_transcript_authority(transcript_rows, row["primary_session_id"], phases)
    actions = ["navigate-filters", "set-filters", "apply-filters", "open-fixture", "open-toolbar", "observe-power", "normalize-enabled"]
    actions += ["navigate-enabled-1", "open-toolbar-disable", "disable", "navigate-disabled", "open-toolbar-enable", "enable", "navigate-enabled-2", "cleanup-navigate-filters", "cleanup-remove-filters", "cleanup-apply"]
    actions += ["cleanup-open-fixture", "cleanup-open-toolbar", "cleanup-restore-original", "navigate-cleanup"]
    steps = _native_steps(row["ui_steps"], actions, raw_dir, "Q9")
    if row["preflight"]["finished_monotonic"] > row["activation"]["started_monotonic"] or row["activation"]["finished_monotonic"] > steps[0]["started_monotonic"]:
        raise ValueError("Q9 native authority chronology")
    phase_step_indices = {"enabled-1": 7, "disabled": 10, "enabled-2": 13, "cleanup": 20}
    for name, step_index in phase_step_indices.items():
        lower = steps[step_index]["finished_monotonic"]
        upper = steps[step_index + 1]["started_monotonic"] if step_index + 1 < len(steps) else math.inf
        if not lower <= phases[name]["observed_monotonic"] <= upper: raise ValueError("Q9 phase chronology")
    expected_restore_action = "AXPress" if row["component_state"] == "disabled" else "AXObserve"
    if steps[6]["observed_action"] != expected_restore_action or steps[-2]["observed_action"] != expected_restore_action:
        raise ValueError("Q9 original power state")
    expected_normalize = f'before={row["component_state"]};after=enabled'
    expected_cleanup = f'before=enabled;after={row["component_state"]}'
    if steps[6]["observed_value"] != expected_normalize or steps[-2]["observed_value"] != expected_cleanup:
        raise ValueError("Q9 restored power observation")
    by_action = {step["action"]: step for step in steps}
    expected_urls = {"navigate-filters": f"chrome-extension://{Q9_COMPONENT_ID}/dashboard.html#1p-filters.html",
                     "open-fixture": fixture_url, "navigate-enabled-1": phases["enabled-1"]["url"],
                     "navigate-disabled": phases["disabled"]["url"], "navigate-enabled-2": phases["enabled-2"]["url"],
                     "cleanup-navigate-filters": f"chrome-extension://{Q9_COMPONENT_ID}/dashboard.html#1p-filters.html",
                     "cleanup-open-fixture": fixture_url, "navigate-cleanup": phases["cleanup"]["url"]}
    for action, expected_url in expected_urls.items():
        if by_action[action]["observed_value"] != expected_url or by_action[action]["observed_focused"] is not True: raise ValueError("Q9 navigation observation")
    expected_scripts = {action: native_omnibox_script(url) for action, url in expected_urls.items()}
    expected_scripts.update({"set-filters": native_q9_editor_script("\n".join(Q9_FILTER_LINES)),
        "apply-filters": native_named_script("Apply changes"), "open-toolbar": native_named_script("uBlock Origin", contains=True),
        "observe-power": native_named_script("power", contains=True, action="AXObserve"),
        "normalize-enabled": native_q9_restore_power_script("enabled"),
        "open-toolbar-disable": native_named_script("uBlock Origin", contains=True), "disable": native_named_script("power", contains=True),
        "open-toolbar-enable": native_named_script("uBlock Origin", contains=True), "enable": native_named_script("power", contains=True),
        "cleanup-remove-filters": native_q9_editor_script(""), "cleanup-apply": native_named_script("Apply changes"),
        "cleanup-open-toolbar": native_named_script("uBlock Origin", contains=True),
        "cleanup-restore-original": native_q9_restore_power_script(row["component_state"])})
    if set(expected_scripts) != set(by_action) or any(by_action[action]["osascript"]["argv"][2] != script for action, script in expected_scripts.items()):
        raise ValueError("Q9 native script reconstruction")
    for action in ("open-toolbar", "open-toolbar-disable", "open-toolbar-enable", "cleanup-open-toolbar"):
        if "uBlock Origin" not in by_action[action]["observed_title"] + by_action[action]["observed_description"]: raise ValueError("Q9 toolbar observation")
    power_expectations = {"observe-power": "enable" if row["component_state"] == "disabled" else "disable",
                          "normalize-enabled": "enable" if row["component_state"] == "disabled" else "disable",
                          "disable": "disable", "enable": "enable",
                          "cleanup-restore-original": "disable"}
    for action, label in power_expectations.items():
        if label not in (by_action[action]["observed_title"] + by_action[action]["observed_description"]).lower(): raise ValueError("Q9 power observation")
    cleanup = _exact(row["cleanup"], {"filter_removed", "original_state_restored", "verified"}, "Q9 cleanup")
    if cleanup != {"filter_removed": True, "original_state_restored": True, "verified": True}: raise ValueError("Q9 cleanup")
    receipt_ref = Path(_string(row["receipt_ref"], "Q9 receipt ref", absolute=True))
    if receipt_ref.parent != raw_dir or receipt_ref.name != "native-ui.json": raise ValueError("Q9 receipt ref")
    filter_text = "\n".join(Q9_FILTER_LINES)
    return {"component_id": Q9_COMPONENT_ID, "original_state": row["component_state"], "filter_text": filter_text,
            "filter_digest": hashlib.sha256(filter_text.encode()).hexdigest(),
            "enabled_1": phases["enabled-1"]["outcome"], "disabled": phases["disabled"]["outcome"],
            "enabled_2": phases["enabled-2"]["outcome"],
            "visible_toggle_receipts": [step["after_screenshot_ref"] for step in steps if step["action"] in {"disable", "enable"}],
            "cleanup_state": {"filter_removed": True, "original_state_restored": True},
            "native_ui_receipt_ref": str(receipt_ref), "transcript_ref": row["transcript_ref"],
            "transcript_sha256": row["transcript_sha256"]}


def derive_q10(receipt: Any, transcript: Any) -> dict[str, Any]:
    keys = {"schema", "case_id", "verdict", "preflight", "activation", "catalogue", "selection",
            "omnibox_input", "derived_url", "ui_steps", "navigation", "cleanup", "launch_argv",
            "primary_target_id", "primary_session_id", "transcript_ref", "transcript_sha256",
            "transcript_count", "receipt_ref"}
    row = _exact(receipt, keys, "Q10 receipt")
    if row["schema"] != "dunton-helium-u1-q10-native-ui/v2": raise ValueError("Q10 schema")
    transcript_rows, raw_dir = _native_authority(row, transcript, "Q10")
    catalogue = _exact(row["catalogue"], {"url", "status", "ref", "bytes", "sha256", "fetched_at", "started_monotonic", "finished_monotonic", "deadline_seconds", "root_count", "parser_facts"}, "Q10 catalogue")
    if catalogue["url"] != "https://services.helium.imput.net/bangs.json" or catalogue["status"] != 200 or type(catalogue["bytes"]) is not int or catalogue["bytes"] < 1 or type(catalogue["root_count"]) is not int or catalogue["root_count"] < 1:
        raise ValueError("Q10 catalogue")
    if catalogue["ref"] != "bangs.json": raise ValueError("Q10 catalogue ref")
    _sha(catalogue["sha256"], "Q10 catalogue digest"); _time(catalogue["fetched_at"], "Q10 catalogue")
    if (type(catalogue["started_monotonic"]) not in {int, float} or type(catalogue["finished_monotonic"]) not in {int, float}
            or type(catalogue["deadline_seconds"]) not in {int, float} or not 0 < catalogue["deadline_seconds"] <= 20
            or not catalogue["started_monotonic"] <= catalogue["finished_monotonic"] <= catalogue["started_monotonic"] + catalogue["deadline_seconds"]): raise ValueError("Q10 catalogue timing")
    if catalogue["parser_facts"] != {"comments": True, "escapes": True, "trailing_commas": True, "schema_valid": True}: raise ValueError("Q10 parser facts")
    selection = _exact(row["selection"], {"index", "row", "row_sha256"}, "Q10 selection")
    if type(selection["index"]) is not int or selection["index"] < 0 or not isinstance(selection["row"], dict): raise ValueError("Q10 selection")
    canonical = json.dumps(selection["row"], sort_keys=True, separators=(",", ":")).encode()
    if selection["row_sha256"] != hashlib.sha256(canonical).hexdigest(): raise ValueError("Q10 row digest")
    template = selection["row"].get("u"); triggers = selection["row"].get("ts")
    if not isinstance(template, str) or "{searchTerms}" not in template or not isinstance(triggers, list) or "w" not in triggers: raise ValueError("Q10 row")
    expected_url = template.replace("{searchTerms}", "cats")
    if row["omnibox_input"] != "!w cats" or row["derived_url"] != expected_url: raise ValueError("Q10 input")
    steps = _native_steps(row["ui_steps"], ["type-bang", "observe-suggestion", "press-return", "capture-loaded"], raw_dir, "Q10")
    if row["preflight"]["finished_monotonic"] > row["activation"]["started_monotonic"] or row["activation"]["finished_monotonic"] > steps[0]["started_monotonic"]:
        raise ValueError("Q10 native authority chronology")
    suggestion = steps[1]
    if "Wikipedia" not in suggestion["observed_title"] + suggestion["observed_description"] or expected_url not in suggestion["observed_title"] + suggestion["observed_description"] or suggestion["observed_action"] != "AXObserve": raise ValueError("Q10 suggestion")
    if steps[0]["observed_keystroke"] != "Command-L" or steps[2]["observed_keystroke"] != "Return": raise ValueError("Q10 keystrokes")
    if steps[0]["observed_value"] != "!w cats" or steps[0]["observed_focused"] is not True or steps[0]["observed_role"] not in {"AXTextField", "AXComboBox"}: raise ValueError("Q10 omnibox authority")
    expected_scripts = [native_omnibox_script("!w cats", submit=False), native_q10_suggestion_script(str(selection["row"].get("s", "Wikipedia")), expected_url),
                        native_application_script('tell application "System Events" to key code 36', "Return", "AXKeystroke"),
                        native_application_script('tell application "Helium" to activate', "", "AXRaise")]
    if [step["osascript"]["argv"][2] for step in steps] != expected_scripts: raise ValueError("Q10 native script reconstruction")
    navigation = _exact(row["navigation"], {"initial_request_url", "final_url", "document_request_id", "redirect_chain", "final_response", "loaded_witness"}, "Q10 navigation")
    final = urlsplit(navigation["final_url"]); initial = urlsplit(navigation["initial_request_url"])
    wikipedia = lambda host: host == "wikipedia.org" or (isinstance(host, str) and host.endswith(".wikipedia.org"))
    if navigation["initial_request_url"] != expected_url or initial.scheme != final.scheme != "http" or not wikipedia(initial.hostname) or not wikipedia(final.hostname):
        if navigation["initial_request_url"] != expected_url or initial.scheme != "https" or final.scheme != "https" or not wikipedia(initial.hostname) or not wikipedia(final.hostname): raise ValueError("Q10 navigation")
    if navigation["loaded_witness"] != {"url": navigation["final_url"], "ready": "complete"}: raise ValueError("Q10 loaded witness")
    chain = navigation["redirect_chain"]
    if not isinstance(chain, list) or not chain: raise ValueError("Q10 redirect chain")
    request_id = _string(navigation["document_request_id"], "Q10 document request")
    wikipedia_url = lambda value: (lambda parsed: parsed.scheme == "https" and wikipedia(parsed.hostname))(urlsplit(value)) if isinstance(value, str) else False
    previous_index = -1
    for position, hop in enumerate(chain):
        hop = _exact(hop, {"request_event_index", "url", "redirect_status"}, "Q10 redirect hop")
        if type(hop["request_event_index"]) is not int or hop["request_event_index"] <= previous_index or not wikipedia_url(hop["url"]): raise ValueError("Q10 redirect hop")
        previous_index = hop["request_event_index"]
        if (position == 0 and (hop["url"] != expected_url or hop["redirect_status"] is not None)) or (position > 0 and hop["redirect_status"] not in {301, 302, 303, 307, 308}): raise ValueError("Q10 redirect status")
        try: message = transcript_rows[hop["request_event_index"]]["message"]
        except (IndexError, TypeError): raise ValueError("Q10 redirect witness") from None
        params = message.get("params", {}); redirect = params.get("redirectResponse")
        expected_redirect = None if position == 0 else {"url": chain[position - 1]["url"], "status": hop["redirect_status"]}
        actual_redirect = None if redirect is None else {"url": redirect.get("url"), "status": redirect.get("status")}
        if (message.get("method") != "Network.requestWillBeSent" or message.get("sessionId") != row["primary_session_id"]
                or params.get("type") != "Document" or params.get("requestId") != request_id
                or params.get("request", {}).get("url") != hop["url"] or actual_redirect != expected_redirect): raise ValueError("Q10 redirect witness")
    response = _exact(navigation["final_response"], {"event_index", "request_id", "url", "status"}, "Q10 final response")
    if (type(response["event_index"]) is not int or response["event_index"] <= previous_index or response["request_id"] != request_id
            or response["url"] != chain[-1]["url"] or type(response["status"]) is not int or not 200 <= response["status"] < 300): raise ValueError("Q10 final response")
    try: response_message = transcript_rows[response["event_index"]]["message"]
    except (IndexError, TypeError): raise ValueError("Q10 response witness") from None
    response_params = response_message.get("params", {})
    if (response_message.get("method") != "Network.responseReceived" or response_message.get("sessionId") != row["primary_session_id"]
            or response_params.get("type") != "Document" or response_params.get("requestId") != request_id
            or {"url": response_params.get("response", {}).get("url"), "status": response_params.get("response", {}).get("status")} != {"url": response["url"], "status": response["status"]}): raise ValueError("Q10 response witness")
    runtime_requests = [(index, value["message"]) for index, value in enumerate(transcript_rows) if value["message"].get("method") == "Runtime.evaluate"]
    if len(runtime_requests) != 1: raise ValueError("Q10 loaded Runtime.evaluate")
    evaluate_index, evaluate = runtime_requests[0]
    if evaluate.get("sessionId") != row["primary_session_id"] or evaluate.get("params") != {"expression": "({url:location.href,ready:document.readyState})", "returnByValue": True}: raise ValueError("Q10 loaded request")
    responses = [value["message"] for value in transcript_rows[evaluate_index + 1:] if value["message"].get("id") == evaluate.get("id") and "method" not in value["message"]]
    if len(responses) != 1 or responses[0].get("sessionId") != row["primary_session_id"] or responses[0].get("result", {}).get("result") != {"type": "object", "value": navigation["loaded_witness"]}: raise ValueError("Q10 loaded response")
    if navigation["final_url"] != response["url"]: raise ValueError("Q10 final identity")
    if row["cleanup"] != {"verified": True}: raise ValueError("Q10 cleanup")
    receipt_ref = Path(_string(row["receipt_ref"], "Q10 receipt ref", absolute=True))
    if receipt_ref.parent != raw_dir or receipt_ref.name != "native-ui.json": raise ValueError("Q10 receipt ref")
    return {"catalogue_url": catalogue["url"], "catalogue_status": 200, "catalogue_ref": str(raw_dir / catalogue["ref"]),
            "catalogue_bytes": catalogue["bytes"], "catalogue_sha256": catalogue["sha256"], "catalogue_fetched_at": catalogue["fetched_at"],
            "catalogue_timing": {"started_monotonic": catalogue["started_monotonic"], "finished_monotonic": catalogue["finished_monotonic"], "deadline_seconds": catalogue["deadline_seconds"]},
            "root_count": catalogue["root_count"], "wikipedia_row": selection["row"], "wikipedia_row_digest": selection["row_sha256"],
            "wikipedia_index": selection["index"], "parser_facts": catalogue["parser_facts"], "omnibox_input": "!w cats",
            "visible_suggestion_text": suggestion["observed_title"] + " " + suggestion["observed_description"],
            "visible_suggestion_url": expected_url, "native_capture_refs": [steps[1]["after_screenshot_ref"], steps[3]["after_screenshot_ref"]],
            "native_ui_receipt_ref": str(receipt_ref), "transcript_ref": row["transcript_ref"],
            "transcript_sha256": row["transcript_sha256"], "initial_request_url": expected_url,
            "final_url": navigation["final_url"], "teardown_facts": True}
