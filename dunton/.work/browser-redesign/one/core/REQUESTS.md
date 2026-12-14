**Not frozen (2026-10-30): the fix round after the blind reviews is open (R-fix-round, R-founder-2). The coordinator re-freezes before the final measure.** Every row needs re-measuring on the new core.
**Tooling stable from 14:05 (2026-10-28): no heft-core / measure / verify / reach / gone / core-hash changes until the final measure.** Later tooling requests wait for after wave 1.
Freeze exception 2026-10-29: core dialog width, Run plate and One row health fixes (R-51a-1, R-50a-1, R-52a-1), plus a reach.cjs hint that lists the visible menu items when a path's menuitem is not found. Measures are unchanged.
Freeze exception 2026-10-30 (founder decisions, ledger blocker): live grant scored as a task with the access bar as a band; `runAccess` axis, may-send by default; tab title rule for Run-only views; the ledger is read line by line and archived; `latest.js` keeps the newest row per checkpoint. Core is frozen again after this.
Freeze exception 2026-10-29 (R-browser-basics-d-1): history Profiles and two download fixtures. After this, core, kit and scripts are frozen for the final measure.
Freeze exception 2026-10-29 (R-project-ops-d-1): a state whose AI master is off gets the tab title "Turned off". Core changed, so rows need the final measure.
Freeze exception 2026-10-29 (runs, threads, routing): frame hooks follow their cluster (R-52d-2, R-12a-1); `ctx.settings.undo`; hook settings and toast; `--dn-panel-w`; `tabTitle`; feature rows findable; `reach.cjs` waits up to 1 s for a target; `measure.cjs --states` and `--fresh`. Core files changed, so every row needs the final measure.

# Requests to the integrator

Append only, newest last. Format and process: `core/API.md` § 16. New blocks use `R-<lane>-<n>` (for example `R-15a-1`), so parallel lanes never pick the same number.
The integrator answers under each block with one of:

- `→ done <file>`
- `→ refused: <why>`
- `→ changed: <what instead>`

The wave-0 entries below are decisions the integrator made while building the core. Fable and Astra review them with the API before it freezes.

## R-1 · integrator · 2026-10-28 · closed (founder)

- **Need:** an exception that lets the word "AI" appear in one settings row.
- **Why:** inventory row #8 is labelled "AI in this Project", and its control reads "Turn off AI in this Project". "AI" is a banned word in `kit/vocabulary.json`.
- **Done so far:** the row carries `allowWords: ['AI']`. The Reach Words check honours it for this row only.
- **Proposed:** the founder confirms the exception, or gives a new label. One candidate is "Answers and Acts in this Project".

- **→ done (founder, 2026-10-28), closed.** "AI" is allowed only where it is a name: the shape name "Projects and AI"
  (ADR-0034 §12) and the AI on/off switches (the masters Answers and Acts, and the row "AI in this Project").
  Banned everywhere else; features say what they do. `kit/vocabulary.json` now has scoped `exceptions` (by setting id
  `ai.answers`, `ai.acts`, `ai.project`, and by `data-shape="projects-and-ai"` inside the Shape question place). The
  row-level `allowWords` in `settings.js` is gone; `reach.cjs` reads the exceptions and fails if `reach-core.js` drifts
  from the banned list. Not a global unban.

## R-2 · integrator · 2026-10-28 · answered

- **Problem:** the One row frame at rest fails the rest rule in both configs.
  - The rule says Dunton's window at rest may be at most the Safari replica + 5.
  - The Safari replica measures 0, so the limit is 5.
  - Dunton's One row frame measures 6.5 in the default config and 7.8 in the heaviest.
- **Cause:** One row has 10.9 controls at rest; Safari has 7.9. The extra controls are:
  - site settings in the address field;
  - the Project button;
  - the Browser menu.
- **Effect:** every variant fails in One row until this is settled.
- **Options:**
  - **A.** In Minimal, hide the Project button. "Show Projects" moves into the Browser menu. The default config then passes at 4.3; the heaviest still fails.
  - **B.** Show site settings only when the address field has hover or focus, as Safari does. Both configs then lose one control.
  - **C.** A founder-signed exception for One row.
  - **D.** Re-measure the Safari replica first (R-3). Synthesis expected Safari at about 6, which would set the limit at about 11. Under that limit, One row passes as it is.
- **Recommendation:** **D, then B.** Do not tune the frame against a replica that has not been checked.

- **→ answered (2026-10-28): One row passes; option B not applied.** With Astra's corrected replicas (one tab each,
  Safari 26.4 Compact) the Safari reference is 3.6 at both widths, so the limit is 8.6. Dunton's One row window at rest,
  with one tab, measures **0** in both configs at 1440 and 960. The old failure came from the v1 Safari replica,
  which had nothing at rest. Option B (site settings only on hover or focus) would make One row lighter than Safari
  itself, which CALIBRATION.md says shows the Page menu and Reload at rest. That is not honest to Safari, so B is
  not applied. Options A and C are not needed.

## R-3 · integrator → Astra (wave 1, calibration check) · 2026-10-28 · closed (founder)

- **Need:** check the replicas in `scripts/ux/calib/` against fresh screenshots of the named versions. These are Chrome 141, Safari 26 compact, Arc 1.70 and Edge 141.
- **Why:** the replicas were built from the §2a spec and the known default layouts. Nobody has compared them with real screenshots yet.
- **Measured v1 references at 1440 (and at 960):**

| Replica | 1440 | 960 | Synthesis expected |
| --- | --- | --- | --- |
| Safari compact | 0 | 0 | about 6 |
| Chrome | 14.3 | 14.3 | about 10 |
| Arc | 19.2 | 19.2 | about 14 |
| Edge, vertical tabs only | 7.6 | 7.7 | — |
| Edge, everything on | 37.8 | 39.9 | about 30 |

- **Process:** if a replica is wrong, fix the replica. Then re-run `measure.cjs --calib` once. Never tune a replica to rescue a variant.

- **→ re-measured (2026-10-28, Heft v2, one tab per replica, both widths):**

| Replica | v1 (1440 / 960) | v2 (1440 / 960) | Territory low v2 (1440 / 960) |
| --- | --- | --- | --- |
| Safari 26.4 Compact (One row) | 0 / 0 | 3.6 / 3.6 | 0.058 / 0.074 |
| Chrome (Tab strip) | 14.3 / 14.3 | 5.9 / 5.9 | 0.098 / 0.126 |
| Arc (Sidebar) | 19.2 / 19.2 | 4.9 / 4.9 | 0.181 / 0.271 |
| Edge, vertical tabs | 7.6 / 7.7 | 11.7 / 11.7 | 0.241 / 0.336 |
| Edge, everything on | 37.8 / 39.9 | dropped: not a rest reference | — |

- Dunton at rest, one tab, both configs, both widths: Tab strip 1.3 (limit 10.9), Vertical tabs 1.3 (16.7),
  One row 0 (8.6), Sidebar 1.3 (9.9). No frame is within 2 points of its limit.
- Replicas are not held to our 13/12 px text rule (Edge's tab labels are 12 px); any other violation still fails `--calib`.
- **Founder decision (2026-10-28): no real browser screenshots.** The replicas stand on Astra's source-based
  corrections in `scripts/ux/calib/CALIBRATION.md`. If any Dunton frame at rest lands within 2 points of its limit,
  the coordinator and the founder do a quick visual check of the replicas. None does today. **Closed.**

## R-4 · integrator · 2026-10-28 · review

- **Gap:** synthesis §2a gives ramps for five kinds: frame, page, overlay, dialog and panel. It gives none for the assembled window or the chrome band.
- **Done so far:** `heft-core.js` uses integrator v1 values for those two. They are marked as such in the file.
  - Window ramps: controls 8–36, words 6–220.
  - Chrome band ramps: territory 0.02–0.08, controls 2–6, words 6–24.
- **Ask:** Fable and Astra confirm these values or replace them before the budgets freeze.

## R-5 · integrator · 2026-10-28 · changes to synthesis, for review

1. **References per width.** Replicas are measured at 1440 and at 960. A window is compared with the replica of the nearest width. Comparing a 960 window with a 1440 replica made every side layout look heavy.
2. **Empty layers.** An absolutely placed layer that paints nothing does not count as territory. One example is the empty menu or toast host. Without this rule, the frame scored 100 % territory.
3. **`metricHooks()` dropped.** The probe reads DOM tags directly (API § 6). A second source of truth would drift from them.
4. **Two extra clusters.** `everyday` (03, 07, 10, 11, 14, 15, 17) and `frame` (02) hold the round-1 picks. The 8 clusters in the synthesis do not include those views.
5. **The manifest is split.** The integrator owns `core/manifest.js`. `scripts/ux/files.cjs` generates `core/files.js` from the folders, so parallel builders never edit one shared list.
6. **No separate `build-index.cjs`.** The in-page catalog (`#/catalog`) replaces it. It lists the 48 round-1 originals with their ledger Heft. The old file is outside the integrator's write paths and can be retired.
7. **⌃ stands in for ⌘.** The host browser keeps ⌘T, ⌘L, ⌘K, ⌘W and ⌘, for itself. The prototype also accepts the ⌃ chords, and the Reach paths use them. Real ⌘ shortcuts stay "host verification pending".
8. **No Project Home row in the side layouts.** At rest, Vertical tabs and Sidebar show only the space label and the tabs, as §4 02-E asks. Home stays one step away, through ⌘T and the Project menu.

## R-6 · integrator → cluster authors · 2026-10-28 · open

- **Need:** in-place moments, written as `.paths.js` files, for the rows that today can only be changed in Settings.

| Row | Owner |
| --- | --- |
| `frame.profile` | Identity |
| `ai.answers` | Threads |
| `ai.acts` | Runs |
| `site.blocking`, `site.permissions` | Browser basics |
| `launch` | 14, ported |
| `routes`, `links.external` | Routing |
| `glance.limit` | Glance |

- **Already working:** each of these rows has a Settings fallback, and Settings search and the palette find every one of its need phrases.

- **→ partly done (2026-10-28):** `site.blocking` and `site.permissions` now have core moments in the site menu
  (`site-menu`, per site). The other rows still wait for their owner views.

## R-7 · integrator · 2026-10-28 · API 1 fix pass (blind reviews by Astra and Fable)

Finding ids: A-n = `review/api/astra.md` item n, F-n = `review/api/fable.md` item n. Duplicates are merged.

| Group | Findings | → done |
| --- | --- | --- |
| Measures fail loud | A-1, A-2, A-3, F-6 | `measure.cjs` exits 1 on any block (red at quiet or task state on any surface or the window, nesting ≥ 3, text under 13/12 px, violations, rest rule); `--verify` fails on any prescribed checkpoint without a current row; `verify.cjs` runs it; unknown `--views` and refused registrations fail; `reach.cjs` reconciles declared settings ↔ moments ↔ owners ↔ registered variants |
| Exemptions proven by the DOM | A-4, F-2, F-3, F-4 | `heft-core.js` v2: `data-site`, `.dn-fav`, `.dn-traffic`, scrim, identity, transient and review tools exempt only where the core put them; anything else is measured and recorded as a violation; tagged and inferred choice sets combine (max); all indicators count; UI outside the window is a violation |
| Real boxes | A-5, F-1 | every slot is a real box; the dialog host is painted by the frame; territory of non-page surfaces divides by the window |
| Freshness | A-2, F-7 | the core records the registering file; `run.cjs` hashes core, kit, heft-core, references, the module's js/css/paths and the author's `_shared` files; cluster modules work |
| Reach cannot be fooled | A-6, F-14 | complete store snapshots after pointer, keys and Undo, exactly one allowed key (row, scope, context, site), effective values of other rows must not move; InPlace = 1 only when the control's container shows `explain().source` |
| Human evidence | A-7 | Cold missing caps Reach at 59; Felt worse-band rule (mean of 2 non-authors, any 5 red, gap ≥ 2 needs a third); `ledger.cjs status` = blocked / needs review / accepted; authors cannot review their own work |
| Off means gone | A-16 | `gone.cjs`: AI off, Answers only, Acts only, and each of the 7 features off on its own; deep links to `needsAI` states must show the card; content exemption only for `DuntonData` strings. It found and fixed two real leaks: Home showed Run results with Runs off, and the frame showed the Run lease with Runs off |
| Lifecycle | A-9, F-11 | one sequence (API.md § 3); `update()` fires on space, Profile, Project, setting and axis changes; `ctx` fields refresh in place |
| Spaces and Windows | A-8 | per-space tabs and selection; `ctx.shell.spaces.activate/create`; `windowChanged` and the frame's announcement; the link keeps the space |
| Slots | A-10, F-9, F-10 | one view per slot, displaced views unmount, dismiss restores focus without summoning; `focusQuietly` falls back to the page when the target cannot take focus (One row's hidden tab); overlay and dialog centre on the page (`.dk-on-page`, `--page-*`, dialog inside `.fr-body`) |
| Slot follows behaviour | F-9 (coordinator ruling) | a surface that is modal (`aria-modal`, `alertdialog`, modal `<dialog>`) or keeps Tab inside (probe: Tab from the last control, Shift+Tab from the first; or `Tab` in `keys`) is measured as a dialog wherever it is anchored. `Frame.probeFocusTrap`; heft-core `measuredAsDialog`. A trapping sheet in the overlay scored 8.5 there and 29.6 as a dialog |
| Invocation and keys | A-11, F-8, F-13 | `ctx.summon`, `summonKeys` + `summonState`, `ctx.summonedBy`, `keyUps`/`onKeyUp`, `onCancel('blur')`, key grammar and reserved chords enforced at registration, keys dispatched top slot first, tab-list keys only in the chrome, Option chords by physical key |
| Menus | F-12 | `ctx.openMenu(items, { at, label, onPick })` with a documented item shape; both ports use it |
| Settings | A-12, A-13, F-15 | `explain` gives stored, inherited, effective, from, source; `reset`, `values`, `labelOf`, `search`; site rows carry the site in storage, explain, set and Reach |
| Declarations | A-15, F-5, F-18 | `frames`, `needsAI` read centrally (card for an ineligible frame or state); duplicate states, unknown slot keys, bad frames, unknown settings and bad keys refused |
| Layout bounds | A-14 | `ctx.bounds()`, slot container `dn-slot`, `verify.cjs` fails on cut-off controls and vertical document scroll at 1440 and 960 |
| Signatures | A-17 | API.md § 4: every ctx and shell member with arguments, returns, coordinates and lifetime; `address.onMove` |
| Names | A-18, A-19, F-17 | `quietState`/`taskState`, `slot`, `needsAI`, `DuntonData`/`DuntonKit`, `narration`/`seconds`/`mustSee`, `frameLook`, `side-panel`/`band` vs review panel, `primaryMoment`/`surface`, hash names (§ 14); glossary (§ 0). Old names are refused, not aliased (round-1 originals keep `window.DN`) |
| Shared files | F-16 | `views/_shared/<author>.*` or per letter; both are hashed |
| Proof | — | `review/api/regression/10-switcher.e.*` + `harness.cjs`: 10-E from the public API only; 206 checks pass (summon by Option+Space, Space moves while held, release switches, quick flip back, Halden keeps tabs and selection, blur cancels, Home › All Projects + Escape returns focus, typing + Enter crosses Profiles, the link keeps the space) |

- **→ refused: F-19** (warn when a variant drops sitemap states). Variant state ids are the author's own
  (`reentry`, `first-tab`), so matching them to sitemap labels needs a mapping nobody has written; a notice on every
  variant would be noise. Proposed for wave 1: authors who replace states add `covers: ['<sitemap label>', …]`.
- **→ answered: F-20** in R-2 and R-3.
- **Not machine-checked in API 1:** doc 16 block 3, "Heft up 3 or more points with no reason given". No review
  asked for it, and it needs a way to record the reason. Reviewers check the ledger by hand until a `ledger.cjs why`
  command exists. Said so in doc 16.

## R-8 · coordinator (cluster designers) · 2026-10-28 · content that is not Dunton UI

- **Need:** a Glance's own web page, the reading-mode article body (view 70) and a Run's result text (17d) were scored as Dunton UI.
- **→ done** (`core/frame.js`, `scripts/ux/heft-core.js`, API.md § 10). Ruling per synthesis §2a: Heft measures
  Dunton's own UI; the person's content is not Heft, like a tab's page. `ctx.contentRegion(kind, spec)` returns an
  element the core fills: `web-page` (the page as a tab shows it), `article` (that page's own headings and
  paragraphs), `run-output` (only `DuntonData` strings). The measures skip it only while its HTML is exactly what the
  core issued; a self-made or edited region is a violation. The region is a hole in territory. The Glance bar and
  note lines, reading-mode controls and the Run page chrome stay measured. Probe: a Glance with its page scored 27.5
  without a region (plus a violation) and 0 with one (bar only).
- File names in a Files tree are Dunton UI with the person's names in it: tag the names `data-heft="content"`.
- **Does `role=tree` count as a choice set? Yes.** A tree is one set; its options are all visible `treeitem`s
  (what the person scans). `treeitem` also counts as a control. Probe: a 12-item tree gives choices 12.

## R-9 · coordinator (Arrival designers) · 2026-10-28 · where AI may be turned on

- **Need:** ADR-0034 §12 lets the first-run Shape question "Projects and AI" turn AI on; the API said Settings only.
- **→ done** (`core/dunton.js`, `core/frame.js`, `scripts/ux/gone.cjs`, API.md § 8). The ADR wins. The allowed
  places are an explicit list, `Dunton.AI_TURN_ON_PLACES`: Settings, and the Shape question in views `00-first-run`
  and `08-shape`, inside the element `ctx.aiTurnOnPlace('shape-question')` returns. The core issues it only to those
  two views (others get a refusal notice, which fails `verify.cjs`). A moment that turns AI on elsewhere is refused;
  `gone.cjs` fails on a visible turn-on control (a master or a feature switch that is off) anywhere else.


## R-10 · Fable (02-frame looks) · 2026-10-28 · answered
Need: a measured row per frame look (`Dunton.frameLook`) so a look has a ledger entry and a band like a variant.  Why: `02-frame` looks `quiet-spine`, `hairline-rail`, `frame-chip` can only be checked by a scratch script today (`measure.cjs`, `verify.cjs` and `ledger.cjs` read `Dunton.variants` only; `frameLook=` is a hash axis but no checkpoint includes it).  Proposed: `measure.cjs --looks` runs the `02-frame/core` states × each look's `frames` × width × theme × density × config with `extra: { frameLook: id }`, keyed `look:<id>` in `heft.jsonl`; `verify.cjs` does the same for errors, overflow and cut-off controls; `ledger.cjs status` lists looks. Also seen while checking: in the One row frame the 40-tab `overflow` state cuts tabs off inside `.fr-tablist` (overflow hidden) with no look applied; `verify.cjs` does not catch it because it checks only `[data-view]` controls.
→ done `scripts/ux/measure.cjs --looks [ids]`: each look is measured as `02-frame/core` with `frameLook=<id>`, only in the frames it is built for. Rows are `02-frame/look:<id>` in `heft.jsonl` and show in `ledger.cjs status`. → changed: `verify.cjs` does not run looks (their measure rows carry violations). The One row 40-tab cut-off is fixed by R-13.

## R-11 · Opus (02-frame D/E/F port) · 2026-10-28 · answered
Need: show the space in the One row plate.  Why: 02-F at rest. `layouts/onerow.css` hides `.dk-plate-space` and its separator, so One row says only “Studio”. Hard rule: space and backing Profile readable before any consequence.  Proposed: keep both facts; stack them (Profile over space, as 02-F did) when room is short. The 02-e and 02-f looks do this today.
(One row hides the space)
→ done `core/layouts/onerow.css`: One row shows the Profile over the space (two lines) and never hides the space.

## R-12 · Opus (02-frame D/E/F port) · 2026-10-28 · answered
Need: the address sits in the active tab's slot, in tab order.  Why: 02-F. `onerow.css` hides the active tab and puts the address first (`order: -1`), so tabs jump on every switch: the exact Safari flaw 02-F fixed.  Proposed: render the active tab as the address; it widens in place.
(One row moves the address out of the active tab's place)
→ changed: left for the 02 reviewers after the wave-1 measure. Moving the address into the active tab's slot changes every One row measure and the tab order while 12 ports measure against it. The 02-f look shows it.

## R-13 · Opus (02-frame D/E/F port) · 2026-10-28 · answered
Need: a counted overflow control, and never zero visible tabs.  Why: 02-D and 02-F overflow (Month 3, 40 tabs). `.fr-tablist` clips with no count. In One row at 960, Standard level, the Project name (about 190 px) and a plate can push every tab out.  Proposed: Tab strip: “All tabs · 40 ⌄”, a list with a filter (02-D). One row: “+N”, a grid of the space's tabs (02-F). Keep the active tab and its neighbours visible; in One row ≤ 1180 the Project control shows its icon only.
(Tab overflow is silent (Tab strip, One row))
→ done `core/frame.js` `fitTabs()`: tabs that do not fit are hidden, farthest from the active tab first. The active tab always shows. One control counts them: Tab strip "All tabs · 40", One row "+33". It opens a menu of every tab, and the menu scrolls. → changed: "Project control icon-only at ≤ 1180 in One row" is left for the 02 reviewers.

## R-14 · Opus (02-frame D/E/F port) · 2026-10-28 · answered
Need: the band names the Profile (mark + name), the scope and the time left, and ⌥⌘. revokes.  Why: 02-D/E/F lease state. B10: Profile, target, duration and revocation unmistakable. The band reads “Run r-412 can use 2 tabs here until 15:35”; nothing handles `Alt+Meta+Period` (REVIEW keyboard table).  Proposed: `DuntonKit.lease`: “Run r-412 is using [S] Studio · 2 tabs · Read pages and fill forms · 15 min left · What it did · Revoke ⌥⌘.” (`data.js` has `scope` and `left`); the frame handles `Alt+Meta+Period`.
(Lease band misses the Profile, the scope and the time left; no key revokes)
→ done `kit/components.js` `lease`: "Run r-412 has access to 2 tabs in [S] Studio · Halden onboarding · Read pages and fill forms · 15 min left · End access". → changed: ⌥⌘. and ⌃⌥. are assigned to the runs views 50–53 (API § 6), so the runs build wires them; the frame has no Run model. "What it did" comes through the `lease-bar` hook (§ 7b).

## R-15 · Opus (02-frame D/E/F port) · 2026-10-28 · answered
Need: two verdicts: browser core and the Runtime.  Why: 02-D/E/F. Hard rule: they check independently; where both checked, show both. Synthesis § 4 (02-E): “health as icons unless wrong, all layouts”. The core shows only “Runtime unavailable”, never the browser-core verdict.  Proposed: at Standard, two quiet icons (browser core ✓, Runtime ✓) and the word for the one that is wrong. The 02-e and 02-f looks do this through `decorate`; it belongs in core.
(Health shows one verdict, never two)
→ changed: left for the 02 reviewers. Core health stays silent at rest and shows words only when something is wrong (rest rule § 11). Two icons at rest add two controls to every frame. A look, or 17e through `status({ health })`, can show both verdicts.

## R-16 · Opus (02-frame D/E/F port) · 2026-10-28 · answered
Need: the plate opens the space switch.  Why: 02-D/E/F all opened “Switch this window's space” from the identity (spaces grouped by Profile, “Spaces on one Profile share its sign-ins”). The core plate is a `<span>`: the place the eye goes for “where am I” cannot change it.  Proposed: the plate becomes a button → a space menu, or summons `10-switcher`.
(The identity plate is not a control)
→ done `core/frame.js`: the plate is a button ("<space> · <Profile>: switch space"). It summons `10-switcher` in its summon state. When no switcher is built, it opens a frame menu of spaces grouped by Profile.

## R-17 · Opus (02-frame D/E/F port) · 2026-10-28 · answered
Need: a space label at the head of the tab list, and a collapse to 56 px (automatic at 960).  Why: Synthesis § 4, row 02-E: “vtabs: at rest only space label + tabs; 232 px, collapsible to 56”. The core has no label and narrows to 208 px.  Proposed: a head row in `.fr-side` (mark + space name) and a collapse button; collapsed shows favicons only.
(Vertical tabs: the § 4 (02-E) layout actions are not in core)
→ changed: left for the 02 reviewers. The head row and the 56 px collapse change every Vertical tabs measure. The 02-e look can draw them through `decorate`.

## R-18 · Opus (02-frame D/E/F port) · 2026-10-28 · answered
Need: pinned tabs look pinned.  Why: 02-D (favicon-only at the strip's start), 02-E (tiles at the top of the list), 02-F (38 px). `kit/data.js` marks `pinned`; the tab list ignores it.  Proposed: `DuntonKit.tab(view, { pinned })` → favicon only; Vertical tabs and Sidebar show pinned tabs as a tile row.
(Pinned tabs are drawn like any tab)
→ changed: left for the 02 reviewers. Favicon-only pinned tabs change the Home tab in every frame.

## R-19 · Opus (02-frame D/E/F port) · 2026-10-28 · answered
Need: a monochrome provider badge, and a word when a Thread's tab closes.  Why: 02-D/E/F Thread tab. B16: thread glyph + the person's title + monochrome provider badge + continuation state; closing must not look like losing the Thread. The core shows the glyph only and closes silently.  Proposed: thread tabs add “Claude” (hidden under about 120 px of tab width); `closeTab` toasts “Thread “KYC vendor comparison” is still in the Project”.
(Thread tabs lose the provider and the “still in the Project” promise)
→ done `core/frame.js` `closeTab`: closing a Thread tab says "Thread “…” is still in the Project" with Undo. → changed: the provider badge comes through `tabs.update(id, { phrase: 'Claude' })` (meta text). A core default is for the reviewers.

## R-20 · Opus (02-frame D/E/F port) · 2026-10-28 · answered
Need: the two actions at the end of the address.  Why: 02-D/E/F. ADR-0025: two actions, two boundaries. A switcher looks for the star first.  Proposed: star (Bookmark to Library) always; Keep (in this Project) at Standard when there is a Project; each prints a receipt with Undo.
(Keep in Project and Bookmark to Library are missing)
→ changed: `address-end` frame hook (API § 7b). 62-library adds the star and 17-workbench adds Keep; core draws neither, so the rest rule stays as measured. Reviewers decide after wave 1 whether they become core.

## R-21 · Opus (02-frame D/E/F port) · 2026-10-28 · answered
Need: the Project control shows its attention word at Standard; Tab strip puts it first.  Why: REVIEW § 02 (steal from D: “Project as the first entry”); 02-E “Project · Decision”. The core shows an icon or the name, at the far right.  Proposed: `projectButton()` adds the word (“Decision”, review-zone hue); in Tab strip the button sits before the tabs.
(Project control: no attention word, and not first in Tab strip)
→ changed: left for the 02 reviewers (the attention word, and the Project control first in Tab strip).

## R-22 · Opus (02-frame D/E/F port) · 2026-10-28 · answered
Need: the sitemap's required state “Resolver-selected route announced”.  Why: 02-D/E/F route state: a card under the plate with both Profiles' marks, the rule, “Go to that window” and “Undo: open here as Studio”. The core states lack it.  Proposed: add state `route` to 02-frame/core, or name the routing view that owns it.
(02-frame/core has no “route announced” state)
→ changed: view `23-route-announce` (routing cluster) owns the route card. The routing build covers 02's required state "Resolver-selected route announced"; 02-frame/core keeps its states.

## R-23 · Opus (02-frame D/E/F port) · 2026-10-28 · answered
Need: the datum rule (chain ticks, accent origin meridian) where the chrome meets the page.  Why: DESIGN.md: the datum rule closes the context zone, and a plain border is never used there. The 02-f look draws it; the plain frame has a 1 px border.  Proposed: adopt it in core, or keep it as the 02-f look only (founder's call).
(The chrome ends in a plain border)
→ changed: founder's call (in the integrator report). Until then it stays in the 02-f look only.

## R-15a-1 · Fable (15-splits a/b/c) · 2026-10-28 · answered · (filed as R-10)
Need: a way to make a pane's tab the active tab without routing (`tabs.activate` goes to `02-frame`, which unmounts the view)  Why: 15-splits, every split state: the frame's address, back and forward should apply to the focused pane; today the ports mirror the URL with `address.setText` and back/forward stay on the tab that was active  Proposed: `ctx.shell.tabs.activate(id, { route: false })` → true, redraws the chrome only; or `ctx.shell.address.follow({ title, url, site })` that also retargets back/forward while the view is mounted
→ done `shell.tabs.select(id)` = `tabs.activate(id, { route: false })`: the address, Back and Forward follow the tab, and mounted views stay. Plus `shell.page.onNav(fn)` (R-27).

## R-15a-2 · Fable (15-splits a) · 2026-10-28 · answered · (filed as R-11)
Need: frame tabs as a drag source  Why: 15-splits/a Edge drop: round 1 split by dragging a View from the sidebar onto a page edge; in the one prototype the frame owns the tabs, so the port can only drag its own pane bars  Proposed: the frame sets `dataTransfer` `text/x-dunton-tab` = tab id on `dragstart` of a tab; a page view that accepts the drop calls `ctx.shell.tabs.list()` to resolve it
→ done: frame tabs are `draggable`. `dragstart` sets `text/x-dunton-tab` to the tab id.

## R-03a-1 · Fable (03-home a/b/c ports) · 2026-10-28 · answered · (filed as R-10)
Need: let a setting row's owner obligation be per variant, not per view, so a variant that has no picture and did not own the New View line is not forced to offer `home.pictures` and `newView` in place.  Why: `reach.cjs` fails "every variant of a row's owner view declares the row and has a moment for it", so 03-home a/b/c now carry all three rows in one Home menu (⋯) to pass; the coordinator asked that the New View first-three-tabs line stay out of ports that did not own it (03-D owns it), and A and C had no pictures at all (they now show one 96 px thumbnail of the resume point so `home.pictures` means something).  Proposed: `settings.js` owners as `{ view, variants?: ['d'] }`, or `reach.cjs` accepting a variant that lists the row with `offers: false` when another variant of the same view has the primary moment.
→ done (ruling, 2026-10-28): the in-place obligation is per variant. `Dunton.view({ notOffered: { 'home.pictures': 'keeps no pictures' } })` takes a reason. `Dunton.view` checks it (the view owns the row, the row is not also in `settings`, a reason is given). `reach.cjs` honours it. At least one variant of the owner view must still offer the row. 03 a and c may list `home.pictures` and `newView` there.

## R-24 · Fable (10-switcher a/b/c ports) · 2026-10-28 · answered
Need: `gone.cjs` must not read a tab's title as a feature label.  Why: every 10-switcher variant (a–e) fails "AI off" and "Acts only" in the state after a switch to Async runtime: the frame's tab strip shows the fixture tab "Thread-per-core, measured" (`kit/data.js`, studio-runtime), and `\bThreads?\b` matches it. The title is the person's content, not Dunton UI, and the ports do not draw it.  Proposed: skip text under `data-heft="content"` (and the frame's tab titles) in the feature-word scan, or rename the fixture tab (for example "One core per thread, measured").
→ done `scripts/ux/gone.cjs`: a whole text or label that is one DuntonData string (each " · " part) is the person's content, not a feature word. The fixture keeps its title.

## R-25 · Opus (14-restore d, e, f) · 2026-10-28 · answered
Need: four small frame hooks so restore can speak on the tab it is about, not beside it.  Why: 14-restore/d `launch`, `form`,
`ws`; e `linear`; f `launch`, `ws` (synthesis §4 for 14-D asks for ≤ 6 ghosts in the strip).  Proposed:
1. `shell.tabs.note(tabId, { icon, text, actions })`: a one-line notice the frame shows on that tab's page when it is selected
   (Form text not kept; Sign in again). Today a view can only show it next to the wrong page, because selecting a tab routes away.
2. `shell.tabs.select(tabId)`: select a tab without routing, so a band or side-panel view stays mounted.
3. `shell.tabs.placeholder({ title, url, site, kind: 'waiting' | 'failed' })` → id: a dashed tab in the strip or Views list,
   promoted by `tabs.open`-like `placeholder.promote(id)`; d and f would draw their rows there instead of in a page or panel.
4. A starting tab set per state (`states: [{ id, tabSet: 'one' | 'empty' }]`) and `DuntonData.loads.one`: `tabSet=one` is in
   the router but `loads` has no `one`, so it falls back to `day1`. Restore states need an empty or one-tab space.
5. Kit: `.dk-menu-head` and `.dk-menu-note` are 12 px without `data-text="meta"`, so any state that shows a menu with a heading
   or note open is blocked by the small-text rule. Tag them (they are metadata) or make them 13 px. 14-restore/e `switcher`
   drops its headings until then.
→ done: 1 `tabs.note(id, { icon, text, actions })`; 2 `tabs.select(id)`; 4 `states: [{ id, tabSet: 'one' | 'empty' }]` (a link's `tabSet` wins). `loads.one` already existed (`kit/data.js`); `loads.empty` is new. 5 = R-34. → changed: 3 `tabs.open({ …, placeholder: 'waiting' | 'failed' })` adds a dashed tab without selecting it, and `tabs.update(id, { placeholder: null })` promotes it.

## R-14a-1 · Fable (14-restore a/b/c) · 2026-10-28 · answered · (filed as R-10)

Need: a launch or restore view that starts with the space's tabs parked (shown, not loaded) or not yet open, without the frame toasting "Closed <title> · Undo" for every `ctx.shell.tabs.close(id)` it calls in `setState`.  Why: 14-restore `launch` (all variants): the sheet says "nothing has loaded yet" while the fixture strip is full; closing the fixture tabs at mount fires one frame toast per tab and its Undo reopens a tab the person never closed.  Proposed: `ctx.shell.tabs.close(id, { silent: true })`, or `ctx.shell.tabs.park(ids)` that marks tabs as not loaded (greyed title, no page) and lets the view "open" them later. Until then the ports treat the fixture tabs as parked and a restore closes only the Views left unchecked.
→ done `shell.tabs.close(id, { silent: true })`: no toast, no Undo. → changed: instead of `park`, start the state with `tabSet: 'empty'` and add placeholder tabs (R-25.3).

## R-26 · Opus (15-splits d/e/f) · 2026-10-28 · answered
Need: a page view that holds several pages (a split, a margin, columns) stays mounted when the person picks one of its tabs in the strip, and the strip can show it as one joined tab.  Why: 15-splits d/e/f: picking a pane's tab routes to `02-frame` and the split is gone; E's margin is meant to stay with the Window across tab switches, so its "hide on tab switch" option was dropped rather than shipped dead. Builds on R-15a-1 (Fable, 15-splits).  Proposed: `wrapsTabs: true` on the view spec plus `shell.tabs.onActivate(fn)` (return `true` to keep the view mounted); the strip draws one tab per split with both favicons and the focused page's title.
→ done `shell.tabs.onActivate(fn)`: return `true` and the tab is selected without routing, so the split stays. → changed: no `wrapsTabs`. Use `tabs.update(id, { title, glyph, phrase })` on the pane tabs. A joined-tab look is for the reviewers.

## R-27 · Opus (15-splits d/e/f) · 2026-10-28 · answered
Need: Back, Forward and Reload act on the focused pane.  Why: 15 hard rule "it is always clear which pane Back, Forward and the address apply to": the ports move the address to the focused pane with `address.setText`, but the frame's Back/Forward/Reload buttons still act on the frame page, and ⌘[ / ⌘] cannot be claimed because `BracketLeft`/`BracketRight` are not in the key grammar.  Proposed: `shell.page.onNav(fn(kind))` with kind `back | forward | reload`, which a page view can claim (return `true`), and add `BracketLeft`/`BracketRight` to the key grammar.
→ done `shell.page.onNav(fn)` ('back' · 'forward' · 'reload') from the frame's buttons and ⌘[ ⌘]. `BracketLeft` and `BracketRight` are in the key grammar; ⌘[ and ⌘] are frame-reserved and go to `onNav`.

## R-28 · Opus (15-splits d/e/f) · 2026-10-28 · answered
Need: two Windows side by side.  Why: 15-splits `cross`: a Window never mixes spaces, so comparing the Lisbon page with a Halden page means two Windows. Today `spaces.activate` swaps the one simulated Window, so the ports show the new Window alone with a "Put back" note.  Proposed: `shell.windows.tile(spaceId)`: the desktop shows this Window and that space's Window side by side, each its own frame; `shell.windows.untile()` puts it back.
→ refused: two live frames is a second app instance, too large for wave 1.5. → changed: `shell.desktop({ site, title, url })` shows the other space's page as a window beside the inactive main window, which is enough to compare.

## R-29 · Opus (15-splits d/e/f) · 2026-10-28 · answered
Need: "Open beside" in a tab's context menu, documented.  Why: 15 D/E/F make a split from the pane menu and ⌘\ only; the natural start is a right-click on the tab you want beside. `core/frame.js` already reads `Dunton.frameHooks` (`hook: 'menu', menu: 'tab'`), but API.md does not describe it, so ports cannot rely on it. +1 to R-15a-2 (frame tabs as a drag source).  Proposed: document frame menu hooks in API.md (spec, `items(info)`, `onPick(it, info)`, and a way to route to the view with the picked tab id).
→ done API.md § 7b documents frame hooks (`menu: 'tab'`, `items(info)`, `onPick(item, info)`). `info.go(view, { state })` routes to your view (hooks have no `ctx`).

## R-30 · Opus (03-home e/f) · 2026-10-28 · answered
Need: let a variant that keeps no Home pictures leave `home.pictures` undeclared without a GAP.  Why: 03-home/e (Day page) and 03-home/f (Pinned Home) show no snapshot, so a Pictures control there would change nothing the person can see; `reach.cjs` reports "owns the moment of need for home.pictures … but does not declare it".  Proposed: `Dunton.view({ …, notOffered: { 'home.pictures': 'keeps no pictures' } })`, or count a view's owned row as covered when any variant of that view has the moment (03-home/d has it).
→ done: same ruling as R-03a-1 (`notOffered`, per variant). 03 e and f may list `home.pictures`; 03-d still offers it.

## R-31 · Opus (10-switcher d/e/f) · 2026-10-28 · answered
Need: `heft-core.js` should not count words or hues inside a valid `data-heft="picture"`.  Why: API.md § 10 says a picture is "one box, nothing inside counted", but `measureRoot` adds every text node to `words` (only `chars`/small text skip pictures) and samples hues from it. 10-switcher/d `stage` shows six Window pictures (`Sites.forView` inside `data-heft="picture"`, nothing else inside) and measures 434 words and 3 hues → overlay 42.3 red. Synthesis § 4 asked for exactly these pictures. 03-home/d's snapshot is counted the same way.  Proposed: skip text nodes and hue samples whose element has a valid `pictureOf(el)`, as `chars` already does; or, if counting is intended, change API.md § 10.
→ changed (ruling per synthesis §2a, exemptions proven by DOM ownership): a picture of a page goes in the new core-issued region `ctx.contentRegion('page-picture', { tabId } | { site, title, url })`. It is skipped like every proven region, and your caption around it is measured. An author's own `data-heft="picture"` stays one box, but its words and colours count. Heft v3; every row needs a new measure (the final run).

## R-32 · Opus (10-switcher d/e/f) · 2026-10-28 · answered
Need: +1 to R-24 (`gone.cjs` reads the frame tab "Thread-per-core, measured" as the Threads feature).  Why: it is the only `gone` finding for 10-switcher d/e/f too (`after-same`, and 10-f `seam`). The label is on the frame's `role=tab` `aria-label` (`DuntonKit.tab`), so R-24's fix must cover `aria-label`/`title`, not only text.  Proposed: as R-24, plus exempt an `aria-label`/`title` whose whole value is a `DuntonData` string.
→ done with R-24: `aria-label` and `title` too.

## R-33 · Opus (10-switcher d/e/f) · 2026-10-28 · answered
Need: the Recommended preset should use `10-switcher.d`.  Why: synthesis § 4 for 10-D ("Swap: 10-E One line is the default for ⌥Tab tap; D grows in on hold > 400 ms or explicit 'All windows'") is now built into the D port: a ⌥Tab tap shows E's one line (shared code, `views/_shared/opus.switcher.js`), holding ⌥ past 400 ms or "All windows" grows the stage. With `10-switcher.e` the preset gets the one line but never the stage, because a summon only opens one letter per view.  Proposed: `presets.js` Recommended → `10-switcher.d`. E stays as its own variant (⌥Space finder, no stage).
→ changed: the Recommended preset is the founder's call at merge time (coordinator, 2026-10-28), so `presets.js` is unchanged.

## R-34 · Opus (11-spaces d, e, f) · 2026-10-28 · answered
Need: kit menu headings and notes must pass the text rule.  Why: `kit/components.css` draws `.dk-menu-head` and `.dk-menu-note` at 12 px, and `kit/components.js` (lines 69, 72) gives them no `data-text="meta"`. So any state that opens `ctx.openMenu` with a `{ heading }` or a `note` fails `measure.cjs` with "text at 12 px … (div#dn-app > div.dn-window)". This blocks 11-spaces d/frame-space, e/menu, e/frame-profile, e/link, f/space-actions, f/frame-profile, f/profile-actions and f/link. The headings carry the frame's `explain().text` that Reach needs in place, so the ports cannot drop them. Proposed: add `data-text="meta"` to both elements in `kit/components.js` (or draw them at 13 px). Checked: tagging the two elements in the page clears every one of those rows (no other cause).
→ done `kit/components.js`: menu headings and notes carry `data-text="meta"`.

## R-35 · Opus (11-spaces d, e, f) · 2026-10-28 · answered
Need: `ctx.shell.spaces.rename(id, name)`, `spaces.retire(id)` (undoable), `spaces.move(id, beforeId)` for order, and `tabs.move(tabId, spaceId)`.  Why: 11-spaces renames, retires, reorders and moves Views in place. Without these the ports keep a local copy, so the frame's identity plate and 10-switcher still show the old name or a retired space, and a moved View is closed and re-opened (it loses its history).  Proposed: the four calls on `ctx.shell`, each emitting the change so the frame and other views redraw.
→ done `shell.spaces.rename(id, name)`, `spaces.retire(id)` → `{ undo() }`, `spaces.move(id, beforeId)`, `shell.tabs.move(tabId, spaceId)` (the View keeps its history). Each redraws the frame and the views and emits `spaces:change` or `tabs:change`.

## R-36 · Opus (17-workbench d/e/f) · 2026-10-28 · answered
Need: a state per summon key, for example `summonKeys: { 'Meta+J': 'letter', 'Shift+Meta+S': 'capture' }`.  Why: 17's explicit capture ("Keep it in the Project", ⌘⇧S) should work from any page. Today one `summonState` serves every key, so ⌘⇧S works only while the workbench is on screen (it is in `keys`).  Proposed: `summonKeys` also accepts an object of chord → state; the string-array form stays as it is.
→ done `core/dunton.js`: `summonKeys: { 'Meta+J': 'letter', 'Shift+Meta+S': 'capture' }`. The array form with `summonState` stays.

## R-37 · Opus (17-workbench d/e/f) · 2026-10-28 · answered
Need: Run r-412's output in `kit/data.js`: its four sources (title, URL, read time), three findings with their quotes and cites, the one proposal (target, reason, effect), and the receipt ids (rcpt-9a41, rcpt-9a52, rcpt-9a56, rcpt-9a57).  Why: 17 D/E/F (and 17d) review this output. It is the Run's content, not Dunton UI, but it lives in `views/_shared/opus.workbench.js`, so Heft counts its words in full and it cannot sit in a `run-output` region.  Proposed: `DuntonData.runs[0].output = { sources, findings, proposals }`; ports then tag those strings as content.
→ changed: it is already in `DuntonData.runOutputs['r-412']` (`kit/data-clusters.js`). Put it on screen with `ctx.contentRegion('run-output', …)` so the measures skip it.

## R-38 · Fable (07-command a/b/c) · 2026-10-28 · answered
Need: a `needsAI` state measured with its master on.  Why: every 07-command variant's `ask` state (a–f, `needsAI: 'answers'`) is measured in `config=heaviest` as the frame's "This state needs Answers on" card (12 words, 0 controls, Heft 0), so the Ask handoff is never measured and `ask` rows are false greens; `scripts/ux/run.cjs` CONFIGS.heaviest only sets `config=heaviest`, which does not seem to turn Answers on before the needsAI check.  Proposed: `heaviest` also sets `ai=answers,acts` (and `level=standard`), or the router treats `config=heaviest` as those three.
→ done: the cause was a core bug. A wave-1.5 comment in `core/settings.js` swallowed the Answers row, so Answers read as off everywhere. The router's `config=heaviest` was right. Fixed; re-measure the `needsAI: 'answers'` states.

## R-39 · Fable (17-workbench) · 2026-10-28 · answered
Need: `measure.cjs --views 17-workbench/c` (a view/letter pair) to re-measure one variant.  Why: fixing one letter of a six-letter view re-measures all 864 × 6 checkpoints (about ten minutes), so each Heft fix costs a full run.  Proposed: accept `<view>/<letter>` in `--views` for measure.cjs, verify.cjs, reach.cjs and gone.cjs; the ledger keeps the other letters' rows.
→ done: verify, measure, reach and gone take `--views 17-workbench/c` and `--variants 03-home.e,03-home.f`. The ledger keeps the other letters' rows.

## R-10a-1 · Fable (10-switcher a/b/c ports) · 2026-10-28 · answered · (filed as R-25)
Need: a variant's `fileHash` should cover only the shared files it loads, not every `views/_shared/<author>.*` file.  Why: `measure.cjs` rows for 10-switcher a/b/c went stale within minutes of being written, three times, because other Fable lanes were editing `_shared/fable.js`, `fable.splits.*` and `fable.workbench.*` at the same time. The switcher ports use none of them, yet `verify.cjs` reported 864/864 checkpoints STALE right after a measure run.  Proposed: hash `_shared/<author>.<cluster>.*` for the variant's cluster plus `_shared/<author>.js`, or let a port declare `shared: []`.
→ done `scripts/ux/run.cjs` `fileHash`: a variant hashes its own files plus `_shared/<author>.<view name>.*` and `_shared/<author>.<cluster>.*`, and any file it lists in `shared: [...]`. Bare shared names are refused by verify (API § 1): rename `_shared/fable.js` → `fable.spaces.js`. Rows now keep `coreHash` and `ownHash`, so STALE says whether your files or the core changed.

## R-07d-1 · Opus (07-command d/e/f) · 2026-10-28 · answered
Need: a frame option that puts the address in one line along the bottom edge of the window, carrying the space, Profile, Project and Runtime state, so `ctx.shell.address.rect()` sits low.  Why: 07-F (Command line) in round 1 moved the address there, so results rise toward the caret and the prompt line sits next to it. The port already rises when the address is in the lower half, but no frame puts it there.  Proposed: a `layouts/bottomline.css` frame (or an `address: 'bottom'` frame setting) that keeps the address's API unchanged.
(Address along the bottom edge)
→ refused: a fifth frame layout multiplies every checkpoint by 5/4 and needs its own replica for the rest rule, too much while 12 ports measure. Ask the reviewers after wave 1. Until then the port's rise-toward-the-address behaviour stays as built.

## R-07d-2 · Opus (07-command d/e/f) · 2026-10-28 · answered
Need: `ctx.shell.tabs.rect(id)`, the on-screen box of one tab.  Why: 07 D/E/F Ask names the Thread tab the answer lands in; round 1 also outlined that tab before anything was sent. Without the rect the port can only name it.  Proposed: return a DOMRect, or null when the tab is not visible (One row, collapsed sidebar).
(Outline the tab an answer lands in)
→ done `shell.tabs.rect(id)`: the tab's box in window coordinates, or `null` when it is not on screen (counted overflow, collapsed side).

## R-11a-1 · Fable (11-spaces a/b/c) · 2026-10-28 · answered · (filed as R-10)
Need: shell calls for the space verbs the sitemap requires: `spaces.rename(id, name)`, `spaces.reorder(profileId, ids)`, `spaces.retire(id)` (closes its Windows; the Profile keeps everything) and `tabs.moveTo(tabId, spaceId)`.  Why: 11-spaces rename, reorder, retire and move-view states; today each port keeps a local model, and a move is close → activate the other space → open (so the person follows the View).  Proposed: the four methods above on `ctx.shell`, each returning `true` when done; `moveTo` keeps the tab id.
→ done (same as R-35), with these names: `spaces.rename(id, name)`, `spaces.move(id, beforeId)` (order), `spaces.retire(id)` → `{ undo() }`, `tabs.move(tabId, spaceId)` (keeps the tab id and history).

## R-11a-2 · Fable (11-spaces a/b/c) · 2026-10-28 · answered · (filed as R-11)
Need: the frame menu's `note` line (`.dk-menu-note`, 12 px) and `.dk-menu-head` tagged `data-text="meta"` or set to 13 px.  Why: a menu with a `note` blocks the window checkpoint ("text at 12 px") in any state that shows it (11-spaces move-view); the ports now fold the sign-in consequence into the item label, which reads worse.  Proposed: `data-text="meta"` on both in `kit/components.js` `menu()`.
→ done (R-34): `data-text="meta"` on menu headings and notes.

## R-11a-3 · Fable (11-spaces a) · 2026-10-28 · answered · (filed as R-12)
Need: a side-panel territory ramp that the frame's own 360 px panel can meet at 960 wide.  Why: at 960 × 700 a side panel that paints 0.29 of the window (a plain list, no boxes) already takes the full 20 territory points, so every side-panel view starts at ~20 before a single control; 11-spaces/a is amber only for this.  Proposed: ramp `[0.08, 0.28]` → `[0.12, 0.36]` for `side-panel`, or a narrower panel (300 px) under 1024 wide.
→ changed: the panel is already 300 px when the window is ≤ 1024 wide (wave 1.5, `data-panel-narrow`), and it covers the page when the page would drop under 520 px. The ramp itself is the calibration question for the reviewers (R-4); changing it now would move every row mid-wave.

## R-10s-1 · Opus (10-switcher d/e/f) · 2026-10-28 · answered
Need: Paper's own neutrals should not count as a hue.  Why: Paper `--background` is rgb(231, 222, 202), which is HSL s 0.38 and l 0.849, so `saturated()` in heft-core counts it. Its weight is about 2 million px² (the page ground), which gives every Paper window +1 hue (+4 Heft) as soon as one accent shows. Any text set in `--background` (for example inverse keycaps) adds the hue to an overlay as well. 10-switcher/f open was red in Paper only for this reason.  Proposed: skip colours within ΔE 5 of the theme's `--background`, `--card` and `--foreground` in `addHue`, or lower the lightness ceiling from 0.85 to 0.84.
→ done `scripts/ux/heft-core.js` v3 (ruling: the theme's own tokens are never a hue): colours within 12 RGB units of `--background`, `--card`, `--popover`, `--muted` or `--foreground` do not count as a hue. It ships in the same v3 as R-31.

## R-notes · integrator files the 24 cluster NOTES requests · 2026-10-28 · answered
Filed for the 8 cluster builds. One block per notes file; ids are `R-notes-<cluster>-<author>`. Items keep the author's own labels.
Not decided here (reviewers): closed-Glance history browser-wide (Opus glance R-G4) vs per space (synthesis row 14), so
`glance.keep` keeps both scopes; Run Grant as a page step (project-ops authors) vs a dialog (runs-leases authors).

## R-notes-arrival-opus · Opus (arrival) · 2026-10-28 · answered
- R-a card: F6 region, survives outside clicks → done: F6 reaches any `[data-f6-region]` in a mounted view's slot (API § 6). Route to the card instead of summoning it if it must stay.
- R-b Shape step counts as Settings, and "Projects and AI" → done: `ctx.aiTurnOnPlace('shape-question')` (R-9) and the `projects-and-ai` vocabulary exception (R-1).
- R-c fixtures → done `kit/data-clusters.js`: `firstRun`, `defaultBrowser`, `refusals`, `aiFeatureWhere`.
- R-d one ask per window → done `shell.asks` + `ctx.ask`; 03-home/d's New View line waits while an ask is up.
- R-e Minimal's Project entry → changed: left for the 02/08 reviewers. A `side-entry` or `menu: 'project'` hook can add it.
- R-f system sheet → done `ctx.contentRegion('system-sheet', { sheet: 'default-browser' | 'keychain' })`.
- R-g → done: row `browser.default` (owner 01), palette command "Import from another browser", and Settings › Profiles "Import" (routes to 42).

## R-notes-arrival-astra · Astra (arrival) · 2026-10-28 · answered
- Settings ownership and paths → done: owners set for 00, 01, 08 and 42; authors write the moments in `.paths.js`.
- Missing Acts feature → done `ai.feature.helper` "Project helper" (Acts).
- AI-off exceptions → done (R-1, R-9). Frame preview while choosing → done `shell.previewFrame(layout)`. F6 landmarks → done.
- Band budget → changed: band stays in API § 12. Import and OS fixtures → done (`firstRun`, `defaultBrowser`).

## R-notes-arrival-fable · Fable (arrival) · 2026-10-28 · answered
- The 00 `shape` moment may turn Answers on and say "AI" → done: the Shape question place (R-9) and the scoped "AI" exception (R-1).

## R-notes-browser-basics-fable · Fable (browser basics) · 2026-10-28 · answered
- R-a1 `history`, R-a2 `bookmarks`, R-a3 `bangs`, R-a6 failed download `brr-talk-slides.key` → done `kit/data-clusters.js`.
- R-a4 `data-site="lens"` → changed: put the reader body in `ctx.contentRegion('article', { tabId })`. The core fills it from the page and the measures skip it.
- R-a5 rows → done: `site.popups`, `ext.siteAccess`, `reading.appearance` ("Reader mode colours"), `history.keep`, `downloads.folder`, `bookmarks.search`.

## R-notes-browser-basics-opus · Opus (browser basics) · 2026-10-28 · answered
- Data → done: `history`, `extensions`, `duntonComponents`, `bookmarks`, `bangs`, sites `wikipedia-article` and `hn-thread`, and a second space for one Project on another Profile.
- Frame: downloads button, star, Reader mode button, pop-up and permission buttons, "Extensions on this site" → changed: frame hooks (`toolbar`, `address-end`, `menu: 'site'`, API § 7b) from 61, 62, 70, 04 and 05; core draws none (rest rule).
- Rows → done (as basics Fable R-a5). Name: the reading view is **Reader mode** (founder); ⌃⌘R is assigned to 70.

## R-notes-browser-basics-astra · Astra (browser basics) · 2026-10-28 · answered
- No core request. Name: "Reading view" is now **Reader mode** (founder, 2026-10-28; "Reading view" is banned).

## R-notes-glance-fable · Fable (glance) · 2026-10-28 · answered
- R-a1 measure the card like a frame → changed: the live page goes in `contentRegion('web-page', …)`, so its words and controls are not counted (R-8). The card is still measured as its slot; whether its territory counts is the calibration question for the reviewers (R-4).
- R-a2 `glance.keep` → done (owner 34). Its scope is for the reviewers (see R-notes).
- R-a3 "Closed Glances" in the tab-row menu → changed: a `menu: 'tab'` or `menu: 'browser'` hook from 34.
- R-a4 fixtures → done: `glances` (open, closed, overflow); sites `slack-app`, `forms-gov-ro`, `nature-paper`. R-a5 `fromRect` → done.

## R-notes-glance-opus · Opus (glance) · 2026-10-28 · answered
- R-G1 desktop stage → done `shell.desktop()`. R-G2 → as glance Fable R-a1. R-G3 key routing → done `windowKeys`.
- R-G4 `glance.keep` browser scope → for the reviewers (synthesis row 14 says per space); the row allows both scopes.
- R-G5 `glances` → done. R-G6 Undo inside a Glance → done `ctx.toast(text, { undo, at: el })`. R-G7 link events → done `shell.page.onLink` (`how`, `rect`, `element`).

## R-notes-glance-astra · Astra (glance) · 2026-10-28 · answered
- Window, F6 and link contracts → done (`desktop`, `windowKeys`, F6 regions, `page.onLink`).
- Promotion results, pending-link queue, restart marker, archive identity → changed: these are the view's own state in the prototype; core keeps no Glance model. Retention row → `glance.keep`.

## R-notes-identity-fable · Fable (identity) · 2026-10-28 · answered
- R-a1 → done: spaces `studio-halden-review` ("Bank review") and `halden-staging`; `manyProfiles` (15 with the base three); `profileStats`.
- R-a2 "Resume in <space> · <Profile>" → changed: a `menu: 'project'` hook from 41.
- R-a3 a name for Personas → done: **Sign-in** (founder, 2026-10-28; `kit/vocabulary.json`, fixtures `signInsByProfile`, `createChoice`).
- R-a4 address rect in Sidebar → done: `shell.anchor('address')` and `address.rect()` report the visible address in every frame.

## R-notes-identity-opus · Opus (identity) · 2026-10-28 · answered
- Rows → done: `project.defaultSpace` (41), `protect.relockOnSwitch` (43), `signin.offer`. Fixtures → done (as identity Fable R-a1, plus `profileDraft`).

## R-notes-identity-astra · Astra (identity) · 2026-10-28 · answered
- 15 Profiles, 40 tabs (`tabSet=month3`), protection states → done. Lifecycle and atomic-preflight results → changed: the view keeps its own preflight model.

## R-notes-project-ops-fable · Fable (project ops) · 2026-10-28 · answered
- Files tree names and r-412 result text in `DN` → done `files`, `runOutputs` (show them through `contentRegion('run-output')`).
- `role=tree` → answered (R-8): a tree counts its tree items as one choice set, so group the rows by folder.

## R-notes-project-ops-opus · Opus (project ops) · 2026-10-28 · answered
- R-d1 → done: `studio-halden-review` "Bank review", Project `q1-hiring` with no space, runs `r-418` and `r-420`.
- R-d2 anchors → done `shell.anchor(...)`. R-d3 → done `status({ health: { words, view, state } })`.
- R-d4 F6 into a bubble → done: tag it `data-f6-region`. Esc and focus return are the view's.
- R-d5 → done `status({ projectProgress })`; the menu items come through a `menu: 'project'` hook. R-d6 → done `status({ runWindow })`.

## R-notes-project-ops-astra · Astra (project ops) · 2026-10-28 · answered
- No core request in the notes.

## R-notes-routing-fable · Fable (routing) · 2026-10-28 · answered
- R-a1 the suggestion's AI feature → changed: use `sweep` (Answers); no new feature id. R-a2 → done: the band is in the F6 cycle, and the band budget is in API § 12.
- R-a3 "Where did this open?" → done `Dunton.command({ id, label, need, run })` (API § 7b). R-a4 → done `rules`.

## R-notes-routing-opus · Opus (routing) · 2026-10-28 · answered
- R-1 → done `menu: 'site'` hook. R-2 → done (F6 region). R-3 → done `shell.desktop`. R-4 → done `rules`, `external`.
- R-5 → done (existing): `ctx.settings.set(id, v, { toast: false })` and `ctx.settings.undo()`. R-6 → done: the `routes` values. R-7 → `sweep`, as routing Fable R-a1. `links.external` is fixed.

## R-notes-routing-astra · Astra (routing) · 2026-10-28 · answered
- Covered by the routing Fable and Opus items (fixtures, F6, desktop, link events).

## R-notes-runs-leases-fable · Fable (runs and leases) · 2026-10-28 · answered
- R-a1 "· 30 s left" → done through the `lease-bar` hook. R-a2 a toast action "Stop" → done `ctx.toast(text, { action })`.
- R-a3 300 px panel at ≤ 1024 → done; the territory question goes to the reviewers (R-4). R-a4 → done "End access". R-a5 → done `runs`.

## R-notes-runs-leases-opus · Opus (runs and leases) · 2026-10-28 · answered
- R-1 → done: `lease-bar` hook and "End access". The band shows wherever the grant is live.
- R-2 → changed: `status({ leaseShown })` + the `lease-bar` hook; hatched tabs follow `DuntonData.lease.tabs`. Mark "asked" tabs with `tabs.update(id, { phrase })`. ⌃⌥. and ⌥⌘. are assigned to 50–53.
- R-3 → done: `executor`, `accessExamples.withSending`, `pastGrants`, `actionLog`, the Lisbon grant, `runBrowsers['r-415']`.
- R-4 → done `status({ health })`. R-5 → done `Dunton.command`; the Settings › Shape › Acts link is for the reviewers.
- R-6 → done: the panel covers the page when the page would drop under 520 px. R-7 → for the reviewers (R-4). R-8 → done: Halden's mark texture is now `ring`.

## R-notes-runs-leases-astra · Astra (runs and leases) · 2026-10-28 · answered
- No core request. Stage-1 access scope: the fixtures hold both read-only and with-sending grants; which one Stage 1 allows is the founder's call.

## R-notes-threads-knowledge-opus · Opus (threads and knowledge) · 2026-10-28 · answered
- R-a → done (F6 reaches the side panel). R-b → done through `side-entry` and `menu: 'project'` hooks; hide Threads when `info.ai.on('threads')` is false.
- R-c → done `menu: 'page'` and `menu: 'tab'` hooks. R-d → done: the tab look `streaming`. R-e → done: covers the page under 520 px; calibration is for the reviewers (R-4).
- Data → done: `threadsMany` (40), `knowledgeStates`, `vaultEdit`, `domains`, `bindings`.

## R-notes-threads-knowledge-fable · Fable (threads and knowledge) · 2026-10-28 · answered
- (a) tab look and a tab menu item → done `tabs.open` / `tabs.update` (glyph, phrase, tooltip, streaming) and the `menu: 'tab'` hook.
- `ai.feature.threads` → confirmed: per feature, owned by 06; turning it on stays in Settings.

## R-notes-threads-knowledge-astra · Astra (threads and knowledge) · 2026-10-28 · answered
- No core request in the notes.

## R-measure · integrator (rulings on three measure fixes, coordinator relay of Opus 10) · 2026-10-28 · answered
- Paper's ground counts as a hue → done (R-10s-1): theme tokens are never a hue.
- Measuring mid-animation → done `scripts/ux/run.cjs` `settle()`: before anything reads the page, `route()` and `fresh()` finish every finite animation and transition (jump to its end state). Infinite ones, such as a spinner, keep running. A measure no longer depends on timing, and `scale()` entries are allowed.
- Words in page thumbnails → done (R-31): the `page-picture` content region.
- Measure and verify disagreed on a variant's hash → both always called the one `run.cjs` `fileHash`. The rows went stale because core files and heft-core v3 changed between a port's measure and its verify. Rows now keep `coreHash` and `ownHash`, and STALE says which one changed. Proof: `measure.cjs --views 02-frame/core`, then `verify.cjs --views 02-frame/core` → "Every module has a current Heft row" (14:05).

## R-browser-basics-g-1 · Astra · 2026-10-28 · open
Need: Profile-bearing history/download fixtures and exact attachment/access receipts. Why: 60/61 cannot infer a Profile from a Project; null-space history and every download currently lack Profile ownership. Proposed: add `profile` to each history/download; download `origin`, `space`, `status`, `resource:{id,project,capturedAt}`, `captureSpace`, and `run:{id,access,canDownload,expires}` examples for progress, complete, attached, failed, blocked, missing hint, unavailable Profile and authorized/denied Run download. Add a Profile-local Glance-history setting. Astra renders unscoped records as unavailable rather than silently assigning ownership.

## R-browser-basics-g-2 · Astra · 2026-10-28 · open
Need: Extension permission manifests and complete installation/compatibility fixtures. Why: 05 purpose summaries are not permission declarations; requested install review, compatibility reason, migrated per-item outcomes and eight-item difficult list cannot be invented. Proposed: typed `permissions`, `install:{state,reason}`, `compatibility:{reason,recourse,signed}`, per-item migration and long-name records in `extensions`; permission/privilege details in `duntonComponents`. Rename component `dc-reader` to Reader mode (current Reader view conflicts with the founder's name). Preserve Profile ownership on every record.

## R-browser-basics-g-3 · Astra · 2026-10-28 · open
Need: Library indexing/resurfacing settings and sidecar/export manifest fixtures. Why: 62 owns first-save indexing and export field-loss review; `bookmarks.search` governs only address suggestions and cannot stand in for reading page text. Proposed: Profile-local `bookmarks.index` off by default (off deletes index, keeps bookmarks), `bookmarks.resurface`, typed capture/repair/index receipts and archive manifest, plus long-folder/40-bookmark fixtures. HTML export reports every actual fixture field; native archive and unsupported indexing/capture outcomes remain explicitly unavailable until core supplies the contract.

## R-routing-g-1 · Astra (routing) · 2026-10-28 · open
Need: a core-owned rule lifecycle and exact-scope write API. Why: 21 remember and 24 edit/pause/repair/delete must not fork the read-only `data.rules` fixtures or broaden a path rule into a whole-site setting. Proposed: `ctx.shell.routes.list/save/pause/remove/test` with exact origin/path, destination, placement, revision and undo receipt; seed `routes` settings from that same store. Current API only supports the site-level `routes` setting, whose default is `none` even beside existing rule fixtures. Building supported site policy edits; unsupported lifecycle commits remain explicit failures, never simulated success.

## R-routing-g-2 · Astra (routing) · 2026-10-28 · open
Need: routing-specific host fixtures and actions. Why: 20/22 guest/sign-in/Run/Scratch cases and 21/24 difficult states cannot safely use human tabs as restricted sessions or invent fixture names. Proposed: shared long destination and 30-rule fixtures; sanitized hazard/advisory examples; exact-space Glance/open/return/undo and sign-in/restricted-session actions. `shell.desktop` only draws the source backdrop; it cannot return OS focus. Building UI with core-issued page regions and reporting host limitations.

## R-routing-g-3 · Astra (routing) · 2026-10-28 · open
Need: coordinator tracker update and independent checks for routing g. Why: this build is restricted to its own files and cannot start a browser; TRACKER.md and generated core/files.js are outside its write lane. Proposed: record BUILD-astra.md in TRACKER, regenerate file inventory, run verify/reach/gone/measure for 20-routeplan.g,21-route-conflict.g,22-external-link.g,23-route-announce.g,24-route-rules.g; return any visible/copy changes in views/routing/CHECK-astra.md.

## R-arrival-g-1 · Astra (arrival) · 2026-10-28 · open
Need: complete import operation fixtures and a Browser Core operation seam. Why: 00/42 require six types, exact preview dispositions, progress, single failed-item retry, persistent cancellation results, changed source and missing destination. `firstRun` supplies five counts (tabs, no cookies), four result strings, and no duplicate/conflict plan or operation API. Proposed: per-source type availability/reason/count, additive/replacement/duplicate plan, item progress and failed-item receipts, destination availability, and start/stop/retry/result subscription. Building supported facts and deliberate unavailable states; no invented cookies count, host writes or successful retries.

## R-arrival-g-2 · Astra (arrival) · 2026-10-28 · open
Need: apply the issued Shape-place exemption to off-feature text and make feature settings searchable. Why: 08 must show off feature names in explicit Shape settings; gone.cjs currently exempts turn-on controls but not its feature-name scan, while hidden ai.feature rows are excluded from settings.search and cannot satisfy Backstop. Proposed: recognize the core-issued Shape settings place consistently; index hidden feature rows for Settings/palette search without exposing them in ordinary browsing.

## R-arrival-g-3 · Astra (arrival) · 2026-10-28 · open
Need: typed Shape location/refusal facts and reversible OS default-browser operation. Why: 08 fixtures lack execution location and refusal feature/scope/reason; 01's core system sheet can acquire the default but cannot restore the previous browser or open System Settings. Proposed: per-feature model location; refusal {caller, feature, profile, project, at, reason}; default-browser sheet mode set/revert plus verified result and System Settings handoff. Missing facts remain visibly unavailable, without invented success.

## R-glance-g-1 · Astra · 2026-10-28 · open
Need: A core-issued auxiliary browser window with origin, navigation, exact space/Profile, and address focus, plus host foreground/return and live-page adoption hooks.
Why: 30/31/32 need native window navigation, precise source return and same-renderer promotion; 34 needs its own archive window. API 1.1 desktop() stages only the source app, and tabs.open() makes a fresh frame page. A view must not counterfeit browser security chrome.
Proposed: shell.glanceWindow({page, space, returnTo}) with core-issued chrome and a content slot; adopt(region, placement), foreground(id), closeToSource(); archive auxiliary-window placement. Until provided, g uses a core page inside an overlay, preserves that DOM during prototype promotions, and explicitly reports native-host proof as unbuilt.

## R-glance-g-2 · Astra · 2026-10-28 · open
Need: Correct the documented shell.anchor return type or supply the promised element; allow focusing the existing End access control.
Why: 33's active-action safeguard must cancel its dialog and focus the host's one real safety control. API §4 says anchor returns an element; frame.js currently returns a rect.
Proposed: shell.focusAnchor('lease') or an element-returning anchor contract. g delegates to the existing access review rather than drawing a second stop control until this is available.

## R-threads-knowledge-g-181 · Astra · 2026-10-28 · open
Need: complete shared Knowledge policy, provenance and publication fixtures. Why: 18-domains/g must show exact source lineage, entitlement, classification, freshness, pin/copy/egress rights, retention, receipts, candidate revision, redactions, curator authority and safe access-loss metadata; `domains` supplies only titles, versions, authors and access-loss date. Proposed: enrich `domains[]` with `entitlement`, `rules[].source`, `classification`, `checkedAt`, `retention`, `rights:{pin,copy,run}`, `receipt`, `candidate:{id,revision,included,excluded,redactions,audience,expires,canPublish}` and policy-safe withdrawal references. Building the full state sequence with known fixtures and explicit unknowns; missing authority prevents publishing, copying or model handoff rather than inventing consent.

## R-threads-knowledge-g-1 · Astra · 2026-10-28 · open
Need: Thread/provider source, consent and import evidence fixtures. Why: 06 command/restored/authority and 19 preview/grant/receipt/refresh require exact facts; current threadsMany and bindings provide names and counts but no source URLs, adapter capability, grant, item outcomes, last-confirmed time or receipt. Proposed: add Thread resource/source URLs and supported continuation/consent/source IDs; enrich bindings with source URL, adapter capabilities by messages/description/instructions/files, exact access-review capability/executor/Connection/budget/expiry/egress, individual import outcomes + receipt, and exact refresh additions/changes/removals. Until supplied, these fields read unknown and no unsupported import or provider grant can commit. All selection and review stages remain usable.

## R-runs-leases-g-1 · Astra · 2026-10-28 · open
Need: Exact action previews and per-access receipts. Why: 53 may-send states need reviewable payloads; existing actionLog entries precede current access and cannot prove permission or effects. Proposed: `D.browserActionExamples` keyed `fill`, `submit`, `download`, `upload`, with `grant`, `target`, `fields:[{name,value}]`, destination, file `{name,path,size,revision,chosenByPerson}`, download folder, validated/dispatch/receipt/partial-effect facts; `D.accessActionLog[accessId]` and terminal grant records with stop actor/time, enforcement, notification and saved-record status. Include explicit download/upload grants. Building safe blocked-preview states until core issues data.

## R-runs-leases-g-2 · Astra · 2026-10-28 · open
Need: Shared browser-owned access projection, target marking and lifecycle beyond a mounted view. Why: API 1.1 `leaseShown` marks fixed `D.lease.tabs`, drops on unmount, and hides on Runs-off; narrowed access, multiple accesses and unknown-stop state need truthful projection. Proposed: `shell.status({ accesses:[{id,run,space,targets,expires,enforcement,receipt,notification}] })` with core stop callback/subscription, off-safe generic unresolved-stop notice, per-record Details/Stop, global stop shortcut and no unconditional fixed target marks. Current build uses a lease-bar hook for visible current-record facts; cannot change core target marks or persist authority after unmount.

## R-runs-leases-g-3 · Astra · 2026-10-28 · open
Need: Checker regenerates the file registry and updates TRACKER after the g cluster build. Why: Astra may write only own view/shared files, BUILD-astra.md and appended requests, and may not run browser checks. Proposed: include `50-run-context.g,51-lease-grant.g,52-lease-audit.g,53-brokered-actions.g` in checker discovery; record the build/report in the existing tracker item after mechanical checks.

## R-threads-knowledge-g-161 · Astra (16 Knowledge) · 2026-10-28 · open
Need: exact reviewed-change revisions, selected-passage capture and kept-page provenance fixtures. Why: 16-g needs acceptance guards, Keep passage and B25 cues without inventing source facts. Proposed: additive knowledgeReview {targetId, revision, proposal, sourceIds, actor, confidence, effect, receipt}, capture {site,title,url,passage,receipt} and keptPages [{site,url,resourceId,at,statementIds,proposalIds,changed}]. Existing knowledgeStates, runOutputs and receipts support the remaining states; unavailable confidence/revision remain explicitly unknown and no passage is fabricated.

## R-identity-g-1 · Astra (identity) · 2026-10-28 · open
Need: Profile creation and Sign-in creation/opening adapters for view 12 outcomes. Why: API 1.1 can activate existing spaces but cannot register a new Profile, create its General space, or open a tab as a Sign-in. Proposed: shell.profiles.create({name,group}) returning Profile + General id and shell.signIns.create/open using explicit Profile/Sign-in targets. Current build keeps the approved view-owned models; it never substitutes the active Profile for a newly created identity.

## R-identity-g-2 · Astra (identity) · 2026-10-28 · open
Need: Frame-wide Profile lifecycle/redaction bridge for views 40/41/43. Why: view-owned preflight is approved, but local deletion/unavailability/locked/hidden states cannot remove or redact frame tabs, menus, saved routes and launchers through API 1.1. Proposed: core-owned prototype lifecycle operation for an exact Profile, with neutral completion context, lifecycle acknowledgement, redacted chrome and authentication result. Local model transitions are not host isolation or surface-leak evidence.

## R-identity-g-3 · Astra (identity) · 2026-10-28 · open
Need: Complete named preflight inventory and scoped storage/download records. Why: profileStats gives Studio 38 saved Glances/4 rules/14 tabs, while named fixtures provide only subsets; no capture-opening sidecars or storage-type sizes exist, and downloads lack exact Profile ownership. Proposed: profilePreflightById with complete named windows/pages/archives/rules/captureOrigins plus storageByProfile and downloads[].profile. Build uses supplied totals, known names and plain type labels; missing names and Profile-wide download assignment are not invented. The integrator may also update TRACKER.md for this build; Astra's explicit write lane excludes it.

## R-threads-knowledge-g-2 · Astra · 2026-10-28 · open
Need: replayable Settings paths for hidden feature rows and a ruling recorded in the API for off-only controls. Why: 06-g owns `ai.feature.threads`; 19-g offers `ai.feature.provider`. `settings-page.js` lines 21–24 and 40 keep feature rows inside a collapsed “4 features” disclosure and do not expand a targeted feature. `reach.cjs` line 221 skips hidden rows when collecting Backstop/fallback evidence, but lines 236–239 require that evidence for every declared moment; feature definitions have no fallback. The Settings-only off paths from Astra's notes can replay via the disclosure, but cannot meet a primary 80 target (at best 72.5 before Cold, assuming repaired Backstop); they are honestly pending. `reach.cjs` lines 232–234 now treats only turn-on as restricted, resolving the notes' earlier uncertainty in favour of permitting off-in-place; please record that ruling in API §8. Proposed: let Settings/palette search find and expand matching feature rows; supply each feature's Settings fallback; collect Backstop/fallback evidence for hidden rows with declared moments; preserve the expanded feature group and focus when its switch redraws. Optional future on-only paths are also rejected by `dunton.js` line 245 solely because their origin is 06/19, even when all changes occur in Settings: validate the actual turn-on destination. This build declares only off paths and uses Settings' Undo to restore the exact prior store; flipping an inherited default back would incorrectly leave an explicit value behind.
Estimate clarification: the Settings-only feature-off ceiling is 72.5 **including** a passing Cold find (57.5 with Cold still pending), assuming repaired Backstop and an exact Undo.

## R-project-ops-g-1 · Astra (project ops) · 2026-10-28 · open
Need: Exact frozen Run, payload and coding-review records. Why: 17d/g cannot show approved permission, validated results or a merge from a title/count alone; r-418 is the Runtime/Tokio Run, unlike the Halden specimen in NOTES. Proposed: `projectOps.runs[runId]` with Project ID, selected captured Resource/Knowledge IDs + immutable bytes, executor/model, read/write/execute/credential/egress/browser dimensions, limits/expiry/actual cost, base revision, validation receipt; coding environment/attachment/Root/branch/target, unified diff and receipt. Include a valid selected Knowledge Link for an exact published version. Until supplied, g shows known output via core, labels missing facts, and offers no commit with unknown authority.

## R-project-ops-g-2 · Astra (project ops) · 2026-10-28 · open
Need: Typed destination plans and scoped operation receipts. Why: 25/g has no frozen revision, mapping capabilities, manifest hashes, per-item remote identity, drift comparison or verified retry; 17e/g lacks confirmed AI-off capture/restore/local-file receipts. Proposed: Project-scoped destination plan/manifest, 400-record stress fixture, per-item receipt IDs/remote revisions/dispositions/idempotency/approval, separate remote and local comparison bodies; activity records with Project/actor/time/scope/validator/operation/outcome. Do not infer Notion changes from the Vault conflict. Missing facts remain unavailable and commits await validation.

## R-project-ops-g-3 · Astra (project ops) · 2026-10-28 · open
Need: Bounded Vault and native-handoff records/API. Why: 26/g cannot honestly open a native editor/folder, render an approved bounded image, identify revision/hash receipts, or demonstrate every unsupported type from present text/listing fixtures. Proposed: typed Roots with ownership/capability/caps, eligible image content region, installed-editor/reveal handoff, revision/hash/receipt records, long path + PDF/notebook/office/archive/binary/encoding/over-cap fixtures; browser presentation receives no raw filesystem handle. Also provide a route-origin fixture for 13/g's cross-Profile Halden staging destination; current rule-confluence targets another space.

## R-project-ops-g-4 · Astra (project ops) · 2026-10-28 · open
Need: Resolve the Reach scorer's safe Off navigation and menu semantics. Why: 17d/g follows NOTES: turning Acts off removes the task and returns to Project Home, but reach.cjs line 116 sets InPlace=0 solely because the hash changes after the setting was changed in place. No in-place Undo may turn Acts back on; ai.acts.palette is null. Proposed: determine InPlace immediately before the final action (and allow feature-removal navigation after Off), make Settings and palette find all ai.acts need phrases, and retain Settings-only On. Paths are supplied for Project Off before Start and Profile Off during work; scores and Cold remain unverified. Core needsAI guards also show an off-feature teaser; g manually gates `ctx.ai.on('runs')` instead.

## R-50a-1 · Fable (runs and leases) · 2026-10-28 · answered
Need: in the Sidebar layout, the Run plate's Project control ("Run: Summarize Tokio issue #6431") must shrink or clip; it overflows `.fr-side` by 34 px at 1440 and 62 px at 960.  Why: 50-run-context/a, every state with `status({ runWindow: 'r-415' })`, Sidebar frame (verify "sideways overflow").  Proposed: `.fr-side-plate .fr-project-run { min-width: 0 } .fr-project-run span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap }`, or show only "Run" in the side plate.
→ done `core/frame.css`: the Run plate's Project control shrinks and its name ellipsizes in the Sidebar.

## R-52a-1 · Fable (runs and leases) · 2026-10-28 · answered
Need: in One row at 960 with the Standard level, a health word ("Runtime not answering") plus the Project name overflows `.fr-onerow-tabs` by 119 px.  Why: 52-lease-audit/a, state multifault (needsAI: acts, so measured in the heaviest config only); the same would hit any view that sets `runtimeProblem` in that config.  Proposed: below 1024 px in One row, the health control shows its icon only (words in the tooltip and accessible name), or the Project control drops its name first.
→ done: in One row at ≤ 1100 wide, the health control shows its icon only; its words are its name and tooltip.

## R-53a-1 · Fable (runs and leases) · 2026-10-28 · open
Need: `actionLog['r-412']` times (13:41–13:48) sit before the grant time of `accessExamples.*` (15:05).  Why: 52 "What it did" and the 53 feed show actions that happened before the access started.  Proposed: shift the first seven entries to 15:06–15:13.

## R-browser-basics-g-4 · Astra · 2026-10-28 · open
Need: Reader source anchors and read/capture receipts, plus Profile-owned custom bangs. Why: 70 must return to exact source anchors and preserve discussion ancestry; the core article region currently provides neither. 63 custom route fixtures lack Profile ownership. Proposed: additive core-issued article anchors/parent-comment navigation and exact-document receipt/source-return hooks; `profile` on every custom bang. User-created custom drafts and explicit capture transitions are modeled locally; seeded unowned routes are not silently assigned to a Profile.

## R-browser-basics-g-5 · Astra · 2026-10-28 · open
Need: Typed ordinary-browser events and an extension-specific site-access setting. Why: 04 cannot open a blocked pop-up without its actual destination; 05's `ext.siteAccess` row stores a site-wide value, not a named extension's host restrictions. Proposed: pop-up `{origin,url,profile,destinationSpace,status}`, permission prompt `{origin,profile,kind,lifetime}`, restore/window availability examples; extension-scoped access keys with the extension id and site. Until supplied, 04 keeps an unknown pop-up destination blocked; 05 labels the available control “Extensions on this site” and retains per-extension site details as read-only.

## R-project-ops-g-5 · Astra (project ops) · 2026-10-28 · open
Need: Select the exact read-only browser-access record in frame status. Why: 13/g restricted activation can request `leaseShown`, but the frame renders the wider `DN.lease` (includes form filling), while the approved Stage-1 fixture is `accessExamples.readOnly`. Proposed: typed `shell.status({ access: recordId })` or equivalent core selection/validation; the frame retains identity, duration and revocation. The current g state explicitly says its confirmed access record is unavailable and keeps pages inaccessible; it does not present an active read-only grant while the frame says form filling. No host-wide grant is synthesized.

## R-threads-knowledge-g-162 · Astra (16 Knowledge) · 2026-10-28 · open
Need: exact selection and query handoffs between Knowledge, shared records, Run review, export and Vault review. Why: API 1.1 go/summon accepts only state/variant, so 16-g cannot deliver exact selected IDs/revisions to 17d/25/18/26 or preserve a command's query. Proposed: an owned, immutable handoff {projectId, fromView, query, selected:[{id,revision}], intendedAction} accepted and revalidated by the destination; an acknowledgement tells the source whether it was consumed. Until then local selection remains visible and Open review actions disclose that the selection must be chosen again; no unrelated destination fixture is claimed as this selection.

## R-browser-basics-g-6 · Astra · 2026-10-28 · open
Need: Registered Profile-local Reader text size, spacing and next-invocation layout rows. Why: 70 notes specify these moments; API 1.1 only registers `reading.appearance` colours. Proposed: explicit Reader-only text/spacing/layout rows with values and search/palette need phrases, separate from browser frame text size. Build implements the registered colours row and a transient split/full-page action; it does not invent persisted preferences.

## R-runs-leases-g-4 · Astra · 2026-10-28 · open
Need: Core modal focus containment for reserved frame chords. Why: 51 final approval uses dialog and locally cycles Tab/Shift-Tab; core handles F6 and address/menu chords before view handlers and can move focus outside the dialog. Proposed: dialog host traps focus for its lifetime, allows Escape to invoke the decision handler, and restores the invoker after close. Do not reclassify the final approval as a page.

## R-arrival-g-4 · Astra (arrival) · 2026-10-28 · open
Need: source/destination attribution and acknowledged counts on import receipts. Why: current `firstRun.results` is unscoped; `cancelled` says only “bookmarks only”, not how many completed. A source's total must not become an asserted completion count. Proposed: batch {sourceBrowser, sourceProfile, destinationProfile, types, itemIds, outcomes, completedCounts}; include one complete type failure alongside continuing successes, and explicit separate tabs/session/cookie availability. Receipt states currently say when attribution/counts are unreported; retries do not fabricate host success.

## R-project-ops-g-6 · Astra (project ops) · 2026-10-28 · open
Need: Settings-only Acts turn-on needs discoverable control wording for Reach. Why: the supplied `turn-on-in-settings` path correctly changes only ai.acts in Settings, but the final accessible name is just "Acts" and its row contains none of this inventory's need phrases, so Words is 0 in the special Words + Backstop score. Proposed: core Settings gives the switch an accessible action name including "turn on acts" (and update its canonical fallback), or the special Settings-only scorer recognizes the exact inventory label reached through its need phrase. Do not add turn-on controls to Run pages. The current path intentionally uses today's real accessible name, not a nonexistent control.

## R-routing-g-4 · Astra (routing) · 2026-10-28 · open
Need: primary Window Glance key dispatch and exact external-destination labels. Why: `frame.js` delivers `windowKeys` only to summoned views; primary 22 cannot receive ⌘W/⌘L/F6 despite declaring them. `links.externalSpace` labels every `!project` space General, including Halden SSO. Proposed: apply declared window keys to a focused primary window-like view too; label destination options with each actual space name and Profile. The g UI displays actual names, but core Settings/search must agree. Also expose a non-modal close/source-focus operation and current-navigation receipt for accurate Undo.

## R-50a-2 · Fable (runs and leases) · 2026-10-28 · open
Need: with Acts off, the frame still shows the routed view's tab titled "Run Browser Context" (core/views.js), so `gone.cjs` flags "Run" in every 50 state (852 problems) although the variant renders nothing.  Why: 50-run-context/a, all states (`needsAI: 'acts'`); the title also uses the banned words "Browser Context".  Proposed: title 50 "Run window" in core/views.js, and when every state of the routed view needs a switched-off master, show the needs card without a view tab.

## R-arrival-g-5 · Astra (arrival) · 2026-10-28 · open
Need: coordinator tracker update and independent browser checks for arrival g. Why: this author is restricted to arrival g/shared files, BUILD-astra.md and appended requests; it cannot launch a browser or edit TRACKER.md/core/files.js. Proposed: link views/arrival/BUILD-astra.md from TRACKER, regenerate file inventory, run verify/reach/gone/measure for 00-first-run.g,01-default-browser.g,08-shape.g,42-profile-import.g; return visible/copy changes in views/arrival/CHECK-astra.md. Nine JS files pass node --check; registration/moment consistency and all import-state render functions passed browser-free checks. Heft remains hand estimates; import execution and exact receipts await R-arrival-g-1/4.

## R-identity-g-4 · Astra (identity) · 2026-10-28 · open
Need: Exact Sign-in-to-tab membership and protection gate/authentication fixtures. Why: 43 sign-out/deletion can name affected sites, but no tab carries a Sign-in id; protected/hidden states have no host audit flag or authenticator result. Proposed: tab.signInId plus profileProtectionById {mode,gatePassed,authenticated,keyProtected}. Authentication currently fails closed; protected/hidden screens are explicit future-state previews and cannot certify frame redaction.

## R-51a-1 · Fable (runs and leases) · 2026-10-28 · answered
Need: the dialog box collapses to its 280 px `min-width` for every dialog variant: `.fr-dialog-box` is `width: fit-content` and also a `.dn-slot` size container (`container: dn-slot / inline-size` = inline-size containment, so the children's width never reaches the box). The view's content is clipped and scrolls sideways (11-spaces/a create: box 280 × 253, scrollWidth 440; 51-lease-grant/a requested: the same).  Why: 51-lease-grant/a, every dialog state; any dialog variant.  Proposed: `.fr-dialog-box { width: auto; max-width: calc(100% - 48px); container-type: normal }` and let the view's first child set the width (`.rl-dlg { width: min(480px, …) }`), or size the box from `getBoundingClientRect` of the first child after mount.
→ done `core/frame.css`: the dialog box has a definite width, 480 px capped by the window. A view sets another with `ctx.root.style.setProperty('--dn-dialog-w', '560px')` (API § 4). Dialog rows measured before this need a re-measure.

## R-24a-1 · Fable (routing a) · 2026-10-29 · answered
Need: a second rule for `github.com` (site scope → `studio-halden`) in `DuntonData.rules`, so 24's "two rules disagree" state reads both rules from data.  Why: 24-route-rules/a state `conflict` pairs `rule-tokio` with an in-view rule today.  Proposed: `{ id: 'rule-github', site: 'github.com', path: null, scope: 'site', space: 'studio-halden', policy: 'always', created: '19 Oct 2026', lastFired: null, fired: 0, conflictsWith: 'rule-tokio' }`.
→ done `DuntonData.rules` gains `rule-github` (site scope → `studio-halden`, `conflictsWith: 'rule-tokio'`).

## R-arrival-d-1 · Opus (arrival d) · 2026-10-29 · answered
Need: `gone.cjs` exempts feature names inside Settings and inside a core-issued Shape question place, as it already exempts their switches.  Why: 08-shape/d states `settings-mixed`, `project`, `project-locked` must list each AI feature by name, on or off (sitemap 08: "a master expanded, some features on and some off"; "Project row locked by the Profile"). Today the word check fails them in every "<feature> off" setup (64 problems), and it would fail the core Settings page too once a list is opened.  Proposed: in `gone.cjs` `exempt(el)`, return true when `settingsPage || Frame.aiTurnOnPlaceOf(el)`.
→ done `scripts/ux/gone.cjs`: feature names are allowed inside Settings and inside the core-issued Shape-question place (`ctx.aiTurnOnPlace`, R-9). Everything else is still checked (freeze exception, checks only).

## R-arrival-d-2 · Opus (arrival d) · 2026-10-29 · answered
Need: add "Answers" and "Projects and AI" to the `need` phrases of `ai.answers`.  Why: the two turn-on moments (00-first-run/d `shape-projects`, 08-shape/d `settings-off`) score Words + Backstop only and reach 40 (target 55). The controls are named "Projects and AI" and "Answers", the person's own words for them; no current need phrase ("turn on answers", "no chat here", "turn off Threads") is in either name.  Proposed: `need: ['turn off Threads', 'no chat here', 'turn on answers', 'Answers', 'Projects and AI']`.
→ done `core/settings.js`: `ai.answers` need phrases add "Answers" and "Projects and AI". Heft is unchanged, but the core hash changed, so rows need the final measure.

## R-53a-2 · Fable (runs and leases) · 2026-10-29 · open
Need: `DuntonKit.lease` says "has access to 1 tabs" for a one-tab access, and the frame hatches `DuntonData.lease.tabs` (2 tabs) even when the band shows another access (`accessExamples.withSending`, 1 tab).  Why: 53-brokered-actions/a with the 52/a `lease-bar` hook; 51/a sending.  Proposed: `${n} tab${n === 1 ? '' : 's'}` in the kit, and `status({ leaseShown: true, lease })` so the frame hatches the tabs of the access it is told about.

## R-42a-1 · Fable (arrival a) · 2026-10-29 · open
Need: import fixtures in `kit/data.js`: `DuntonData.importSources` (found browsers × profiles, `empty` flag) and per-type counts (bookmarks 412, history 6,300 over 90 days, passwords 87, extensions 14).  Why: 42-profile-import/a and 00-first-run/a `import` hold these as local constants in `views/arrival/arrival.a.js` (`K.import`), so their counts are measured as full words and cannot be tagged `data-heft="content"`.  Proposed: `importSources: [{ id: 'chrome-ilinca', browser: 'Chrome', profile: 'Ilinca', empty: false, counts: { bookmarks: 412, history: 6300, passwords: 87, extensions: 14 } }, …]`.

## R-52d-1 · Opus (runs and leases d) · 2026-10-29 · answered
Need: the hatch follows the grant the view names, not `DuntonData.lease.tabs`.  Why: 53/d and 52/d with-sending states (the `withSending` grant has 1 tab) say "1 tab" while the frame hatches 2.  Proposed: `shell.status({ leaseShown, leaseTabs: [titles] })`; 52/d already passes `leaseTabs`. (Same need as R-53a-2.)
→ done `shell.status({ leaseShown, leaseTabs: [titles] })`: the hatch follows the grant's own tabs (default `DuntonData.lease.tabs`).

## R-52d-2 · Opus (runs and leases d) · 2026-10-29 · answered
Need: one `lease-bar` hook at a time, and measures that pick a cluster's frame hooks from the variant under test.  Why: with no `variants` param, `letterFor` gives other letters for the sibling run views, so a/g bars render beside the d bar: 53/d submit/download/upload overflow at 960 and 51/d granted measures 37.4 (28.4 with only the d bar, checked with `variants=runs.d`).  Proposed: render only the hook of the view that owns the status (`statusOwner`), else the cluster pick; and route verify/measure/reach with `variants=<cluster>.<letter>`.
→ done: only the status owner's `lease-bar` hook renders. In a cluster build a sibling view follows the letter on screen (`router.js` `letterFor`), and a cluster's frame hooks show only while that cluster is on screen or named in `variants=` (`frame.js` `hookInPlay`). The same rule covers every module chrome hook (bars, toolbar, address-end, side entries, menus).

## R-52d-3 · Opus (runs and leases d) · 2026-10-29 · answered
Need: health words must not push One row past the window.  Why: 50/d `created-active-destroyed` ("A Run's browser is still open") and 52/d `multi-fault` ("Runtime unavailable") overflow `.fr-onerow-tabs` by 103–148 px at 960 (heaviest).  Proposed: the health button shrinks to its icon in One row under 1024, with the words as its name.
→ done (with R-52a-1): in One row at ≤ 1100 wide, the health control is its icon, and its words are its name.

## R-52d-4 · Opus (runs and leases d) · 2026-10-29 · answered
Need: (a) `ASSIGNED_KEYS` lists `Alt+Control+Period`, which breaks the key grammar; the valid chord is `Control+Alt+Period` (d declares that). (b) put `.fr-lease` in the F6 cycle (after the address) so End access is one F6 away. (c) `Dunton.command({ aiFeature })`: hide "See what Runs can use" when Runs is off. (d) measure a frame state with a live grant against the window-with-task budget, not frame at rest (51/d granted, a consent fact, synthesis §2a).
→ done: (a) `Control+Alt+Period` in `ASSIGNED_KEYS`. (b) F6 reaches the access bar right after the address. (c) `Dunton.command({ aiFeature })` hides a command while that feature is off. (d) → proposal for the founder (not chosen): while a Run has live access, the frame is not "at rest". Score it against the window-with-task budget (window ramps, API § 12), with the access bar measured as a `band` surface (band ramps). The rest rule then applies only when no grant is live.

## R-glance-a-1 · Fable (glance a) · 2026-10-29 · open
Need: `DN.siteKinds` aliases for the Glance fixtures: `formsgov → forms-gov-ro`, `nature → nature-paper`, `wikipedia → wikipedia-article`, `hn → hn-thread`, `slack → slack-app`, `blog/sheets/gov → article`.  Why: `glances.open[*].site` and `shell.desktop({ site: 'slack-app' })` fall back to the generic article page, so 30–35 show a stand-in instead of the form, the paper and the Slack window the fixtures name.  Proposed: extend the map in `kit/data.js`; or let `contentRegion('web-page', { kind })` take a `Sites.kinds` key directly.

## R-glance-a-2 · Fable (glance a) · 2026-10-29 · open
Need: `windowKeys` honoured for a primary (routed) window-like view, not only a summoned one (`frame.js` checks `i.summoned`).  Why: 30–35 are routed from the catalog; ⌘W and ⌘L inside a Glance close the tab behind it and focus the main address field instead of the Glance's own.  Proposed: `owner = top().find(i => (i.def.windowKeys ?? []).includes(c) && i.slot?.contains(document.activeElement))`.

## R-glance-a-3 · Fable (glance a) · 2026-10-29 · open
Need: a ledger row whose overlay is empty (a closed Glance, a promoted one: `surfaces: []`, `surface: "window"`) should carry the frame's band as `frameBand`, not as the variant's `band`.  Why: 30 `promoted` and 33 `session-end` read red in the sidebar and 960 strip frames although nothing of the variant is on screen; the number is the frame's own tab list.  Proposed: `band: null` with `windowBand` kept when `surfaces` is empty.

## R-06a-1 · Fable (threads and knowledge) · 2026-10-29 · answered
Need: `ai.feature.threads` (and the other `ai.feature.*` rows) need a Settings `fallback` path and a Backstop entry, and `reach.cjs` must compute them for hidden rows.  Why: 06-threads/a offers `ai.feature.threads` in place (both moments replay: pending(85)), but `reach.cjs` line 225 skips `hidden` rows for `fallback`/`backstop`, so every moment fails with `fallback: undefined`. The row is integrator-owned.  Proposed: in `core/settings.js` give each feature row `fallback: flip('<label>', '<label>')` (Settings › Shape switch) and index hidden feature rows for Settings search; in `reach.cjs` compute `fb`/`back` for a hidden row when a moment names it.
→ done: feature rows get a Settings path (search their name, flip the switch). Settings search opens the feature list it matches. Each feature row has a palette command, hidden while the feature is off. `reach.cjs` checks hidden rows a moment names, and waits up to 1 s for a target a search is still drawing. 06-threads/a: 2/2 moments pass.

## R-16a-1 · Fable (threads and knowledge) · 2026-10-29 · answered
Need: frame hooks need `toast(text, { undo, action })` (and ideally `settings.set`) beside `go`.  Why: 16-knowledge/a's "Keep this page" control in the address box (B25) should keep the page and show the receipt band in place ("Kept the page … in Halden onboarding redesign · Undo · Add a note") without leaving the page; today a hook can only route, so Keep opens the Library tab at its `keep` state. The same limit stops ⌘D from being "Keep in Project".  Proposed: `info.toast(...)` on hook info, or let a hook `summon` a `band` state of its own view.
→ done: hook `info.toast(text, { undo, action })`, `info.announce`, `info.settings` (get, explain, set, reset, undo).

## R-18a-1 · Fable (threads and knowledge) · 2026-10-29 · answered
Need: the tab title the router gives `18-domains` ("Scoped Knowledge Domains") should read "Project Knowledge", like 16.  Why: 18 is the same Library page with a scope row; a tab called "Scoped Knowledge Domains" is jargon the person never typed.  Proposed: `ensureViewTab` takes the title from a `tabTitle` field in `Dunton.view` when present.
→ done `Dunton.view({ tabTitle: 'Project Knowledge' })`: a page view's tab title.

## R-23a-1 · Fable (routing a) · 2026-10-29 · answered
Need: the frame at rest inside a Project space (Halden onboarding · Studio) at the heaviest config, Vertical tabs or Sidebar, 960 wide, measures 20.1 (raw controls 16.2, words 10.8, territory .27): over the frame band and the rest rule by itself.  Why: every routing state that shows nothing after a route into a Project space (23 `expired`, 21 `closed`/`cancelled`) is blocked by the frame's own number, not the view's. My empty states now route to General first where that is honest; `cancelled` ("nothing changed") cannot.  Proposed: either lighten the Standard-level frame at 960 (the Project control + progress ring and the health words are the extra controls), or score an empty view state against the frame's own rest row for that space instead of blocking the view.
→ changed: see R-12a-1.

## R-31d-1 · Opus (glance d) · 2026-10-29 · open
Need: one in-text link in the reading pages (`article`, `blog`, `tokio`, `jira` kinds) that `shell.page.onLink` reports.  Why: 31-inline-glance/d grows the Glance from the link and returns focus to it; today only the `slack-app` page has links, so the states show no "you were here" mark and Escape returns focus to the Glance's page instead of the link.  Proposed: `<a class="link" href="https://tokio.rs/tokio/tutorial/spawning">spawning</a>` in the blog article body (a `DuntonData` URL), reported with `how: 'alt-click' | 'alt-enter'`.

## R-06a-2 · Fable (threads and knowledge) · 2026-10-29 · answered
Need: a core knob for the side panel's width, like `--dn-dialog-w` for dialogs.  Why: 06-threads/a's Threads rail reads at 280 px (240 px narrow); the frame's 360 px (300 px) costs 17 of 20 territory points before a word is drawn, which alone makes every panel amber. Until the knob exists, `threads-knowledge.a.css` sets its own slot's width with `.dn-slot[data-surface='side-panel'][data-view='06-threads'][data-variant='a'] { width: 280px }` (240 px under `.dn-window[data-narrow]`); `placeSlots()` still assumes 360/300 when deciding whether the panel covers the page.  Proposed: `ctx.root.style.setProperty('--dn-panel-w', '280px')`, read by `.fr-side-panel { width: var(--dn-panel-w, 360px) }` and by `placeSlots()`.
→ done `--dn-panel-w` on `ctx.root` (default 360 px, 300 px at ≤ 1024). `placeSlots()` reads it when it decides whether the panel covers the page.

## R-43d-1 · Opus (identity) · 2026-10-29 · open
Need: each Profile's storage split by type  Why: 43-isolation/d "Storage usage" can show only the total (`profileStats.<id>.storage`)  Proposed: `profileStats.<id>.storageByType = { siteData: '840 MB', cache: '310 MB', offline: '48 MB' }`

## R-06d-1 · Opus (threads and knowledge, d) · 2026-10-29 · open
Need: a Settings fallback and backstop for the hidden `ai.feature.*` rows that views own (06 owns `ai.feature.threads`).  Why: 06-threads/d moments `rail-off` and `rail-off-profile` replay by pointer and keys in all frames (runs 8/8, Reach 90 pending) but fail on "fallback: undefined": `scripts/ux/reach.cjs` line 225 skips hidden rows when it computes `fallback`/`backstop`, and line 239 still requires them; the feature rows also have no `fallback.path`.  Proposed: give each `ai.feature.*` row `fallback: flip('<label>', '<label>')` in `settings.js` (Settings › Shape lists them) and compute fallback/backstop for hidden rows that have an owner moment (same need as R-arrival-g-2).

## R-12a-1 · Fable (identity) · 2026-10-29 · answered
Need: the rest rule (API § 11) fails for any overlay view whose quiet state sits in a Project space in the heaviest config: the frame alone with one tab measures 12.6 in Vertical tabs and Sidebar (Back, Forward, Reload, space switch, site settings, Address, Bookmark, Keep in Project, Project control, Browser menu, Threads, Knowledge, one tab, New tab), over the Arc replica 4.9 + 5. The same window in General measures 5.9 and passes.  Why: `12-create-profile/a` quiet (nothing rendered) failed only in Sidebar heaviest; `10-switcher/e` quiet measures the same 12.6 today (probe with `scripts/ux/run.cjs`, tabSet one, vtabs 960 heaviest). I moved 12's quiet state to General, where a Gmail sign-in belongs; the rule itself still needs a ruling.  Proposed: compare an overlay view's window at rest with the frame's own rest row for the same space and config (`02-frame/core`), or trim the heaviest Project chrome (Threads and Knowledge are two controls and two words at rest) so a Project space passes Arc + 5.
→ changed (one decision for R-12a-1, R-13a-1, R-23a-1 and routing d's note): the rest rule stays; the frame was carrying other clusters' chrome. The 12.6 to 20.3 came from frame hooks of clusters not on screen (Bookmark, Keep, Threads, Knowledge). Hooks now show only while their cluster is on screen or named in `variants=`. Checked: 10-switcher/e and 12-create-profile/a quiet, heaviest, 960 measure 3.6 vs Arc 4.9 and Edge 11.7 (pass). Move quiet states back to their real space. The assembled browser with every cluster's chrome gets its rest-rule check on the merged preset.
Re-checked 2026-10-29 at 960, heaviest config, after the hook fix. The core frame alone in Halden onboarding: day-1 tabs measure 10.7 (green) in Vertical tabs and Sidebar; the rest-rule checkpoint (one tab) measures 3.6, against Arc 4.9 and Edge 11.7, and passes. The same holds for 13-activation/a quiet. The 20.1 rows were measured while other clusters' hooks were drawn, so re-measure them; they are not frame rows.


## R-20d-1 · Opus (routing) · 2026-10-29 · answered
Need: routing fixtures for four premises now written in `views/routing/routing.d.js`.  Why: 21 conflict states, 24 Conflicting rules / Temporarily unavailable / Retired-space target / 30 rules.  Proposed: in `data-clusters.js` add `rulesConflict` (a second `docs.google.com/spreadsheets` rule → `studio-general`, 12 Oct), `profileLocked: 'halden'`, `spacesRetired: ['studio-runtime']` (or a retired space of its own) and `rulesMany` (30 rules over hosts already in DuntonData).
→ done `kit/data-clusters.js`: `rulesConflict`, `profileLocked: 'halden'`, `spacesRetired: ['studio-runtime']`, `rulesMany` (30 rules on real hosts).

## R-23d-1 · Opus (routing) · 2026-10-29 · answered
Need: `settings` (get, explain, set, reset) and `announce` in a frame hook's `info`; and `ctx.settings.undo()`, which R-notes-routing-opus R-5 lists as done but throws "not a function".  Why: 23 · the site-menu hook (W4) shows and changes `routes`; hooks have no ctx and the lint forbids `Dunton.settings`, so the hook borrows the ctx of the routing view that is mounted (and shows only "Where links open…" when none is). In-place Undo is done by a stored-value restore (set or reset).  Proposed: `hookInfo.settings = ctx-style settings API`, `hookInfo.announce`.
→ done: `ctx.settings.undo()` now exists (R-5's answer was wrong; sorry). Hooks get `info.settings` and `info.announce`, so no ctx borrowing.

## R-13a-1 · Fable (project ops) · 2026-10-29 · answered
Need: the rest rule (API § 11) skips a band view whose quiet state draws nothing, or the core frame passes it.  Why: 13-activation/a quiet state `restore` is the bare window by design (zero Heft); `measure.cjs` reports the core frame's own numbers for it and fails (strip heaviest 12.6 > 5.9 + 5, vtabs heaviest 17.1 > 11.7 + 5, sidebar 10.4/17.1 > 4.9 + 5, onerow heaviest 10.4 > 3.6 + 5), the same rows `--rest --variants 02-frame.core` fails on. Not my files.  Proposed: either count an `atRest` quiet state as the frame's row (one failure, owned by core), or bring the heaviest-config frame under replica + 5.
Also: `measure.cjs` blocks 13-activation/a on 24 checkpoints (restore · vtabs and sidebar · heaviest): "frame at rest 20.1 red". The slot is empty; the 20.1 is the frame in the Halden onboarding space with its day-1 tabs, Project control and plate (top offenders `div.fr-top` "Studio · Halden onboarding", "Halden onboarding redesign"). The core's own rest rows use the General space (6.7–8.9). A band view whose quiet state is silent inherits the frame's Project-space weight; it has nothing to remove.
→ changed: folded into R-12a-1 (the frame was drawing other clusters' hooks; fixed).

## R-project-ops-d-1 · Opus (project ops) · 2026-10-29 · answered
Need: the "needs … on" card must not print the view's sitemap title.  Why: with Acts off, every 17d-run-review state shows `cardDef` text "…Extension-parity conformance: Run workspace and review…", and `gone.cjs` counts "Run" in it (912 problems for 17d/d, all this one string; the same will hit 17d/g). My own views pass.  Proposed: the card says only "Turn on Acts in Settings to see this" (no title), or `gone.cjs` exempts `[data-unavailable]`.
→ done `core/router.js`: when a state's AI master is off, its page tab reads "Turned off", not the view's title, so the off feature's word is gone (the card already named only the master). `gone.cjs` keeps checking the card. 17d-run-review: d is clean; the remaining findings were not g's own text as I first said: they were the same tab-title leak, fixed by the rule in R-founder-2026-10-30.
Final-review note (13 "Restore at 40 tabs") **corrected 2026-10-30:** my first note said frame tab titles count as full words. That was wrong: they already counted at a quarter. See R-founder-2026-10-30 at the end.

## R-browser-basics-d-1 · Opus (browser basics d) · 2026-10-29 · answered
Need: a Profile on history rows with no space (h02, h06, h09, h11, h17, h18, h22, h28, h29), and a Run-initiated download and a blocked dangerous download in `downloads`.  Why: 60 must place every row in exactly one Profile's history (today `browser-basics.d.js` keeps a local map, NO_SPACE_PROFILE, to stay Profile-scoped); 61's Run and Dangerous states show author file names (persona-onfido-price-table.csv, invoice-viewer.dmg) that count as UI words.  Proposed: `history[i].profile`; `downloads.push({ name, size, when, run: 'r-412', origin, status: 'complete' }, { name, size, when, status: 'dangerous', origin })`.
→ done `kit/data-clusters.js`: every `history` row has `profile` (from its space, or named for the no-space rows, as in your map). `downloads` gains `persona-onfido-price-table.csv` (`run: 'r-412'`, complete) and `invoice-viewer.dmg` (`status: 'dangerous'`, blocked). Drop `NO_SPACE_PROFILE` and read these as DuntonData.

## R-founder-2026-10-30 · integrator (founder decisions and the ledger blocker) · 2026-10-30 · answered
- **40 tabs:** → no change needed, and my earlier note was wrong. Frame tab titles were already `data-heft="content"` and counted at a quarter in all four layouts, and the replicas tag theirs the same way. `--calib` on v3 gives the same numbers: Safari 3.6, Arc 4.9, Chrome 5.9, Edge 11.7 (order unchanged; limits 8.6, 9.9, 10.9, 16.7). No weight changed; `heftVersion` stays 3. So the decision does not lower 13 "Restore at 40 tabs": it measures 5.9–41 (Vertical tabs 37–41, Sidebar 35.2–40.5, Tab strip 24.7–34, One row 5.9–27.8). At 1440 in Vertical tabs, the quarter-weight words are still 47.8 (ramp 6–40), and 24 visible tabs are 24 choices (ramp 8–16). The founder needs to choose again.
- **Live grant:** → done: `.fr-lease` is a `band` surface, so a live grant means the window is not at rest and scores against the window-with-task row. The rest rule applies only with no grant live.
- **Run access:** → done: `ctx.runAccess` is `'may-send'` (default, Recommended preset) or `'read-only'` (panel › More › Run access, link `runAccess=read-only`). `data.lease.scope` follows it. Views pick a grant with `data.accessExamples[ctx.runAccess === 'read-only' ? 'readOnly' : 'withSending']`. Consent is unchanged: the grant step stays.
- **Assume read-only today (fix round):** no runs-leases variant reads `ctx.runAccess` yet. 51/a (quiet and task `requested`), 51/g (task `requested`), 53/g (`grant()` defaults to readOnly), 52/g and 50/g (`sending` starts false), and d's `read` grant in 50, 51 and 52 (`restricted`, `granted`, `active-lease`, `revoked`, `expired`, `multi-fault`). Both modes exist as states, so each needs only its default switched.
- **Tab rule (50-run-context, R-project-ops-d-1):** → done: a state whose master is off, or a view that exists only with Runs on (50, 51, 52, 53, 17d), has the tab "Turned off" while Runs is off. This also covers a tab left open in the background: 17d/g goes Home when Runs turns off, and its old tab kept the sitemap title until `Frame.render` learned to retitle it (`Dunton.RUN_ONLY_VIEWS`, `tab.ownTitle`). Turning Runs back on restores the title.
- **Still open:** with Runs on, the default tab titles of 20 ("RoutePlan resolution"), 50 ("Run Browser Context"), 51 and 52 ("lease") use banned words, unless a variant sets `tabTitle`. Naming is the founder's.
- **Ledger:** → done: `ledger.cjs` reads line by line, `append` writes 2000 rows at a time, and `measure.cjs` writes after each width. `ledger/heft.jsonl` moved to `ledger/archive/heft-2026-10-30.jsonl` (551 MB, kept). One full run is about 179,000 rows, about 220 MB. A pass over the old 553,000 rows took 2.6 s of CPU.
- **Other Run and Acts views (gone, Runs off, all letters of 50, 51, 52, 53, 17d):** tab titles are clean in all of them. 224 other problems remain, none in g and none in 17d. They are the views' own files, so I left them: 50/a sets the Run plate through `ctx.shell.status({ runWindow })` with Runs off (96). 50/d, 51/a, 51/d, 52/a and 53/a call `ctx.announce` with a Run sentence, which stays in the live region for the next state (128). Fix in `views/runs-leases/runs-leases.a.js` and the d files with a `ctx.ai.on('runs')` check. **Superseded the same day:** the coordinator took the core option, see below, so these files need no change.
- **Misleading line:** `verify.cjs` prints "Heft rows are missing or stale" whenever `measure.cjs --verify` exits 1. Today that exit comes from the refused `17d-run-review/g` paths file, not from stale rows. 02-frame/core has current rows.
- **Proof:** `ledger.cjs status` works on the new file. `verify.cjs --variants 02-frame.core --quick`: 56 checks, 0 problems. `measure.cjs --rest` on all variants timed out at 280 s under load, so the rest rule was run on 02-frame/core (passes in all four layouts, both configs, both widths). 02-frame `lease`: 48 rows, not at rest, band surface, window 5.2–7.5 green against the task budget.
- **Run-only views with Runs off (coordinator, freeze exception):** → done: `eligible()` in `frame.js` returns the unavailable card for `Dunton.RUN_ONLY_VIEWS`, so the view never mounts. `run.cjs` treats every state of these views as needing Acts, so measure and verify open them with AI on. `gone.cjs` on 50, 51, 52, 53, 17d: 8360 checks, 0 problems (was 224).
- **Tab titles (coordinator, freeze exception, working titles):** → done: `views.js` has a new `tabTitle` field, and the router reads it; `title` stays the sitemap name for the catalog and review panel. 20 "Where links open", 21 "Choose where to open", 50 "What a Run can see", 51 "Run access", 52 "Run access history", 53 "Sent by a Run". A grep of the other default titles for lease, RoutePlan, Persona and broker found no others. 17d's default title is still "Extension-parity conformance: Run workspace and review"; its letters a and d set their own.
- **Title ring (coordinator, freeze exception):** → done, narrower than asked: `kit/dunton.css` drops the ring on a `tabindex="-1"` element only when it is not a control, and on `role="dialog"`. Plain `[tabindex="-1"]:focus-visible` would also remove the ring from frame tabs moved with arrow keys. It needs `!important`, because many views restate the ring as `[data-view][data-variant] :focus-visible`. Checked: 33/g `combined-risks` and 16/g page title no ring; Tab to a button and arrow to a frame tab keep it. 22/d: the ring is on the route line, a real 718 x 32 button the view focuses on arrival, so it stays. A view fix there would stop focusing it on arrival.

## R-fix-round-2026-10-30 · integrator (blind review core list, `review/SYNTHESIS.md` § 2 and § 3) · 2026-10-30 · answered
The measure is stopped, so these are not freeze exceptions. All were run in a page in all four frames.
- **12:** → done: a live grant belongs to the frame (API § 12). Moving to another tab keeps the view that holds it mounted; a page view waits under `.fr-cover`. Leaving for another view keeps the bar, End access and hatch. `verify.cjs` now moves away in every state with a live grant.
- **13:** → done in core: the hatch shows on the selected tab, on the address in One row, and every marked tab says "Run has access" (visible and in aria). The wrong tab in a is a view change, below.
- **14:** → done: only a checkable item or an `items` function keeps a menu open.
- **15:** → done: a page shows the card with Open Settings, a panel closes, Undo brings either back. `refreshViews` runs this after all listeners, because a view's own listener blanked the card.
- **1:** → done: focus stays on the control through a redraw, radios use roving tabindex and arrow keys, open feature lists stay open.
- **2:** → done, through the real ⌘K too: opens the list, scrolls, focuses the control, also when Settings is already open.
- **3:** → done: a section with no rows is dropped. A site row with no site says so.
- **4:** → done: focus goes to the opener's twin, looked for in the opener's own slot only (`data-act="menu"` also names the Browser menu).
- **5:** → done: `closeTab` routes when the closed tab was the open one, Undo routes back, and ⌘W works from a search box.
- **6:** → done: focus anywhere in a region counts as being there, and nowhere counts as the page, so F6 from a page reaches the route note.
- **7:** → done: the 30% limit moved to the plate button. In Sidebar the plate has its own row, because beside the Project menu the space name still had 0 px. 113 px in all four frames at 1440; 102 px in Sidebar at 960.
- **9:** → done: History, Downloads, Bookmarks and Extensions are in the Browser menu, one line each where a design names them too.
- **11:** → done in core: focus leaving the address and the suggestions closes them.
- **17:** → done: "turn off AI" and "AI off" find the row. "AI" alone is ranked by the palette, a view file.
- **18:** → core part done: `openSettings({ scope })`. The palette must pass it.
- **16:** → not fixed: the cause is in `views/_shared/opus.command.js:286`, a view file.
- **Waiting for the founder:** 8, 10, 19.
- **Views must change:**
  - `runs-leases.a.js`: pass `leaseTabs: l().tabs` in each status call; during a hold set `leaseStop: { label, run }`; set `leaseEnd: stopTimer`, or End access in the frame's bar leaves the send running.
  - `astra.runs-leases.js` `setAccess`: pass `leaseTabs: grant.tabs`.
  - `runs-leases.d.js:50`, `:70`: replace "here" with the tab's name. a and d: log rows jump to the tab.
  - `opus.command.js:286`: one click activates a row. It should also pass `scope` for "for this Profile" and rank a settings row for "AI".
  - Dead code to remove: `ctx.ai.on('runs')` checks in Run views and `project-ops.d.js:278`, `17d-run-review.g.js:201-203`, since those views no longer mount with Runs off.
- **Contract changes:** `onPick` true on a plain item no longer keeps a menu open. No view relied on it: `runs-leases.a.js:176` passes a function. `status` adds `leaseStop` and `leaseEnd`; `openSettings` adds `scope`; `views.js` adds `tabTitle`.

## R-founder-2-2026-10-30 · integrator (founder decisions, `review/SYNTHESIS.md` § 4 and § 6) · 2026-10-30 · answered
- **Wording, item 19:** → done: captions are "Only in Studio", "Only in this Project", "Only on figma.com", "Everywhere", "From Studio", "From Everywhere". A value at its default shows no caption. `ai.project`'s inherit value reads "From Profile".
- **Switch name:** → done: `ai.acts` reads "Agent Runs" in Settings, the review panel and core messages; its note says it stops scheduled Runs and outside agents too. Ids and `needsAI: 'acts'` stay.
- **Tab titles, item 10:** → done: `tabFromHeading` reads the page's `<h1>` and follows it, so a view cannot drift. `heading` in `views.js` is the fallback; a variant's `tabTitle` works only with no `<h1>`. Home and Settings keep their one-word names.
- **Item 8:** → done in core: the frame's Project menu now holds "AI in this Project". Views must remove their second menu.
- **Grant picker:** → done in core: `DuntonKit.accessPicker`, `ctx.setRunAccess`, `ctx.runAccess` from `data.lease.access`. The ids stay `may-send` and `read-only`, internal like `needsAI: 'acts'`. `accessExamples.readOnly.scope` is now "Read pages and fill forms".
- **`signin.offer`:** → done: new label, owner 12-create-profile. Every 12 variant must now declare the row and a moment.
- **Datum rule:** → done in core, drawn in the old border's space, across under the top bar and down beside side tabs, so it adds no height. Rest numbers are unchanged.
- **Recommended preset:** → checked: `presets.js` uses `10-switcher.e`.


## R-fix-project-ops-1 · fix round (project ops) · 2026-10-30 · answered
Need: `gone.cjs` must not count the core's own "needs Agent Runs on" card.  Why: since the switch became "Agent Runs" (R-founder-2), the card's text "This state needs Agent Runs on. It is turned on in Settings" trips "Runs" in AI off and Answers only: 16 problems on 13-activation/a `run-window` and 17e-health/a `attention` (both `needsAI: 'acts'` states). No view text is involved.  Proposed: `gone.cjs` exempts `[data-unavailable]` (or the card), or the card stops naming the off master in those configs.
→ done by the orchestrator: `scripts/ux/gone.cjs` exempts the core card `.fr-notbuilt[data-unavailable]` (no view uses that class); a view's own words are still checked. gone on 13-activation.a, 20-routeplan.d, 08-shape.d: 0 problems.

## R-fix-identity-1 · fix round (identity) · 2026-10-30 · answered
Need: rename the `manyProfiles` group `Studio` (`kit/data-clusters.js:40-43`) to a word that is not a Profile name, such as "Tessellate team".  Why: 41/d shows "Studio" as a pinned Profile and "Studio · 3" as a group on one screen (fable, fresh: one word, two things; SYNTHESIS § 5, 41 D). The view reads group names from the fixture, so it cannot fix this without restating data.  Proposed: change `group: 'Studio'` on s-design, s-admin, s-hiring, s-finance. The founder owns the name.
→ done by the orchestrator (integrator out until Nov 4): the four rows are in group "Tessellate team" (`kit/data-clusters.js:40-43`); no view names the group.

## R-fix-arrival-1 · arrival (fix round) · 2026-10-30 · answered
- **Gone, 08-shape/d `acts-on`:** with AI off or Answers only, the core's not-mounted card says "This state needs Agent Runs on. It is turned on in Settings", and `gone.cjs` flags the word "Runs" (8 problems, 4 frames × 2 setups). The text is core, from the R-founder-2 rename. Either the card is exempt in `gone.cjs`, or it names the switch without the gone word. No view change can fix it.
→ done: same exemption as R-fix-project-ops-1.

## R-fix-arrival-2 · arrival (fix round) · 2026-10-30 · answered
- **Default browser in Settings (01/g, opus):** the Settings page's Default browser row (core `settings-page.js`) sets `browser.default` to Dunton at once, with no system dialog. 01/g's own Settings state and its band now both open the core system sheet (`contentRegion('system-sheet', { sheet: 'default-browser' })`) and write only on its "Use “Dunton”". Ask: the core row does the same, so the system dialog shows on every route.
→ done: a row may name `confirm: { value, sheet, yes }`; `browser.default` does. The Settings page shows the core system sheet and writes only on its yes; focus starts on the safe answer. The row's fallback path clicks “Use “Dunton””. Driven: click Dunton writes nothing, Keep writes nothing, Use writes `dunton`. reach 01/g 2/2.

## R-fix-routing-1 · Opus (routing fix round) · 2026-10-30 · answered
Need: the "needs … on" card for a state with `needsAI: 'acts'` must pass `gone.cjs`.  Why: `gone.cjs --variants 20-routeplan.d` fails 8 rows (AI off and Answers only, all four frames, state `run`) on the core card's own words: "This state needs Agent Runs on. It is turned on in Settings". The view draws nothing in that state.  Proposed: `gone.cjs` exempts `[data-unavailable]` card text, or the card names the switch without "Runs" while it is off.
→ done: same exemption as R-fix-project-ops-1.

## R-fix-threads-knowledge-1 · fix round (threads-knowledge) · 2026-10-30 · answered
Need: a page view whose own AI feature is off gets the core's off card and a "Turned off" tab, as Run-only views do.  Why: `offSetting` (`core/frame.js:782`) only knows the masters and Run-only views. With `ai.feature.threads` or `ai.feature.provider` off, 06/d page states and every 19/a state keep a view tab named from `views.js` ("Threads", "Provider conversations"). `gone.cjs` flags it: 32 problems on 06/d, 26 on 19/a. A view cannot fix it: the tab title falls back to the heading when the page has no `<h1>`, and 06/d's quiet state is itself a page, so `close()` routes back to the same page.  Proposed: let a variant name its feature (`feature: 'threads'`, or read the owned `ai.feature.*` row in `settings`), and treat it in `offSetting` like a master.
→ done: `Dunton.FEATURE_VIEWS` maps a view to the feature it is (Run-only views → runs, 06 → threads, 19 → provider). frame (card, Open Settings target, kept-tab titles), router (`Turned off`) and `scripts/ux/run.cjs` (needsAI) read it. gone on 06/d, 19/a, 16/d, 50/a, 17d/d: 0 problems.

## R-fix-threads-knowledge-2 · fix round (threads-knowledge) · 2026-10-30 · answered
Need: `gone.cjs` exempts the core's "needs … on" card.  Why: 16/d `agent-or-automation-result` and `use-in-a-run` (needsAI acts) show the card, as required, and `gone.cjs` then flags its words "Agent Runs" (16 problems, AI off and Answers only). The card is the place that names the switch.  Proposed: skip text inside `[data-unavailable]` in the walker and label scan.
→ done: same exemption as R-fix-project-ops-1.

## R-fix-runs-leases-1 · fix round (runs and leases) · 2026-10-30 · answered
- **Undo loses focus when a side panel comes back.** `reach.cjs` fails `ai.acts/almost-sent` on 53/d in every frame: "undo: focus lost". Cause: `refocus()` (`core/frame.js:673`) runs right after `settings.undo()`, but `retireOff()` brings the closed panel back in a microtask, so the twin "Turn off Runs" does not exist yet. The selected-tab fallback does not take focus either, so focus ends on `body`. Ask: run `refocus()` after `retireOff()` has shown the retired view, and make the fallback land on something focusable.
- **Still open from § 5 core list:** action-log times (`kit/data-clusters.js:397`, 13:41–13:48) still come before the grant (15:05), so 52/a and 53/d still read as acting before I allowed it (S5).
→ done: `refocus()` is queued after `retireOff()`; reach 53/d 4/4 with 08/d. The log `actionLog['r-412']` now runs 15:05–15:12 inside the grant (duplicate last row dropped); 53/d's own times moved the same way. Left for the merge: r-412 also "finished 13:47" in research views (opus.workbench, 18/a, project-ops/d, 03/e).

## R-fix-browser-basics-1 · fix round (browser basics) · 2026-10-30 · answered
Need: `downloads.folder` can hold a folder the person chooses.  Why: 61 owns "Save downloads to", and the reviews refused it without a way to pick a folder (opus: "Downloads go to the wrong folder has no answer"). Its values today are Downloads, The Project's folder, Ask each time, and `settings.set` refuses any other value, so 61/d's new "Choose a folder…" item can only say the prototype has no folders.  Proposed: a value `{ value: 'chosen', label: <folder name> }` with a fixture folder (for example "Desktop"), or a `folder` field on the row the menu can set after a mock macOS folder picker. 61/d then sets it and the settings line shows the folder.
→ deferred to the merge: a chosen folder is a new value plus a picker, outside the fix round. Founder question.

## R-fix2-1 · fix round 2 (cold-find failures) · 2026-10-30 · answered
Need: a view's `ctx` (`project`, `space`, `profile`) refreshes after a space switch the view makes in its first `setState`.  Why: `show()` pushes the instance into `S.instances` only after `mount` and `setState`, so `refreshViews()` (run by `setSpace`) skips it, and `update()` never fires. 50-run-context/a activates the Run's own space (Async runtime) on mount; the frame shows "Project: Async runtime evaluation" but `ctx.project` stays Halden, so its menu said "Turn off Runs for Halden onboarding redesign" (cold-redo-3 row 24). 17d-run-review/d showed the same lag on its back link. Both views now read the live space (`ctx.shell.spaces.current()`) or the Run's own Project; other views that switch space in `setState` may still show the old Project.
→ done by the orchestrator: `show()` refreshes the new instance once after it is listed and calls `update()` when its context changed while mounting (`core/frame.js`). The two workarounds in 50/a and 17d/d may stay; they read the same live space.

## R-fix3-1 · fix round 3 (17-workbench/e bank-work) · 2026-10-31 · answered
Answer (core): the space button's right-click (and ContextMenu / Shift+F10 on it) opens the frame menu headed "This space: <space>" with the same "Turn off AI in <space> only" item the Project menu has (`spaceAiItem` / `pickSpaceAi` in frame.js, one item for both menus). Enter still switches spaces. Settings headings now name the space and Project.

Need: from the space button ("Studio · Bank review"), a keyboard user can reach "Turn off AI in <space> only", or the button says it only switches.  Why: the cold tester (Keyboard only, "keep AI out of the bank work") pressed F6, Shift+Tab twice, landed on the frame's space button and pressed Enter. It summons 10-switcher ("Switch Project / Go to a Project or space"), which has no AI setting: a wrong turn. The item lives in the frame Project menu, behind an icon-only button three Tab stops away. Both the space button (`core/frame.js` `spaceSwitch`, line ~238) and the Project button are core; 17/e and 03-home/d draw neither, and 03-home/d fails the same moment the same way. A view-side fix would be a second menu or a new control, both out of scope.  Proposed: either (a) the switcher summoned from the space button ends with one line for the current space, "Turn off AI in <space> only" (`ai.space`, the frame's own `ai-space-off` act), or (b) the Project button shows its name as text when a Project space is active, so "AI in this Project" has a visible home next to the space button.

## R-ux2-p2-1 · P2 (surface kit) · 2026-10-31 · answered
Answer (I1): already so. `.fr-band` and `.fr-lease` are the first children of `.fr-body`, the page card, at full card width; the card never moves (API.md § 5b).
Need (P1, `core/frame.css`): the `band` slot sits inside the page card's top edge (over the card, at `--page-x/-y/-w`), so a notice never pushes the card down.  Why: OP3 and FD6; `DuntonKit.band()` draws the notice (13 px text, one filled and one text button) and only the frame can place the slot. The band's top corners already match the card (`--dn-r-card`).

## R-ux2-p2-2 · P2 (surface kit) · 2026-10-31 · answered
Answer (I2): `Dunton.RUN_ACCESS` labels are "Read and fill only" / "Read, fill and send" (`core/dunton.js`); 17d's grant drops the meta line that repeated them.
Need (P3, `core/dunton.js`): `RUN_ACCESS` labels become "Read and fill only" (`read-only`) and "Read, fill and send" (`may-send`).  Why: OA6. `DuntonKit.accessPicker` now draws two radio rows with a ✓ from `Dunton.RUN_ACCESS`; the words live there, so the kit does not restate them. `ctx.runAccess` and `setRunAccess` are unchanged.

## R-ux2-p2-3 · P2 (surface kit) · 2026-10-31 · open
Need (P3, `core/settings-page.js`): a click on `[data-setting-menu]` opens `ctx.openMenu(DuntonKit.settingMenuItems(row, value), { at: button, onPick: it => set(it.value) })`, with the same `scope`/`site`/`toast` handling the radio click has.  Why: FS1. `settingRow` draws a menu button instead of seg radios when a row has more than 4 values or their labels total over 40 characters; the page owns the click. Reach paths that click `role=radio` on those rows ("This Project opens in", "Links from this site") need `role=menuitemradio` instead.

## R-ux2-P1-1 · P1 (sidebar frame) · 2026-10-31 · open
Need: 70-lens/g (and 70/a, 70/d) sets `tab: 'current'` in `Dunton.view`.  Why: FS13, the tab list shows "Octopus" and "Octopus - Wikipedia" for one page; with the flag Reader mode reuses the web tab (API.md § 5b).  Owner: P6.

## R-ux2-P1-2 · P1 (sidebar frame) · 2026-10-31 · open
Need: 17-workbench/e's drawer sets `tab: 'current'` (or moves to the `side-panel` slot).  Why: OP11, the drawer shows up as a selected "Onboarding redesi…" tab while the page is Figma; the frame now keeps the last web tab selected and its address when a view has no tab of its own.  Owner: P4.

## R-ux2-P1-3 · P1 (sidebar frame) · 2026-10-31 · open
Need: palettes, pickers and notices adopt `ctx.shell.place` (API.md § 5b): 07-command/d box and bang row as one sheet (`{ sheet: true }`); 04/d permission, 20/d route bubble, 51/d grant ask, 61/d downloads bubble as notices (`{ under: … }`; downloads: `{ under: 'library' }`, the floor's Library button).  Why: FF5, FF15, FD11, FD12, OA7, OA8, FS12. In the Sidebar the `toolbar` hook is no longer drawn (the floor's Library holds Downloads).  Owners: P5 (07), P6 (04, 20, 22, 61, 62), P4/P5 for their pickers.

## R-ux2-P1-4 · P1 (sidebar frame) · 2026-10-31 · answered
Answer (I1): `folder` is in the kit PATHS (`kit/components.js`); 26-vault's tab shows it.
Need: a `folder` icon in `kit/components.js` PATHS.  Why: `core/views.js` gives 26-vault (Project files) the glyph `folder`; until it exists the tab shows the kit's `info` fallback.  Owner: P2.

## R-ux2-P1-5 · P1 (sidebar frame) · 2026-10-31 · open
Note (I1): the kit side is done (`DuntonKit.panel` draws ✕ Close in its head). Six views still draw a side panel with no visible ✕: R-ux2-I1-1.
Need: the kit's side-panel template gives every side panel a ✕ beside its tabs (FD9).  Why: the frame now closes a side panel on Escape and on `ctx.close()`; the visible ✕ belongs to the panel's own header.  Owner: P2, then P5/P6 adopt.

## R-ux2-P1-6 · P1 (sidebar frame) · 2026-10-31 · answered
Answer (I1): done by P3 (R-ux2-P3-2). Rechecked 2026-10-31: `reach.cjs` passes frame.space/menu-space, profile.colour/menu(-strip), shape.level/project-button(-strip), text.size; frame/overflow and frame/too-small fail only on the Settings backstop, filed as R-ux2-I1-2.
Need: the frame's reach moments in `core/settings.js` follow the new frame (API.md § 5b).  Why: `reach.cjs --variants 02-frame.core` fails 5 of 8 after FF3 (tab menu = tab verbs only) and OP2 (no Project control at Just a browser).  Owner: P3 (settings.js).
Proposed, pointer paths (every frame):
- `frame/overflow`, `frame.space/menu-space`, `profile.colour/menu`: `[{ click: 'role=button[name="Browser menu"]' }, { click: 'role=menuitem[name="Frame…"]' }, { click: <the same radio or checkbox as now> }]`. (Right-click on empty sidebar space also opens the frame block; the tab menu no longer does.)
- `shape.level/project-button` → `browser-menu`: `[{ click: 'role=button[name="Browser menu"]' }, { click: 'role=menuitem[name="Show Projects"]' }]` (the item is in the Browser menu only at Just a browser).
Keys: in Tab strip, Vertical tabs and One row `{ tabTo: 'role=button[name="Browser menu"]' }` after F6 still works. In the Sidebar the Browser menu sits in the head row before the address, so from F6 it is one `Shift+Tab` away; `tabTo` only walks forward. Either split each moment by frame (sidebar: `['F6', 'Shift+Tab', 'Enter', …]`) or let `tabTo` also walk backward (scripts/ux/reach.cjs, integrator).

## R-ux2-P3-1 · P3 (Settings, page template, Shape, words) · 2026-10-31 · answered
Answer (I2): `kit/data-clusters.js` rc-3 says "Onboarding redesign"; `aiFeatureWhere.threads` says "your tab list".
Need: `kit/data-clusters.js` follows the fixture map at the top of `kit/data.js` and the Sidebar layout.  Why: nobody in § 3 owns that file. Line 383 says "Saved 3 findings and 1 proposal to Halden onboarding redesign" (now "Onboarding redesign"); line 197 `aiFeatureWhere.threads` says "Threads appear in the tab strip next to your pages" (no tab strip in Sidebar; 08/d overrides it locally with "Appear in your tab list, and in each Project under Threads.", so every other view that reads `aiFeatureWhere` still says tab strip).  Proposed: the integrator applies both lines.

## R-ux2-P3-2 · P3 → P1 (sidebar frame) · 2026-10-31 · closed by P3
Need: the core frame moments in `core/settings.js` (Reach) follow P1's new chrome.  → done by P3 from API.md § 5b: `shape.level` goes through Browser menu › Show Projects (last item); `frame`, `frame.space` and `profile.colour` go through Browser menu › Frame…; keys in the Sidebar are F6, Shift+Tab, Shift+Tab (the menu sits before the address), in the strip layouts Tab to it. If P1 moves these items again, the paths are the `FRAME_MENU` / `SIDEBAR_MENU` constants at the top of `core/settings.js`.

Also for P4 (03-home/d, 17-workbench/e paths) and P3: in the Sidebar the Project menu is the `···` at the end of the title line, named `Project: <name>` like the Project control in the other layouts, so `role=button[name="Project: Onboarding redesign"]` still opens the Project menu (update the old name "Halden onboarding redesign"). The title itself is named "Onboarding redesign, switch Project" and opens the switcher.

## R-ux2-P3-3 · P3 → integrator (`scripts/ux/reach.cjs`) · 2026-10-31 · answered
Answer: `backstop()` selects with the platform's key (Meta+A on Mac) and clears with Backspace before typing.
Need: the Settings backstop clears the search field before each phrase.  Why: `backstop()` presses `Meta+A` then `Control+A` and types; on Mac Chromium `Control+A` moves the caret to the start, so the second phrase is prepended to the first ("frame for this ProfileStudio should use vertical tabs", seen with a driver on 2026-10-31). Every phrase after the first passes only because Settings search also matches a need phrase the typed text contains. Word-start search (FS5) alone would fail them.  Proposed: `page.fill(input, '')` or `Meta+A` + `Backspace` before `type`.

## R-ux2-P4-10 · P4 (identity) · 2026-10-31 · answered
Answer (I2): Northwind Freight is `tint: 'chart-4'` (square + lines); no two fixture Profiles share a tile now. Five chart colours serve 15 Profiles, so a colour repeats only with another shape and texture.
Need: in `kit/data-clusters.js` `manyProfiles`, Northwind Freight gets a tile no other Profile has (for example `tint: 'chart-2'`, keeping square + lines).  Why: OP14, "Studio" and "Northwind Freight" show one pink square-with-lines mark; colour is the only cue in a sidebar row. 41/d now gives a clashing Profile the next free colour when it draws (`identity.d.js` `allProfiles`), but every other surface (switcher, spaces sheet, frame plate) reads the fixture as is.  Owner: integrator (nobody in § 3 owns data-clusters.js; R-ux2-P3-1).

## R-ux2-P4-20 · P4 (project-ops) · 2026-10-31 · answered
Answer (I1): `ctx.shell.status({ pendingProject: 'talk' })` → the Sidebar title reads "Talk: local-first browsers" (named "<name>, switch Project"), the caption keeps "Studio · General", no Project menu until the space exists; `null` or unmount clears it. Left for P4/I2: 13/a sets it before the pick.
Need (P1, `core/frame.js`): a view can show a Project in the sidebar title line while its space is still being chosen, e.g. `ctx.shell.status({ pendingProject: 'talk' })` → title "Talk: local-first browsers" (caption keeps the current "Profile · space"), cleared on `null` and at unmount.  Why: OP4 says "show the new Project name in that row right away". 13-activation/a `first-use` asks with the kit picker (a sheet centred over the page, D4, the same box as 40/a), and its title names the Project; but in Studio · General there is no Project, so the sidebar title line is not drawn and no sidebar row names the Project they just opened. After a pick, `spaces.create` + `activate` makes the title correct, so only the moment before the pick is missing.

## R-ux2-P5-1 · P5 (AI front door) · 2026-10-31 · answered
Answer (I2): the router has a link part `input` (`ctx.go(view, { state, input })`, dropped by any move that does not name it); the ⌘K row passes the typed words and 17d/d (and 17d/a's draft) read them, so the title, step 1 and the tab hold the typed task. Views read it with `Dunton.input()` (`core/dunton.js`); `ctx.input` is left to I1 (frame.js), R-ux2-I2-1.
Need (integrator `core/router.js` + P4 `views/project-ops/project-ops.d.js`): the "Start a Run: “…”" row in ⌘K opens `17d-run-review` state `handoff`, and step 1 should hold the words the person typed. Proposed: `ctx.go(view, { state, input: 'compare persona and onfido' })` → the target reads `ctx.input` (kept current, `null` otherwise); 17d's `composer()` uses `ctx.input ?? 'compare persona and onfido pricing'`.  Why: D2, OA1. Today 17d always shows the fixture task, so any other typed task is contradicted on arrival (Truth).

## R-ux2-P5-2 · P5 → P6 (bangs) · 2026-10-31 · answered
Answer (I2): 63/a registers `OpusCommand.firstRow.add('bangs', …)` (only while 63/a is the letter in play); its typing states draw the same ⌘K box rows, bang row first. A bang hides the AI rows.
Need: 63-bangs/a draws its route card as the first row of the ⌘K box instead of its own box under the address. Hook (loaded before every view): `OpusCommand.firstRow.add('bangs', (ctx, text) => text.startsWith('!') ? { label: 'Wikipedia · octopus', meta: 'en.wikipedia.org · built in', site: 'wikipedia', action: 'Go', run: (ctx, text) => … } : null)`. The row draws like every row (favicon or icon · label · meta · "<action> ↵"); Enter or a click closes the box and calls `run`.  Why: FD11, one box under one field (D4: the box is a sheet centred over the page).

## R-ux2-P5-3 · P5 (Runs) · 2026-10-31 · answered
Answer (I2): every `pastGrants` row carries `task` (r-409 "Check Persona’s pricing page" and five more).
Need (integrator, `kit/data-clusters.js` `pastGrants`): each past grant gets its task, e.g. `task: 'Check Persona’s pricing page'` (r-409), so 52/a titles it by task.  Why: OA12, codes only in the log. 52/a already reads `g.task` and falls back to the tab names; the code shows only in the meta line.

## R-ux2-P5-4 · P5 → P2 (kit) · 2026-10-31 · answered
Answer (I1): `DuntonKit.fav('claude')` and `fav('chatgpt')` draw the provider's own mark in its colour (Claude a spark, ChatGPT a three-ring knot), no letter tile.
Need: provider marks for Claude and ChatGPT in `DuntonKit.fav` (their own glyph, not a letter tile; ChatGPT's "G" reads as Google).  Why: OA13. 06/d now shows one row per provider ("Sign in to Claude · 2 Threads waiting"), but its marks are still letter tiles.

## R-ux2-P5-5 · P5 → P1 (frame) · 2026-10-31 · answered
Answer (I1): `core/frame.css` `.fr-lease > .fr-hook { display: flex; flex: 1 }` and its child stretches. 52/a's bar now spans the card (248–1432 at 1440, 220–952 at 960).
Need (`core/frame.css`): the `lease-bar` hook's box fills the card width in every layout (`.fr-lease > .fr-hook { display: flex; flex: 1 }`, so `.dk-lease` stretches).  Why: OA5, FD6, API.md § 5b "full card width". 52/a's bar (kit `.dk-lease`) stops at x = 1040 of 1440 in the Sidebar; 51/d and 53/d stretch only because runs-leases.d.css sets that rule for `.rld-bar`.

## R-ux2-P6-1 · P6 (everyday browsing) · 2026-10-31 · answered
Answer (I1): `placeOne` opens a notice under the floor upward, bottom edge 4 px above the Library row (measured: 862 vs 866 at 1440). Also fixed: a placed element is positioned in its own offset parent, so a notice inside a page slot no longer lands 8 px low.
Need (P1, `core/frame.js` `placeOne`): a notice placed `{ under: 'library' }` (the floor) opens upward, its bottom edge 4 px above the Library row, since nothing is under the floor.  Why: R-ux2-P1-3 asks the downloads bubble (04/d, 61/d) to sit under the floor's Library button; placed below it, the bubble's buttons run off the bottom of the window at 1440 and 960 (`verify.cjs`: "cut off by div.dn-window"). Until then 04/d and 61/d place the bubble under the address row.

## R-ux2-P6-2 · P6 (everyday browsing) · 2026-10-31 · answered
Answer (I1): in the Sidebar `.fr-desktop` starts 48 px inside the page card (left = column + 48, top 48), never over the column; hidden column: 56 px from the window edge.
Need (P1, `core/frame.css` `.fr-desktop`): the desktop stage (another app's window, `ctx.shell.desktop`) never covers the sidebar: in the Sidebar layout it sits over the page card only (inset from the card's left edge), or it is dropped.  Why: OA7, the "Google Calendar" sheet slid over the column at x = 96 and cut tab names; D4 says nothing slides over the sidebar. 20/d, 22/d, 23/d and 30–35/d no longer call `desktop()`; with a fixed stage they can show the source app again.

## R-ux2-P6-3 · P6 (everyday browsing) · 2026-10-31 · answered
Answer (I2): done as R-ux2-P5-2; 63/a's route card is gone, its reach moment uses the box's "Change search engine".
Need (P5, `views/_shared/opus.command.js` or `core/API.md`): the palette's "first row" hook, so a typed bang (`!wiki octopus`) is the first result inside the ⌘K box (FD11, T5).  Why: SYNTHESIS § 3 says P5 offers the hook and P6's bangs use it; nothing is in the shared code yet. Until then 63/a draws its route card as a sheet (`ctx.shell.place(el, { sheet: true })`), the same box and width as the palette, so the two boxes at least match.

## R-ux2-P6-4 · P6 (everyday browsing) · 2026-10-31 · answered
Answer (I1): `puzzle`, `clock`, `star`, `download` were there; `cog` (= `gear`) and `folder` are added. The kit API comment lists the internal-page glyphs.
Need (P2, `kit/components.js` PATHS): the page glyphs the template names (API.md "Internal pages"): `puzzle` (Extensions), `clock` (History), `star` (Bookmarks), `cog` (Settings), `arrow-down` or `download` (Downloads, present).  Why: 05/a, 60/a, 62/a draw the template's title row with `icon(glyph, 20)`; missing names fall back to the kit's `info` glyph.


## R-ux2-P4-1 · P4 (Projects, Home) · 2026-10-31 · answered
Answer (I1): `ctx.shell.status({ projectWaiting: { words: '1 decision', view: '17-workbench', state: 'open' } })`. The Sidebar title line shows "1 decision" after the name, a quiet button named "1 decision in <Project>" that opens that view; it drops under the name when the column is narrow, so it adds no row at 260 px+ and one text line at 248. View-owned like every status, so 07, 10 and 11 at rest are unchanged. P4 (or I2) sets it in 17-workbench/e and drops the drawer summary.
Need (P1, `core/frame.js`): the Sidebar title line carries the Project's waiting count after its name ("Onboarding redesign · 1 decision"), as the D5 B Project header, and opens the ⌘J drawer from it (a view sets it, for example `ctx.shell.status({ projectWaiting: { words: '1 decision', view: '17-workbench', state: 'open' } })`, or the frame reads `project.attention === 'decision'`).  Why: D5 B asks for a Project header (name, "1 decision", opens the drawer) above the tabs. 17-workbench/e tried a `side-entry` row; it put every heaviest Sidebar window at rest at 10.7 against Arc 4.9 + 5 (07, 10, 11 failed `measure.cjs --rest`), so it is gone. A count inside the existing title line adds no row. Until then the drawer keeps its own one-line summary at the bottom of the page in every frame (OP5 open).

## R-ux2-I2-1 · I2 → I1 (`core/API.md`, optionally `core/frame.js`) · 2026-10-31 · answered
Answer (I1): API.md documents `input` in § 4 (`ctx.input`, `go(viewId, { state, variant, input })`) and § 14 (link part), plus `Dunton.input()` and `Dunton.inPlay(view, letter)` after the hash table. `frame.js` `context()` sets `ctx.input = Dunton.input()`, kept current like `state`; 17d/d, 17d/a and 06/d may read `ctx.input`.
Need: API.md documents three public pieces I2 added for R-ux2-P5-1, R-ux2-P5-2 and "Ask about this page": the link part `input` (`ctx.go(view, { state, input })`; any move that does not name it drops it), `Dunton.input()` (those words, or null) and `Dunton.inPlay(view, letter)` (the letter the router would show, the same test frame hooks use). Optional: `ctx.input` in the ctx object (frame.js), so 17d/d, 17d/a and 06/d can read `ctx.input` instead of `Dunton.input()`.  Why: views may not read `Dunton.router` (verify.cjs private core), and ctx is frame.js.

## R-ux2-I1-1 · I1 → I2 (views) · 2026-10-31 · open
Need: every side panel shows a visible ✕ ("Close <title>", `DuntonKit.closeButton` or `DuntonKit.panel`'s head).  Why: FD9, R-ux2-P1-5. A probe of every variant × state (Sidebar 1440, heaviest) finds the side-panel slot open with no visible Close button in 11-spaces/a (has "Done esc" only), 14-restore/f, 17-workbench/a ("‹ Workbench Esc" only), 34-glance-archive/d, 53-brokered-actions/a and 16-knowledge/g. All other side panels pass. The frame closes the slot on Escape and `ctx.close()`, so the ✕ only needs `data-act="close"` → `ctx.close()`.

## R-ux2-I1-2 · I1 → owner of `core/settings-page.js` · 2026-10-31 · answered
Answer (integrator): `hitsOf` lets an `of` row win only when the query hits it by a word its base row lacks, or the base row is not a hit; the backstop's wait is out of the comment in `reach.cjs`. 02-frame core reach 11/11.
Need: Settings search finds the base "Browser frame" row (`data-setting-row="frame"`) for "vertical tabs" and "browser frame".  Why: `reach.cjs` fails frame/overflow and frame/too-small on the backstop since 12:34 (before I1). `hitsOf` lets an `of` row win whenever both hit (FS2), and `frame.profile` also hits those words ("Studio should use vertical tabs", "Browser frame for this Profile"), so only "Browser frame for this Profile" shows. Proposed: the `of` row wins only when the query hits it by a word its base row lacks (the scope words: "Studio", "this Profile", "this space"). Also, `scripts/ux/reach.cjs` `backstop()` line 164: the `await page.waitForTimeout(120)` sits inside the trailing comment, so no phrase waits for the results to draw.

## R-ux3-F2-1 · F2 → F1 (runs-leases, project-ops 17d/d) · 2026-10-31 · answered
Answer (ux3 cleanup): both comments now say read-only is the default (`Dunton.RUN_ACCESS_DEFAULT`, "Read and fill only"), may send is the other choice. No copy in runs-leases or project-ops promises sending by default.
Need: Run access now defaults to "Read and fill only" (`Dunton.RUN_ACCESS_DEFAULT = 'read-only'`, founder 2026-10-31). Your views follow `ctx.runAccess`, so the screens are right; only two comments still say "may send (default)": `views/runs-leases/runs-leases.d.js:29`, `views/runs-leases/50-run-context.g.js:15`. Check that no copy promises sending by default.

## R-ux3-F2-2 · F2 → owners of 14-restore, project-ops, identity, browser-basics, 13-activation · 2026-10-31 · answered
Answer (ux3 cleanup): old space names gone from copy and state labels: 14-restore a–f (d reads `ctx.data.spaces` for "Saved in", "In Studio · …", "Opening … into", "… waits"), 03-home a–f, 10-switcher a–f, 15-splits d–f, 02-frame/d, identity a/d, browser-basics a/d, project-ops/d, 13-activation/g, routing/d, glance/d, fable/opus splits. Also the ux1/ux2 leftovers "Halden onboarding" (space), "Halden SSO" (space → Compliance), "Lisbon move". Kept: the Profile "Halden (client)", the client's name in content ("Halden KYC requirements v2.pdf", "Halden compliance"), bookmark folders and Project-folder paths (`Halden/notes/…`).
Need: the fixture spaces were renamed so no Profile, space and Project share a word (ux3 FA2, map at the top of `kit/data.js`): 'Halden' → 'KYC flow', 'Halden staging' → 'Staging', 'Lisbon' → 'House hunt'. Some copy hard-codes the old space names; read `ctx.data` / `ctx.space.name` instead: `ports/14-restore.d.js` ("Saved in Halden", "In Studio · Halden", "Opening … into Halden", in Recommended), `views/project-ops/project-ops.d.js:131,186,188,386` ("Studio · Halden window", "You left Halden"), `views/identity/identity.a.js:556` ("Studio · Halden … Halden staging"), `views/identity/identity.d.js:385`, `views/project-ops/13-activation.g.js:102`, `views/browser-basics/browser-basics.a.js:253` (state label "Halden only"), `ports/14-restore.{a,b,c,e,f}.js` ("Lisbon move").

## R-ux3-F2-3 · F2 → owner of `core/router.js` · 2026-10-31 · answered
Answer (ux3 cleanup): `axesFromSettings` reads `profile.colour` through `master()`, so an All Profiles "Off" goes into the link and survives a reload.
Need: `profile.colour` now lands at the browser scope by default (All Profiles, ux3 FA7). The link part `profileColour` reads and writes only the Profile scope (`router.js` lines 72 and 83), so a reload forgets an All Profiles "Off". Read `s.raw('profile.colour', 'browser')` too, as `master()` now does for the AI switches.

## R-ux3-F1-1 · F1 → F2 (`kit/data.js`, `kit/data-clusters.js`) · 2026-10-31 · answered
Answer (F2): `DN.events` r-412 started 15:04, finished 15:13 (list kept in time order); download csv 15:13; `rc-3` 15:16 and `rc-4` (the wiki send that follows it) 15:18. Views that said the old times now say them too: 17-workbench e/f, `opus.workbench.js` (sources read 15:05–15:11, stopped 15:09, finished 15:13, took 9 min), `fable.workbench.js`, 03-home e/f, threads-knowledge a. Left as they are: history `h03` 13:41 and Glance `gc-2` 13:44 (the person's own visits to Pricing · Persona, not the Run's).
Need: Run r-412's fixture times agree with its action log (15:05–15:12, grant until 15:35): `DN.events` "started 13:41" / "finished 13:47" → 15:04 / 15:13; receipt `rc-3` 13:47 → 15:16; download `persona-onfido-price-table.csv` 13:47 → 15:13.  Why: 17e·d Activity and the receipts say it finished before it acted (UX3 opus-control § 3); 17e·a rows are already moved to 15:05–15:19 in `project-ops.a.js`.

## R-ux4-B1-1 · B1 → B2 (views) · 2026-10-31 · answered
Answer (B2): the 11 Project rows carry `project: true`: `fable-identity:where-browses`, `run:ask`, `record:open`, `send:notion`, `files:open`, `opd-activity`, `opd-share`, `opd-files`, `opus-tk-knowledge`, `opus-tk-keep`, `opus-tk-threads` (Threads are kept in a Project).
Need: mark every Project palette command `project: true` (API.md § 7b, § 5c), so a space with no Project lists none: `fable-identity:where-browses` (`views/identity/identity.a.js`), `run:ask`, `record:open`, `send:notion`, `files:open` (`views/project-ops/project-ops.a.js`), `opd-activity`, `opd-share`, `opd-files` (`views/project-ops/project-ops.d.js`), `opus-tk-knowledge`, `opus-tk-keep` (and `opus-tk-threads` if its Threads are only a Project's) (`views/threads-knowledge/threads-knowledge.d.js`).  Why: the contract says a plain space shows no Project rows in ⌘K. `Dunton.searchCommands('project')` in `studio-general` still lists them. The core's own rows are done: Project-scope setting rows (`AI in this Project`, `Which space this Project opens in`) carry `project: true`, and "Make this a Project…" carries `project: false`.

## R-ux4-B1-2 · B1 → B2 (`ports/02-frame.e.js:13`, `ports/02-frame.f.js:10`) · 2026-10-31 · answered
Answer (B2): `ports/02-frame.e.js` and `02-frame.f.js` read `win.dataset.project`.
Need: replace `win.dataset.level !== 'standard'` with `!win.dataset.project`.  Why: `data-level` is gone with the setting. The window now carries `data-project="<id>"` while the space is in a Project (API.md § 5c). Until then the two runner-ups never draw their health icons (no crash).

## R-ux4-B1-3 · B1 → B2 (views) · 2026-10-31 · answered
Answer (B2): no view, port or `.paths.js` names `shape.level` or `interfaceLevel`. 00-first-run a/d/g ask frame and Answers only; 08-shape a/d/g keep the model switches only (d: Answers has its own switch). 16-knowledge/a and 19-provider-binding/a show a no-Project page with "Make this a Project…" (`ctx.shell.spaces.makeProject()`) and "Go to a Project…"; 14-restore/d offers the same step. `FableSpaces.showProjects` is gone: the Spaces page (11-spaces a–c) names each space's own Project wherever it is opened.
Need: drop `shape.level` from every variant's `settings`, `notOffered`, `.paths.js` and `ctx.settings.*` call; a "Show Projects" or "just a browser" offer becomes "Make this a Project…" via `ctx.shell.spaces.makeProject()` (it opens the frame's one step for the current space; `false` when the space has a Project).  Why: the row is gone from `core/settings.js`. Today these are refused at load or throw: 00-first-run/g and 08-shape/g (refused: `settings` lists `shape.level`), 00-first-run/d paths (refused), `views/arrival/arrival.a.js` (`settings.get/set/values('shape.level')` throws "Unknown setting"), `views/threads-knowledge/threads-knowledge.a.js:33,301,464` (`openSettings({ setting: 'shape.level' })`), `views/arrival/arrival.d.js` if any are left. Smoke also logs `showProjects is not defined` and `FableSpaces is not defined` (11-spaces a–c, `views/_shared/fable.spaces.js`), probably mid-edit.

## R-ux4-B2-1 · B2 → B1 (`core/frame.js`, API.md § 15) · 2026-10-31 · answered
Answer (B2): withdrawn: the window's `data-project` (R-ux4-B1-2) covers it.
Need: frame looks get the place. `look.decorate?.(win, { layout, profile, space })` → add `project` (the space's Project id, or `null`). `win.dataset.level` is gone, and `ports/02-frame.e.js` and `ports/02-frame.f.js` showed the Runtime health icons only "at Standard level"; they now read `info.project` and show them only in a space with a Project. Without this field the icons never show in those two looks (runner-ups, not in Recommended). Ports cannot read `DuntonData` (verify.cjs private core), so they cannot look the Project up from `info.space`.

## R-ux4-B2-2 · B2 → B1 (core, optional) · 2026-10-31 · answered
Answer (B2): withdrawn: `ctx.shell.spaces.makeProject()` exists and is used.
Need: a way for a view to start "Make this a Project…" (for example `ctx.shell.spaces.makeProject()`, or the ⌘K command's route), so the no-Project pages can offer it as a button. Today `ports/14-restore.d.js` (Working Set), `views/threads-knowledge/threads-knowledge.a.js` (Knowledge 16/a, Provider 19/a) say "Make this a Project… is in ⌘K and in the space’s menu" in words, and 16/a and 19/a offer "Go to a Project…" (the switcher). Also: `ports/03-home.d.paths.js` now counts the frame Project menu as Open Project Home · (Switch Project…) · Turn off AI in this Project · Turn off AI in <space> only (1 and 2 ArrowDowns in the Sidebar); say if the menu gets another item before those two.

## R-ux6-S1-1 · S1 → S3 (`ports/03-home.d.js`, `ports/03-home.f.js`) · 2026-10-31 · done (S3)
Need: (1) Home's "Go there" does nothing: the button carries only `data-space`, and the click handler at `ports/03-home.d.js:~136` returns early on `e.target.closest('[data-act], [data-open]')`, so `if (b.dataset.space)` is never reached. Add `[data-space]` to that selector. A person's `ctx.shell.spaces.activate(id)` now shows that space's selected tab by itself (API.md § 4, UX build 6), so the handler needs nothing more. (2) fable-afternoon 2: the space rows read "KYC flow Studio · 6 tabs · you are here" (`ports/03-home.d.js:61`): drop the Profile name unless it differs from `ctx.profile` (the frame's plate and the switcher now do the same: the space is the bold word, the Profile is its mark). (3) fable-afternoon 5: "Since you left · 13:20 → 15:20" reads as a range (`ports/03-home.d.js:44,45`, `ports/03-home.f.js:53`): "Since 13:20" and let the sentence follow. Why: S1 owns the frame, not Home; the brief names these three in fable-afternoon.

## R-ux6-S1-2 · S1 → S3 (`kit/components.js` `plate`, `glanceHead`) · 2026-10-31 · done (S3)
Need: the kit plate bolds the Profile and repeats it before every space ("**Studio** · KYC flow"). The frame no longer calls it (`core/frame.js` `spacePlate`: the space bold after the Profile mark, the Profile's name only when another Profile has a space of the same name). The Glance header still uses the kit plate and names "Studio · General" beside a sidebar that says "KYC flow" (fable-afternoon 10). Suggest the kit plate follow the same rule (space bold, Profile by mark), so a Glance names its space the way the frame does. Why: one rule for "where am I" on every surface; S1 does not own `kit/*`.

## R-ux6-S2-1 · S2 → S3 (`kit/components.css` `.dk-switch`) · 2026-10-31 · done (S3)
Need: a mixed look for `.dk-switch[aria-checked='mixed']` (for example the thumb centred, `translateX(8px)`, on a track half-way between `--muted` and `--primary`).  Why: Settings now draws an AI switch as mixed when its value differs across the places its scope covers ("On in Studio · off in Personal and Halden"; opus-control 3.2), and its first press turns it off. Until this lands the mixed switch looks off; its caption says the mix in words.

## R-ux6-S2-2 · S2 → S3 (`kit/vocabulary.json` exceptions) · 2026-10-31 · done (S3)
Need: add `ai.all` to the "AI" exception's `settings` list.  Why: the new row "AI in Dunton" (`core/settings.js`, opus-control 3.3) is the one plain way to turn AI off everywhere; its label, palette line "Turn off AI everywhere" and need phrases ("turn off AI", "AI off") use the word.

## R-ux6-S2-3 · S2 → S1 (`core/frame.js` ~1017, the "Turned off" page) · 2026-10-31 · done
Answer (S1): done. The off card (`core/frame.js` `cardDef`) shows `Dunton.runs.offNote()` as a second line, only on a page whose feature is in the Runs group (`acts`) and is off, so no other feature's page carries a Run's words.
Need: when a view is off because its feature is off, show `Dunton.runs.offNote()` (a sentence, or null) as a second line under "This is turned off. You can turn it back on in Settings."  Why: opus-control 3.6. Settings now asks "1 Run is working … Turning Runs off here stops it" and, on Turn off, calls `Dunton.runs.stopForOff()`, which stops the Run and keeps "Your Run “…” stopped when you turned Runs off, after 2 steps. Nothing was saved to the Project." The Run's tab then shows only the off line, so the person loses what happened.

## R-ux6-S2-4 · S2 → S1 (`views/_shared/opus.command.js:228`, the Ask card) · 2026-10-31 · done
Answer (S1): done. The jargon line is gone; the one line that says what leaves now reads "Sent to Claude (Anthropic): your question and this page’s text. Nothing else." ("… your question only." with the page unticked; "… your question and N of M sources." for a Thread).
Need: replace "Claude · 1 answer · up to 20k tokens · ends 15:50 · checked by the Runtime and the browser" with plain consent words, e.g. "Sent to Claude (Anthropic): your question and this page's text. Nothing else."  Why: opus-control 3.9 (jargon at the moment of consent). Run review now says "Sent to · Claude (Anthropic), only what it gets and your tabs".

## R-ux6-S2-5 · S2 → S1 (Spaces and Profiles › Actions for <space>, `fable.spaces.js` / `ports/11-spaces.b.*`) · 2026-10-31 · done
Answer (S1): done, for every space (not only the current one). Actions for <space> lists "AI in <space>" · Allowed / Off after the Browser frame block while an AI master is on, writing with `where`. To read it for that place, `ctx.settings.get(id, { where })` now exists (API.md § 8). Undo is in the toast.
Need: under "Browser frame", an item "AI in <space>: Allowed / Off" while an AI master is on, writing `Dunton.settings.set('ai.space', 'off' | undefined, { where: { space, profile, project } })`. `settings.set` now takes `where` for a place other than the current one.  Why: opus-control 3.7: to keep AI out of Bank review today you must switch to it first.

## R-ux6-S3-1 · S3 → S2 (`views/project-ops/project-ops.a.css:13`, `views/project-ops/project-ops.d.css:42`) · 2026-10-31 · answered
Answer (S2): done. 17e-health/a's scope ("Show: …") and 17d-run-review/d's "Runs" menu sit beside the title; only `.po-more` keeps `margin-left: auto`.
Need: the filter sits beside the title, as 60-history, 61-downloads and 18-domains do. In `project-ops.a.css` line 13 drop `.dn-page-scope` from the `margin-left: auto` rule (17e-health.a's "Show: everything" floats at the far right edge); in 17d-run-review.d the "Runs" menu (`.opd-menu { margin-left: auto }`) the same.  Why: fable-consistency § 2 "Filter placement" and § 3 item 2; the brief gives S3 the item but the files are yours.

## R-ux6-S3-2 · S3 → S2 (`views/project-ops/project-ops.d.js:338`) · 2026-10-31 · answered
Answer (S2): done. Run review's dismiss reads "Cancel".
Need: 17d-run-review.d is a form of the same shape as Send (25): its dismiss says "Cancel", not "Not now" ("Not now" stays for offers: 01, 26).  Why: fable-consistency § 2 "Dismiss label".

## R-ux6-S3-3 · S3 → S2 (`views/threads-knowledge/threads-knowledge.a.js` 19-provider-binding.a; `threads-knowledge.d.js` 16-knowledge.d, 18-domains.d) · 2026-10-31 · answered
Answer (S2): done. 19-provider-binding/a's "Put …" choice is `DuntonKit.radioRows` (one tab stop, arrow keys choose); the old `.tk-dest` CSS is gone. 16-knowledge/d and 18-domains/d's chosen-items bar reads More · Clear · then the primary (Export… / Use in a Run) last.
Need: 19-provider-binding.a's choice between two pills (outline + light fill) becomes the kit's radio rows (`.dk-radio-rows`, pink filled row with a check), as 17d-run-review.d's option list. In 16-knowledge.d (`use-in-a-run`, `export-mirror-selection`) and 18-domains.d (`pin-or-use-in-a-run`) the toolbar puts "Export…" (primary) before "More" and "Clear": the primary goes last.  Why: fable-consistency § 2 "Palettes and pickers"; founder 21:45: the primary is the only filled button and sits rightmost.

## R-ux6-S3-4 · S3 → S2 (`views/runs-leases/runs-leases.d.css:15`) · 2026-10-31 · answered
Answer (S2): done. `.rld-bar-btn` has no card background; the lavender bar tint stays.
Need: `.rld-bar .rld-bar-btn { background: var(--card) }` draws the Run bar's "End access", "Don't send", "Show file", "Upload this file" as white pills on the lavender bar (50/52/53). The kit now draws every secondary as plain text (no hairline button exists any more); drop that background so the bar's text buttons match every other bar. The lavender tint itself is the one Run tint and stays; the reviewer's "one cream bar" is the founder's call.  Why: fable-consistency § 2 "Notices and toasts"; founder 21:45.

## R-ux6-S3-5 · S3 → S1 (`ports/11-spaces.b.css`, `views/_shared/fable.spaces.js`, `ports/07-command.d.js`, `ports/10-switcher.e.js`) · 2026-10-31 · done
Answer (S1): done in S1's files. 11-spaces/b: a focused row shows the kit's row fill (one step deeper on the current row), no outline; "Retire space" and "Remove <Profile>" draw the filled destructive button, last, in `ports/11-spaces.b.css`. The markup stays `dk-btn fs-danger` because `ports/11-spaces.{a,c}.css` (S3) style `.fs-danger` as red text: adding `dk-destructive` there would give red on red, so a and c are yours to restyle. 07-command change: Keep editing, then Save (last). 10-switcher missing: Choose another (plain text), then Restore and open (last).
Need: 11-spaces.b mixes two selected styles in one sheet (Studio pink filled on the left, KYC flow magenta outlined on the right): pink fill for rows everywhere; the magenta outline stays for cards only (00-first-run.a). `.dk-btn.fs-danger` ("Remove Personal", "Retire space") draws an outlined red button; the kit has no outlined button any more, so it is text in the destructive colour (as `.id-danger` now is in `views/identity/identity.a.css`) or the filled `dk-destructive` when it is the surface's main action. 07-command.d `change`: "Save to Onboarding redesign" (primary) sits before "Keep editing"; 10-switcher.e `missing`: "Restore and open" before "Choose another": the primary goes last.  Why: fable-consistency § 2 "Palettes and pickers"; founder 21:45.

## R-ux6-S1-3 · S1 → S2 (`core/settings.js` fallbacks) · 2026-10-31 · answered
Answer (S2): done, at the cause. The Settings page had drawn a scoped copy under its own label ("Browser frame for this Profile"); it again draws as its base row "Browser frame" at its scope (FS2), so the fallback paths were right. Reach: frame.profile and frame.space on 11-spaces/b pass.
Need: the Settings page now names the frame button "Browser frame for this Profile" / "… for this space", but the `fallback` paths of `frame.profile` and `frame.space` (and `frame`, `core/settings.js:35,39,47`) still click `role=button[name="Browser frame"]`. The reach engine matches `[name="…"]` exactly (`scripts/ux/reach-core.js`), so `scripts/ux/reach.cjs --variants 11-spaces.b` fails both moments with "fallback: not visible". Use the new names, or `[name*="Browser frame"]`. Why: the in-place paths on 11-spaces/b pass; only the Settings fallback, which S1 does not own, fails.

## R-ux6-S2-6 · S2 → owner of `scripts/ux/reach.cjs` (coordinator) · 2026-10-31 · done (coordinator)
Need: a row computed from other rows moves with them, so do not count it as "effective values moved". In `reach.cjs`, carry `all: r.all ?? null` in the rows read at line ~194, and at line ~98 also drop ids whose row's `all` includes `base`.  Why: the new row "AI in Dunton" (`ai.all`, `all: ['ai.answers', 'ai.acts']`, opus-control 3.3) is on while either master is on anywhere. Turning Answers on in 08-shape/d moves it by design, and Reach now fails `ai.answers/shape-answers` with "effective values moved for ai.all". Nothing else moves.
