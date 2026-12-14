# Final round: the last 19 picks to accepted

The ledger (`node scripts/ux/ledger.cjs status`) shows 27 of the 46 picks accepted. The rest are blocked by three things:
four views measure red, eight felt scores were given before the fix rounds cut those screens, and ten cold finds were
never redone after their fix (two are new moments). Repo `~/Developer/dunton`, work folder `.work/browser-redesign/one/`.
Run every script from the repo root with `NODE_PATH=/Users/afurculita/Developer/workspace/node_modules`.

Rules for everyone: no git, never `pkill -f` or `killall`, never edit core, kit or scripts (needs go in
`core/REQUESTS.md` as `R-final-<n>`), plain words, report at most 10 lines.

## Job H: cut a red view to amber (builders)

Your list names the view, the surface and the number. Red is above the line; reach the line or below:
overlay 30, dialog 32, side panel 35 (`scripts/ux/heft-core.js` BANDS). The block lines are in
`review/final/measure.log` (grep your view).

- Cut by **removing**: repeated words, a second control that does what another already does, a summary that restates
  the list, a glossary, a footnote. Never shrink text, never hide content behind a new toggle, never add a control.
- Keep the design's voice, its § 4 wording (`review/SYNTHESIS.md`), its Reach moments and its truth (a line never
  says what the screen contradicts). Reserved attributes stay the frame's.
- Find the heavy parts with `node scripts/ux/measure.cjs --variants <view>.<letter> --states <id> --fresh` (it prints
  the per-part reasons). Re-measure after each cut.
- Then `.work/browser-redesign/one/verify.cjs --variants <view>.<letter> --no-heft --quick`, `scripts/ux/reach.cjs
  --variants …` and `scripts/ux/gone.cjs --variants …`: all must stay at 0 problems.
- Report: before → after Heft per state, what you removed, check results.

## Job F: felt score (reviewers)

Read `briefs/blind-review.md` § Tools, § Stage 2 (the felt part only) and § Rules. You score how heavy a screen feels,
1 (nothing to cut) to 5 (bloated), as a person who has never seen Dunton. Look with
`node .work/browser-redesign/one/review/shot.cjs` on the state at 1440 and 960. Do not read the view's source, its notes
or any earlier review: you are blind. Record each score once:
`node scripts/ux/ledger.cjs felt <view/letter> <state> <your reviewer name> <score> "<what you would delete; - if nothing>"`.

## Job C: cold find (reviewers)

Read `briefs/blind-review.md` § Tools for `review/drive.cjs`. For each row: open the variant at the moment's state as
the persona, and try to reach the setting from what the screen shows, with no hint beyond the persona's goal (the
setting's `need` words in `core/settings.js`, said the way that person would say it). Pass = at most the declared
steps + 1, no wrong turn, your confidence 4 or 5, and you can say what the change applies to (this tab, this space, this
Profile, all Profiles). Record:
`node scripts/ux/ledger.cjs cold <setting> <moment> <view/letter> <your reviewer name> pass|fail "<exact words on screen at the turn that mattered>"`.

## Lists

**H1 (Opus):** 21-route-conflict/d dialog (explicit, cross-profile; about 34.6) · 51-lease-grant/d dialog (requested,
narrowed; about 37.1).
**H2 (Opus):** 16-knowledge/d side panel (browse-and-search; up to 40.8) · 34-glance-archive/a overlay (populated at
960; 33.4).

**F felt states (each Fable reviewer scores all six):** 08-shape/d settings-mixed · 43-isolation/d clear-data ·
14-restore/d ws · 22-external-link/d cue · 53-brokered-actions/d navigate · 53-brokered-actions/d submit.
**F felt states (each Opus reviewer scores both):** 50-run-context/a restricted · 19-provider-binding/a bound.

**C rows** (setting · moment · variant · persona):

| # | setting | moment | variant | persona |
| --- | --- | --- | --- | --- |
| 1 | search.engine | typing | 07-command/d | Arc user |
| 2 | frame.space | space-menu | 11-spaces/b | Keyboard only |
| 3 | launch | reopened | 14-restore/d | Arc user |
| 4 | ai.project | sensitive | 17-workbench/e | Arc user |
| 5 | ai.space | bank-work | 03-home/d | Chrome newcomer |
| 6 | routes | why-here | 23-route-announce/d | Chrome newcomer |
| 7 | routes | saved-rule-correction | 24-route-rules/g | Arc user |
| 8 | links.external | as-tabs | 30-window-glance/d | Chrome newcomer |
| 9 | signin.offer | stop-asking | 12-create-profile/g | 65 years old at 1024 |
| 10 | ai.space | bank-work | 17-workbench/e | Keyboard only |

Reviewer `fable`: felt (Fable list) + C rows 1–5. Reviewer `fable-fresh`: felt (Fable list) + C rows 6–10.
Reviewer `opus`: felt (Opus list). Reviewer `opus-fresh`: felt (Opus list).
