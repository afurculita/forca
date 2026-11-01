# Synthesis: Heft, Reach, and the one prototype

2026-10-27. Merges `consult/fable.md`, `consult/opus.md`, `consult/astra.md` (each written blind) into one buildable
spec. Where the three agree, this file just says so. Where they differ, the table in §1 picks and says why.
Founder decisions already in force are not reopened: the frame is the person's choice (four layouts, asked at
onboarding, overridable per Profile and per space, Tab strip until answered); New View is the person's choice (new
tab with Home, or palette over the page; new tab until answered); every stage uses Fable, Opus and Astra.

Facts checked in the repo for this file: `docs/product/` ends at `15-…`, so the new doc is `16`. `scripts/ux/` does
not exist yet. ADR-0033 lines 92–93 allow only a per-Run mode choice (no Project or Profile default). ADR-0034 §8:
turning an AI switch **on** needs Dunton's own Settings; line 62: when off, a feature appears only in the Shape
settings list. ADR-0034 §1: Interface level is Minimal or Standard. `kit/sites.js` has five pages. REVIEW.md
"Kit fixes" lists the `data.js`, `sites.js`, `dunton.css` gaps repeated in §2d.

## 1. Converge / differ

| Topic | Fable | Opus | Astra | Decision | Why |
| --- | --- | --- | --- | --- | --- |
| Unit name | Heft (ht) | Heft | Bloat point (BP) | **Heft** | Two of three; one syllable; "how heavy the screen feels" is plain English. |
| Formula shape | `Σ w × min(3, log2(1+x/ref))`, Chrome = 100 | `Σ w × min(x/full, 1.5)`, Chrome ≈ 27 | `Σ w × r(x, low, high)` clamped 0–1, 0–100 | **Astra's ramp, 0–100, weights sum 100** | Easiest to explain ("this part starts costing at `low`, is maxed at `high`"), deterministic, keeps raw values. Fable's "Chrome = 100" reads well but a log curve hides big overshoots; Opus's cap at 1.5 is arbitrary. |
| Eight parts | share, controls, words, choices, hues, small text, boxes+nest, indicators | footprint, grouped choices, words (content ×0.25), whisper, extra hues, nesting, signals (+animation), choices at once | territory (4 px grid union), controls incl. disabled, words (fixed tokenizer), `data-choice-set`, colour families, small text share (with transforms), nested share, standing signals | **Same eight; rules merged in §2a** | All three landed on the same eight. Each has one rule the others lack (Fable: union not `1 − page`; Opus: Gestalt grouping and content words; Astra: tokenizer, transforms, choice-set tag). |
| Weights | 25/20/20/—/10/10/10/5 | 15/20/15/10/10/10/10/10 | 24/18/10/14/8/10/8/8 | **20/18/15/12/8/10/9/8** (territory, controls, words, choices, hues, small, nesting, signals) | Median of the three; territory and controls stay the two biggest because "the browser eats the page" and "too many things to press" are the founder's words for bloat. |
| Scale calibration | Hand-counted Chrome: 11 controls, 6 words, 8.9 % | Hand estimates; wave 0 builds DOM replicas of Safari, Chrome, Arc, Edge | Two specified fixtures (Chrome-like 9.2, Safari-like 6.3); never claim to measure native chrome | **Replica fixtures in wave 0; budgets frozen after one calibration pass, never moved to rescue a variant** | Native browser chrome is not DOM. Opus and Astra agree; Fable's counts become the replicas' spec. |
| Frame budget | absolute band per surface | at rest ≤ the reference browser of the same shape (+8) | absolute band per surface | **Both**: absolute band per surface, plus "window at rest ≤ its shape's replica + 5" | A Sidebar is bigger than One row by design; the person chose that. The shape-relative rule tests "no heavier than the calmest browser of this shape"; the absolute band stops any shape drifting. |
| Felt rating | 10 s look, four questions, 1–5 with mood anchors; gate + veto, never averaged | 5 s, squint test, delete list, 1–5 anchored on real browsers; worse band wins; Spearman ≥ .7 check | 5 s + one task, four personas, worst persona; `BP = max(M, F)` | **Opus's browser-anchored scale, Fable's question order, worse band wins; Spearman check each round; personas go in Cold find, not in felt** | Anchors on real browsers make ratings comparable across rounds. Four personas × two reviewers per surface is too costly for every UI change; personas belong where they matter, in the findability task. |
| Combination | measured gates, felt vetoes | worse band wins | max | **Worse band wins** (same thing in three phrasings) | All three refuse averaging, for the same reason: numbers can look fine while people feel crowded. |
| Findability name | Find (5 − misses) | Reach 0–100, weighted | Context Findability 0–100, weighted; pending until reviewed | **Reach**, Opus's weights, Astra's "pending until a human has checked Cold" | Reach is one word a non-designer gets. Opus's weights are the most concrete; Astra's rule that an unreviewed part is unknown, not zero, keeps the number honest. |
| Path selectors | `data-*` attributes | `role=…[name=…]` or `text=` only | `data-action` / `data-setting` | **Pointer paths use role/name or text; `data-setting` only on the final control for the assertion** | A path the person cannot see is not a path. The data tag is for the assertion, not the route. |
| AI switch "in place" | one-click pointer to the Settings row | `inPlaceForbidden`; off means gone; turn-on scored on Words + Backstop | no in-context advertisement; moment = "I want to enable this in Settings" | **Opus/Astra** | ADR-0034 line 62: off means the feature appears only in the Shape list. Fable's pointer would break that. |
| Lease defaults | setting #13 "Remember for this Project" | not a setting (ADR-0033) | duration suggestion only, never remembered approval | **Not a setting** | ADR-0033 lines 92–93, checked. Replaced in the inventory by Interface level (Minimal/Standard). |
| Prototype loading | ES modules with a `?nomodule` fallback | classic scripts, global registry | classic scripts, serial manifest | **Classic scripts, global registry** (verified: `file://` blocks modules) | One path only; two paths drift. |
| Registry shape | one file per variant + `view.json` | `Dunton.view({...})`, one file per view per author | `Dunton.registerView` with a `variants[]` array in one file | **`Dunton.view({...})`, one file per author per view; shared view facts in `core/views.js` (integrator-owned)** | Astra's single file per view puts three authors in one file (collisions). Fable's `view.json` is the same idea as `core/views.js`. |
| Hash format | readable query | readable query | versioned base64 JSON | **Readable query, validated** | Debuggable by eye; `file://` friendly; unknown ids rejected, never executed. |
| Variant strategy | 8 modules with states; 3 variants only where a mechanism is open | 3 variants per **cluster** (one mechanism across the cluster's views), per-view override shows "mixed" | 3 variants per **view** (117) | **Opus**: one mechanism per cluster per author, every required state, all four frames; per-view override in the panel | Satisfies "all three authors on everything" and "perfect combination" (the founder can still mix per view) without 117 incoherent files. Fable's "many views are states" is kept inside each cluster module. |
| Port scope | 42 (02's six become the four layouts) | 8 picks + 3 measured-calmer rivals; 37 as legacy | all 48, own authors, 02 treatments adapted to geometry | **16 ports now** (7 picks + 9 rivals named by at least one adviser); 02's six become layouts + identity treatments; the other 26 originals stay reachable from the catalog in their own frame with their ledger Heft; more ports on request (§6 #1) | "Perfect combination" needs the live contenders in one frame; it does not need the 26 that lost on both mechanism and measure. ~26 agent sessions saved. |
| Overall number | mean of frame + 8 everyday views | dwell-weighted mean across tour steps | worst required checkpoint + coverage | **Typical** (tour dwell-weighted mean) **and Worst** (worst required checkpoint), with coverage "31/47 checked" | One number hides the other. Both fit on the meter. |
| Tweak panel | closed tab; 3 rows; keys; self-measured ≤ 12 controls | closed handle; 3 rows + More; ≤ 8 controls; per-cluster picks | one control at rest; 5 groups, 2 collapsed; search; never shrinks the viewport | **Merged in §2c**: handle → 3 rows + collapsed More; ≤ 8 controls visible; per-cluster picks; search for all views; self-measured Panel-green; preview has fixed dimensions | Three near-identical answers. |

## 2. The spec

### 2a. Heft

**Definition.** Heft is how heavy a screen feels before you do anything on it: how much of it is browser, and how
much it asks you to read, choose and notice. 0 is an empty window. Lower is calmer. A calm Chrome-like window at
rest is about 10; Edge with everything on is about 30.

**Formula.** `Heft = Σ wᵢ × r(xᵢ, lowᵢ, highᵢ)` with `r(x,a,b) = min(1, max(0, (x−a)/(b−a)))`. Weights sum to 100.
`low` is where a part starts to cost (a calm reference has it); `high` is where it is maxed. Raw `x` is kept in the
ledger; 70 controls must stay visibly worse than 40 even when the part is saturated. Rounded to one decimal.

**Probe rules (shared `scripts/ux/heft-core.js`, run in the page and by Playwright).** Measured after
`document.fonts.ready` + 1.2 s, with `kit/data.js` and the fixture clock, device scale 1, at 1440×900 and 960×700,
Cream and Ink, comfortable and compact density. Visible = intersects the viewport and clipping ancestors, not
`display:none`/`visibility:hidden`, opacity > .05, not under a registered opaque layer. `aria-hidden` alone does not
hide clutter. Excluded everywhere: the web page (`[data-site]`, was `.site`), `.proto-bar`, `.dn-meter`, `.dn-tweaks`,
`.dn-fav` (favicons carry site colours), scrims. Each surface root carries `data-surface="frame|page|overlay|panel|
dialog|chrome-band"`; the frame, the active surface and the assembled window are measured separately, the window
from the real DOM (never a sum of surfaces).

| # | Part (w) | What counts (DOM) | Why it tracks the feeling |
| --- | --- | --- | --- |
| 1 | Territory (20) | Union of visible Dunton UI rects on a 4 px grid ÷ window. Frame: all chrome, union not `1 − page` (02-F floats over the page). Page: ink cells (text or box) ÷ page area. Overlay, panel, dialog: whole outer rect incl. whitespace ÷ window. | The page is why the window exists; every pixel of ours talks over it. |
| 2 | Controls (18) | Visible `button, a[href], input, select, textarea, summary, [role=button\|tab\|switch\|menuitem\|option\|link\|checkbox\|radio], [contenteditable], [tabindex="0"]`, outermost only, disabled included. Same-kind siblings (tag + role + first class) in groups ≥ 3 count `1 + log2(n)`. | Ten tabs read as one row; ten different buttons read as ten decisions (Gestalt, Hick). |
| 3 | Words (15) | Visible text outside the page, tokenized with `/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu`. Words inside `[data-heft=content]` count 0.25 **only if the string exists in `window.DN`** (the person's own titles, names, URLs). Authors cannot exempt their own copy. | Reading you did not ask for is the clearest bloat signal; your own tab titles feel like your stuff. |
| 4 | Choices at once (12) | Largest `[data-choice-set]` member count (one semantic decision, e.g. "which space"); fallback: largest set of same-kind actionable siblings in a `[role=listbox\|menu\|list], ul`. Shelving nine destinations into three rows is still nine. | Decision time grows with the log of the options in front of you. |
| 5 | Hues (8) | 30° hue families with S ≥ .35, L .2–.85, painted on ≥ 400 px² or words × 40, in colour/background/border/icon, outside the page and `.dn-fav`; minus 1 (identity is free). Greyscale is a separate check; it cannot improve this part. | Each new colour family is one more signal to decode. One tint says "Studio"; three say noise. |
| 6 | Small text (10) | Share of UI characters with effective size < 12 px, transforms and CSS zoom included (14 px at 80 % is 11.2 px). `[data-heft=picture]` thumbnails exempt; live reading content is not. | Fine print says "there is more here to decode". It is what made the round-1 Fable sets feel crowded (Opus: 36–58 % vs 0–20 %). |
| 7 | Nesting (9) | Deepest chain of visual containers: non-interactive element ≥ 80×32 with a border, a shadow, or a fill ≥ 12 RGB units from its parent. `[data-heft=picture]` counts as one box with nothing inside. Plain input borders do not count. `x = depth − 1`. | Box-in-box is a founder ban; every frame inside a frame adds a "where am I" step. |
| 8 | Signals (8) | Non-interactive elements ≤ 24×24 with a saturated fill (dots, counts, badges) tagged `data-indicator="persistent\|task-active"` (transient ones are frozen into their own checkpoint), not `[data-heft=identity]`; + 2 per element with an infinite animation. | Each asks for attention while you do nothing; motion at rest asks twice. |

**`low → high` per surface (v1; the one calibration pass in wave 0 may move them once).**

| Part | Frame at rest | Page | Overlay/palette | Dialog | Panel |
| --- | --- | --- | --- | --- | --- |
| Territory | shape reference → +.18 (One row .06, Tab strip .10, Vertical .21, Sidebar .20) | ink .20 → .55 | .10 → .40 | .06 → .25 | .08 → .28 |
| Controls (grouped) | 8 → 16 | 8 → 24 | 6 → 14 | 2 → 5 | 6 → 16 |
| Words | 6 → 40 | 40 → 150 | 20 → 70 | 15 → 50 | 30 → 110 |
| Choices at once | 8 → 16 | 3 → 9 | 4 → 9 | 2 → 4 | 4 → 9 |
| Extra hues | 0 → 2 | 0 → 2 | 0 → 2 | 0 → 1 | 0 → 2 |
| Small text share | 0 → .15 | 0 → .15 | 0 → .15 | 0 → .10 | 0 → .15 |
| Nesting (depth − 1) | 0 → 2 | 0 → 2 | 0 → 2 | 0 → 1 | 0 → 2 |
| Signals | 1 → 3 | 0 → 4 | 0 → 2 | 0 → 1 | 0 → 3 |

**Bands.** Frame at rest: green ≤ 12, amber ≤ 20, red > 20 — **and** the window at rest must be ≤ its shape's
replica reference + 5 in every frame. Page: ≤ 25 / ≤ 40 / > 40. Overlay or palette: ≤ 20 / ≤ 30 / > 30. Dialog:
≤ 22 / ≤ 32 / > 32. Panel: ≤ 22 / ≤ 35 / > 35. Assembled window with a task surface open: ≤ 32 / ≤ 45 / > 45.
Measured in two configurations, both must pass: the product default (Tab strip, Minimal, every AI switch off, New
View = tab) and the heaviest (Standard, Answers and Acts on, Vertical tabs). A required lease indicator stays even
if it costs points: cut duplicates and decoration before consent facts. **Added 2026-10-30 (founder):** a frame tab
title is the person's own content and counts at a quarter when it proves it is in `DuntonData`, in Dunton and in the
replicas alike. A window with a live grant is scored as a window with a task surface open, and its access bar is a band.

**Calibration.** Wave 0 builds `scripts/ux/calib/{safari,chrome,arc,edge}.html`: DOM replicas pixel-measured from
screenshots of named versions (Chrome-like: 80–96 px chrome, 11 controls grouped, 6 words, one accent; Safari
compact: 52–76 px, 9 controls; Arc: 19 % sidebar; Edge everything on: 26 %, favourites bar, Copilot). Expected v1
scores: Safari ≈ 6, Chrome ≈ 10, Arc ≈ 14, Edge-everything ≈ 30. The measured replica numbers become the shape
references above and are published with their assumptions. Dunton's green is "quieter than the calmest browser of
the shape you chose".

**Felt Heft (1–5).** Two reviewers who did not build the variant (Fable and Astra for Opus work, Opus and Astra for
Fable work, Fable and Opus for Astra work), each alone, never shown the measured score. Per surface, states `rest`
and `main`, Cream 1440: look 5 s, then in this order: (1) what is this window for, one sentence; (2) the one thing
you would press first; (3) the heaviest element, by look or label; (4) squint: greyscale shot blurred 6 px, count the
blobs that pull the eye; (5) rate; (6) up to three things to delete, each as a label or selector. Repeat at 960×700
and in greyscale, record only if the rating changes.

| Score | Window or frame | Overlay or dialog |
| --- | --- | --- |
| 1 Empty-calm | Safari compact, one tab: nearly all page. "Nothing asks for me." | Spotlight, empty query |
| 2 Calm | Chrome at rest: familiar controls, nothing to decode | Chrome address-bar dropdown |
| 3 Settled | Arc, or Edge with vertical tabs: more browser, still one look | Raycast root list |
| 4 Busy | I scan twice before I know where to act; small grey text, badges or nested boxes pull at me | A settings dialog with three sections |
| 5 Bloated | I hesitate or look for a "simpler mode"; things compete for the first look. "I want to close it." | A wizard step with three groups of options |

Mean of the two reviewers; a gap ≥ 2 triggers a third look by the remaining adviser. Felt maps 1–2 green, 3 amber,
4–5 red; any single 5 is red. **The worse band wins**; the two are never averaged. Each round, Spearman between
measured Heft and mean felt across all rows: below .7, or felt worse than measured for the same reason in three or
more rows, means the formula misses something; the delete lists are the evidence; a weight change bumps `heftVersion`
and re-runs the whole ledger.

**Ledger.** `.work/browser-redesign/one/ledger/heft.jsonl`, one line per (view, variant, state, frame, width,
theme, density, config), written only by `scripts/ux/measure.cjs` (called from `verify.cjs`); felt fields appended by
`node scripts/ux/ledger.cjs felt 07-command/d main fable 3 "key footer"`. Nobody types a measured number.

```json
{"at":"2026-11-02T10:14Z","heftVersion":1,"view":"03-home","variant":"d","state":"rest","frame":"strip",
 "width":1440,"theme":"cream","density":"comfortable","config":"default","surface":"page","fileHash":"9f2c…",
 "raw":{"territory":0.40,"controls":23.4,"words":266,"choices":7,"hues":4,"small":0.09,"nesting":2,"signals":0},
 "heft":58.3,"band":"red","window":61.0,"felt":{"fable":4,"astra":null},"why":"","exception":null}
```

Absent values are `null`, never 0. `build-index.cjs` prints the latest Heft beside each preview with ▲/▼ against
the previous row for the same key. `measure.cjs --verify` fails when a module's current `fileHash` has no row: this is
how "always tracked" is enforced.

**Blocks a merge** (into the prototype's chosen combination now; into shared UI later with the same `heft-core.js`):
(1) any red at `rest` or `main`; (2) window at rest above the shape reference + 5 in any frame; (3) Heft up ≥ 3 points
on the previous row for the same key with an empty `why`; (4) nesting depth ≥ 3 anywhere (box-in-box); (5) a
saturated part whose raw value grew without a `why`; (6) mean felt ≥ 4 or any single 5; (7) product body or primary
labels < 13 px, metadata < 12 px; (8) a top-inventory primary moment with Reach < 60, a declared path that does not
replay, or the off-means-gone check failing (§2b); (9) `errors > 0` or `overflow > 0` (existing verify rules); (10)
missing or stale evidence. Only a founder-signed `exception` on the row lifts a block. Amber passes with the reason
recorded; a new default must be green.

**Permanent doc:** `docs/product/16-heft-and-reach.md` (definition, parts, budgets, felt protocol, Reach, merge
rules, `heftVersion` history). **Scripts:** `scripts/ux/heft-core.js` (classic script; sets `window.DuntonHeft`, and
`module.exports` when present), `scripts/ux/reach-core.js`, `scripts/ux/measure.cjs`, `scripts/ux/reach.cjs`,
`scripts/ux/gone.cjs`, `scripts/ux/ledger.cjs`, `scripts/ux/calib/*.html`. The prototype's `verify.cjs` and
`build-index.cjs` stay in `.work/browser-redesign/` and call these.

### 2b. Reach

**Definition.** Reach is how easily a person gets to the setting they need at the moment they need it: few steps,
right there, in their own words, findable without being told, and easy to undo. 0–100 per setting per moment.

`Reach = 30·Steps + 20·InPlace + 15·Words + 15·Cold + 10·Undo + 10·Backstop`

| Part | 1 | partial | 0 |
| --- | --- | --- | --- |
| Steps to the editable control (click, chord, typed word = 1; hover = .5) | 0–1 | 2 → .75, 3 → .4 | 4+ |
| InPlace | first target inside the moment's surface or the frame, and the control shows effective value **and** source ("Vertical tabs · Same as Studio") | via a palette command .5; value shown without source .75 | Settings only |
| Words | final control's accessible name contains a `need` phrase and no banned word (RoutePlan, resolver, Browser Context, lease, Tier 1, Persona, Cast, Steward, AI, config, preferences) | only the row description matches .5 | neither |
| Cold (human) | reviewer's Cold find passed (below) | — | failed, or `null` while unreviewed (Reach shows "pending") |
| Undo | Undo or ⌘Z shown ≤ 400 ms, or the same control flips back; the safer direction asks nothing; scope unchanged elsewhere | — | none, or an unaffected scope changed |
| Backstop | Settings search **and** the palette find it by every `need` phrase | one of the two .5 | neither |

Targets: primary moment ≥ 80; every moment ≥ 60; keyboard path ≤ 8 Tab stops to the contextual entry. Product Reach
= mean over the inventory's primary moments, with the minimum beside it. A failed Cold find caps the moment at 59.

**Inventory format** (`one/core/settings.js`, integrator-owned; authors add `moments` and `path`s for their own
variants in `views/<cluster>/<id>.<letter>.paths.js`):

```js
{ id: 'restore.onLaunch', label: 'When Dunton opens', values: ['reopen', 'fresh'], scope: 'browser',
  need: ['start fresh', "don't reopen", 'open my tabs again'],           // the person's words, ≥ 3
  inPlaceForbidden: false,                                              // true for every AI turn-on
  moments: [{ id: 'reopened', view: '14-restore', state: 'launch', frame: 'any', primary: true,
              doing: 'Dunton just reopened my windows after a quit',
              where: 'chrome-band', entry: 'launch receipt line',
              path: [{ click: 'role=button[name="Start fresh next time"]' }],
              keys: ['F6', 'Tab', 'Tab', 'Enter'],
              expect: { value: 'fresh', scope: 'browser', inheritedFrom: null },
              undo: [{ click: 'role=button[name="Undo"]' }] }],
  fallback: { where: 'settings', path: [{ key: 'Meta+,' }, { type: 'start fresh' }, { click: 'role=radio[name="Start fresh"]' }] },
  palette: 'Start fresh next time' }
```

**Path-replay contract (`scripts/ux/reach.cjs`).** For each (setting, moment, variant), in all four frames and at
1440 and 960: open `one/index.html#/<view>/<letter>?state=…&frame=…`, wait for `window.DN_READY`; before every step
assert the target is visible and enabled (Cold's machine half); run `path`; count steps; assert
`Dunton.settings.get(id)` equals `expect.value` with `expect.scope`, and that other scopes are unchanged; assert Undo
appears ≤ 400 ms, run `undo`, assert the old value and that focus returned; reload, replay `keys` only and assert the
same result and an `aria-live` or focus announcement; check accessible names against `need` and
`kit/vocabulary.json`; open `fallback` and type each `need` phrase into Settings search and the palette. The runner
never calls a setter; views change settings only through `ctx.settings.set`, so every change is observable. A
class selector in `path` is rejected. Writes `ledger/reach.jsonl`:
`{"id":"restore.onLaunch","moment":"reopened","variant":"14/d","frame":"strip","steps":1,"inPlace":1,"words":1,
"cold":null,"undo":1,"backstop":1,"reach":"pending(85)"}`.

**Off means gone (`scripts/ux/gone.cjs`).** Set Answers or Acts off, render every view × state, assert zero
`[data-ai-feature]` elements and no visible text naming a switched-off feature. For AI turn-on, `inPlaceForbidden`
inverts InPlace: an in-place offer is a failure; that moment is scored on Words + Backstop only, target 55.

**Reviewer check: Cold find.** A reviewer who did not build the view gets the prototype at the moment's state and
one sentence in a persona's words, as a symptom not a setting name ("These tabs came back, but I wanted an empty
browser"). Before acting they say what they expect to change. They may use only the screen, the accessibility
snapshot, and clicks or keys by visible label. Afterwards: what changed, which other spaces or Projects it affected,
how to put it back. Recorded: first choice, steps, wrong turns, confidence 1–5. **Pass:** ≤ declared steps + 1, zero
wrong turns, confidence ≥ 4, correct scope answer. A correct click with the wrong expectation fails. Personas: the
Chrome newcomer runs the default config; the Arc user tries ⌘K first; the keyboard-only user runs `keys`; the
65-year-old runs at 1024×640 with large text. Pointer and keyboard paths are reviewed separately. Adviser runs are
forecasts; "proven" needs a fresh person's first attempt.

**First inventory (18).** Steps = navigation actions to the editable control. AI rows: off in place, on in Settings.

| # | Setting (scope) | Moment of need (view · state · doing) | In place | Steps | Fallback |
| --- | --- | --- | --- | --- | --- |
| 1 | Frame (browser default) | 02 · overflow · "my tabs shrank to icons" / onboarding | right-click the tab strip or blank chrome → the four names with pictures (Edge habit); a one-time line when tabs < 72 px: "Tabs too small? Put them on the side" | 1–2 | Settings › Appearance › Browser frame |
| 2 | Frame for this Profile | 11 · overview · "Studio should use vertical tabs" | Profile menu → Browser frame, shows "Same as default" | 2 | Settings › Profiles › Studio › Frame |
| 3 | Frame for this space | 11 · space active · "plain tabs in Halden for screen-sharing" | space ⋯ menu → Browser frame, shows "Same as Studio"; the #1 menu has "Only in this space" | 2 | Space settings › Appearance |
| 4 | New View (browser) | 03 · first ⌘T · "I wanted to type an address and got a page" | Home footer, first 3 new tabs only: "New tabs show Home · Use the palette over my page instead" | 1 | Settings › New tabs |
| 5 | Interface level Minimal/Standard (Profile; Project may change) | 02/17 · first Project UI · "this is more than I want" | Project button menu → "Show less: just a browser" / in Minimal "Show Projects" | 2 | Settings › Shape |
| 6 | Answers master and its features | 06 · Thread tab · "I don't want AI in here" | Thread tab ⋯ → "Turn off Threads for this Project / for Studio". On: Settings only | 2 | Settings › Shape › Answers |
| 7 | Acts master and its features | 17d · before a Run · "nothing runs on its own" | Run sheet ⋯ → "Turn off Runs for this Project / for Studio"; Stop stays a separate control | 2 | Settings › Shape › Acts |
| 8 | AI for one Project (Same as Studio · Off) | 17 · Letter of Halden · "keep AI out of the bank work" | Project ⋯ on the Letter and on Home → "AI in this Project" | 2 | Project settings › Shape |
| 9 | Content blocking for this site (Profile, per-site) | 04 · page broken · "this site doesn't work" | site-info button left of the address → "Blocking on this site: Off" (names Studio) | 2 | Settings › Privacy › Site exceptions |
| 10 | Site permissions | 04/43 · prompt denied · "let it use the microphone" | site-info → named permission switches | 2 | Settings › Profiles › Sites |
| 11 | What opens at launch (browser) | 14 · launch · "tomorrow I want a clean start" | receipt line: "Next time: Reopen like this · Start fresh" | 1 | Settings › On launch |
| 12 | Where links open / route rules (Profile) | 23 · announcement · "why did this open in Halden?" | "Opened in Halden onboarding · Undo · Change rule"; 21 never pre-selects Always; the rule can be deleted from the line that made it | 1–2 | Settings › Where links open (24), filtered to the site |
| 13 | Links from other apps (browser) | 22 · first external link · "Slack links should open in Studio" | Glance header: "From Slack · opened in General ▾" | 2 | Settings › Where links open › From other apps |
| 14 | Glance limit and archive time (space) | 35 · limit hit the 3rd time · "it keeps closing my Glances" | overflow note: "Keeps 5 Glances · Change"; 34's header says how long items are kept | 1 | Settings › Glance |
| 15 | Search engine and bangs (Profile) | 07 · typing · "I want DuckDuckGo" / 63 · first `!g` | last dropdown row: "Search with Google · Tab to change"; a bang row shows "My bangs" | 1–2 | Settings › Search |
| 16 | Browser text size (browser) | any · 65-year-old · "the browser's own text is too small" | View menu and palette: "Bigger browser text" (⌘+ keeps zooming the page) | 2 | Settings › Appearance › Text size |
| 17 | Profile colour on the frame (Profile) | 02 · first tinted Window · "why is my browser green?" | right-click blank chrome → "Profile colour: off" | 1 | Settings › Appearance › Colour |
| 18 | Pictures on Home (kept on this Mac / off) | 03 · first snapshot · "I don't want screenshots kept" | "Pictures ▾" beside the preview on hover | 1 | Settings › Home |

Not settings: lease length or "remember" (ADR-0033: per-Run choice only; 51 never focuses Grant first); default
browser (a one-time offer at 22 when a link arrives while Dunton is not default). Later rows: extension site access
(05, Chrome habit), reading appearance (70, "Return to original" stays a separate one-action escape), Glance close
safeguards (33: "Always ask · Never for this site").

### 2c. The unified prototype

```text
.work/browser-redesign/one/
  index.html                       the one page; loads kit → scripts/ux/heft-core.js → core → views manifests → tours
  core/manifest.js                 ordered list of every script (classic); edited by the integrator only
  core/dunton.js                   global registry `Dunton`, settings store (scopes, inheritance), fixture clock, bus
  core/views.js                    shared view facts: id, title, cluster, sitemap page, required states, settings owned
  core/frame.js  core/frame.css  core/layouts/{sidebar,vtabs,strip,onerow}.css
  core/router.js  core/tweaks.js  core/tweaks.css  core/meter.js  core/tours.js  core/presets.js
  core/settings.js  core/authors.json  core/REQUESTS.md (append-only requests to the integrator)
  views/<cluster>/<nn>-<slug>.<letter>.js|.css|.paths.js     one variant file per author per view (or per cluster module)
  views/_shared/<letter>.js|.css                             each author's shared code
  ports/<nn>-<slug>.<letter>.js|.css                        round-1 ports, letters kept
  tours/<slug>.js   ledger/{heft,reach,felt}.jsonl  ledger/notes.md
  verify.cjs  build-index.cjs      (call ../../scripts/ux/*)
```

Kit stays `../kit/` with the §2d changes. No build, no `fetch()`, no iframes for views, no service worker. Opening
`index.html` by double-click must work.

**Registry API** (every variant file ends with one call):

```js
Dunton.view({
  id: '51-lease-grant', variant: 'a', cluster: 'runs',            // id and cluster must exist in core/views.js
  name: 'Sentence and limits',                                      // shown in the panel; author is NOT shown
  where: { requested: 'dialog', granted: 'chrome-band' },           // every required state → page|overlay|panel|chrome-band|dialog
  frames: ['strip', 'onerow', 'vtabs', 'sidebar'],                  // a missing one shows a "not built" card
  settings: ['lease.revoke'],                                       // ids from core/settings.js offered in place
  keys: ['Escape', 'Meta+Enter'],                                    // compared against frame and browser keys by verify
  familiar: 'chrome',                                                // chrome | safari | arc | new → "Most familiar" preset
  mount(ctx) { /* draw into ctx.root */ return { setState(id) {}, update(ctx) {}, unmount() {},
               metricHooks() { return { choiceSets: [], indicators: [], settingEntries: [] }; } }; }
});
// ctx = { root, state, variant, frame, newView, level, ai: { answers, acts, on(featureId) }, theme, density, width,
//   grey, data: DN, clock, profile, space, project, signal /* AbortSignal */,
//   settings: { get(id), set(id, value, { scope }), on(id, fn) },
//   shell: { address, tabs: { open, close, activate, list }, openTab(spec), setLayout(spec) },   // frame-part views only
//   go(viewId, { state, variant }), back(), toast(text, { undo }), announce(text),
//   openSettings({ settingId, scope, returnTo }) }
```

Rules: CSS scoped under `[data-view="51-lease-grant"][data-variant="a"]`; no document-level shortcuts (declare
`keys`, the frame dispatches); `unmount()` clears timers and leaves `root` empty (leftover nodes count as Heft);
views never draw chrome (address field, tab rows, identity plate, lease hatching, health words belong to the frame);
`ctx.settings.set` is the only way to change a setting; metric hooks return selectors, never scores.

**Frame module.** `Frame.mount(root, opts)` → `{ slots: { band, rail, page, overlay, panel, dialog, toast },
setLayout, setProfile, setSpace, tabs, newView(), resolveLayout() }`.
`resolveLayout() = space.frameOverride ?? profile.frameOverride ?? settings.onboardingFrame ?? 'strip'`. Layouts
come from round 1: `sidebar` from 02-A/B (02-C as its collapsed 56 px form), `vtabs` from 02-E, `strip` from 02-D,
`onerow` from 02-F; identity treatments (02-E's plate, 02-D's livery) are separate options labelled honestly ("E
treatment in Tab strip"). Profile controls offer "Same as default", space controls "Same as Studio", and always show
effective value + source. Changing the frame keeps Views, drafts, scroll and sign-ins. `newView`: `'tab'` opens a tab
with `03-home`; `'palette'` mounts `07-command` in `slots.overlay` with Home as a pinned tab; `'tab'` until answered;
frame changes never touch it. Minimal and the AI switches reach every view through `ctx.level` and `ctx.ai`; a
switched-off feature renders nothing. No Shape axis beyond these two: ADR-0034 already defines them.

**Routing and hash.** Hash only, back/forward work, Escape closes the top dismissible surface and returns focus.
`#/<view>/<letter>?state=main&frame=vtabs&nv=palette&lvl=std&ai=a1c0&theme=ink&density=compact&grey=1&w=960
&mix=arrival.a,routing.d,glance.g,03-home.c&tour=monday:3`. `mix` holds one letter per cluster plus per-view
overrides; `tour` is a checkpoint. Unknown ids are dropped with a notice, never executed. Presets are named `mix`
strings in `core/presets.js`.

**Tweak panel.** Closed: one 28 px greyscale handle, bottom-right, outside the simulated window:
`Heft 31 · Reach 82 · 2 paths blocked`. ⌃\ or click opens a 320 px sheet over the page edge; the preview keeps its
declared dimensions and never reflows or scales. Three rows: **Preset** (Recommended · Calmest · Most familiar ·
Founder's last), **This view** (‹ letter › and a state menu), **Frame** (four pictures). **More** (collapsed):
New View, Interface level, Answers/Acts, theme, density, greyscale, width (1440 · 1280 · 960 · "13-inch, large text"
1024×640), load ("Day 1" 6 tabs / "Month 3" 40 tabs), Scope (default · this Profile · this space, with inheritance
and reset), "Changed from preset" list, Copy link, Run tour. "All views" is a search box that opens the catalog in the
same tab; the 47 views are never listed inside the panel. Picks are per cluster; a per-view override shows "mixed".
A control that cannot apply to the current view is not shown, not greyed. ≤ 8 controls visible at once; the panel is
measured by `heft-core.js` as a Panel and must be green; its own number is printed inside it. Keys while the panel
has focus: `[` `]` variant, `,` `.` state, `1–4` frame, `T` theme, `G` greyscale, `D` density, `W` width.
Presets never change consent or turn AI on; "Calmest" = lowest worst-state Heft among combinations that pass Reach
and readability; "Most familiar" = Tab strip, New View = tab, `familiar: chrome|safari` variants, stable split widths;
"Recommended" is marked provisional until coverage is complete.

**Live meter.** `core/meter.js` runs `heft-core.js` 300 ms after any mount, state, axis or tour step; the same
file runs in CI, so numbers cannot drift. Collapsed: two numbers with the band written as a word. Expanded: eight
part bars for the active surface and the window with raw values and the three heaviest elements as selectors
(hover outlines them); a table of every view in the combination: rest Heft, main Heft, Reach (machine part live,
Cold from the last ledger row); **Typical** = dwell-weighted mean window Heft over the tour steps; **Worst** = worst
required checkpoint; coverage "31/47 views checked · 12 moments pending"; unvisited = "Not measured".
`measure.cjs` records the same two numbers so the live and recorded figures agree.

**Tours** (`tours/<slug>.js`, steps `{ go, state, say, dwell } | { press } | { click: 'role=…' } | { expect }`,
the same selectors `reach.cjs` uses, so a tour also runs in CI): First hour (00 → 42 → frame → browse → first ⌘T →
01); Monday return (14 → 03 → 10 → 13 → 17); Link from Slack (22 → 30 → 32 → 23 → 24); A Run needs my tabs (17d →
50 → 51 → 53 → 52 → 17e); Keep AI out of Halden (17 → Project AI off → 06 is gone); Bigger and calmer (text size,
One row, Minimal, Glance limit); Keep a useful finding (30 → 31 → 32 → 16 → 06/19). Each shows one narration line,
▸ to step, the meter after every step. Collision cases are explicit tour checkpoints: active lease + route
announcement, panel + split, Profile override + space override. Native OS shortcuts stay "host verification pending".

**Round-1 originals.** The catalog page lists all 48 under "Round 1 (own frame)" with their last ledger Heft; a
link opens the original file in the same tab (Back returns). Ported variants appear under their view with the same
letter, so the founder can compare original and port side by side.

### 2d. Kit changes for wave 0

- Fonts self-hosted in `kit/fonts/` from `/Users/afurculita/Developer/workspace/node_modules/@fontsource*` for the
  families `dunton.css` imports; the Google Fonts `@import` goes.
- Tags the probe reads: `data-surface`, `data-site` (replaces `.site`, which collided with variant classes),
  `data-heft="content|picture|identity|transient"`, `data-choice-set`, `data-indicator="persistent|task-active|
  transient"`, `data-ai-feature="<id>"`, `data-setting="<id>"`, `data-view`, `data-variant`.
- Shared components that round 1 duplicated (`dunton.css` + `kit/components.js`): address field, tab row and
  vertical tab list, identity plate, Profile mark (Studio square + lines, Personal circle + dots, Halden shield +
  hatching), lease hatching + Revoke, receipt line, toast with Undo, keycap, menu, sheet, dialog, settings row
  ("value · Same as Studio" with scope), icon set, `[hidden]{display:none!important}`.
- `sites.js`: add Onfido, Drive PDF, Linear, Confluence, a provider Thread page, a YouTube page (Quiet browsing
  moment); narrow layouts; site styles injected before page styles.
- `data.js`: a Project mark that is not a letter, sign-ins and extensions per Profile, an archived Project, one
  objective sentence per Project, event times, an active lease, "Day 1" and "Month 3" tab loads with long titles,
  a fixture clock.
- `kit/vocabulary.json`: object names (Profile, Project, space, View, Thread, Run, Glance) and the banned words.

## 3. Variant strategy and build plan

**Resolution.** One mechanism per cluster per author (Opus), carried across every view in the cluster with all
required states in all four frames. This puts all three authors on every view (founder ask 1) and gives the founder
a panel of about 13 axes with per-view override (founder ask 2: the perfect combination can still be mixed view by
view). Fable's point stands inside each cluster: routing, Glance and leases are one module with states, not five
files. Astra's 117 per-view variants would let a transient banner in 23 sit beside a chip in 20; incoherence is its
own bloat.

**Port scope.** 16 ports in wave 1: the 7 picks (03-D, 07-D, 10-D, 11-E, 14-D, 15-D, 17-D) and 9 rivals that at
least one adviser measured calmer or named as the better default (03-C, 03-F, 07-A, 10-E, 11-D, 11-F, 14-E, 15-A,
17-E). 02's six become the four layouts plus identity treatments in the frame module. The 26 others stay reachable
from the catalog in their own frame with ledger Heft. Porting the rest is §6 #1.

**Clusters (8), each one module per author, letters a (Fable) · d (Opus) · g (Astra).**

| Cluster | Views | Top bloat risk (every variant answers it) |
| --- | --- | --- |
| Arrival | 00, 01, 08, 42 | question stacking (§5); offers becoming a setup dashboard |
| Browser basics | 04, 05, 60, 61, 62, 63, 70 | Profile/Project badges on every row; a filter bar on every data page |
| Threads & Knowledge | 06, 16, 18, 19 | provenance, scope and binding chips on every item |
| Project operations | 13, 17d, 17e, 25, 26 | Home or health becoming a dashboard of always-on panels |
| Routing | 20, 21, 22, 23, 24 | reasoning in the band; a chip on every navigation ("Why?" link only) |
| Glance | 30, 31, 32, 33, 34, 35 | a second tab system: stack, overflow, archive and limit UI always visible |
| Identity | 12, 40, 41, 43 | a Profiles × spaces × Projects matrix (banned by B13; worst for the 65-year-old) |
| Runs & leases | 50, 51, 52, 53 | eight grant facts as eight nested cards; audit stream in chrome |

62 and 63 are marked exploratory, pre-charter, in the catalog. Each cluster is tested in its quiet state and its
difficult state (long names, failure, active lease, 40 tabs).

**Lanes.** Fable writes only `*.a.*`, `*.b.*`, `*.c.*`; Opus `*.d.*`–`*.f.*`; Astra `*.g.*`–`*.i.*`; plus
`views/_shared/<letter>.*` and `NOTES-<author>.md`. `core/*`, `kit/*`, `tours/*`, `core/settings.js` belong to the
integrator; changes go through `core/REQUESTS.md`. Ledger appends never conflict. `core/authors.json` maps letters to
authors; reviewers do not open it.

**Waves (≤ 8 agents at once).**

| Wave | Agents | Work | Gate |
| --- | --- | --- | --- |
| 0 Integrator | 1 (Opus, who wrote the probe draft) + Fable and Astra review the API before it freezes | `core/*`, frame with four layouts, `scripts/ux/*`, calibration replicas, §2d kit changes, `settings.js` with the 18 rows, two example ports (03-D, 07-D), draft `docs/product/16` | a sample module mounts in all four frames; meter and `measure.cjs` agree to the point; replica Chrome scores in band; the API is frozen |
| 1 Ports | 6: Opus ×3 (03-F, 10-D, 10-E · 11-D, 11-E, 11-F, 14-D, 14-E · 15-D, 17-D, 17-E), Fable ×1 (03-C, 07-A, 15-A + 02-A/B/C treatments into `sidebar`), Astra ×2 (seven tours + `vocabulary.json` + `.paths.js` for the 16 ports; calibration verification + felt dry run) | own files only; each port strips its own chrome, moves markup into `ctx.root`, replaces toasts with real routes | every port green or amber-with-reason in all four frames; blind felt + Cold find on the ports (Fable + Astra on Opus's, Opus + Astra on Fable's) |
| 2a | 6: Arrival + Routing × 3 authors | one cluster module each, all states, four frames, `.paths.js` | cluster tour passes; Heft + Reach recorded |
| 2b | 6 + 2 reviewers of 2a: Glance + Runs & leases | same | same; 2a review runs in parallel |
| 3a | 6 + 2 reviewers of 2b: Threads & Knowledge + Project operations | same | same |
| 3b | 6 + 2 reviewers of 3a: Browser basics + Identity | same | same; 3b review follows |
| 4 Merge | 8: one per cluster | the founder's combination URL is the input; build the chosen design in all four frames; sitemap pages updated; `docs/product/16` final | ledger green across frames and both configs; tours pass; Product Reach ≥ 80 with min ≥ 60 |

**Review protocol per cluster.** Two blind reviewers (the two non-authors) each run Felt Heft (§2a) on `rest` and
`main` and Cold find (§2b) on every moment in the cluster, alone, without the measured numbers. Slight confusion = a
wrong first action, a wrong scope expectation, or a needed hint; it refuses the variant for that moment. Heft and
Reach rows are recorded by the scripts before the review opens; reviewers add felt rows and Cold results. The pick
per cluster needs: green or amber-with-reason Heft, Reach ≥ 80 on primary moments, no refusal. The founder picks in
the panel; the URL is the record.

## 4. Re-analysis actions (the 8 round-1 picks)

Numbers below are the advisers' own probes, each on its own scale (Fable: Chrome = 100; Opus: 0–100, Chrome ≈ 27;
Astra: component estimates from source). Wave 0 re-measures everything in Heft v1. The direction is the same in all
three probes for every pick.

| Pick | Action | Heft evidence | Reach evidence | What changes |
| --- | --- | --- | --- | --- |
| 02-E Profile frame | **Change** (pick is moot: four layouts) | Fable 194 red (24.8 % share, 65 words, 22 controls); Opus 42 amber vs 36 reference, 69 with Workbench open; Astra 23–25 % territory ≈ 12 M alone | Settings is a toast; footer Settings and View labels vanish ≤ 1180 px; no frame override anywhere (Reach 0) | Each layout ≤ its replica + 5. `vtabs`: at rest only space label + tabs (a Thread is a tab); 232 px, collapsible to 56; tint matte 4 px; plate = mark + Profile + space (email on hover); health as icons unless wrong (F's rule, all layouts); lease shown once (hatching + Revoke). Add the right-click Frame menu (#1–3) and Profile colour off (#17). |
| 03-D Snapshot | **Keep mechanism, cut quantity; 03-C stays live** | Fable 238 red (317 words, nest 3, 49 small words); Opus 76 red (266 words, 23 choices, 4 hues, 11 px glyphs); Astra: 368 px column, six Working Set buttons duplicate the tabs, 10–11.5 px metadata | New View absent (Reach 0); pictures privacy is passive text | Snapshot + objective + one "Since you left 13:20 → 15:20" line; ≤ 3 other Projects in one row, shelf on demand; glyphs → words, only when a Project needs you; one hue; New View footer line for the first 3 new tabs (#4); "Pictures ▾" beside the preview (#18). Target page green, ≤ 90 words. |
| 07-D Address bar | **Keep; flatten** | rest green (Opus 28); open red: Fable 181 with nest 6, Opus 54 with nest 4 and 212 words | Tab is swallowed while open (focus trap, Astra); "Ask is off" state absent | Group names as text headings, no boxed lanes; ≤ 5 rows per group; keys on the focused row only; scope line once under the Project chip; "Search this Project" as a focusable action, normal Tab; a visible "Tab searches Halden" hint the first three times; when Answers is off the Ask lane does not exist. Target overlay green when open. |
| 10-D Window stage | **Swap**: 10-E One line is the default for ⌥Tab tap; D grows in on hold > 400 ms or explicit "All windows" | Fable 198 red (291 words, 26 indicators, 38 boxes); Opus 54–59 amber; Astra ≥ 28.7 M from full-window displacement + 9 destinations | "Change the rule" has no handler; unplaced Projects shown on every return | All three advisers. D fixes: previews `data-heft=picture`, no text inside, title + space under; ≤ 5 initial destinations, unplaced Projects on demand; stable favourite slots; slot keys only while ⌥ is held. |
| 11-E Lanes | **Keep for the Spaces page; carry D's Livery into the frame's identity plate; add the space menu** | Fable 99 green (browse); Opus browse 19 green but overview 73–86 red (232–314 words, 3 hues, depth 4); Astra: 9 Profile controls before any space action, 16×22 px targets, "Actions for…" opens Retire directly | Profile settings has no handler; frame per space missing; rename by double-click only | Say "uses its sign-ins as they are" once in the header; a lane = mark, name, spaces, counts on focus; real space ⋯ menu: Rename, Browser frame (#3), Move View, Project, Retire (an ellipsis never retires); targets ≥ 24 px; sign-in consequence on the destination lane during a move. |
| 14-D Already back | **Keep, after the launch setting exists; open decision 2 settled** | Fable 192 red (117 words from two-line ghosts); Opus launch 40 but a 99-word banner, Working Set 69 red; Astra: ghosts and rows show the same 8 Resources twice, global ⌘Z | startup setting unreachable (Reach 0) | Banner = one line: "13 Views back in 3 windows · 2 need you · Undo", plus "Next time: Reopen like this · Start fresh" (#11) asked once at the first restore, then silent; ≤ 6 ghosts in the strip, the rest on Working Set; failed placeholders only where recovery happens; Undo scoped to the restore. |
| 15-D Lean | **Change the default**: stable widths, 100 % text; "Room follows focus" opt-in from the pane menu; 15-A stays live | Fable 176 red (10 indicators at rest); Opus 40 amber, 19 % whisper; Astra: fit shrinks 14 px text to 11.2 px, which fails readability regardless of Heft | "Room goes to" is a good 2-step path but "Stays put" is ineffective with three panes | Captions ≥ 12 px; keycaps only in menus and on pane-header focus; pane chips and landing ghosts only on hover or drag; keep one address bar and F's third-page-as-tab; fix "Stays put" for three panes. |
| 17-D Letter | **Keep the sentence and two steps; cut the page around them; E's one-at-a-time for review** | Fable 222 red (227 words, 31 controls, 27 small words); Opus 53 amber, 60 in decide (3 hues); Astra: nine-command legend, 78 px peek = 8.7 % of height | no per-feature AI entry (Reach 0); "Add sources" and "Set up a Run" are toasts; Evidence hidden until hover | Letter ≤ 90 words: sentence, two steps, one Review button; legend → Help; labelled Evidence beside each consequential claim; Knowledge-by-kind as its own state; one accent in decide; Project ⋯ → "AI in this Project" (#8); mount the real source picker and Run review modules. |

Pattern: the picks won on mechanism and lose on quantity (words 5–15× the reference, a key footer, a datum line and
a receipt in every state) and on findability (one in-place setting path across all eight). The ledger now polices
quantity; the inventory polices findability.

## 5. Onboarding load

The decisions push first run towards five questions: frame, New View, shape, import, default browser. A wizard of
five is the Arrival cluster's biggest bloat risk and a Chrome newcomer's first impression. Proposal, honouring
"asked during onboarding" for the frame:

1. **Browse first.** A working window with the Tab strip and a page is behind every offer; nothing blocks typing an
   address (ADR-0034 §12). Ignoring an offer is a final answer; it never returns.
2. **Screen 1, Shape**: three cards from ADR-0034 §12 ("Just a browser" pre-selected, "Browser and Projects",
   "Projects and AI"), ≤ 40 words. If Chrome profiles are found, one line under the cards: "Bring over Chrome's
   bookmarks and passwords · Later" (42 runs after the shape, one list, one screen).
3. **Screen 2, Frame**: four pictures, Tab strip pre-selected, the live window behind the card changes on hover so
   the picture is the preview; "Decide later" keeps Tab strip. ≤ 30 words. Per-Profile and per-space overrides are
   not asked here; they live where the Profile or space is (#2, #3).
4. **New View moves to the first ⌘T**: the Home footer line (#4) on the first three new tabs. It is still the first
   session, and the question appears exactly when its answer matters. New tab until answered. (§6 #2.)
5. **Default browser moves to the first external link** (22): "Dunton isn't your default browser · Make it · Not
   now". It is a one-time offer, not a setting. (§6 #6.)
6. The whole first run is measured as a Page and must be green at both screens; the First-hour tour is its test.

Result: two screens with one decision each, both pre-answered, plus one line for import. The other two questions
arrive at their moment of need, which is also where Reach scores them.

## 6. Founder decisions

> **Answered 2026-10-28.** #1 **A: port all round-1 variants now** (the original authors port their own; wave 1
> grows from 16 ports to all of them). #2 **B: New View asked at the first ⌘T** (sitemap 00 and 03 updated).
> #5 **A: Frame on its own onboarding screen.** #6 **B: default-browser offer at the first outside link** (sitemap
> 01 updated). #3 and #4 take the recommendations (Switcher E on tap with D on hold; Splits stable widths) as the
> "Recommended" preset only; both stay switchable in the panel.
> Also 2026-10-28: **R-1** the word "AI" appears only as a name: the shape "Projects and AI" (ADR-0034 §12) and
> the AI on/off switches. Everywhere else features say what they do (Answers, Acts). **R-3** no real browser
> screenshots; the replicas stand on Astra's source-based corrections, with a quick visual check by the founder
> only if a frame lands within 2 points of its limit. **Pace:** the 8 clusters are designed in parallel with the
> API fixes (notes first, code after the freeze), instead of waves 2a–3b in sequence. **Names:** the reading
> view is **Reader mode**; Persona shows as **Sign-in**, and creating one first asks *Keep work and personal
> separate* (a Profile) or *Use another account on a website* (a Sign-in). Evidence:
> `one/review/naming/RESULT.md`.
> Also 2026-10-30: **Blind reviews** cover contenders only: reviewers glance at every design of a view side by side,
> keep the best 2, and only those get the full felt rating and Cold find; the rest stay marked not reviewed.
> **40 tabs:** frame tab titles already counted at a quarter (the question assumed otherwise); Restore at 40 tabs stays red in Vertical tabs and Sidebar, accepted as an honest cost that blocks nothing. The
> rest rule and replicas are unchanged. **Run access:** a Run may send from the start, behind the grant step; this is the Recommended preset's
> default, and read-only stays switchable in the panel. **Live grant:** the window with a live grant is scored against
> the window-with-task budget, with the access bar counted as a band.
> Also 2026-10-30, after the blind reviews: **Grant:** one picker at the grant step, "Read and fill" or "Also send"; "Also send" is the default. **Grant place:** a page step when I start a Run myself, a dialog when a working Run asks for a tab. **Wording:** the one-wording list in `one/review/SYNTHESIS.md` § 4 is accepted. **The switch** is named for the jobs it controls: "Agent Runs" where there is room, "Runs" where it is tight; "Acts" leaves the interface. **Tab titles:** a tab's title is its page heading. **Sign-in row:** "Ask which Profile to use when I sign in", owned by 12. **Switcher:** the Recommended preset uses 10-E. **Top bar line:** the ruler-style datum rule goes in every frame, as DESIGN.md says.

1. **Port the remaining 26 round-1 originals?** A: port them all now (~26 agent sessions). B: keep them reachable
   in their own frame from the catalog, port one on request. Recommend **B**.
2. **When is New View asked?** A: a third onboarding screen. B: on the Home footer at the first three ⌘T, still in
   the first session. Recommend **B** (asked when it matters; one fewer screen).
3. **10 Switcher default.** A: keep D Window stage on ⌥Tab. B: E One line on tap, D on hold or "All windows".
   Recommend **B** (all three advisers; D's Heft is red in every probe).
4. **15 Splits default.** A: keep "Room follows focus" with text fit. B: stable widths, 100 % text, follow-focus as
   an opt-in from the pane menu. Recommend **B** (text fit drops body text to 11.2 px).
5. **Frame screen in onboarding.** A: its own screen with Tab strip pre-selected and live preview. B: merged onto the
   Shape card. Recommend **A** (one decision per screen; the frame question stays visibly "asked during onboarding").
6. **Default-browser offer.** A: in first run. B: at the first link from another app while Dunton is not the default.
   Recommend **B**.

### Founder decisions, 2026-10-30 (evening)
- **A space gets its own AI switch.** "Keep AI out of the bank work" is answered in the space. AI scopes become space, Project, Profile; the stricter one wins.
- **A person can choose their own downloads folder.** "Save downloads to" gains a chosen folder, picked in the macOS folder dialog.
- **The whole-browser scope is named "All Profiles"**, not "Everywhere": captions read "All Profiles" and "From all Profiles".

## Founder decisions, 2026-10-31 (UX review 2)

Sidebar is the default layout. Sidebar top: Project name over "Profile · space". The address field asks AI and starts a
Run (after "Start run") when AI is on. The sidebar resizes (200–360 px) and hides (⌃⌘S). One panel rule: notices under
their sidebar row, palettes and sheets centred over the page. No rulers or plain divider lines; the page is a raised card.

## Founder decisions, 2026-10-31 (after blind verdicts on build 2)

The AI switches (Answers, Agent Runs) also offer "All Profiles". A Run's access defaults to "Read and fill only";
"Read, fill and send" is a choice the person makes.

## Founder decision, 2026-10-31 16:30 — Projects are subtle, never a mode

"Why do we need to ask? Make Projects something subtle that can be used when you want to use things as a simple
browser and when you want full project management." No "Just a browser / Browser and Projects" level, no first-run
question. A space without a Project is a plain browser; a space in a Project quietly shows the Project (name over the
space, its page, its switcher). Starting a Project is one quiet action ("Make this a Project…"), never a mode.

## Founder decisions, 2026-10-31 21:45 (after the third blind round)

- Secondary buttons are plain text everywhere (the kit rule since build 3); the primary is the only filled button,
  rightmost. Views still drawing outlined secondary pills get fixed.
- The Spaces and Profiles sheet (11/b) shows one pane under 1000 px: Profiles or spaces, not both side by side.
- Commit the current state, then fix the ux5 findings (build 6), truth bugs first.
