# Astra — Bloat, context findability, and one unified prototype

2026-10-27 · Independent, read-only advice

Dunton should measure **visible burden and successful discovery together**. A quieter screen is an improvement only when people can still find the right action, understand its scope, and reverse it.

Keep the four frame choices and both New View behaviors. Reconsider the full-window switcher, the lanes overview, duplicate navigation on Home, and automatic shrinking in splits. Build the shared frame and working settings paths before adding the remaining views.

This review used the repository contracts, round-one notes, and prototype source. No other adviser’s consult or synthesis was read. No files were changed. Geometry and counts below are source-derived; complete rendered scores and participant ratings have **not** been collected.

## A. The bloat unit

### Definition

**Bloat point, BP:** a point on a 0–100 scale describing how much the interface competes with the thing the person came to do.

This is a versioned design instrument, not an established psychological unit. Keep its raw measurements visible. “24 BP” without the contributing facts is insufficient.

### Deterministic measurement

Use the same fixture, browser version, locally bundled fonts, clock, scroll positions, and viewport for comparisons. Required viewports are **1440×900, 1280×800, and 960×700 CSS pixels**. Test comfortable and compact density; Cream, Ink, and Paper.

Measure the frame separately, the active surface separately, and the assembled window. The assembled score is recalculated from the actual DOM, never obtained by adding or averaging surface scores.

Use `r(x,a,b) = min(1,max(0,(x-a)/(b-a)))`.

| Part | Raw measurement and contribution to DOM score `M` | Weight | Why it relates to feeling |
| --- | --- | ---: | --- |
| Interface territory | `a = unionArea(visible UI regions) / viewportArea`; `24 × r(a,.08,.38)` | 24 | Persistent furniture reduces the sense of room; a summoned surface displaces the current task. |
| Visible controls | `C = visible interactive targets`, including disabled controls; `18 × r(C,10,40)` | 18 | Each target asks whether it matters now, even when the person never clicks it. |
| Reading burden | `W = visible UI words`; `10 × r(W,40,240)` | 10 | Explanations, labels, dates, and metadata impose scanning before action. |
| Simultaneous alternatives | `Q = largest visible set of alternatives for one decision`; `14 × r(Q,5,17)` | 14 | A person choosing a destination pays for competing destinations, not the number of enclosing cards. |
| Accent competition | `K = distinct visible nonneutral colour families`; `8 × r(K,1,5)` | 8 | Several emphatic colours compete for priority. Five available brand colours need not appear simultaneously. |
| Small text | `t = visible UI characters below 12px / all visible UI characters`; `10 × r(t,0,.25)` | 10 | Small metadata makes a screen look intricate and demands closer inspection. |
| Nested enclosures | `n = visible UI characters inside two or more visual containers / all visible UI characters`; `8 × r(n,0,.50)` | 8 | Repeated borders, fills, and shadows fragment one task into many apparent objects. |
| Standing signals | `I = visible persistent or task-active status indicators`; `8 × r(I,0,6)` | 8 | Counters, badges, health signals, and repeated activity markers create continuing monitoring work. |

`M` is the sum of these eight contributions, rounded to one decimal. Preserve unclamped raw values: 70 controls must remain visibly worse than 40 even though that component has saturated.

The DOM contract makes these measurements reproducible:

- Product UI uses real DOM text and controls. No canvas controls, closed shadow roots, or essential text in pseudo-elements.
- Visibility means intersecting the viewport and clipping ancestors, excluding `display:none`, hidden visibility, zero opacity, and coverage by registered opaque layers. `aria-hidden` alone does not make visible clutter disappear.
- Region rectangles use a fixed 4px grid for union area, with the same origin and rounding in every run.
- Frame regions include all chrome. Dedicated-page regions include navigation, toolbars, help, and status; the task canvas is excluded **from territory only**. Floating overlays, panels, and dialogs contribute their whole outer rectangle, including whitespace. Scrims are excluded.
- Host-owned web pages and source/document excerpts are excluded from UI word counts. Result titles, Project objectives, scope labels, explanatory prose, and dates remain counted. Authors cannot exempt their own text.
- Count words with a fixed Unicode tokenizer, not browser-dependent word segmentation: `/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu`.
- `data-choice-set` identifies a semantic decision, such as choosing a space. Dividing nine destinations into three visual shelves does not turn nine choices into three.
- The token registry maps theme-specific shades into colour families. Count families actually painted in visible foregrounds, backgrounds, borders, and icons. Exclude external favicons and constant OS window controls. Greyscale is a separate check and cannot improve the colour score.
- A visual container has an enclosing border, contrasting fill, or shadow. Structural `<div>` nesting does not count; ordinary input borders do not count as another card.
- Indicators declare `persistent`, `task-active`, or `transient` lifetime. Freeze transient states for their own checkpoint. Plain Profile, space, and origin labels are orientation, not status badges.
- Effective text size includes cumulative content transforms and CSS zoom. A 14px page scaled to 80% contains 11.2px text. Decorative thumbnails are exempt; live reading content is not.

These hooks belong to the shared kit and reviewed registry. A variant supplies selectors and rendered state; it cannot supply its own score or exclusions.

### Initial budgets

These are proposed version-one budgets. Calibrate them against reference fixtures and reviewer judgments before freezing them; do not adjust them to rescue a favored variant.

| Surface | Green | Amber | Red |
| --- | ---: | ---: | ---: |
| Frame at rest | 0–12 | >12–20 | >20 |
| Dedicated page | 0–25 | >25–40 | >40 |
| Overlay or palette | 0–20 | >20–30 | >30 |
| Dialog | 0–22 | >22–32 | >32 |
| Panel | 0–22 | >22–35 | >35 |
| Assembled window | 0–32 | >32–45 | >45 |

A required lease indicator remains visible even if it raises the score. Reduce duplicate signals and decoration before reducing facts needed for consent.

**Calibration:** create two explicit browser-like DOM reference fixtures at 1440×900:

| Reference fixture | Published assumptions | Expected `M` |
| --- | --- | ---: |
| Calm two-row, Chrome-like frame | 96px chrome, 16 controls, eight tab choices, ≤40 words, one accent, no tiny text/nested cards/status badges | 9.2 |
| Calm compact, Safari-like frame | 76px chrome, 14 controls, eight tab choices; otherwise identical | 6.3 |

These are specified reference fixtures, **not measurements of native Chrome or Safari**. Native browser chrome is not available as ordinary page DOM. Later, compare fixture screenshots with named browser versions and retain the reference conditions.

### The felt measurement

Fable and Astra use the same fixture and task without seeing each other’s ratings.

1. Observe the resting screen for five seconds.
2. Complete one realistic task and its recovery path.
3. Rate the experience and identify the exact competing element or moment.
4. Repeat under the four persona constraints: Chrome newcomer, Arc power user, older laptop user, and keyboard/screen-reader use.
5. Discuss differences only afterward. A disagreement of two scale points requires another independent review.

| Rating | Anchor | Converted burden |
| --- | --- | ---: |
| 1 | The work and next action are immediately apparent; nothing asks for unnecessary attention. | 0 |
| 2 | Some secondary material is visible, but the task remains obvious and uninterrupted. | 10 |
| 3 | Competing elements cause searching, re-reading, or uncertainty about the next action. | 30 |
| 4 | Repeated searching or opening/closing surfaces is necessary to proceed. | 60 |
| 5 | The person loses the task, scope, or confidence and needs help. | 100 |

For each persona, take the median independent rating; use the worst persona’s converted value as `F`. Report the range as well.

**Combined score: `BP = max(M,F)`.** A calm appearance cannot compensate for a burdensome experience.

“Slight confusion = refused” is a separate gate: a wrong first action, mistaken scope, or need for a hint fails. Ordinary reading time, slower motor movement, and screen-reader speech time are not confusion.

Adviser persona reviews are forecasts. Calling discoverability proven requires a fresh person’s first attempt, including actual keyboard and screen-reader use.

### Recording and merge rules

Store measurement evidence under `.work/browser-redesign/unified/evidence/`; keep the work item and link in `TRACKER.md`. This is measurement history, not another work tracker.

Each ledger entry contains:

```json
{
  "revision":"git-sha-or-diff-digest", "metricVersion":"bp-1",
  "view":"51", "variant":"astra", "state":"requested",
  "fixture":"lease-request-v1", "combinationHash":"...", "viewport":[1280,800],
  "raw":{"a":0.21,"C":18,"W":112,"Q":4,"K":2,"t":0,"n":0,"I":1},
  "M":22.7, "felt":null, "BP":null,
  "findability":{"passed":0,"required":2,"reviewed":false},
  "previousRevision":"...", "delta":null, "evidence":[]
}
```

The example illustrates format, not a measured result. An absent rating is `null`, never zero.

Record after **every UI change**, including copy, tokens, conditional visibility, shortcuts, and responsive rules. Rerun affected states and shared-frame reference cases. Shared kit changes invalidate all affected modules. Retain empty, typical, overflow, failure, and recovery checkpoints.

Block a merge into the selected design when:

- Any required surface is red, any first-time confusion occurs, or any required setting path fails.
- Product body or primary labels fall below 13px; metadata falls below 12px; or product scaling makes live content unreadable.
- Identity, grants, external-write approval, keyboard access, focus return, or recovery fails.
- `M` rises by more than two points against either the previous accepted version or the fixed round baseline without a reviewed explanation and successful task evidence.
- A saturated component’s raw burden grows without review, even if the total stays unchanged.
- Required evidence is missing or stale.

New defaults must be green. An existing amber design may remain during comparison, but cannot silently become the final recommendation. Necessary consent content is not an excuse to hide its facts.

## B. Finding the right setting at the right time

### Inventory and verification

The inventory records **setting × moment**, not one row per settings page. One setting may need several entry points.

Required fields:

```text
settingId; userLabel; acceptedSearchPhrases; authorityScope
moment(view, state, symptom, task, initialFocus)
contextEntry; editableControl; pointerPath; keyboardPath
expectedEffectiveValue; inheritedFrom; affectedScope
changeAssertion; undoPath; fallbackPath; evidenceRevision
```

Count navigation actions **to reach the editable control** separately from changing and applying its value. A toast saying “opens settings” is an unreachable path.

| Measure | Target | Verification |
| --- | --- | --- |
| Distance | ≤2 contextual activations; ≤3 through fallback settings | Execute visible controls and count actions. Report physical key presses separately. |
| In-context offer | A named entry at the relevant symptom or task | Assert visible entry, correct scope, and enabled state. |
| Plain label | Matches the person’s words and accepted search phrases | Assert rendered/accessibility labels and search results; reviewer confirms meaning. |
| Cold discovery | Correct first route without hints or prior prototype knowledge | Fresh task attempt; code cannot establish this. |
| Reversibility | Cancel preserves prior value; presentation changes undo in one action | Change, inspect affected/unaffected scopes, reverse, verify value and focus. |
| Inheritance clarity | Effective value and source shown together | Assert “Vertical tabs · Same as Studio,” not merely a selected radio. |
| Keyboard reach | Complete path without pointer, hidden focus jumps, or traps | Exercise Tab, arrows, Enter, Escape; target ≤8 Tab stops to the contextual entry. |

For irreversible consequences, test preview and cancellation; never label revocation or Undo as reversing an external effect.

A declared path can use this structure:

```js
{
  settingId: "frame.space",
  start: { view: "11", state: "space-active", space: "studio-halden" },
  pointer: [
    { click: '[data-action="space-menu"][data-space="studio-halden"]' },
    { click: '[data-setting-link="frame.space"]' }
  ],
  keyboard: [
    { tabTo: '[data-action="space-menu"][data-space="studio-halden"]', max: 8 },
    { press: "Enter" },
    { press: "ArrowDown" },
    { press: "Enter" }
  ],
  control: '[data-setting="frame.space"]',
  expect: { scope: "studio-halden", inheritedFrom: "studio" }
}
```

The proposed menu places Frame second. The runner begins at the scenario’s real focus, uses actual key events, rejects invisible targets, and never calls an internal setting setter. After changing the radio, it verifies the effective frame, unchanged sign-ins and Views, affected inheriting windows, Undo, and focus return.

Use **Context Findability, CF**, as a companion score:

`CF = 100 × (.40P + .20I + .15L + .15D + .10R)`

- `P=1` when contextual reach is ≤2 actions, `.5` at three, otherwise `0`.
- `I=1` when the appropriate contextual entry exists.
- `L=1` when the label passes both declared-language checks and comprehension review.
- `D=1` after successful cold discovery.
- `R=1` after correct reversal or preview/cancel behavior.

An unreviewed component is unknown, so CF stays pending. Show machine path coverage separately. Target **CF ≥90**, but any failed critical component still blocks; averages cannot conceal an unfindable revoke control.

When an AI feature is off, its ordinary entry points must disappear. Its declared moment becomes “I want to enable this in Settings”; do not add an in-context advertisement merely to improve CF.

### Reviewer check

Give a symptom, not a setting name: “These tabs came back, but I wanted an empty browser.”

Before the action, ask what the person expects to change. Afterward, ask what changed, which other spaces or Projects are affected, and how to put it back. Record first choice, wrong turns, assistance, and scope explanation.

A correct click with the wrong expectation fails. Review pointer and keyboard/screen-reader paths separately.

### First inventory: 15 priority settings

These are proposed placements. Counts are navigation actions to the control, not claims that current prototypes implement them.

| # / setting | Moment of need | Contextual entry and reach | Fallback and scope |
| --- | --- | --- | --- |
| 1. Default frame | 00/02: newcomer wants familiar tabs or more page room | Browser menu → **Browser frame**, 2; onboarding previews use the same control | Settings → Appearance → Browser frame; browser-local default |
| 2. New View behavior | 03/07: New View opens Home when the person expected the palette | New View menu → **What New View opens**, 2; also available from Home/palette options | Settings → New View; new tab until answered |
| 3. Profile frame override | 11: Studio should use vertical tabs | Profile menu → **Browser frame**, 2; show **Same as default** | Profiles → Studio → Appearance; inheriting Studio spaces |
| 4. Space frame override | 11/13: this research space needs another layout | Space menu → **Browser frame**, 2; show **Same as Studio** | Space settings → Appearance; this space’s windows |
| 5. Project tools visibility | 08/17: person wants page room back | Project button menu → **Show fewer Project tools**, 2 | Profile/Project appearance settings; independent of AI and frame |
| 6. AI answers and individual answer features | 06/08/70: wants answers, or wants the reply tools gone | Enabled tool’s menu → its exact **AI settings** row, 2; when off, Settings only | Profile → AI → Answers; Project may inherit or turn off |
| 7. AI activity and individual acting features | 08/17d: wants a named automation stopped or enabled | Active feature menu → its exact settings row, 2; immediate Stop remains separate | Profile → AI → Acts; Project may only be stricter |
| 8. Content blocking for this site | 04: a player or sign-in widget fails | Site controls → **Content blocking for this site**, 2 | Profile → Content blocking → Site exceptions; proposed feature |
| 9. Where links open | 20–24: a link opened in the wrong space | Announcement → **Change rule**, 1; distinguish this opening from future openings | Settings → Where links open; device-local named-space rules |
| 10. What opens at launch | 14/41: unexpected tabs return, or yesterday’s work does not | Restore receipt → **Change what opens at launch**, 1 | Profile → On startup; separate from deliberate Working Set restore |
| 11. Project resume fallback | 13/40: Project resumes in an unwanted place | Resume destination menu → fallback preference, 2 | Project → Browsing spaces; local fallback when no recent usable space exists |
| 12. Site permissions | 04/43: microphone denied or notifications unwanted | Site controls → named permission, 2 | Profile → Site permissions; same-Profile spaces share the effect |
| 13. Extension access | 05: extension missing or active on an unwanted site | Extension menu → **Site access**, 2 | Profile → Extensions → extension; no per-space isolation |
| 14. Suggested lease duration | 51: request lasts longer than needed | Duration already visible, 0; optional shorter future suggestion is separate | Profile → Browser access by Runs; suggestion only, never remembered approval |
| 15. Reading appearance | 70: text is too small or dense | Lens toolbar → **Reading appearance**, 1; text size first | Profile → Reading; **Return to original** stays a separate one-action escape |

ADR-0034 and its charter are marked **Proposed**. This brief explicitly requests their per-feature direction: Answers/Acts masters, individual switches, Profile ceilings, Project inherit/off, and no Off/Local/Cloud ladder. Turning a feature on grants no Run, credential, lease, or egress authority.

Content blocking is also proposed. Lease suggestions must never pre-authorize targets, renew access, or bypass the fresh grant required by view 51.

## C. The unified prototype

### One application, one frame, 47 views

The requested scope is **47 view IDs and 165 variants**: eight existing views × six, plus 39 new views × three. The old plan’s 42-page count is stale.

Use static HTML, CSS, and classic JavaScript scripts. No build step, `fetch()` dependency, service worker, cross-file iframe composition, or runtime module imports. Load a static script manifest serially; each script registers itself.

Bundle fonts locally. The current kit’s Google Fonts import prevents reproducible offline layout.

One shared host owns:

- The four frame layouts, ordinary navigation, identity, active lease presentation, and keyboard dispatch.
- The sample world, fixture clock, scenario state, settings, and simulated BrowserHost/Runtime outcomes.
- Routing, surface placement, focus restoration, browser-local simulated windows, and metric collection.
- Shared settings forms: every contextual link opens the same control with its scope already selected.

Frame resolution is exact:

```js
effectiveFrame =
  space.frameOverride ??
  profile.frameOverride ??
  preferences.onboardingFrame ??
  "tab-strip";
```

Profile controls offer **Same as default**; space controls offer **Same as Studio**. Show effective value and inheritance source. Changing geometry preserves Views, drafts, selections, scroll, and sign-ins.

New View is resolved independently: `new-tab` until answered, then either Project Home in a new View or the palette over the current page. Frame changes never change this preference.

### Module API

Use this registration shape; identifiers and lifecycle names are fixed:

```js
Dunton.registerView({
  id: "51",
  title: "Browser lease grant",
  group: "runs-leases",
  variants: [
    { id: "fable", title: "Scope first", where: { requested: "dialog" } },
    { id: "opus", title: "Action first", where: { requested: "panel" } },
    { id: "astra", title: "Sentence and limits", where: { requested: "dialog" } }
  ],
  states: [
    { id: "requested", title: "Access requested",
      fixture: "lease/requested", required: true }
  ],
  settings: [
    { id: "lease.duration-suggestion",
      control: '[data-setting="lease.duration-suggestion"]',
      moments: ["requested"] }
  ],
  mount(ctx) {
    return implementations[ctx.variant].mount(ctx);
  }
});
```

`where` must map every supported state to exactly one of `page`, `overlay`, `panel`, `chrome-band`, or `dialog`.

`mount(ctx)` receives:

```text
root: the assigned surface element
variant, state: registered IDs
snapshot: immutable scenario state
world: immutable shared sample data
signal: AbortSignal for this mount
navigate({viewId,stateId,params}): navigate through the shared router
openSettings({settingId,scope,returnTo}): open the canonical scoped control
dispatch(action): send a declared prototype action to the shared store
announce(text): use the shared accessible live region
```

It returns:

```text
settled(): Promise<void>
update(snapshot): void
metricHooks(): { roots, regions, choiceSets, indicators, settingEntries }
unmount(): void
```

Metric hooks return selectors and evidence, not scores. `unmount()` cancels timers, observers, subscriptions, and pending work; the host aborts `signal`, removes the root, and restores focus. Variants cannot install permanent document-level shortcuts.

CSS is scoped under `[data-view="51"][data-variant="astra"]`. Only the assembly owner edits shared tokens, frame code, state contracts, and global selectors.

The simulated BrowserHost still resolves a destination before navigation. Windows retain their space; cross-space comparison creates two simulated windows. Prototype grants and writes exercise fixtures only and produce explicit simulated outcomes.

### Routing and tours

Use a hash route with back/forward support. Opening an overlay records its return target; Escape closes the top dismissible surface and returns focus. Switching variants preserves the scenario checkpoint rather than resetting to the happy path.

Tours walk tasks across modules:

| Tour | Route | Proof |
| --- | --- | --- |
| Start browsing | 00 → 04 → 05 → 08 → 01 | Browse before setup; find a site control; decline optional offers without recurrence |
| Return tomorrow | 03 → 10 → 13 → 14 → 17 | Destination and Profile understood; startup restore differs from Working Set restore |
| Correct a wrong link | 22 → 20 → 21 → 23 → 24 | Correct this opening, undo, then deliberately edit a lasting rule |
| Keep a useful finding | 30 → 31 → 32 → 16 → 06/19 | Temporary View, captured Resource, and provider Thread remain distinct |
| Recover unfinished browsing | 33 → 35 → 34 → 14 | Loss warning, overflow, archive, and restore preserve honest state boundaries |
| Review bounded work | 17 → 17d → 50 → 51 → 53 → 52 → 17e | Selected context, exact access, narrowing, revocation, and outcome are understandable |
| Move work safely | 26 → 25 → 18 | Canonical Vault, external projection, and published knowledge are distinguishable |
| Repair identity setup | 12 → 40 → 41 → 42 → 43 | Replacement spaces and Profile-local import never imply moving cookies |

Include a short data/reading tour through 60, 61, 62, 63, and 70. Mark 62 and 63 **exploratory, pre-charter** in reviewer tooling; the user’s requested design coverage does not create a delivery commitment.

### Tweak panel without another control room

At rest show one reviewer control: **Review · BP pending · 2 paths blocked**. It belongs outside the simulated browser.

Opening it shows only:

1. Current view, variant, and state.
2. Frame and New View.
3. A collapsed **Appearance** group: Cream/Ink/Paper, density, greyscale, width.
4. A collapsed **Scope** group: default, current Profile, current space; inheritance and reset.
5. Preset, compare, copy combination, and run tour.

Search reveals other views and axes. Do not display 47 selectors, the full state catalog, and all challenge axes at once. Provide “changed from preset” rather than a permanent list of every value.

The preview has explicit dimensions and container queries. Opening reviewer controls must not shrink the measured viewport. Avoid scaling the product to fit; allow the surrounding reviewer workspace to scroll.

Presets are versioned combinations, not product AI tiers:

- **Recommended:** curated picks that passed the task and measurement gates; visibly provisional while coverage is incomplete.
- **Calmest:** lowest worst-state BP among combinations passing findability, readability, and authority checks.
- **Most familiar:** tab strip, New View as new tab, conventional browser controls, and stable split widths.

Presets never silently enable AI or change consent. Comparing presets keeps the same fixture and checkpoint.

Share configuration as sorted, versioned JSON encoded in a URL fragment:

```text
#v=1&c=<base64url-encoded-UTF8-configuration>
```

Include frame defaults/overrides, New View, theme, density, width, per-view variants/states, and tour checkpoint. Use fixture IDs only. Validate unknown IDs and schema versions; never execute URL content.

A copied `file://` path is not universally shareable. Offer a combination fragment for the same bundle, or a complete URL when the bundle is hosted.

### Live meter and overall result

The collapsed meter shows current BP, CF status, and blocked-path count. Expanded, it shows frame, active surface, assembled score, raw contributors, previous accepted values, and the largest regression.

Overall means **worst required checkpoint in the fixed tour manifest**, plus coverage such as `31/47 views checked; 12 settings moments pending`. It does not mean the average of the currently open screens.

Cache results by module revision, fixture, state, viewport, theme, density, and configuration. Changing one dependency invalidates affected evidence. Unvisited combinations say **Not measured**.

Test each variant’s required states at the reference configuration, then the four frames, both New View behaviors, narrow layouts, themes, density, and greyscale through a declared combination matrix. Add explicit collision cases: active lease plus route announcement, panel plus split, and Profile override plus space override.

Native browser/OS shortcuts that a static page cannot receive remain **host verification pending**. Synthetic key dispatch is not proof that a real browser shortcut works.

### Files and parallel build

```text
.work/browser-redesign/unified/
  index.html
  app/{loader,registry,store,router,frame,settings,keyboard}.js
  app/{meter,findability,tours,tweaks,presets,manifest}.js
  kit/{tokens,dunton,sites}.css
  kit/{data,sites,components}.js
  assets/fonts/
  views/51/{fable,opus,astra}.js
  views/51/{fable,opus,astra}.css
  views/51/{fable,opus,astra}.paths.js
  ports/02/{fable-a,fable-b,fable-c,opus-d,opus-e,opus-f}.js
  fixtures/
  checks/
  evidence/
```

One assembly owner freezes the API, completes kit gaps, builds the four frames, and owns shared files. Fable, Opus, and Astra each build one variant for every new view, working through the **same clusters** in their own named files. Each author owns associated paths and evidence declarations.

Fable ports A–C for all eight existing views; Opus ports D–F. That is **63 Fable variants, 63 Opus variants, and 39 Astra variants**.

Ports remove embedded frames, sample-world copies, review toolbars, and global listeners. They replace toasts with actual shared routes. Preserve the original files as reference.

For view 02, distinguish **frame geometry** from the historical variant’s identity treatment. Adapt each treatment to the four shared geometries and label the combination honestly; “E treatment in Tab strip” is not an unchanged copy of 02-E.

Each cluster lands through a cross-view tour before the authors begin the next dependent cluster. Shared-kit changes go through the assembly owner; authors do not patch shared files independently.

## D. Re-analysis of round one

The eight recommendations are useful concepts, not a coherent merged product. They currently carry different frames, keyboard behavior, and navigation implementations.

The table applies the proposed instrument using source evidence. Full `M`, BP, and CF remain pending DOM runs and cold task reviews. Numerical reductions are component estimates where stated, not measured total improvements.

All source filenames below are relative to `.work/browser-redesign/`.

| Pick | Burden and amount | Setting/findability failure | Recommendation |
| --- | --- | --- | --- |
| **02-E · Profile frame** | `02-frame/e-profile-frame.html`: 58px top bar + 256px column consume **23.08%** at 1440×900; page margins increase outside-page area to **24.76%**. Structural territory alone contributes **12.1 M**, already above the frame’s green budget. The 96px strip reference contributes 2.1: approximately **10 additional points from territory alone**. Lease presentation repeats across material, chip, card, rows, and meter. | Settings produces a toast. At ≤1180px the footer Settings control and View labels disappear. Frame/New View preferences are absent. | Keep E as an elective vertical treatment. Use the decided Tab strip default. Preserve labels and reachable Settings at narrow widths. Consolidate lease presentation while retaining scope, expiry, and Revoke. |
| **03-D · Snapshot** | `03-home/d-snapshot.html`: a 368px brief column, four prominent Project cards plus two rows, and six Working Set buttons repeat navigation already present in tabs. Metadata includes **10–11.5px** text. Replacing six Working Set buttons with one removes **five controls**, worth up to **3 M** in the unsaturated controls component. | Snapshot privacy/display is passive text. New View settings are absent. Review, Decide, and Vault routes are toasts. | Keep recognition, but show objective, one resume target, and one consequential change. Summon the Project shelf when switching. Put picture controls beside the preview. Offer Fable A’s text treatment when pictures are unwanted. |
| **07-D · Address bar** | `07-command/d-address-bar.html`: **96px frame =10.67%** of window height; 19px input and 15px results are good. Repeated binding explanations and nested Ask/change cards add burden after opening. | Every Tab while open is prevented, including after entering Project scope. Normal focus traversal cannot reach embedded actions reliably. AI/source settings and menu routes are incomplete. | Keep D’s browser-first entry. Make **Search this Project** an ordinary focusable action; preserve normal Tab behavior. Keep scope and consequence once. Reject the suggestion to add permanent healthy Runtime/revision metadata. |
| **10-D · Window stage** | `10-switcher/d-window-stage.html`: full-window overlay with **six Window previews plus three unplaced Projects**, an 84px header, 52px footer, and 248px side column. Under the proposed overlay classification, full-window displacement plus nine destination choices contributes at least **28.7 M**, before text and controls. | “Change the rule” in `_shared-opus.js` has no handler. No list/overview or snapshot control. Returning to known work always exposes unplaced Projects. | Prefer **10-E One line** for ordinary switching; retain D as an explicitly opened overview. Reducing nine initial destinations to five removes **4.7 M** from the choices component. Preserve stable favorite slots independently of result ranking. |
| **11-E · Lanes** | `11-spaces/e-lanes.html`: three Profile lanes repeat Sign-ins, Extensions, and settings: **nine Profile controls** before space actions. Selected-Profile disclosure reduces these to three, removing **six controls**—up to **3.6 M**. Position targets are **16×22px**; draggable favicons are 22×22px. | “Actions for…” opens Retire directly. Profile settings has no handler. Frame overrides are missing. Rename relies on double-click or R. | Prefer **11-D Livery** for everyday use; retain E for deliberate overview. Implement a real space menu with Rename, Frame, Move View, Project association, and Retire. An ellipsis must never mean immediate retirement. |
| **14-D · Already back** | `14-restore/d-already-back.html`: 88px frame plus a possible 46px restore bar. The bar adds **5.1 percentage points** of window height, approximately **4.1 territory points** while unsaturated. Working Set state represents **eight Resources twice**, as ghost tabs and rows. | The prerequisite startup setting is unreachable. Menu is unwired. Global ⌘Z can interfere with page editing. | Keep D after explicit startup preference; do not silently settle the open default. Link the receipt to **Change what opens at launch**. Keep failed placeholders where recovery happens; avoid duplicating every successful Resource. Scope Undo to the restore transaction. |
| **15-D · Lean** | `15-splits/d-lean.html`: focused pane receives 64%; automatic fit can reduce **14px text to 11.2px**. The apparent spaciousness partly comes from smaller reading content. Widths move on focus. | Split → “Room goes to” is a good two-action contextual path. However, “Stays put” is ineffective in the three-pane state; fit behavior is not a clear lasting preference. | Keep one address bar and F’s third-page-as-tab behavior. Default to stable widths and 100% text. Make follow-focus and fit explicit. This fails readability regardless of a favorable bloat score. |
| **17-D · Letter** | `17-workbench/d-letter.html`: strong task order, but a **nine-command legend**, three fact rows, composer, and **78px page peek** compete with it. The peek consumes **8.7% of window height**. Evidence is hidden until hover/focus/I. | “Add sources” and “Set up a Run” only announce future surfaces. No per-feature settings. Evidence lacks an obvious labelled entry. | Keep D’s sentence and two steps. Replace the legend with Help, expose **Evidence** beside consequential claims, and mount the real source picker and Run/review modules. Retain E’s one-finding-at-a-time review where useful. |

The strongest bloat challenges are **02-E, 10-D, 11-E, and the duplication in 03-D**. The strongest immediate refusal cases are **07-D’s focus trap, 11-E’s misleading action button, 14-D’s missing prerequisite, and 15-D’s text shrinking**.

Keyboard repair must go beyond the clashes already listed in `REVIEW.md`. Validate OS and screen-reader interception, particularly space navigation and split-focus combinations. Keep visible pointer alternatives; do not claim that a browser-page prototype proves native shortcut availability.

## E. The 39 remaining views

Build clusters around tasks and shared comprehension problems. All three authors answer the same three questions in each cluster, using different interaction approaches.

| Cluster and views | Three questions every variant must answer | Biggest bloat risk |
| --- | --- | --- |
| **Usable browser first — 00, 01, 04, 05, 08** | Can someone browse before choosing frame, import, AI, or default-browser status? Does a broken site lead to the exact relevant Profile control? Does turning AI off leave a complete ordinary browser? | Several optional offers becoming a setup dashboard, followed by permanent blocking, extension, and health counters. |
| **Threads and knowledge — 06, 16, 18, 19** | Can someone distinguish a provider conversation from captured Project Knowledge? Before Ask, can they identify the exact records and versions being sent? Can they repair or unlink a binding without fearing loss of local work? | One omnipresent tree for providers, Threads, Sources, Memory, teams, bindings, and review queues. |
| **Project operations — 12, 13, 17d, 17e, 25, 26** | When is a new Profile necessary instead of another space? Can someone distinguish opening files, capturing, running, exporting, mirroring, and opening the canonical Vault? After partial failure, can they identify what succeeded and recover only what failed? | Project Home becoming a control room for every operation, folder, receipt, connection, policy, and Run. |
| **Routing — 20, 21, 22, 23, 24** | Is the destination space and Profile clear before consequence? Can someone correct this navigation without creating a permanent rule? Can they later find, test, pause, and remove the exact rule responsible? | Turning ordinary navigation into a planning ceremony with repeated identity prompts and permanent diagnostics. |
| **Glance lifecycle — 30, 31, 32, 33, 34, 35** | Can an untouched Glance close immediately and return focus? Do promotion and cross-space reopening explain what survives? Can archive/overflow recovery preserve the exact context and explain unavailable state? | Temporary windows acquiring full tab strips, action rails, timers, duplicate prompts, and archive dashboards. |
| **Identity management — 40, 41, 42, 43** | Can someone explain “Profiles isolate; spaces organize” from the interface? Can they repair a wrong Profile through a replacement space without imagining cookies moved? Can they predict the impact of import, clearing data, and deletion? | Repeated settings trees and cross-Profile previews that imply shared storage or expose inappropriate aggregates. |
| **Runs and leases — 50, 51, 52, 53** | Can someone distinguish the execution context from the leased human target? Can they explain what the Run may do, where, and until when? Can they revoke immediately and verify that further action stopped? | Eight necessary approval facts becoming eight nested cards, or the audit log permanently occupying chrome. |
| **Data and reading — 60, 61, 62, 63, 70** | Can someone distinguish Profile-local records from captured Project records? Are reading, search, and download preferences available at their moment of need? Can they trace a search destination or Lens statement and return to the original in one action? | A universal sidebar mixing scopes, history, saved material, AI suggestions, filters, and reading controls. |

For every cluster, test the quiet state and the difficult state. A design that feels calm only with no work, no failure, no long names, and no active lease has not met the brief.