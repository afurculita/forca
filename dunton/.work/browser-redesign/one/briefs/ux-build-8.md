# UX build 8: the 2026-11-04 decisions (draft)

Founder (2026-11-04): apply the Browser Shape / Projects-as-a-place decisions. Spec: `.work/shape-presets/handoff-to-
one-prototype.md`; why: `docs/decisions/LOG.md` § 2026-11-04. Decided for build 8: the Library has **no resting icon in
any layout**; it opens from the space-label menu or ⌘K as a panel beside the page. Every item works in all four layouts.

Drawn target: `briefs/canvas-b8/*.dc.html` (static HTML; titles in `canvas.json`). The frames are drawn in the Tab strip.
Match their content and order, then fit each layout. **Copy layout, not words**, from `SetupKits`, `SetupDock` and
`Library`. They still say Thread, Sweep and connectors (see Vocabulary).

Repo `~/Developer/dunton`, work folder `.work/browser-redesign/one/`. Scripts from the repo root with `NODE_PATH=
/Users/afurculita/Developer/workspace/node_modules`. Shots: `review/shot.cjs <view>/<letter> --layout <l>`.

## The seven surfaces: where they live today

**1. Space-label menu and "Set up this space…"** (frames `SpaceMenu`, `HelpLean`). Plain click on the plate/caption:
`spacesSheet()` (`core/frame.js:461`) summons the 11-spaces.b Passport sheet (`ports/11-spaces.b.js:41-52`).
Right-click: `layoutMenu(at, true)` (`frame.js:629`), whose "This space" head holds "Make this a Project…". **No "Set up
this space" panel exists.** The Thread/Sweep/Reader/Previews tiles are in the place-prototype; their equivalent here is
the AI feature list in Settings › Shape (08-shape.d, `arrival.d.js:448-466`, fed by `FEATURES`, `settings.js:156-165`).
Change: add "Set up this space…" and "Library" to the space's menus. The panel is a new state of 08-shape.d (sitemap 08
holds kits), placed `from: 'caption'`: Knowledge (Instructions inside, counts), Files, "+ Add to this space", Security
(folded), "Kit: Research ▾", "Save as a kit…". Nothing else.

**2. Kits** (frames `SetupKits` for the pictures, `SavePreset`, `BankingProfile`). Today: none. A kit sets only what
the space keeps and its security. Browse keeps nothing. Research = Knowledge + Files. Build adds Code Environments and
Development Sessions. Banking = its own Profile, only these sites, lock when away (`protect.relockOnSwitch`), answers
off (`ai.space`). Reading view, Glance and Splits are never in a kit. Outside a Banking Profile, the Banking kit says it
needs its own Profile and routes to 12-create-profile.

**3. Helpers offer themselves on the page** (frames `HelpReader`, `HelpReading`, `HelpGlance`, `HelpAsk`, `HelpSite`).
- Reading view: 70-lens.g's book button is an `address-end` hook (`70-lens.g.js:162`). On a long article it shows once
  as a labelled "Reading view" button with "Read it this way" / "Not on this site"; after that, the book icon only.
- Glance: 31-inline-glance.d opens on ⌥-click (`glance.d.js:353-357`; `how: 'alt-*'` from `onLink`, `frame.js:805`).
  New: **hold a link** (about 500 ms) or **force click**, or "Open in a Glance" in the page right-click menu (a
  `menu: 'page'` hook, `frame.js:813`). The first Glance explains itself: "Got it" / "Don't open links this way".
- Ask and Summarise: the command box over the address is 07-command.d (`ports/07-command.d.js` + `opus.command.js`),
  whose Ask section hands off to a Thread today (`opus.command.js:189-191, 236, 251, 263`). New order: "Ask this space:
  '…'" (with sources), "Search the web", "Summarise what this space kept", earlier questions. A one-line "New: you can
  ask a question here…" with Got it, first time only.
- Site menu: `siteMenu()` (`frame.js:751`) gets a "Helpers on this site" heading, one switch each (Reading view, "Hold
  a link to open it on top"), supplied by `menu: 'site'` hooks from 70-lens.g and glance.d.

**4. Reading view** (frames `ReadSettings`, `ReadProduct`, `ReadThread`, `ReadArrange`, `ReadArranged`). Today:
70-lens.g "Reader mode", article only, one "Reading options" menu for `reading.appearance` (Profile only,
`settings.js:187`). Change: an "Aa" panel with three tabs (This site / This space / Everywhere); each level follows the
one above or picks Offer it / Always / Never; a line says which level wins and what it overrides. Layouts for article,
discussion and product (sponsored rows hidden, listed with "Show them"). When none fits: "Arrange this page" offer and
result (model on this Mac, reads the visible text, keeps nothing; "on page" links; "Left out" line; "Use this
arrangement next time?").

**5. Project page** (frames `ProjectPage`, `ProjectParts`, `PartsSkills`, `PartsConnections`, `PartsRuns`). Today it is
split three ways: 03-home.d Project Home snapshot (`ports/03-home.d.js:117`, ≤ 90 words, Resume first), 16-knowledge.d
(`threads-knowledge.d.js:686`), and the 17-workbench.e drawer on ⌘J with Needs you / Changed / Known / Threads
(`ports/17-workbench.e.js:106`, `opus.workbench.js`). Change: Knowledge is the big part, the pink "Instructions ·
followed in every answer and Run" section on top (rules; a proposed rule with Adopt / Dismiss), then Kept. Side: Skills,
Connections, Runs (rows open a panel in place, "All parts" back), then Files and earlier questions. Panels: handoff § 5.

**6. Make** (frames `MakeTracker`, `MakeAdded`; offer on `PartsRuns`' receipt). Today: none; the Run receipt is
17d-run-review.d (`project-ops.d.js:427`). Change: "Make a tracker" and "Save as a Skill" on a useful receipt. Make is a
Project-page state: columns (Source and Checked always kept), refresh on press or weekly, a preview of real rows,
"Before you add it", then "Added" (on the Project page and in Library › Made). Never on the resting screen.

**7. Library** (frames `Library`, `LibraryWide`). Today: the floor button (`frame.js:195-201` `LIBRARY`, `floor`,
`libraryMenu`; drawn by `render()` at `:285` vtabs and `:289` sidebar; click `:790`; anchors `:1233-1234`;
`sidebar.css:54`). `browserMenu` hides its places while a side column exists (`frame.js:703`). 62-library.d is a
Bookmarks side panel (`browser-basics.d.js:750-849`). Change: no floor (conflict 8); "Bookmarks" in the Browser
menu becomes "Library". 62-library.d becomes the Library panel: one Profile, every space, only kept/made/added things, grouped by where they live (your bookmarks are
one group), a "Search Downloads for '…'" line (to 61-downloads.d), and the footer "Only this Profile. Nothing here goes
to a model unless you add it to a space." Expand widens it in place, keeping query, filters and selection. Doors: the
space menus and a ⌘K command "Library". The ⌘D bookmark states stay.

## Conflicts

**[F]** = needs the founder. The rest carry a proposed fix that the package applies.

1. **[F] "Reading view" is a banned word.** `kit/vocabulary.json` bans it; the founder named it Reader mode on 10-28
   (`settings.js:186`). The 11-04 handoff says "Reading view". Proposal: 11-04 is newer and explicit, so rename
   everywhere (`core/views.js:55`, `reading.appearance` label, 70-lens.g, `data-clusters.js:171`) and ban "Reader mode".
2. **[F] Thread has no replacement word.** Thread is a vocabulary object; 06-threads.d is a whole Threads view;
   `ai.feature.threads` is "Threads"; the canvas still shows "Threads" (Project page side, Library kind and filter).
   LOG 11-04 leaves "Questions you asked" open. Proposal: "Questions you asked" (list), "question" (one).
3. **[F] Sweep has no fate.** `ai.feature.sweep` ("Suggests what to keep") is not the job of "Summarise what this
   space kept". Proposal: remove the Sweep row and feature; Summarise covers it.
4. **[F] "Outside agents"** (`settings.js:163`, `arrival.a.js:373`, `data-clusters.js:205`, the `ai.acts` note) hits
   the "Agents" ban. Proposal: "Apps outside Dunton" ("Apps outside Dunton that ask to start Runs").
5. **[F] Knowledge in a plain space.** Kits give any space Knowledge + Files; API § 5c says a space with no Project is
   a plain browser. Proposal: Research or Build in a plain space runs "Make this a Project…"; Browse leaves it plain.
6. **[F] One Project page versus three surfaces, and ⌘J.** The canvas page "opens with ⌘J"; today ⌘J summons the
   17-workbench.e drawer. Proposal: 03-home.d's Project states become the Project page, on ⌘J; 16-knowledge.d stays as
   the "Search all…" target; the drawer keeps its one-line rest and loses Known and Threads.
7. **Space-label click.** Canvas `SpaceMenu` is a short menu; the pick is the 11-spaces.b Passport sheet (placed in
   build 7). Fix: keep the sheet, add a "This space" group on top (Set up this space…, Library), and the same two rows
   in the right-click "This space" head. Update the arrow counts in `11-spaces.b.paths` `space-menu`.
8. **Library floor removal** undoes FF10/Q3 and the vtabs floor build 7 added. Drop the `hasSide()` filter in
   `browserMenu`; anchors `floor`/`library`/`downloads` fall back to the Browser menu; update API.md § 5b. No
   `*.paths.js` clicks the Library button (checked).
9. **The Glance key.** Remove the ⌥-click trigger; add `how: 'hold' | 'force'` to `onLink` (API § 4). The 21-route-
   conflict.d buttons say "⌥-click opens it as a Glance" (`routing.d.js:253,259`): offer "In a Glance" in its "how"
   step instead. Grep `review/*.cjs` flows for Alt clicks.
10. **The settings engine cannot stack levels.** A `target: 'site'` row reads only the site scope (`core/dunton.js:169`).
    Add site › space › Profile, most specific wins, for rows with `scopes: ['profile','space','site']`. New rows:
    `reading.offer` (Offer it/Always/Never; owner 70-lens) and `glance.hold` (on/off, Profile + site; owner
    31-inline-glance), each with need phrases, palette and fallback.
11. **[F] Does Look follow the levels?** `ReadSettings` puts Look (Paper/White/Dark, size, width) in the per-level
    panel; `reading.appearance` is Profile only (Like the page/Light/Sepia/Dark). Proposal: Look stays per Profile with
    today's values; only the offer has levels.
12. **[F] Which switch gates "Arrange this page"?** It is "a normal Run", local model only. Proposal: shown only while
    Agent Runs and Runs are on; never on sensitive routes; local model only in Banking.
13. **Off means gone versus the canvas.** `ProjectPage` shows "Scheduled · Needs Agent Runs, in Settings". The founder
    rule (R-founder-2026-10-30) wins: Skills, Runs and Make vanish with Agent Runs off; Ask and Summarise with Answers off.
14. **Reach paths that break; the owner updates each.** `70-lens.g.paths` "Reading options" (→ Aa panel); 06-threads.d
    "More for Threads" moments (conflict 2); `03-home.d.paths` arrow counts if the Project menu changes;
    `11-spaces.b.paths` (conflict 7); the `palette: label` command of every renamed feature.
15. **Settings whose door moves.** `ai.feature.{threads,sweep,outside}` keep Settings › Shape, renamed or removed.
    `reading.appearance` → Aa panel. `reading.offer`: offer card, Aa panel, site menu (fallback Settings › Browsing).
    `glance.hold`: first-Glance note, site menu (fallback Settings › Glance). `HelpSite` says "Settings › Pages": no
    such section, so write "Settings › Browsing".

## Vocabulary

On screen today, in picked files. **Thread(s):** `settings.js:60,156`, `arrival.a.js:372`, `arrival.d.js:448,451`,
`threads-knowledge.d.js` (06), `opus.command.js:189-263`, `opus.workbench.js:92-193`, `14-restore.d.js:54,85`,
`routing.d.js:370`. **Sweep:** `settings.js:60,159`, `arrival.a.js:372`. **Outside agents:** `settings.js:163`,
`arrival.a.js:373`, `data-clusters.js:205`. **Reader mode:** `70-lens.g.js`, `settings.js:187`, `core/views.js:55`.
Not on screen: Previews, Connectors, Steward, "tools" for setup items.

`kit/vocabulary.json` edits. Edit in place: it holds the founder's uncommitted edits (Acts → Agent Runs). Mirror
`banned` into `scripts/ux/reach-core.js` `BANNED`, or `reach.cjs` fails on drift.
- `banned` += `"Sweep"`, `"Previews"`, `"Connectors"`, `"Agents"`. Plus, after the founder answers: `"Thread"`,
  `"Threads"` (conflict 2), and `"Reader mode"` with `"Reading view"` removed (conflict 1).
- `objects`: drop `"Thread"`; add `"Skill"`, `"Connection"`, `"Craft"`, `"kit"`, `"Library"`, `"Reading view"`.
- `terms` += `"Connections"` (never Connectors), `"tools"` (setup items are never tools: "what this space keeps"),
  `"Ask this space"`, `"Summarise what this space kept"`, `"Glance"` (explained on first use), `"Make"` (verb; noun
  Craft; Forgehouse off screen), `"agent"` (a saved or scheduled Run, never an object).
- `bannedNote` += one line: Thread and Sweep left the screen on 2026-11-04 (LOG).

## Packages

Shared file: `core/frame.js` only, and only the functions named. Always use Edit, never rewrite the file. If an Edit
fails, re-read that region and retry. `core/API.md` belongs to B8-1. Every other package writes its contract lines in
its report, and the coordinator pastes them.

### B8-1 (Opus) — frame doors, space panel, kits
Files: `core/frame.js` (`LIBRARY`, `floor`, `libraryMenu`, `BROWSER_PLACES`, `browserMenu`, `layoutMenu`,
`spacesSheet`, the side branches of `render`, the `library` click case, the anchor table), `core/frame.css`,
`core/layouts/{sidebar,vtabs}.css`, `core/API.md`, `ports/11-spaces.b.*`, `views/arrival/arrival.d.{js,css,paths.js}`
(the 08-shape region only).
1. Remove the Library floor (Sidebar, Vertical tabs). Browser-menu places in every layout. Anchors and API § 5b
   (conflict 8).
2. "Set up this space…" and "Library" in the Passport sheet's top group and in the right-click "This space" head
   (conflict 7). Library routes to 62-library.d.
3. The 08-shape.d `space-setup` state: the lean panel (surface 1), placed from the caption in all four layouts.
4. Kits (surface 2): the Kit ▾ menu, Save as a kit…, the Banking rule. Use the conflict 5 answer.
Checks (8 picks): 04-browsing.d, 11-spaces.b, 08-shape.d, 62-library.d, 61-downloads.d, 34-glance-archive.a,
03-home.d, 43-isolation.d — in all four layouts.

### B8-2 (Opus) — Reading view, Glance, site helpers, settings
Files: `views/browser-basics/70-lens.g.*`, `views/glance/glance.d.*`, `views/routing/routing.d.*`, `core/settings.js`,
`core/dunton.js` (settings `get`/`explain` only), `core/frame.js` (`onLink`, `onContext`, `siteMenu`, and the
`page.onLink` row in `makeCtx`).
1. The engine level chain plus the rows `reading.offer` and `glance.hold` (conflict 10). Feature labels and removals
   in `FEATURES`, and the `ai.answers` / `ai.acts` notes, per the conflict 2–4 answers.
2. The Reading view offer, the Aa panel, the article/discussion/product layouts, and Arrange / Arranged (surfaces 3–4;
   conflicts 1, 11, 12).
3. Glance: hold or force click plus the right-click item, the first-Glance note, and the routing.d ⌥ hint (conflict 9).
4. "Helpers on this site" in `siteMenu`, with one switch per helper.
Checks: 70-lens.g, 31-inline-glance.d, 30-window-glance.d, 33-glance-close.d, 04-browsing.d, 21-route-conflict.d,
08-shape.d, 06-threads.d.

### B8-3 (Opus) — Project page, parts, Make
Files: `ports/03-home.d.*`, `ports/17-workbench.e.*`, `views/_shared/opus.workbench.*`,
`views/project-ops/project-ops.d.*` (the 17d region), `kit/data.js` (new fixture blocks: instructions, skills,
connections, runs, crafts). Land them first; B8-4 reads `crafts` and never writes. B8-1 keeps kits in its own file.
1. The Project page in 03-home.d (surface 5), with ⌘J per the conflict 6 answer. Skills, Connections and Runs panels
   open in place, with "All parts" to go back.
2. The receipt offers in 17d: "Make a tracker" and "Save as a Skill". Make is a Project-page state (surface 6).
   "Added" puts the Craft on the page and in `DuntonData.crafts` (Library › Made).
3. Thread words out of opus.workbench.js (conflict 2). Off means gone (conflict 13).
Checks: 03-home.d, 17d-run-review.d, 17-workbench.e, 16-knowledge.d, 10-switcher.e, 50-run-context.a, 13-activation.a,
17e-health.a.

### B8-4 (Fable) — Library panel, Ask in the address, words
Files: `views/browser-basics/browser-basics.d.*` (the 62 and 61 regions), `ports/07-command.d.*`,
`views/_shared/opus.command.*`, `views/threads-knowledge/threads-knowledge.d.*`, `ports/14-restore.d.*`,
`views/arrival/arrival.a.*`, `kit/data-clusters.js`, `kit/vocabulary.json`, `scripts/ux/reach-core.js`.
1. The Library panel and Expand (surface 7), plus the ⌘K "Library" command.
2. The Ask / Search the web / Summarise rows and the first-time line in 07-command.d (surface 3).
3. Words: Threads, Sweep and Outside agents out of 06/16 strings, 14-restore.d, arrival.a.js and data-clusters.js.
   Then the vocabulary.json and BANNED edits. Hold the Thread and Reading-view words until the founder answers.
Checks: 62-library.d, 61-downloads.d, 07-command.d, 06-threads.d, 16-knowledge.d, 14-restore.d, 00-first-run.a,
19-provider-binding.a.

## Rules for every package

- Keep: off means gone; Reach (every setting reachable where needed; update `*.paths.js` keys when you move controls);
  no red Heft; § 4 wording; the button rule (main last, secondaries plain; `scripts/ux/buttons.cjs`); design bans (no
  pulsing-dot pills, gradient text, sunset/default-blue, blobs, card-edge stripes, box-in-box, lorem, Instrument
  fonts; no rulers or plain divider lines); page card with soft shadow, no line between chrome and page; Projects
  subtle, never a mode. DOM order = Tab order.
- Checks are scoped to what you touched (do not run the full verify; the coordinator runs it once at the end):
  `reach.cjs --variants <touched>`, `verify.cjs --variants <touched> --no-heft`, `gone.cjs --variants <touched>`, and
  `buttons.cjs --variants <touched>`. Run your 8 named picks in all four layouts.
- Never run git write commands; edit in place; never back up/restore whole files; never `pkill -f`/`killall`; no
  `any`; dense one-line JS, short comments; formatters only on your lines. Long commands in the foreground under
  `timeout 1800`; never run_in_background.
- Report (under 50 lines): each item done / not done with file:line, checks run and results, anything you need from
  another package.

## Founder answers (2026-11-04 evening): these override the proposals above

1. **Reading view** goes on screen (conflict 1). Rename everywhere; ban "Reader mode"; its colours row is "Reading view
   colours".
2. **Chats** replaces Thread (conflict 2). The list is "Chats" (Project page side, Library kind and filter, the 06 view
   title); one item is a chat ("Chat: KYC vendors"). The action stays "Ask this space". `ai.feature.threads` reads
   "Chats". Ban "Thread" and "Threads".
3. **Summarise** replaces Sweep (conflict 3): same switch, new words, "Summarise what this space kept". Off removes the
   address-bar row (off means gone). Ban "Sweep".
4. **"Outside agents" stays** (conflict 4). The ban covers Dunton's own objects only: never an "Agents" part or object
   in a Project. Do not add a bare "Agents" ban that would hit "Outside agents"; put the rule in `bannedNote`.
5. **Kits in a plain space (conflict 5): OPEN**, being explored (`briefs/storm-kits/`). B8-1 holds item 4 and builds the
   panel for a space in a Project only; the plain-space panel waits.
6. **One Project page on ⌘J (conflict 6).** The canvas Project page opens on ⌘J and from the Project button. Home links
   to it. The 17-workbench.e drawer goes (its Needs you / Changed rows move to the page's Runs part).
7. **Look stays per Profile** (conflict 11, coordinator default): only the offer has site / space / Profile levels.
8. **"Arrange this page" is a normal Run** (conflict 12, coordinator default from LOG 11-04): shown only while Agent
   Runs and Runs are on; never on sensitive routes; the model on this Mac only in Banking.

`kit/vocabulary.json` is committed now (e47252e): edit it in place as usual.
