---
surface: platform
contract_status: proposed
delivery_status: in progress
---

# Heft and Reach

## The promise

Dunton should feel lighter than the browser a person already knows, and every setting should be easy to find at
the moment it is needed. Two numbers make those promises checkable:

- **Heft** says how heavy a screen feels when you look at it. Lower is calmer. 0 to 100.
- **Reach** says how easily a person gets to the setting they need, right when they need it. Higher is better. 0 to 100.

A machine measures both from the page itself, so nobody types a number by hand. People check what a machine
cannot: how heavy a screen feels, and whether a setting can be found without help. This document is the permanent
definition. The working spec lives in `.work/browser-redesign/consult/synthesis.md` §2a–§2b. The code lives in
`scripts/ux/`.

## Heft

### The eight parts

Heft adds eight parts. Each part has a weight. Each is scored from 0 to 1 on a ramp: below the ramp's low end it
costs nothing, above its high end it costs the full weight.

| Part | Weight | What is counted | Why it matters |
| --- | --- | --- | --- |
| Territory | 20 | How much of the window Dunton's own interface covers | The page is why the window exists |
| Controls | 18 | Buttons, fields, tabs and links. A row of three or more alike counts as one plus a little | Ten tabs read as one row; ten different buttons are ten decisions |
| Words | 15 | Words Dunton writes. The person's own titles and names count a quarter | Reading you did not ask for is the clearest sign of bloat |
| Choices | 12 | The largest set of options for one decision on screen. Tagged sets and sets Heft finds itself (lists, menus, tab lists, trees) both count; the larger wins | Deciding takes longer with every option in front of you |
| Colours | 8 | Distinct colour families beyond the one identity colour | Each new colour is one more thing to decode |
| Small text | 10 | Share of text smaller than 12 px | Fine print says "there is more here to work out" |
| Nesting | 9 | Boxes inside boxes | Every box in a box adds a "where am I" step |
| Signals | 8 | Dots, counts and badges, plus anything that keeps moving | Each asks for attention while you do nothing |

Thumbnails count as one box. The person's own titles and names count a quarter, and only when the words really are
their data.

**What is not Dunton's interface.** Heft measures Dunton's own interface, never the person's content. A web page is
content, whether it fills a tab, sits inside a Glance, is re-rendered for reading, or is a Run's result text. The core
marks such a region; a view cannot mark one itself. The measure skips a region only while it is exactly what the core
made. Everything around it is measured: the Glance bar, the reading controls, the Run page around the result.

**Proof, not trust.** Every other exemption (a favicon, the window buttons, the dialog scrim, the Profile mark, the
toast, the review tools) counts only where the page's structure shows the core put it. A tag in the wrong place is a
violation that fails the run. Interface drawn outside the simulated window is a violation too.

**Text size.** Body text and labels need 13 px. Metadata (times, counts, hints, keyboard keys) may be 12 px when it
is tagged as metadata. Anything smaller is a violation.

### Budgets

Each surface has its own budget.

| Surface | Green | Amber | Red |
| --- | --- | --- | --- |
| Frame at rest | 12 or less | 20 or less | above 20 |
| Page | 25 or less | 40 or less | above 40 |
| Overlay or palette | 20 or less | 30 or less | above 30 |
| Dialog | 22 or less | 32 or less | above 32 |
| Side panel | 22 or less | 35 or less | above 35 |
| Band under the address | 20 or less | 30 or less | above 30 |
| Window with a task surface open | 32 or less | 45 or less | above 45 |

The frame at rest also has a second limit. **The whole window at rest must be no heavier than the calmest familiar
browser of the same shape, plus 5.** A person who picks vertical tabs is compared with Edge's vertical tabs. A
person who picks one row is compared with Safari. Being "Dunton green" means being quieter than the calmest
browser of the shape you chose. The comparison is fair: one ordinary tab on both sides, the same window width
(1440 or 960), both setups.

**A surface is budgeted by what it does, not where it sits.** Anything that is modal or keeps keyboard focus inside
itself is measured as a dialog, even when it floats like an overlay. Overlays, bands and side panels never take
focus away from the page.

Every screen is measured in two setups, and both must pass:

- the **default**: Tab strip, a plain space (no kit, nothing remembered), every AI switch off, new tabs show Home;
- the **heaviest**: Vertical tabs, a space that is a Project with every "Set up this space…" item on, Answers and Agent
  Runs on, both learned slots full ([ADR-0034](../decisions/ADR-0034-browser-shape.md) items 18 and 20).

The heaviest setup also runs two cases: two context triggers firing on one page, and a third tool that has earned a
learned slot while both are full.

A required consent fact stays even if it costs points. An example is a Run's access to tabs. Cut duplicates and
decoration first.

### Calibration

You cannot measure a real browser's own buttons from a web page. So `scripts/ux/calib/` holds four DOM replicas,
one per shape, each with one ordinary tab: Safari 26.4 Compact (One row), Chrome (Tab strip), Arc (Sidebar) and
Edge with vertical tabs. They are measured at 1440 and 960 wide, with the same code. Their numbers become the
references for the rest rule. A replica is fixed only when its sources show it is wrong, and it is never moved to
rescue a variant. Our text-size rule does not apply to replicas (Edge's tab labels are 12 px).

The founder decided on 2026-10-28: no real-browser screenshots. The replicas stand on Astra's source-based
corrections (`scripts/ux/calib/CALIBRATION.md`). If a Dunton frame at rest ever lands within 2 points of its
limit, the replicas get a quick visual check first.

| Replica | v1, first pass (1440 / 960) | v2, corrected (1440 / 960) | Dunton at rest, one tab (limit) |
| --- | --- | --- | --- |
| Safari 26.4 Compact | 0 / 0 | 3.6 / 3.6 | One row 0 (8.6) |
| Chrome | 14.3 / 14.3 | 5.9 / 5.9 | Tab strip 1.3 (10.9) |
| Arc | 19.2 / 19.2 | 4.9 / 4.9 | Sidebar 1.3 (9.9) |
| Edge, vertical tabs | 7.6 / 7.7 | 11.7 / 11.7 | Vertical tabs 1.3 (16.7) |
| Edge, everything on | 37.8 / 39.9 | dropped: not a rest reference | — |

### Felt Heft

Two reviewers who did not build the screen each look at it alone for five seconds, at 1440 wide in Cream. Neither
sees the measured number. Each scores how heavy it feels, from 1 (calm) to 5 (crowded), and names up to three things
they would delete. Felt scores are recorded with `scripts/ux/ledger.cjs felt`; an author cannot score their own work.

- Only the latest score from each reviewer counts. A reviewer who scores the same screen again replaces their old score.
- The felt band comes from the mean of the two: 1–2 green, 3 amber, 4–5 red. Any single 5 is red.
- When the two scores differ by 2 or more, a third reviewer looks before the band counts.
- **The worse band wins.** A screen is as heavy as the worse of its felt band and its measured band.

Each screen then has one status (`ledger.cjs status`). See [Acceptance](#acceptance).

## Reach

### The score

```text
Reach = 30·Steps + 20·In place + 15·Words + 15·Cold + 10·Undo + 10·Backstop
```

| Part | Full marks | Partial | Nothing |
| --- | --- | --- | --- |
| Steps | 0–1 actions before the control | 2 → 0.75, 3 → 0.4 | 4 or more |
| In place | Changed where the need arose, showing the value and where it comes from ("Vertical tabs · Same as Studio") | Value without source 0.75; through the palette 0.5 | Only in Settings |
| Words | The control's name uses the person's own words, and no banned word | Only the row around it does: 0.5 | Neither |
| Cold | A reviewer found it without being told | — | Failed, or not yet reviewed (shown as "pending") |
| Undo | Undo shows within 400 ms, puts the value back and returns focus | — | No undo, or another scope changed |
| Backstop | Settings search and the palette both find it by every one of its need phrases | One of the two: 0.5 | Neither |

Each setting has moments of need. A moment is a real situation, such as "my tabs shrank to icons". The score is
for one setting at one moment. A moment's score is its worst run across the four frames and both window widths.

**Targets.**

- A primary moment needs 80 or more.
- Every other moment needs 60 or more.
- The keyboard path needs 8 Tab stops or fewer.
- A failed or missing Cold find caps the moment at 59 (shown as "pending" until a reviewer records one).

**Product Reach** is the mean over the primary moments, with the lowest score shown beside it.

### What the machine checks

`scripts/ux/reach.cjs` replays every moment in a fresh page. It checks:

- every setting a screen offers has a moment, every moment names a real screen, and every screen that owns a
  setting offers it;
- every target is visible and uncovered before it is clicked;
- the value lands where the moment says, and nothing else changes: the whole settings store is compared before and
  after, and only that one setting, at that one scope (and site), may differ;
- "in place" scores full marks only when the control's own menu or row shows where the value comes from;
- Undo shows in time, puts the whole store back and returns focus;
- keys alone do the same job;
- Settings search and the palette find the row by every need phrase;
- the row's Settings path works.

The runner never calls a setter itself.

### Cold find

Cold find is the human part. A reviewer who did not build the screen gets one sentence in a person's words. The
sentence describes a symptom, not a setting name. Before acting, the reviewer says what they expect to change.
Afterwards, they say what changed and how to put it back.

The find passes only when all of these hold:

- the reviewer takes at most one step more than declared;
- they make no wrong turn;
- their confidence is 4 or 5;
- they say the right scope: this tab, this space, this Profile, or All Profiles.

A correct click with the wrong expectation fails.

Each find is played as one of four people:

- **Chrome newcomer**: the default setup; tries what Chrome would have.
- **Keyboard only**: keys only, no pointer.
- **Arc user**: tries ⌘K first.
- **65 years old at 1024**: a 1024-wide window; reads every label.

The reviewer records the result with `ledger.cjs cold` and quotes the exact words on screen at the turn that mattered.
The briefs are `.work/browser-redesign/one/briefs/final-round.md` § Job C and `blind-review.md`.

### Off means gone

With a feature off, no screen shows or names it. `scripts/ux/gone.cjs` checks every screen in every state and frame
with all AI off, with only Answers on, with only Agent Runs on, with each of the eight AI features off on its own, and
with each "Set up this space…" item off on its own, in each built-in kit (Browse, Research, Build, Banking). A "needs …
on" card may appear only when the person followed their own route to the tool (a palette search, a deep link, a Thread
link); Dunton never shows it unasked (ADR-0034 item 21).

Turning AI on is offered in two places only (ADR-0034 item 22): Profile settings, and the separate Answers choice. That
choice appears at first run and in Create Profile. "Set up this space…" can only turn AI off in a space (item 15). The
core marks the choice's place; no other screen can get one. Those moments are scored on Words and Backstop alone, with a
target of 55.

The 2026-11-04 amendment adds five moments: "set up this space", "save as a kit", "make this a Project", "turn on
Lens reading here", and "unpin something".

## What blocks a change

Any one of these blocks a change:

1. a red at a screen's quiet or task state, on any surface or on the whole window;
2. a window at rest above its shape's reference + 5, in any frame;
3. Heft up 3 or more points with no reason given (reviewers check this in the ledger; the measure does not yet);
4. boxes nested three deep;
5. text below 13 px for body and labels, or below 12 px for metadata;
6. a felt mean of 4 or more, or any 5;
7. a moment below its target (80 for a primary moment, 60 for any other), a path that does not replay, or off means
   gone failing;
8. console errors, sideways overflow, a control cut off at 1440 or 960, or a window that scrolls;
9. missing or stale measurements;
10. a measurement violation: an exemption the page's structure does not prove, or interface outside the window.

Only a founder-signed exception on the row lifts a block. Amber passes when its reason is written down.

### Acceptance

`ledger.cjs status` gives every screen one status. Code decides it, not a person:

- **blocked**: the measure recorded a block, or the final band is red (the worse of measured and felt), or a Reach
  moment fails (it did not replay, or it scored below its target).
- **needs review**: nothing blocks, but a felt review or a Cold find is still missing.
- **accepted**: nothing blocks and nothing is missing.

`ledger.cjs status` exits with code 1 while any screen is blocked.

## The ledger

Every measurement is appended to `.work/browser-redesign/one/ledger/*.jsonl` (Heft, Reach, felt, Cold). Nothing is
edited after it is written. Each row keeps the file hash of what was measured. `measure.cjs --verify` fails when
current code has no row, so a change is always measured. Nobody types a number into the ledger by hand: the scripts
write Heft and Reach rows, and people add felt and Cold rows only through `ledger.cjs`. The page reads the summary
from `ledger/latest.js`.

## How to run the checks

Run every command from the repo root, with the workspace's node modules on the path:

```sh
export NODE_PATH=/Users/afurculita/Developer/workspace/node_modules
```

| Command | What it does |
| --- | --- |
| `node scripts/ux/measure.cjs` | Measures Heft for every variant, state, frame, width (1440, 960), theme, density and setup. Writes `heft.jsonl`. Exits 1 when anything blocks. |
| `node scripts/ux/measure.cjs --views 03-home/d --states <a,b>` | Re-measures only those views (or one variant) and states. The ledger keeps the other rows. |
| `node scripts/ux/measure.cjs --rest` | Checks only the frame at rest against the replicas. |
| `node scripts/ux/measure.cjs --verify` | Fails when any checkpoint has no row for the current files. |
| `node scripts/ux/measure.cjs --calib` | Measures the browser replicas and writes `scripts/ux/calib/references.js`. |
| `node scripts/ux/reach.cjs [--views …] [--quick]` | Replays every Reach moment by pointer and by keys. `--quick` runs 1440 only. Writes `reach.jsonl`. |
| `node scripts/ux/gone.cjs [--views …]` | Checks off means gone in all 11 setups. `--bites` turns everything on and must fail. |
| `node .work/browser-redesign/one/verify.cjs [--views …] [--quick] [--shots <dir>]` | Checks every screen for errors, overflow, cut-off controls and scrolling, then runs `measure.cjs --verify`. `--no-heft` skips that last step. |
| `node scripts/ux/ledger.cjs felt <view/letter> <state> <reviewer> <1–5> "<what to delete>"` | Records a felt score. |
| `node scripts/ux/ledger.cjs cold <setting> <moment> <view/letter> <reviewer> pass\|fail "<words on screen>"` | Records a Cold find. |
| `node scripts/ux/ledger.cjs status` | Prints each screen's status. Exits 1 while any screen is blocked. |

`--views` takes view ids (`03-home`) or one variant (`17-workbench/c`); `--variants 03-home.e,03-home.f` takes a list.

## Current result

The browser redesign round closed on 2026-10-31. The logs are in `.work/browser-redesign/one/review/final/`.

| Check | Result | Log |
| --- | --- | --- |
| verify | 10,944 checks, 0 problems; every module has a current Heft row (46 variants) | `verify.log` |
| Reach | 49 of 49 moments pass, 0 gaps | `reach2.log` |
| Off means gone | 20,064 checks in 11 setups, 0 problems | `gone.log` |
| Heft ledger | 58 variants, Typical 14.2, Worst 41, 47 of 47 views checked, 79 moments pending | `measure.log`, last line |

The 58 variants include designs that were not picked. The pending moments belong to them: a pending moment on a pick
would make it "needs review".

**Final status** (`ledger/latest.js`, 2026-10-31 07:20 UTC): **46 of 46 picks accepted. 11 green, 35 amber.** The picks
are listed in `.work/browser-redesign/one/review/final/picks.txt` and in the
[browser sitemap](../sitemap/browser/_redesign-picks.md).

## Version history

| Version | Date | Change |
| --- | --- | --- |
| Heft v1, Reach v1 | 2026-10-28 | First definition and first calibration pass (wave 0). References are compared at the nearest window width. An empty, unpainted overlay layer takes no territory. |
| Heft v2, Reach v1 | 2026-10-28 | API 1 freeze. Exemptions only where the structure proves the core put them, and core-issued content regions. Tagged and found choice sets combine; trees count. All indicators count. Territory of overlays, dialogs, panels and bands is a share of the window. Modal or focus-keeping surfaces are measured as dialogs. 13/12 px text limits and violations block. Rest rule with one tab per side, per width, against the corrected replicas. Reach compares the whole settings store; missing Cold caps at 59; felt worse-band rule and acceptance status. |
| Heft v3, Reach v1 | 2026-10-28 | Wave 1.5. The theme's own neutrals (ground, card, popover, muted, text) are never a hue, which fixes Paper's warm ground. A picture of a page is the core-issued `page-picture` region and is not counted; an author's own picture still counts its words and colours. Finite animations are finished before any read, so a measure never depends on timing. |
| Heft v3, Reach v1 | 2026-10-30 | No formula change. Founder decisions recorded: a frame tab title counts at a quarter in Dunton and in the replicas (already true), and a window with a live grant is scored as a window with a task, with its access bar as a band. |
| Heft v3, Reach v1 | 2026-10-31 | No formula change. The round closed with 46 of 46 picks accepted. "Acts" is now **Agent Runs** and the whole-browser scope is **All Profiles**. Added the four Cold find personas, the acceptance rule, how to run the checks, and the current result. Fixed rule 7 to match `ledger.cjs`: a primary moment blocks below 80, not 60. |
