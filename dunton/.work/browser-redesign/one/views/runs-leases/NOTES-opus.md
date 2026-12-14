# Runs & leases · Opus (letter d) · "Hatch and sentence"

Views 50 Run context, 51 Grant, 52 Audit and ending, 53 Actions. Design only; code waits for API freeze.
Read for this: sitemap 50–53, synthesis §2a/§2b/§3, `core/settings.js`, REVIEW keyboard clashes, API §3–7,
`kit/components.js` (`lease`), `core/frame.js` (`fr-lease`, `.fr-leased`), `kit/data.js` (`DN.lease`, `DN.runs`).

## 1. Mechanism

**One hatch, one sentence.** A diagonal hatch marks every place a Run can reach. Requested tabs get a dashed
outline. Tabs it can use now get the hatch fill (the frame's existing `.fr-leased`). The Run's own browser
picture sits in a hatched frame. Anything without the hatch is out of reach. The hatch is a texture, so it works
in greyscale and without colour. Every fact about a grant is said in **one sentence**, built by one function from
one record. Where it shows sets the tense: a question with editable parts in the grant dialog (51), the present
tense in the band above the page and at the top of the Run panel (52, 53), and the past tense in history (52).
Each action is a short line under that sentence (53). So the cluster has only three surfaces: the **grant dialog**
(51), the **Run access band** (the frame's `fr-lease` row, one line) and the **Run panel** (side panel: 50, 52, 53).

**Why it beats the obvious alternative.** The obvious design shows eight facts as eight cards, keeps a live action
stream in the chrome, and adds a separate audit page. That is the top bloat risk for this cluster (synthesis §3).
A sentence groups the eight facts into four parts: who, what, where, how long. People read it once. A screen
reader reads it the same way. Narrowing means changing a word inside the sentence, so it is never hidden behind
"advanced". The band and the panel draw the same string from the same record, so they cannot disagree. The band
never streams. It holds one sentence, and its words change only for a send, an upload or a download.

Rules:
- **Gone with Acts off.** Every element carries `data-ai-feature="runs"` (or `"outside"` for an outside agent).
  Every state is `needs: 'acts'`. Turning Acts off first ends every grant and closes every Run browser. Its toast
  says so ("Runs are off for Studio. Access to 2 tabs ended."). A live grant is never left running unseen.
- **Minimal level with Acts on.** Only an outside agent can ask, and it has no Project. The dialog drops the
  Project line and names the space and Profile. Nothing else changes.
- **Banned words stay out.** No "lease" or "Browser Context" on screen. The person's words are *access*, *Run*,
  *your tabs*, *its own signed-out browser*, *End access*.
- **No remembering.** No "always allow" and no saved length (ADR-0033; synthesis §2b "Not settings").

## 2. Shared parts (used by every view)

**Grant sentence** `say(grant, tense)`. Parts: Run title (content) · scope · target · space with the frame's
identity plate (`DK.plate`, the same visual object as the chrome: B2) · end time.
- ask: `A Run asks for 2 of your tabs` + parts (51)
- now, in the granted space: `Run Compare Persona and Onfido pricing can read pages and fill forms in 2 tabs here, until 15:35`
- now, elsewhere: `… in 2 tabs in [S] Halden onboarding · Studio, until 15:35`
- past: `Read pages and fill forms in 2 tabs · Halden onboarding · Studio · 15:05–15:21 · you ended it`
  (or `ended on time` or `ended with the Run`). Every past entry has the same grey hatch glyph and
  `Your tabs are closed to it.` Expired and ended give the same safe result, and the screen shows that.

**Run access band** (frame row `fr-lease`, full width under the toolbar; see §4). Two controls: the sentence
itself (a button that opens the Run panel) and **End access**. Three modes, each one line:
```
now:     ▨ Run Compare Persona and Onfido pricing can read pages and fill forms in 2 tabs here, until 15:35   [End access]
<5 min:  ▨ … in 2 tabs here, until 15:35 · 4 min left                                                     [End access]
<1 min:  ▨ … in 2 tabs here, until 15:35 · under a minute left                                            [End access]
about to:▨ Run Compare Persona… will send the form on Onfido · Document verification in 10 seconds  [Don't send] [End access]
just did:▨ Run Compare Persona… downloaded onfido-pricing-2026.pdf to Studio's downloads   [Show file] [End access]
```
- The time updates once a minute and never ticks or moves. "just did" lasts 8 s and is tagged `transient`.
- Navigations, fills and refusals never appear in the band.
- Two grants: `2 Runs can use your tabs: Halden onboarding (Studio), Lisbon move (Personal)` with **End all access**.
- The band shows in every space and Profile of the window while any grant is live: a grant you cannot see is one
  you cannot end. `role=region`, `aria-label="Run access"`, so F6 reaches it.

**Hatched tabs.** Accessible name suffix: `, a Run can use this tab until 15:35`. Requested: `, a Run asks for this tab`.

**Run panel** (side panel, ⌃\). Title `What Runs can use`. Sections, active grants first (serial position):
each Run is an `h3` with its sentence, then its actions, then `Earlier` (history), then the Acts footer:
`Runs: On · Same as Studio [Turn off ▾]`. No boxes inside the panel. Spacing and headings divide it. The only
inner box is the Run browser picture (`data-heft="picture"`, hatched frame).

**Panic key: ⌥⌘. (prototype ⌥⌃.)** ends every live grant from anywhere. REVIEW.md moved this off ⌘⇧R, which is
hard reload. Announced: `Access ended. The Run was told.` There is no Undo. Undo would grant without a fresh
decision. The Run may ask again later.

## 3. Per view

### 50 · Run context (slot: panel; frame unchanged)

**Disposable** (rest; the default). Your chrome does not change. A Run that cannot touch you says nothing.
```
What Runs can use                                        [×]
Summarize Tokio issue #6431                               h3, content
Uses its own signed-out browser. It can't reach your tabs.
It keeps nothing and closes when the Run ends.
▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨
▨ [picture: github.com tokio issue page] ▨      picture in hatched frame
▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨▨
github.com/tokio-rs/tokio/issues/6431
Opened 15:02 · browsing now · closes with the Run
[Look closer]  [Close its browser]  [Open the Run]
──
Runs: On · Same as Studio                          [Turn off ▾]
```
Keys: ⌃\ toggles. Tab goes Look closer → Close its browser → Open the Run → Turn off. Esc closes the panel and
returns focus to the page.

**Restricted** (main). Under a grant it uses your tabs, so the section is the grant sentence (see 52 Active).
The band and the hatched tabs are on. Above the actions there is one extra line:
`Signed in as Studio only in these 2 tabs. It never gets your passwords, cookies or saved data.`

**Created / active / destroyed.** One line under the picture with the current step in bold:
`Opened 15:02 · **browsing now** · closes with the Run` → `Opened 15:02 · closed 15:09 with the Run · nothing kept`
(the picture is replaced by that line). Defect: `⚠ Still open, but the Run ended at 15:09.` with
[Close it now] first in Tab order. The frame's health words also say `A Run's browser is still open` (request R-4).
Icon plus words, never colour alone.

**Inspected.** [Look closer] grows the picture to the panel's full height and lists its pages:
`Pages it opened: 4` → titles (content) with times. The words `Looking gives it nothing.` sit under the
picture. The picture is read-only, so there is no typing and no focus inside it. [Back] or Esc shrinks it.

**Terminated by the person.** [Close its browser] acts at once and asks nothing. The section becomes
`You closed its browser at 15:06. The Run was told. It won't browse again in this Run.` with [Open the Run].
Toast: `Closed the Run's browser.` Announced. Focus moves to [Open the Run].

**Denied** (policy). A line in the Run's section, in the same refused style as 53:
`Refused  a signed-in browser in [H] Halden (client)` / `Halden Bank IT's rules don't allow Runs there. The Run was told and won't ask for more.`

**Never ambient.** Run r-415 asks while you are in Halden onboarding, which is the same Studio Profile:
`Refused  the tab you have open` / `A Run must name the tabs it wants, and you must allow them.`
No band, no hatch and no dialog. The frame stays exactly as it was. That stillness is how the state shows it.

### 51 · Grant (slot: dialog; then the band)

**Requested** (main). The dialog is 440 px wide, about 380 tall, centred over the page. Chrome stays visible
but inert, and the asked-for tabs get a dashed outline in the tab row.
```
┌──────────────────────────────────────────────┐
│ ▨ A Run asks for 2 of your tabs              │ h2, takes focus (tabindex -1)
│   Compare Persona and Onfido pricing         │ content
│   Halden onboarding redesign · by Claude     │ Project (content) · executor
│                                              │
│   Read pages and fill forms                  │ scope, plain text
│   in  [2 tabs ▾]                             │ target menu
│       Pricing · Persona                      │
│       Document verification · Onfido         │
│   in  [S] Halden onboarding · Studio         │ DK.plate, same as chrome
│   for [30 minutes ▾]  Ends at 15:35 by itself│ duration menu
│                                              │
│   Never your passwords or cookies.           │
│                                              │
│                 [Don't allow] [Allow 30 minutes]
└──────────────────────────────────────────────┘
```
- Every fact is visible before any action. Menus only narrow: they can never widen past what the Run asked for.
- The two buttons have equal weight. Neither is filled, so habit does not pick one. Allow sits on the right
  and its label repeats what you are allowing.
- Keys: focus starts on the heading, so Enter does nothing. Tab order: 2 tabs → 30 minutes → Don't allow →
  Allow → back to 2 tabs (trapped). **Esc = Don't allow.** Space or Enter opens a menu. ↑↓ moves, Space
  checks, Esc closes the menu only.
- Screen reader: the heading's description is the whole sentence. `aria-describedby` points at the body.

**Narrowed.** The target menu is a checklist of the asked-for tabs (`menuitemcheckbox`, at least one stays
checked). The duration menu is a radio list: `Once: ends when it's done, at most 30 minutes` · `15 minutes` ·
`30 minutes`, plus `Until the Run ends, at most 2 hours` only if the Run asked for that. The button label follows
the choice: `Allow 1 tab for 15 minutes`. Unchecked tabs drop the dashed outline at once, so the tab row shows
the smaller target. The smaller scope is what gets recorded.

**Fresh grant required.** The same dialog with one line under the Run title: `Asking again: its earlier access
ended at 15:35.` Nothing is pre-filled from the earlier grant. Menus start at what it asks for now. A request
that comes within 2 minutes of an expiry is held: it shows as a line in the panel, not a dialog (see 52 Expired).

**Granted** (rest). The dialog closes. Focus goes back where it was. The dashed tabs turn hatched and the band
appears in its "now" mode. Announced: `Run can now read pages and fill forms in 2 tabs, until 15:35.` No toast:
the band is the receipt.

**Denied.** The dialog closes. Toast: `Run told no. It won't ask for more than this.` Announced. The panel's
history gets `You said no at 15:04 · 2 tabs in Halden onboarding`. The dashed outlines go.

**Expired.** No renewal prompt. The band goes. Toast: `Access ended at 15:35, on time. The Run was told.`
Announced. The hatch leaves the tabs.

**Revoked mid-Run.** [End access] in the band or the panel, or ⌥⌘.. It acts at once, with no reason and no
"are you sure". Toast: `Access ended. The Run was told.` The band and hatch go in the same frame. An action in
flight is cut off. The panel line names any partial effect (see 53 Interrupted).

### 52 · Audit and ending (slot: panel; the band when live)

**No leases** (rest).
```
What Runs can use                                        [×]
No Run can use your tabs right now.
When one asks, you choose which tabs and for how long.
Earlier                                                    h3
Today      Compare Persona and Onfido pricing · 15:05–15:21  [▸]
           2 tabs · Halden onboarding · Studio · you ended it
Thu 22 Oct Draft vendor questions · 10:10–10:40              [▸]
           1 tab · Halden onboarding · Studio · ended on time
Kept on this Mac. Never sent anywhere.        [Show older (9)]
──
Runs: On · Same as Studio                          [Turn off ▾]
```
With no history at all, `Earlier` is replaced by `Nothing yet.`

**Active lease.** It shows here and in the band, as the same sentence. The top section:
```
Compare Persona and Onfido pricing                         h3
▨ Can read pages and fill forms in 2 tabs in [S] Halden onboarding · Studio,
  until 15:35 · 15 min left                         [ End access ]  ← 44 px tall, full ink
Granted by you at 15:05 · by Claude · r-412
It hasn't sent, downloaded or uploaded anything.           ← the "did it submit?" line
```
Keys: End access is the first Tab stop after the heading. It is also the panic key.

**Action log.** The 53 list sits under the top section (see 53). History entries expand ([▸]) into the same list
in the past tense.

**Revoked.** The section moves to `Earlier` at the top, opened:
`You ended it at 15:21 · it had 14 min left. Your tabs are closed to it. The Run was told.` Its actions stay
listed under it. The Acts footer is the next Tab stop after the entry, which is the moment of need (§5).

**Expired.** `Ended on time at 15:35. Your tabs are closed to it. The Run was told.` A held follow-up request
shows as one line: `It asked for more time at 15:36.` with [Review], which opens the 51 dialog fresh. That line
appears only when the person opens the panel. No prompt fires at expiry.

**Multi-fault** (an ending while the Runtime is down). The browser enforces the ending locally, so the band and
hatch go at once. The panel entry says `You ended it at 15:21. Your tabs are closed to it. The Runtime isn't
answering, so the Run hasn't been told yet. It will be when the Runtime is back.` The frame's health words show
`Runtime unavailable`. All three surfaces say the same two things: access is over, and the Runtime is down.
None of them looks healthy.

**Historical.** [Show older] lists grants by day, 20 at a time. Each one is a single past-tense line that
expands into its actions. Read-only, nothing to export. Entries are never grouped across Profiles: each one
names its space and plate.

### 53 · Actions (slot: panel list; the band for sends, uploads and downloads)

The list under the active sentence, newest first. A verb column, then the object. **Sent, Uploaded and
Downloaded** each get their own line, a bold verb and an icon (arrow up, arrow out, arrow down). They are never
counted together. Fills group by page. Navigations group by tab into one line that you can open. A summary line
at the top answers "did it submit?":
```
What it did                                                h4
It sent 1 form and downloaded 1 file.
↗ Sent        the form on Onfido · Document verification       15:14
↓ Downloaded  onfido-pricing-2026.pdf                          15:12  [Show file]
  Filled      3 fields on Onfido · Document verification       15:11
              Company name, Country, Expected monthly checks
⊘ Refused     opening halden-bank.eu in a new tab               15:09
              Outside the 2 tabs you allowed. The Run was told.
  Opened      6 pages in Pricing · Persona            15:05–15:10  [▸]
```
- **Navigate** (rest): the `Opened … [▸]` line. Opening it lists the page titles (content) with times.
- **Form fill**: field names only, never values. A password field is refused:
  `⊘ Refused  the password field on Onfido · Runs never fill passwords.`
- **Submit** (main). Before it sends, the band goes to "about to" and a matching first line appears in the list:
  `↗ About to send  the form on Onfido · Document verification · in 10 seconds  [Don't send]`. The 10 s hold
  is the Doherty limit turned around: time to see it coming. Announced assertively:
  `A Run will send the form on Onfido, Document verification, in 10 seconds.` Focus never moves. F6 reaches the
  band, then Tab reaches Don't send, and ⌥⌘. always works. If the site cannot be held, the line reads
  `↗ Sent (it couldn't be held)`.
- **Download**: the band's "just did" mode for 8 s, plus the line in the list. The file lands in Studio's
  downloads (view 61) and is labelled with the Run there.
- **Upload**: the Run names one exact file. A person must say yes, so the band asks and waits without a timer:
  `Run … wants to upload Halden KYC requirements v2.pdf to Onfido · Document verification [Upload this file]
  [Don't upload] [End access]`. Never a folder or a pattern. Logged as `↑ Uploaded … · you said yes`.
- **Refused**: out of scope, policy or time. The list only, never the band:
  `⊘ Refused filling a form at 15:36 · Its access had ended.` The Run reports it in its own sheet (17d).
- **Interrupted** (Don't send): `Not sent  the form on Onfido · you stopped it at 15:14. The 3 fields it filled
  are still filled.` The band goes back to "now". Access goes on until 15:35.

## 4. Per frame (and 960 × 700)

| Frame | Band | Hatch | Dialog / panel |
| --- | --- | --- | --- |
| Tab strip | full-width row under the toolbar | strip tabs | dialog over the page; panel on the right |
| Vertical tabs | full width under the toolbar (`lease lease`) | whole side row, easiest to see | same |
| One row | under the single row (it doubles the chrome height while live; required) | narrow tabs in the row | same |
| Sidebar only | top of the page column, beside the sidebar | sidebar rows | same; the sidebar stays visible but inert during the dialog |

- At 960 the band drops the Run title first (`A Run can read pages and fill forms in 2 tabs here, until 15:35`).
  [End access] is never cut.
- At 960 the panel is 300 px. In Sidebar only it covers the page instead of pushing it (request R-6).
- 65-year-old at 1024 × 640 with large text: the dialog stays at most 520 tall. Its body wraps and never scrolls
  past the buttons.
- 40 tabs: a 12-tab request lists 3 titles plus `and 9 more`, and the menu holds all 12. Hatched tabs may be
  scrolled out of the strip, so the band's count is the truth.
- Long Run titles: 2 lines then an ellipsis in the dialog, 1 line in the band. The full text is in the accessible name.

## 5. Moments of need

No settings row names 50–53. R-6 gives this cluster **`ai.acts`** (turn-off in place, turn-on in Settings
only). Lease length and "remember" are not settings (ADR-0033).

| Moment | View · state | Doing | Where | Pointer | Keys |
| --- | --- | --- | --- | --- | --- |
| M1 primary | 52 · Revoked | "I just ended it; I don't want Runs at all" | panel footer `Runs: On · Same as Studio [Turn off ▾]` → `Turn off Runs in Halden onboarding redesign` · `Turn off Runs for all of Studio` (note under them: `Ends all access and closes Run browsers.`) | 2 | focus is on the entry after ending → Tab → Enter → ↓ → Enter (2 Tab stops) |
| M2 | 50 · Disposable | "nothing runs on its own" when a Run browses by itself | same footer | 2 | ⌃\ → Tab ×4 → Enter → Enter |
| M3 | 51 · Denied | "stop asking me" | same footer. The dialog itself has no such control (Heft, §6) | 3 (⌃\, Turn off, item) | ⌃\ → Tab ×5 → Enter → Enter |

- `ctx.settings.set('ai.acts', false, { scope: 'project' | 'profile', say })`. Toast: `Runs are off in Halden
  onboarding redesign. Access to 2 tabs ended. · Undo`. Undo turns Runs back on but never brings a grant back.
- The cluster then disappears (off means gone), and focus goes back to the page.
- Words: the accessible names contain the need phrase `turn off Runs`. The value and its source come from
  `explain('ai.acts')`.
- Reach estimate for M1: Steps .75 · InPlace 1 · Words 1 · Undo 1 · Backstop 1 → 92.5 before Cold.
- Turning Runs on is never offered here: inPlaceForbidden. With Acts off nothing renders, so there is nothing to offer.

## 6. Heft estimate (1440, heaviest config; my numbers, not measured)

| View | Rest | Busiest | Budget | Biggest cost |
| --- | --- | --- | --- | --- |
| 50 | Disposable ≈ 18 | Inspected ≈ 22 | panel 22 / 35 | territory (320 px panel ≈ .20 → 12); picture nesting 4.5 |
| 51 | Granted: frame + band ≈ 19 | Requested ≈ 30 (amber) | dialog 22 / 32 | controls (4 on a 2→5 range ≈ 12); words ≈ 39 counted ≈ 10; territory .14 ≈ 8 |
| 52 | No leases ≈ 13 | Action log ≈ 27 (amber) | panel 22 / 35 | territory 12 + words ≈ 75 ≈ 8 |
| 53 | Navigate ≈ 20 | Submit: panel ≈ 27, band adds ≈ 4 to the frame | panel 22 / 35 | words (the verb column with field names) |

- **At 960 the dialog is about 40, red.** A 440 × 380 dialog covers .25 of a 960 × 700 window, so the
  territory part maxes out at 20. I will not shrink text below 13 px to get under it. R-7 asks the integrator
  to check the dialog territory range at 960. If it stands, I first narrow to 400 px, then cut the
  `Never your passwords or cookies.` line, which moves to the panel's Restricted line.
- I kept "Turn off Runs" and a scope menu out of the dialog on purpose. Each would be a fifth control and push
  51 into red (controls saturate at 5).
- The band's indicator stays even though it costs points (synthesis §2a: consent facts outrank decoration).
  Panel glyphs are ink-only hatch with no colour, so they do not count as signals. The panel adds no
  indicator of its own.

## 7. Risks and first cuts

1. **A send noticed too late.** The band changes words but nothing moves. A reviewer may say "I'd miss it".
   The guards are the bold send icon, the assertive announcement, the 10 s hold and the list line. Next step if
   refused: the hatched tabs switch to a denser hatch while a send is pending. That is still a texture, not a colour.
2. **Panel only when nothing is live.** Without a band there is no visible way into the panel. Entries are the
   palette (`See what Runs can use`), the Run sheet (17d `What it used`) and Settings › Shape › Acts (R-5).
   Cold find for M2 and M3 depends on ⌃\ or the palette.
3. **Hatch clash.** The Halden (client) Profile mark already uses hatching (`kit/components.js` mark textures).
   R-8 asks for a different texture on that mark. Without the change, "hatched = a Run" gets muddied.
4. **The scope cannot be narrowed.** The 51 contract does not require it, but a cautious person wants "no
   sending". The answer is the 10 s hold with Don't send on every send. A scope menu would come first if the
   founder wants it, at a cost of about +3.5 Heft (dialog red).
5. **Cut first if the band reads as chatter:** the download "just did" mode. The list line and view 61's
   downloads already cover it.
6. **Words.** The frame's kit says `Revoke`. R-1 renames it to `End access`, the plainer word for the
   65-year-old.

## 8. Requests to file in `core/REQUESTS.md` when building

- **R-1** Let this module supply the `fr-lease` content (a renderer hook). The frame keeps placement and hatching.
  Rename `Revoke` → `End access`. Show the band in every space of the window while a grant is live.
- **R-2** `ctx.shell.lease({ grants, asked } | null)`, which drives the band, the hatched tabs and the dashed
  "asked for" tabs. Chrome inert while a dialog is open. `Alt+Control+Period` dispatched to the module.
- **R-3** DN fixtures: `executor`, a grant whose scope includes sending, 5+ past grants across 2 Profiles, an
  action log (opened, filled with field names, sent, downloaded, uploaded, refused), a second live grant in
  Lisbon move (Personal), and a Run browser for r-415 with a picture.
- **R-4** Health words: `A Run's browser is still open`.
- **R-5** A palette command `See what Runs can use` (need: what can Runs use, end Run access, what did the Run do),
  and a link to the Run panel from Settings › Shape › Acts.
- **R-6** At 960 in Sidebar only, the side panel covers the page instead of pushing it.
- **R-7** Check the dialog territory range at 960 (see §6).
- **R-8** A different texture on the Halden Profile mark.

Variant: `familiar: 'chrome'`. The band echoes Chrome's "controlled by automated software" bar, and the dialog
echoes Chrome's equal-weight permission prompt.
rest/main: 50 Disposable/Restricted · 51 Granted/Requested · 52 No leases/Action log · 53 Navigate/Submit.
Keys declared: `Escape`, `Enter`, `Alt+Control+Period` (and `Alt+Meta+Period` once the host passes ⌘).

## 9. Build (API 1.1, 2026-10-29): where the code departs from these notes

Files: `runs-leases.d.js` (all four views, the `lease-bar` hook, one palette command), `.css`, `.paths.js`.
- **Dialog cut order applied** (§6): 960 measured red (42.7). It is now 380 px wide (`--dn-dialog-w`). The
  `Never your passwords or cookies.` line moved to the panel's Restricted line. The "It could" label is gone.
  The fresh state says "A Run asks again for 2 of your tabs" (no extra line). The send note is cut: the scope
  names "send them" and every send is held in the bar with Don't send. Dialog states: 21–22 at 1440, 29–30 at 960.
- **51 quiet state is Requested, task state Narrowed.** 51 exists only while a Run asks, so the dialog is what
  people see most. A live grant is not "at rest", and an empty frame measures other lanes' chrome, not this view.
  Expired is spoken, not toasted.
- **Toasts never name a Run** ("Access to your tabs ended. It was told."). A toast outlives a switch-off, and
  off means gone.
- **⌃\ is the review panel now.** The Run panel opens from the bar sentence, the palette ("See what Runs can
  use") and F6. Asked tabs carry the tab phrase "Run asks" (R-2 answer), not a dashed outline.
- **Times show only under 5 min left: not built.** The bar says "until 15:35" only.
- **52 shows 2 past grants at rest, 4 in Historical**, with "Show older (n)". The empty line is one sentence.
- Both Stage-1 scopes have states: read-only (51 Requested, 52 Active, 53 Navigate, Refused) and with sending
  (51 "Requested · may send forms", 52 Action log, 53 Fill/Submit/Download/Upload/Interrupted).
- Requests filed: R-52d-1 (hatch follows the grant), R-52d-2 (one lease bar; measure with the cluster mix),
  R-52d-3 (health words in One row), R-52d-4 (key list typo, F6 to the bar, command gating, budget for live grant).
