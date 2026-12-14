# Project operations · Opus (d) · "The scope sentence"

Views 13, 17d, 17e, 25, 26. Fixture: Ilinca, Tue 27 Oct 15:20. Design only. Build: `views/project-ops/ops.d.js` + `.css`
(one module, five views) + `ops.d.paths.js`. In wireframes, `← State name` marks the required state a row shows.

## 1. Mechanism

**Every Project operation is one plain sentence that says exactly what it touches, shown at only three sizes.**
- **Bubble** (tell or ask) drops from the chrome control the news is about: the identity plate for "which window,
  which Profile" (13), the Project button for Runs, copies, files and health (17d, 17e, 25, 26). One at a time. A
  tell has at most 2 actions and a ×; an ask has at most 4 choices and Cancel.
- **Sheet** (look and decide) is a one-column page in the tab you came from. Heading = the operation. Under it, the
  scope sentence, always starting "This …". Then at most 3 numbered steps, one open at a time, and one primary button
  that repeats the verb and count. Esc or ← goes back and commits nothing.
- **Receipt** (remember) is the same sentence in the past tense: one row in the Project's Activity (17e).

At rest the cluster draws nothing. Health is the absence of a bubble. A problem that outlasts its closed bubble docks
as two words in the frame's status slot ("Saving paused").

**Why it beats the obvious alternative**: a Project dashboard (health tile, activity feed, destination cards, Run
monitor, file tree) is always on, repeats one fact in three tiles, and breaks at 960 × 700. The sentence costs nothing
at rest and is learned once. The Chrome newcomer reads a bubble like Chrome's downloads bubble; the Arc user reaches
every sheet from ⌘K; the 65-year-old has one place to look; the screen-reader user hears one sentence (F6).

## Shared anatomy (all five views use only these three shapes)

**Bubble**: `overlay` slot, 320 px wide at 960 (360 at 1440), at most 260 px tall. Monochrome glyph (compass, play,
copy-out, folder, warning); colour never carries meaning.
```
                 ▲ points at its anchor
 ╭──────────────────────────────────────────╮
 │ ⇪  Sent 41 items to Notion · Tessellate.   │  15 px semibold: the news
 │    3 stayed here: files over 5 MB.         │  14 px: the scope sentence
 │                         [ Open ]   [ × ]   │  the safe action comes first
 ╰──────────────────────────────────────────╯
```
- **Tell**: `role=status`, announced once, never takes focus. F6 reaches it, Enter = first action, Esc closes. It stays
  until acted on, closed, or the next page load in that window; never timed.
- **Ask**: non-modal `role=dialog`, opened only by something the person just did. Focus goes to its heading; arrows
  move through `data-choice-set`; Esc = Cancel; nothing preselected.
- **Priority**: ask > problem > result > fact; the loser waits in Activity › Needs you; closing one never summons more.

**Sheet**: `page` slot. Column at most 600 px, left-aligned, 24 px gutters. No cards: hairlines between steps, step
numbers in outlined circles. Body 14–15 px, metadata ≥ 12 px. Focus enters at the heading; Tab follows reading order.
A done step collapses to one line with "Change". One ⋯ per sheet holds the rare things (the in-place setting). Every
sheet is reached from its bubble, Project Home, ⌘K by name, and (Standard) the Project menu (R-d5).
```
 ← Halden onboarding redesign                                        [ ⋯ ]
 Share & sync                                                              24 px heading
 This sends 41 items to Notion · Tessellate. 3 stay here. Why?             16 px scope sentence
 ①  What  Keep a copy updated   Change · ②  Which part  What the Project knows · 41 items   Change
 ③  Check and send …                              Cancel   [ Send 41 items ]
```
**Receipt**: `15:20   Sent 41 items to Notion · Tessellate. 3 stayed here.   Open`. The outcome word leads when it
matters ("Denied", "Expired"). Pending rows read "Waiting for the Project service to confirm". **Words**: "Project
service" = the Runtime (support details: "Dunton Runtime 0.9.2"); "Tab access", never the banned word; space and
Profile always together ("Halden onboarding · Studio"); Profile names never truncate.

## 2. Per view

### 13 · Project activation (`13-activation`)

Silent when the person named the target. One bubble from the plate when Dunton chose or must ask.

**Restore eligible View**, **Direct named-space activation** (`overlay`, draw nothing): the target window comes forward
with its last active tab; focus goes into the page; screen reader: "Halden onboarding · Studio window. Onboarding v3 ·
Flows." A direct pick of Bank review brings forward the plate "⛨H Bank review · Halden (client)".
```
 ◀ ▶ ↻ [■S Halden onboarding · Studio] [ figma.com/design/k2Pq/… ]                ⌖  ⋯
 [Onboarding v3 · Flows] [Pricing · Persona] [Document verification · Onfido] …   +
```
**Create new View**: a new window for that space, holding Project Home. It never becomes a tab in another space's
window, even on the same Profile. The tell (left) shows only the first two times. Screen reader: "New window: Async
runtime · Studio. Project Home." **First Project use**: an ask from the Project button or the chosen row (right).
```
 [■S Async runtime · Studio]                            ╭ Q4 pricing page has no space yet.                     ╮
  ▲╭ Projects open in their own window.          ╮     │ Which Profile should it use? Its sign-ins and history │
   │ This is Async runtime · Studio: Studio's     │     │ come with it.                                         │
   │ sign-ins and its own tabs.        [ Got it ] │     │  ■S Studio           ilinca@tessellate.studio         │
   ╰──────────────────────────────────────────────╯     │  ●P Personal         ilinca.radu@gmail.com            │
                                                        │  ⛨H Halden (client)  Managed by Halden Bank IT        │
                                                        │  Open in a General space instead          Cancel      │
                                                        ╰───────────────────────────────────────────────────────╯
```
- Each Profile row is a button: it creates "Q4 pricing page · <Profile>" and opens that window. Fixed order; the active
  Profile is never moved up or preselected. "Open in a General space instead" swaps the rows for "General · Studio"
  and "General · Personal". Keys: focus on the heading, ↓/↑, Enter picks, Esc opens nothing.

**Last-active or default space** (left): every row that offers a Project (10, 03, 07) names its target on a second
line ("Opens in Halden onboarding · Studio"). Enter opens it silently; → or the row's ▾ opens the picker.
**Resolver-selected cross-Profile activation** (right): a tell from the new window's plate. Example trigger: the
Thread "KYC vendor comparison", picked from the command box in Personal · General.
```
 ╭ Halden onboarding redesign opens in                ╮   ╭ ⌖ Opened in a Studio window: Halden onboarding.      ╮
 │  ■S Halden onboarding · Studio  Last used · Default │   │   KYC vendor comparison belongs to Halden onboarding │
 │  ⛨H Bank review · Halden (client)                  │   │   redesign. You were in Personal.                    │
 │  Make the selected one the default       Cancel    │   │              [ Undo ]  [ Other spaces ]  [×]         │
 ╰────────────────────────────────────────────────────╯   ╰──────────────────────────────────────────────────────╯
```
Undo closes what opened and returns focus to the Personal window; "Other spaces" turns the tell into the picker; F6
reaches it. Receipt: "Opened Halden onboarding redesign in Halden onboarding · Studio. You were in Personal."

**Ambiguous resolution** (left), **Context unavailable** (right): asks from the current window's plate. Nothing opens
until the person chooses. Keys as in First Project use. "Look without signing in" opens a disposable Glance.
```
 ╭ Which window should open this link?               ╮   ╭ ⚠ Bank review · Halden (client) can't open now.     ╮
 │ halden.atlassian.net fits two places with          │   │   Halden IT's sign-in check is locking the Profile. │
 │ different sign-ins.                                │   │   Nothing opened; no other Profile was used.        │
 │  ■S Halden onboarding · Studio                     │   │   [ Try again ]  [ Look without signing in ]        │
 │  ⛨H Halden SSO · Halden (client)                   │   │   Open in another space…               Cancel       │
 │  Look without signing in            Cancel         │   ╰─────────────────────────────────────────────────────╯
 ╰────────────────────────────────────────────────────╯
```
**Disposable / restricted Context** (`needs: 'acts'`): the frame draws a Run plate (R-d6): dashed outline, the word
"Run", no Profile mark, so it is distinct without colour. First-time tells from that plate:
```
 [┆Run r-412 · signed out┆]                       [┆Run r-412 · in Halden onboarding · Studio┆]  + frame hatching
  ▲ This window belongs to Run r-412. It is signed     ▲ Run r-412 can read and fill these 2 tabs until 15:35.
    out and closes when the run ends. [Stop run] [×]     Your other tabs are closed to it.   [Stop now] [×]
```

### 17d · Run workspace and review (`17d-run-review`; every state is `needs: 'acts'`)

One sheet, "Ask Dunton". The workbench composer (17) or Enter on a command-box answer (07) opens it filled in. Opening
it reads no page and calls no model. Keys: focus on the heading → Tab to Run options → Tab to the field; Esc = back.
```
 ← Halden onboarding redesign                                    [ Run options ⋯ ]
 Ask Dunton                                                                           ← Scoped composer
 This run sees: this Project + 2 items you picked. Nothing from other Projects or libraries.  ← Visibility line
 ①  What should it do?   [ compare persona and onfido pricing                          ]
     From the command box. Nothing has run yet.                                       ← Command-box handoff (12 px)
 ②  What it gets · 2 items                                                            ← Source Tray and payload guard
     1  Pricing · Persona            captured 24 Oct · sent as text            Remove
     2  onfido-pricing-2026.pdf      880 KB · 1 email address will be hidden   Remove
     3  Studio KYC checklist · version 4 · from Tessellate library             Remove ← Later shared-domain reference
     + Add from this Project          See exactly what is sent ▸
```
- Empty field placeholder: "Say what to do. Nothing runs until you press Start." ② is a plain numbered list, never
  styled like the rail. "+ Add" lists only captured items, plus "From Tessellate library" with exact versions. The
  payload opens as capped plain text ending "Goes to Claude, with your Studio account. claude.ai only."
- With the library row: "This run sees: this Project + 3 items you picked, 1 of them from Tessellate library. Nothing
  else from other Projects or libraries." The count is always ②'s length; the line returns in the review.

**Run Grant**: ③ open, focus on its heading. Nothing starts before Start run; "Not now" is first in Tab order.
```
 ③  Start this run?
     Uses   Claude, with your Studio account     Cost      up to $0.40
     Time   up to 10 minutes, then it stops      Reaches   claude.ai only
     Can't  save to the Project without you · use your tabs              Not now   [ Start run ]
```
**Progress and recovery**: the heading switches to the present tense.
```
 Comparing Persona and Onfido pricing                                 [ Stop run ]
 Working · 3 of 4 sources read · 4 of 10 minutes used
 You can leave this page. The run keeps going and tells you when it's done.
   13:41 Started · 13:43 Read Pricing · Persona · 13:44 Read onfido-pricing-2026.pdf
```
- Second line per state: Queued "Waiting to start · 1 run is ahead of it." · Reconnecting (same live run only)
  "Reconnecting to Run r-412 · it had read 3 of 4 sources." · Needs you "Run r-412 is asking for 2 of your tabs." ·
  Stopped "You stopped Run r-412 at 13:44." · Taken back "Run r-412 lost tab access at 15:20; it kept what it read." ·
  Expired "Run r-412 ran out of time at 10 minutes." · Failed "Claude didn't answer." Each end adds "Nothing was saved
  to the Project." and offers "Start a new run like this" (① ② filled, ③ asked again; never a resume).
- Away: the Project button shows a thin ink ring (R-d5). On finish, a bubble: "Run r-412 finished: 3 findings and 1
  proposal. This run saw this Project + 2 items." [Review] [×].

**Cited result and local review**, with the **Knowledge Change Set** below it:
```
 Run r-412 finished: 3 findings, 1 proposal                Checked 13:47              ← Cited result and local review
 This run saw: this Project + 2 items you picked. Nothing from other Projects or libraries.
 Persona charges $1.50 per verification above 500 a month. [1]   Onfido requires a 12-month minimum contract. [2]
 No source · Onfido is probably cheaper at 2,000 checks a month.
 The run suggests 1 change to what the Project knows                                  ← Knowledge Change Set
 Mark "Onfido requires a 12-month minimum contract" as out of date. Why: monthly plans are now listed. [2]
                             Accept   Edit   Reject   Decide later
```
- Until the Runtime confirms: "Run r-412 says it's done. Checking its work…", and nothing can be accepted. Nothing
  becomes memory because the run finished. A Project write asks in place: "Save 1 change to Halden onboarding
  redesign?" [Cancel] [Save] → "Saved 13:52 · receipt c-91".

**Coding Run diff and review** (fixture R-d1, Run r-418) and **Browser action request** (a separate block at the top
of the sheet, never inside ③; when the person is away, the same words come as an ask from the Project button):
```
 Run r-418 changed 3 files in halden-app                                              ← Coding Run diff and review
 Code: halden-app, attached on this Mac · Folder: app/auth · From main at 4f2a91c · On branch run/r-418
 Checks: 41 passed, 0 failed (14:10)
   app/auth/stepup.ts +42 −8 ▸ (an inline diff opens under the row) · passkey.ts +17 −2 · stepup.test.ts +61
                     Discard   Open in editor   [ Merge into main… ]   (asks in place; never "Accept")
 ─────
 Run r-412 asks to use 2 of your tabs in Halden onboarding · Studio for 30 minutes:   ← Browser action request
 Pricing · Persona and Document verification · Onfido.        Don't allow   [ Review request… ]  (→ 51)
```

### 17e · Health, activity and recovery (`17e-health`)

No filter bar, no sorting: only operations the person started, plus required browser receipts. ▸ opens a row in place
("Who: You · Checked by: Project service and browser · Receipt l-77 · 15:05"). Outcome words are text in a fixed
column: Allowed · Asked · Denied · Rejected by a Project rule · Taken back · Expired. A pending row has no tick.
```
 Activity
 This shows only Halden onboarding redesign's work. Your browsing isn't here.
 Everything is saved · Project service 0.9.2 · checked 15:18                    ← Healthy / quiet (chrome shows nothing)
 Needs you
   Run r-415 is reconnecting · it had read 3 of 5 sources          Open run     ← Run attention / recovery (→ 17d)
   The notes folder is missing on this Mac. The Project is safe    Find it · Open in Project files  ← Vault recovery
   at version 212.
 Outside Dunton (absent until chartered; needs Acts)                            ← Future observed-session health
   halden-app session in Herdr · can't check since 15:12 · decision needed   Inspect · Open in Herdr · Detach
 Today
   15:35  Expired   Run r-412's access to 2 tabs.                         ▸     ← Policy outcome
   15:05  Allowed   Run r-412 to read and fill 2 tabs until 15:35. You · browser   ▸
   15:02  Saved 2 notes · waiting for the Project service to confirm      ▸     ← Receipt and activity
 Tabs used by runs: Tab access · Your browsing: History                         ← Separate audits (→ 52, 61)
```

**Degraded / unavailable / incompatible / recovering**: when the problem starts, a bubble from the status slot: "⚠
Saving to Projects is paused. Browsing works, and Projects can still be read." [See what works] [×]. After it is
closed, the slot keeps "Saving paused" (R-d3). The sheet opens with:
```
 Saving to Projects is paused since 15:12. Nothing is lost.
   Browsing  works · Reading Projects  works · Saving to Projects  paused, 2 changes wait here · Runs  paused
 [ Restart the Project service ]   Details for support
```
- Unavailable: "Projects can't be opened: the Project service isn't running. Browsing works." Incompatible: "Restart
  Dunton to finish updating the Project service." Recovering: "Reconnecting… 2 waiting changes save when it's back."

### 25 · Share & sync (`25-export-sync`)

Keys: ↑/↓ inside each radio group, Enter = Continue, Esc = back. ⌘K finds it by "export", "mirror", "Notion".
```
 Share & sync                                                                         ← Choose operation and scope
 This never changes the Project itself. You choose what leaves Dunton.
 ①  What do you want to do?
     ○ Save a copy   a file or folder you keep        ○ Keep a copy updated   in Notion or another app
     ○ Bring things in   from another app; you review each one     ○ Keep in step with another Dunton
 ②  Which part?   ○ The whole Project ○ What the Project knows ○ Items you pick ○ One report or file
     Not included: Tessellate library
 ③  Where?
 Editing the Project's files in your own editor isn't sharing. Use Project files.
```
- **Command handoff**: "mirror this to Notion" fills ① and ③, plus a 12 px line: "From your command. Check each step;
  nothing is sent yet." The account comes after the scope: "Notion account: ilinca@tessellate.studio (Studio)".

**Portable export** (① Save a copy):
```
 This saves a copy in a folder on this Mac. Nothing goes online.
 ③  How much?   ○ Small: records and links · 2 MB    ○ Standard: with attachments · 48 MB
                ○ Everything: with page snapshots · 310 MB
     Where?     [ Choose folder… ]   or   ○ One .duntonproject file
     What goes in ▸  Included: notes, sources, decisions · Never: sign-ins, passwords, caches · Hidden: 2 emails
                                                     Cancel   [ Save copy ]
```
**Destination capability and mapping** (③ for Notion) and **Preview and approval** (④). Pressing Send is the
confirmation. Picking "daily" adds one line: "Only these 41 items, to this Notion page. Anything more asks again."
```
 ③  Notion can    make and update pages, keep links between them                     ← Destination capability
     Notion can't  hold files over 5 MB (they become links), tell when both sides changed
     Layout        Knowledge pages, version 1      Change   · Not carried: 2 page snapshots   Why?
 ④  Check and send · from Project version 212, frozen 15:20                           ← Preview and approval
     Creates 38 pages · Updates 0 · Changes shape 3 (files over 5 MB become links)
     Hidden 2 email addresses · Left out 3 (Why?) · Deletes in Notion: none
     Then   ○ Just once   ○ Send changes to these 41 items daily at 16:00
                                          Cancel   [ Send 41 items to Notion ]
```
**Active destination**, **Drift, conflict, and remote disappearance**, **Receipt and partial recovery**. Once a
destination exists, the sheet opens on its sentence, not on ①. There is no card on Home. Drift first arrives as a
tell from the Project button: "2 Halden pages were edited in Notion. Nothing changed in the Project." [Review] [×].
```
 This sends what the Project knows to Notion · Tessellate.                            ← Active destination
 Last sent 14:02 (version 208). 3 changes here go at 16:00.
 [ Send now… ]   Pause   Details ▸                          Make another copy or mirror ▸
 ─────
 2 pages changed in Notion since 14:02. Sending to them is paused.                    ← Drift, conflict, disappearance
 None of these change or delete anything in the Project.
   Vendor shortlist · edited in Notion 14:40      Bring it in for review   Replace with the Project's…
   Decisions · changed in both places · frozen    Compare
   "Halden onboarding" page moved or deleted      Find it   Make it again   Stop sending there
 ─────
 Sent 38 of 41 items to Notion at 15:20. 3 didn't go: Notion was busy.                ← Receipt and partial recovery
   Vendor shortlist       created · notion.so/Vendor-shortlist-8c1…                 Open
   KYC requirements v2    not sent · Notion was busy
 [ Try these 3 again ]   Sends exactly the same 3 items, nothing more.     Receipt d-55
```

### 26 · Project files (`26-vault`)

⌘K finds it by "files", "folder", "editor". Listings and bodies come from fixture R-d1 (counted at ¼). Location offers
Project folder · halden-app (code, attached) · Halden brand kit (read only). The listing is a `listbox` (↑/↓, Enter).
```
 ← Halden onboarding redesign                     [ Open project folder ]  [ ⋯ ]
 Project files                                                                        ← Browse Project files
 These files are the Project, on this Mac. Nothing here leaves Dunton.
 Location [ Project folder ▾ ]      [ Find in Project folder           ]
 Watching notes for edits from other apps · nothing waiting     Pause watching        ← Watching / clean
 Project folder › notes
   Vendor shortlist.md               you edit · 15:10
   Liveness check ideas.md           not in the Project yet · Add                     ← New file discovered
   Persona call notes.md             missing since 15:14 · Dunton kept a copy         ← Moved, missing, …
                                     Find it · Put it back · Let it go · Delete for good…
   DUNTON.md                         can't be read: line 4 · the last good version is in use · Open in editor
   .dunton /                         Dunton's own · not editable elsewhere
```
- Moved: "Vendor shortlist.md seems to have moved to archive. Same file?" [Yes, follow it] [No, it's new]. Duplicate:
  "2 copies of Vendor shortlist.md" [Choose the Project's copy…].
- **Unavailable, read-only, or no managed root** replace the scope sentence with the reason: "Project files need the
  Dunton app on this Mac. This window can't reach the folder. The Project is safe." [Look at the Project] [Save a
  copy…] · "Halden brand kit is read only. You can look, not change." · "Dunton isn't watching any folder for edits
  from other apps." [Watch notes for edits…]
- Tells (Project button): "Saved your Obsidian edit to Vendor shortlist.md as version 15." [Open] [×] (Clean known
  file-owned revision applied) · "New note in notes: Liveness check ideas.md. It isn't part of the Project yet." [Add
  to Project] [×] · "An edit to a decision needs you: Use passkeys for step-up authentication." [Review] [Later].

**Bounded preview, search, compare** and **Unsupported preview**: the preview sits right of the list at 1440 and
replaces it at 960 (← back). Search takes words or `*.md` patterns, in this location only. Compare is two plain
columns; added text is underlined and removed text struck through, in ink.
```
 Vendor shortlist.md · notes · 2 KB · version 14      [ Open in editor ]  Compare with…  ← Bounded preview
 (capped text preview)
 Looking at a file doesn't add it to anything.      (with Acts on: "…doesn't give it to runs.")
 ─────
 Halden KYC requirements v2.pdf · sources · PDF · 2.4 MB                              ← Unsupported preview
 Dunton doesn't show PDF files here.      [ Open in Preview ]  Show in Finder  ← Back
```
**Semantic or protected change needs review** and **Concurrent change / conflict**. There is never a silent
last-write-wins. With Acts off, the middle column reads "In Dunton · you, 15:08".
```
 A decision was edited in Obsidian at 15:12. The accepted version stays in use until you decide.  ← Semantic change
   Accepted (12 Oct)                        │ Edited in Obsidian
   Use passkeys for step-up authentication. │ Use passkeys, with SMS as a fallback.
                       Keep the original   Use the edit   Decide later
 ─────
 Vendor shortlist.md was changed in two places                                        ← Concurrent change / conflict
 Before · version 14, 15:00 │ In Dunton · Run r-412, 15:08 │ In Obsidian · 15:10   (stacked at 960)
     ○ Combine both…   ○ Keep Dunton's   ○ Keep Obsidian's   ○ Keep both as two notes      [ Continue ]
```
**Applied / reviewed / paused receipt**: Activity rows ("Saved Vendor shortlist.md from Obsidian · version 15"). Paused,
the watching line reads "Watching is paused; edits are checked when you resume." [Resume]; nothing waiting commits.

**Quiet (cluster tour)**: product default (Tab strip, Minimal, AI off); the cluster draws 0 px. **Difficult**: Halden
at Month 3 (40 tabs), hatched band for l-77, saving paused, r-415 reconnecting, Notion drift, long names. The chrome
shows only the band and "Saving paused"; the one bubble is the problem (it outranks the later Notion tell); Needs you
lists 3 rows; a 40-tab restore stays silent; long names wrap to two lines; only the chrome ellipsizes space names.

## 3. Moments of need

Only `ai.acts` (owner 17d) names these views; turning it on is Settings only (`inPlaceForbidden`). No new settings:
activation targets, export modes, delivery times and file watching are choices inside each operation.

| Moment | Doing | In place | Pointer | Keys |
| --- | --- | --- | --- | --- |
| `before-run` (primary) · 17d Scoped composer | "I want nothing to run on its own" | Run options ⋯ beside the heading; menu heading "Runs: On · Same as Studio" (`explain`) | Run options → "Turn off Runs for this Project" (2) | Tab, Enter, Enter (focus starts on the heading; the menu opens on item 1) |
| `before-run-profile` · same | "No Runs anywhere in Studio" | same menu, item 2 | Run options → "Turn off Runs for Studio" (2) | Tab, Enter, ↓, Enter |
| `while-running` · 17d Progress | "Stop it doing things by itself" | the same ⋯; Stop run stays a separate button | Run options → "Turn off Runs for this Project" (2) | Tab, Tab, Enter, Enter (the first Tab lands on Stop run) |

- `expect`: `{ value: false, scope: 'project' }` (item 2: `'profile'`). Controls carry `data-setting="ai.acts"`.
- Undo = the frame toast (`say: 'Runs are off in this Project'`). Off means gone: the sheet leaves via `ctx.back()`;
  Undo brings it back, focus on Run options. A working run continues; the toast says "stop it from its page."
- Fallback: Settings › Shape › Acts; backstop: Settings search and ⌘K. Reach forecast 92.5 (77.5 while Cold pending).

## 4. Per frame and level

| Frame | Bubble anchor | Sheet | Status words |
| --- | --- | --- | --- |
| Tab strip | under the plate (left) or the Project button (right); arrow points up | 600 px column | after the address |
| One row | the same, under the single row. At 960 the plate shows only its mark, so bubbles always spell out "space · Profile". | same | after the address |
| Vertical tabs, Sidebar | right of the sidebar's top block; arrow points left; tops aligned | the column fills the narrower page, 24 px gutters | under the plate |

- **960 × 700**: bubbles 320 × ≤ 260 px (under 40 % of the page); two-column parts stack, each with a heading.
- **Minimal**: no cluster entries in the Project menu (⌘K and Project Home reach all); bubbles only for operations the
  person started, and for 13. **AI off**: 17d is gone; Run rows and the word "Runs" leave 17e, 25 and 26 (`gone.cjs`).

## 5. Heft estimate (my forecast; the probe decides)

| View | At rest | Busiest state | Estimate vs budget | Biggest cost |
| --- | --- | --- | --- | --- |
| 13 | 0 (no surface; window = frame) | First Project use ask | overlay ≈ 5 (green ≤ 20); window ≈ 15 | words: account lines (content, ¼) |
| 17d | composer sheet ≈ 8 | Cited result + proposal ≈ 14; Coding diff, one file open ≈ 17 | page (≤ 25); diff ≈ 24 if its text is not in DN | controls (4 per proposal); diff words |
| 17e | 0 (healthy draws nothing); sheet ≈ 9 | Degraded + 12 rows | page ≈ 14; frame +2 with docked words | words in rows (DN.events at ¼) |
| 25 | 0; ① sheet ≈ 9 | Drift with 3 items | page ≈ 13 | controls: 2–3 actions per item |
| 26 | 0; listing ≈ 10 | Three-way conflict at 1440 | page ≈ 18 (heaviest); window ≈ 28 (≤ 32) | territory: three columns of ink |

Hues 0 (ink + one accent; Profile marks are identity). Nesting depth 1 (rows unboxed). One signal: the ring.

## 6. Risks and what I cut first

1. **In-page Run Grant, not a modal.** "Grant dialogs keep focus" may be read literally → fallback: ③ in `dialog` (+8).
2. **A missed tell** (keyboard user, no F6). If a lasting marker is demanded: "Needs you · 1" atop the Project menu.
3. **Cut first**: 25's fourth operation ("Keep in step with another Dunton") becomes a link until a peer exists.
4. **Cut second**: 26's compare, then search (the editor does both). **Cut third**: the progress ring.
5. **Words**: "Project service" vs the frame's "Runtime" (R-d3); "Look without signing in" must match the Glance cluster.

**Requests to file in `core/REQUESTS.md` at build time**
- **R-d1 · fixtures**: space `halden-review` "Bank review" (Halden (client), Project halden); a Project with no space;
  coding run r-418 (files, diff text, checks); library item "Studio KYC checklist v4"; a Notion destination (counts,
  receipts, 2 drifted pages, 1 moved page); the Vault (roots, listing, bodies, conflict triple, missing, new, decision
  edit); Runtime status values; receipt fields on `DN.events` (actor, outcome, id, validators).
- **R-d2 · frame**: `ctx.shell.anchor('plate' | 'project' | 'status')` → that control's rect in every frame.
- **R-d3 · frame**: `ctx.shell.status({ words, state })` docks words in the health slot; a click opens that 17e state.
- **R-d4 · frame**: the F6 cycle includes an open `[data-bubble]`; Esc closes it and focus returns.
- **R-d5 · frame**: `shell.projectProgress(f, label)` (ink ring); Standard Project menu + Activity, Share & sync, Files.
- **R-d6 · frame, with Runs & leases**: a Run window plate (dashed outline, "Run", no Profile mark).
