# Open items — spike data (2026-11-07)

Measured on the founder's M2 Max (12 cores, 96 GB) while it also ran OrbStack
(2–3 cores) and Ollama (about 2 cores). Single runs unless noted. Raw files in
`baseline/` and `logs/`. Nothing here is a decision.

## 1. Chromium Views (A) or AppKit shell (B): how long a UI change takes

| | A: Chromium Views, dev build | B: AppKit shell on prebuilt CEF |
| --- | --- | --- |
| First setup on a fresh Mac | about 3 h full Chromium build | about 2 min: download 45 s, unpack 33 s, build 47 s |
| Fresh one-line edit in a UI code file | 41–60 s (start 8 s, compile 36 s, relink 15 s) | 2.0–3.6 s |
| Edit in a shared header | 130 s (`toolbar_view.h`, 43 files) | not measured; B's headers are its own |
| Empty rebuild, quiet disk | 10–12 s | 0.1 s |
| Empty rebuild right after a full build | 60–207 s (Spotlight indexing the output) | n/a |
| See the change | restart the browser | restart the app |

B was measured on CEF's sample app (Objective-C++ AppKit file
`simple_handler_mac.mm`), not on Swift. A was measured on
`chrome/browser/ui/views/toolbar/toolbar_view.cc`. Every edit was reverted.

## 2. Prebuilt CEF compared with Helium (runtime)

`about:blank`, window kept visible, 60 s settle, 300 s window for memory and CPU;
30 s settle, 60 s window for frames. CEF is Spotify's CEF 156.0.26
(Chromium 156.0.8078.88, published 2026-11-07), sample app in a native window.

| | CEF, Alloy style | CEF, Chrome style | Helium 0.16.2.1, installed release | Our Helium 0.21.1.1 release build |
| --- | --- | --- | --- | --- |
| Processes | 6 | 7 | 9 (2 are crash reporters) | 9 |
| Memory, sum of RSS | 449 MB | 664 MB | 671 MB | 864 MB (one renderer 248 MB, likely uBlock Origin loading lists) |
| CPU at rest, all processes | 0.86% of a core | 0.70% | 0.32% | 0.21% |
| Browser process CPU at rest | 0.72% | 0.54% | 0.11% | 0.11% |
| Frames drawn at rest (60 s) | 0 | 0 | not measured | 0 |
| Display wakeups at rest (60 s) | 0 | 764 (a hidden internal page ticks) | not measured | 0 |
| Animation control (15 s) | 1,796 frames | 1,773 frames | not measured | 1,800 |
| H.264, AAC, HEVC | **no** | **no** | yes | yes |
| VP9, AV1, Opus | yes | yes | yes | yes |
| Widevine in a fresh profile | no | no | no | no |
| Updates | weekly stable builds | weekly | Helium's releases | we rebuild |

- Helium's memory includes its bundled uBlock Origin (one 114 MB renderer).
- CEF's browser process uses 5–7 times Helium's CPU at rest. Cause not found;
  CEF lacks Helium's patches that cut calls to Google, which is one candidate.
- CEF has no Chrome autofill, passkeys or docked DevTools; its Chrome style
  carries part of Chrome's extension system (not tested). Ardia started on CEF
  and left it in October 2026 for those Chrome features
  (`inspiration/ardia/docs/ardiacore-spike.md`).
- A prebuilt engine helps only B. In A the UI is compiled inside Chromium.

## 3. The time limit for the build-loop gate

| Measured | Time |
| --- | --- |
| B, one UI code file | 2–4 s |
| A, one UI code file, quiet Mac | 41–60 s |
| A, one shared header | 130 s |
| Ardia, one engine change on a release build (their docs) | about 7 min |

At the proposed 60 s, A passes only for single code-file edits on a quiet Mac
and fails for header edits. B passes any limit down to about 5 s.

## 4. Where full Chromium builds run

| Option | Cost | Full build | Notes |
| --- | --- | --- | --- |
| This Mac, overnight, 8 of 12 cores | 0 | measuring now | dev build took about 3 h at 12 cores |
| Buy a Mac mini M4 Pro or Mac Studio | about $1.4–2.5k once (unverified) | 1.5–2.5 h (estimate) | |
| Rent Scaleway M4 Pro | €0.49/h, about €335/month | 2–3 h (estimate) | maybe a 24 h minimum (unconfirmed) |
| Rent MacStadium M4 Pro | $349/month | 2–3 h (estimate) | |
| Rent AWS EC2 Mac | about $1.23/h, 24 h minimum, about $30 a build | about 3 h (estimate) | quotas start at zero |
| GitHub runners, Helium's way | $0 public repo; about $150–220 a build private (estimate) | 20–40 h, chained jobs | |
| Linux build server (Hetzner) | — | **does not work** | Chromium's docs: remote compiling for Mac targets is Google-only |

With B on prebuilt CEF, no full Chromium build is needed until Dunton needs
its own engine patches. Sources: research agent report, 2026-11-07 (URLs in
the session; key ones: chromium.googlesource.com mac_build_instructions,
scaleway.com/en/pricing/apple-silicon, aws.amazon.com/ec2/dedicated-hosts/pricing).

## 5. The release build

Done 2026-11-09 02:47, zero failed steps. 1 h 15 min at 12 cores, paused,
then 3 h 29 min at 8 of 12 cores: about 4 h 45 min of building in all.
Official build with ThinLTO and PGO; the app is 344 MB. Measured at 02:50 on
a quiet Mac (column above).

## 6. Spotlight and Time Machine

- Spotlight had indexed 48,386 object files of the dev build and 18,241 of the
  release build. An empty rebuild took 207 s right after the full build, 60 s
  later, 10 s once indexing finished.
- Time Machine now excludes `~/chromium-build` (undo:
  `tmutil removeexclusion ~/chromium-build`).
- Spotlight: a `.metadata_never_index` marker in `out/Release` does **not**
  work; indexed object files there went from 18,241 to 49,224 while the build
  ran. The sure way is System
  Settings → Spotlight → Search Privacy → add `~/chromium-build` (needs the
  founder, about 20 s). Helium's CI turns Spotlight off for the whole disk.
