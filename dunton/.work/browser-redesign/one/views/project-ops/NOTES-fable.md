# Project operations · Fable (letter a) · views 13, 17d, 17e, 25, 26

Fixture: Profiles Studio / Personal / Halden (client); Project "Halden onboarding redesign" in space "Halden onboarding"
(Studio); Runs r-412 (result), r-415 (working). Quoted words are the exact screen words; banned words never reach the screen.

## 1. Mechanism: line, menu, page

Every Project operation speaks in **one plain sentence**, and the sentence decides its own container. At rest the
sentence is nowhere: the Project shows nothing extra. When something happened *somewhere else than where you pressed*
(a new window got focus, a file changed while you read another tab, a Run finished), the sentence appears once as a
**line** under the chrome (`chrome-band`), with at most two verbs, the safe one first; it leaves on its own or on Escape.
When the person must **choose**, the sentence is the heading of a **menu** (`overlay`) and the choices are its items;
each item says what it will make. When the thing is bigger than a sentence, the sentence is the heading of a **page**
in the Project's own tab: facts as a plain two-column list (label · value), one button that names exactly what will
happen ("Allow until 14:40", "Make the copy"), Cancel or Escape goes back to Project Home with nothing committed.
Every sentence that mattered is kept as a row in the **Record** (17e), so the Record is not a dashboard; it is the
list of sentences you already saw. No cards, no panels, no dialogs of our own, no counts in the chrome.

Why it beats the obvious alternative (a Project health panel with cards for Runs, destinations, files, activity): cards
speak whether or not anything happened; five kinds of card are five visual languages, three hues, two box levels and a
badge each. Here the quiet state is zero Heft, the busiest is one page, and the four people meet one shape five times:
read the sentence, press the verb that names what changes, Undo if wrong. That is the answer to the cluster's top bloat
risk (synthesis §3, Home or health as a dashboard of always-on panels): nothing from this cluster persists in the chrome
except a working Run's one line and the frame's own lease line, both `task-active`, both gone when the work ends.

Line anatomy (shared by all five views; one component, `data-surface="chrome-band"`, `role=region` "Project notice",
text also sent through `ctx.announce`):

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│ ⌂ Sentence in plain words, Project and space named · time        Safe verb · Other verb  ×│
└──────────────────────────────────────────────────────────────────────────────────────┘
```

Keys: F6 reaches the line as one chrome region; Tab across its verbs; Enter presses; Escape closes (never undoes). Undo
is the first verb whenever a change was made. Transient lines carry `data-heft="transient"`. Minimal level: Projects do
not exist, so nothing here renders. Standard with Acts off: 17d, the Run line, Run rows in the Record and Home's "Ask"
entry are gone; 13, 17e, 25, 26 are unchanged.

## 2. Per view

### 13 · Project activation (slots: line, menu; never a page)

Quiet state (restore eligible View, create new View, direct named-space activation, last-active space): **silent**.
Focus lands in the View; the frame's identity plate names "Halden onboarding · Studio". We draw nothing, except once
when the result is in a window other than the one you pressed in:

```
│ Opened Halden onboarding redesign in its own window (Halden onboarding · Studio)        Back here  ×│
```

Last-active or default space: the Project button menu (frame-owned, our rows) names the target before the silent open;
several spaces become a submenu, last used first.

```
  Halden onboarding redesign          ▸  Open in Halden onboarding · Studio (last used)
                                          Open in Async runtime · Studio
```

First Project use (menu, `overlay`). Nothing pre-selected; the active Profile is never inherited; every item is undoable
within 400 ms through the line.

```
┌ Open "Talk: local-first browsers" for the first time ───────────────┐
│ A Project lives in a space. A space belongs to one Profile and      │
│ shares its sign-ins.                                                │
│  ● Make a space in Studio        ilinca@tessellate.studio           │
│  ● Make a space in Personal      ilinca.radu@gmail.com              │
│  ● Make a space in Halden (client)  i.radu@halden-bank.eu · managed │
│  ─────────────────────────────────────────────────────────────────  │
│  Just browse in General (Studio) for now                            │
└─────────────────────────────────────────────────────────────────────┘
→ line: │ Made the space "Talk: local-first browsers" in Studio                 Undo  ×│
```

Keys: ↑↓, Enter, Escape cancels (no space made). `data-choice-set` = 4; `menuitem`s with the Profile mark
(`data-heft="identity"`) before each name.
Resolver-selected cross-Profile activation (line, persistent until pressed or 20 s):

```
│ Switched to Studio to open Halden onboarding redesign (the link belongs to that Project)   Undo · Why?  ×│
```

Undo closes the new View and returns focus to where you were. "Why?" opens the Routing cluster's binding surface.
Ambiguous resolution (menu, anchored to the address field):

```
┌ Where should this open? ───────────────────────────────────────┐
│  Halden onboarding · Studio      the Project this link matches │
│  Async runtime · Studio          also matches                  │
│  ───────────────────────────────────────────────────────────── │
│  Here, in a Glance (Personal)    nothing changes               │
└────────────────────────────────────────────────────────────────┘
```

Disposable or restricted Context (a Run's window): the frame draws the hatching and the lease line
(`DK.lease`: "Run r-412 can use 3 tabs here until 14:40 · Revoke"). Our part: the Project button in that window reads
"Run: Compare Persona and Onfido pricing", never a Project name, and opens the Run page (17d) instead of Home.
Context unavailable (line with two verbs; never a fallback identity):

```
│ Studio can't open right now: another Dunton has its files. Halden onboarding redesign is safe.   Try again · Open in a Glance here (Personal)  ×│
```

Difficult state: long Project names are cut in the middle; the space · Profile part is never cut; at 960 the verbs
stay, the time goes.

### 17d · Run page (slot: page, one tab titled "Run: …"; the Allow step is the same page, not a dialog)

Entry: Project Home "Ask about this Project", palette, or a Run row in the Record. Closing the tab never stops a Run.
State **composer** (rest). Chips (bordered pills with ×) are what the model gets; the Project rail (17) shows what the
Project has as plain rows; the two are never styled alike.

```
┌ Run: Halden onboarding redesign ──────────────────────────────────────── More ▾ ┐
│ Ask about Halden onboarding redesign                                            │
│ Gets   [Halden KYC requirements v2.pdf ×] [onfido-pricing-2026.pdf ×]  Add from Project ▾ │
│ This run sees: this Project + 2 items you picked. Nothing from other Projects or libraries. │
│ ┌─────────────────────────────────────────────────────────────────────────────┐ │
│ │ What should it do?                                                          │ │
│ └─────────────────────────────────────────────────────────────────────────────┘ │
│                                                                   Continue      │
└─────────────────────────────────────────────────────────────────────────────────┘
```

"Add from Project ▾" has sections Sources · Project Knowledge · Team library (exact version); a Team item is a chip
named with its source: "[Tessellate design standards v3 · Team library ×]". Opening reads and runs nothing; the count in
the sentence is the chip array's length. Keys: Tab order More, chips (× is a button), Add, text box, Continue; ⌘Enter.
State **command-box handoff**: same page, prefilled; a first line "From the command box: your question and 2 items.
Nothing has run."
State **allow** (step two, same page; focus moves to the heading; the composer text is kept below, read-only):

```
│ Allow this run                                                                  │
│ Gets        2 items you picked (named above)                                    │
│ Runs on     Claude · Studio account                                             │
│ Spends up to  €0.40 · 10 minutes                                                │
│ Sends out   the 2 items, to Claude                                              │
│ Writes      nothing on its own; it proposes changes you review                  │
│ Browser     no                                                                  │
│ Checked     no card numbers or passwords in the 2 items                         │
│                                                     Cancel   Allow until 14:40  │
```

Denied egress (difficult): "Sends out · blocked · Halden Bank IT does not allow sending 'Halden KYC requirements v2.pdf'
out of this Mac"; the primary becomes "Change what it gets" (back to the chips, that chip marked "blocked" in words);
no Allow button exists. Keys: Escape = Cancel.
State **running** (the page becomes the Run's record; progress never takes focus):

```
│ Compare Persona and Onfido pricing                                              │
│ Running · 3 of 5 sources read · about 4 minutes left                      Stop  │
│ Allowed until 14:40 · Claude · Studio account · can't use your browser          │
│ Read so far: Halden KYC requirements v2.pdf, onfido-pricing-2026.pdf, Pricing · Persona │
```

The line in other tabs: `│ Run: Compare Persona and Onfido pricing · 3 of 5 read            Stop  ×│` (`task-active`,
no motion, no dot). Other lifecycle sentences, same place, one each: Waiting to start · Lost contact 20 s ago; still
running on Claude's side, nothing is lost · Needs you: Claude asks for a Figma page it can't read — Allow 1 more item ·
Stop · Stopped by you at 14:21; 2 of 5 sources were read, nothing written · Taken back at 14:21 · Time ran out at
14:40; kept 3 findings, nothing written · Failed at 14:22: the reply was not in the agreed form; kept nothing.
Every ended state offers one verb: "Try again as a new run" (new grant, fresh base; never resumes).
State **result and review** (main):

```
│ Compare Persona and Onfido pricing                                              │
│ Result ready · checked against this Project at 14:31 · took 6 min               │
│ This run saw: this Project + 2 items you picked. Nothing from other Projects or libraries. │
│ Persona charges $1.50 per verification above 500 a month [1]. Onfido's public   │
│ page now lists monthly plans [2], so the 12-month minimum looks out of date.     │
│ ⌇ Both vendors are used by EU banks. — not from your sources                    │
│ 1 proposal for this Project                                                     │
│ Mark "Onfido 12-month minimum" as out of date — Accept · Edit · Not now · Reject │
│ [1] Pricing · Persona   [2] onfido-pricing-2026.pdf                             │
```

Accept writes only on the press; the line then says "Saved to Halden onboarding redesign · Undo" and a Record row
appears. Unsupported text has a dotted left edge and the words "not from your sources"; colour is never the only
signal. Keys: Tab through the four verbs per proposal; [n] are links to the chip items.
State **code change** (a Coding Run): the proposal block is replaced by facts and verbs, never "Accept":

```
│ Changes from this run                                                           │
│ Where       halden-app (Code Environment) · ~/dev/halden-app · branch run/r-418 │
│ Based on    3f9c2e1 (frozen when the run started)                               │
│ Checks      42 tests passed · lint clean                                        │
│             Look at the changes · Merge · Discard · Open in VS Code             │
```

State **browser request** (exceptional, never in the composer): one sentence under the status, one verb: "Claude asks to
use your browser: open 2 Persona pages in Studio for 10 minutes · Look" → the Runs & leases grant surface (51). Denial
or expiry leaves the Run running; the status says "can't use your browser".

### 17e · Record (slot: page; one tab "Record: Halden onboarding redesign")

Entry: Project Home "Record", a line's "Details", palette "What happened in this Project". Health is the first sentence;
the rest is rows grouped by day, each a sentence + time + one quiet verb. Enter or click expands a row in place.

```
┌ Record: Halden onboarding redesign ──────────────────────────── Show: everything ▾ ┐
│ Everything is working · Dunton 1.4 · last change 2 h ago                         │
│ Today                                                                            │
│ You accepted 1 proposal from Run "Compare Persona and Onfido pricing"   14:35  Open │
│ You allowed Run "Compare Persona and Onfido pricing" until 14:40         14:30  Details │
│ Blocked: the run asked to send "Halden KYC requirements v2.pdf" out;    14:33  Details │
│   Halden Bank IT does not allow it                                               │
│ Saving decision "Use passkeys for step-up authentication" · waiting      14:36       │
│ Yesterday                                                                        │
│ Dunton reopened 6 tabs in Halden onboarding · Studio                    09:12       │
│ "notes/vendors.md" changed in VS Code · saved to the Project            18:40  Open │
│ Earlier                                                                          │
│ You took the browser back from Run r-409                                 24 Oct Details in Runs │
└──────────────────────────────────────────────────────────────────────────────────┘
expanded row:
│ ▾ You allowed Run "Compare Persona and Onfido pricing" until 14:40      14:30        │
│   Who  you · What  allowed a run · Where  this Project, 2 items · Outcome  ran, result ready │
│   Receipt  dn-rc-8812                                            Open the run      │
```

Policy outcomes are distinct words: Allowed · Asked you · Blocked · Turned down · Taken back · Ran out; a failure starts
with its word and can never read like a save. Pending says "waiting" (no spinner, no dot) until confirmed. Rows link to
their page: Run → 17d, file → 26, sent-out → 25, browser use → "Details in Runs" (52, never here).
State **degraded** (the health sentence changes; the frame's health words carry the short form; our line says it once
when it starts and once when it ends):

```
│ Saving to this Project and Runs are paused: Dunton's helper (1.4) is older than this window needs (1.6). │
│ Browsing and reading this Project work.                                 Update Dunton · Details │
```

Never "unpaired", never asks to install anything. Recovering: "Checking this Project after the restart · 2 of 6 receipts
confirmed". Reconnect with news: line "Run 'Summarize Tokio issue #6431' finished while Dunton was closed · Open".
"Show: everything ▾" is one menu (5): everything · Runs · Files · Sent elsewhere · Blocked or failed; with Acts off the
Runs item and all Run rows are gone. Observed-session rows do not exist today and are not drawn.

### 25 · Send page (slot: page; one tab "Send: Halden onboarding redesign")

Entry: Project Home "Send elsewhere…", palette "Mirror this to Notion" (prefills, never sends), a destination or Record
row. One sentence with three menus; the plan below is facts; one button names the verb. Never a sync toggle.

```
┌ Send: Halden onboarding redesign ───────────────────────────────────────────── ┐
│ I want to [Make a copy once ▾] of [the whole Project ▾] to [a folder on this Mac ▾] │
│ What leaves Dunton   23 sources, 7 decisions, 3 Threads as text, 6 views        │
│ Changed on the way   2 PDFs over 50 MB become links                             │
│ Left out             1 note: Halden Bank IT does not allow it to leave this Mac │
│ Where                ~/Documents/Halden onboarding redesign.duntonproject       │
│ When                 once, now · based on this Project at 14:31                 │
│                                                       Cancel     Make the copy  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

Menu 1 (4): Make a copy once · Keep a copy up to date · Bring changes in · Keep in step with another Dunton. Menu 2 (4):
the whole Project · Project Knowledge · 3 selected items · the report "Vendor comparison". Menu 3: a folder on this Mac
· a .duntonproject file · Notion · Tessellate team · Google Drive. For a folder or file a fourth menu "[with everything
▾]" (just the records · with files · with files and history) is the thin/standard/archive choice. Empty state: "[what
▾] of [which part ▾] to [where ▾]", no plan, no button.
State **needs connection**: "[Notion · not signed in ▾]"; the plan is one row "Sign in to Notion to see what it can hold
· uses the Studio browser for the sign-in page"; button "Sign in to Notion". A sign-in is to the service, not a Profile.
State **what it can hold** (capability and mapping; rows in the plan): "Notion can · make and update pages, attach
files, archive pages" / "Notion can't · keep links between items (they become text), notice edits made there" /
"Mapping · Notion 2 · Dunton's".
State **preview** (mirror, Draft → Preview → Commit): button reads "Preview changes"; after it, plan rows "Makes 12 ·
Updates 3 · Leaves 8 unchanged · Changes on the way 2 · Leaves out 1 · Would archive there 0"; button "Send 15
changes · allowed for 10 minutes" (the time-bounded grant is in the verb).
State **up to date elsewhere** (active destination; a plain list under the sentence, one row per destination):

```
│ Up to date elsewhere                                                            │
│ Notion · Tessellate team · Project Knowledge · last sent 2 h ago, from 14:31 · 3 changes waiting   Send · Pause │
```

Drift: the row's sentence changes: "Notion changed 2 items since you last sent" with verbs "Bring them in · Overwrite
after a look · Stop keeping it up to date". Conflict: "Both sides changed 'Vendor shortlist' since 14:31" with
"Compare" first. Gone: "The Notion page is gone or moved" with "Find it · Make it again · Stop". None of these can
delete anything in Dunton; the sentence says "Dunton's copy is untouched" when a remote archive is proposed.
State **receipt and partial**: a Record row "Sent 14 of 15 changes to Notion · 1 left out" whose expansion lists the
left-out item by name with the reason and one verb "Try the 1 again (same thing, nothing more)"; sent items are a
count with "Show the 14" expanding to name · Notion link · revision.

The Files page (26) says "Nothing leaves this Mac" in its first sentence and the Send page never shows a folder tree, so
the two can never be confused.

### 26 · Files page (slot: page; one tab "Files: Halden onboarding redesign")

Entry: Project Home "Files", "Open in editor", "New note", a file row in the Record, a line's "Look".

```
┌ Files: Halden onboarding redesign ────────────────────────────────────────────── ┐
│ This is the Project's own folder on this Mac. Dunton watches it. Nothing leaves this Mac. │
│ Watching · everything matches what Dunton knows · last change 2 h ago            │
│ Show in Finder · Open in VS Code · New note          [Find in this folder       ] │
│ notes/            │ notes/vendors.md                                      14:12  │
│   vendors.md      │ Persona charges $1.50 per verification above 500 a month …   │
│   consent-copy.md │ Onfido requires a 12-month minimum contract …                │
│ sources/          │                                                              │
│ decisions/        │                                                              │
│ artifacts/        │                                                              │
│ .dunton/  Dunton's own · not for editing                                         │
└──────────────────────────────────────────────────────────────────────────────────┘
```

`role=tree`, one named Root, no parent ever shown; preview is capped text or a bounded image ("Showing the first 200 KB
of 1.3 MB · Open in VS Code for the rest"); Find is literal text or a path pattern in this Root. Nothing here adds to
Knowledge or a Run; there is no "Add" verb. Keys: ↑↓, → expands, Enter previews, Tab to preview, Escape back; ⌘F = Find.
State **unavailable / read-only / no folder** (the status sentence changes; the tree is absent):

```
│ Dunton can't reach the Project folder right now: it is on a disk that is not connected (Ilinca's SSD). │
│ The Project itself is safe in Dunton.                       Try again · Make a copy instead │
```

"Make a copy instead" opens the Send page (25). Dunton never asks for a different folder or for disk access here.
State **unsupported preview**: "onfido-pricing-2026.pdf · PDF · 2.1 MB. Dunton doesn't show PDFs here. · Show in Finder
· Open with Preview". Nothing is parsed.
State **clean change applied** (line in other tabs, row here and in the Record):

```
│ "notes/vendors.md" changed in VS Code · saved to the Project                           Undo  ×│
```

State **new file**: row under the status "New file 'notes/scratch.md' is not part of the Project yet · Add as a note ·
Leave it". Nothing about it becomes Knowledge until "Add as a note".
State **needs review** (a decision or protected file): row "'decisions/passkeys.md' changed in VS Code. It is an
accepted decision, so Dunton kept the old one until you look · Compare · Take the new one · Keep the old one".
"Compare" shows two columns (Dunton's · VS Code's) in the preview area.
State **conflict** (difficult): row "'notes/vendors.md' was changed in VS Code and by Run r-412 at the same time ·
Resolve". Resolve shows three columns at 1440 (Before · VS Code · Run) and at 960 a segmented "Show: Before · VS Code
· Run" over one column. Verbs: "Keep VS Code's · Keep the Run's · Merge by hand in VS Code · Put back the old one".
Nothing is chosen for you; closing the editor changes nothing.
State **missing / moved / duplicate**: row "'sources/kyc-v2.pdf' is not on disk any more · Dunton kept its copy of what
it knew · Find it · Put it back from Dunton · Forget the file". A move proven by file id and hash is a plain row
"'kyc-v2.pdf' moved to sources/2026/ · noted", no verb.
State **paused**: "Stop watching" in More; status "Not watching. Changes in VS Code wait until you watch again · Watch
again". Applied, reviewed and paused receipts are Record rows (17e).

## 3. Moments of need (the one row this cluster owns: `ai.acts`, owner 17d)

- Row `ai.acts` "Acts" (On/Off; Profile or Project; stricter wins). Off is allowed in place; on is Settings only
  (`inPlaceForbidden`), so no page here ever offers "turn Runs on".
- Primary moment `17d · composer · "nothing runs on its own"`, also from the running state ("Stop" stays a separate
  button beside the status, never in this menu). Where: the Run page's "More ▾" button, first in tab order, `overlay`:

```
┌ More ───────────────────────────────────────────┐
│ Runs · On · Same as Studio                      │   ← value and source line (not an item)
│  Turn off Runs for this Project                 │
│  Turn off Runs for Studio                       │
│  ──────────────────────────────────────────────  │
│  Open the Record                                │
└─────────────────────────────────────────────────┘
```

- Pointer: "More" → "Turn off Runs for this Project" (2 steps). `.paths.js`: `[{ click: 'role=button[name="More"]' },
  { click: 'role=menuitem[name="Turn off Runs for this Project"]' }]`, expect `{ value: false, scope: 'project' }`; the
  Studio item expects `scope: 'profile'`. Keys: `['Tab', 'Enter', 'ArrowDown', 'Enter']` (≤ 8 stops).
- After: `ctx.settings.set('ai.acts', false, { scope, say: 'Runs off for Halden onboarding redesign' })`; the frame's
  toast shows Undo ≤ 400 ms; the tab shows Project Home (off means gone). Undo reopens the Run page, draft kept.
- Backstop: no palette command (`palette: null`, by design); Settings search finds "runs" and "nothing runs on its own"
  (fallback `⌘, → "runs" → switch Acts`). Cold-find sentence: "I don't want anything to run on its own in here."
- Adjacent, not ours: `ai.project` (owner 17/03) may sit in this menu after a gap; `shape.level` is on the Project button.

## 4. Per frame

- Tab strip, One row: the line spans the full width under the address row. Vertical tabs, Sidebar only: the line spans
  the page column only, never over the sidebar; our menus anchor to the frame's Project button at the top of the sidebar.
- 960 × 700: the line keeps sentence and verbs, drops the time, cuts the Project name in the middle. Files: one column,
  Enter on a file replaces the tree, Escape returns. Record: verbs move under the sentence. Send: the three menus wrap to
  one per line. Run review: proposal verbs wrap to a second line. Nothing else changes; pages and menus are frame-free.

## 5. Heft estimate (v1 weights; our additions only; the frame's own rest Heft is the integrator's)

| View | Rest | Busiest state | Estimate | Budget | Biggest cost |
| --- | --- | --- | --- | --- | --- |
| 13 | 0 (silent) | first-use menu (overlay) | ≈ 4 | 20 | words of the two-line explanation (≈ 25) |
| 13 | — | context-unavailable line in the window | +3 to the window | window +5 rule | 2 verbs + 20 words |
| 17d | composer page ≈ 4 | result + proposal + code change | ≈ 35 amber | page 25 / 40 | the Run's own output words (saturate 15) + 14 controls |
| 17e | Record ≈ 16 | degraded + pending + attention rows | ≈ 22 | page 25 | words (≈ 130 → 12); day groups keep choices ≤ 4 |
| 25 | sentence only ≈ 4 | mirror preview + drift + partial receipt | ≈ 19 | page 25 | words of the plan (≈ 110); menus 3 + 6 verbs |
| 26 | watching ≈ 20 | three-way conflict | ≈ 30 amber | page 25 / 40 | file text in three columns (words saturate) + ink territory .5 |
| line | 0 when absent | Run working line | +2–3 to the frame | frame ≤ 12 | 1 control, 10 words, task-active indicator |

To check in code: file names and Run output are not in `DN`, so they count as full words (I will request the Files tree
and r-412's result text in `DN`); if `role=tree` rows count as 14 choices, 26 at rest is ≈ 28 and I group the tree by
folder `ul`s, which is its real structure.

## 6. Risks and what I would cut first

1. 17d result page is amber by nature (the Run's own words). Cut first: the "This run saw" repeat, then the code-change
   facts behind "Look at the changes".
2. First-use menu by keyboard: Enter on open makes a space in Studio. Undo covers it; if a Cold find still calls it a
   wrong first action, the first focused item becomes "Just browse in General (Studio) for now", which makes nothing.
3. The line read as a web banner by a Chrome newcomer: it uses the frame's band style and Project glyph; if the squint
   test blurs it into the page, add the frame's hairline above it, never a colour.
4. Send page sentence menus read as text by the 65-year-old: they are bordered menu buttons with a chevron; fallback is
   three labelled rows ("Do · Of · To") with the same menus.
5. Record "Show" menu: first thing to delete if the page measures amber; day grouping already keeps it scannable.
6. 26 conflict at 960 (segmented three-way): cut the "Before" column first; "Put back the old one" still names it.
7. Policy words (Blocked · Turned down · Taken back · Ran out) are new; the expanded row's "Outcome" says the long form.

## 7. Build (2026-10-29, API 1.1) · `project-ops.a.{js,css,paths.js}`

Departures from the notes, each forced by the contract or a measure:
- 13: the first-use, default-space and ambiguous choices are the frame's menu (`ctx.openMenu`), opened from a band line's
  one verb, because views never build their own menu element (§ 7); the line is the stable artifact, the menu the chooser.
  A Project with several spaces also gets "Open in …" items in the frame's Project menu (frame hook).
- 17d: the "line in other tabs" (saved, run working) is the frame's toast in the prototype; a page view cannot also hold
  the band (one view per slot). While Runs is on the tab is "Run: <Project>"; off, "Ask about this Project" (the core's
  default tab title was the sitemap page name, which says "Run").
- 17d: a working Run also puts a progress ring on the Project control (`status.projectProgress`, API 1.1).
- 17e: the degraded health words go through `status.health` so the frame's quiet word opens the Record.
- 17e, 26: with Runs off, the other side of a conflict is "in Dunton" and the degraded sentence drops "and Runs".
- 26: folders start collapsed, so the tree's one choice set is 5 at rest (R-8: a tree is one set).

Measured (Cream, comfortable, Tab strip 1440 → range over frames, widths, themes, densities, both configs):
13 restore (quiet) = the bare frame: 16.2 window, 14.9–20.1, **red by 0.1 in Vertical tabs and Sidebar heaviest**; the slot is
empty, so this is the frame in the Halden space (R-13a-1). Lines: first-use 8.8, ambiguous 9.2, default-space 9.8,
cross-profile 13.2 (green); unavailable 18.2, 15.8–21.8 amber (a fault line must say what broke and what is safe).
17d: composer 0, result 2.8, browser 4.9 (max); all green: Run output is a core region, the page is sentences and verbs.
17e: quiet 3.5 (up to 16.8 in Vertical tabs); attention 19–23 is the heaviest; all green.
25: choose 0, handoff 5.7 (max); all green. 26: watching 5.3; conflict 16.3, up to 25.3 at 960 (amber: the file text in three
columns is the cost); all other states green. Reach `ai.acts/before-run`: pending(100), 1 step by pointer, 5 by keys.
`gone.cjs`: 0 problems. `verify.cjs`: 1176 checks, 0 problems; Heft rows marked stale by a core/kit change during the run.
