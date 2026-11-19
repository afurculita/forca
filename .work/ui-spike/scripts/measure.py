#!/usr/bin/env python3
"""Spike harness: measure a Chromium-based browser at rest.

Launches the browser with a throwaway profile, waits for it to settle, then
measures for a fixed window:
  - every process whose executable lives inside the app bundle, by role;
  - total resident memory (RSS) at the end of the window;
  - CPU used during the window, as a share of one core, from each process's
    cumulative CPU time (more exact than sampling %cpu).

It never touches the person's real profile. It quits the browser at the end.

Usage:
  measure.py --app /Applications/Helium.app --binary Helium \
             --settle 60 --window 300 --url about:blank --out result.json
"""
import argparse
import json
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time

# Chromium hides pages in windows it thinks are covered (here, by the person's
# other apps) and then draws nothing. That would fake a perfect idle score, so
# every run keeps the window counted as visible.
VISIBLE_FLAGS = ["--disable-backgrounding-occluded-windows",
                 "--disable-features=MacWebContentsOcclusion"]


def parse_cputime(text):
    """ps 'time' column: [[dd-]hh:]mm:ss.ss -> seconds."""
    days = 0
    if "-" in text:
        day_part, text = text.split("-", 1)
        days = int(day_part)
    parts = [float(p) for p in text.split(":")]
    seconds = 0.0
    for part in parts:
        seconds = seconds * 60 + part
    return days * 86400 + seconds


def bundle_processes(app_path):
    """Processes whose executable path is inside the app bundle."""
    out = subprocess.run(
        ["ps", "-axo", "pid=,rss=,time=,comm="],
        capture_output=True, text=True, check=True,
    ).stdout
    found = {}
    prefix = os.path.realpath(app_path) + "/"
    for line in out.splitlines():
        fields = line.split(None, 3)
        if len(fields) < 4:
            continue
        pid, rss_kb, cputime, comm = fields
        if not os.path.realpath(comm).startswith(prefix):
            continue
        found[int(pid)] = {
            "rss_mb": int(rss_kb) / 1024,
            "cpu_s": parse_cputime(cputime),
            "name": os.path.basename(comm),
        }
    return found


def process_roles(pids):
    """Read each process's --type= flag to name its role."""
    roles = {}
    for pid in pids:
        args = subprocess.run(
            ["ps", "-o", "args=", "-p", str(pid)],
            capture_output=True, text=True,
        ).stdout
        role = "crashpad" if "crashpad" in args else "browser"
        for token in args.split():
            if token.startswith("--type="):
                role = token.split("=", 1)[1]
            if token.startswith("--utility-sub-type="):
                role = "utility:" + token.split("=", 1)[1].split(".")[-1]
        roles[pid] = role
    return roles


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--app", required=True)
    parser.add_argument("--binary", required=True)
    parser.add_argument("--settle", type=int, default=60)
    parser.add_argument("--window", type=int, default=300)
    parser.add_argument("--url", default="about:blank")
    parser.add_argument("--url-switch", action="store_true",
                        help="pass the page as --url=<url> (CEF's cefsimple)")
    parser.add_argument("--out", required=True)
    parser.add_argument("--label", default="")
    parser.add_argument("--flag", action="append", default=[],
                        help="extra browser flag; repeatable")
    opts = parser.parse_args()

    profile = tempfile.mkdtemp(prefix="spike-profile-")
    exe = os.path.join(opts.app, "Contents", "MacOS", opts.binary)
    browser = subprocess.Popen(
        [exe, f"--user-data-dir={profile}", "--no-first-run",
         "--no-default-browser-check", *VISIBLE_FLAGS, *opts.flag, *([f"--url={opts.url}"] if opts.url_switch else [opts.url])],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        time.sleep(opts.settle)
        start = bundle_processes(opts.app)
        started_at = time.monotonic()
        time.sleep(opts.window)
        end = bundle_processes(opts.app)
        elapsed = time.monotonic() - started_at
        roles = process_roles(end.keys())

        per_process = []
        cpu_total = 0.0
        for pid, info in sorted(end.items()):
            before = start.get(pid, {"cpu_s": 0.0})["cpu_s"]
            used = max(0.0, info["cpu_s"] - before)
            cpu_total += used
            per_process.append({
                "pid": pid,
                "role": roles.get(pid, "?"),
                "rss_mb": round(info["rss_mb"], 1),
                "cpu_pct_of_core": round(100 * used / elapsed, 3),
                "new_during_window": pid not in start,
            })

        role_counts = {}
        for proc in per_process:
            role_counts[proc["role"]] = role_counts.get(proc["role"], 0) + 1

        result = {
            "label": opts.label,
            "app": opts.app,
            "url": opts.url,
            "flags": opts.flag,
            "settle_s": opts.settle,
            "window_s": round(elapsed, 1),
            "process_count": len(per_process),
            "roles": role_counts,
            "rss_total_mb": round(sum(p["rss_mb"] for p in per_process), 1),
            "cpu_pct_of_one_core": round(100 * cpu_total / elapsed, 3),
            "processes": per_process,
            "note": "RSS double-counts shared pages; compare like with like only.",
        }
        with open(opts.out, "w") as handle:
            json.dump(result, handle, indent=2)
        summary = {k: result[k] for k in
                   ("label", "process_count", "roles", "rss_total_mb", "cpu_pct_of_one_core", "window_s")}
        print(json.dumps(summary, indent=2))
    finally:
        browser.send_signal(signal.SIGTERM)
        try:
            browser.wait(timeout=20)
        except subprocess.TimeoutExpired:
            browser.kill()
        shutil.rmtree(profile, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
