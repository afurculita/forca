# Glance cluster · Fable (letter a) · views 30–35

Design only. Built later against `one/core/API.md` after it freezes. Words follow `kit/vocabulary.json`
(objects: Profile, space, View, Glance; never "tab" for a Glance, never AI/config/preferences/lease/resolver).

## 1. Mechanism — one card, one strap, one sentence

A Glance is always the same card: a page with a single 44 px strap on top. The strap holds, left to right, the
back arrow, the Profile mark, the origin and path, the space and its Profile ("General · Personal"), then two big
targets at the right edge: **Keep** and **✕**. That is the whole Glance chrome, in a window (30) and over a page
(31). Everything else the cluster must ever say — why it opened here (30), what closing would lose (33), "this is
the one you already had" (35), "closed the oldest to keep 5" (35), "loaded fresh" (34) — is **one plain sentence
that appears as a second line of the strap for the moment it is true, with at most three buttons, and then leaves**.
No Glance stack, no counter, no archive icon, no limit control anywhere in the frame at rest. The archive (34) is a
list of the same straps, opened only when asked. Settings (the limit, where links from an app open) appear inside
the sentence that made them matter, as a menu button that names its value and its scope.

Why it beats the obvious alternative: the obvious design is a Glance dock (a row of open Glances with a count),
a system dialog for each safeguard, a toast for each eviction and an archive panel. That is a second tab system —
exactly §3's top bloat risk — and three registers (dock, dialog, toast) for one object. One strap means a person
learns Keep and ✕ once and meets them everywhere: live Glance, safeguard, archive row. The sentence is rare, so it
is read (Von Restorff); the Glance at rest stays lighter than a tab (Hick).

**Geometry (B7):** a compact card centred over the source application, 60 % × 70 % of the screen, at most
960 × 720, at least 640 × 480; no title bar (the strap is the title bar), 12 px corners, one soft shadow, strap
tinted with the Profile's tint (identity, free). The Quick Look silhouette says "temporary" without a label.
Several Glances cascade 24 px down-right, newest on top, none moves when another opens.
**Inline (B8):** the same card grows out of the link's rectangle in 160 ms to 80 % × 85 % of the page area;
the source page stays at full brightness under a 35 % scrim, readable at the edges.
**Promotion (B9):** the Keep button; the card shrinks into the tab row of the frame (strip, rail, sidebar or one
row) in 200 ms — the live page moves, so it must look like a move. Keyboard ⌘⏎.

**Keys (whole cluster; the frame dispatches, see § 7 clash check):** Esc = close an untouched Glance / cancel a
sentence · ⌘W = ✕ · ⌘⏎ = Keep as a tab · ⌥⌘⏎ = Keep beside (split) · ⌘L = edit the address in the strap ·
⌘[ ⌘] = back/forward inside the Glance · ⌘Z = Undo while the toast or sentence shows · F6 = focus the strap.
Within a sentence: Tab moves across its buttons; Enter presses the focused one; the safest button has focus first.

**Minimal level and AI off:** nothing in this cluster is an AI feature or a Project feature. Identical in every
level and switch. No `data-ai-feature` anywhere.

**Slots:** the Glance card (30, 31, 32, 33, 35) is a window with its own chrome. In the prototype it mounts in
`overlay`, but it must be measured as **frame at rest** (its strap is chrome; its page is `[data-site]`), not as an
overlay rectangle — otherwise territory alone scores 20. Request R-a1 below. The archive list (34) is a true
`overlay`. The Profile-deletion preflight line (34) is a `dialog` owned by Identity; this cluster contributes one
line to it.

## 2. Per view

Base card (every state starts from this; later wireframes show only the strap).

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ ‹  [P] nytimes.com /2026/10/28/climate-report-…    General · Personal   Keep ▾   ✕ │  ← strap, 44 px
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│                         (the live page, full security)                      │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```
- `‹` back, visible only when the Glance has history; `›` appears only after going back.
- `[P]` Profile mark (`data-heft=identity`). Origin in 13 px medium, never truncated; path 13 px regular,
  middle-ellipsed, `data-heft=content`. Clicking the address or ⌘L makes it an editable field; Esc restores.
- "General · Personal" = space · backing Profile, 13 px. Shown always; it is the one fact that makes "the same
  URL in two spaces" and "another Profile" legible. For a Project space: "Halden onboarding · Studio".
- **Keep** 13 px label, 32 px tall, 72 px wide; the `▾` is a 28 px separate target opening the Keep menu.
- **✕** 32 × 32. Keep and ✕ sit at the far right, 8 px apart, never move, never change label.
- Second line (the sentence) is 36 px, same tint, sentence 13 px, buttons text-only 13 px, dot-separated.

### 30 — Window Glance (slot: overlay, measured as frame; `rest: opened`, `main: route`)

| State | Strap (exact words) | Notes / keys |
| --- | --- | --- |
| Opened | base card | Opens over the source app; Dunton's main window does not come forward. Focus lands in the page. |
| Main workspace untouched | base card; behind it the Dunton window is unchanged, no tab added | Shown in the prototype as the frame's tab row with no new tab and no badge. |
| Route explained when needed | 2nd line: **"Opened in General (Personal) — links from Slack have no rule yet. · Links from Slack open in: General ▾ · Undo"** | Only when the route was not the person's own choice. `General ▾` is `data-setting="links.external"` (row 13, owner 22; this strap is its moment). Menu: "A Glance in General ✓ · Studio · Personal". Remembered route: **"Opened in Halden onboarding — your rule for Slack links. · Change rule"**. Leaves after 8 s or on first scroll; Undo stays in the toast. |
| Navigated within | base card; path updates; `‹` appears | Same space, same security; a download or permission prompt is the ordinary one, drawn by the page host. |
| Closed, untouched | card gone; focus returns to the source app; main window shows toast **"Closed nytimes.com · Reopen · Closed Glances"** (transient) | Esc, ⌘W, ✕. No prompt. |
| Closed, interactive | → 33 | |
| Promoted | → 32 | |
| Overflow | → 35 | |
| Difficult: another Profile | strap tint = Halden; "Halden SSO · Halden (client)"; managed Profile shows the frame's own policy words only in the main window, never in the Glance | A Glance in another Profile is a separate window; two can be open side by side with different tints. |
| Difficult: Profile signed out | page dimmed; 2nd line **"Halden is signed out — this Glance is paused."**; Keep hidden, ✕ stays | No archive, no re-home. Returns when Halden returns. |
| Difficult: long names | origin stays whole; path ellipses; at 640 px wide the space label drops the Profile ("General"), hover/focus shows "General · Personal" | Never below 13 px. |
| Difficult: load failure | the page shows the ordinary error page; strap unchanged | Nothing special in chrome. |

### 31 — Inline Glance (slot: overlay, measured as frame; `rest: open`, `main: open`)

```
┌ Dunton window, Tab strip frame ───────────────────────────────────────────┐
│ ▣ Studio  ▏Research notes ✕ ▏Climate report ✕ ▏+                           │
│ ‹ › ↻  tessellate.studio/notes/climate                     ⌘K   ⋯          │
│ ░░░░ source article, readable, 35 % scrim ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │
│ ░░ ┌─────────────────────────────────────────────────────────────┐ ░░░░░░░ │
│ ░░ │ ‹ [S] nature.com /articles/s41586-…   General · Studio  Keep ▾  ✕ │ ░░░░░░░ │
│ ░░ ├─────────────────────────────────────────────────────────────┤ ░░░░░░░ │
│ ░░ │                 cited paper, live                            │ ░░░░░░░ │
│ ░░ └─────────────────────────────────────────────────────────────┘ ░░░░░░░ │
└───────────────────────────────────────────────────────────────────────────┘
```

| State | Strap / behaviour | Keys |
| --- | --- | --- |
| Glance open | base card over the page area only (never over the frame's chrome); grows from the link in 160 ms | ⇧-click a link or link menu "Open in Glance". Focus enters the Glance page. |
| Inherited identity | strap shows the source's own space and Profile; **no sentence** | Nothing changed, so nothing is said. |
| Another space requested | no inline card; a Window Glance (30) opens with its route sentence **"Opened in Halden onboarding — your rule for this site. · Change rule"** | The inline Glance never changes identity. |
| Dismissed | card shrinks back into the link in 120 ms; source unchanged; focus on the link that opened it | Esc, ✕, ⌘W, click on the scrim. |
| Promoted / split | → 32; Keep ▾ first item here is **"Keep beside this page"** because the source is on screen | ⌘⏎ tab · ⌥⌘⏎ beside |
| Interactive Glance | → 33, same strap sentence | |
| Opt-in automatic Glance | not built in this release; no control, no mention | Later: a per-Project row in Settings only. |
| Difficult: 960 × 700 | card 92 % × 88 % of the page area; 16 px of source visible on each side | Scrim still shows the source's title row. |
| Difficult: source is itself a split (15) | card covers only the pane that held the link | |

### 32 — Glance promotion (`rest: clean`, `main: state-loss`)

Keep menu (`data-choice-set`, max 6):
```
┌──────────────────────────────┐
│ Keep as a tab          ⌘⏎   │
│ Keep beside this page  ⌥⌘⏎  │   (Window Glance: "Keep beside the current tab")
│ ──────────────────────────── │
│ A copy in                    │   (heading, not an item)
│   Halden onboarding · Studio │
│   Async runtime · Studio     │
│   General · Personal         │
└──────────────────────────────┘
```

| State | What happens | Words |
| --- | --- | --- |
| Clean promotion | Keep: the card shrinks into the frame's tab row (strip: end of strip; vtabs: rail list; sidebar: sidebar list; one row: the row), 200 ms; the tab is active; focus follows the page | Toast **"Now a tab in General · Undo"** (Undo makes it a Glance again, same live page) |
| Promotion to split | Keep beside: the card slides to the right half; the source takes the left; both tabs in the same space, split grammar from 15 | Toast **"Beside Research notes · Undo"** |
| State-loss warning | the host cannot move the live page. The sentence replaces the move; nothing happens until a choice. 2nd line: **"Keeping this would reload it and lose what you typed and your sign-in. · Reload as a tab (loses them) · Keep glancing"** | Focus on "Keep glancing". Esc = Keep glancing. Media case: **"Keeping this would reload it and restart the video. · Reload as a tab · Keep glancing"**. Download case: **"…and stop report.pdf downloading. · Reload as a tab (stops it) · Keep glancing"** |
| Another-space request | "A copy in Halden onboarding": a fresh Window Glance opens there with its own strap; this Glance stays exactly as it was | The new strap: **"A fresh copy in Halden onboarding — nothing you typed here came with it."** (8 s). No route sentence: the person chose the space. |
| Promotion declined | menu closes, Esc; Glance untouched | |
| Promotion after archive restore | a restored Glance (34) is a fresh load; Keep is a clean promotion with no claim of continuity | The 34 restore sentence already said it was fresh. |
| Difficult: 40 tabs in the strip | the card still shrinks to the strip's end; the frame's own overflow handles the rest | |

### 33 — Close safeguards (`rest: untouched`, `main: typed`)

Untouched close is the designed default: ✕ / Esc / ⌘W → gone, no delay, focus to the source. The sentence appears
only when the host detects work in progress, in the strap, never as a system dialog. Esc = Cancel. Focus starts on
Cancel (the safe button). The page stays visible behind the strap so the person can see what is at risk.

```
│ ‹  [P] forms.gov.ro /anaf/d212     General · Personal                          Keep ▾   ✕ │
│ You typed in a form here — closing loses it.  · Keep as a tab · Close anyway · Cancel    │
```

| Case | Sentence (exact) | Buttons (in order; Cancel focused) |
| --- | --- | --- |
| Typed input | **You typed in a form here — closing loses it.** | Keep as a tab · Close anyway · Cancel |
| Download in progress | **report.pdf is still downloading (40 %). If you close, it finishes in Downloads.** | Close · Cancel |
| Permission request open | **This page is asking to use your microphone.** | Don't allow and close · Cancel |
| Active media | **A video is playing here — closing stops it.** | Close · Cancel |
| Two at once | the two sentences join with a line break; buttons from the stricter case (typed input) | |
| Overflow eviction | never silent: an in-progress Glance is never the one closed (→ 35); if the person closes the chosen one by hand, this surface applies | |
| Session end or restart | Dunton closes: in-progress Glances are archived with **"had unsaved typing"** on the row; on restart the toast **"3 Glances from yesterday · Closed Glances"** | Only if the space's Profile is available. |
| Profile loss | temporary: 30's "paused" sentence. Permanent deletion: → 34 preflight line | |
| Difficult: Keep from the sentence when the host cannot move | "Keep as a tab" turns into 32's state-loss sentence in place; the person never sees two surfaces | |

### 34 — Glance Archive "Closed Glances" (slot: overlay; `rest: empty`, `main: populated`)

Opened by: the toast after a close ("Closed Glances"), ⌘K → "Closed Glances", the frame's tab-row ⋯ menu entry
"Closed Glances" (request R-a3). 480 × up to 440 px, top-centre of the page area like the palette. Only Window
Glances are listed. Rows are straps.

```
┌ Closed Glances ──────────────────────────────── Kept for 7 days · Change ─┐
│ Personal                                                                   │
│  [P] nytimes.com  Climate report finds…        General · 10 min ago     ✕  │
│  [P] bbc.com      Lisbon rents rise…           Lisbon move · 1 h ago    ✕  │
│ Studio                                                                     │
│  [S] nature.com   Attention is all you…        General · yesterday      ✕  │
│  [S] linear.app   RUN-214 Flaky retry…         Async runtime · yesterday ✕ │
│ Halden (client)                                                            │
│  [H] confluence   Mobile onboarding · decision log   Halden SSO · 2 d ago  │
│      Halden is signed out — reopens when Halden is back.                   │
│                                                                   Clear all│
└────────────────────────────────────────────────────────────────────────────┘
```
- Row = one button: click or Enter **reopens** as a Window Glance in that exact space. ⌘-click / ⌘⏎ = **Keep as a
  tab** there (same key as the strap). Delete / ✕ removes the row. Grouped by Profile; inside a group, recency.
- Header right: **"Kept for 7 days · Change"** → opens Settings at the Glance section (no retention row exists in
  `settings.js` yet; request R-a2 for `glance.keep` so it can be a `▾` in place).

| State | Words |
| --- | --- |
| Empty | **"Nothing here yet."** / **"When you close a Glance window it is listed here for 7 days, so closing is never final. Only the address and title are kept — never the page, what you typed, or your sign-ins."** |
| Populated | as drawn; a row that had unsaved typing adds "· had unsaved typing" after the time |
| Restored | the Glance opens; 2nd line **"Loaded fresh — scroll, typing and sign-in did not come back."** (8 s) |
| Promoted from archive | the tab opens; toast **"Now a tab in General — loaded fresh · Undo"** |
| Retention configured | header value changes: "Kept for 30 days"; toast with Undo |
| Expired / cleared | row leaves at once; "Clear all" → rows gone, list shows Empty words; toast **"Cleared 5 closed Glances · Undo"** (Undo for 10 s, then truly gone) |
| Space temporarily unavailable | row has no action; its own line **"Halden is signed out — reopens when Halden is back."** |
| Profile deleted | Identity's delete dialog gets one line from us: **"Also removes 3 closed Glances from Halden (client)."** No tombstone. |
| Difficult: 40 rows | list scrolls inside the overlay; groups stay as headers; no search field (recency is the only order) |

Keys: ↑↓ rows, Enter reopen, ⌘⏎ keep, Delete remove, Esc close, Tab reaches "Change" and "Clear all".

### 35 — Duplicates and overflow (`rest: under-cap`, `main: evicted`)

| State | What happens | Words |
| --- | --- | --- |
| Duplicate within one space | the existing Glance comes forward, nudges once (one 200 ms rise, no loop), its strap says for 4 s: | **"Already open — this is the one you had."** announced |
| Same URL, another space | a second Glance opens, its own tint and label; no sentence | the labels differ: "General · Personal" vs "General · Studio" |
| Under the cap | ordinary open, no messaging | |
| Overflow, safe eviction | the oldest untouched Glance closes to the archive; the **new** Glance's 2nd line: | **"Closed bbc.com, your oldest Glance, to keep 5. · Undo · Keep more Glances ▾"** — `▾` is `data-setting="glance.limit"`, accessible name "Keep more Glances · now 5 in General"; menu: 3 · 5 ✓ · 10 · No limit, footer line "In General only". |
| Overflow, nothing safe to evict | the new Glance opens anyway (a sixth); nothing closes; its 2nd line: | **"All 5 other Glances have work in them, so none was closed. · Close one ▾ · Fine"** — menu lists the five: "bbc.com · typing", "youtube.com · playing", … choosing one runs 33's sentence on that Glance. |
| Cap reached repeatedly | third eviction in a day: same sentence, but focus lands on "Keep more Glances ▾" and it stays until acted on (no auto-leave) | the words do not change; the control comes to the hand |
| Cap disabled | "No limit": no sentence ever; the cascade wraps to a second column after 8 | |
| Difficult: 10 Glances, One row frame, 960 × 700 | cards are 640 × 480 minimum, cascade 16 px; ⌘` cycles windows | |

## 3. Moments of need

| Row | When | Where in place | Pointer | Keys |
| --- | --- | --- | --- | --- |
| `glance.limit` (owner 35) · primary | "it keeps closing my Glances" — the eviction sentence is on screen | strap 2nd line of the new Glance, `Keep more Glances ▾` showing "now 5 in General" | click ▾ → click "10" (2 steps) → toast "Keeps 10 Glances in General · Undo" | F6, Tab to "Keep more Glances · now 5 in General", Enter, ↓ to 10, Enter (≤ 5 stops) |
| `glance.limit` · third time | same, focus already on the control | same | 1 click | ↓, Enter |
| `links.external` (owner 22; the moment lives in 30's strap) | "Slack links should open in Studio" — first Glance from Slack | route sentence, `General ▾` showing "A Glance in General · for all apps" | click ▾ → "Studio" (2) → toast with Undo | F6, Tab, Enter, ↓, Enter |
| `glance.keep` (requested) | "I closed it last week and it's gone" | 34 header "Kept for 7 days · Change" | 1 click → Settings › Glance (fallback) until the row exists | Tab to Change, Enter |
| Fallbacks | all | Settings search and ⌘K find "Glance limit", "more Glances", "keeps closing my Glances", "Closed Glances" | | |

Estimated Reach for the primary moment: Steps 2 (.75 × 30 = 22.5) + InPlace 20 + Words 15 + Cold pending + Undo 10
+ Backstop 10 = 92.5 if Cold passes.

## 4. Per frame

The Window Glance is its own window: identical in all four frames. What changes:
- **Where Keep lands** (32): strip → end of the strip; vtabs → bottom of the rail's list; sidebar only → the
  sidebar's list; one row → the one row's tab area. The 200 ms shrink targets that rect via `ctx.shell.tabs`.
- **Inline card bounds** (31): the card covers the page area only; with vtabs or sidebar it is centred over the page
  area, not the window, so the rail stays whole and the source stays visible at both sides.
- **Archive overlay** (34): top-centre of the page area in every frame, like the palette.
- **One row at 960 × 700**: the inline card goes to 92 % × 88 %; the archive overlay to 440 px wide.
- **Toasts** are the frame's one toast in every frame.

## 5. Heft estimate (frame-at-rest rule for the Glance card; overlay rule for 34)

| View · state | Estimate | Band | Biggest cost |
| --- | --- | --- | --- |
| 30 opened (rest) | ≈ 3 (territory .063 → 0.3; 5 controls → 0; 7 words → 0.4; identity tint free) | green | the space · Profile label (3 words) |
| 30 route sentence (main) | ≈ 9 (words 20 → 6.2; territory .11 → 2.5; controls 7 → 0) | green | the sentence's 13 words |
| 31 open | ≈ 4 (as 30 rest; scrim is excluded) | green | — |
| 32 Keep menu open | ≈ 10 (choice set 6 → 0 on frame scale; words 18 → 5; controls 11 → 3.4) | green | the "A copy in" spaces |
| 32 state-loss sentence | ≈ 11 (words 24 → 8; territory 2.5) | green | the sentence (17 words) |
| 33 typed input (busiest in the Glance card) | ≈ 12 (words 25 → 8.4; controls 8 → 0; territory 2.5; choice set 3 → 0) | green | the three buttons' words |
| 34 empty | ≈ 8 (territory .09 → 0; words 36 → 4.8; controls 3 → 0) | green | the explanation sentence |
| 34 populated, 6 rows (heaviest in the cluster) | ≈ 22 (territory .16 → 4; controls 10 grouped → 9.4; words 36 → 4.8; choices 6 → 4.8) | amber | the per-row ✕ group; cut to 3 rows in the fixture → ≈ 15 green |
| 35 eviction sentence | ≈ 10 (words 18 → 5.3; controls 7 → 0; territory 2.5) | green | the sentence |
| 35 "Close one ▾" menu | ≈ 13 (choice set 5; words 28 → 9.7) | green | the five names |
| Window at rest, any frame | main window unchanged → its own replica + 0 | green | nothing from this cluster |

Both configs identical (no AI, no level difference).

## 6. Risks — where a reviewer refuses, and what I cut first

1. **"Keep" is not instantly "promote to a tab" for a Chrome newcomer.** Cold find may show a hesitation on the
   first Keep. Cut first: label it "Keep as tab" (one more word, 2 × 2 words total). Not "Promote".
2. **The sixth Glance opens when all five are busy** (35) instead of a blocking ask. A reviewer may read the
   sitemap's "ask rather than evict" as "ask before opening". My reason: nothing is lost by opening, and a question
   before the page would make a Glance heavier than a tab. Cut: turn "Fine" into the focused default and keep the
   sentence until acted on.
3. **34 populated is amber** at six rows because of the ✕ group. Cut: show ✕ on hover and focus only (costs the
   65-year-old a hover; keyboard keeps Delete). I would rather take amber-with-reason.
4. **Archive discoverability**: no chord; toast link and ⌘K only. The Arc user is fine; the Chrome newcomer looks in
   History. Cut/add: R-a3 (tab-row ⋯ "Closed Glances") and a History-menu entry.
5. **⌘⏎ for Keep** clashes with Chrome's "open address in a new tab" only while the strap address is being edited;
   there it keeps Chrome's meaning, which in a Glance is also a kind of keep. If reviewers trip, use ⌘⇧⏎.
6. **Route sentence in 30 is 13 words**; a 65-year-old reading at 13 px on 13 in. may feel it. Cut: drop
   "(Personal)" when the Profile equals the frame's current Profile.
7. **Measurement**: if R-a1 is refused and the card is measured as an overlay, every Glance state is red on
   territory alone. Then I would report the strap alone as `chrome-band` and keep the page in a `[data-site]` box.

## 7. Keyboard clash check (REVIEW.md § keyboard clashes)

Esc, ⌘W, ⌘L, ⌘[ ⌘], ⌘Z, F6: Chrome meanings kept. ⌘⏎ and ⌥⌘⏎: free in Chrome outside the address field (see
risk 5). No ⌘N, ⌘1–6, ⌘⇧R, ⌥⌘←/→, ⌃Tab anywhere in this cluster. ⌘` to cycle Glance windows is the OS's own.

## 8. Requests for the integrator (to file in `core/REQUESTS.md` when code starts)

- **R-a1** Measure a Glance card as `frame` (strap = chrome, page = `[data-site]`), not as an overlay rectangle.
- **R-a2** Settings row `glance.keep` ("Closed Glances kept for": 1 day · 7 days · 30 days; scope browser) so 34's
  header can be an in-place `▾`.
- **R-a3** A "Closed Glances" entry in the frame's tab-row ⋯ menu (frame owns chrome).
- **R-a4** `kit/data.js`: Glance fixtures — 5 open Glances in `personal-general` with in-progress flags (typing,
  download 40 %, microphone ask, playing), 6 archive rows across the three Profiles as drawn in 34, one Slack
  "source app" backdrop in `sites.js`, a `forms.gov.ro` form page and a `nature.com` paper page.
- **R-a5** `ctx.shell.tabs.open` to accept a `fromRect` so the Keep shrink can target the tab row.

## 10. Build departures (2026-10-29, API 1.1 · `glance.a.js`, `glance.a.css`, `glance.a.paths.js`)

- **No scrim under the Inline Glance (31).** A scrim in the overlay slot is measured as a box the size of the page
  (territory maxed). The source page stays at full brightness; the card carries the shadow. Click-away still dismisses.
- **No tint on the strap.** A filled or bordered strap would be a container inside the card (nesting). Identity is the
  Profile mark and the "space · Profile" words only.
- **34 archive is grouped by recency** (Today · Monday · Friday), as the sitemap says, not by Profile; each row names
  its space and Profile. No Profile marks in rows (three tints cost 8 Heft points). The row's ✕ shows on hover and
  focus only (Delete key removes). "Clear all" moved into the "Kept for 7 days ▾" menu as its last item. Populated
  with 9 rows: 18.7 green (was 37.2 red as first built).
- **35 eviction**: the sentence's "Undo" became "Reopen it": the frame's toast already owns the word Undo, and the
  Reach runner (rightly) clicked the wrong one. The eviction states switch the window to the Glance's own space
  first, so "Keep more Glances" changes the space it names.
- **Promotion demo states** (30, 34 "promoted") open the tab in the background so the state stays visible in the
  panel; the live Keep button selects the tab, as designed.
- **windowKeys** (⌘W, ⌘L) only reach a summoned view in API 1.1; filed R-glance-a-2. Esc, ⌘↵, ⌥⌘↵ work.
- Fixture sites fall back to the generic article page (R-glance-a-1); the measure counts the frame when my overlay is
  empty (R-glance-a-3).

## 9. Build plan (for when I am resumed)

One module `views/glance/glance.a.js` + `glance.a.css` + `glance.a.paths.js`, registering six `Dunton.view` calls
that share one `strap()` and one `sentence()` renderer. States per view as the tables above; `rest`/`main` as
marked. `settings: ['glance.limit']` on 35, `['links.external']` on 30. Keys declared as in § 1. Scoped CSS under
`[data-view^="3"][data-variant="a"]`; tokens only; 13 px body, 12 px for the archive's time stamps. Run verify,
measure, reach, gone with `--views 30-window-glance,31-inline-glance,32-glance-promotion,33-glance-close-safeguards,34-glance-archive,35-glance-overflow`.
