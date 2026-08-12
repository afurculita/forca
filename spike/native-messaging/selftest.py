#!/usr/bin/env python3
"""Drives the spike host over stdio with browser-identical framing (no browser needed)."""
import json
import struct
import subprocess
import sys
from pathlib import Path

HOST = Path(__file__).parent / "host" / "dunton-spike-host"


def frame(msg: dict) -> bytes:
    raw = json.dumps(msg).encode()
    return struct.pack("<I", len(raw)) + raw


def read_frame(stream) -> dict:
    header = stream.read(4)
    assert len(header) == 4, "host closed stdout before replying"
    (length,) = struct.unpack("<I", header)
    return json.loads(stream.read(length))


proc = subprocess.Popen([str(HOST)], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
proc.stdin.write(frame({"type": "ping"}) + frame({"type": "cli_probe"}))
proc.stdin.flush()

pong = read_frame(proc.stdout)
print("pong:", json.dumps(pong, indent=2))
cli = read_frame(proc.stdout)
print("cli_probe:", json.dumps(cli, indent=2))

proc.stdin.close()
proc.wait(timeout=5)

ok = pong.get("ok") and cli.get("ok")
print("SELFTEST", "PASS" if ok else "FAIL")
sys.exit(0 if ok else 1)
