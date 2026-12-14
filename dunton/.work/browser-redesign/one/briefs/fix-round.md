# Fix round: make the picked designs pass

The blind reviews chose one design per view. You fix the picks in your group so a reviewer would ship them. You are
not redesigning: you make the named fixes and nothing else.

Repo: `~/Developer/dunton`. Work folder: `.work/browser-redesign/one/`.

## Read (by section; never re-read what is in your context)

`review/SYNTHESIS.md`: § 1 (your group's rows: the pick and why), § 2 (safety and truth rules), § 4 (the accepted
wording), § 5 (your fix list), and § 6 (cold finds to redo). `consult/synthesis.md` § 6, last block: the founder
decisions from 2026-10-30. `core/API.md` only where you need a method, plus the fix-round notes the core changes added.
Your group's `views/<cluster>/NOTES-*.md` § on departures, only if a fix touches them.

`core/REQUESTS.md`: the blocks `R-fix-round-2026-10-30` and `R-founder-2-2026-10-30`. Their "Views must change" and
"Contract changes" lines bind you. In short, the core now does:
- the wording in § 4: scope captions, "Agent Runs" (the `ai.acts` row), no caption at a default value;
- a tab's title follows its page `<h1>`, so give every page view a plain heading;
- one frame Project menu that holds "AI in this Project": remove any second menu a view draws for it;
- a grant picker, `DuntonKit.accessPicker`: "Read and fill" or "Also send", default "Also send", read as
  `ctx.runAccess`; a page step when the person starts a Run, a dialog when a working Run asks;
- `status({ leaseTabs, leaseStop, leaseEnd })`, so the Run's tab is marked and Stop works from any tab;
- `openSettings({ scope })`; `signin.offer` is owned by 12, so every 12 pick declares the row and a moment;
- Run-only views never mount with Agent Runs off, so their `ai.on` checks are dead code: remove them.

## Rules

- Only picks. A runner-up stays as it is, so the founder can still compare it in the prototype.
- Fix what § 5 lists, and what the integrator's core notes say your views must change. A new control, panel or
  feature is out of scope; if a fix seems to need one, write it in `views/<cluster>/FIX-NOTES.md` and move on.
- A picked design rated red on one state: cut that state to amber by removing, never by shrinking text.
- Wording: § 4 exactly. The switch is "Agent Runs" where there is room and "Runs" where it is tight. "Acts" and
  "Same as default" leave the screen. A tab's title is its page heading.
- Truth: a page never states what its own screen contradicts. A status line that is not true is worse than none.
- A person can stop a send from any tab. Nothing a Run does may hide its own Stop.
- You may edit any letter of a pick, including `g`. Astra gets no fix pass.
- Keep the design's own voice: no new layout ideas. Reserved attributes stay the frame's (`data-site`, `data-scrim`,
  `data-heft="identity"`, `data-heft="transient"`).
- Never edit core, kit or scripts. Requests go in `core/REQUESTS.md` as `R-fix-<group>-<n>`.
- Shared files: only ones you own for this group. No git. Never `pkill -f` or `killall`.

## Checks (from the repo root, with `NODE_PATH=/Users/afurculita/Developer/workspace/node_modules`)

After your fixes, for your picks only: `.work/browser-redesign/one/verify.cjs --variants <view>.<letter>,… --no-heft --quick`,
then `scripts/ux/reach.cjs --variants …`, then `scripts/ux/gone.cjs --variants …`. Fix what they find. For a red state you
cut, `scripts/ux/measure.cjs --variants <view>.<letter> --states <ids> --fresh`. Do not run a full measure: one final
measure runs after every group is done.

Look at your work: `node .work/browser-redesign/one/review/shot.cjs --strip <view>/<letter> --out .work/browser-redesign/one/review/shots/fix-<group>`,
once per pick, after the fixes.

## Report (at most 12 lines)

Per view: fixed, not fixed and why. Check results. Requests filed. Anything left that a reviewer would still refuse.
