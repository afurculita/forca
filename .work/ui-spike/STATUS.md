# UI stack spike — status

Plan and gates: [research 07 § 6](../../docs/research/07-ui-stack/README.md#6-the-spike).
Candidates: **A** Chromium Views + Mac AppKit bridge; **B** full AppKit shell
owning the window (Crest/Dia shape). One-day probes: GPUI, Qt. Rune on paper.

## Done (2026-11-07)

- **Rune on paper.** No accessibility work in the latest commits (all dated
  2026-11-07; none mention AccessKit, VoiceOver or screen readers). Rune stays
  out, as the plan says.
- **Pinned Helium.** `~/chromium-build/helium-macos` at tag `0.21.1.1`
  (commit `37efe2c`, submodule `helium-chromium` `42da6c5`). Not yet fetched
  or built.
- **Toolchain.** Xcode 27.2, Python 3.13 shim at `~/chromium-build/shims`
  (Helium's scripts need `requests` and `pillow`, which only 3.13 has here),
  sccache 0.19 installed for rebuilds, quilt, zstd, wget, coreutils present.
- **Harness.** [scripts/measure.py](scripts/measure.py): launches a browser
  with a throwaway profile, settles, then measures process roles, RSS and CPU
  from cumulative CPU time. It never touches a real profile.
- **First baseline** (installed Helium 0.16.2.1, `about:blank`, 60 s settle,
  300 s window, M2 Max): [baseline/helium-0.16.2.1-blank.json](baseline/helium-0.16.2.1-blank.json)

  | Measure | Value |
  | --- | --- |
  | Processes | 9: browser, 2 crash reporters, GPU, network, storage, 3 renderers |
  | RSS total | 1,025 MB (shared pages double-counted) |
  | CPU at rest | 0.52% of one core |
  | Largest renderer | 220 MB, likely the bundled uBlock Origin extension |

  This is not the spike baseline. That must come from our own 0.21.1.1 build
  with identical flags, on the slowest supported Mac (decision D7).

## In progress

- **Open items, all measured:** [REPORT-open-items.md](REPORT-open-items.md)
  (A vs B edit loop, prebuilt CEF, gate limit, build hosting, release
  build, Spotlight and Time Machine). Release build done 2026-11-09 02:47:
  864 MB, 0.21% of a core, zero idle frames, all codecs.

- **Founder approved the build** (2026-11-07 17:35).
- **Sources fetched.** Helium 0.21.1.1 is **Chromium 157.0.8103.38**. The
  base and Mac archives (3.2 GB) downloaded in under a minute.
- **Dev build done** (17:39–20:53, two passes): `scripts/build-helium.sh`,
  logs `logs/helium-build.log` and `logs/helium-build-2.log`. Helium's `dev`
  mode writes a **component build** (`is_component_build=true`) into
  `build/src/out/Default`, with sccache. That is the agent-loop build.
- **Release build running** (started 20:59): `scripts/build-helium-release.sh`
  uses Helium's own `write_gn_args arm64 release`, so the flags match what
  Helium ships. It differs from the dev build in exactly two lines:
  `is_official_build=true` (link-time optimization) and `chrome_pgo_phase=2`
  (profile-guided optimization; the Mac arm64 profile came with the sources).
  Output `build/src/out/Release`, log `logs/helium-release-build.log`.
  **Paused 22:14** at step 23,713 of 74,379 (`kill -STOP` on siso, PID
  85015; resume with `kill -CONT 85015`). The Mac was unusable at load
  average 929. Correction (22:55): siso was capped at 12 local jobs (its log:
  `Local:12`). The rest came from Spotlight indexing the fresh build output
  (30+ indexer processes) and other work on the Mac (OrbStack 2–3 cores,
  Ollama's model server about 2 cores). With no build running, load was 206.
- **Dev-build baseline** (component build, `about:blank`, 60 s settle, 300 s
  window): [baseline/helium-0.21.1.1-component-blank.json](baseline/helium-0.21.1.1-component-blank.json).
  9 processes, 1,795 MB RSS, 1.76% of one core. One renderer alone used
  631 MB and 1.1%, likely uBlock Origin loading its lists. A component build
  inflates memory and startup, so this is **not** a gate number; the release
  build gives that. This run also lacked the visible-window flags (below).
- **Frame counting works without code hooks.** [scripts/frames.py](scripts/frames.py)
  launches with Chromium's startup tracing and counts, inside the window,
  frames drawn (`Display::DrawAndSwap`), display-link wakeups
  (`CVDisplayLinkCallback`) and frames per compositor (`PipelineReporter`, by
  process: browser = Browser UI, renderer = page).

  | Run (component build) | Drawn frames | Display-link wakeups |
  | --- | --- | --- |
  | Control: CSS animation, 15 s | 1,800 (120 a second) | 3,600 |
  | `about:blank` at rest, 60 s after 30 s settle | **0** | **0** |

  [baseline/frames-0.21.1.1-component-blank.json](baseline/frames-0.21.1.1-component-blank.json).
  Stock Helium meets the zero-frames-at-rest budget on a blank page.
  Input-to-pixel latency is a separate gate; it needs the `EventLatency`
  trace events, not yet wired.
- **Candidate A's edit loop, first measurement** (dev component build,
  2026-11-07 22:40, release build paused, logs `logs/views-loop*.log`). One
  constant in `toolbar_view.cc` changed (6 → 7) and changed back:

  | Build | Time | Steps |
  | --- | --- | --- |
  | No change, cold file cache | 207 s | 0 |
  | No change, warm | 60 s | 0 |
  | One-line change | 178 s | 2: compile the file, relink `libchrome_dll.dylib` |
  | Change reverted | 94 s: compile ~35 s, relink ~57 s | 2 |

  A would fail the proposed 60 s limit today (not yet decided). Siso's own scheduling takes
  1.3 s; the rest of the fixed minute is file checking. Spotlight indexes
  `~/chromium-build` (29 indexer processes running) and Time Machine
  includes it: excluding both is the first fix to try, then `symbol_level=0`
  for a shorter relink. Neither tried yet.
- **GPUI and Qt one-day probes: done.** Both used a WKWebView as the
  stand-in for Chromium's page view; re-check on Helium.

  | | GPUI 0.2.2 | Qt Quick 6.12 |
  | --- | --- | --- |
  | Page hosted, resizes | PASS | PASS |
  | Toolkit popup drawn over the page | **FAIL** | **FAIL** |
  | Popup as a separate window over the page | PASS (child window via objc2) | PASS (bound window); `Popup.Window` does not follow moves |
  | Focus page → toolkit | FAIL without a fix; one-line `makeFirstResponder` fix works | PASS, two glue gaps |
  | Toolkit shows a stale focus ring | yes | yes |
  | Idle frames | 0 | 0–2 a minute |
  | Idle CPU, app process | ≈ 1.4% of a core (one noisy run) | ≈ 0.3–0.4% |
  | App process RSS | 107–113 MB | 133 MB (60 MB footprint) |

  Both confirm the research: a custom toolkit can host the page, but every
  overlay on the page must be its own window, and focus needs glue code.
  Reports: [GPUI](probes/gpui/REPORT.md), [Qt](probes/qt/REPORT.md).

## Lessons from setup

- Helium's `dev.sh` is written for **zsh**. It finds its root from `$0`, which
  zsh sets to the sourced file's path and bash does not, and quilt's options
  live in an alias. Under bash the patch folder resolved one level too high
  and quilt reported "No series file found". The runner now uses zsh.
- Xcode 27.2 ships without the **Metal Toolchain**; Helium's docs require
  it. Installed mid-build with `xcodebuild -downloadComponent MetalToolchain`
  (Metal Toolchain 27B47). The build runs with `-k 0`, so check its failure
  list at the end for any Metal step that ran before the install.
- First build pass (17:39–18:43): 31,799 steps done, **2 failed**. ANGLE's
  Metal shaders ran before the toolchain install. Dawn's Tint generator hit
  "go1.20.7 does not match go tool go1.26.6": `~/.zshenv` exports
  `GOROOT=/usr/local/go` (an old Go), which overrides Dawn's bundled Go. The
  runner now uses `zsh -f` and unsets `GOROOT`; the person's shell config is
  untouched. Second pass resumed incrementally (`logs/helium-build-2.log`).
- Probe agents could not take screenshots (no Screen Recording permission)
  and lost runs when the Mac was in use or locked. Later UI probes: one test
  screenshot first, and run while the Mac is idle with auto-lock off.
- **Covered windows fake a perfect score.** Chromium on Mac marks a page
  hidden when its window is covered (here by the person's VS Code) and then
  draws nothing: the first animation control showed 3 frames instead of
  1,800. Both harness scripts now always pass
  `--disable-backgrounding-occluded-windows` and
  `--disable-features=MacWebContentsOcclusion`. Any gate run needs a positive
  control first, so a zero means "nothing to draw", not "drew nothing".
- **A full build plus Spotlight plus the founder's other work saturates the
  Mac.** siso already caps itself at one local job per core (12). The extra
  load came from Spotlight indexing the build output and from OrbStack and
  Ollama. Full builds belong overnight or on another machine, with the
  build tree out of Spotlight.
- `--trace-startup` writes Perfetto's binary format by default; add
  `--trace-startup-format=json` to read it with plain Python.
- `he setup` merges the patch series (renaming `series` to `series.merged`)
  before quilt runs. A failed setup must not be rerun whole: run
  `push configure` instead.

## Next

1. Release build finishes: run `measure.py` and `frames.py` on it. That is
   the spike baseline on this Mac (the gates still need the D7 machine).
2. Wire input-to-pixel latency from `EventLatency` trace events, with a
   control (a key press into a text field).
3. Week 2: candidates A and B.

## Machine

M2 Max, 12 cores, 96 GB, 563 GB free at start. Not the slowest supported Mac:
performance gates must be re-run on that machine (D7, proposed M1 8 GB).
