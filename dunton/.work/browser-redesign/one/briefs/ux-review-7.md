# UX review 7: the other three layouts, and onboarding

The founder decided (2026-11-04): all four layouts stay — **Tab strip**, **Vertical tabs**, **One row** and
**Sidebar only**. During onboarding the person picks the layout that is the default for all their spaces; a space or a
Profile can still override it later. Six review and build rounds polished the Sidebar only. The other three layouts
must now reach the same bar, and onboarding must ask the layout question well. This round is **review only**: do not
edit any file outside your own review file and scratch folder.

Repo `~/Developer/dunton`, work folder `.work/browser-redesign/one/`. Run scripts from the repo root with
`NODE_PATH=/Users/afurculita/Developer/workspace/node_modules`. No git, never `pkill -f` or `killall`.

## The bar

Best browser UX in the industry. Compare against Arc, Safari, Chrome, Edge, Zen and Dia by name where it helps
(Chrome and Safari for the tab strip, Edge and Zen for vertical tabs, Safari's compact one-row mode for One row).
Slight confusion is a failure. A screen that is correct but heavy, busy, inconsistent or dull is a failure too. Judge
what a person sees and feels, not what the code intends.

## How to look

- `node .work/browser-redesign/one/review/shot.cjs <view>/<letter> --layout <strip|vtabs|onerow|sidebar> [--states a,b] [--width 1440|1024] --out <your scratch>`
  (`--list <view>` lists states). Look at 1440 and 1024.
- `node .work/browser-redesign/one/review/drive.cjs <view>/<letter> <state> --layout <layout> --out <your scratch> "click:Label" "key:Meta+K" …`
  to walk a flow (the header of `drive.cjs` explains the steps).
- The picks are in `review/final/picks.txt` (`view.letter`). Review the picks only. Put a layout you review next to
  the Sidebar shot of the same screen when you need the reference: the Sidebar is the polished one.
- Also open the whole thing once: `index.html` with the Recommended preset (headless Playwright, file:// URL), switch
  layout from the Browser menu › Layout…, and click around like a person on their first afternoon.

Look for: what is worse in this layout than in the Sidebar (the same screen, the same task); chrome weight and what it
takes from the page; where the Project, the space, the Profile, the site controls and the Library live and whether a
person can find them; tab overflow (many tabs, long titles); the address bar and ⌘K placement; notices, sheets and
menus that were placed for the Sidebar and now sit wrong; keyboard order (Tab, F6); wording; visual polish (type
scale, spacing rhythm, alignment, colour, icons).

## Report: `review/ux7/<your name>.md` (at most 160 lines)

1. **Verdict per layout you own**: yes / almost / no, with a felt score (1 calm – 5 bloated) for: at rest, many tabs,
   a menu or sheet open, ⌘K.
2. **Top problems, ranked by harm (10–15).** Each: where (layout, view/letter/state, or "frame"), what the person sees
   (exact words, screenshot path), why it hurts (the law or the better browser), the fix (concrete and the smallest
   that solves it), and who owns it (`core/frame.*`, `core/layouts/*.css`, `core/settings-page.js`, or the view file).
3. **Three big moves** that would raise this layout (or onboarding) as a whole.
4. **Keep:** three things that already work and must not be lost.

Fixes must keep the existing rules: off means gone, every setting reachable from where it is needed (Reach), no
red Heft, the § 4 wording in `review/SYNTHESIS.md`, and the design bans (no pulsing-dot pills, gradient text,
sunset/default-blue, blobs, card-edge stripes, box-in-box, lorem, Instrument fonts; no rulers or plain divider lines).
The founder's decisions stand: the page frame is a raised card with a soft shadow and no line between chrome and page;
Projects are subtle, never a mode; secondary buttons are plain text and the main button is last.

## Reviewers

- **opus-strip-onerow**: Tab strip and One row, over all 46 picks.
- **fable-vtabs**: Vertical tabs, over all 46 picks.
- **fable-onboarding**: the first run, start to end, in each layout: `00-first-run.a`, `01-default-browser.g`,
  `08-shape.d`, `42-profile-import.a`. Main question: does the person understand they are choosing the layout for
  **all their spaces**, can they tell the four layouts apart before choosing, can they see what they chose, and do they
  know they can change it later (and per space)? Also: is the order of the questions right, is anything asked that
  could wait, and does the first window after onboarding look like what they picked?

CONTEXT ECONOMICS: cost = context × turns. Batch tool calls, combine shell commands, look at each screenshot once,
read large files with grep or offset+limit. Your scratch folder is named in your prompt; use only that. Hard budget:
about 60 tool calls; if you run out, write the report with what you have and mark it `budget-exhausted`.
