# UX review 2 · synthesis (Sidebar layout)

Reports: fable-frame (FF), opus-projects (OP), fable-settings (FS), opus-ai (OA), fable-day (FD). "FF3" = fable-frame
problem 3. Paths are relative to `.work/browser-redesign/one/`, except `kit/` (= `.work/browser-redesign/kit/`) and
`scripts/` (repo root).

Verdict: one idea is drawn five ways, the top of the sidebar lies about what it opens, and the Shape level is not
obeyed. Most fixes are removals plus one shared kit. Checked in code: the orange "C" comes from `core/frame.js:150`
(`site: t.site ?? 'claude'`); the whole column scrolls (`core/layouts/sidebar.css:3`); the tab menu's layout radios are
`frameItems()` (`core/frame.js:368`). FS4's cause is wrong: `land()` (`core/settings-page.js:71`) already tries
selectors one by one; the bug happens when no radio has `tabindex="0"`, so focus `[aria-checked=true]` first.

## 1. Themes, ranked by harm

**T1. The top of the sidebar does not say where you are, and its buttons open the wrong things.** (all five)
- Evidence: plate "Studio · Halden onboarding" (aria "switch space") opens "Go to a Project or space", with no spaces
  and no Profiles (FF2, OP1, FD1). The compass row's aria is "Project: Halden onboarding redesign"; the screen shows
  nothing, or "Halden onboarding red…" at 1440 and 1024 (FF1, OA3). Its menu: "Just a browser · Open Project Home ·
  Show Projects". "···" holds History, Downloads, Settings at ~40% ink, on the Project row (FF10, OP13). Space
  "Halden onboarding", Project "Halden onboarding redesign", tab "Halden onboarding redesi…" stack up (FF6, OA3).
- Fix: one identity block. Title = Project name, bold, two lines allowed, never cut; it opens the Project switcher.
  Caption = "Studio · Halden" (Profile first, § 4); it opens spaces and Profiles. Projects off: no title line.
  "···" moves to the nav row after Reload, full ink. Shape waits on D1.

**T2. The Shape level is not obeyed: off leaks, on has no door.** (OP2, FD1, FF1, OA1, OA13)
- Evidence: at "Just a browser" the frame shows the compass, a Project Home with "Other Projects" chips, the Project
  palette, and every New tab opens Project Home (OP2). With AI on, ⌘K "ask" finds "Ask for Touch ID again…: Off";
  "summarize this page" finds only "Search Google"; "run" finds "Agent Runs: On" and "Runs: On" (OA1). The Project
  menu offers "Turn off AI in this Project" before Knowledge.
- Fix: Just a browser hides the compass, Project palette, Project parts of Home and the band; New tab is a plain
  start page; the way back is "Show Projects" in the Browser menu (Reach). AI on: the address field gets a door
  (D2); Threads, Knowledge and "Access you gave Runs" open by name from ⌘K.

**T3. The same job uses a different component in every view.** (FD3–6, FD9, OP3, OP4, OP7, FF7, OA4–6)
- Evidence: six cancel/confirm pairs (FD3). Three top bars in three styles that push the card down 40 px: 01/g "Make
  it", 13/a "Choose a space · Not now", 14/d "✓ 12 tabs back in 3 windows" (OP3). Two "which Profile?" pickers: 12/g
  (pink box-in-box, "Cancel" row) and 40/a (icon and email) (OP7). Glance bars differ, 30/d "How links open ⌄ · This
  link as tab ⌄" vs 31/d "⊟ Side by side" (FF7, FD4). Receipts as pill, card and note row (FD5). The Run log drawn
  three ways in 52, 53, 17e (OA4). One Run fact shown four ways: hatched address, tab badge "Pricing · P… Run has
  access", floating banner, hatched edge (OA5, FD6). Side panels have no close; "…" offers "Turn off Threads" (FD9).
- Safety, do first: 51/d "[Read and fill][Also send]" draws the checked "Also send" as a plain white button beside
  a tinted one. People misread the choice that sends forms in their name (OA6).
- Fix: one surface kit (P2). Notice inside the card's top edge (card never moves). Picker (icon · name · email,
  tinted selected row, Esc cancels). Button pair (pink filled primary, text secondary, dark red destructive, one
  order). Toast with Undo. Side panel with ✕ and Esc. Glance header (✕ Close · domain · Profile · space · "Open as
  tab ⌄"). Log row (time · verb · object · outcome). Grant choice as two radio rows "Read and fill only" / "Read,
  fill and send", "Allow 30 minutes" primary. A Run gets one signal per surface: dashed page edge, one tint banner
  inside the card, hatch glyph on the tab. Route notes stay in the bubble (§ 4); plain "did X · Undo" uses the toast.

**T4. The sidebar has no fixed top or floor and changes by view.** (FD7, FF4, FF8, FF9, FF12, OP10, FD13)
- Evidence: with 24 tabs the address and Profile rows scroll away and "New tab" sits on the last tab (1024, FD7).
  No pinned area; "New tab" at y=881 (FF9). Only the selected tab shows × (FF12). The star, reader and downloads
  icons appear only when those views load (FD). A split is "Split view" in one state, the left tab only in the next,
  with its twin still listed (FF8). ⌘T on Home adds a second "Home" (OP10, FD13). Address: "figma.com/design/k" (FF4).
- Fix: fixed top (nav, address, identity block, "New tab"); scrolling tab list (pinned, then open; × on hover and
  focus; thread mark after the name); fixed floor (Downloads · History · Closed Glances · Settings). One icon set in
  every state. A split is one row with both favicons. ⌘T on an unused Home focuses the address. Address at rest =
  icon + domain; full URL on focus. Hide and resize: D3.

**T5. Panels born in the sidebar cover the tabs or float far from their button.** (FF5, FF14, FF15, FD11, FD12, OA7, OA8, FS12)
- Evidence: ⌘K is a 560 px panel at x=8 over the plate and first tabs (FF5, FD12); a bang drops a different 380 px
  box (FD11). 11/b sheet starts 500 px from the plate (FF14). 04/d permission overflows the sidebar by 200 px
  (FF15). 22/d's Calendar sheet cuts tab names (OA7). 20/d route bubble covers the H1 (OA8). 62/d bookmark panel
  covers the page at 1024 (FS12).
- Fix: one placement rule in the frame (D4). Anchored transients (permission, route bubble, grant) take the sidebar
  width under their row. Palettes, switcher and sheets open centred over the page, one width, one shadow. Side
  panels take width from the page. ⌘K and bangs share one box; the bang is its first row.

**T6. Dunton's own pages look like someone else's site.** (FS8, FS9, OA2, OA10, OA11, OP10, FD10, FD14, FD15)
- Evidence: Home, Settings, Downloads, Record, "Access you gave Runs" wear the orange "C" of a claude.ai Thread
  (four reviewers). On a trust page that says Claude owns your access record (OA2). Pages start at x=412, 440, 460,
  492, 540 (FS8). Rules between 17d steps, under 17e rows, in 19 and 52 (OA10). Pink underlined "Change", "Open",
  "Show all downloads" inside chrome (OA10, FD14). 18/a explains four equal buttons in a paragraph (OA11).
- Fix: one page template (P3): one 760 px column at one x; title row = title · scope menu · search right; one status
  sentence; sections split by space (8/16/24), never rules. One ink glyph per page kind (home, cog, clock, arrow-down,
  star, puzzle; book = Knowledge, shield = Access, branch = Where links open, play = Run, list = Record). Chrome
  actions are quiet buttons; pink only on the primary. Decision rows: one primary, the rest in "···".

**T7. Settings says one thing four times and breaks under long choices.** (FS1–7, FD8, FF3)
- Evidence: 19 sections, 3,667 px. "This Project opens in" (6 pills) wraps its label one word per line; "Links from
  this site" has 10 (FS1). "Browser frame" sits in Appearance, "for this Profile", "for this space" (FS2, FD8), and
  in the tab right-click menu (FF3). Scope pills look like value pills (FS3). Search "ai" returns "Ask for Touch ID
  again" (FS5). figma.com rows in three sections while Settings is in front (FS7). Change link focuses "Tab strip" (FS4).
- Fix: more than 4 values → one menu button. Drop the `of` rows (`frame.profile`, `frame.space`); Change links land
  on the base row with the scope preselected. Scope folds into the caption ("Sidebar only · for All Profiles ⌄").
  Word-start search, labels first. One "figma.com" section. 8 sections with a sticky rail. Tab menu = Close · Reload
  · Duplicate · Pin · Open beside this page · Move to space › · Close others; the frame block moves to Browser menu ›
  Frame and right-click on empty sidebar.
**T8. Words drift from § 4.** (FF6, FF13, OP6, OP9, OP11, OP12, OA12, FS15, FF15)
- Evidence: "Accept · Reject · Defer" (07/d). "Only for Studio" (04/d), "Kept in Studio only" (42/a), "General ·
  Studio" (17/e), "General of the Profile I used last" (01/g). "Agent Runs", "Ask Dunton", "Start this run?" (17d);
  "Run r-409" as a title (52); "waits for Dunton to confirm" (17e); "rcpt-9a52 · Browser core ✓" (17/e); "6 sign-ins",
  "4 Views" (11/b); "Threads appear in the tab strip" (08/d); "Reject both" (26/a). Five verbs for "go back to my
  work": Resume ↵, Open 6, Open window, Open Halden…, Open General · Studio (OP6).
- Fix: apply § 4 everywhere. Add to § 4: "Resume" (back to where you were), "Open" (a space with nothing to resume),
  "New Run" (17d title). Fixtures differ in kind: space "Halden", Project "Onboarding redesign" (`kit/data.js`).
  Codes and check names only in the log.

## 2. Founder decisions

**D1. The noun ladder at the top of the sidebar** (T1). Recommend A; with Projects off the block is "Studio · Halden".
- A. Project title over a "Profile · space" caption; space stays visible. Clear; one more noun to learn.
- B. Profile › Project; the space becomes the Project's hidden address (FD). Simplest; breaks "a space has its own AI
  switch", and Just-a-browser people lose the name of where they are.
- C. One row "Profile · space · Project" (OP). Compact; it is the long string that gets cut today.
**D2. Does the address field also ask AI and start a Run?** (T2). Recommend B.
- A. No; AI stays in panels and ⌘J. Safe; AI on keeps having no front door.
- B. Yes, when AI is on: two fixed last rows "Ask about this page" and "Start a Run: “…”". The Run row opens 17d with
  step 1 filled; nothing runs until "Start run". One door, like Dia; the rows are gone when off.
- C. A separate AI field in the sidebar. Clear; a second input beside the address.
**D3. May the sidebar be hidden or resized?** Recommend B with ⌃⌘S.
- A. Fixed 248 px. Simple; Figma at 1024 stays cramped.
- B. Drag edge 200–360 px, plus a hide key with hover-to-peek (Arc, Zen). ⌘S is "Save page" elsewhere; use ⌃⌘S.
- C. Hide only. Half the work; names stay cut.
**D4. Where do panels open?** (T5). Recommend A.
- A. One rule: anchored transients under their sidebar row; every palette, switcher and sheet centred over the page.
- B. By content: ⌘K grows in the column for tabs, centres for knowledge (FF). Nearer the field; the box moves while you type.
**D5. Is the tab list the Project's Working Set?** (OP big move B). Recommend B now; revisit A after people use B.
- A. Yes: with Projects on, the tab list is the Working Set; saving = dragging there. Removes three duplicate
  surfaces; changes what closing a tab means and how restore works.
- B. Not yet: a Project header (name, "1 decision", opens the ⌘J drawer) above the tabs; Working Set and restore
  show only what is not already in the sidebar.

## 3. Work packages (6 agents)

Order: P1, P2, P3 start together. First deliverables: P1 writes the sidebar contract (slots, anchors, placement
rule) in `core/API.md`; P2 writes its kit API at the top of `kit/components.js`; P3 lands the page template and an
old → new fixture name map. P4–P6 start when those three exist.

Every package runs (repo root, `NODE_PATH=/Users/afurculita/Developer/workspace/node_modules`) `one/verify.cjs`, then
`scripts/ux/{reach,gone}.cjs --views …` and `measure.cjs --views … --states` (no red Heft), plus `review/shot.cjs` at
1440 and 1024. Each fixes fixture names, rulers and pink links in its own files only. Nobody touches `core/{router,
boot,catalog,meter,tours,manifest}.js`, `core/review-panel.*` or `review/*`.

**P1 · Sidebar frame and identity** (waits on D1, D3, D4)
- Goal: identity block, fixed top and floor, honest tab rows, Shape level obeyed by the frame, one placement rule.
- Closes: FF1–5, FF8–12, FF13 (11/b), FF14, OP1, OP2 (frame), OP10, OP11 (tab selection), OP13, OA2, OA3, OA5 (frame),
  FD1, FD2, FD6 (band slot), FD7, FD9, FD10, FD13, FD15 (card corner), FS9, FS13 (one tab, reader icon in address).
- Owns: `core/frame.js`, `core/frame.css`, `core/layouts/sidebar.css`, `core/frame-view.js`, `core/views.js`,
  `core/presets.js`, `core/API.md`, `ports/10-switcher.e.*`, `ports/11-spaces.b.*`, `ports/15-splits.d.*`,
  `views/_shared/{fable.spaces.js, opus.switcher.*, fable.splits.*, opus.splits.*}`.
- Must not touch: kit, `core/settings*.js`, `core/pages.css`, other views.
- Proves: shots `02-frame/core` (rest, overflow; default and heaviest), `10-switcher/e`, `11-spaces/b`, `15-splits/d`
  (1024: both panes ≥ 360 px). Drives: title → switcher; caption → spaces; right-click tab → tab verbs only; ⌘T on
  Home → address focused, one Home; 24 tabs → top and floor stay. `gone.cjs` at Just a browser: no compass, no
  Project palette. Grep: no `?? 'claude'` in `core/frame.js`.
**P2 · Surface kit** (no decision)
- Goal: one template per surface in T3, the type scale (13 / 15 / 24 px), one selected style.
- Closes: FD3, FD5 (component), FD14, OP3 and OP7 (components), OP big move C, OA4 (log row), OA6 (grant control),
  OA10 (link style), FS1 (`settingRow` menu for > 4 values).
- Owns: `kit/components.js`, `kit/components.css`, `kit/tokens.css`.
- Must not touch: core, views, `kit/data.js`.
- Proves: each surface shot in Cream, Ink and Paper at 1440 and 1024; one `.dk-btn` pair class; no underline on chrome
  actions; the checked grant row shows a check mark in all themes; `measure.cjs --states` on 51/d and 12/g after P4/P5 adopt.
**P3 · Settings, page template, Shape, words** (no decision)
- Goal: Settings at about half height, one internal-page grid, sidebar-true Shape copy, new fixture names.
- Closes: FS1 (page), FS2–8, FD8 (Settings), OP8, OP9, OP12 (01/g, 42/a), FF6 (fixtures), new § 4 rows.
- Owns: `core/settings-page.js`, `core/settings.js`, `core/pages.css`, `core/dunton.js`, `kit/data.js`,
  `kit/vocabulary.json`, `views/arrival/*` (00/a, 01/g, 08/d, 42/a), `views/_shared/astra.arrival.*`.
- Must not touch: `core/frame.*`, kit components, other views.
- Proves: `#/settings` shots top to bottom (≈ 1,800 px, 8 sections, rail), `00-first-run/a`, `08-shape/d`. Drives:
  `Frame.openSettings({ setting: 'frame.space' })` focuses the checked radio; search "ai" puts the AI row first.
  Full `reach.cjs` (every Change link still lands); `gone.cjs` on 00 and 08.
**P4 · Projects, Home, identity pickers** (waits on D5)
- Goal: one "go back" verb, one no-space chooser, one Profile picker, a calm Project drawer and Home.
- Closes: OP2 (Home part), OP3 (13/a, 14/d), OP4, OP5, OP6, OP7 (views), OP11, OP12 (13/a, 17/e), OP14, OP15, FS14,
  FS15, OA10 and OA12 (17d, 17e).
- Owns: `ports/{03-home.d, 14-restore.d, 17-workbench.e}.*`, `views/_shared/{fable.workbench.*, opus.workbench.*,
  astra.project-ops.css, astra.identity.*}`, `views/project-ops/*`, `views/identity/*`.
- Must not touch: core, kit, other views.
- Proves: shots `03-home/d`, `14-restore/d`, `17-workbench/e` (open, saved), `13-activation/a`, `17d-run-review/d`,
  `17e-health/a`, `25-export-sync/a`, `26-vault/a`, `12-create-profile/g`, `40-space-binding/a`, `41-profile-groups/d`
  (no shared colour), `43-isolation/d` (no box-in-box). Drive 17/e: the drawer keeps the Figma tab selected and its URL.
**P5 · AI front door, Runs, Knowledge, Threads** (waits on D2, D4)
- Goal: AI reachable from the address, one Run signal, one log row, one Knowledge page.
- Closes: OA1, OA4, OA5 (views), OA6 (views), OA11, OA12 (52), OA13, FF5 (palette), FF13 (07 verbs, Vault row), FD6
  (views), FD11 (palette), FD12.
- Owns: `ports/07-command.d.*`, `views/_shared/{opus.command.*, astra.runs-leases.js}`, `views/runs-leases/*`,
  `views/threads-knowledge/*`.
- Must not touch: core, kit, other views. Offers a "first row" hook that P6's bangs use.
- Proves: drive ⌘K with AI on: "summarize this page" → "Ask about this page"; "compare persona and onfido" → "Start a
  Run"; Enter opens 17d with step 1 filled. `gone.cjs` in all four setups on 06, 07, 16, 18, 19, 50–53. Shots
  `50-run-context/a` restricted at 1024 (tab title not cut), `51-lease-grant/d`, `52-lease-audit/a`, `53/d`, `16/d`, `18/a`, `19/a`.
**P6 · Everyday browsing, Glance, link routing** (waits on D4)
- Goal: one Glance header, quiet browsing tools, route notes in the right place.
- Closes: FF7, FF15, FD4, FD5 (views), FD11 (bang row), FD15 (native select), FS10, FS11, FS12 (view), FS13 (toolbar),
  OA7, OA8, OA9.
- Owns: `views/browser-basics/*` (04/d, 05/a, 60/a, 61/d, 62/d, 63/a, 70/g), `views/glance/*`,
  `views/_shared/{astra.glance.js, astra.routing.*}`, `views/routing/*`.
- Must not touch: core, kit, other views.
- Proves: shots `30-window-glance/d` and `31-inline-glance/d` (same header), `33/d`, `34/a`, `22-external-link/d`
  (nothing over the sidebar), `20-routeplan/d` (H1 visible), `21/d`, `63-bangs/a`, `70-lens/g`, `62-library/d` at 1024.
  Drive 05/a "Why" opens inline. `reach.cjs` on 04, 05, 24, 61, 63.

## 4. Rejected or deferred

- FD "Profile › Project, space hidden": rejected; a space has its own AI switch (founder), so it needs a name.
- OA3 "always show the Project name": rejected at Just a browser; off means gone.
- OA8 "route note as a sidebar row that pushes tabs down for 6 s": rejected; layout shift, and § 4 says bubble.
- FD5 "every receipt is the bottom pill": only for plain Undo receipts; route notes follow § 4.
- FD8 "Browser menu loses Bigger browser text": rejected; it is Reach for a mid-page need (Chrome keeps zoom there).
- FF11 "⌘S toggles the sidebar": changed to ⌃⌘S (D3); ⌘S is Save page.
- OP big move B "tab list = Working Set" and FF5's two placement rules: deferred to D5 and D4.
- OP8 "frame swaps live on hover in 00/a": on focus and arrow keys only; hover swaps make the page jump.

## 5. Keep

- The raised page card with the Profile colour behind it; ⌘K / ⌘W / ⌘T work like every browser (FF).
- Change acts in place ("Search with Google · Change"); a receipt with Undo follows; focus stays; the frame changes
  live (FF, FS, FD).
- `.sp-target` row highlight; headings that name the thing ("This space: Halden onboarding"); 43/d "Everything here
  is Studio's only. All its spaces share it." (FS).
- 03/d re-entry: "You left at 13:20 on Onboarding v3 · Flows · Resume ↵", "Since you left", and "Resume and browsing
  still work." when the runtime is down (OP, FD).
- 10/e switcher rows (name, "Needs a decision", Profile badge, ⌃2–⌃5) (FD); 42/a Bring over's plain counts and
  "Retry this one" with the reason; the three-level Shape question and 08/d's "From Studio / Off" rows (OP).
- 33/d Glance note "You typed in 2 fields on this page. Closing loses it." · Keep open · Close anyway (FF).
- 16/d keep sheet with one pink "Keep page"; the trust lines in 50/52/53; the cross-tab "will send the form in 10
  seconds · Don't send" (OA).
- 24/g "Where links open" grouped by Profile · space; 23/d "Rule paused · … · Undo" (OA).

## Founder decisions, 2026-10-31 12:20 (all as recommended)

- D1: top of the sidebar is the Project name (opens the one switcher) over "Profile · space" (opens spaces). Space stays a visible noun.
- D2: the address field also asks AI and starts a Run when AI is on; a Run starts only after "Start run"; all of it is gone when AI is off.
- D3: the sidebar resizes (200–360 px) and hides with ⌃⌘S; hidden, the left edge peeks it.
- D4: one panel rule: small notices sit under their sidebar row; every palette and sheet opens centred over the page.
- D5: deferred (tab list as Working Set): Project header above the tabs this round.
