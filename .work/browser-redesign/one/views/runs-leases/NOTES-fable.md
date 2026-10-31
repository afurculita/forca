# Runs & leases · Fable (letter a) · views 50, 51, 52, 53

Design only. Built later against `one/core/API.md` after it freezes. Module: one file `runs-leases.a.js` registering
four views (`50-run-context`, `51-lease-grant`, `52-lease-audit`, `53-brokered-actions`), one shared CSS block, one
`.paths.js`. Every state carries `needs: 'acts'`; with Acts off the whole cluster does not exist (`data-ai-feature="runs"`).

Words on screen never say "lease", "Browser Context", "AI" or "Steward" (`kit/vocabulary.json` bans them). The person's
word is **access**: "Run r-412 has access to 2 of your tabs until 15:35." The Run's own browsing place is its **window**.

## 1. Mechanism: one sentence, one hatch

Every surface in the cluster is the same object: **the access sentence**. Subject first, always the same five slots in
the same order: `Run <id> · <can / is / did / may not> <action> · <tabs> in <space> · <Profile plate> · until|at <time>`
and at most one button at the end. The chrome strip (frame-owned, `DK.lease`) is that sentence. The grant dialog's
headline is that sentence in the future tense. Each row of the audit page is that sentence in the past tense. Each
line of the activity panel is that sentence with one verb. Narrowing in the grant dialog edits two words of the
sentence (`2 tabs`, `30 min`) in place; nothing else is editable. The second half is **the hatch**: the frame's existing
grey 135° hatch (`.fr-leased`) means "a Run can reach this" and appears in exactly four places: the leased tabs, the
Run window's outline, the grant dialog's outline, and a 14 px hatched square before the Run's name on any live row.
Grey, so it survives greyscale and adds no hue; a texture, so it never relies on colour.

Why it beats the obvious alternative. The obvious design is a consent card per fact (Project, space, Profile, Run,
executor, target, scope, duration) and a running log in the chrome. Eight cards make the person scan eight boxes and
grant without reading (Miller); a log in chrome makes every navigation a notification (the cluster's top bloat risk,
synthesis § 3). One sentence puts the eight facts in reading order in about 30 words, and the same sentence in four
tenses means the person learns the shape once: what they allowed, what is happening, what happened, are the same line.
Two surfaces can never disagree about whether access is live, because they render the same `DN.lease` object.

Facts chunked into three lines (Miller, 8 → 3): **who** (Run, its title, who started it, Project) · **where** (exact tabs,
space, Profile plate: the same `DK.plate` object as the chrome, challenge B2) · **how much, how long** (scope, duration,
expiry). The Profile is always shown by the plate, never by an id.

## 2. Per view

Legend: `[Button]`, `(link)`, `▾` menu, `░` the hatch, `◍` Profile plate (mark + name). Words are the exact words.
Slot per view: 50 `page`, 51 `dialog`, 52 `page`, 53 `panel`. Key `⌥⌘.` = end the Run's access (REVIEW.md: never
`⌘⇧R`). It is declared by 50, 52 and 53 and works wherever the strip is live. `Esc` never grants or revokes anything.

### 50 · Run window (slot `page`)

Where the Run browses. Reached by "Watch" on the strip or on the Run (17d), never from the tab row: it is not a tab,
not a View, not a space. It replaces the page under your chrome while you watch; your tab row stays as it is. The
hatched 2 px outline and the header line are the distinction (Von Restorff); the page inside is the site the Run sees.

```
┌░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░┐
░ ░ Run r-412 · Compare Persona and Onfido pricing · own window · nobody signed in · nothing kept ░
░   You are watching. Your clicks do nothing here.        [Stop this Run]   [Back to my tabs] ⋯ ░
░ ┌──────────────────────────────────────────────────────────────────────────────────────────┐ ░
░ │  (the page the Run is on, scrollable, not clickable)                                    │ ░
░ └──────────────────────────────────────────────────────────────────────────────────────────┘ ░
└░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░┘
```

The header is two lines of 14 px text, no fill (no box inside the outline). Buttons: `Stop this Run` (ends the Run,
Runtime told), `Back to my tabs` (Esc), `⋯` (Open the Run · Turn off Runs for Halden onboarding · Turn off Runs for
Studio). Keyboard: focus lands on the header line (tabindex −1, announced); `Tab` → Stop → Back → ⋯; `Esc` = Back.
`↓`/`↑` scroll the watched page. `⌥⌘.` does nothing in the disposable state (nothing to revoke) and says so: announce
"This Run has no access to your tabs."

| State | Header sentence (line 1) and what changes |
| --- | --- |
| Disposable (rest) | as drawn: `own window · nobody signed in · nothing kept` |
| Restricted | `░ Run r-412 · in your tab Pricing · Persona · Halden onboarding ◍ Studio · until 15:35 [End access]`. The watched page is your leased tab. Line 2 adds `(Take over)`: stops the Run's work in this tab without ending access (53 Interrupted). The strip above shows the same sentence; the header does not repeat `until`, it shows it once in the strip when the strip is visible (`ctx.shell.flags` tells us). |
| Created / active / destroyed | Line 1 ends with `· started 15:04` → `· browsing now` → the window closes itself; the Run (17d) records `Its window closed 15:11`. Defect: `Run r-412 ended 15:11 but its window is still open. [Close it now]` replaces line 2; this is the only state with a bold line. |
| Inspected | What is drawn: watching is the default. No grant happens by looking. Scroll works, clicks do not; the pointer is the default arrow, never a hand. |
| Terminated by the person | After `Stop this Run`: line 1 `Run r-412 stopped 15:09 · the Run was told · its window is closed`; line 2 `[Back to my tabs]`. Announced. |
| Denied | Line 2 becomes: `Asked to use your Halden SSO tabs · not allowed without you · the Run was told and will not ask for more.` plus `(Why)` → one sentence: "A Run never gets a signed-in Profile unless you give it specific tabs for a set time." |
| Never ambient | Line 2 becomes: `Your tabs in Studio, Personal and Halden SSO are not reachable from here.` Shown with the person's own tab row above, so the contrast is judgeable. |

Difficult state: a Run title of 90 characters. Line 1 clips the title with an ellipsis after 48 characters, full title
in `title=` and in the accessible name; the five slots keep their order and never wrap into a second row.

### 51 · Access request (slot `dialog`, modal, focus trapped)

The single most consequential dialog in the product, so the only dialog with the hatched outline. No filled header,
no cards: three lines under one headline, two buttons, one link. `Allow` is never focused first.

```
┌░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░┐
░                                                                      ░
░  Run r-412 wants to use 2 of your tabs for 30 minutes                ░   ← headline, 17 px
░                                                                      ░
░  Who    Compare Persona and Onfido pricing · started by you 15:04    ░
░         in Project Halden onboarding                                 ░
░  Where  Pricing · Persona                                            ░
░         Document verification · Onfido                               ░
░         in Halden onboarding · ◍ Studio                              ░
░  What   Read pages and fill forms · until 15:35, then access ends    ░
░                                                                      ░
░  (Fewer tabs or less time)                                           ░
░                                                                      ░
░                                  [Not now]      [Allow until 15:35]  ░
└░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░┘
```

480 × 300 at 1440 × 900; 440 × 290 at 960 × 700 (`Who`/`Where`/`What` labels move above their lines). Tab titles are
`data-heft="content"`. Keyboard: focus starts on the dialog itself (role `dialog`, labelled by the headline), the
screen reader hears headline then the three lines; `Tab` → `Fewer tabs or less time` → `Not now` → `Allow until
15:35`; `Esc` = `Not now`; `Enter` acts only on the focused button. `Allow` is the last stop (Fitts: still large,
right-aligned where the newcomer expects the primary button; Hick, relaxed: the deliberation comes before it).

| State | What changes |
| --- | --- |
| Requested (rest, main) | as drawn |
| Fresh grant required | A second request from the same Run shows the same dialog; line `What` gains `Your earlier access ended 15:35. Nothing carries over.` No "remember" control exists (ADR-0033). |
| Narrowed | `(Fewer tabs or less time)` expands in place (one click; the dialog grows 70 px): each `Where` tab gets a checkbox (checked; you can only remove, never add: adding would widen what the Run asked for); `What` gains `For [30 min ▾]` with `10 min · 30 min · Until this Run ends (at most 2 h)`. The headline rewrites live: `…use 1 of your tabs for 10 minutes`; `Allow` rewrites: `Allow until 15:15`. The recorded grant is the narrowed one. Unchecking every tab disables `Allow` and says `Nothing left to allow · Not now`. |
| Granted | Dialog closes; the strip appears with the same sentence: `░ Run r-412 can use 2 tabs here until 15:35 [End access]`; leased tabs get the hatch; announced "Run r-412 has access to 2 tabs until 15:35". Thirty seconds before expiry the strip says `until 15:35 · 30 s left` (text only, no colour, no renewal button): request to the frame, R-a1. |
| Denied | Dialog closes; toast (transient) `You said not now. Run r-412 was told and will not ask for more.` The Run (17d) shows the boundary. |
| Expired | Strip leaves; toast `Run r-412's access to your tabs ended at 15:35.` Nothing asks for a new grant. |
| Revoked mid-Run | `End access` on the strip or `⌥⌘.` anywhere: strip leaves at once, toast `Run r-412's access to your tabs ended at 15:12. The Run was told and is stopping.` No reason asked, no confirmation, no "are you sure". Same toast shape as Expired: same safety result, different time and cause recorded in 52. |

Difficult state: a request for 6 tabs with long titles. `Where` lists all 6 at one line each (checkbox group counts
`1 + log2(6)`), titles clipped at 56 characters with full title on hover and in the accessible name; the dialog grows
to 420 px tall and scrolls inside `Where` only beyond 8 tabs. The headline and the buttons never scroll away.

### 52 · Access given to Runs (slot `page`)

A plain page, like a settings page: active rows first, history below, chronological. Reached by clicking the strip's
sentence, from the Run (17d), from the palette ("Access I gave Runs"), and from Settings › Runs. Nothing here is sent
anywhere; the page says so once.

```
Access you gave Runs                                                        ⋯

Now
░ Run r-412 · Compare Persona and Onfido pricing · 2 tabs in Halden onboarding · ◍ Studio
  Read pages and fill forms · since 15:05 · until 15:35 · 15 min left              [End access]
  ▸ What it did (5 actions, 1 submit)

Before
  Run r-408 · Check Onfido contract minimums · 1 tab in Halden onboarding · ◍ Studio
  since 14:10 · you ended it 14:31 · 3 actions, nothing submitted                     (Open Run)
  Run r-391 · Collect pricing pages · 3 tabs in Halden onboarding · ◍ Studio
  Thu 22 Oct · ended when time ran out · 7 actions, 1 download                        (Open Run)

Kept on this Mac only. Nothing here is sent anywhere.
```

Keyboard: `Tab` reaches `⋯`, then rows; inside the list `↓`/`↑` move between rows, `Enter` expands `What it did`,
`⌥⌘.` on an active row ends access (announced: "Access ended. Run r-412 was told."). `End access` is the only
button and is 36 px tall (Fitts: the panic action). `⋯`: Turn off Runs for Halden onboarding · Turn off Runs for Studio
(the `ai.acts` in-place off; § 3).

| State | What changes |
| --- | --- |
| No leases (rest) | `Now` section is one sentence: `No Run has access to your tabs right now. Runs ask you each time; nothing is remembered.` `Before` lists history or `No Run has used your tabs yet.` Designed as the good outcome: one sentence, no empty table, no illustration. |
| Active lease (main) | as drawn. The strip above shows the same `DN.lease` sentence; both render the same object so they cannot disagree. |
| Action log | `▸ What it did` expands under the row: the 53 lines, past tense, grouped by kind with consequential kinds first: `Submitted 1 form · Pricing · Persona · the fields: company size, country · 15:09` then `Filled 1 form`, `Opened 3 pages`. Each line names the page by the tab's title. Never a page body, never a value typed into a field, never a credential field (those are out of scope entirely, so there is nothing to log). |
| Revoked | History row: `since 15:05 · you ended it 15:12 · 5 actions, 1 submit`. Who and when; the Run was told. |
| Expired | History row: `since 15:05 · ended when time ran out 15:35`. No row offers a new grant. |
| Multi-fault | Active row during a degraded Runtime after you end access: `Access ended 15:12. Your tabs are closed to the Run. The Runtime is not answering, so the Run may not know yet.` The strip is already gone (browser core enforces, not the Runtime). The frame's health words carry the Runtime state; this page repeats nothing about it beyond that one sentence. |
| Historical | `Before` keeps rows for as long as the person's local policy keeps them; after 20 rows `(Show earlier)` loads 20 more. The footer line `Kept on this Mac only` is the only place this is said. |

Difficult state: 40 long-lived tabs and a Run that used 9 of them. The row says `9 tabs in Halden onboarding`; the
titles appear only inside `What it did`, one per action line, clipped at 56 characters. Row height never grows.

### 53 · Run activity (slot `panel`, `⌃\`)

What the Run is doing, one line per action, newest at the bottom, in the side panel so it never covers the page and
never steals focus. It opens only when the person opens it (`⌃\`, or `Watch what it does` on the strip's `⋯`). When
the panel is closed, consequential actions still announce themselves through the frame's one toast (§ Consequence).

```
Run r-412 · Compare Persona and Onfido pricing              [End access]
░ 2 tabs in Halden onboarding · ◍ Studio · until 15:35

15:06  Opened   Pricing · Persona
15:07  Opened   Document verification · Onfido
15:08  Filled   Pricing · Persona · 3 fields: company size, country, volume
15:09  Submitting the form on Pricing · Persona  in 3 s          [Stop]
```

The verb is the loud part. `Opened` and `Filled` are regular weight; `Submitting`, `Downloaded`, `Uploaded`,
`Not allowed`, `Stopped` are bold (Von Restorff, by weight not colour). The right column holds at most one button.

**Consequence.** A submit, download or upload waits 3 s before dispatch where the host can hold it. The line reads
`Submitting the form on Pricing · Persona  in 3 s  [Stop]` and counts down in words (`in 2 s`, `in 1 s`); no bar, no
animation (Signals part). With the panel closed, the frame's toast shows the same sentence with `Stop` as its action
(request R-a2: a toast action label other than `Undo`). `announce()` says it once. The person has time to see a
submit coming (Doherty, inverted). Focus never moves.

Keyboard inside the panel: `↓`/`↑` move between lines; `Space` on a pending line = Stop; `Enter` on a line opens its
page (your leased tab) or file (download); `⌥⌘.` ends access; `⌃\` closes the panel.

| State | The line |
| --- | --- |
| Navigate (rest) | `15:06  Opened  Pricing · Persona` · within the leased tabs only |
| Form fill | `15:08  Filled  Pricing · Persona · 3 fields: company size, country, volume` · field names, never values; credential fields do not exist in scope so they are never listed |
| Submit (main) | `15:09  **Submitting** the form on Pricing · Persona  in 3 s  [Stop]` → `15:09  **Submitted** the form on Pricing · Persona  (Open)` |
| Download | `15:10  **Downloaded** onfido-pricing-2026.pdf · 880 KB · kept with Run r-412  (Open)` · lands in the leased Profile's downloads (61), attributed to the Run, not a Project Resource |
| Upload | `15:10  **Uploading** Halden KYC requirements v2.pdf from ~/Downloads to Pricing · Persona  in 3 s  [Stop]` · exact file, chosen by you in the Run's grant, never a folder or pattern |
| Refused | `15:11  **Not allowed**  Open Halden SSO · outside the 2 tabs you gave · the Run was told` · logged, not renegotiated |
| Interrupted | `15:11  **Stopped** by you before it submitted · the form on Pricing · Persona is filled, not sent` · access continues; the strip is unchanged |

Difficult state: 60 actions. The panel scrolls; the header (two lines) stays; the newest line stays in view unless the
person has scrolled up, in which case a single line `(3 new, 1 submit)` appears at the bottom.

## 3. Moments of need

No row in `core/settings.js` names 50–53. The one row that touches the cluster is `ai.acts` (owner 17d). Duration,
"remember" and a default grant length are deliberately not settings (ADR-0033; synthesis § 2b): the Run asks, the
person narrows, every time. I offer `ai.acts` in place for **off** only (on is Settings-only, `inPlaceForbidden`).

| Moment | Where | Pointer | Keys | Shows |
| --- | --- | --- | --- | --- |
| 52 · no leases or active · "nothing runs on its own" | page header `⋯` | `⋯` → `Turn off Runs for Halden onboarding` or `…for Studio` (2 steps) | `F6`, `Tab` to `⋯`, `Enter`, `↓`, `Enter` (5 stops) | the menu row reads `Runs: On · Same as Studio`; toast `Runs are off for Halden onboarding [Undo]` |
| 50 · watching a Run · "I don't want this at all" | Run window header `⋯` | same two items, after `Open the Run` (2 steps) | `Tab` ×3 to `⋯`, `Enter`, `↓`, `↓`, `Enter` (7 stops) | same |
| 52 · empty state · "how do I turn Runs on/off" | footer line `Runs ask you each time · (Change in Settings › Runs)` `data-setting-entry="ai.acts"` | 1 click to Settings at the row | `F6`, `Tab` to the link, `Enter` | Settings › Shape › Runs |

`Stop this Run`, `End access` and `Stop` (one action) are never in the same menu as the setting (Acts rule: Stop stays
a separate control). Undo on the setting: the frame's toast with Undo, ≤ 400 ms. Scope is named in the item itself.

## 4. Per frame

The cluster lives in `page`, `dialog` and `panel`, so the four frames change little. Sidebar only and Vertical tabs:
the leased tabs' hatch is drawn by the frame in the side list; the strip sits under the top row as the frame places
it. Tab strip: as drawn. One row: the frame shortens the strip sentence (`Run r-412 · 2 tabs · until 15:35 [End
access]`); the dialog and page are unchanged. At 960 × 700: the dialog is 440 wide with labels stacked; the panel is
the frame's 360 px (it covers 37 % of the width: see § 5); the 52 rows wrap their second line; the 50 header keeps two
lines by clipping the Run title earlier (36 characters). Minimal level: everything stays, since Runs are a Profile
switch not a level; with Acts off, nothing in the cluster renders and no word names it.

## 5. Heft estimate (v1 budgets, Cream, comfortable, 1440 × 900 unless said)

| View · state | Surface | Territory | Controls | Words | Choices | Hues | Small | Nest | Signals | Heft | Band | Biggest cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 50 · Disposable (rest) | page | ink ≈ .04 → 0 | 3 → 0 | 22 → 0 | 0 | 0 | 0 | outline = 1 box → 0 | 0 | **≈ 1** | green | nothing; the page inside is excluded |
| 50 · Denied (busiest) | page | ink ≈ .06 → 0 | 4 → 0 | 44 → 0.5 | 0 | 0 | 0 | 0 | 0 | **≈ 1** | green | the Why line |
| 51 · Requested (rest, main) | dialog | .11 → 5 (960: .19 → 14) | 3 → 6 | ≈ 33 (+3 content) → 8 | 0 | 0 | 0 | 0 | 0 | **≈ 19** (960: **≈ 28**) | green (960: amber) | dialog area at 960; words |
| 51 · Narrowed, 6 tabs (busiest) | dialog | .16 → 11 (960: .26 → 20) | 1 + log2(6) + 1 + 3 ≈ 7.6 → 18 | ≈ 45 → 13 | 6 → 12 | 0 | 0 | 0 | 0 | **≈ 54** | red | controls and choices: a target list in a dialog saturates both parts |
| 52 · No leases (rest) | page | ink ≈ .08 → 0 | 2 → 0 | 36 → 0 | 0 | 0 | 0 | 0 | 0 | **≈ 0** | green | — |
| 52 · Active + log open + multi-fault (busiest) | page | ink ≈ .27 → 4 | End access, Open Run ×2, ⋯, row toggles 3 → 2.6 ≈ 7 → 0 | ≈ 115 (−20 content) → 7.5 | 3 rows → 0 | 0 | 0 | 0 | 0 | **≈ 12** | green | words in the action log |
| 53 · Navigate (rest) | panel | 360 × 820 / window = .23 → 15 (960: .33 → 20) | 2 → 0 | 30 → 0 | 0 | 0 | 0 | 0 | 0 | **≈ 15** (960: **≈ 20**) | green | panel area: the frame's 360 px is the whole cost |
| 53 · Submit pending (main, busiest) | panel | → 15 | Stop, End access, Open ×2 = 4 → 0 | ≈ 80 (−12 content) → 7 | 0 | 0 | 0 | 0 | countdown is text → 0 | **≈ 22** (960: **≈ 27**) | green (960: amber) | panel area, then words |
| Window · 53 open, strip live | window | — | — | — | — | — | — | — | — | frame ≈ 10 + 22 ≈ **32** | green edge | the panel; the strip is a required indicator and stays |

The Narrowed state is the one red. It is a transient, person-opened state (never `rest` or `main`) and the controls
are the person's own narrowing; I would record it with `why: "person-opened narrowing; controls are the consent"`
and ask for a founder exception rather than hide the checkboxes behind a second dialog, which would cost a step on
the one path that must be easy (Hick, relaxed). Fallback if refused: § 6.

## 6. Risks and what I would cut first

1. **51 at 960 × 700 is amber on dialog area alone.** A reviewer will say the dialog is big for 33 words. Cut first:
   drop the `Who`/`Where`/`What` labels (−3 words, −20 px) and the second `Where` line's `in Halden onboarding · ◍
   Studio` into the headline (`…2 of your tabs in Halden onboarding · ◍ Studio`). Keeps every fact, loses the chunking.
2. **51 Narrowed is red.** If no exception: replace the checkbox list with one `[Only Pricing · Persona ▾]` picker
   (controls 1 + log2 of the asked tabs → 1; choices move into the menu, still counted). Loses "see all targets at once".
3. **"Allow" as the last Tab stop** may read as hidden to the keyboard reviewer. The screen-reader path hears the
   whole sentence first, which is the point; if refused, move `Not now` after `Allow` but still never focus `Allow` first.
4. **The 3 s hold before a submit** could be called a delay for its own sake (Doherty). It is the one place the sitemap
   asks for legibility before speed. Cut first: hold only when the person has the panel or the strip visible; never hold
   when the Run's window is being watched (they already see it). Never cut the announcement.
5. **The panel at 360 px** is the heaviest single element in the cluster and I do not own its width. Cut first: ask the
   frame for a 300 px panel at ≤ 1024 wide (request R-a3). Never move the feed into the chrome band: that is the
   cluster's top bloat risk.
6. **The hatch in four places** might be read as decoration by the squint test. Cut first: the 14 px square on rows
   (keep it on tabs, the Run window and the dialog outline, where it marks reach, not history).
7. **Words.** "End access" vs the kit's "Revoke": the kit's `DK.lease` says `Revoke`. One word must win. I pick
   `End access` (plain, says what stops) and will request the kit change (R-a4); if refused, every surface says `Revoke`.

Requests for `core/REQUESTS.md` when building: R-a1 strip shows `· 30 s left` under a minute, text only; R-a2 toast
action label (`Stop`) besides `Undo`; R-a3 panel 300 px at ≤ 1024 wide; R-a4 `DK.lease` button word; R-a5 `DN.runs`
needs an action list for r-412 (opened, filled, submitted, downloaded, refused) and one older ended lease for history.

## 7. Build (2026-10-28/29, API 1.1): where the build departs from the notes

- Files: `runs-leases.a.js`, `.css`, `.paths.js` (one module, four views). Frame hook `lease-bar` on 52/a renders the
  band from the access the mounted view holds (`A.lease`: read-only for 50/52, the dialog's own for 51, with-sending
  for 53) plus the "30 s left" text in 51 expiring. The band and the view can never disagree.
- 51 Narrowed uses the picker fallback (§ 6.2): the headline's `2 tabs ▾` and `30 minutes ▾` are the only pickers;
  the checkbox list is gone. Measured 18.7 (green). The dialog's hatched outline became the 14 px hatch square before
  the Run's name: a second border inside the frame's box would be a box in a box (dialog nesting budget 0 → 1).
- Dialog words cut to ≈ 33 (§ 6.1): no Who/Where/What labels, `Allow` instead of `Allow until 15:35`, `Change tabs
  or time` instead of `Fewer tabs or less time`. Both Stage-1 scopes are built: `requested` (read only) and
  `sending` (may send forms).
- 51 Granted/Expiring/Denied/Expired/Revoked show the person's own leased tab (`page` slot, content region); denied,
  expired and revoked are a persistent tab note, not a toast, so a reviewer can still read them.
- 52 is reached from the Run, the palette command "See what Runs can use" and Settings; the band's sentence is not a
  link (a hook may hold one control, and End access is it).
- 50 Disposable shows Run r-415 (the only `runBrowsers` fixture) while the person's Project stays Halden; the Run menu
  therefore names the current Project. No roving row focus in 52/53 (rows are not controls); buttons carry the keys.
- Open requests: R-50a-1 (Sidebar Run plate overflow), R-50a-2 (view tab "Run Browser Context" with Acts off),
  R-51a-1 (dialog box collapses to 280 px for every dialog variant), R-52a-1 (One row 960 Standard health overflow),
  R-53a-1 (actionLog times before the grant). Heft of the 51 dialog states was measured inside the collapsed box.
