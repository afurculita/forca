# Fable consult: the bloat unit, context findability, one prototype

2026-10-27. Blind answer to `consult/BRIEF.md`. Numbers below come from a DOM probe I ran over all 48 round-1
files at 1440×900 Cream, default state (`scratchpad/bloat-metrics.cjs`, same Playwright setup as `verify.cjs`).
The probe counts everything outside `.site` (the web page) and `.proto-bar`.

## A. The bloat unit: Heft

### A1. Name and definition

**Heft (ht).** *Heft is how much the browser asks of your attention before you have done anything.*
A blank window is 0 ht. **100 ht is one calm Chrome window at rest** (one tab, no bookmarks bar, page loaded).
A surface at 180 ht feels almost twice as heavy as Chrome. Lower is calmer. Heft is measured per surface
(frame, page, overlay, dialog, panel), in its default state, at 1440×900 and again at 960×700.

### A2. Measured parts (deterministic, from the DOM)

Probe rules: visible = in viewport, `display`/`visibility` on, `opacity` > .05. Ignore `.site` (page content),
`.proto-bar`, `.dn-meter`, `.dn-tweaks`, and `.dn-fav` (favicon tiles carry site colours, not ours).
Each part is scaled against the reference value of a calm surface (table A3) with
`part = min(3, log2(1 + value / ref))`, so matching the reference scores 1, doubling scores 1.58, eight times
scores 3 and stops growing. **Heft = Σ weightᵢ × partᵢ**, so a surface that matches Chrome on every part is 100.

| # | Part | Formula (DOM) | Weight frame / page / overlay+panel / dialog | Why it tracks the feeling |
| --- | --- | --- | --- | --- |
| 1 | Chrome share | union area of visible chrome elements ÷ window area. Union, not `1 − page`, because a floating one-row bar covers the page without shrinking it | 25 / 0 / 15 / 15 (dialog: dialog area ÷ window) | The page is why the window exists. Every pixel of ours is the product talking over it. |
| 2 | Controls | count of visible `button, a[href], input, select, textarea, summary, [role=button|tab|menuitem|option|switch|checkbox|link], [contenteditable], [tabindex]:not([tabindex=-1])` | 20 / 30 / 25 / 25 | Each control is a decision the person has not asked to take (Hick). Bloat is felt as "too many things I could press". |
| 3 | Words | visible words outside the page, counted from text nodes | 20 / 30 / 25 / 30 | Words demand reading. Reading you did not ask for is the clearest bloat signal. |
| 4 | Choices at once | the largest group of actionable siblings inside one visible container (`[role=listbox|menu|list], ul, .dn-list`) | folded into Controls for frame; 10 for overlay and dialog (taken from Words) | A menu of 14 items and a menu of 5 have the same pixel count and very different weight. |
| 5 | Hues | distinct 30° hue bins over `color`, `background-color`, `border-color` with saturation > .28 and alpha ≥ .3, outside the page, `.dn-fav` excluded | 10 everywhere | Each hue competes for the eye. The Profile tint counts; it must earn its place. |
| 6 | Small text | words whose parent `font-size` < 12 px | 10 everywhere | Small type says "there is more here than fits". It is the signature of a crowded screen. |
| 7 | Boxes and nesting | boxes = framed regions (border, shadow, or own background) > 2 500 px²; nest = deepest count of framed ancestors; part = mean of both | 10 everywhere | Borders make containers; containers make dashboards. Nest ≥ 3 is the banned box-in-box. |
| 8 | Always-on indicators | coloured non-button elements < 400 px² (dots, counts, badges) | 5 everywhere | Each is a small unanswered question. Ten of them is a cockpit. |

### A3. Reference values and bands

Reference = a calm, real surface measured by the same rules. Chrome at rest, 1440×900, macOS: tab strip 40 px +
toolbar 40 px = 80 px (8.9 %); 11 controls (back, forward, reload, address, star, extensions, profile, menu,
tab, tab close, new tab); 6 words; 2 hues (favicon excluded, blue focus ring and one accent); 0 small words;
3 boxes, nest 1; 1 indicator. Safari compact: 52 px (5.8 %), 9 controls, 4 words. Chrome = 100 ht by
construction; Safari compact ≈ 82 ht.

| Surface | share | controls | words | choices | hues | small | boxes / nest | ind. | Green | Amber | Red |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Frame at rest | .09 | 11 | 6 | — | 2 | 5 | 3 / 1 | 1 | ≤ 130 | 131–160 | > 160 |
| Page (Home, Workbench) — ref: Chrome New Tab | — | 12 | 20 | 8 | 3 | 5 | 9 / 1 | 1 | ≤ 150 | 151–190 | > 190 |
| Overlay/palette — ref: Spotlight over Chrome | .09 | 19 | 46 | 8 | 2 | 5 | 5 / 2 | 1 | ≤ 140 | 141–170 | > 170 |
| Panel — ref: Chrome profile menu | .09 | 19 | 36 | 8 | 2 | 5 | 5 / 2 | 1 | ≤ 130 | 131–160 | > 160 |
| Dialog — ref: Chrome "Leave site?" | .10 | 3 | 20 | 2 | 1 | 0 | 1 / 1 | 0 | ≤ 120 | 121–150 | > 150 |

Green bands sit above 100 on purpose: Dunton carries identity (name + mark) that Chrome does not, and that costs
about 20–30 ht. Anything else above Chrome must be argued.

### A4. The felt part

Reviewer protocol (Fable and Astra, each alone, cold): open the surface in Cream at 1440×900, default state,
look for ten seconds, close it. Then answer, in this order:
1. What is this window for? (one sentence)
2. Name the one thing you would press first.
3. Name the heaviest element, by what it looks like.
4. Rate: **1** "Nothing asks for me. I see the page and one place to type." · **2** "A few quiet things. I noticed
   them and moved on." · **3** "I looked around before I knew where to act." · **4** "There is a lot I am
   apparently supposed to know about." · **5** "I want to close it."
5. Repeat at 960×700 and in greyscale; record only if the rating changes.
Felt score = mean of the two reviewers. A gap of 2 or more between them triggers a third look by the other
adviser. Combination: measured Heft is the gate; felt is the veto. **Felt ≥ 4 from both reviewers blocks even a
green measured score; a red measured score blocks even a felt 1.** Felt 3 with green measured = pass with a note
naming the heaviest element. The two never average: averaging hides the case where numbers look fine and people
still feel crowded.

### A5. Tracking

- `ledger/heft.ndjson`, one line per measurement:
  `{"t":"2026-10-27T21:03Z","view":"07-command","variant":"d","state":"default","frame":"strip","w":1440,"theme":"cream","heft":181,"parts":{"share":.107,"controls":24,"words":244,"choices":10,"hues":5,"small":9,"boxes":16,"nest":6,"ind":9},"felt":{"fable":3,"astra":4},"by":"opus"}`
- Written automatically by `measure.cjs` on every `verify.cjs` run (same probe code in `core/heft.js`, shared by
  browser and Node). Nobody records by hand. The felt fields are appended by the reviewer command
  `node ledger.cjs felt 07-command/d fable 3 "key footer"`.
- `build-index.cjs` prints the latest Heft next to each preview and a ▲/▼ against the previous line for the same
  (view, variant, state, frame, w).
- **Blocks a merge:** any red band; any surface that rose by more than 10 ht without a one-line reason in
  `ledger/notes.md`; nest ≥ 3 anywhere (box-in-box, banned); any new hue beyond the surface's reference + Profile
  tint; felt veto (A4). Amber passes with the reason recorded.

## B. Context findability

### B1. Inventory format

One file, `core/settings.json`, machine-checked. One entry per setting:

```json
{ "id": "frame.space", "label": "Frame for this space", "values": ["inherit","sidebar","vtabs","strip","onerow"],
  "owner": "space", "reversible": "value", 
  "moments": [
    { "id": "want-strip-back", "view": "02-frame", "state": "default", "frame": "vtabs",
      "goal": "I am in Halden's space and want the tab strip back here only",
      "inPlace": { "where": "chrome-band", "trigger": "contextmenu .dn-frame-blank",
                   "path": [{"click": "[data-menu=frame]"}, {"click": "[data-frame-scope=space]"}, {"click": "[data-frame=strip]"}] },
      "fallback": { "where": "settings", "path": [{"key": "Meta+,"}, {"click": "[data-settings=window]"}, {"click": "#frame-space"}] } } ] }
```

Columns, in words: setting → the moments it is needed (view + state + frame + what the person is trying to do)
→ where it appears in that moment (`chrome-band | page | overlay | panel | dialog | settings`) → the exact steps
(`click` selector, `key` combo, `type` text) → the fallback location and its steps.

### B2. Measured parts, targets, and the script

| Part | How it is measured | Target |
| --- | --- | --- |
| Steps from the moment of need | length of `inPlace.path` (a right-click or a key counts as one) | in place ≤ 2; fallback ≤ 4 |
| Offered in place | the first element of `inPlace.path` is visible in that view + state before any step (`getBoundingClientRect` inside the viewport, not hidden until hover) | yes for every setting with a moment |
| Label in the person's words | every noun in `label` and in the path's visible text is in `glossary.json` (Profile, Project, space, View, Thread, Run, Glance) or in a 2 000-word plain-English list; no abbreviations; no "AI", "config", "preferences" | 100 % |
| Discoverable without prior knowledge | reachable by pointer alone (no key-only path) **and** the trigger has visible text or a tooltip within 600 ms of hover | yes |
| Reversible | after the script changes the value, an undo control (`[data-undo]` or ⌘Z handled by the same surface) is visible within the same surface and reverts the value | yes; a one-way setting is flagged |

`findability.cjs` opens `one/index.html#/<view>/<variant>?state=…&frame=…`, waits for `window.DN_READY`, asserts
the first path element is visible (in place), replays the steps, asserts the final control exists and its
`aria-label` or text equals `label`, changes the value, reads `window.Dunton.settings.get(id)`, runs the undo
path, reads it again. It writes one line per (setting, moment, variant) to `ledger/findability.ndjson`:
`{"id":"frame.space","moment":"want-strip-back","variant":"02/e","steps":3,"inPlace":true,"words":true,"pointer":true,"undo":true,"score":4}`.
Score = 5 minus one for every missed target. A view's **Find** score is the mean over the settings whose moments
live in it. Target ≥ 4.5; a 3 or lower on any setting blocks the merge.

### B3. The reviewer check (pairs with A4)

The moment test. The reviewer gets only the `goal` sentence, the view open in the named state, and a stopwatch.
They stop at 30 s or when done. Record: wrong turns (clicks that did not lead to the setting), seconds, and a
rating: **1** "I did it without thinking." · **2** "One look, then done." · **3** "I searched for it." ·
**4** "I needed the fallback." · **5** "I gave up or changed the wrong thing." Any 4 or 5 from either reviewer
fails the moment, even if the script passed: the script proves the path exists, the person proves it is found.

### B4. First inventory: the 15 settings that matter most

Rule from ADR-0034 §8: an AI switch may be turned **on** only in Dunton's own Settings. So "in place" for AI
switches means a one-click, plainly worded pointer to the exact row, never a toggle in the page.

| # | Setting | Moment of need | In place (≤ 2 steps) | Fallback |
| --- | --- | --- | --- | --- |
| 1 | Frame (global) | onboarding; later "this does not look like my browser" | right-click any blank chrome → Frame ▸ four pictures | Settings › Window › Frame |
| 2 | Frame for this Profile | in that Profile's Window, same complaint | same menu, row "For Studio" | Settings › Profiles › Studio › Frame |
| 3 | Frame for this space | in that space; also 11 Spaces, space card | same menu, row "For this space"; 11-E card ▸ Frame | Settings › Window › Per space |
| 4 | New View behaviour (new tab with Home / palette) | first ⌘T; every time Home opens | one line at the foot of Home: "New tab opens Home · Change" | Settings › New View |
| 5 | Reopen last session on launch | the first silent restore | the launch receipt row (14-D): "Reopened 3 windows · Ask me next time" | Settings › On launch |
| 6 | AI master switches (two groups) | the shape offer at first run; any Ask lane when off | 07-D Ask lane shows "Ask is off · Settings ›" (one click lands on the row) | Settings › Shape, top |
| 7 | Per-feature AI switch, Profile value | the feature's own surface when it is off | the same "… is off · Settings ›" line on that surface | Settings › Shape › the feature |
| 8 | Per-feature AI switch, Project value (inherit / off) | Project Home, Workbench | Project Home ▸ "This Project" sheet ▸ Features | Settings › Projects › Halden |
| 9 | Content blocking per Profile and per site | a site breaks; the shield icon in the address bar | click shield → "Blocking on for persona.com · Off here" | Settings › Profiles › Studio › Blocking |
| 10 | Site permissions (camera, location, notifications) | the permission prompt; later, the lock icon | lock icon → list of what this site may do, each a switch | Settings › Profiles › Sites |
| 11 | Saved route rules | the resolved-route line (23): "Opened in Halden · Undo · Always" | "Always" and "Ask next time" on the line itself | Settings › Routes (the list, 24) |
| 12 | Links from other apps (22) | first external link routing prompt | the prompt has "Remember for Slack" | Settings › Routes › From other apps |
| 13 | Lease defaults (length, scope, remember) | the lease grant (51) | "for 15 min ▾" and "Remember for this Project" in the grant | Settings › Runs › Leases |
| 14 | Profile colour on the frame (on / off) | the first Window in a tinted frame | right-click blank chrome → "Profile colour: off" | Settings › Window › Colour |
| 15 | Pictures on Home (kept on this Mac / off) | first Home with a snapshot | a small "Pictures ▾" on the snapshot hover | Settings › Home |

Also required but lower in the list: default browser (01, Settings › General top), theme and density
(Settings › Window), Glance close safeguards (33, on the safeguard itself: "Always ask · Never for this site").

## C. The unified prototype

### C1. Architecture (static files, `file://` friendly, no build)

```
.work/browser-redesign/one/
  index.html                 shell: kit → core → frame → tweaks → meter → registry; ES modules via <script type=module>
  core/registry.js           imports views/*/index.js lists; hash router; mounts the current view into the frame
  core/frame.js  core/frame.css  core/layouts/{sidebar,vtabs,strip,onerow}.css   the Frame module (C1a)
  core/tweaks.js core/tweaks.css   the tweak panel + URL state (C2)
  core/meter.js  core/heft.js      live meter; heft.js is the shared probe, also required by measure.cjs
  core/tours.js  tours/*.json      scenario tours (C1d)
  core/settings.json core/glossary.json   findability inventory (B)
  views/<nn>-<slug>/view.json              id, title, group, states, settings — shared by all variants of the view
  views/<nn>-<slug>/<letter>-<slug>.js + .css   one module per variant
  views/_shared/fable.js|.css  opus.js|.css  astra.js|.css   each author's shared code, loaded after the kit
  ledger/heft.ndjson  ledger/findability.ndjson  ledger/notes.md
  measure.cjs  findability.cjs  verify.cjs  build-index.cjs
```

`file://` and ES modules work in Chromium only when the files are served or when Playwright is used; so
`index.html` also accepts `?nomodule` and falls back to classic scripts listed in `core/manifest.js`. Keep both
paths or the founder cannot double-click the file.

**C1a. Frame module.** `Frame.mount(root, { layout, profile, space, overrides, newView, data })` returns
`{ slots: { band, rail, page, overlay, panel, dialog, toast }, setLayout(l), setProfile(id), setSpace(id),
tabs: { open(view), close(id), activate(id), list() }, newView(), onNewView(fn), resolveLayout() }`.
`resolveLayout()` = `overrides.space[space] ?? overrides.profile[profile] ?? layout ?? 'strip'`. The four layouts
come straight from round 1: `sidebar` from 02-A/B, `vtabs` from 02-E, `strip` from 02-D, `onerow` from 02-F.
The frame owns the address field, tab rows, identity plate, lease hatching, and health words; views never draw
chrome. `newView` = `'tab'` opens `03-home` in a new tab; `'palette'` opens `07-command` in `slots.overlay` with
Home as a pinned tab.

**C1b. View-module contract.** Each `views/<view>/<letter>-<slug>.js` default-exports:

```js
export default {
  id: '07-command/d', view: '07-command', variant: 'd', author: 'opus',
  title: 'Address bar, grown in place',
  group: 'shell',                       // shell | threads | project-ops | routing | glance | identity | runs | data
  surface: 'overlay',                   // default surface: page | overlay | panel | chrome-band | dialog
  states: [ { id: 'default', label: 'Find "onfido"' }, { id: 'ask', label: 'Ask lane', surface: 'overlay' } ],
  frames: ['strip', 'onerow', 'vtabs', 'sidebar'],   // supported layouts; a missing one shows a "not built" card
  settings: ['new-view', 'ai.master.assist'],       // ids from core/settings.json this variant offers in place
  metrics: { page: '.site', ignore: ['.dn-fav'] },    // metric hooks for core/heft.js
  mount(ctx) { /* draw into ctx.slots[...] */ return { setState(id) {}, unmount() {} }; },
  tours: { 'find-vendor': [ { key: 'Meta+l' }, { type: 'onfido' }, { key: 'Tab' }, { key: 'Enter' } ] }
};
```

`ctx = { slots, frame, data: DN, theme, density, width, grey, settings: { get, set, observe },
bus: { emit, on }, go(viewId, state), receipt(text) }`. `ctx.settings.set` is the only way a view changes a
setting, so `findability.cjs` can read every change. `view.json` holds what all variants share: `id`, `title`,
`group`, `states`, `settings`, the sitemap page path.

**C1c. Routing.** Hash only: `#/07-command/d?state=ask`. Global axes live in the query too (C2). `ctx.go()`
pushes a hash; the registry unmounts the old module (its `unmount()` must leave the slots empty, checked by the
meter: leftover nodes count as bloat).

**C1d. Scenario tours.** `tours/<slug>.json`: `{ "title": "Morning return", "steps": [ { "view": "14-restore",
"state": "launch", "say": "Dunton opens. Nothing asks.", "do": [] }, { "view": "03-home", "state": "reentry",
"say": "⌘T. Home shows the page you left.", "do": [ { "key": "Meta+t" } ] }, … ] }`. Five tours: Morning return
(14 → 03 → 17 → 06); Vendor check across Profiles (07 → 20 → 21 → 23 → 24); Grant a Run a lease
(17d → 50 → 51 → 52 → 53); Second Profile (12 → 11 → 40 → 42 → 43); Glance and promote (30 → 31 → 32 → 33).
Tour mode shows one narration line at the bottom, ▸ to step, and the meter after every step. A tour that uses
the current combination and fails a step is the combination check the old `_unified-prototype.md` X1–X15 asked
for, made runnable.

### C2. The tweak panel, and how it stays light

- Closed by default. At rest it is one 28 px tab at the bottom right reading `Heft 128 · Find 4.6`. ⌘/ or the
  tab opens a 320 px sheet over the page edge (never a column that reflows the prototype).
- Three rows, nothing else: **Presets** (Recommended · Calmest · Most familiar; three buttons). **Everything**
  (frame 4 pictures, New View 2, theme 3, density 2, greyscale 1, width 3: six controls, one line each, no
  labels beyond the value names). **This view** (variant letters as keycaps, state as a select, both only for the
  view on screen). All 47 views are **not** listed here; "All views ⌘⇧/" opens the catalog page `index.html` in
  the same tab. A control whose value cannot change for the current view (New View on a lease dialog) is not
  shown rather than greyed.
- Keys replace most of the panel: `[` `]` previous/next variant, `{` `}` previous/next state, `1–4` frame,
  `T` theme, `G` greyscale, `D` density, `W` width.
- The panel measures itself with `core/heft.js` and must stay Panel-green: ≤ 12 controls, ≤ 40 words, 1 hue.
  That number is printed inside the panel as a reminder.
- Shareable URL: the hash carries everything, `#/17-workbench/d?state=review&frame=vtabs&nv=palette&theme=ink&
  density=compact&grey=1&w=960&v=02e.03d.07d.10d.11e.14d.15d.17d.20a.21b…` where `v` lists every view's chosen
  variant letter; "Copy link" is the only extra control. Presets are named `v` strings in `core/presets.json`.

### C3. Live meter

`core/meter.js` runs `heft.js` after every mount, state change, axis change, and tour step (debounced 300 ms).
It shows `Heft 128 · Find 4.6` with the band colour of the current surface. Click: a plain table of the eight
parts with value, reference, and the three heaviest elements as selectors; hovering a row outlines the elements
in the prototype. Per view: the current module's measurement. Overall for a combination: mean of the frame at
rest plus the eight everyday views at their default states, in the chosen frame; Find overall = mean over the 15
settings of B4. Both numbers are appended to the ledger when a Playwright run (`measure.cjs`) does the same
thing, so the live number and the recorded number can never disagree.

### C4. Files, lanes, and the parallel plan

- **Author lanes by letter**, so files never collide: Fable `a b c`, Opus `d e f`, Astra `g h i`. For the 39 new
  views each author builds one variant: Fable `a-`, Opus `d-`, Astra `g-`. Each author writes only
  `views/*/<own letters>-*.{js,css}`, `views/_shared/<author>.*`, and `NOTES-<author>.md`. `view.json`,
  `core/*`, `tours/*`, `core/settings.json` belong to one integrator; authors request changes in
  `core/REQUESTS.md` (append-only, one line each).
- **Wave 0 (integrator, one agent):** `core/*`, the frame with four layouts lifted from 02-A/B, D, E, F; two
  ported examples (03-D and 07-D) so authors copy a working module; `settings.json` with the 15 entries of B4.
- **Wave 1 (port, two agents in parallel):** Fable ports 21 (A–C of 03, 07, 10, 11, 14, 15, 17), Opus ports 21
  (D–F of the same). 02's six variants are not views; they became the four layouts in Wave 0, and 02-C (chip)
  becomes the `sidebar` layout's collapsed form. Port rules: body-level markup moves into `ctx.slots.*`; any chrome
  the variant drew itself (tab rows, address field) is deleted; `Proto.states` becomes `states` + `setState`.
  Astra, who has no round-1 files, writes the five tours and runs `findability.cjs` against the ports.
- **Wave 2 (the 39 views, three agents, cluster by cluster in the order of section E):** each author one variant
  per view in their lane, each cluster verified before the next starts (`verify.cjs` + `measure.cjs` on their own
  files only; ndjson appends never conflict). One cluster is roughly one working session per author.
- **Wave 3 (merge round):** the founder's combination URL is the input; one agent per view builds the single
  chosen design in all four frames; the ledger must show green across all frames before the sitemap is updated.

## D. Re-analysis of the 8 picks

Measured at default state, 1440×900 Cream; Heft by the A2 formula with the A3 references (favicon hues
removed). "Find" is my judgement by the B2 parts, since no round-1 file exposes the settings as such.

| View | Pick | Heft | Band | Heaviest parts (value vs ref) | Nearest calmer rival |
| --- | --- | --- | --- | --- | --- |
| 02 Frame | E Profile frame | **194** | red | chrome share 24.8 % vs 9 %; 65 words vs 6; 22 controls vs 11 | F One row 134 (amber), C Chip 114 (green), D 182 (red) |
| 03 Home | D Snapshot | **238** | red | 317 words vs 20; 31 controls vs 12; 35 boxes, nest 3; 49 small words | F Pinned Home 207, A Memo 211 (all red) |
| 07 Command | D Address bar | **181** | red | 244 words vs 46; **nest 6** (box-in-box); 16 boxes | A One field 167 (amber; but 70 small words) |
| 10 Switcher | D Window stage | **198** | red | 291 words; 38 boxes; **26 indicators**; 37 small words | E One line 139 (green) |
| 11 Spaces | E Lanes | **99** | green | 31 words, 12 controls, 3 boxes | F Rail 96, D Livery 107 |
| 14 Restore | D Already back | **192** | red | 117 words vs 6 (the ghost tabs' two-line rows); 28 small words; 20 controls | F 209 is worse; none calmer |
| 15 Splits | D Lean | **176** | red | 48 words; 10 indicators; 12 boxes | E Margin 183; none calmer |
| 17 Workbench | D Letter | **222** | red | 227 words vs 20; 31 controls; 27 small words | E One at a time 163 (amber, panel) |

Only 11-E is green. The pattern behind the red: the picks win on *mechanism* (the right idea) and lose on
*quantity*: words are 5–15× the reference everywhere, and every state has a key footer, a datum line, a receipt
and a count. Fixes, view by view:

1. **02 Frame.** The pick is moot: the frame is now the person's choice. What matters is that each of the four
   layouts is ≤ 130 ht at rest. Today none is. `vtabs` (E): the 256 px column at rest should show two-line rows
   only for the active tab and one-line rows otherwise (−30 words), and collapse to a 56 px icon rail under
   1200 px (its own 960 state already does this). The identity plate should be the mark + Profile name + space,
   not account email too (email appears on hover or click). `strip` (D) carries 42 words at rest: the Project
   entry, health words, and the identity prefix in the address all speak at once. Keep F's health rule (icons when
   fine, words only when not) in all four layouts. The tint stays, as Profile colour on frame, off-able (B4 #14).
   **Unfindable today:** frame override per Profile/space (no variant has it; add the right-click menu of B4 #1–3,
   and a row on the 11 space card), Profile colour off, health detail.
2. **03 Home.** Keep D's mechanism, cut its words by four: at rest, the snapshot, the one-line datum ("You left
   here · 13:20"), a shelf of at most six Project pictures with names only, and the New View line (B4 #4). The
   "Since you left" list appears only when something is new (E's "nothing new since" rule); when nothing is new,
   the page is picture + two lines, about 60 words. Nest 3 comes from cards inside the shelf inside a panel:
   flatten the shelf to bare pictures with captions. **Unfindable today:** pictures privacy (B4 #15) and New View
   (B4 #4). Both belong on this page or it fails B3.
3. **07 Command.** D's mechanism is right (resting address, grown in place). Nest 6 is a banned box-in-box: the
   results sit in a card in a sheet in the grown field in the toolbar. Flatten to one glass sheet with rows. Show
   five results, not ten; drop the key footer (keys appear on the hovered row only) and the repeated "this
   Project only · local" on every row (once, under the Project chip). Target ≤ 120 words open. **Unfindable
   today:** the "Ask is off" state (B4 #6–7). Also the Tab-to-Project mechanism needs a visible hint the first
   three times ("Tab searches Halden"), or a Chrome newcomer never finds it.
4. **10 Switcher.** D is the heaviest overlay in the set. Make E One line the thing ⌥Tab *tap* shows (139 ht), and
   D the thing a *hold* over 400 ms grows into, with thumbnails carrying only the space name and the Window's
   active tab title, no counts, no keys under every shelf (26 indicators → ≤ 6). F's slot keys show only while
   ⌥ is held.
5. **11 Spaces.** Keep. Add the frame-per-space row on the space card (B4 #3) and the sign-in consequence on the
   destination lane during a move (identity before consequence), which costs about 8 words and keeps it green.
6. **14 Restore.** The mechanism (silent return) passes only if the setting is findable at the moment it matters:
   the launch receipt must carry "Ask me next time" (B4 #5) once, and Settings › On launch must hold it. Without
   that the silent restore is a trap for the 65-year-old on the laptop who wanted a fresh start. Ghost tabs are
   the words: cap at six ghosts in the strip; the rest live on the Working Set page. REVIEW's open decision 2 is
   settled by B, not by taste: silent by default, offered in place once, fallback in Settings.
7. **15 Splits.** The "room follows focus" morph is a surprise on first use, and surprise is the bar we refuse.
   Default "Stays put"; offer "Room follows focus" in the pane menu the first time the person drags the divider.
   The 10 indicators are the pane address chips and landing ghosts at rest; show them only on hover or during a
   drag. Then D is about 150 ht.
8. **17 Workbench.** The letter's copy is the best text in the round, but the page around it is 227 words and 31
   controls. Cut the letter to the sentence, the two steps, and one "Review" button (≤ 90 words); move the
   Knowledge-by-kind list to its own state; use E's one-at-a-time review for the review state. **Unfindable
   today:** per-feature AI switch Project value (B4 #8) should live in the "This Project" sheet opened from the
   letter's Project name.

Which other variant should win: only one change. **10 Switcher: E One line as the default, D as the hold.**
Everywhere else the mechanism of the pick is right and the fix is quantity, which the ledger will now police.

## E. The 39 views in build clusters

Order = build order. Each cluster shares a surface and a module, so one author can hold its rules in mind.
Many of the 39 are states of one surface, not separate views; where I say "one module", build it as one view
with states, three variants only where the mechanism is still open.

1. **Shell and first run** (00, 01, 04, 05, 08; surfaces: full page, dialog, chrome band). Questions: can a Chrome
   newcomer finish first run with one decision per screen and "Decide later" on each? Does the shape offer
   (ADR-0034) read as "what kind of browser" and not as an AI upsell? Does an extension that will not work say so
   where the person installs it, not in a list later? **Bloat risk:** a wizard that asks frame, New View, shape,
   default browser and import in one flow. One question per screen, default pre-selected, ≤ 40 words each.
2. **Threads and knowledge** (06, 16, 18, 19; surfaces: tab, page, panel). Questions: does a Thread tab look like
   a tab first and a Thread second (B16)? Can the person tell what Knowledge is kept, from where, with one line per
   item and no provenance on every row? Does a scoped Domain say its scope in words on every list (B13 rule)?
   **Bloat risk:** a library UI with filters, tags, owners and verification times on every row. Provenance on
   hover or in a detail, never in the list.
3. **Project operations** (12, 13, 17d, 17e, 25, 26; page, panel, dialog). Questions: is creating a Profile a
   two-field form with a mark and a name, nothing else? Does Run review follow E One-at-a-time (one card, K/S)?
   Does export say destination first, then what changes, in one sentence? **Bloat risk:** health and activity
   becoming a dashboard of meters. One sentence of status, one list of what needs you, numbers on demand.
4. **Routing** (20, 21, 22, 23, 24; chrome band, dialog, settings list). One module with states: resolved and
   announced (23), conflict (21), from another app (22), the rules list (24); 20 is the explanation behind an
   "Why?" link. Questions: is the announcement one line with Undo and Always, gone in 6 s unless hovered? Does the
   conflict prompt offer exactly the Profiles in play, by name and mark, nothing else? Can a rule be deleted from
   the same line that made it? **Bloat risk:** showing the RoutePlan's reasoning by default. Reasoning behind
   "Why?", never in the band.
5. **Glance** (30–35; window, inline card, dialog). One module: the Glance surface with states open, inline,
   promoted, closing with a safeguard, archived, duplicates/overflow. Questions: is a Glance recognisably
   temporary without a label saying so (geometry alone, B7)? Is promotion one gesture that mirrors "pin tab"?
   Does the overflow rule (35) decide for the person rather than ask? **Bloat risk:** a Glance that grows a toolbar.
   A Glance has close, promote, and the address. Nothing else.
6. **Identity** (40, 41, 42, 43; panel, page, settings). Questions: does every list say its Profile in text (B13)?
   Is the import assistant (42) one list of found Chrome profiles with a mark picker, finished in one screen? Does
   isolation (43) explain itself by what the person sees (sign-ins per Profile), not by a diagram? **Bloat risk:**
   a cross-Profile matrix. Forbidden by B13 anyway; one Profile at a time, always.
7. **Runs and leases** (50–53; dialog, chrome band, list). Questions: does the grant (51) say who, what, how long,
   and remember-for-this-Project in ≤ 30 words with one primary action? Is revoke always one visible control while
   a lease runs (the hatched frame plus Revoke, 02-E)? Does the audit (52) read like a receipt list, one line per
   action? **Bloat risk:** a permissions console. Leases are a dialog and a receipt, never a page of toggles.
8. **Data and lenses** (60, 61, 62, 63, 70; page, panel). Questions: does history read as Chrome history with a
   Project column, nothing re-invented? Do downloads stay in the shelf people know, with the Project as one word?
   Is a Lens (70) one switch on the page, back with the same switch? **Bloat risk:** a filter bar on every data
   page. Project scope is the only filter, shown as the page title.

Three variants are worth building for clusters 1, 2, 4 and 5 (mechanism still open: onboarding register B14,
intake B18, route rationale B5, Glance geometry B7). Clusters 3, 6, 7, 8 have their mechanism fixed by the
hard rules and the picks; one variant each, built by the author whose round-1 pick they extend, with the two
others reviewing by the A4 and B3 protocols instead. That halves the file count and keeps the catalog itself
from feeling bloated.

## What I think the brief gets wrong

1. **"48 round-1 variants" to port:** the six 02 variants are the frame, not views. They become four layouts in
   the frame module; 42 view-variants port.
2. **"Three variants for each of the 39":** 117 files is process bloat. Half the 39 are states of one surface
   (routing band, Glance, leases). Build 8 modules with states; three variants only where a mechanism is open.
3. **"Share of the window taken by browser UI"** must be a union of chrome areas, not `1 − page`: 02-F's row
   floats over the page and measures 0 the naive way.
4. **"Offered in place"** for AI switches cannot mean a toggle in place (ADR-0034 §8). It means a one-click
   pointer to the exact Settings row, and the inventory must say so or every AI-switch moment fails.
5. **"Recorded on every UI change":** by hand this dies in a week. Recording must be a side effect of
   `verify.cjs`; the felt score is the only thing a person types.
6. **Hue counts** in any probe must exclude favicons, or every tab strip scores red for colours that are not ours.
