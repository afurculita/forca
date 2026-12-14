# Calibration check of the four browser replicas (request R-3)

Repo: `~/Developer/dunton`. Heft is our bloat measure (0–100, lower is calmer). Dunton's frame at rest may be at
most the matching real browser + 5. That rule is only as honest as the replicas of the real browsers.
Nobody has checked the replicas against the real browsers yet. You do that.

## Read

- `scripts/ux/calib/{chrome,safari,arc,edge}.html`, `replica.css`, `replica.js`, `references.json`.
- `scripts/ux/heft-core.js` (how each part is scored) and `scripts/ux/measure.cjs` (how to run it).
- `one/core/REQUESTS.md` R-2 and R-3 (context only).
- `docs/product/16-heft-and-reach.md` § calibration, if present.

## Task

1. For each browser, list every control and label visible at rest in a fresh default install on macOS:
   one window at 1440 × 900 and at 960 × 700, one tab open on an ordinary page, no extensions, default
   settings. Versions: Chrome 141, Safari 26 with the Compact tab layout, Arc 1.70, Edge 141 with vertical
   tabs on. Give each item its approximate size and where it sits, and mark your confidence (sure / likely /
   unsure). There are no real screenshots on disk; say plainly where you are working from memory.
2. Compare with each replica. Fix the replica to match the real browser (`scripts/ux/calib/` only).
3. Re-measure the replicas and write the new numbers into `references.json` the way `measure.cjs` does.
4. Felt dry run: rate each replica and each Dunton frame at rest (`one/index.html`, the four frames, default
   config) on the felt 1–5 scale in `docs/product/16-heft-and-reach.md`, one line of reason each.

## The one rule

Make each replica match the real browser, whatever that does to Dunton's pass or fail. Do not look at
Dunton's numbers until the replicas are fixed. A replica tuned to make Dunton pass is worse than no replica.

## Output (at most 50 lines)

Per browser: the controls you added or removed and why, the old and new Heft at both widths. Then the felt
ratings. Then one line on R-2: does One row pass against the corrected Safari replica, yes or no.

No git. Long commands under `timeout 600`. If Playwright cannot start in your sandbox, say so and stop
after step 2.
