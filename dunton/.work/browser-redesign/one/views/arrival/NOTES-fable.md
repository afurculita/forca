# Arrival · Fable (letter a) · views 00, 01, 08, 42

Design only. Built later against `one/core/API.md` once frozen. State ids below are the ones the code will use.

## 1. Mechanism: "Already set"

Every Arrival surface opens with one plain sentence that says what is **already true** ("Dunton is set up as just a
browser."), then shows the alternatives with the current one marked **Now**. Choosing applies at once and the sentence
rewrites itself; that sentence is the preview, the receipt and the undo in one. Leaving (typing an address, closing,
pressing Done) is a full answer and the question never returns. The same shape carries the whole cluster: a card in the
page for first run (00) and Shape settings (08); a list whose rows change tense (choose → writing → result) for import
(42); a single line under the chrome for the default-browser offer (01). No wizard, no progress bar, no checklist,
no toast of its own, no badge.

Why it beats the obvious alternative (a welcome wizard or a "finish setting up" checklist): a wizard asks and blocks; a
checklist leaves open loops that nag (Zeigarnik) and grows into a setup dashboard, the cluster's named bloat risk. A
statement has no open loop. The Chrome newcomer reads "done" and starts typing; the Arc user sees the picture of the
frame they want and clicks it; the 65-year-old never meets a modal; the screen-reader user hears one sentence, one
radiogroup, one button. Nothing is ever "incomplete".

Rules the whole cluster follows: options sit directly on the page (no wrapper card: nesting 0); selection is a 2 px ink
outline plus the word Now (hues 0); every word ≥ 13 px; only Tab, arrows, Space, Enter, Esc (no chords, so no clash
with REVIEW § keyboard); no hover previews, a change happens on click or arrow key only (see § 6 R3); AI off means
the words "Answers", "Acts" and feature names appear only inside Settings › Shape.

## 2. Per view

### 00 · First run (slot: `page`, the first tab; address field has focus; chrome is frame-owned Tab strip, Minimal)

**State `shape`** (first paint; Shape offered; Import offered). The window is a real browser; the card is the page.

```text
┌ Tab strip ──────────────────────────────────────────────────────────────────── ┐
│ ● General · Personal ▾   [ ◯ Search or type an address                       ] │
├────────────────────────────────────────────────────────────────────────────────┤
│                                                                                │
│   Dunton is set up as just a browser.                                          │
│                                                                                │
│   ╔═══════════════════════╗  ┌───────────────────────┐  ┌───────────────────┐  │
│   ║ [picture: plain tabs] ║  │ [picture: + Projects] │  │ [picture: + Thread│  │
│   ║ Just a browser    Now ║  │ Browser and Projects  │  │ Projects and AI   │  │
│   ║ Tabs and an address   ║  │ Tabs and files grouped│  │ Projects, and a   │  │
│   ║ bar.                  ║  │ into Projects.        │  │ model that answers│  │
│   ╚═══════════════════════╝  └───────────────────────┘  │ when asked.       │  │
│                                                          └───────────────────┘  │
│   Bring over bookmarks and history from Chrome › Alex                 [ Done ] │
│                                                                                │
└────────────────────────────────────────────────────────────────────────────────┘
```

- Words on screen: title as shown; cards as shown; `Bring over bookmarks and history from Chrome › Alex` is a plain
  text button (only when a source browser is found; otherwise the line is absent); `Done`. 43 words.
- Picking a card: `ctx.settings.set('shape.level', …, {scope:'profile'})`; the frame behind changes at once (Minimal ↔
  Standard); the title rewrites: "Dunton is set up as Browser and Projects." The third card also sets `ai.answers` on
  (ADR-0034 §12; see § 6 R1); its title: "Dunton is set up with Projects and answers when you ask."
- Nothing says "skip". Typing an address, ⌘T, closing the tab = the answer stands and the offer never returns
  (`unanswered` flag cleared through `ctx.settings.set` with the current value). Ignoring the import line = declined,
  silent, permanent; import stays in Settings › Import from another browser.
- `Done` → state `frame`. The import button → 42 state `select` in this tab; its Done → `frame`.
- Keyboard: address field has focus. Tab → the radiogroup (`data-choice-set`, 3 radios, arrows move and apply,
  announce "Browser and Projects, now"), Tab → import button, Tab → Done, Enter. 3 stops from the address field.
  Esc does nothing (not a modal). Screen reader: title is `h1`; radiogroup labelled by it.
- At 960 × 700 the three cards are 272 px wide and stay in one row. Pictures are `data-heft="picture"`.

**State `frame`** (Frame offered). Same place, same shape, four pictures.

```text
│   Tabs go across the top.                                                      │
│                                                                                │
│   ╔═══════════════╗  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐   │
│   ║ [pic: strip]  ║  │ [pic: vtabs]  │  │ [pic: 1 row]  │  │ [pic: sidebar]│   │
│   ║ Tab strip Now ║  │ Vertical tabs │  │ One row       │  │ Sidebar only  │   │
│   ╚═══════════════╝  └───────────────┘  └───────────────┘  └───────────────┘   │
│                                                                       [ Done ] │
```

- Words: `Tabs go across the top.` · `Tab strip` · `Vertical tabs` · `One row` · `Sidebar only` · `Done`. 14 words.
  Titles per value: "Tabs go down the side." · "Tabs and the address share one row." · "Tabs live in a sidebar."
- Click or arrow applies `frame` (scope browser) at once: the real chrome around the card changes; that is the
  preview. The card is left-anchored in the page, so when a sidebar appears it slides right and nothing flickers under
  the pointer. Undo = pick the previous picture (the same control flips back: Reach Undo = 1).
- `Done` → `ctx.go('03-home')`: the tab becomes what new tabs show. Nothing else is asked here (New View is 03's
  footer; the default browser is 01).
- At 960 × 700: 2 × 2 grid, pictures 300 × 150. Sidebar-only frame at 960: page is 690 wide, still 2 × 2.
- Keyboard: Tab → radiogroup (4 radios, arrows apply), Tab → Done, Enter. 2 stops.

**State `declined`**: nothing to draw. The first tab shows 03 Home; `shape.level=minimal`, `frame=strip`, both
`unanswered` cleared. Later launches never show the card.

**Difficult**: a Profile named "Alexandru Furculita (Work · Google Workspace)" in the import line — the line truncates
the Profile part in the middle, full name in the accessible name. Two source browsers found: the line names the one
with the most data ("from Chrome › Alex"); the others are in 42's source menu.

### 42 · Import (slot: `page`; opened from 00's line in the first tab, or Settings › Import from another browser)

One list. Rows are the data types; they change tense. Nothing is written until Enter on the one button.

**State `select`** (source discovery + data-type selection + preview, one screen)

```text
│   Bring over from  [ Chrome › Alex ▾ ]  into  [ Personal ▾ ].                  │
│                                                                                │
│   ☑ Bookmarks            412 bookmarks and folders.                            │
│   ☑ History              6,300 pages you visited in the last 90 days.          │
│                                                                                │
│   Each of these asks you first.                                                │
│   ☐ Saved sign-ins       87 passwords. Kept in Personal only.                  │
│   ☐ Signed-in sessions   Stay signed in to sites the way Chrome is.            │
│   ☐ Extensions           14 extensions. Each asks for its permissions again.   │
│                                                                                │
│   Writes 412 bookmarks and 6,300 history pages into Personal. Nothing else.    │
│                                                        [ Bring over 2 things ] │
```

- Source and destination are inline menus (`overlay`, DK.menu) in the title sentence. Source menu lists found
  browsers × profiles from the maintained list: `Chrome › Alex` · `Chrome › Work` · `Firefox › default` · `Safari`.
  In first run there is one Profile, so `into Personal` is plain text, not a menu.
- Sensitive rows are off by default and sit under one line, `Each of these asks you first.` No colour, no icon: the
  heading and the extra sentence are the heavier register. Ticking one changes that row's tense to **confirm**:
  `☐ Saved sign-ins · Move 87 passwords from Chrome into Personal?  [ Yes, move them ]  [ No ]` (focus lands on
  `Yes, move them`; Esc = No). Confirmed rows read `☑ Saved sign-ins · 87 passwords · will move`.
- The footer sentence is the preview: it always names counts, source and destination, and ends `Nothing else.` The
  button counts things: `Bring over 2 things`. Enter anywhere in the list = the button.
- Difficult: Chrome is running → the Saved sign-ins row reads `Locked while Chrome is open. Quit Chrome first.` and
  cannot be ticked (plain text, no disabled control).
- Keyboard: Tab → source menu, Tab → destination menu, Tab → list (one stop; Up/Down move, Space ticks), Tab →
  button. 4 stops. Checkboxes announce "Bookmarks, ticked, 412 bookmarks and folders".

**State `running`**

```text
│   Bringing over from Chrome › Alex into Personal.                              │
│                                                                                │
│   ✓ Bookmarks            Done · 412 bookmarks                                  │
│   … History              2,100 of 6,300                                        │
│   ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁                                          │
│   ○ Saved sign-ins       Waiting                                               │
│     Signed-in sessions   Not chosen                                            │
│     Extensions           Not chosen                                            │
│                                                                                │
│                                                                        [ Stop ] │
```

- Per-row text progress; a 4 px line under the active row (too thin to count as a box). No percentage bar for the
  batch. `ctx.announce` on each row's completion ("Bookmarks done, 412"). Esc does nothing; `Stop` is the button.

**State `stopped`** (cancelled mid-run): title `Stopped. What came over stays.` Rows: `✓ Bookmarks · Done · 412
bookmarks` · `◑ History · Stopped at 2,100 of 6,300` · `○ Saved sign-ins · Not started`. Buttons: `Bring over the
rest` (only the not-started and stopped rows run) · `Done`.

**State `results`** (per-item results; the view stays until Done)

```text
│   Brought over from Chrome › Alex into Personal.                               │
│                                                                                │
│   ✓ Bookmarks            Done · 412 bookmarks                                  │
│   ◑ History              Partly · 6,100 of 6,300. 200 had no date and were     │
│                          left out.                                             │
│   ✕ Saved sign-ins       Didn't move · Chrome was open, so its passwords       │
│                          were locked. Quit Chrome, then  [ Retry this one ]    │
│     Signed-in sessions   Not chosen                                            │
│     Extensions           Not chosen                                            │
│                                                                                │
│                                                                        [ Done ] │
```

- One failure never stops the others: the ✓ rows above and below it prove it. `Retry this one` re-runs that row only;
  the row returns to `running` tense alone. Glyphs are ink (✓ ◑ ✕), the words carry the meaning.
- Focus after the run lands on the title (announced), then Tab → Retry, Tab → Done. `Done` returns to where import was
  invoked (first run: state `frame`; Settings: the Import row, focus on it).

**State `nothing`**: title `Nothing to bring over.` line `Chrome › Alex has no bookmarks, history or saved sign-ins
that Dunton can read.` button `Back`. **State `none-found`**: `No other browser was found on this Mac.` · `Back`.
Neither offers a retry loop.

### 01 · Default browser (slot: `chrome-band` for the offer; Settings › General for the rest)

**State `not-offered`**: nothing is drawn. **State `offered`** — appears once, at the first link from another app while
Dunton is not the default, under the chrome of the Glance window that 22 opened:

```text
│ ● General · Personal ▾   [ ◯ linear.app/issue/DUN-412                         ] │
├────────────────────────────────────────────────────────────────────────────────┤
│ Dunton isn't your default browser.                     Make it      Not now    │
├────────────────────────────────────────────────────────────────────────────────┤
│ (the page the link opened)                                                     │
```

- Words: `Dunton isn't your default browser.` · `Make it` · `Not now`. 9 words, 2 text buttons. One line, 36 px.
- `Make it` → the OS dialog (never imitated) → state **`pending`**: the line reads `Choose Dunton in the system
  window.` with no buttons; Dunton waits and never re-prompts. `Not now` → state **`declined`**: the band leaves and
  never returns; the Settings row remains.
- State **`set`** (OS confirmed): the band reads `Dunton is your default browser. Links from other apps open in a
  Glance in General.` for one page load (`data-heft="transient"`), with `Change` → `links.external` and `Undo` (puts
  the previous default back). Then gone.
- State **`unavailable`**: `Your Mac's settings decide the default browser.` (or `Your organisation sets the default
  browser.`) No button. Shown in the band once, and as the Settings row's text.
- Keyboard: F6 to the band, Tab → Make it, Tab → Not now, Enter; Esc on the band = Not now. The band never traps
  focus; the page keeps focus when the band appears. `aria-live=polite` announces the sentence once.

**State `settings`** (Settings › General › Default browser; the same sentence-then-verb row, DK.settingRow):

```text
│  Default browser   Safari opens links from other apps.           Make Dunton the default │
│                    Dunton opens links from other apps, in a Glance in General (change).  Use Safari instead │
│                    Your organisation sets the default browser.                           │
```

Three rows above are the three possible texts of one row: not default · set · unavailable. **State `reverted`**: after
`Use Safari instead`, the row reads `Safari opens links from other apps.` and the frame toast says `Safari is your
default browser again · Undo`. Saved rules in Where links open stay as they are. `(change)` is a `data-setting-entry`
for `links.external`; it is the only extra control.

### 08 · Shape (states `minimal` and `standard` are frame-owned chrome; Settings pages are `page`)

- **`minimal`**: the frame at `shape.level=minimal`: tabs, address, one Project button; space label and security words
  stay. **`standard`**: the frame's full chrome minus every off AI feature (no empty slots). I draw neither; my 00 card
  sits in front of each so reviewers see both behind the Shape screen.

**State `profile-off`** (Settings › Shape, Studio, all AI off — the "Just a browser" default)

```text
│   Studio shows just a browser. Nothing answers or acts on its own.             │
│                                                                                │
│   How much Dunton shows      (•) Just a browser   ( ) Browser and Projects     │
│                                                                                │
│   Answers        Off  ◯━    A model replies when you ask.          4 features ▸ │
│   Acts           Off  ◯━    A model starts or continues work       3 features ▸ │
│                             on its own.                                        │
```

- The title is computed from the values; it is the receipt of the whole page. Each master is a real switch
  (`role=switch`, `data-setting="ai.answers"`); `4 features ▸` is a `summary` that expands the list in place.
- **State `profile-answers`** (after "Projects and AI" at first run): title `Studio shows Projects. A model answers
  when you ask; nothing acts on its own.` Answers On, Acts Off, both lists collapsed.
- **State `profile-mixed`** (Acts expanded, Runs on, Scheduled Runs off, Outside agents on):

```text
│   Acts           2 of 3 on  ◐━    A model starts or continues work on its own.   3 features ▾ │
│       Runs                On   ━◉    Bounded work you start, with a grant and a receipt.    │
│       Scheduled Runs      Off  ◯━    Runs that start at a time you set.                     │
│       Outside agents      On   ━◉    Agents outside Dunton that ask to use it.              │
```

  The master is `aria-checked="mixed"` with the text `2 of 3 on`; clicking it turns all three off (the safer way asks
  nothing); clicking again turns all three on. Feature list is the seven in `core/settings.js` (4 + 3), not the
  sitemap's 4 + 4 (see § 6 R4).
- **State `project`** (Project settings › Shape, Letter of Halden, under Studio with Answers on):

```text
│   In Letter of Halden, AI follows Studio.                                      │
│                                                                                │
│   AI in this Project         (•) Same as Studio   ( ) Off                      │
│                                                                                │
│   Threads        Studio: On · This Project: Off      [ Same as Studio ]        │
│   Reading help   Studio: On · This Project: On       [ Off ]                   │
│   Acts           Studio: Off. Studio sets the limit; nothing to change here.   │
```

  Each feature row shows the Profile value and offers one button, the only move left: `Off` when it is on here,
  `Same as Studio` when it is off here. `AI in this Project` is inventory row `ai.project` (the word AI is allowed on
  that row only). **State `project-locked`** is the Acts line above: a sentence, no control. When Studio has every
  switch off, the whole page is one sentence: `Studio shows just a browser and sets the limit. Nothing to change
  here.`
- **State `receipt`** (refused request): one DK.receipt line at the foot of Settings › Shape:
  `Today 14:02 · Linear's agent asked Dunton to act. Acts is off, so nothing ran.` At the moment itself the frame
  shows its toast with the same sentence (`ctx.toast`, no Undo); nothing else in the chrome. Names the master, the
  caller and the time; it lives only inside Settings › Shape, where off features are allowed to be named.
- Keyboard: Tab → radio (How much Dunton shows), Tab → Answers switch, Tab → its summary, Tab → Acts switch, Tab →
  its summary. Space flips; Enter on a summary expands. ≤ 5 stops to any master; features are one more.

## 3. Moments of need (rows from `core/settings.js`; all paths go in `views/arrival/00.a.paths.js`, `08.a.paths.js`)

| Row | When the person needs it | Where it is, in place | Pointer | Keys |
| --- | --- | --- | --- | --- |
| `shape.level` | first run, "this looks like a plain browser, I wanted Projects" | 00 `shape`: the three cards; title shows the value | click `role=radio[name="Browser and Projects"]` (1 step) | Tab, ArrowRight (applies) |
| `shape.level` | later, "show less" / "show Projects" | frame's Project button menu (core moment, 02); fallback = my 08 `profile-*` page, first row | ⌃, → type "just a browser" → radio | Control+Comma, type, Enter |
| `frame` | first run, "I want tabs on the side" | 00 `frame`: four pictures; title shows the value | click `role=radio[name="Vertical tabs"]` (1) | Tab, ArrowRight |
| `frame` | later: 02's overflow line and tab menu (core); fallback Settings › Appearance | not mine | — | — |
| `ai.answers` on | first run, "I want the model" | 00 `shape`: third card (the ADR-0034 §12 exception, R1) | click `role=radio[name="Projects and AI"]` | Tab, End |
| `ai.answers`, `ai.acts` off | "no AI in Studio" | 08 `profile-*`: the master switches; 06/17d in-place offers are theirs | ⌃, → "answers" → `role=switch[name="Answers"]` | Control+Comma, type, Space |
| `ai.feature.*` | "keep Threads, drop Sweep" | 08 `profile-mixed`: expand the master's summary, flip the feature | master summary → switch (2) | Tab to summary, Enter, Tab, Space |
| `ai.project` | "keep AI out of the bank work" | 17/03 Project ⋯ (theirs); fallback = my 08 `project`, first row | ⌃, → "AI in this Project" → `role=radio[name="Off"]` | Control+Comma, type, Enter |
| `links.external` | right after setting the default, "links from Slack should open in Studio" | 01 `set` band: `Change`; 01 `settings` row: `(change)` | click `Change` → Settings row (2) | F6, Tab, Tab, Enter |
| default browser (not a row) | first outside link while not default | 01 `offered` band | `Make it` (1, then the OS dialog) | F6, Tab, Enter |
| import (not a row) | first run when a source browser is found; later from Settings | 00 `shape` line; Settings › Import from another browser | click the line (1) | Tab, Tab, Enter |

Every in-place control carries `data-setting="<id>"`, shows the value in the title sentence, and shows the source where
there is one (`Same as Studio`). Undo everywhere = the same control flips back; the band and the settings row also get
the frame toast with Undo through `say`.

## 4. Per frame

- The 00 card, the 42 list and the 08 pages live in the page and look the same in all four frames. Only the chrome
  around them changes, which on the `frame` screen is the point.
- Tab strip / One row: the page is full width; three Shape cards in one row at 960 (272 px each), four Frame
  pictures 2 × 2 at 960, one row at 1440.
- Vertical tabs / Sidebar only: the page loses 230–270 px. At 960 the Shape cards go 2 + 1 (the Now card first); the
  Frame pictures stay 2 × 2. The card is left-anchored at a 48 px gutter, so switching to a sidebar slides it right
  without resizing it.
- The 01 band sits under the address row in Tab strip and One row, and under the (short) top row in Vertical tabs
  and Sidebar only; the frame places it, I fill it. It is one line in every frame; at 960 the two verbs stay on the
  same line (the sentence is 36 characters).
- Minimal and AI off: the 00 `shape` card still shows its third card (that is the offer; gone-check exception R1).
  Everywhere else nothing names AI; 08 pages under Settings are the one allowed place.

## 5. Heft estimates (page budget green ≤ 25; biggest cost first)

| View · state | Territory | Controls | Words | Choices | Hues | Small | Nesting | Signals | Est. | Biggest cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 00 `shape` (rest, first paint) | .10 → 0 | 4.6 → 0 | 43 → 0.4 | 3 → 0 | 0 | 0 | 0 | 0 | **≈ 1** | words (the card sentences) |
| 00 `frame` | .15 → 0 | 4 → 0 | 14 → 0 | 4 → 2 | 0 | 0 | 0 | 0 | **≈ 2** | four choices at once |
| 42 `select` (rest) | .09 → 0 | 6.3 → 0 | ~70 → 4 | 5 → 4 | 0 | 0 | 0 | 0 | **≈ 8** | words, five rows |
| 42 `results` + one confirm open (busiest) | .10 → 0 | ~9 → 1.3 | ~95 → 7.5 | 5 → 4 | 0 | 0 | 0 | 0 | **≈ 13** | words: the reasons |
| 08 `profile-off` (rest) | .06 → 0 | 6 → 0 | ~40 → 0 | 2 → 0 | 0 | 0 | 0 | 0 | **≈ 1** | — |
| 08 `profile-mixed` + receipt (busiest) | .09 → 0 | 9 → 1.3 | ~85 → 6 | 3 → 0 | 0 | 0 | 0 | 0 | **≈ 7** | words: feature sentences |
| 08 `project` | .07 → 0 | 5 → 0 | ~55 → 2 | 2 → 0 | 0 | 0 | 0 | 0 | **≈ 2** | words |
| 01 `offered` (frame + band, window at rest) | band +.025 | +2 | +9 | 2 | 0 | 0 | 0 | 0 | **frame + ≈ 3** | the two verbs |

Window with 42 `results` open: frame ≈ 10 + page 13 ≈ 23, under 32. Heaviest config (Standard, Answers + Acts on,
Vertical tabs): the frame costs more, my surfaces cost the same; 42 results ≈ 27 of 32. Nothing in the cluster uses a
second hue, text under 13 px, a badge, motion at rest, or a box inside a box.

## 6. Risks and what I cut first

- **R1 · In-place AI turn-on at first run.** The third Shape card sets `ai.answers` on in place, which `settings.js`
  marks `inPlaceForbidden` and whose word "AI" is banned outside `ai.project`. ADR-0034 §12 names this card, so I kept
  it and need a request in `core/REQUESTS.md`: allow the 00 `shape` moment to turn Answers on and to say "AI". If
  refused, cut: the third card sets `standard` and reads "Projects and answers · set up in Settings"; Done opens
  Settings › Shape with the Answers switch focused (one more step, no in-place turn-on).
- **R2 · "Already set" reads as "nothing to do".** A Cold find that says "I wanted Projects" could end at the address
  field. Guard: the three pictures are large (272 px), the Now card is outlined, the title changes under the pointer.
  Cut first if a reviewer hesitates: the title becomes a question ("Which Dunton do you want? Just a browser is set.").
- **R3 · Live chrome change on the Frame screen** jolts the 65-year-old and reflows the page. I apply on click or arrow
  only, never hover (synthesis §5 wanted hover; hover + reflow would flicker under the pointer). Cut: preview on Done.
- **R4 · Feature count.** The sitemap lists 4 + 4 features (Steward under Acts); `settings.js` has 4 + 3. I follow the
  code; the sitemap or the inventory needs a one-line fix.
- **R5 · Import words.** Five rows with a sentence each is the heaviest page. Cut first: the meaning sentence on
  Bookmarks and History (keep counts); then the failure reason moves behind `Why` on the row.
- **R6 · "Not now" on the 01 band is permanent.** Someone may expect it back. The Settings row keeps the way in, and
  the band says nothing about later. If a reviewer refuses it, cut to `No thanks`.
- **R7 · Refused-request receipt names an off master** ("Acts is off"). It lives only inside Settings › Shape, which
  the gone-check must already exempt because it lists the switches. If `gone.cjs` still flags it, the receipt loses the
  master's name: "Linear's agent asked Dunton to act. Nothing ran; Dunton is set to just a browser."
- **R8 · OS without a dialog** (Windows opens its Settings app): the `pending` line reads `Choose Dunton in the system
  window.` which still holds; `Undo` in the `set` band may be impossible on that OS, so it is dropped there and the
  Settings row's `Use Safari instead` becomes the only way back.

## 7. Build departures (2026-10-29, API 1.1; files `arrival.a.{js,css,paths.js}`)

- **Undo lives in the frame's toast**, not in my band or card: `ctx.settings.set(…, { toast })` is the one Undo the
  runner replays. The band in 01 `set` keeps only `Change`.
- **No hover preview, no address focus on first paint.** Focusing the address field summons the palette over the
  card, which hid the Shape radios from the Reach runner in three frames. The frame already starts focus in the browser.
- **Off features are described, not named**, even on the 08 Shape pages: `gone.cjs` bans a switched-off feature's
  word everywhere but the core Settings page. An off row reads `Off · <what it does>`; "Scheduled Runs" is also
  described while Runs is off (its name contains Runs). Feature rows render only while the master's list is open.
- **Third Shape card's accessible name** is `Projects and AI, turn on answers` (visible label unchanged) so the Reach
  Words part can find a need phrase; the `ai.answers` primary moment moved to 08 (Settings), where the in-place rule
  does not invert InPlace. The 00 card scores 100 as a secondary moment.
- **01 `pending` is a dialog** holding the core's `system-sheet` content region (the OS sheet is modal), reached from
  both the band's `Make it` and the Settings row.
- **08 Project page** lists `ai.project` (owned by 17/03) with a moment of its own, since the Project Shape page is a
  natural place for it. Features there offer one button (`Off` or `Same as Studio`).
- Import counts are local constants until R-42a-1 lands (`core/REQUESTS.md`).
