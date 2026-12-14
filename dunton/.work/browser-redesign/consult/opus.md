# Opus answer: Heft, Reach, and one prototype

Written blind (no Fable, Astra or synthesis file opened). Every round-1 number below comes from a probe I ran on
all 48 files (1440×900, Cream, every state of the 8 picks). The probe is the first draft of `heft-core.js` in
section C. Round-1 files have no surface tags, so the probe treats `.site` as the web page and everything else as
Dunton UI. Two known errors: 02-F and 14-E draw their bar over a full-window `.site`, so their footprint reads 0
(real value is about 5%, so add about 3 points). Round-1 default states also differ (some open on an overlay), so
compare at-rest numbers only with at-rest numbers.

---

## A. The bloat unit: **Heft**

**Definition.** Heft is how heavy a screen feels before you do anything on it: how much of it is browser, and
how much it asks you to read, choose and notice. 0 is an empty window. A calm Chrome window at rest is about 27.

### A.1 Parts, formulas, weights

`Heft = Σ weight × min(part ÷ full-scale, 1.5)`. Each part reaches its full weight at the full-scale value for that
surface type (A.3). Everything is read from the DOM after `document.fonts.ready` plus 1.2 s, with the fixed sample
world (`kit/data.js`), at 1440×900 and 960×700, device scale 1.

| # | Part (weight) | Formula (deterministic, DOM only) | Why it tracks the *feeling*, not just a count |
| --- | --- | --- | --- |
| 1 | **Footprint** (15) | Frame at rest: (window − `[data-slot=content]` rect) ÷ window. Other surfaces: cells of a 10 px grid covered by visible text rects or visible boxes, ÷ the surface area (page) or ÷ the window (overlay, dialog, panel). | People feel the browser "eating" the page. Chrome's 10% feels normal and Edge with everything on (about 26%) feels heavy. |
| 2 | **Distinct choices** (20) | Visible, unclipped interactive elements (`button, a[href], input, select, textarea, summary, [role=button\|tab\|switch\|menuitem\|option\|link\|checkbox\|radio], [tabindex="0"]`, outermost only). Siblings of the same kind (tag + role + first class) in groups of 3 or more count `1 + log2(n)`. | Ten tabs read as one row (Gestalt), but ten different buttons read as ten things. Grouping turns "how many elements" into "how many decisions". |
| 3 | **UI words** (15) | Words in visible text nodes, keycaps included. Words inside `[data-heft=content]` (the person's own titles, names and URLs) count 0.25. The checker accepts that tag only when the text appears as a string in `window.DN`. | People read Dunton's labels and hints whether they want to or not. Their own tab titles feel like their own stuff, so they weigh less. |
| 4 | **Whisper** (10) | Share of UI words under 12 px, or under 4.5:1 contrast against the composited background. | Fine print signals "there is more here to decode". It is what made the round-1 Fable sets feel crowded (D.1). |
| 5 | **Extra hues** (10) | Count of 30° hue families with saturation ≥ 0.35 and lightness 0.2–0.85, weighed by background px² or words × 40 (≥ 400 to count), minus 1. The first hue is free: it is identity. Favicons, OS buttons and web content are excluded. | Each new colour family is one more signal to decode. One tint reads as "Studio"; three read as noise. |
| 6 | **Nesting** (10) | Deepest chain of boxes. A box is a non-interactive element ≥ 80×32 with 3+ visible borders, a shadow, or a background more than 12 RGB units from its parent's. `[data-heft=picture]` (thumbnails, snapshots) counts as one box with nothing inside. Part = (depth − 1) ÷ (full − 1). | Box-in-box is a founder ban. Every frame inside a frame adds one "where am I" step. |
| 7 | **Signals at rest** (10) | Visible non-interactive elements ≤ 24×24 with a saturated fill (dots, counts, badges), not `[data-heft=identity]`, plus 2 × elements running an infinite animation. | Each one asks for attention while you are doing nothing. Motion at rest asks twice. |
| 8 | **Choices at once** (10) | n = the largest set of same-kind sibling options visible at once. Part = log2(n+1) ÷ log2(full+1). | Hick's law: decision time grows with the log of the options in front of you. |

Tags a module must set (checked by the CI script): `data-surface` on each surface root,
`data-heft="content|picture|identity|transient"`, and `data-ai-feature="<id>"` on anything an AI switch controls.

### A.2 Calibration: what incumbents score (window, at rest, 6 tabs)

These are hand computations from screenshots, using the same formula. They are not yet measured. Wave 0 (C.4) builds
DOM replicas `check/calib/{safari,chrome,arc,edge}.html` from pixel-measured screenshots and replaces these numbers.

| Window at rest | Footprint | Choices | Words | Nest | At once | **Heft** | Reference for frame |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Safari, compact tabs | 5.8% → 3.5 | 9.6 → 5.3 | 0.4 | 0 | 7.6 | **≈ 17** | One row |
| Chrome | 9.8% → 5.9 | 13.6 → 7.6 | 1.4 | 5 | 7.6 | **≈ 27** | Tab strip |
| Arc | 19% → 11.6 | 18 → 10 | 1.9 | 0 | 7.6 | **≈ 31** | Sidebar only |
| Edge, vertical tabs only | 21% → 12.5 | 15.6 → 8.7 | 2 | 5 | 7.6 | **≈ 36** | Vertical tabs |
| Edge, everything on (favourites bar, Copilot, app strip) | 26% → 15.9 | 24 → 13.3 | 3.4 | 5 | 9.3 | **≈ 52+** | (the "bloated" anchor) |

Round-1 frames at rest, measured: 02-F One row **17** (≈ 20 after the footprint fix), 02-C **31**, 02-D Tab strip
**34**, 02-E Vertical tabs **42**, 02-B **49**, 02-A **50**.

### A.3 Budgets per surface type

Full-scale values (the value at which a part scores its whole weight):

| Part | Frame at rest | Page (Home, Letter) | Overlay / palette | Dialog | Panel | Whole window |
| --- | --- | --- | --- | --- | --- | --- |
| Footprint | the reference frame's share: One row 7%, Tab strip 12%, Sidebar 20%, Vertical 21% | ink 45% of page | 40% of window | 25% | 28% | 25% (ink 55% when a Dunton page fills it) |
| Distinct choices | 16 | 24 | 14 | 5 | 16 | 36 |
| UI words | 20 | 150 | 70 | 50 | 110 | 220 |
| Whisper | 15% | 15% | 15% | 10% | 15% | 15% |
| Extra hues | 2 | 2 | 2 | 1 | 2 | 2 |
| Nesting depth | 3 | 3 | 3 | 2 | 3 | 3 |
| Signals at rest | 3 | 4 | 2 | 1 | 3 | 5 |
| Choices at once | 12 | 9 | 9 | 4 | 9 | 12 |

Bands:

| What is scored | Green | Amber | Red |
| --- | --- | --- | --- |
| Each surface on its own (frame, page, overlay, dialog, panel) | ≤ 40 | 41–60 | > 60 |
| **Window at rest** (frame + web page, nothing open) | ≤ the reference for that frame (A.2) | up to reference + 8 | > reference + 8 |
| Window with a task surface open (Dunton page, overlay, dialog, panel) | ≤ 45 | 46–60 | > 60 |

The at-rest rule turns the founder's line ("quieter than Arc, clearer than Chrome") into a test: **in every frame,
Dunton at rest is no heavier than the calmest familiar browser of that shape.** The person chose the frame. They did
not choose extra noise.

Measured in two configurations: the default (Tab strip, Minimal, every AI switch off, New View = tab) and the
heaviest (Standard, Answers and Acts on). Both must pass.

### A.4 The felt part: **Felt Heft** (1–5)

Two reviewers who did not build the variant (for example Fable and Astra rating Opus) score each surface in its
`rest` and `main` states.

| Score | Window or frame anchor | Overlay or dialog anchor |
| --- | --- | --- |
| 1 Empty-calm | Safari compact, one tab: nearly all page | Spotlight, empty query |
| 2 Calm | Chrome at rest: familiar controls, nothing to decode | Chrome address-bar dropdown |
| 3 Settled | Arc, or Edge with vertical tabs: more browser, still one look | Raycast root list |
| 4 Busy | I scan twice to find what to do; small grey text, badges or nested boxes pull at me | A settings dialog with three sections |
| 5 Bloated | I hesitate or look for a "simpler mode"; things compete for the first look | A wizard step with three groups of options |

Protocol per surface, in this order:

1. Look at the 1440 Cream and 960 shots for 5 seconds. Score before reading any text.
2. Squint test: blur the greyscale shot by 6 px and count the blobs that pull the eye.
3. Name up to three things to delete, each as an element and its selector or label.
4. Write one row to `felt.jsonl`.

Reviewers never see the measured score.

**How the two combine.** The **worse** band wins. Felt maps as 1–2 green, 3 amber, 4–5 red, using the mean of the
two reviewers; any single 5 is red. Every round, compute the Spearman correlation between measured Heft and mean
felt score across all rows. If it falls below 0.7, or felt is worse than measured for the same reason in three or
more rows, the formula is missing something. The delete lists are the evidence. A weight change bumps `heftVersion`
and re-runs the whole ledger.

### A.5 Tracking: ledger and gates

`proto/ledger/heft.jsonl`, one line per (view, variant, state, frame, width, config):

```json
{"at":"2026-11-02T10:14Z","heftVersion":1,"view":"03-home","variant":"d","author":"opus","state":"rest",
 "frame":"strip","width":1440,"config":"default","surface":"page","fileHash":"9f2c…",
 "parts":{"footprint":0.40,"choices":23.4,"words":266,"whisper":0.09,"hues":4,"depth":2,"signals":0,"atOnce":7},
 "heft":76,"band":"red","window":76,"felt":{"fable":4,"astra":5},"why":"","exception":null}
```

- **When it is recorded:** on every UI change. The author runs `node proto/check/check.cjs <view-id>…`. It renders
  every state × 4 frames × 2 widths × 2 configs and appends rows. `check.cjs --verify` fails if any module's current
  `fileHash` has no row. This is how "always tracked" is enforced without git.
- **Shown:** `index.html` draws a sparkline per view from the ledger, and the meter (C.3) shows the last row.
- **What blocks a merge** (into the prototype now, into shared UI later; the same `heft-core.js` runs on the
  compiled shared-UI harness):
  1. Any red at state `rest`.
  2. Window at rest above reference + 8 in any frame.
  3. Heft at rest up 5 or more points on the previous row for the same view and variant, with an empty `why`.
  4. A top-15 setting's primary moment with Reach under 60 (B), or a declared path that does not replay.
  5. A mean felt score of 4 or more, or any single 5.
  6. The off-means-gone check fails (B.2).
  7. `errors > 0` or `overflow > 0` (the existing verify rules).

  Only a founder-signed `exception` on the row lifts a block.

---

## B. Finding the right setting at the right time: **Reach**

**Definition.** Reach is how easily a person gets to the setting they need at the moment they need it: few steps,
right there, in their own words, findable without being told, and easy to undo. 0–100 per setting per moment.

### B.1 Inventory format (one entry per setting; lives in the module that owns the moment)

```js
{ id: 'restore.onLaunch', label: 'When Dunton opens', values: ['reopen', 'fresh'], scope: 'browser',
  moments: [
    { view: '14-restore', state: 'launch', doing: 'Dunton just reopened my windows after a quit', primary: true },
    { view: '14-restore', state: 'none',   doing: 'I expected my windows and got an empty one' } ],
  where: 'launch banner line: "Next time: Reopen like this · Start fresh"',
  path: [{ click: 'role=button[name="Start fresh next time"]' }],          // role/name or text selectors only
  keys: ['F6', 'Tab', 'Tab', 'Enter'],                                     // keyboard-only replay of the same path
  need: ['start fresh', "don't reopen", 'open my tabs again', 'restore'],  // the person's words, ≥ 3
  fallback: 'settings#on-launch', palette: 'Start fresh next time', inPlaceForbidden: false }
```

### B.2 Parts, targets and the script

`Reach = 30·Steps + 20·InPlace + 15·Words + 15·Cold + 10·Undo + 10·Backstop`

| Part | Score 1 | Score 0.5 / 0.75 / 0.4 | Score 0 |
| --- | --- | --- | --- |
| **Steps** from the moment (click, chord or typed word = 1, hover = 0.5) | 0–1 | 2 → 0.75, 3 → 0.4 | 4+ |
| **InPlace** | first target inside the moment's surface or the frame | via a palette command: 0.5 | Settings only |
| **Words** | the final control's accessible name contains a `need` phrase, and no banned word | only the row description matches: 0.5 | neither |
| **Cold** (needs no prior knowledge) | every target visible before its step; any key used is shown on screen | one step is a right-click on a Jakob target (tab, tab strip, link, address): 0.5 | hover-only or an unshown shortcut |
| **Undo** | Undo or ⌘Z shown within 400 ms, or the same control flips back; the safer direction asks nothing | | none |
| **Backstop** | both Settings search and the palette find it by every `need` phrase | one of the two: 0.5 | neither |

**Targets:** primary moment ≥ 80; every moment ≥ 60. Product Reach = the mean over the top 15 primary moments, with the
minimum shown beside it.

**Script** `proto/check/reach.cjs` does this for each declared setting:

1. Opens `index.html#v=<view>&s=<state>&f=<frame>` in all four frames.
2. Before each step, asserts the target is visible (Cold). Then runs `path`.
3. Counts the steps. Asserts `Dunton.settings.get(id)` changed.
4. Asserts an Undo appears within 400 ms. Presses it and asserts the old value is back.
5. Reloads and replays `keys` only (keyboard and screen-reader persona). Asserts the same result and that focus is
   announced (`aria-live` or focus moves to a named control).
6. Checks the accessible names against `need` and against `kit/vocabulary.json`. Banned words in labels: RoutePlan,
   resolver, Browser Context, lease, Tier 1, Persona, Cast, Steward. The person sees "let this Run use these tabs",
   not "lease".
7. Opens `fallback` and types each `need` phrase into Settings search and into the palette.

`path` must use `role=…[name=…]` or `text=` selectors. A class selector is rejected, because a path the person cannot
see is not a path.

**Off means gone** (ADR-0034 §6, `gone.cjs`). The checker sets Answers or Acts off, then renders every view × state.
It asserts zero `[data-ai-feature]` elements and no visible text naming a switched-off feature. For "turn AI on",
`inPlaceForbidden: true` inverts the check: an in-place offer is a failure. Its Reach is scored on Words and
Backstop only, with a target of 55.

### B.3 Paired reviewer check: **Cold find**

- **Setup.** A reviewer who did not build the view gets the prototype at the moment's state and one sentence in a
  persona's words, for example: "Your tabs have shrunk to icons. Make them readable."
- **What the reviewer may use.** Only the screenshot, the accessibility snapshot, and clicks or keys by visible
  label. No DOM queries.
- **What gets recorded.** Steps, wrong turns, and a confidence score from 1 to 5.
- **Pass.** At most the declared steps + 1, **zero wrong turns**, and confidence ≥ 4. This is "slight confusion =
  refused" made checkable.
- **Personas.** The newcomer from Chrome runs on the default config. The Arc user tries ⌘K first. The keyboard-only
  user runs the `keys` path. The 65-year-old runs at the "13-inch, large text" width (C.2).
- **Combining with the script.** Reach comes from the script. A failed cold find caps that moment at 59, which
  blocks a merge (A.5, rule 4).

### B.4 First inventory: the 15 settings that matter most

| # | Setting (scope) | Primary moment of need (view · state · what the person is doing) | Where it appears in that moment | Steps | Fallback |
| --- | --- | --- | --- | --- | --- |
| 1 | **Frame** (browser) | 02 · overflow · "my tabs shrank to icons, I can't read them" | Right-click the tab strip → "Tabs on the side / Tabs on top / One row / Sidebar only" (Edge habit). A one-time line at the strip's end when tabs are under 72 px: "Tabs too small? Put them on the side." | 1–2 | Settings › Appearance; palette "tabs on the side" |
| 2 | **Frame for this space / Profile** | 11 · create or rename a space · "the Halden space is for screen-sharing, I want plain tabs there" | The space's ⋯ menu in 11 → "Frame in this space". The menu in #1 also has a check: "Only in this space". | 2–3 | Settings › Profiles › Studio › Frame |
| 3 | **New View** (browser) | 03 · first new tab · "I pressed ⌘T to type an address and got a page" | Home footer, first 3 new tabs only: "New tabs show Home · Use the palette over my page instead" | 1 | Settings › New tabs |
| 4 | **Interface level** Minimal/Standard (Profile; a Project may change it) | 02 · first time Project UI shows · "this is more than I want" | The Project button's menu: "Show less: just a browser" / in Minimal: "Show Projects" | 2 | Settings › Shape |
| 5 | **Answers off** (Profile; a Project can only be stricter) | 06 · Thread tab open · "I don't want AI in here" | The Thread tab's ⋯ → "Turn off Threads for this Project / for Studio". **On: Settings only** (§8). | 2 | Settings › Shape › Answers |
| 6 | **Acts off** | 17d · before a Run starts · "I don't want things running on their own" | The Run sheet's ⋯ → "Turn off Runs for this Project / for Studio". On: Settings only. | 2 | Settings › Shape › Acts |
| 7 | **AI off for one Project** | 17 · Letter of a sensitive Project (Halden) · "keep AI out of the bank work" | Project ⋯ on the Letter and on Home → "AI in this Project: Same as Studio · Off" | 2 | Project settings › Shape |
| 8 | **Content blocking + site permissions** (Profile, per-site exceptions) | 04 · page looks broken or a prompt was denied · "this site doesn't work" | The site-info button left of the address (Chrome habit) → "Blocking on this site: Off" (it names Studio) and the permissions list | 2 | Settings › Privacy, with the Profile named at the top |
| 9 | **Restore on launch** (browser) | 14 · launch · "it reopened everything; tomorrow I want a clean start" | The launch banner: "Next time: Reopen like this · Start fresh" | 1 | Settings › On launch |
| 10 | **Route rules** (Profile) | 23 · announcement · "why did this open in Halden?" | The announcement: "Opened in Halden onboarding · Undo · Change". In 21, "Always" is never pre-selected. | 1–2 | Settings › Links and routes (24), filtered to the site |
| 11 | **Links from other apps** (browser) | 22 · first external link (the first-week cue) · "links from Slack should open in Studio" | Glance header: "From Slack · opened in General ▾" | 2 | Settings › Links and routes |
| 12 | **Glance limit and archive time** (space) | 35 · limit reached the 3rd time · "it keeps closing my Glances" | The overflow note: "Keeps 5 Glances · Change". In 34, the archive header shows how long items are kept. | 1 | Settings › Glance |
| 13 | **Search engine and bangs** (Profile) | 07 · typing a search · "I want DuckDuckGo" / 63 · first `!g` | The last dropdown row: "Search with Google · Tab to change". A bang row shows "My Bangs". | 1–2 | Settings › Search |
| 14 | **Interface text size** (browser) | Any view · 65-year-old on a 13-inch screen · "the browser's own text is too small" | ⌘+ zooms the page (Jakob). View menu and palette: "Bigger browser text". | 2 | Settings › Appearance › Text size |
| 15 | **Quiet browsing** (Profile, ADR-0030) | 04 · on YouTube in the Studio space · "keep me off this during work" | Site info → "Quiet this site in Studio" (it states "all of Studio") | 2 | Settings › Quiet browsing |

**Not settings:** lease defaults (ADR-0033 rules out a default Run mode; 51 never focuses Grant first; length is
chosen in the grant dialog each time) and "make Dunton the default browser" (a one-time offer at 22, when a link
arrives from another app while Dunton is not the default).

---

## C. The unified prototype

### C.1 Architecture (no build, works from `file://`)

Two `file://` facts shape this design:

- Chrome blocks ES modules over `file://`. So everything is classic `<script>` files feeding one global registry.
- `file://` iframes are opaque, so the page cannot measure them. Round-1 files shown as "legacy" (C.4) get their Heft
  from CI rows, not from the live meter.

```js
// views/glance/30-window-glance.opus.js : one file per view per author
Dunton.view({
  id: '30-window-glance', cluster: 'glance', author: 'opus', variant: 'b', name: 'Corner card',
  surface: 'overlay',          // page | overlay | panel | band | dialog | frame-part
  slot: 'overlay',             // content | overlay | panel | band | dialog | address | tabs
  states: [{ id: 'rest', label: 'At rest', rest: true }, { id: 'open', label: 'Open', main: true },
           { id: 'runtime-down', label: 'Runtime unavailable' } /* every required state from the sitemap */],
  settings: [/* B.1 entries this view owns */],
  keys: ['Escape', 'Meta+Enter'],          // the CI clash check compares these against browser and frame keys
  familiar: 'chrome',                      // chrome | safari | arc | new : feeds the "Most familiar" preset
  mount(root, ctx) { /* render into root */ return { update(nextCtx) {}, unmount() {} }; },
});
// ctx = { state, frame:'sidebar'|'vertical'|'strip'|'row', newView:'tab'|'palette', level:'minimal'|'standard',
//   ai:{ answers, acts, on(featureId) }, theme, density, width, data: DN, profile, space, project,
//   settings:{ get(id), set(id, v, { scope:'browser'|'profile'|'space'|'project' }), on(id, fn) },
//   shell:{ address, tabs, openTab(spec), setLayout(spec) },   // for frame-part views (07, 10, 15)
//   go(viewId, { state, variant }), back(), toast(text, { undo }), announce(text) }
```

- **Frame module** (`core/frame.js`): four layouts behind one slot API. A/B become the Sidebar-only layout (with
  the Ghost/Spine/Hairline density ladder), E becomes Vertical tabs, D the Tab strip, F One row.
  - The effective frame is `space override ?? Profile override ?? onboarding answer ?? 'strip'`, resolved by
    `core/dunton.js` settings.
  - ⌘T follows `newView`. `tab` opens a tab and mounts `03-home` in `content`. `palette` mounts `07-command` in
    `overlay`, with Home as a pinned tab.
  - Minimal and the AI switches are read by every view through `ctx.level` and `ctx.ai`. When a feature is off, the
    view renders nothing for it (off means gone).
- **Routing.** All state lives in the hash. `Dunton.go()` writes the hash. `hashchange` unmounts the current view
  and mounts the target. The prototype's Back is browser history.
- **Scenario tours** (`tours/*.js`):
  - Format: `Dunton.tour({ id, title, persona, steps:[{ go:'14-restore', state:'launch', say:'…', dwell:4 },
    { press:'Alt+Tab', hold:true }, { click:'role=button[name="Resume"]' }, { expect:'role=tab[name*="Onboarding"]' }] })`.
  - The selector format matches `reach.cjs`, so a tour also runs in CI.
  - The six tours:
    1. **First hour** (newcomer): 00 → 42 → frame offer → browse → first ⌘T → 01.
    2. **Monday return**: 14 → 03 → 10 → 13 → 17.
    3. **Link from Slack**: 22 → 30 → 32 → 23 → 24.
    4. **A Run needs my tabs**: 17d → 50 → 51 → 53 → 52.
    5. **Keep AI out of Halden**: 17 → Project AI off → 06 is gone.
    6. **Bigger and calmer** (65-year-old): text size, One row, Minimal, Glance limit.

### C.2 Tweak panel (that does not feel bloated)

- **Closed:** a 28 px handle at the bottom left reading `Heft 31 · Reach 82`. It is greyscale, uses no accent
  colour, and sits outside the simulated window.
- **Open: three rows only.**
  - **Preset**: Recommended · Calmest · Most familiar · Founder's last.
    - "Calmest" is computed from the ledger (the lowest at-rest Heft per cluster).
    - "Most familiar" uses `familiar:'chrome'|'safari'`.
  - **This view**: ‹ variant › and a state menu.
  - **Frame**: the four frames.
- **More** reveals everything else: New View, Interface level, Answers/Acts, theme Cream/Ink/Paper, density,
  greyscale, overrides for this Profile and this space, load ("Day 1" 6 tabs / "Month 3" 40 tabs with long titles),
  and width (1440 · 1280 · 960 · "13-inch, large text" = 1024×640 CSS px).
  - Interface level and the AI switches are missing from the brief's axis list. They are ADR-0034's two biggest
    bloat levers, so they belong here.
- **Size limits:** at most 8 controls visible at once. The panel is itself scored as a panel and must be green.
- **Keys** (active only while the panel has focus): `[` `]` change the variant, `,` `.` change the state.
  ⌃\ toggles the panel from anywhere. None of these clash with ⌘[ / ⌘] or page shortcuts.
- **Choosing per cluster.** Variants are picked per cluster (C.4), with an optional per-view override shown as
  "mixed". So the founder chooses from about 13 axes, not 47.
- **Share:** "Copy link" copies the whole combination:
  `index.html#p=rec&f=strip&nv=tab&il=std&ai=a1c0&t=cream&w=1440&v=03-home.d.rest&mix=02e03d07d10d11e14d15d17d.routing-b.glance-a`.

### C.3 Live meter

- `core/meter.js` runs the same `measure/heft-core.js` as CI (one file, so the numbers cannot drift). It reruns 300
  ms after any mount or state change.
- **Collapsed:** two numbers, each band written as a word (green / amber / red), never colour alone.
- **Expanded:**
  - The eight part bars for the top surface and for the window.
  - A table of every view in the combination, showing rest Heft, main Heft and Reach (the live Reach runs the
    static parts; the click-through parts come from the last CI row).
  - **Overall Heft:** the dwell-weighted mean window Heft across the six tours' steps. Tours are the real mix of
    what a person sees.
  - **Overall Reach:** the mean of the top-15 primary moments, with the minimum shown.
  - Red rows show the delete lists from `felt.jsonl`.

### C.4 Files and the parallel build

```text
.work/browser-redesign/proto/
  index.html                       the one page: kit, core, 24 cluster manifests (empty files made in wave 0)
  core/dunton.js frame.js frame.css tweak.js tweak.css meter.js tours.js   registry, router, settings, role= resolver
  measure/heft-core.js reach-core.js                     shared by the page and by CI
  check/check.cjs reach.cjs gone.cjs calib/{safari,chrome,arc,edge}.html
  views/<cluster>/manifest.<author>.js                   one per cluster per author: no shared manifest
  views/<cluster>/<id>.<author>.js|.css  views/<cluster>/_<author>.js|.css
  tours/<id>.js  legacy/manifest.js  ledger/heft.jsonl reach.jsonl felt.jsonl
  (kit stays ../kit; fonts vendored into kit/fonts/, because the Google Fonts @import breaks determinism offline)
```

Variant letters: within each new cluster, Fable = a, Opus = b, Astra = c. Round-1 ports keep their letters A–F.

- **Wave 0** (one agent, Opus): core, frame, measurement and check scripts, calibration replicas, and the kit fixes
  from REVIEW.md (`.dn-site` class, Profile shapes, icons, keycap, toast, `[hidden]`, vendored fonts).
  - **Gate:** a sample module mounts in all four frames, and the meter and `check.cjs` agree to the point.
  - Changes to core after this wave go through `core/requests/<author>.md`, never edits.
- **Wave 1** (3 agents in parallel). Each author ports their own work:
  - **Opus** ports the 8 picks with their "take from" items and the D changes below.
  - **Fable** ports 03-C Just type and 15-A Edge drop as live alternatives (both measured calmer than the pick),
    and 02-C as the Sidebar's quiet density.
  - **Astra** writes the six tours and `vocabulary.json`.
  - The other 37 round-1 files are **not ported**. `legacy/manifest.js` lists them, and the panel shows them under
    "Round 1 (own frame)" in an iframe with their CI Heft. Porting a file that already lost costs about one agent
    session each, and adds a choice the founder already made.
- **Waves 2 and 3** (12 agents each): 4 clusters per wave × 3 authors.
  - Each agent builds **one variant of one cluster**: one mechanism carried across every view in that cluster, with
    all required states, in all four frames.
  - Each agent writes only its own `views/<cluster>/*.<author>.*` files and its own cluster manifest, then appends
    ledger rows.
  - Wave 2: Arrival, Routing, Glance, Runs and access (safety-bound and cross-cutting). Wave 3: Browser basics,
    Threads and Knowledge, Project operations, Identity.
  - Felt ratings come from the two non-authors after each wave.

---

## D. Re-analysis of round 1

### D.1 Across all 48: the whisper part reproduces the review's verdict

REVIEW.md said the Fable sets were "crowded with small grey details". The probe agrees.

| Author | Share of UI words under 12 px |
| --- | --- |
| Fable A–C | 02-A/B 42%, 07-A/B/C 36–41%, 11-A/B 57–58%, 15-B 42%, 17-A/B/C 40–46% |
| Opus D–F | 0–20% in every file (the highest is 15-D at 19%) |

The felt verdict and the formula agree on the most visible cause. That is the first evidence that Heft tracks the
feeling.

But Opus "won all eight" on concept, not on calm. Only 11-E (browse, 19) and 07-D (rest, 28) are the calmest in
their view at rest. Three picks go red in their main working state.

### D.2 Each pick

| Pick | Heft at rest / main | Worst state | Calmer alternative | Where it is heavy → change |
| --- | --- | --- | --- | --- |
| **02 · E Profile frame** (Vertical tabs) | **42**, amber (reference 36): Dunton UI is 23.5% of the window, 54 UI words, 18.5 choices | workbench open 69, palette 61 (red) | F 17, D 34 | At rest the 258 px sidebar shows a Thread card ("KYC vendor comparison · Claude · open · 18 messages · Open"), a "Browser · Runtime · Project · Decision" row, and "New View · or just start typing · Knowledge ⌘K". **Change:** at rest show only the space label and the tabs. A Thread is a kind of tab, so it sits in the tab list. Show the two verdicts only when one is not fine. Make the sidebar 232 px, collapsible to 56. Shrink the 10 px tinted matte to 4 px. Target ≤ 36. |
| **03 · D Snapshot** | **76, red**: 266 words, 23.4 choices, 4 hue families, status glyphs `! ! ✓ ● ◔ ○ ○` at 11 px | — (re-entry is the default state) | **C Just type 35**, F 49 | Home appears on every new tab, so its Heft is paid dozens of times a day. **Change:** keep the snapshot, the objective sentence and one "Since you left 13:20 → 15:20" line. Show at most 3 other Projects in one row. Replace glyphs with words, and show them only when a Project needs the person. One hue. Target ≤ 45. Keep 03-C live. |
| **07 · D Address bar** | **28 green** at rest | find / ask 54: nesting depth 4, with 3–4 boxes inside boxes in the grown dropdown; 212 words | — | **Keep.** Group names become text headings with no boxed lanes. Show at most 5 rows per group, with details on arrow focus. Target ≤ 45 when open. |
| **10 · D Window stage** | open **54**, amber | mid-hold 59: 265 words, 9–12 boxes three deep from live previews | E One line 30 | Acceptable for a held-key transient (⌥Tab). **Change:** tag previews `data-heft=picture`. No readable text inside a preview: the title and space label go under it. That gives about 42. |
| **11 · E Lanes** | browse **19**: the calmest frame state of all 48 | overview 73–86 (red): 232–314 words, 3 hues, depth 4 | D Livery 25 | "Uses its sign-ins as they are" repeats 3 times at 10.8 px, and account e-mails sit on every lane at 11.5 px. **Change:** say the rule once in the header. A lane shows mark, name and spaces; counts appear on focus. Add the decided "Frame in this space" item (missing, because the pick predates the decision). Target ≤ 55. |
| **14 · D Already back** | launch **40** | Working Set 69 (red), 7 signals | E 32 | The launch banner has 99 words, including "Pages load when you open them. Nothing was signed in for you. No form text or Thread messages were replayed." **Change:** one line, "13 Views back in 3 windows. 2 need you. Undo ⌘Z", plus "Next time: Reopen · Start fresh". The reassurance moves into the "2 need you" detail. Target ≤ 30. |
| **15 · D Lean** | split **40**, amber | cross-space 61 (red): 5 boxes three deep | A Edge drop 37 | 19% whisper: "Fit 80%" at 11 px, the "Thread" tag at 10.5 px, keycaps at 11 px. **Change:** captions at 12 px or more. Keycaps only in menus and on pane-header focus. Remove the inner boxes in the cross-space tile. |
| **17 · D Letter** | **53**, amber | decide 60 (3 hues) | E One at a time 43 | **Keep**, with E's one-finding flow. Use one accent in the decide state. Target ≤ 45. |

### D.3 Findability in the picks

I searched the 8 pick files and their shared JS for setting, always, remember, preference, "next time" and
right-click. That found **one in-place setting path in 8 picks**. Scored with B.2:

| Moment | Pick | Reach now | Why |
| --- | --- | --- | --- |
| Frame at tab overflow | 02-E overflow (15 at once) | **0** | No right-click menu and no offer. The moment is on screen, but the control is not. |
| New View at first ⌘T | 03-D | **0** | The choice is not on Home. |
| Restore on launch | 14-D launch | **0** | The banner has Undo and fold, but no "next time". REVIEW's open decision 2 lives exactly here. |
| AI off for this Project | 17-D | **0** | The Letter is where Run output arrives, and nothing there leads to the Shape. |
| Profile settings | 11-E overview | **≈ 65–70** | "Studio settings" link with a sliders icon in the lane. Its label is not in the person's words ("sign-ins", "extensions"). |
| Search the Project | 07-D | **≈ 85** | The hint is shown in the box; Tab is one step. |

**Open decision 2, resolved through Reach.** The first launch after a quit asks once, in the banner: "Reopen like
this every time · Start fresh". That one answer is the deliberate choice the sitemap requires. Every launch after
that is silent, and the banner line keeps the setting reachable in 1 step.

---

## E. The 39 views in 8 build clusters

Each cluster gets three variants, one per author. Each variant is one mechanism across all the cluster's views.
Three separate mechanisms per view would allow a transient announcement in 23 to sit beside a chip in 20, which is
incoherent, and would put 117 choices in front of the founder.

| Cluster (views) | The three UX questions that matter most | Biggest bloat risk |
| --- | --- | --- |
| **Arrival** (00, 01, 08, 42) | Can a Chrome newcomer browse within 5 s without answering anything? Does every offer work in all four frames, and is ignoring it a final answer? Is "Just a browser" really just a browser (Minimal + AI off scores at or under Chrome's 27)? | **Question stacking.** First run now carries frame, New View, three Shapes, import and default browser: 5 offers. Merge frame and Shape into one card. Ask New View at the first ⌘T (B.4 #3). Ask default browser at the first external link. |
| **Browser basics** (04, 05, 60, 61, 62, 63) | Does each behave exactly like Chrome (downloads, history, permissions, extensions, bookmarks)? Is Profile scope stated once at the top of a list, not on every row? Where does Project awareness show without adding a column? | Profile and Project badges on every history and download row (signals × rows). |
| **Threads and Knowledge** (06, 16, 18, 19, 70) | Is a Thread tab clearly a provider conversation without a new chrome element? Is capture one gesture with a visible receipt, and is it obvious what a model can see? When Answers is off, does every trace vanish? | Provenance, scope and binding-health chips on every item. Metadata becomes the content. |
| **Project operations** (13, 17d, 17e, 25, 26) | Does activating a Project ever open an unexpected Profile or space? Can a person review a Run's result and decide one item at a time? Is health shown only when something is wrong? | Dashboards: health, activity, export and vault status panels that are always on. |
| **Routing** (20, 21, 22, 23, 24) | Is a resolver-picked cross-Profile route announced in one line with Undo, and silent otherwise? Does the conflict prompt name both Profiles by name and mark, and never pre-select Always? Is the rule editable from the announcement in 2 steps or fewer? | A route chip or explanation on every navigation. |
| **Glance** (30–35) | Does a Glance read as "temporary, not a tab" at one look, in every frame? Is promotion to a View one obvious gesture? Do close safeguards ask only when typed text would be lost? | A second tab system: stack, overflow, archive and limit UI that are always visible. |
| **Identity** (12, 40, 41, 43) | Can a person tell Profile, space and Project apart in these flows without help? Is isolation said as a plain promise ("Personal can't see Studio's sign-ins") rather than a matrix? Does resume open exactly what they expect? | Profiles × spaces × Projects tables. The worst risk for the 65-year-old. |
| **Runs and access** (50, 51, 52, 53) | Is it unmistakable which tabs a Run can use, for how long, and how to stop it with one key? Are the 8 grant facts chunked so they get read, with Grant never focused first? Does the audit answer "what did it do?" in one sentence first? | Lease indicators that are always on, plus a stream of per-action receipts. |

---

## Where I think the brief is wrong or incomplete

1. **The tweak axes miss Interface level and the AI switches** (ADR-0034). They are the two biggest bloat levers, and
   the product's true default is Tab strip + Minimal + all AI off + new tab. Heft must pass in that default and in
   the heaviest configuration.
2. **"Lease defaults" should not be a setting.** ADR-0033 forbids a default Run mode, and 51 forbids a
   default-focused grant. Length is chosen per grant.
3. **"Port all 48" wastes about 37 agent sessions** and adds choices the founder already made. Port the picks and
   the measured-calmer runners-up, and show the rest as legacy.
4. **"3 variants for each of the 39 views" should be 3 per cluster mechanism.** Per-view variants give incoherent
   combinations and a 117-way panel.
5. **"Calibrate against Chrome or Safari" cannot be done from DOM**, because their UI is not DOM. Replica fixtures
   are needed. My A.2 numbers are estimates until wave 0 measures the replicas.
6. **Determinism needs vendored fonts.** `kit/dunton.css` imports Google Fonts over the network.
7. **Three knobs answer "too busy"**: frame, Interface level and density (plus a per-window density override in
   02). A person cannot predict which one fixes it. Show them as one "How much browser" group with a live preview,
   and test it with Cold find, need: "it's too busy".
