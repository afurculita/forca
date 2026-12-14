#!/usr/bin/env python3
"""Spike harness: count the frames a Chromium-based browser draws at rest.

Uses Chromium's own startup tracing, so the browser needs no code changes.
Launches the browser with a throwaway profile and a trace that covers
settle + window seconds, then counts, inside the window only:
  - Display::DrawAndSwap: frames the GPU process actually drew and presented;
  - CVDisplayLinkCallback: display-link wakeups (CPU cost even without frames);
  - PipelineReporter per process: frames each compositor produced
    (the browser process is the Browser UI; renderers are pages).

The golden rule's idle budget is zero frames and zero display-link wakeups.

Usage:
  frames.py --app path/Helium.app --binary Helium --settle 30 --window 60 \
            --url about:blank --out frames.json --label ...
"""
import argparse
import collections
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time

CATEGORIES = "viz,cc,gpu,benchmark"
# Chromium hides pages in windows it thinks are covered (here, by the person's
# other apps) and then draws nothing. That would fake a perfect idle score, so
# every run keeps the window counted as visible.
VISIBLE_FLAGS = ["--disable-backgrounding-occluded-windows",
                 "--disable-features=MacWebContentsOcclusion"]


def count_frames(trace_path, settle_s, window_s):
    with open(trace_path) as handle:
        events = json.load(handle)["traceEvents"]
    names = {e["pid"]: e["args"].get("name") for e in events
             if e.get("name") == "process_name"}
    stamps = [e["ts"] for e in events if e.get("ts")]
    start = min(stamps) + settle_s * 1e6
    end = start + window_s * 1e6
    counts = collections.Counter()
    for event in events:
        ts = event.get("ts")
        if not ts or not start <= ts < end:
            continue
        name = event.get("name")
        if name in ("Display::DrawAndSwap", "CVDisplayLinkCallback"):
            counts[name] += 1
        elif name == "PipelineReporter" and event.get("ph") in ("b", "X"):
            counts["PipelineReporter:" + str(names.get(event["pid"], "?"))] += 1
    traced_s = (max(stamps) - min(stamps)) / 1e6
    return dict(counts), traced_s


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--app", required=True)
    parser.add_argument("--binary", required=True)
    parser.add_argument("--settle", type=int, default=30)
    parser.add_argument("--window", type=int, default=60)
    parser.add_argument("--url", default="about:blank")
    parser.add_argument("--url-switch", action="store_true",
                        help="pass the page as --url=<url> (CEF's cefsimple)")
    parser.add_argument("--out", required=True)
    parser.add_argument("--label", default="")
    parser.add_argument("--keep-trace", help="copy the raw trace here")
    parser.add_argument("--flag", action="append", default=[],
                        help="extra browser flag; repeatable")
    opts = parser.parse_args()

    work = tempfile.mkdtemp(prefix="spike-frames-")
    trace = os.path.join(work, "trace.json")
    exe = os.path.join(opts.app, "Contents", "MacOS", opts.binary)
    duration = opts.settle + opts.window
    browser = subprocess.Popen(
        [exe, f"--user-data-dir={os.path.join(work, 'profile')}", "--no-first-run",
         "--no-default-browser-check", *VISIBLE_FLAGS, f"--trace-startup={CATEGORIES}",
         "--trace-startup-format=json", f"--trace-startup-duration={duration}",
         f"--trace-startup-file={trace}", *opts.flag, *([f"--url={opts.url}"] if opts.url_switch else [opts.url])],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        deadline = time.monotonic() + duration + 120
        while not (os.path.exists(trace) and os.path.getsize(trace) > 0):
            if time.monotonic() > deadline:
                raise SystemExit("trace file never appeared")
            time.sleep(2)
        time.sleep(3)  # let the writer finish
        if opts.keep_trace:
            shutil.copyfile(trace, opts.keep_trace)
        counts, traced_s = count_frames(trace, opts.settle, opts.window)
        result = {
            "label": opts.label,
            "app": opts.app,
            "url": opts.url,
            "flags": opts.flag,
            "settle_s": opts.settle,
            "window_s": opts.window,
            "traced_s": round(traced_s, 1),
            "counts_in_window": counts,
            "note": "traced_s must exceed settle_s + window_s, or the window was cut short.",
        }
        with open(opts.out, "w") as handle:
            json.dump(result, handle, indent=2)
        print(json.dumps(result, indent=2))
    finally:
        browser.terminate()
        try:
            browser.wait(timeout=20)
        except subprocess.TimeoutExpired:
            browser.kill()
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
