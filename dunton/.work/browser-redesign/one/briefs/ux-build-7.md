# UX build 7: the other three layouts, and onboarding

Founder (2026-11-04): all four layouts stay (Tab strip, Vertical tabs, One row, Sidebar only) and get the bar the
Sidebar got. Onboarding asks the layout that is the default for **all spaces**; a space or Profile can override it.
The Answers question stays in onboarding and comes **last**, saying plainly which Profile it applies to and how to
change it later (ADR-0034 § 12 keeps it in the first run).

Reviews: `review/ux7/opus-strip-onerow.md` (Tab strip almost, One row no), `review/ux7/fable-vtabs.md` (Vertical tabs
no), `review/ux7/fable-onboarding.md` (almost/no). Read the report(s) named for your package; each finding has the
screenshot path, the fix and the owner.

Repo `~/Developer/dunton`, work folder `.work/browser-redesign/one/`. Scripts from the repo root with
`NODE_PATH=/Users/afurculita/Developer/workspace/node_modules`. Shots: `review/shot.cjs <view>/<letter> --layout <l>`,
flows: `review/drive.cjs`. The 40-tab state is the `tabSet=month3` URL parameter (B7-4 adds a flag).

## Root cause to keep in mind

Many frame features check `layout() === 'sidebar'` (hide ⌃⌘S, drag edge, Library floor, `beside` placement, toast
centring, `placeSlots`). They were built for the Sidebar and never opened up. Prefer loosening a check to "has a side
column" (sidebar, vtabs) or to "any layout" over new code. Same idea, same code, every layout.

## Packages

### B7-1 (Opus) — shared frame, Tab strip, Vertical tabs
Files: `core/frame.js` (all but the One row branch), `core/frame.css`, `core/layouts/{strip,vtabs,sidebar}.css`,
`core/API.md`, `core/dunton.js`. Reports: opus-strip-onerow (Tab strip items + shared), fable-vtabs (all).
1. **Bug, every layout:** ⌘T / New tab in Studio · KYC flow jumps the window to General · Studio Home; no new tab row
   appears and the address keeps `mail.google.com` (reproduce: `drive.cjs 04-browsing/d navigation --layout sidebar
   "key:Meta+t"`). A new tab opens in the current space, appears in the list, and the address is empty and focused.
2. Vertical tabs gets the side column's top and floor: fixed New tab, scrolling list with a fade and visible overflow,
   the Library floor (Closed Glances included), drag edge, ⌃⌘S hide. Reuse the Sidebar branch.
3. Placement in every layout: sheets/popovers/notices anchor to the control that opened them (Project switcher,
   13/a space chooser, 51/d notice, bookmark and download popovers via new `ANCHORS` entries, 63/a bang suggestions
   attached to the address); toasts centre on the page card.
4. Identity: one group — space and Profile in the § 4 order (`review/SYNTHESIS.md` § 4) with the Project button next
   to it; the Project's decision count and progress ring show in the top layouts as in the Sidebar.
5. Tab strip overflow: fix `fitTabs()` adding "All tabs · 40" twice; tabs never under ~72 px; the current tab keeps its
   title and close; one "All tabs" button opens a searchable list with icons (shared with One row — B7-2 uses it).
6. Closed Glances reachable in the top layouts (Browser menu or Library entry). "Put tabs on the side" wording names
   the layout it switches to.

### B7-2 (Opus) — One row
Files: the One row branch of `core/frame.js` (functions/blocks that only run for `onerow`), `core/layouts/onerow.css`.
Shares frame.js with B7-1: edit only your branch, always with Edit (never rewrite the file); if an Edit fails because
the file changed, re-read that region and retry. Use B7-1's searchable "All tabs" list when it lands (ask the
coordinator); until then build against its API in `core/API.md`. Report: opus-strip-onerow (One row items).
1. Rebuild on Safari's compact model: the current tab is the address, in place; it does not jump or leave its slot.
2. Dunton's own pages (Settings, Extensions, Record, Library pages) name themselves in the address, never "Search or
   type an address".
3. At 1024 no letter-tabs ("P. D. H."): tabs keep a readable minimum; the rest go behind one overflow button that does
   not sit next to "+" and does not read "+20".
4. Tab order matches the screen order (DOM order = Tab order; never CSS `order`).

### B7-3 (Fable) — onboarding
Files: `views/arrival/*` (00-first-run a/d/g, arrival.a/d), `views/identity/*` only for 42-profile-import, their
`*.paths.js`. Report: fable-onboarding (all; build its § 3 sketch).
1. Four layout cards (Vertical tabs back), each a small picture of that chrome, name and one sentence; a line under
   the heading saying this is the layout for all spaces and that it can change later or for one space; a result line
   after picking ("Sidebar only, everywhere."); the window changes live.
2. Order: layout → bring over (its own step: Skip / Bring over N things) → Answers last. The Answers card names the
   Profile in words the person has met and says how to change it later. The import link never skips Answers.
3. No Gmail tab or address at first paint of the question; no stray "Should a model answer…" tab after Next; toasts
   do not survive Next; "Make it" gets its object; 42's tab titles are short names, not sentences.

### B7-4 (Sonnet) — review tools
Files: `review/shot.cjs`, `review/drive.cjs`, `verify.cjs`.
1. `shot.cjs --picks <file> --sheet-of 4 --layout <l>`: one browser for all, tiles 4 shots per image (montage of the
   four layouts of one state with `--layouts all`).
2. `--tabset <name>` on shot.cjs and drive.cjs (sets `tabSet`, e.g. month3 = 40 tabs).
3. verify: an anchor check — every `shell.anchor` / `place({ from })` name a view uses resolves to a visible element
   in each of the four layouts; fail with view, state, layout, anchor.

## Rules for every package

- Keep: off means gone; Reach (every setting reachable where needed; update `*.paths.js` keys when you move controls);
  no red Heft; § 4 wording; the button rule (main last, secondaries plain; `scripts/ux/buttons.cjs`); design bans (no
  pulsing-dot pills, gradient text, sunset/default-blue, blobs, card-edge stripes, box-in-box, lorem, Instrument
  fonts; no rulers or plain divider lines); page card with soft shadow, no line between chrome and page; Projects
  subtle, never a mode. DOM order = Tab order.
- Checks are scoped to what you touched (do not run the full verify; the coordinator runs it once at the end):
  `reach.cjs --variants <touched>`, `verify.cjs --variants <touched> --no-heft`, `gone.cjs --variants <touched>`, and
  `buttons.cjs --variants <touched>`. Frame changes touch every view: B7-1/B7-2 pick 8 picks that cover your items in
  your layouts and say which.
- Never run git write commands; edit in place; never back up/restore whole files; never `pkill -f`/`killall`; no
  `any`; dense one-line JS, short comments; formatters only on your lines. Long commands in the foreground under
  `timeout 1800`; never run_in_background.
- Report (under 50 lines): each item done / not done with file:line, checks run and results, anything you need from
  another package.
