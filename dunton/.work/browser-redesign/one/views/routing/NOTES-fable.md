# Routing cluster — Fable (letter a) — design notes

Views 20, 21, 22, 23, 24. One module: `views/routing/routing.a.js` + `.css` + `.paths.js`, shared helper
`views/_shared/a.route-line.js`. Design only; no code until API 1 freezes.

## 1. Mechanism: the route sentence

Every routing surface is the **same sentence** in one of three tenses, nothing else:

```text
Opened in <space> · <Profile> — <why>          past   (23: announcement; 20: all announced tiers)
Open in   <space> · <Profile>   <why>          now    (21: each candidate; 20: a deliberate control)
Opens in  <space> · <Profile>   <scope>        future (24: each saved rule; 21: the Always preview)
```

`<space> · <Profile>` always carries the Profile mark (`DK.mark`, `data-heft=identity`, a shape per Profile so
it reads in greyscale) and the Profile name in text. `<why>` is a short plain clause from a fixed list:
`you chose this for slack.com (3 Oct)` · `no rule for this site yet` · `nothing matched this link` ·
`this link came with the page you were on` (never shown; inherited is silent) · `looks like … (AI, offer only)`.
The sentence lives in one place (`a.route-line.js`), so the words a rule shows in 24 are byte-equal to the words
it says when it fires in 23 and to the candidate text in 21 (B5, B6, 24 "plain language matches").

**Where it shows, and where it does not.** Deliberate (tier 1) and inherited (tiers 4–5 same Window): **no
sentence**. Rule-selected, General fallback, Glance-deferred, Run target: a **transient line in the chrome
band** for 8 s (pauses while hovered or focused, `data-heft=transient`). A question (21) is the sentence in
"now" tense, as a list, in a small dialog. A rule (24) is the sentence in "future" tense as a settings row. The
Glance from another app (22) wears the sentence as its header. After the band line leaves, nothing stays: a
chip is never left on the address, the tab or the frame. The sentence can be called back with **⌥⌘O**
("where did this Open?") and with the palette command `Where did this open?`.

**Why this beats the obvious alternative (a route chip on the address bar).** A chip is on screen for every
navigation, so the 95 % of silent routes pay for the 5 % that need words (the cluster's top bloat risk,
synthesis §3). A sentence costs nothing at rest, says why in the person's words at the moment it matters, and
is the same artefact in the list, the question and the rule, so a person who read it once can read all four
views. A "Why?" link is refused for the same reason: it is a hint they needed; the sentence is the answer.

Slots: 20 → `chrome-band` (announced tiers) or none; 21 → `dialog` (small sheet, ≤ 440 × 240, under the
address row); 22 → `overlay` (the Window Glance; geometry is the Glance cluster's B7 call, my header fits any);
23 → `chrome-band`; 24 → `page`. Nothing draws chrome. Band has `role=status`; one `ctx.announce()` per line.

## 2. Per view

Legend: `[Button]` `(radio)` `▾` menu button `⋯` row menu. Space names and sites are `data-heft=content`.

### 20 — RoutePlan resolution

**Resolved, deliberate named space** (slot: overlay, the link's context menu, shown by another view's menu;
here a demo menu). The control itself is the sentence. Silent after.
```text
┌ Open link in ───────────────────────────┐
│ ■ Halden onboarding · Studio             │   ← same space as here, first
│ ● General · Personal                     │
│ ⬢ Halden SSO · Halden (client)           │
│ ─────────────────────────────────────── │
│ Open in a Glance                         │
└──────────────────────────────────────────┘
```
Keys: ↑↓ Enter; Escape closes. Words on screen: exactly the lines above.

**Resolved, inherited** (quiet state; the deliverable). Page loads. Band empty. Nothing else. ⌥⌘O shows
`This opened here because you clicked it here · Studio` for 8 s (so the keyboard user can always ask).

**Resolved, rule-selected** → the 23 line (see 23). **Resolved, General external fallback** → 22.

**Hazard refused (gated)**: band line, not transient (stays until acted on):
`Not opened — the link has a password in it.  [Open without the password]  [Dismiss]`.
**Advisory guest preview (gated)**: band line over a guest page:
`Opened as a guest — the link was shortened by a site you never visited.  [Open in General · Personal]  [Keep browsing as guest]`.
**Session selection (gated)**: no surface of its own; the identity plate (frame) names the sign-in. If the
pair is not allowed: 21 with the candidates being sign-ins, same sentence `Open in Halden onboarding · Studio as i.radu@…`.

**Suggested** (needs `answers`; `data-ai-feature="sweep"` until the integrator names a classifier id — R-a1):
`Looks like Halden onboarding · Studio.  [Open there]  [Not this time]` in the band, transient 8 s. It never
applies itself. Gone with Answers off.

**Conflict** → 21. **Deferred to Glance/Scratch**: band `Opened as a Glance in General · Personal — nothing
matched this link.  [Undo]  [Change…]`. **Run target**: band (frame already hatches the window):
`Opened in a throwaway space for the Run “Vendor check” — from Halden onboarding · Studio.` No buttons; Stop
stays the frame's. **Provider Thread continuation** (needs `answers`, `data-ai-feature="provider"`):
`Opened in Halden onboarding · Studio — continuing the Thread “Vendor check”.  [Undo]`.

Keys for band lines everywhere: F6 reaches the band (R-a2 if the band is not in the frame's F6 cycle); Tab
moves across its buttons; Escape dismisses; ⌥⌘O focuses it or recalls it after it expired.

### 21 — Route conflict prompt (dialog)

One list of candidates (`data-choice-set`), each row is **Open once**. Footer: three mode buttons + Cancel.
Pressing a row opens once there. **Always** and **Glance** change the verb of the rows, never add rows.

**Conflict between explicit sources / Cross-Profile candidate** (main):
```text
┌ Where should this open? ───────────────────────────────────┐
│ app.slack.com/client/T02/C05 · from Slack                   │
│                                                              │
│ ■ Open in Halden onboarding · Studio                         │
│   you chose this for slack.com (3 Oct)                       │
│ ● Open in Lisbon move · Personal                             │
│   the link asked for this space                              │
│                                                              │
│ [Always for slack.com…]   [As a Glance]            [Cancel]  │
└──────────────────────────────────────────────────────────────┘
```
Focus lands on the heading, never on a candidate (a cross-Profile row is never default-focused). Tab → first
row; ↑↓ between rows; Enter = open once; Escape = Cancel (focus returns to the link). No row is pre-selected.

**Same-Profile, different-space conflict**: rows `Open in Halden onboarding · Studio` and
`Open in Async runtime · Studio`; one helper line under the list, 12 words:
`Both are Studio spaces: same sign-ins and extensions, different windows.`

**Unavailable candidate**: the row is a disabled button with the same sentence plus
`— not now: Halden (client) is signed out`. It is in the Tab order and announced.

**Low confidence**: heading `Nothing matched this link.`; Glance verb on by default; rows are the General
spaces: `Glance in General · Personal`, `Glance in General · Studio`; footer `[Open fully instead]` toggles the
verb back; `[Cancel]`. The Glance row of the current Profile is first, still not pre-selected.

**Remember scope preview** (after `[Always for slack.com…]`): rows become future tense, Always is a two-step.
```text
│ Links from slack.com (and everything under it) will open in… │
│ ■ Opens in Halden onboarding · Studio                        │
│ ● Opens in Lisbon move · Personal                            │
│ You can change this later under Where links open.            │
│ [Back]                                              [Cancel] │
```
Enter on a row = save the rule and open. Escape = Back (one step), then Cancel.

**Once chosen**: dialog closes; nothing remembered; the 23 line does **not** show (the person chose; silent).
**Cancelled**: dialog closes, nothing changes, focus returns to the invoking link; `ctx.announce('Nothing opened')`.

### 22 — External link handoff (overlay: Window Glance)

Header = the sentence with the `links.external` control inside it (`data-setting="links.external"`).
```text
┌──────────────────────────────────────────────────────────────┐
│ From Slack · Opened in General · Personal ▾  — no rule for    │
│ slack.com yet                                           [×]  │
│ ──────────────────────────────────────────────────────────── │
│ (page)                                                       │
└──────────────────────────────────────────────────────────────┘
```
`▾` menu (`data-choice-set`, radio items): `A Glance in General ✓ · for links from every app` · `Studio` ·
`Personal` · `Ask each time`. Choosing shows the toast `Links from other apps open in Studio now · Undo`.
Escape closes the Glance and returns focus to the source app (in the prototype: to the page). F6 → header.

**Default: Window Glance in General** = the header above, no second line. **First-week onboarding cue** (once
ever): one extra line under the header, `data-setting-entry="routes"`:
`Links from other apps open in General until you pick a space for a site.  [Open once in…] [Always for slack.com…] [Keep General]`
`Open once in…` and `Always…` open the 21 sheet over the Glance (in the matching mode). `Keep General` removes
the line for good. **Saved compatible rule**: header `From Slack · Opened in Halden onboarding · Studio — you
chose this for slack.com (3 Oct)  [Undo] [Change…]` (the 23 line is the header; no band). **Conflict or
ambiguity**: the Glance opens empty with the 21 sheet over it. **Dunton is not the default browser**: the cue
line reads once `Dunton is not your default browser; links sent to it still open here.  [Make it default] [Not now]`.
**Unsafe or unusual scheme**: no page; the header reads `From Terminal · Not opened — the link has a password in
it.  [Open without the password]  [Close]`. **Flagged link → guest preview (gated)**: header `From Mail · Opened
as a guest — the link was shortened by a site you never visited.  [Open in General · Personal]  [Keep browsing as guest]`.
**Site-to-persona preference (gated)**: the header's Profile part gains the sign-in: `… · Personal (ilinca.radu@)`;
`Open as…` lives in the `▾` menu as its last item. **Duplicate URL**: the existing Glance comes forward; toast
`Already open here`. **Main Window closed**: same Glance alone; the frame renders no main window behind it.

Difficult state: long names. Order is fixed `From <app> · Opened in <space> · <Profile> — <why>`; `<why>` is
the only part that truncates (ellipsis, full text in the tooltip and the accessible name).

### 23 — Resolved-route announcement and undo (chrome-band)

```text
┌─ chrome (frame) ───────────────────────────────────────────────────────────────┐
│ ■ Opened in Halden onboarding · Studio — you chose this for slack.com (3 Oct)   [Undo] [Change…] │
└─ page ───────────────────────────────────────────────────────────────────────────┘
```
Transient 8 s, pauses on hover/focus, `role=status`, one `announce()`. Never takes focus. `[Undo]` goes back to
the source Window or app, keeps the rule, toast `Back in General · Personal. The rule for slack.com is kept.`
`[Change…]` menu (`data-setting="routes"`, `data-choice-set`):
`Always open here ✓ · saved by you 3 Oct` · `Ask each time for slack.com` · `Forget this rule` · `All rules…` (→ 24).
Two ways to reach a rule, both from the line that fired it.

**Announced, cross-Profile**: `Opened in Halden onboarding · Studio — from General · Personal; you chose this for
slack.com (3 Oct)  [Undo] [Change…]`. **Announced, same Profile**: `Opened in Async runtime · Studio — from
Halden onboarding, same Studio sign-ins; you chose this for linear.app  [Undo] [Change…]`. **Announced,
General fallback**: `Opened in General · Personal — no rule for slack.com yet  [Change…]` (no Undo: no source
Window). **Undo available**: the `[Undo]` button, until the line expires. **Undo used**: toast
`Back in General · Personal. The rule for slack.com is kept.  [Forget it]`. **Rule paused or deleted from
here**: `Ask each time` or `Forget this rule` → `ctx.settings.set('routes', value, { site, say })`; the frame's
toast carries Undo. **Repeated matching routes**: the line stays and counts in words: `Opened 3 links in Halden
onboarding · Studio — you chose this for slack.com`; a different destination always gets its own line, never a
count. **Expired**: band empty. ⌥⌘O recalls the last line for 8 s (`Opened in … 4 min ago`).

Keys: F6 → band; Tab Undo/Change; Enter; Escape dismisses and returns focus where it was; ⌥⌘O focus/recall.
Difficult state: 960 × 700 One row → the `<why>` clause truncates first, then the `— from …` part; the space ·
Profile part never truncates.

### 24 — Saved route rules (page)

```text
Where links open                                         [Test a link…]
Links you click stay in the space you are in. Links from other apps open in
General until you save a rule. Every rule is a sentence you can pause or delete.

Links from other apps  Open in General · Personal (a Glance)  [Change ▾]

■ Halden onboarding · Studio                                      3 sites
  slack.com                    opens here · last used today 10:42
  linear.app/halden            opens here · last used 2 days ago
  figma.com                    paused — would open here
● General · Personal                                              2 sites
  nytimes.com                  opens here · last used Monday
  booking.com                  opens here · never used yet
```
Each row is a button (same kind, grouped by Heft); Enter → **Rule detail**; `⋯` appears on hover/focus with
`Pause` / `Change…` / `Delete`. Shift+F10 on a row opens the same menu.

**No rules** (quiet): heading + the two explanatory lines + `[Test a link…]` + the `Links from other apps` row.
No empty-state picture. **Rule list**: above. Groups past the second are collapsed to their header + count at
rest (`▸ 12 sites`); Enter expands. **Rule detail** (inline below the row, no box):
```text
  slack.com (and everything under it)
  Opens in Halden onboarding · Studio · saved by you 3 Oct 2026 · last used today 10:42 from Slack
  Matches: app.slack.com/client/…, slack.com/help     Does not match: slack-files.com
  [Pause]  [Change…]  [Delete]  [Test a link…]
```
**Editing / scope preview** (`[Change…]`): two fields, live preview sentence updates as you type:
`Site [slack.com      ]  Opens in [Halden onboarding · Studio ▾]` → `Links from slack.com and everything under it
will open in Halden onboarding · Studio.` `[Save] [Cancel]`. The picker lists only usable spaces, each with its
Profile; a Profile alone is not a choice. **Paused**: row text `paused — would open here`, `[Resume]` in the
menu; shown with a strikethrough-free, text-only state. **Temporarily unavailable**: `waits — Halden (client) is
signed out`. **Retired-space target**: group header `Async runtime · Studio — space removed`; each row
`needs a new space  [Pick a space] [Delete]`. **Deleted Profile**: belongs to the Profile-deletion dialog
(Identity cluster); my contribution is one sentence block it embeds: `Deleting Personal also deletes 2 rules:
nytimes.com, booking.com. Links from those sites will open where you click them.` **Conflicting rules**: a
first group `Two rules disagree` with both sentences and `[Keep this one]` on each; nothing is ordered for the
person. **Last fired**: the `last used …` clause in the row and the `from Slack` source in the detail.

`[Test a link…]`: a field; typing `https://app.slack.com/x` shows `Would open in Halden onboarding · Studio —
rule for slack.com` live. Keys: Tab to the list, ↑↓ rows, Enter detail, Escape closes detail, Shift+F10 menu.

## 3. Moments of need

**`routes` — Links from this site** (owner 23). Values: here · ask · none (per site).
- Primary: 23 · announced · "why did this open in Halden?" → the line says why. Pointer: `[Change…]` →
  `Ask each time for slack.com` (2 clicks). Keys: `F6` (band), `Tab`, `Tab`, `Enter`, `ArrowDown`, `Enter`
  (or `⌥⌘O`, `Tab`, `Enter`, `ArrowDown`, `Enter`). Menu shows value and source: `Always open here ✓ · saved by
  you 3 Oct`. Undo: the frame toast. Expect `{ value: 'ask', scope: 'site', site: 'slack.com' }`.
- 23 · expired · "that opened in the wrong place a minute ago": `⌥⌘O` recalls the line; same path.
- 22 · saved rule · the Glance header carries the same `[Change…]`; same path, F6 → header first.
- 24 · list · row `⋯` → `Delete` (2 clicks; keys: `Tab` to row, `Shift+F10`, `ArrowDown ×2`, `Enter`). Fallback:
  Settings › Where links open, filtered to the site (integrator page).

**`links.external` — Links from other apps open in** (owner 22). Values: glance · studio · personal.
- Primary: 22 · rest · "Slack links should open in Studio": header `Opened in General · Personal ▾` →
  `Studio` (2 clicks). Keys: `F6`, `Enter`, `ArrowDown`, `Enter`. Menu shows `A Glance in General ✓ · for links
  from every app`. Toast with Undo. Expect `{ value: 'studio', scope: 'browser' }`.
- 24 · list · the `Links from other apps … [Change ▾]` row (1 click after the page is open).
- Not this row: `Always for slack.com…` on the cue makes a `routes` rule for one site, on purpose; the cue
  names both so the person sees "this site" and "every app" side by side once.

Palette (Backstop): `Where links open` (exists), `Links from other apps` (exists), plus `Where did this open?`
(R-a3: a command that summons 23's recall state). Settings search finds both rows by their `need` phrases.

## 4. Per frame

- **Tab strip / Vertical tabs**: band under the address row, page-wide (`--page-x/--page-w`), one line.
- **Sidebar only**: the band spans only the page area, not the sidebar; the dialog centres over the page area,
  not the window.
- **One row**: the address is short; the band keeps one line and truncates `<why>` first. At 960 × 700 the 21
  sheet is 400 × 220 and the 22 Glance is 560 × 380. The 24 page collapses `last used` into the detail only
  below 1100 px.
- Minimal level: identical; space names may be General-only. AI off: Suggested and Thread-continuation
  states do not exist (`needs`, `data-ai-feature`); no text names them.

## 5. Heft estimate (v1 budgets; dialog low→high controls 2→5, words 15→50)

| View · state | Surface | Estimate | Band | Biggest cost |
| --- | --- | --- | --- | --- |
| 20 inherited (rest) | none | +0 to the frame | green | — |
| 20 suggested (busiest, heaviest config) | band | ≈ 7 | green | words 12 |
| 21 cross-Profile conflict (main) | dialog | ≈ 26 at 1440, ≈ 30 at 960 | amber | controls ≈ 4.6 grouped (rows 2 + footer 3 as one kind), territory at 960 |
| 21 remember preview (busiest) | dialog | ≈ 29 / 31 at 960 | amber | words ≈ 38 |
| 22 default (rest) | overlay | ≈ 9 | green | territory of the Glance itself |
| 22 first-week cue (busiest) | overlay | ≈ 17 | green | words ≈ 30, three cue buttons |
| 23 announced (main) | band | ≈ 8 | green | words 14, two buttons |
| 23 cross-Profile long names, One row 960 | band | ≈ 10 | green | small share 0 (never below 13 px; truncate instead) |
| 24 no rules (rest) | page | ≈ 9 | green | words ≈ 45 |
| 24 six rules | page | ≈ 20 | green | words ≈ 95, choices 3 |
| 24 thirty rules (busiest) | page | ≈ 31 | amber | words saturate; choices 6 per open group; controls ≈ 13 grouped |

Biggest cost cluster-wide is the dialog's control budget (2→5): 21 is amber by design. Hues: 0 extra
everywhere (Profile marks are identity; no coloured stripes). Nesting: 0 (rows are separated by space, the
detail is inline, the dialog is the only box). Signals: 0.

## 6. Risks and what I cut first

1. **21 at 960 is amber-high.** A reviewer will say the sheet is a settings dialog mid-navigation. First cut:
   the `<why>` sub-line under each candidate becomes a tooltip/accessible description (−10 words); second cut:
   `[As a Glance]` moves into the Low-confidence state only (−1 footer control).
2. **Band not in the F6 cycle, or band budget undefined** (§7 lists no `chrome-band` row). I score it against
   the overlay band. If the integrator refuses R-a2, ⌥⌘O remains the keyboard path and I lose InPlace points.
3. **The 65-year-old and the `▾` in the Glance header.** A menu button inside a sentence may not read as a
   control. Cut: render it as `[Change where]` text button after the sentence.
4. **`Always` two-step** may read as "it did not work" to the Chrome newcomer. Cut: keep the two-step but
   change step 2's heading to a question `Always open slack.com links in…?` so it reads as the next step.
5. **24 with 30 rules** sits amber on words. Cut: drop `last used` from rows entirely (detail only) and
   collapse every group except the one that fired last.
6. **⌥⌘O** is a new chord; if it clashes in review, fall back to the palette command only.

Requests for `core/REQUESTS.md` when code starts: R-a1 classifier `data-ai-feature` id; R-a2 band in the F6
cycle + a `chrome-band` Heft row; R-a3 `Dunton.command` for `Where did this open?`; R-a4 `DN.rules` fixture
(6 and 30 rules, one paused, one accepted-correction, one unavailable, one retired, two conflicting) and
`DN.external` (source app, URL, duplicate).

## 7. Build (API 1.1, 2026-10-29) — where the code departs from the notes, and why

Files: `routing.a.js`, `routing.a.css`, `routing.a.paths.js` (one module for 20–24; no shared file needed).

- **22 header has two inline controls, not one.** The integrator split "Links from other apps" into two rows
  (`links.external`: a Glance · a tab; `links.externalSpace`: which General). The sentence reads
  `From Slack · Opened as [a Glance ▾] in [General · Studio ▾] — no rule for figma.com yet`. Risk 3 of § 6 is
  now live; the cut (one `[Change where]` button) stays ready if reviewers trip on it.
- **`routes` values changed** (`ask` · `none` · `Always open in <space>`; no `here`). The Change… menu therefore
  says `Stop opening here · ask each time`, `Stop opening here · no rule`, `Open in another space…` (→ 21 in its
  Always mode), `All rules`. Same four items in 24's row menu plus Pause/Resume.
- **One Undo on screen.** After a pick in Change…, the band line hides (22: its Undo goes away) so the frame's
  toast carries the only Undo. Reach's undo replay found the clash; the design said nothing about it.
- **Conflict scenarios use the fixtures** (`DuntonData.rules`, `external`): Slack → figma.com with `rule-figma`
  for cross-Profile; Slack → github.com/tokio-rs with `rule-tokio` for same-Profile; Linear → GitHub PR for the
  General fallback; Mail → idealista for the unavailable candidate (Halden SSO signed out). The 24 "two rules
  disagree" state pairs `rule-tokio` with a site rule for github.com that is not in the fixtures (R-24a-1 below).
- **Suggested** is tagged `sweep` (integrator ruling); **Thread continuation** needs both `threads` and `provider`
  on (gone.cjs caught the word "Thread" with Threads off).
- **24 rows carry an aria-label** (`figma.com: opens here · last used today 13:04`) so the Reach path can name
  them; the `⋯` button shows on hover, focus and when the row is open.
- **21 keeps focus** (Tab wraps inside) and is a `dialog` slot: measured against ≤ 32 as the coordinator said.
- **24's Profile-deletion state** is a `dialog` slot state of 24 (the real flow belongs to the Identity cluster).

Requests filed: R-24a-1 (a second github.com rule in `DuntonData.rules` so the conflict state reads from data).

### Measured (run of 2026-10-29, `measure.cjs`; window at the quiet state is the frame in General · Studio)

| View | Rest, Tab strip 1440 | Quiet across frames | Worst state | Reach (pending Cold) |
| --- | --- | --- | --- | --- |
| 20 | 10.4 green (window; band empty) | 9.5–11.2 | `signin` 29.1 amber (dialog, sidebar 960); `guest` band 22.8 amber | — |
| 21 | 10.4 green (window; dialog closed) | 9.5–11.2 | `same` 31.3 amber (dialog ≤ 32), `remember` 31.3, `cross` 26.7, `unavailable` 27.1 | — |
| 22 | 4.5 green (overlay) | 4.5 | `unsafe` 24.5 amber (overlay); `cue` 9.6 | links.external 93 · links.externalSpace 93 |
| 23 | 10.4 green (window; band empty) | 9.5–11.2 | `same` 22.3 amber (band ≤ 30); `cross` 17.3 | routes 95 |
| 24 | 2.5 green (page, no rules) | 2.5 | `last-fired` 23.1 green; `list` 10.6 | routes (row menu) 88 |

Amber reasons: 21 sits on the dialog's control floor (2 candidates + Always + Cancel = 4 → 12 of 18 points) plus two
why-clauses; the same-Profile case adds the one line that says the two spaces share Studio's sign-ins. 23 `same`
names two spaces and the shared sign-ins in one line. `guest` and `unsafe` are refusals: they must name the signal and
offer the way out. Cuts applied from § 6 during the build: the why-clauses lost the site where the URL is on screen
(21), the sheet went to 380 px, and `As a Glance` left the ordinary question (it stays the first choice in `low`).
The ⌥-click menu for a deliberate open shrank to three items (this space · another space… · a Glance) and no longer
opens at rest: the empty band is the deliverable. Empty states (`inherited`, `deliberate`, `closed`, `cancelled`,
`expired`) set their scene in General · Studio because the frame alone in a Project space at the heaviest config is
20.1–20.3 (R-23a-1); this is a frame number, not a routing one.

