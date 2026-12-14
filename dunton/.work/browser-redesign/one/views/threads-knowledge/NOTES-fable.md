# Threads & Knowledge · Fable (letter a) · views 06, 16, 18, 19

Design only. No code until `core/API.md` freezes. Words below are the exact on-screen words.

## 1. Mechanism: one line, one sheet

Every item in this cluster (a Thread, a kept page or passage, a note, a decision, a Team guide, a connected
ChatGPT/Claude Project, a proposal waiting for review) is **one plain line**: its title, then at most **one trailing
phrase** in dimmed text, and nothing else. The trailing phrase is shown only when it says something the surrounding
heading does not already say **and** that changes what the person can do or should know right now: `· ChatGPT`,
`· Team Design, v3`, `· needs sign-in`, `· changed since kept`, `· waiting for you`. No icons for provider, scope or
status; no chips; no dots; no second line. Every fact about an item lives in **one sheet, always the same shape**,
opened from the line (click the title's `⋯`, right-click, `Shift+F10`, or `⌃I`): *What it is · From · Now · Used by*,
then at most three actions. The same sheet opens from a Thread tab, a Library row, a Team result and a connected
Project. Status is words; the words sit in the same slot every time; the sheet is the only place that explains them.

Why this beats the obvious alternative (a provider icon + Project badge + scope pill + status dot on each row): on
40 rows that is 160 things to decode, four colour families, and four small-text styles; it is exactly the cluster's
top bloat risk (synthesis § 3). A heading already names the scope ("Threads" under the Project's name; "Team Design"
as a chosen filter), so the row only states what differs. One sheet means a newcomer learns one shape once; a screen
reader hears `Pricing page copy, ChatGPT, needs sign-in` as one sentence; the 65-year-old never reads 11 px.

Three rules that carry the mechanism into every state:
1. **Status is a phrase, not a mark.** Even activity ("replying…", "waiting for you") is words, announced once.
2. **Undo, not confirm.** Keep, archive, unlink, connect and pin all show a band `… · Undo` for 10 s. Only a
   write that reaches other people (Share with Team) has a review page before it; nothing in the cluster has a dialog.
3. **The Library is the one place.** Project Knowledge (16), Team knowledge (18) and connected Projects (19) are
   sections of one page; the Threads rail (06) is the Project panel. There is no second list, store or stack anywhere.

Slots: Thread tab + content → `page` (the provider page or a Dunton state page). Threads rail → `panel`. The sheet →
`overlay` (anchored to the row, like a menu). Library, connect flow, share review → `page` in a tab. Receipts →
`chrome-band`. Dialogs: none.

## 2. Per view

Legend: `[ ]` button · `( )` radio · `▸` row with a sheet · dimmed text in `‹ ›`. Wireframes at 1440×900, Tab strip.

### 06 · LLM conversation tabs

**The Thread tab (frame, via `ctx.shell`).** Glyph: one neutral speech-bubble `DK.icon('thread')` for every
provider (no favicon, no brand colour; greyscale-safe). Title = the Thread's title, end-ellipsis. Trailing phrase only
when there is one, only in frames with room (Vertical tabs, Sidebar only, One row ≥ 160 px); in the Tab strip it goes
to the tooltip and the sheet. Hover tooltip: `Pricing page copy — ChatGPT, Halden onboarding`.

```
Tab strip:  [▢ figma.com Pricing] [◌ Pricing page copy] [▢ Linear] [◌ Onboarding emails ‹waiting›] ...
Vertical:   ◌ Pricing page copy
            ◌ Onboarding emails           ‹waiting for you›
            ◌ Brand voice questions       ‹needs sign-in›
```

**Threads rail (panel, ⌃\).** The Project panel. Top row is chrome (B24): `Home` `Knowledge`, no heading, no count,
fixed. Then `Threads` with the 5 most recent, and the search field reaches the other 35 (Miller: search, not scroll).

```
┌ Halden onboarding ───────────────┐
│ Home   Knowledge                 │   ← chrome row (B24), never moves
│                                  │
│ Threads                 ‹40›     │   ← count is text in the heading, no badge
│ Search threads                   │   ← input; "/" focuses it when the panel has focus
│ ▸ Pricing page copy              │   ← active: same style as the active tab
│ ▸ Onboarding emails  ‹waiting for you›
│ ▸ Brand voice questions ‹needs sign-in›
│ ▸ Week-3 survey wording          │
│ ▸ Legal copy for consent screen ‹in another window›
│ Earlier…                         │   ← link: expands by day (Yesterday, This week, Older), ≤ 9 per group
│                                  │
│ Ask about Halden onboarding…     │   ← one line, opens the palette's Ask (07). data-ai-feature=threads
└──────────────────────────────────┘
```

Keys in the rail: `↑↓` move, `Enter` open or focus, `⌃I` / `Shift+F10` sheet, `Esc` back to the page. Typing in
Search filters the 40; `Enter` on a result opens it; `Esc` clears. The rail is a `role=list`; each row's accessible
name is title + trailing phrase + provider ("Onboarding emails, waiting for you, ChatGPT").

| Required state | What changes (and only this) |
| --- | --- |
| Thread in the rail | a row; opening it costs no tab until `Enter`. Never styled like a Run composer's chip row (17d). |
| Command-originated | 07's Ask shows the first reply in the palette, then opens the tab; the rail gains a row at the top. Nothing else. |
| Open / active | an ordinary tab; the page is the provider's page (or Dunton's transcript when an adapter continues it). Pin, reorder, split, close, `⌘W`, `⌘⇧T` as web tabs. |
| Already open | `Enter` focuses the existing tab in this space. Row in another window: `‹in another window›`; `Enter` focuses that window. Never a duplicate in the same space. |
| Streaming or attention | trailing `‹replying…›` then `‹waiting for you›`, adapter-reported only. One `aria-live=polite` sentence: "Onboarding emails: waiting for you". No animation, no dot. |
| Reference-only | trailing `‹links only›`; the tab shows the state page below. |
| Provider unavailable / sign-in | trailing `‹needs sign-in›` or `‹can't reach ChatGPT›`; state page below. Dunton never checks cookies; it reports the adapter's words. |
| Externally missing | trailing `‹gone from ChatGPT›`; state page below; the record stays until the person archives it. |
| Restored | 14 reopens the tab; the same rules apply. An unsent draft is never sent; nothing of this view adds UI. |

**State page (page slot, inside the Thread's tab)** — one shape, four sets of words, centred, ≤ 30 words:

```
            Pricing page copy
            ‹ChatGPT · Halden onboarding›

            This conversation stays in ChatGPT.           ← one sentence from the table below
            [Open in ChatGPT]  [Try again]                ← ≤ 2 buttons from the table below
            Where this came from                          ← link: opens the sheet
```

| State | Sentence | Buttons |
| --- | --- | --- |
| Reference-only | This conversation stays in ChatGPT. Dunton keeps the link and lets you keep passages here. | Open in ChatGPT · Keep a passage |
| Sign-in needed | ChatGPT needs you to sign in before this conversation can open here. | Sign in at ChatGPT · Try again |
| Can't reach | Can't reach ChatGPT right now. | Try again · Open in ChatGPT |
| Missing externally | ChatGPT no longer returns this conversation. Dunton still has the record from 3 Oct. | Leave it in the Project · Archive |

**The sheet for a Thread (overlay, anchored to the tab or row; `role=dialog`, focus on the title, `Esc` returns focus):**

```
┌──────────────────────────────────────────────┐
│ Pricing page copy                          × │
│ Thread, kept with Halden onboarding          │   What it is
│ From ChatGPT, Project "Halden research"      │   From
│ Now: needs sign-in to ChatGPT                │   Now (line absent when nothing limits you)
│ Used by: a note from 12 Oct                  │   Used by
│ [Open in ChatGPT] [Keep a passage] [Archive] │
│ Threads on · same as Studio                  │   footer, data-ai-feature=threads
│ Turn off in this Project · Turn off in Studio│   data-setting (see § 3)
└──────────────────────────────────────────────┘
```

Difficult: 40 Threads → 5 + search; 14 mixed tabs → Thread tabs differ only by glyph and title, like any tabs;
long title `Draft reply to the Danish regulator about the consent screen's second paragraph` → end-ellipsis at the
row width, full in tooltip and sheet; provider down for all 12 → the rail shows `‹can't reach ChatGPT›` on each
affected row and **one** line under the heading `ChatGPT is unreachable · Try again`, rows stay openable to their state page.
Quiet: panel closed, one Thread tab open → frame unchanged except one glyph.

### 16 · Project Knowledge (page in a tab; entry = `Knowledge` in the panel's chrome row, `⌥⌘K`, palette "Knowledge")

```
┌ Halden onboarding · Knowledge ──────────────────────────────────────────────┐
│ Search what this Project kept                                  ⋯           │  ← input; "/" focuses; ⋯ = page menu
│                                                                            │
│ For your review ‹3›                                                        │  ← section only when ≥ 1 item
│ ▸ "Pricing starts at 29 €/month"            ‹proposed by Run "Pricing sweep"›  data-ai-feature=runs
│ ▸ figma.com/pricing                          ‹changed since kept›          │
│ ▸ Note from 3 Oct and Decision 12            ‹disagree›                     │
│                                                                            │
│ Kept pages ‹6›                                                             │
│ ▸ Figma pricing page                         ‹figma.com›                   │
│ ▸ Competitor onboarding, Mews                ‹mews.com, 2 passages›         │
│ Notes ‹4›                                                                  │
│ ▸ Why we chose email-only sign-in                                          │
│ Decisions ‹2›                                                              │
│ ▸ D-12 Consent screen is one page            ‹replaced 12 Oct›             │
│ Sources ‹1›                                                                │
│ ▸ ChatGPT Project "Halden research"          ‹12 conversations, checked today›  (19) data-ai-feature=provider
│   Connect a ChatGPT or Claude Project…                                     │  (19) data-ai-feature=provider
└────────────────────────────────────────────────────────────────────────────┘
```

Rules: groups are separate lists, each ≤ 6 rows at rest with `More…` (one `data-choice-set` is one group). Headings
are 13 px, counts are text. Rows show nothing but title + one phrase. Search blends all groups and keeps the group
headings; it never sends the query anywhere (and says so nowhere, because nothing suggests it would). Selecting rows
(`⌘`-click, `Shift+↓`, `Space`) shows one bottom line: `3 selected · Use in a Run · Export… · Clear` (Run entry
`data-ai-feature=runs`). Page `⋯` menu: `Open the Project folder on this Mac` (26), `Share with Team Design…` (18).

| Required state | Design |
| --- | --- |
| No Project | page says `Pick a Project to see what it kept.` `[Project Home]`. Never guesses from tabs or history. |
| Empty Knowledge | `Nothing kept yet. Knowledge is what you choose to keep here: pages, passages, notes, decisions, answers. Press ⌘D on any page to keep it.` Plus, when an eligible page is open: `[Keep "Figma pricing page"]`. |
| Browse and search | the wireframe. Typing filters; groups persist; `Enter` opens the first row. |
| Command handoff | palette "know pricing" opens this page with `pricing` in the field and the Project intact. An Ask handoff moves only the selected rows (the selection line's `Use in a Run`). |
| Keep page / passage / note | `⌘D` (replaces bookmark in Standard) or `Keep in Project` from the page's context menu → chrome-band receipt, exact object named: `Kept the page figma.com/pricing in Halden onboarding · Undo · Add a note` / `Kept a passage from figma.com/pricing in Halden onboarding · Undo · Add a note` / `Saved a note in Halden onboarding · Undo · Open`. A proposal is never called "kept". |
| Knowledge Inbox | `For your review` group. `Enter` expands the row in place (a rule line, not a box): `From Run "Pricing sweep" · 2 sources · confidence: medium` then `[Accept] [Edit] [Not now] [Reject]`. Accept → band `Accepted · Undo`. |
| Accepted / superseded / expired / rejected | trailing `‹replaced 12 Oct›` `‹expired›` `‹rejected›`; the sheet's *Now* line links `Replaced by: D-14`. Nothing disappears. |
| Duplicate / related / stale / conflicting | trailing `‹same as Figma pricing page›` `‹changed since kept›` `‹disagree›`; the sheet shows the pair and `[Keep both] [Keep this one] [Open both]`. Nothing merges by itself. |
| Agent or automation result | only as `For your review` rows with `‹proposed by Run …›`. Acts off → the rows and the group are gone. |
| Use in a Run | selection line → 17d names the exact ids, executor, egress, budget before any grant. |
| Later shared-domain handoff | § 18. |
| Export / mirror selection | selection line `Export…` → 25. |
| Vault handoff | page `⋯` → `Open the Project folder on this Mac` → 26; a changed file comes back as a `For your review` row `‹edited outside Dunton›`. |

**Knowledge presence (B25).** A kept page shows one tick after the address in the address field (`✓ kept`, text,
frame via `ctx.shell`) and a thin margin mark beside a kept passage. Both open the same sheet: *What it is: Page,
kept 3 Oct by you · From figma.com · Now: changed since kept · Used by: 2 notes*. No arrival whisper (it is a second
cue for the same fact); no tab-rail tick.

Difficult: 400 items → search + `More…`; 0 results → `Nothing in Halden onboarding matches "refund". Only this
Project is searched.` (adds `Team knowledge joins when your Team connects it.` while 18 is not configured — this is
18's Project-only explanation, shown at the moment of need, not at rest).

### 18 · Scoped knowledge domains (the same Library page)

When at least one Team or company domain is connected, a scope row appears under the search field, nothing else changes:

```
│ Search what this Project kept                                  ⋯           │
│ (•) This Project   ( ) Team Design   ( ) Halden (company)   ( ) All        │  ← radiogroup, data-choice-set, ←→ moves
│ Guides ‹Team Design, 8›                                                    │  ← group heading carries the owner
│ ▸ Brand voice                                 ‹v3, 12 Oct›                 │
│ ▸ Consent screens we have shipped             ‹v1, new version v2›         │
```

Owner is the group heading, so rows carry only version and what changed. In `All`, groups are `This Project`,
`Team Design`, `Halden (company)`, each ≤ 6 rows. Pin, keep and share go through the sheet:

```
│ Brand voice                                 × │
│ Team guide, Team Design, version 3            │
│ From Mara Lind, published 12 Oct, from 4 sources │
│ Now: version 4 is available                   │
│ Used by: pinned at v3 in this Project         │
│ [Open] [Pin version 4] [Keep a copy in this Project] │
```

| Required state | Design |
| --- | --- |
| Project-only Library | no scope row. The explanation appears only on an empty search (see 16, difficult). |
| Available domains | the scope row. `This Project` is the default and is remembered per View. |
| Shared result | the sheet above; `Keep a copy` makes a Project record with provenance; nothing becomes Memory by itself. |
| Command correction | palette "correct Brand voice" → opens the sheet with a fourth action `Suggest a correction` → page `Correction to "Brand voice" v3` (same page shape as Share, below). Never edits the Team copy in place. |
| Pin or use in a Run | `Pin version 4` → band `Pinned Brand voice v4 in Halden onboarding · Undo`. Selected shared rows join the selection line; 17d names them as shared references. |
| Project release to Team | page `⋯` → `Share with Team Design…` → page: `Share with Team Design` · `Included ‹3›` (rows) · `Left out ‹1›` · `Hidden words ‹2›` · `Who sees it: Team Design` · `Until: no end date ▾` · `[Send for Team review] [Cancel]`. Sending never publishes; the band says `Sent to Team Design for review · Undo`. |
| Published / superseded / withdrawn | trailing `‹published v1›`, `‹new version v4›`, `‹withdrawn by Team Design›`; sheet *Now* explains pins: `Your pin at v3 still works; no new readers.` |
| Conflict or access change | trailing `‹disagree›` (pair in the sheet, never an override) · `‹no longer available to you›` with sheet action `[Ask Team Design for access]`; cached text is never shown as current. |

### 19 · Provider Project binding (Library › Sources; `data-ai-feature=provider`, so gone with Answers off)

Entry: the Sources group's last line `Connect a ChatGPT or Claude Project…` → a page, three parts revealed in order on
one page (no wizard, no dialog), each part ≤ 40 words:

```
┌ Connect a ChatGPT or Claude Project ───────────────────────────────────────┐
│ A Dunton Project is yours. A ChatGPT Project stays in ChatGPT; connecting   │
│ keeps links to its conversations here. Nothing is copied yet.               │
│ Paste the Project's web address, or drop its export file                    │  ← input
│ ─────────────────────────────────────────────────────────────────────────── │
│ ChatGPT Project "Halden research"            ‹12 conversations, 3 files›    │  ← part 2, after paste
│ Put it  (•) in Halden onboarding   ( ) in a new Project "Halden research"   │  ← radiogroup
│ ─────────────────────────────────────────────────────────────────────────── │
│ Dunton will keep links to its 12 conversations, and show you its             │  ← part 3
│ instructions and 3 files before keeping any of them.                        │
│ Dunton will not read ChatGPT's cookies or send anything to ChatGPT.          │
│ [Connect]  [Cancel]                                                         │
└────────────────────────────────────────────────────────────────────────────┘
```

| Required state | Design |
| --- | --- |
| No Binding | the entry line and part 1. Without an adapter, the same page: paste or drop is the no-Connection path. |
| Source selected, destination undecided | part 2. Changing the radio writes nothing; `Cancel` leaves no trace. |
| Preview and consent | part 3, words as above. Direction is stated in plain words (`keep links`, `show you before keeping`); "live sync" is never written unless the adapter supports it, then: `Dunton will also check ChatGPT for changes when you ask.` |
| Bound / imported | band `Connected ChatGPT Project "Halden research" to Halden onboarding · 12 conversations added · Undo`. Sources row `▸ ChatGPT Project "Halden research" ‹12 conversations, checked today›`; Threads rail gains rows; no tabs open. Imported files are `For your review` rows `‹from ChatGPT Project›`. |
| Existing Binding | pasting the same address → the page says `Already connected to Halden onboarding.` `[Show it]` `[Connect a separate copy to another Project…]`. No duplicate. |
| Explicit refresh | sheet action `[Check ChatGPT for changes]` → page `Changes in "Halden research" since 12 Oct`: `2 new conversations` (rows) · `1 renamed` · `1 removed in ChatGPT, kept here` · `[Add the 2 new] [Not now]`. Removal never removes locally. |
| Reference-only / manual | trailing `‹links only›`; sheet *Now*: `ChatGPT cannot continue these here; links open in ChatGPT.` |
| Disconnected / error | trailing `‹can't reach ChatGPT›` or `‹needs sign-in›`; sheet *Now*: `Last checked 12 Oct.` actions `[Try again] [Sign in at ChatGPT] [Unlink]`. Unlink → band `Unlinked "Halden research" · your 12 conversations stay · Undo`. |
| Externally deleted | trailing `‹gone from ChatGPT›`; actions `[Leave as is] [Point to another ChatGPT Project…] [Archive the link]`. |

Sheet for a connected Project: *What it is: Connected ChatGPT Project · From: ChatGPT, connected 3 Oct by you · Now:
checked today, 12 conversations · Used by: 12 Threads, 3 files for review.*

## 3. Moments of need

Only one inventory row names this cluster: `ai.answers` (owner `06-threads`, off in place, on in Settings only). The
feature switches `ai.feature.threads` and `ai.feature.provider` are hidden rows; off means 06 and 19 are gone.

| Row | Moment | Where, in place | Pointer | Keys |
| --- | --- | --- | --- | --- |
| `ai.feature.threads` (project / profile) | 06 · Thread tab open · "I don't want AI in here" (primary) | sheet footer: `Threads on · same as Studio` then `Turn off in this Project` · `Turn off in Studio` (`data-setting`) | 1 right-click the Thread tab → `Where this came from`; 2 click `Turn off in this Project` → band `Threads off in Halden onboarding · Undo` | `⌃I` (sheet opens on title), `Tab`×4 to `Turn off in this Project`, `Enter`; `aria-live`: "Threads off in Halden onboarding" |
| `ai.answers` (profile) | same moment, person means all answering | sheet footer last line `Everything a model answers: Settings` (`data-setting-entry`) | 1 sheet; 2 link; 3 switch in Settings › Shape | `⌃I`, `Tab`×5, `Enter`, `Space` |
| `ai.answers` on | "turn on answers" | nowhere in place (`inPlaceForbidden`) | Settings only | `⌃,` type `answers` |

Expectation shown before the click: the footer states the effective value and its source, so "for this Project" and
"in Studio" are read as scopes. Undo flips back and keeps other scopes. Request to the integrator (`core/REQUESTS.md`):
let the 06 owner moment be satisfied by `ai.feature.threads` with `ai.answers` as the entry; turning the master off
from a tab would change reading help and Sweep too, which is a wrong idea of what will change.

Not settings, by design: Library search ranking (local only), scope default (remembered per View), check frequency
(explicit only, ADR-0033 spirit).

## 4. Per frame

- **Tab strip:** Thread tabs show glyph + title; trailing phrases live in the tooltip and the sheet (the frame
  announces `waiting for you` once via `aria-live`). Panel opens on the right of the window.
- **Vertical tabs / Sidebar only:** the tab row has room; the trailing phrase shows at the row's end, same dimmed
  style. The panel opens as a second column; under 1100 px wide it floats over the page instead (frame's call).
- **One row:** as Tab strip. The panel is the only way to see the rail.
- **960×700:** rail shows 3 recent Threads and no day headings; the Library hides the `Sources` group behind
  `More…` when a section is open; the connect page stacks the radios; the sheet is 300 px and never clips.
- Minimal: nothing of this cluster exists (no Projects, no panel content, `⌘D` is the ordinary bookmark).
- Standard + Answers off: Threads rail, `Ask…`, Thread tabs, Sources entry and 19 are gone; the Library keeps
  `For your review` only for `changed since kept` / `disagree` / `edited outside Dunton` rows (mechanics, not a model).

## 5. Heft estimates (v1 weights; raw guesses in brackets)

| View · surface | Rest | Busiest state | Budget | Biggest cost |
| --- | --- | --- | --- | --- |
| 06 · frame (Thread tab) | +0 over the shape reference | +0.5 (one trailing phrase) | ≤ 12 | words |
| 06 · panel (rail, 240 px) | ≈ 15 [territory .17, controls 8, words 28, choices 6] | ≈ 19 (40 Threads, provider down line, search typed) | ≤ 22 | territory |
| 06 · page (state page) | ≈ 3 [words 25, controls 3] | ≈ 4 | ≤ 25 | words |
| 06 · overlay (sheet) | ≈ 7 [words 40, controls 6] | ≈ 10 (footer + Now + Used by) | ≤ 20 | words |
| 16 · page (Library) | ≈ 13 [ink .25, controls 11, words 48, choices 6] | ≈ 21 (search, review group, selection line) | ≤ 25 | choices |
| 16 · chrome-band (receipt) | 0 (transient) | ≈ +2 to the frame while shown | frame | words |
| 18 · page (Library + scope row) | ≈ 14 | ≈ 24 (`All`, three groups × 6, headings with owners) | ≤ 25 | choices, words |
| 19 · page (connect) | ≈ 5 [words 30] | ≈ 11 (all three parts, 90 words) | ≤ 25 | words |
| Window, Library open, heaviest config (Vertical, Standard, Answers + Acts) | ≈ 28 | ≈ 34 | ≤ 32 / ≤ 45 | page choices |

Heaviest: 18 `All` search at 960×700 ≈ 24 (green edge); the window around it ≈ 34 (amber). First cut if red: `All`
shows ≤ 4 rows per group before `More…`.

## 6. Risks

1. **The trailing phrase is too quiet.** A reviewer may want `needs sign-in` to stand out. Cut first: nothing; the
   state page in the tab and the sheet repeat it. If refused, the phrase gains the ink colour, never a hue or dot.
2. **`⌃I` / `⌥⌘K` / `⌘D` claims.** `⌘D` as "Keep in Project" is Jakob's law for the Chrome newcomer but a surprise
   if they expected a bookmark; the band names the exact object and offers Undo. `⌃I` and `⌥⌘K` are not in REVIEW's
   clash table; the integrator confirms. Cut first: `⌥⌘K` (palette "Knowledge" and the chrome row suffice).
3. **Threads rail as the panel.** An Arc user expects the rail beside the tabs at all times. Cut first: nothing; the
   panel is one `⌃\` away and the Vertical/Sidebar frames show state phrases on the tabs themselves.
4. **No dialogs.** A reviewer may want a confirm on `Unlink` or `Archive`. The band's Undo is the answer; if refused,
   add a dialog only for `Archive` of a Thread that is gone from the provider.
5. **`ai.answers` in place.** My footer sets the Threads feature, not the master; `reach.cjs` may fail the owner row
   until the request in § 3 is accepted. Fallback: the footer's second line sets `ai.answers` at project scope with
   the words `Turn off all answers in this Project`.
6. **Scope row as radios.** Four options at once cost choices. Cut first: hide `All` until a Team search returned a
   result once; then three.

Requests for `core/REQUESTS.md`: (a) `ctx.shell.tab({ glyph, title, phrase, tooltip })` and a tab context-menu item
`Where this came from`; (b) address-field tick `✓ kept` via `ctx.shell`; (c) the `ai.answers` owner rule above;
(d) `DK.icon('thread')`.

## 7. Build log (2026-10-29, API 1.1) — where the build departs from the notes above

Files: `threads-knowledge.a.{js,css,paths.js}` (one module, four views). Checks: verify 960/0, gone 1760/0,
measure exit 0 (no red at any state), reach pending(85) on both `ai.feature.threads` moments (blocked only by
`fallback: undefined`: hidden feature rows have no Settings path and `reach.cjs` skips them → R-06a-1).

- **The sheet unfolds under its line** instead of floating beside it. One slot per view and the a11y contract
  ("Escape closes transient details and restores the invoking control") both point there. Same four lines, ≤ 3
  actions, same shape in the rail, the Library, a Team result and a connected Project. `⌃I`, Space, right-click
  or the row's `⋯` (visible on hover, focus and on the open Thread's row) unfold it; Esc folds and returns focus.
- **Thread state pages are the frame's `tabs.note`** (a core-issued one-line notice on the tab's own page with ≤ 2
  actions), not a page of mine. Trailing phrases go through `tabs.update`; the tab menu gets "Where this came
  from" (frame hook) which opens the rail with that Thread's sheet unfolded.
- **Library click = unfold; rail click = open.** A Library row is a record to inspect (its sheet's first action is
  Open); a rail row is a tab. Opening from the rail uses `tabs.open({ background }) + tabs.select` so the rail
  stays; opening a kept page from the Library uses `tabs.activate` (the Library tab stays in the strip).
- **Keep (B25)** is one control in the address box: "Keep this page" / "✓ Kept". Hooks can only route, so it opens
  the Library at `keep` with the receipt toast instead of a band in place; `⌘D` and `⌥⌘K` are not claimed
  (R-16a-1). The Library opens in its own tab (the router's `ensureViewTab`); 18's tab title is core's (R-18a-1).
- **Panel width 280 px (240 narrow)** by a scoped override of my own slot; the frame's 360 px cost 17 of 20
  territory points before a word was drawn (R-06a-2 asks for a knob).
- **Difficult state `busy`** no longer auto-expands the day groups (that was red, 42–45): the 40 Threads stay
  behind "Earlier…" (≤ 6 per day group) and search; the line under the heading says Claude can't be reached.
- **18 `access`** shows the Design team scope, not All (All with the conflict sheet open was 29 at 1440).
- **16 `export`** is a Project-only selection; 25's plan names anything reference-only or hidden.
- Minimal: every view renders one line ("Dunton shows just a browser here · Show Projects"). Answers off, or the
  `threads`/`provider` feature off: 06 and 19 render nothing and open no tab (`gone.cjs` clean).

Measured (Cream, comfortable, heaviest config; page/panel surface, strip 1440 → worst frame@width):
06 rail 18.6 → 25.4 sidebar@960 (amber: the panel's own footprint at 960); open 20.4 → 27.2; busy 20.7 → 27.5.
16 browse 12.6 → 18; inbox 21.5 → 26.2 sidebar@960; select/export 26.1 → 33.7 vtabs@960 (amber: one checkbox
per row plus the selection line); history 23.9; shared 24.5; vault 24.7 → 28.2. 18 result 9; available 2;
release 2.7. 19 consent 7.1 → 8.8; bound 9.7 → 10.2; others ≤ 9.3. Window with the Library open ≤ 38.3.
