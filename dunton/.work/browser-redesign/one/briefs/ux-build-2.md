# UX build 2: make the Sidebar browser feel like one good product

The founder said "The UX is not good at all … improve it considerably". Five reviewers found why; the plan is
`review/ux2/SYNTHESIS.md`. Read: § 1 (the themes your package closes), your package in § 3, § 5 Keep, and the block
"Founder decisions, 2026-10-31 12:20" at the end. For each problem code your package closes (FF = `fable-frame.md`,
OP = `opus-projects.md`, FS = `fable-settings.md`, OA = `opus-ai.md`, FD = `fable-day.md`, all in `review/ux2/`), read
that item in its report. Repo `~/Developer/dunton`, work folder `.work/browser-redesign/one/` (the kit is one folder
up: `.work/browser-redesign/kit/`).

## Rules

- Edit only the files your package owns (§ 3). If you need a change in a file you do not own, write it in
  `core/REQUESTS.md` as `R-ux2-<package>-<n>` and work around it without hacks.
- This is a redesign round: you may change layout, wording and structure in your files, not only cut. Every change
  must make a screen easier to understand at first look. Fewer things, clearer things.
- Keep: off means gone; every setting reachable where it is needed (Reach); no red Heft; the § 4 wording in
  `review/SYNTHESIS.md`; the design bans (no pulsing-dot pills, gradient text, sunset/default-blue, blobs, card-edge
  stripes, box-in-box, lorem, Instrument fonts, rulers or plain divider lines). The page is a raised card
  (`--shadow-page`); Sidebar is the default layout. Runner-up letters stay as they are unless your package names them.
- Truth: a screen never says what it contradicts. A Run's Stop and End access stay reachable from every tab.
- No git. Never `pkill -f` or `killall`. Scratch files only in the scratch folder your prompt names.

## Checks (from the repo root, `NODE_PATH=/Users/afurculita/Developer/workspace/node_modules`)

As § 3 says for your package: `.work/browser-redesign/one/verify.cjs --variants … --no-heft --quick`,
`scripts/ux/reach.cjs --variants …`, `scripts/ux/gone.cjs --variants …`, `scripts/ux/measure.cjs --variants … --states …`
(no red), and `review/shot.cjs … --layout sidebar` at 1440 and 1024. Look at your shots. Drive the flows § 3 names.

## Report (at most 12 lines)

What changed (per problem code: closed / not and why), check results, requests filed, and what a reviewer would
still refuse.
