# Threads & Knowledge · Opus (d) · "Quiet rows, one About"

Views 06-threads, 16-knowledge, 18-domains, 19-provider-binding. Built as one module:
`views/threads-knowledge/threads-knowledge.d.{js,css}` registers all four views. Moments go in `threads-knowledge.d.paths.js`.

## 1. Mechanism

Every item in the cluster looks the same: a Thread, a kept page, a decision, a shared guide or a connected ChatGPT Project.
Each one is a **quiet row**: its title in the person's own words plus **at most one plain line, shown only when something is
not normal**. Everything else is in **one About sheet**: where it came from, who owns it, which version, what it is bound to.
It opens the same way from every row in every view, with the same four labels: **From · Belongs to · Now · Used in**. Every
write button has an **effect line** above it that says what changes and what stays safe. After the write, the frame's one
toast says it again in the past tense, with Undo. The obvious alternative is chips (provider, scope, version, status) on
every row. Forty Threads would carry 120 small coloured things to decode, and every row would look unusual, so the broken
one would not stand out. Chips also look clickable, and they fail the 65-year-old, who reads words, not icons. With quiet
rows, a list at rest is just titles: the only row with a second line is the one that needs you, and there is one place to
learn. This answers the top bloat risk (§ 3: provenance, scope and binding chips on every item). **No chip, badge,
coloured dot or count exists anywhere in the cluster.**

### 1a. Shared parts (built once, used by all four views)

**A · Panel** (slot `panel`, the frame's right side panel in every frame; ⌃\ or the palette opens it)
```
┌ Threads   Knowledge            ⋯ ┐  tablist; with Answers off just the heading "Knowledge"
│ [⌕ Search Knowledge            ] │  first focus; Threads tab: "Search 40 Threads"
│ In: This Project ▾               │  18 only, when a Team or company library exists
│ Waiting for you · 2            › │  only when there are items; plain text, never a badge
│ [ Keep this page ]               │  Knowledge only, for a page that can be kept; "Kept 24 Oct" if already kept
│ ◇ Use passkeys for step-up auth… │  mono glyph for statements; favicon (.dn-fav) for pages and Threads
│ ▤ Pricing · Persona              │
│     Changed since you kept it    │  ← the one exception line
│ … 5 rows at most                 │
│ Everything kept · 47           › │  Threads: "All 40 Threads ›" (quiet headings Today · This week · Earlier)
└──────────────────────────────────┘
```
No boxes inside the panel (no card fills, no row borders), so nesting depth stays 1. Titles are 14 px and wrap to 2 lines,
then "…"; the full title is in About and in the accessible name. A row shows "About" (`About <title>`) at its end on hover
or focus, one at a time. Clicking a row opens it: a Thread focuses or opens its tab; a kept page opens in a tab; a statement
(decision, fact, note, question, remembered, proposal) opens About, because About *is* the statement. Clicking the
exception line always opens About.

**B · Exception line** (13 px, muted ink, never colour alone). It shows only the first case that applies:
1. Can't: "Claude asks you to sign in" · "Can't reach ChatGPT since 15:40" · "Gone from claude.ai · kept here" ·
   "No access since 27 Oct" · "Withdrawn by Design team"
2. Waiting: "Answering…" (static) · "Answer ready" · "Waiting for your review" · "Changed in your files"
3. Changed: "Changed since you kept it" · "Looks the same as one kept 22 Oct" · "Conflicts with your decision" ·
   "Replaced 28 Oct" · "Expired 1 Oct" · "Version 4 is out"
4. Not here, or not ours: "From Design team · version 3" · "Pinned at version 3" · "Opens on chatgpt.com" ·
   "Open in another window" · "Unsent text kept, not sent" · "Already in Q4 pricing page" · "Not sent"

A row never shows a provider name (the favicon and accessible name carry it), "this Project", its kind or a date.

**C · About sheet.** It replaces the list in the panel; ← Back returns to the same row. For a Thread tab that cannot show its
page, the same sheet is centred at 560 px in the `page` slot.
```
← Back
Use passkeys for step-up authentication     18 px heading; focus lands here
A decision in Halden onboarding redesign.   kind sentence
From        Thread "Auth options" · 12 Oct
Belongs to  Halden onboarding redesign
Now         Accepted by you, 12 Oct
Used in     2 Run receipts                  a label with no value is left out
<effect line>                               only when a write button follows
[Primary]  [Secondary]   More ▾             2 buttons at most
```
A plain `<dl>` with no borders. Extra labels appear only in their own state: Change (a draft), What's kept (keep), How sure
(a proposal), This / Other (a duplicate). No write button has default focus.

**D · Effect line → receipt**

| Button | Effect line (before) | Toast (after, + Undo) |
| --- | --- | --- |
| Keep page | Saves a copy of this page in Halden onboarding redesign, on this Mac. Nothing is sent. | Kept in Halden onboarding redesign |
| Accept | Accepting marks the fact out of date and links it to onfido.com/pricing. It stays readable. | Accepted |
| Pin version 3 | Pins version 3 here. Newer versions wait for you. | Pinned version 3 |
| Connect and add 3 Threads | Dunton reads these 3 conversations once, now. Nothing opens; nothing changes on ChatGPT. | Added 3 Threads. None opened |

**E · Keys** (declared to the frame, active only inside our surfaces; no new global chords)

| Key | In the list | In About |
| --- | --- | --- |
| ↑ ↓ Home End · Enter | move (roving focus, one Tab stop) · open the row (see A) | Enter activates the focused button only |
| → · ← · Escape | → opens About; Escape sends focus to the page, panel stays | ← or Escape goes back to the same row |
| Space · a letter | Space chooses the row (bar F; "1 chosen" announced) · a letter jumps to search | — |

Entry points: ⌃\ (frame) opens the last-used panel tab. Palette: "Threads", "Knowledge", "Keep in Project", "Connect a
ChatGPT or Claude Project", "About this item". Nothing from the REVIEW clash list (⌘N, ⌘1–6, ⌘⇧R, ⌥⌘←/→, ⌃Tab); ⌘Z
is never overridden; ⌘D stays the bookmark key.

**F · Selection bar** (sticky at the panel bottom): `2 chosen   [Use in a Run]   More ▾   Clear`. More holds Ask Claude,
Export… and Share with Design team…. With Acts off, the primary button is "Export…". Its effect line sits above the bar.

**G · Off means gone.** `data-ai-feature`: `threads` covers the Threads tab, Ask and Claude replies; `provider` covers all of
19; `runs` and `scheduled` cover Run groups, "How sure", "Use in a Run" and automations. With Answers off, 06 and 19 render
nothing, and the frame already draws a Thread tab as an ordinary tab (frame.js:88). With Acts off, Run proposals are hidden.

**Four people.** Chrome newcomer: tabs are tabs, the side panel is Chrome's, "Keep this page" sits where the bookmark star
would be. Arc user: everything from ⌘K, type-to-search, Space to choose. 65-year-old: words instead of chips, 44 px rows,
the same four labels everywhere. Keyboard and screen reader: a listbox, → for About, a focused heading, `ctx.announce`, and
row names made of kind, title and line ("Decision: Use passkeys…").

## 2. Per view (P = panel, pg = page, ov = overlay; state ids are slugs of the sitemap labels)

### 06 · Threads. Every state `needs: 'answers'`. rest = Open / active · main = Thread in the Project rail

**Thread in the Project rail** (P; main). Difficult case: 40 Threads and a 120-character title.
```
Threads   Knowledge                 ⋯
[⌕ Search 40 Threads             ]
Waiting for you · 1               ›
(C) KYC vendor comparison
(G) Consent screen copy
(C) Comparing document verification vendors for EU-only
    data residency, liveness checks and the 12-mo…
(G) Liveness check vendors
    Opens on chatgpt.com
(C) Passkey fallback for older phones
All 40 Threads                    ›
```
It shows what the Project has and takes up no tabs. Enter opens the Thread as a tab and moves focus into it.
- **Command-originated Thread** (ov, under the address; top centre of the page in Sidebar only)
```
┌ Which vendors keep data in the EU? ─────────────────────────────┐
│ Claude: Onfido and Persona both offer EU data residency on…     │  3 lines, clipped
│ Saved as a Thread in Halden onboarding redesign.                │
│ [Open the Thread  ⏎]     Close  esc                             │
└─────────────────────────────────────────────────────────────────┘
```
Enter focuses the new tab. Escape closes the overlay; the Thread is first in the list. There is no hidden copy.
- **Open / active** (pg; rest). An ordinary tab drawn by the frame: favicon and title, accessible name "KYC vendor comparison,
Claude Thread". The page is the provider site; nothing of ours is on screen. Pinning, splits and close work as for any tab.
- **Already open** (P). Enter on a Thread open in this Window focuses its tab at once ("Switched to KYC vendor comparison").
One open in another Window of the same space shows "Open in another window", and Enter brings that Window forward. About ›
More holds "Open another copy here" and "Open in another space…", with the effect line "Opens a new page in Lisbon move.
Scroll and unsent text stay in the other one."
- **Streaming or attention** (P). The row line reads "Answering…" while the adapter reports streaming, and the tab shows the
normal loading favicon. A finished answer in a background tab reads "Answer ready", joins Waiting for you, and is
announced once: "KYC vendor comparison: answer ready". Message text is never read aloud.
- **Reference-only** (P, About). "Liveness check vendors / A Thread in Halden onboarding redesign that Dunton can only link to.
/ From chatgpt.com/c/68a1… · added 21 Oct / Now: Dunton can't continue this one. It opens as a normal page." Then
[Open on chatgpt.com] and More (Copy link · Remove from this Project · Turn off Threads and other answers…).
- **Provider unavailable / sign-in needed** (pg, the About sheet centred; focus on the heading; the row line matches)
```
               Claude asks you to sign in
   claude.ai didn't open "KYC vendor comparison" because you are signed out
   there. Dunton doesn't look at your accounts.
   From  claude.ai · Studio Profile     Belongs to  Halden onboarding redesign
   Now   Kept here. Nothing is lost.
   [Sign in on claude.ai]   [Try again]
```
No answer: "Claude isn't answering right now" / "claude.ai didn't respond at 15:12." [Try again] [Open on claude.ai].
- **Externally missing or deleted** (pg; row line "Gone from claude.ai · kept here"). Heading "This conversation is gone from
claude.ai"; "Dunton kept its title, address and dates. The messages were never copied here."; "Now: Gone from claude.ai
since 27 Oct". Effect line "Archiving hides it from Threads. It stays under Archived." [Archive this Thread], with More
(Change its address…). Dunton never archives on its own, and closing the tab keeps the Thread.
- **Restored** (P). After 14, the Thread comes back as a new tab at its address. The provider session is not restored and no
draft is sent. If there was unsent text, the row line reads "Unsent text kept, not sent" and About offers [Copy text].

### 16 · Knowledge. Works with AI off and at Minimal. rest = Browse and search · main = Keep source / selection / note

**No Project / empty Knowledge** (P). In a General space: "Knowledge belongs to a Project. The General space has none."
[Choose a Project] opens the switcher (10). In an empty Project: "Nothing kept in Q4 pricing page yet. Keep pages, passages
and notes you want to find again." [Keep this page] · Write a note. The panel never guesses a Project.
- **Browse and search** (P; rest = panel A with the 5 most recent). A query groups results by kind under quiet headings, best
group first, at most 3 rows each: Decisions · Facts · Pages and files · Notes · Questions · Remembered. Each group ends
with "4 more facts ›". The panel announces "4 results for passkeys". Search runs on this Mac only (stated in its
accessible description). Difficult case: 47 items, 4 waiting, long titles and the index rebuilding. The line under search
then reads "Search is rebuilding. Everything kept is still here.", and the recent list still works.
- **Command handoff** (P). "decisions about passkeys" in the palette opens the panel with its query and scope. A change
draft opens the item's About as a draft: "Onfido requires a 12-month minimum contract / From onfido-pricing-2026.pdf ·
kept 22 Oct / Change: Mark as out of date: 'the new pricing page lists monthly plans'". Effect line "Marks it out of date.
It stays readable, linked to the new page." [Save change] · Cancel. Ask (answers): bar F's "Ask Claude" says "Starts a
Thread with Claude and sends these 2 items. Nothing else from the Project is sent."
- **Keep source / selection / note** (P; main). Entry points: the panel button (1 click), palette "Keep in Project", or
right-clicking the page (R-c).
```
← Back
Keep in Halden onboarding redesign
[Pricing · Persona                         ]   editable title
From         withpersona.com/pricing · now
What's kept  A copy of the page text and its address
Saves on this Mac, in this Project only. Nothing is sent.
[Keep page]   Cancel
```
A selection reads "The 2 sentences you selected, with a link back", with [Keep passage]. A note gets a text box and [Save
note]. The toast reads "Kept in Halden onboarding redesign · Undo", and the button becomes "Kept just now". The duplicate
check runs after the receipt and may add "Looks the same as one kept 22 Oct". Keep on an already-kept page opens its
About: "Now: Kept 24 Oct · Changed since you kept it", with [Keep the new version]. That button is the whole of
"presence" (B25): no tick in the address field, no margin marks.
- **Knowledge Inbox** (P, push from "Waiting for you")
```
← Back                       Waiting for you
From the Run "Compare Persona and Onfido pricing" · receipt ›     (runs)
  Nothing from this Run is in the Project until you accept it.
  ◇ Mark "Onfido 12-month minimum" as out of date
  ◇ Onfido now has monthly plans
Noticed by Dunton                                                 (index checks, no model)
  ▤ Two kept pages look the same
Reviewed · 3 ›
```
Proposal About: "From: Run … · read onfido.com/pricing 15:08 ›". "Now: Waiting. Not part of the Project until you accept."
"How sure: The Run rated it 7 of 10. That is the Run's guess, not a check." Then the effect line, [Accept] [Reject], and
More (Edit, then accept · Decide later · Replace an older one…).
- **Accepted / superseded / expired / rejected** (P, the Now line): "Accepted by you, 12 Oct" · "Replaced 28 Oct by: Onfido now
has monthly plans ›" · "Expired 1 Oct. It was set to last until the vendor decision." · "Rejected by you, 28 Oct" with
[Restore]. Replaced and expired items keep their row line. Rejected items live only under Reviewed.
- **Duplicate, related, stale, or conflicting** (P). "Two kept pages look the same / This: Onfido pricing · kept 24 Oct /
Other: onfido-pricing-2026.pdf · kept 22 Oct / Now: Not merged. Both stay until you choose." Effect line "Keeping one moves
its links to the other. Neither is deleted." [Keep both] [Keep the newer one], with More (Mark as related). Stale: [Keep the
new version] [Keep as it was]. Conflict: "This / Your decision" quotes, with [Open both] and More (Mark as resolved).
- **Agent or automation result** (P, `runs` / `scheduled`). The Inbox group as above. An automation's heading reads "From the
weekly check 'Vendor prices' · Pause it". Nothing is accepted on its own.
- **Use in a Run** (P, `runs`). Space or ⋯ › "Choose items" brings up bar F. Its effect line reads "Next you see exactly what
the Run gets before it starts." `ctx.go` then opens the Run grant view (51).
- **Later shared-domain handoff** (P). Team results appear only through 18's scope. The row line names the owner and version,
and pin, keep and choose sit behind About (see 18).
- **Export/mirror selection** (P). Bar F › Export… opens 25. If a shared item is chosen: "1 of these belongs to Design team.
It goes out as a link only."
- **Specified-future Vault handoff** (P). ⋯ › "Open as files on this Mac": "Opens this Project's notes as files in a folder.
Edits you make there come back here for you to review first." [Open folder]. Edits come back as a Noticed-by-Dunton row,
"Changed in your files · 2". Its About shows "Change: …" with [Accept change] [Keep the Dunton version].

### 18 · Domains. rest = Available Organization/Team domains · main = Shared result

**Project-only Library** (P). This is 16 with no "In:" line. The only explanation sits where someone would look for it, at
the end of empty results: "Nothing in Halden onboarding redesign matches "brand guide". Team and company libraries aren't
set up for this Project." There is no button and no guessing from the Profile.
- **Available Organization/Team domains** (P). "In: This Project ▾" is a menu of radio items (`data-choice-set`, 4): `◉ This
Project — Halden onboarding redesign · ○ Design team — shared with you by Tessellate · ○ Tessellate — everyone at the
company · ○ All available`. The default is This Project. When other libraries match, the results end with "4 more in
Design team ›". In "All available", foreign rows read "From Design team · version 3". Classification and freshness are in About.
- **Shared result** (P, About; main)
```
Onboarding copy rules
A guide shared by Design team. Not part of this Project.
From        Published by Mara Ionescu, 3 Oct · version 3
Belongs to  Design team (Tessellate)
Now         Available. Internal: may be kept in Tessellate Projects, not exported.
Pinning keeps version 3 for this Project. Newer versions wait for you.
[Pin version 3]   [Keep a copy here]   More ▾ (Use in a Run… · Suggest a correction… · Where it came from)
```
- **Command correction** (P, draft About). "Change: 'Say check your ID, not verify your identity'". Effect line: "You can't
change Design team's guide from here. This saves a suggestion in this Project. Design team sees it only when you send it."
[Save suggestion]. The result is a Project row with the line "Not sent".
- **Pin or use in a Run** (P). Pinning gives the toast "Pinned version 3 · Undo", the row line "Pinned at version 3" and "Now:
Pinned at version 3 in this Project". For a Run, bar F reads "The Run sees version 3 only, with the 2 items from this Project."
- **Project release to Team** (P, push from bar F › Share with Design team…)
```
← Back                    Share with Design team
Goes in    3 items ›
Left out   "Halden compliance wants…": it names the client
Hidden     "Halden" becomes "the client" in 2 items
Who sees   Design team · 12 people ▾
Until      No end ▾
A Design team curator reviews it. Nothing is published until they accept.
Your Project's copies don't change.
[Send for review]   Cancel
```
- **Published, superseded, or withdrawn** (P). Published: "Now: Published to Design team as version 1, 26 Oct". Update: the row
line reads "Version 4 is out", with [Update to version 4] [Stay on version 3] and "New Runs see the version you pick. Past
receipts keep version 3." Withdrawn: "Design team withdrew this on 20 Oct. New Runs can't use it. Your pin keeps the
reference for past receipts. Your own copy stays." [Remove pin].
- **Conflict or access change** (P). Conflict: "Design team says: 'Use SMS codes for step-up' (version 3) / Your decision:
'Use passkeys…' (12 Oct) / Now: Your decision stands. Shared guides never override it." [Suggest a correction…]. Access
lost: the menu row and result rows read "No access since 27 Oct". About shows only the title and version: "You no longer
have access to Design team, so Dunton doesn't show its contents. Your pin and past receipts keep the reference." [Ask for
access] opens Tessellate's request page in a tab.

### 19 · Provider binding. Every state needs `provider`. rest = Bound / imported · main = Preview and consent

Push sheets in the panel, numbered "1 of 3" to "3 of 3". Entry points: Threads ⋯ › "Connect a ChatGPT or Claude Project…",
the palette, or an empty Threads tab.
- **No Binding** (P). "Connect a ChatGPT or Claude Project / Their Project stays on chatgpt.com. Connecting adds the
conversations you choose to a Dunton Project as Threads. Nothing is copied until you choose." Radio options: Paste its link
[https:// …] · Choose from ChatGPT ("uses the ChatGPT sign-in in Studio", shown only when a connection exists) · Use an
export file. Then [Next].
- **Source selected, destination undecided** (P, 1 of 3). "ChatGPT Project: Halden KYC research / 18 conversations ·
instructions · 4 files / Where should it go?" [Add to Halden onboarding redesign] [Make a new Project from it] · "Another
Project…" · "Choosing doesn't save anything yet." Nothing is chosen in advance.
- **Preview and consent** (P, 2 and 3 of 3; main). Step 2, "Which conversations?", lists 18 checkbox rows, none chosen in
advance, with "Choose all". "Old onboarding audit" is disabled, with "ChatGPT didn't return this one". "Pricing tiers draft"
reads "Already in Q4 pricing page"; choosing it adds "It stays in Q4 pricing page too." [Next: 3 chosen]. Step 3:
```
What comes into Halden onboarding redesign
Conversations    3 chosen · Change ›
                 Liveness check vendors · EU data residency questions · Passkey fallback ideas
Instructions     Link only ▾     (Link only · Copy here as a page · Suggest changes to this Project's guide)
Files (4)        Link only ▾
How it updates   Only when you press Refresh. One way: ChatGPT to Dunton.
Dunton reads these 3 conversations from your ChatGPT connection once, now. Nothing
opens, nothing changes on ChatGPT, and the other 15 aren't read.
[Connect and add 3 Threads]   Cancel
```
The word "sync" never appears. "Both ways" appears only if the adapter declares it. "Suggest changes" lands in Waiting
for you as a reviewed change; it never overwrites the Project's guide.
- **Bound / imported** (P; rest). The toast reads "Added 3 Threads. None opened · Undo". The 3 rows appear at the top of
Threads, with focus on the first. A "Connected" heading at the end of the list holds one row, "ChatGPT Project: Halden KYC
research". Its About reads: "From chatgpt.com/g/g-p-68…/project · connected 28 Oct / Now: Last brought in 28 Oct 15:20.
Updates only when you press Refresh. / Used in: 3 Threads; instructions and 4 files linked", with [Refresh] and More (Pause
· Change its address… · Unlink…).
- **Existing Binding** (P). "This ChatGPT Project is already connected to Halden onboarding redesign." [Show it] focuses the
existing row. "Connect a separate copy…" runs its own preview: "Makes a second, separate set of Threads. The first stays
as it is."
- **Explicit refresh** (P). The Refresh effect line reads "Reads the list in Halden KYC research once. Nothing is added until
you choose." The sheet that follows, "Since 28 Oct 15:20 on ChatGPT", lists: ☐ New: Selfie retry wording · ☐ New: Vendor
call notes · ☐ Use the new name "EU data residency questions" · ☐ Deleted on ChatGPT: Passkey fallback ideas, archive it
here too. All boxes start unchecked. "Nothing here is removed unless you check it." [Add what's checked]
- **Reference-only / manual** (P). "Now: Link only. Dunton can't read this ChatGPT Project, so it keeps links to it and to the
3 conversations you pasted." There is no Refresh, and its Threads read "Opens on chatgpt.com".
- **Disconnected / error** (P). The row line reads "Can't reach ChatGPT since 15:40", and the row also joins Waiting. About:
"Now: ChatGPT said the connection expired at 15:40. Last brought in 28 Oct 15:20. Your 3 Threads and what you added stay
here." [Reconnect ChatGPT] [Try again]. Unlink's effect line: "Keeps Halden onboarding redesign and everything you added."
- **Externally deleted / inaccessible** (P). The row line reads "Gone from ChatGPT". About: "ChatGPT says this Project no
longer exists (28 Oct). Everything you added stays here." [Archive the connection], with More (Change its address…).
Archive's effect line: "Stops Refresh. Your Threads stay."

## 3. Moments of need

Only `ai.answers` names a view of this cluster (owner 06). Off is in place; on is Settings only (`inPlaceForbidden`). With
Answers off, our views name no Thread and offer nothing.

| Moment | Doing | Where, in place | Pointer | Keys |
| --- | --- | --- | --- | --- |
| `rail-off` **primary** · 06 thread-in-the-project-rail · heaviest | "I don't want chat in this Project" | Threads ⋯ ("More for Threads"); menu header from `ctx.settings.explain`: "Answers: On · Same as Studio" | "More for Threads" → "Turn off Threads and other answers in this Project" (2) | F6 to panel (R-a) → `tabTo` "More for Threads" → Enter → Enter |
| `rail-off-profile` · same | "No chat anywhere in Studio" | 2nd item "Turn off Threads and other answers for all of Studio" | 2 | … Enter → ArrowDown → Enter |
| `about-off` · 06 reference-only | "This Thread can't work here; I don't want these" | About › More › same item | 3 | → , Tab ×2, Enter, Enter |
| `tab-menu-off` (R-c) | inside the Thread tab | right-click the Thread tab → same item | 2 | Shift+F10 on the tab → item |

The calls are `set('ai.answers', false, { scope: 'project' | 'profile', say: 'Answers off in Halden onboarding redesign' })`.
Undo restores the old value, and focus returns to the page. The label contains the need phrase "turn off Threads". It is
also truthful: the switch covers more than Threads (reading help, Sweep), so "Turn off Threads" alone would give a wrong
idea of what changes. The fallback is the core's own (Settings › Shape › Answers). I leave `ai.project` out of these menus:
it belongs to 17 and 03, and two close items ("answers" and "AI") would make people stop and ask which.

## 4. Per frame

- **All frames:** the panel sits on the right at the frame's width (360 px); same words, same states. Thread-page states use
  the `page` slot, centred at 560 px.
- **Vertical tabs and Sidebar only:** "Threads" and "Knowledge" sit in the rail beside Home, with no count, no heading and
  a fixed place (B24); "Threads" is gone when Answers is off. Thread tabs sit in the left list like any tab. The panel
  lists the Project's Threads, never the open tabs again.
- **Tab strip and One row:** the entry is the Project button menu ("Threads", "Knowledge"), plus the palette and ⌃\. One
  row's compact tabs show a favicon and a cut title; the accessible name always includes "Thread".
- **Sidebar only at 960 × 700:** sidebar plus panel leaves about 350 px of page. R-e asks the panel to cover the page instead
  when the page would drop below 520 px. Until then, this is the tightest case. The command overlay sits at the top
  centre of the page there, because the address is in the sidebar.

## 5. Heft (estimates; heaviest config, Vertical tabs, 1440; at 960 the panel's territory is maxed)

The panel is 360 × ~856 px, about 0.24 of the window, so Territory is about 15.8 at 1440 and maxed at 20 at 960 × 700
(0.33 > high 0.28). **Every panel state is amber at 960 because of the slot, not the content.**

| View | At rest | Busiest | Band | Biggest cost |
| --- | --- | --- | --- | --- |
| 06 | Open / active: about 0 of ours (the frame at rest) | Rail with 40 Threads: Territory 15.8 + Controls 7.4 + Choices 2.4 + Words 0.5 ≈ **26** (960 ≈ 30) | amber | Territory |
| 06 | Unavailable page: Words ≈ 2 | Command overlay: Words 7.5 ≈ **8** | green | Words |
| 16 | Default config (no tabs): 14.8 + 2.3 + 2.4 ≈ **19.5** green; heaviest ≈ 28 | Search, 3 groups × 3 + "4 more in Design team": 15.8 + Controls 13.9 + Words 1.9 ≈ **32** (960 ≈ 36) | amber | Controls (each group counts as its own set) |
| 18 | ≈ 29 (16's rest + "In:" line) | Release sheet: 15.8 + Words 8.4 (consent facts) ≈ **24** | amber | Words |
| 19 | Bound ≈ 24 | Chooser, 18 boxes, about 14 visible: 15.8 + Choices 12 + Controls 2.3 + Words 2.3 ≈ **32.4** (960 ≈ 37, **red**) | amber | Choices |

No extra hues (favicons are exempt, glyphs are mono), no text below 12 px (metadata is 13 px), nesting 0, signals 0. The
**heaviest state is 19's chooser at 960 (≈ 37, red)**. Fix: under 1100 px, show the 5 most recent conversations plus "Show
all 18" and a search field. That brings Choices to 2.4, about 27, amber. 16's search at 960 gets the same cap: 2 rows per group.

## 6. Risks, and what I cut first

1. **The About button appears only on hover or focus.** The 65-year-old may miss "where did this come from?". Backstops: the
   clickable line, →, and "About this item" in the palette. If refused, show About on every row (about +5 Heft).
2. **Panel territory at 960** keeps every panel state amber. A reviewer may want the overlay slot. I keep the panel, because
   Threads and Knowledge sit *beside* the work; R-e covers narrow widths.
3. **No kind words in Recent.** Kind shows as search group headings, in About's kind sentence and in the accessible name. A
   reviewer may still want a word on each row.
4. **"Turn off Threads and other answers…" is long**, and Project vs Studio scope could still be misread. The menu header
   shows the current value and where it comes from. Cold find has to prove it.
5. **With Acts off, waiting Run proposals are hidden.** That is right under "off means gone", but it may look like loss.
   They return untouched when Acts is back on. **Priority order** hides a second fact (a pinned guide that also
   conflicts shows only the conflict); About shows both.

**Cut first, in this order:** "All available" (the "4 more in Design team ›" line does its job) · "Connect a separate copy…"
· the Waiting split (one list) · the grouped "Everything kept" push · "Another Project…" in 19 step 1.

## 7. To build later (file in `core/REQUESTS.md` when the API freezes; data for `kit/data.js`)

- **R-a** F6 also cycles into the side panel. Today the regions are only the address, the tab and the page (frame.js:318).
- **R-b** Rail entries "Threads" and "Knowledge" (Vertical tabs, Sidebar only) and Project-menu items (Tab strip, One row)
  that open the panel on that tab. Hide "Threads" when `threads` is off.
- **R-c** A hook for views to add items to the page and tab context menus: "Keep in <Project>", "Keep passage" (with a
  selection), and "Turn off Threads and other answers…" on a Thread tab.
- **R-d** The Thread tab shows the normal loading favicon while streaming, and no dot at rest.
- **R-e** The panel covers the page instead of resizing it when the page would drop below 520 px. Calibration question: is
  it intended that panel Territory `high` (0.28) is reached by the frame's own 360 px slot at 960?
- **Data:** 40 Halden Threads (one 120-character title; live, reference-only, sign-in, gone, open in another window,
  streaming, unsent text). Knowledge states: accepted, replaced, expired, rejected, duplicate, stale, conflict. A Vault
  edit. `DN.domains`: Design team and Tessellate; "Onboarding copy rules" v3 and v4 by Mara Ionescu; one withdrawn, one
  conflict, access lost 27 Oct. `DN.bindings`: "Halden KYC research" (18 conversations, 3 chosen, 1 unavailable, 1 in Q4
  pricing page, instructions, 4 files, a refresh diff). All titles live in `DN`, so they count as content.
- **Register:** `name: 'Quiet rows, one About'`, `familiar: 'chrome'`, `settings: ['ai.answers']` on 06. 06 `where`:
  `{ default: 'panel', 'open-active': 'page', 'provider-unavailable-sign-in-needed': 'page', 'externally-missing-or-deleted':
  'page', 'command-originated-thread': 'overlay' }`. 16, 18 and 19 use `{ default: 'panel' }`. Keys: `ArrowUp ArrowDown
  ArrowLeft ArrowRight Home End Enter Escape Space`.
