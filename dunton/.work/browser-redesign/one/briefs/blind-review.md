# Blind review of the Dunton browser designs

You did not build these designs. You judge them as a person using a browser would. The bar is hard: **slight
confusion means the design is refused.**

Repo: `~/Developer/dunton`. Work folder: `.work/browser-redesign/one/`. Run every command from the repo root with
`NODE_PATH=/Users/afurculita/Developer/workspace/node_modules`. Variants are named `<view>/<letter>`. The letter tells
you nothing about who built it, so do not guess.

**Stay blind. Never open** `ledger/`, `NOTES-*`, `BUILD-*`, `CHECK-*`, `core/REQUESTS.md`, or anything that shows a
measured score. Do not read a variant's source or `.paths.js`. You may read `briefs/digest/<cluster>-states.md` to learn
what a state is for.

## Tools

- `node .work/browser-redesign/one/review/shot.cjs --sheet <view>`: every variant of a view on one image, quiet and task.
- `node …/shot.cjs <view>/<letter> [--states a,b] [--width 960] [--layout vtabs] [--grey] [--out <dir>]`: single shots,
  each with an `.aria.txt`. `--grey` adds the squint shot. Default states: the quiet and task states.
- `node …/shot.cjs --list <view>`: variants and states.
- `node …/drive.cjs --moments <view>/<letter>`: the settings moments, each with the person's sentence.
- `node …/drive.cjs <view>/<letter> <state> "click:Label" "rclick:Label" "hover:Label" "key:Meta+K" "type:text"`: replays
  those steps from a fresh page, prints the accessibility snapshot and one screenshot path.

Use `--out .work/browser-redesign/one/review/shots/<your name>`. Read a screenshot once; each one costs tokens.

Sheets are shot with every feature on. `drive.cjs` needs the config the `--moments` line names: pass `--config heaviest`
when it says so. If a shot shows only "Dunton shows just a browser here", it was taken with features off: retake it
with `--config heaviest` before you judge it.

## Stage 1: Triage (one reviewer per group)

For each view in your list, run `--sheet` and read its two images. Keep **the best 2** variants of the view; if it has
2 or fewer, keep them all. Judge by: can I tell what this is for at a glance, what would I press first, what would I
delete, and does it look like one calm browser. You may open up to 2 single shots per view when the sheet is too small.
Do not rate numbers here. Write `review/blind/<group>/triage.md`, one table row per view:
`view | keep | keep | why these two, in one line | why the others lost, in one line`.
The states on the sheet differ between variants; judge the design, not which state it happens to show.

## Stage 2: Full review (three reviewers per group; your list names your variants and your reviewer name)

For each variant, in its quiet and its task state:

**Felt Heft.** Run `shot.cjs --strip <view>/<letter>`: one image with the quiet state, the task state, the task state at
960, and the quiet state in squint (greyscale, blurred), plus an `.aria.txt` per state for the exact words. Read the
image once. Open a full single shot only when the strip leaves you unsure. For each of quiet and task, look for 5
seconds, then answer in this order: (1) what is this window for, in one sentence; (2) the one thing you would press
first; (3) the heaviest element; (4) squint: count the blobs that pull the eye; (5) rate; (6) up to three things to
delete, by label. Note the 960 only if it changes the rating.

| Score | Window or frame | Overlay or dialog |
| --- | --- | --- |
| 1 Empty-calm | Safari compact, one tab: nearly all page. "Nothing asks for me." | Spotlight, empty query |
| 2 Calm | Chrome at rest: familiar controls, nothing to decode | Chrome address-bar dropdown |
| 3 Settled | Arc, or Edge with vertical tabs: more browser, still one look | Raycast root list |
| 4 Busy | I scan twice before I know where to act; small grey text, badges or nested boxes pull at me | A settings dialog with three sections |
| 5 Bloated | I hesitate or look for a "simpler mode"; things compete for the first look. "I want to close it." | A wizard step with three groups of options |

Record each: `node scripts/ux/ledger.cjs felt <view>/<letter> <state> <your name> <1-5> "<things to delete>"`.
Use the real state id from `--list`. Put your ledger calls in one small `.sh` file in your shots folder and run it once.

**Cold find** (only on the variants your list marks `cold`). Run `drive.cjs --moments`, and for each moment use the
persona your list gives:
- Chrome newcomer: default config, tries what Chrome would have.
- Arc user: tries ⌘K first.
- Keyboard only: keys only, no pointer.
- 65 years old on a small laptop: `--width 1024`, reads every label.

Before acting, write what you expect to change. Then act only by what the screen and the snapshot show. Afterwards
answer: what changed, which other spaces or Projects it affected, how to put it back. **Pass:** at most the declared
steps + 1, zero wrong turns, confidence 4 or 5, and the right answer about scope. A correct click with the wrong
expectation fails. Record:
`node scripts/ux/ledger.cjs cold <setting> <moment> <view>/<letter> <your name> pass|fail "<first choice, wrong turns, confidence>"`.
`--moments` prints `setting/moment` as its first field; pass them as two separate arguments.

**Confusion.** Any moment you were unsure what a word, control or state meant, even briefly: write it down with the
exact words on screen. The Fix round works from these.

Write `review/blind/<group>/<your name>.md`, at most 80 lines: per variant, the six felt answers in one line each,
cold results, confusions; then a verdict per view, in one line: **ship, ship after named fixes, or refuse**. If your list
has both variants of a view, say which you would ship. If two views in your group disagree on how the same thing works,
name it. A variant that owns no settings moments has no Cold find: `--moments` says so, and you skip it.

## Rules

No git. Never `pkill -f` or `killall`. Change no design file. Batch tool calls, and never re-read what is in your
context. The final report is at most 12 lines.
