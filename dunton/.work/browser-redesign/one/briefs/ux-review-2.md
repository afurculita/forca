# UX review 2: the whole browser, in the Sidebar layout

The founder looked at the combined prototype and said: "many things to improve. The UX is not good at all." The
browser now opens in the **Sidebar** layout (tabs, address and controls in one left column; the page is a raised card).
Your job: find what makes it feel worse than the best browsers, and say exactly how to fix it. This round is **review
only**: do not edit any file outside your own review file and scratch folder.

Repo `~/Developer/dunton`, work folder `.work/browser-redesign/one/`. Run scripts from the repo root with
`NODE_PATH=/Users/afurculita/Developer/workspace/node_modules`. No git, never `pkill -f` or `killall`.

## The bar

Best browser UX in the industry. Compare against Arc, Safari, Chrome, Zen and Dia by name where it helps. Slight
confusion is a failure. A screen that is correct but heavy, busy, inconsistent or dull is a failure too. Judge what a
person sees and feels, not what the code intends.

## How to look

- `node .work/browser-redesign/one/review/shot.cjs <view>/<letter> --layout sidebar [--states a,b] [--width 1440|1024] --out <your scratch>`
  (`--list <view>` lists states). Look at 1440 and 1024.
- `node .work/browser-redesign/one/review/drive.cjs <view>/<letter> <state> --layout sidebar --out <your scratch> "click:Label" "key:Meta+K" …`
  to walk a flow (header of `drive.cjs` explains the steps).
- The picks are in `review/final/picks.txt` (`view.letter`). Review the picks only. Read a view's notes only when you
  need to know why something is the way it is.
- Also open the whole thing once: `index.html` with the Recommended preset (headless Playwright, file:// URL) and click
  around like a person would on their first afternoon.

Look for: what a person tries first and what happens; how long it takes to understand a screen; hierarchy and density;
the same idea looking or working differently in two places; the sidebar's ergonomics (reach, scanning, crowding,
what lives where); wording; keyboard; feedback after an action; empty, error and loading states; visual polish
(type scale, spacing rhythm, alignment, colour use, icons); views that were designed for a tab strip and now look
wrong inside the sidebar layout.

## Report: `review/ux2/<your name>.md` (at most 160 lines)

1. **Top problems, ranked by harm (10–15).** Each: where (view/letter/state, or "frame"), what the person sees (exact
   words, screenshot path), why it hurts (the law or the better browser), the fix (concrete and the smallest that
   solves it: a removal, a move, a rewording, or a redesign of that area), and who owns it (`core/frame.*`,
   `core/settings-page.js`, or the view file).
2. **Three big moves** that would raise the whole product, not one screen.
3. **Keep:** three things that already work and must not be lost.

Fixes must keep the existing rules: off means gone, every setting reachable from where it is needed (Reach), no
red Heft, the § 4 wording in `review/SYNTHESIS.md`, and the design bans (no pulsing-dot pills, gradient text,
sunset/default-blue, blobs, card-edge stripes, box-in-box, lorem, Instrument fonts; no rulers or plain divider lines).

CONTEXT ECONOMICS: cost = context × turns. Batch tool calls, combine shell commands, look at each screenshot once,
read large files with grep or offset+limit. Your scratch folder is named in your prompt; use only that.
