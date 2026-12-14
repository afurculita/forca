# Dunton browser redesign · synthesis of the blind reviews

Date 2026-10-30. Sources: 27 blind reviews in 9 groups, the triage files, the fix notes in `_superseded/`, `ledger/felt.jsonl`, `ledger/cold.jsonl`, `views/*/CHECK-astra.md`, `review/run-log.md`, `review/final/reach.log`.
The Heft measure has not finished, so this file uses no measured numbers. Felt and Cold numbers come from a script, using the newest ledger row per reviewer.

**How to read it**
- Reviewers: `fable`, `fresh` (fable-fresh), `opus`. "saw only x" means that reviewer was given one letter of the pair, so it could not compare.
- `fresh` often writes "refuse" for the loser of a pair. I read that as a preference unless it names a real defect.
- "Checked by running" means I drove the mock with Playwright at 1440 wide. "Checked in code" means I read the file. Everything else is a review finding, labelled by who said it.
- Felt label: worse of quiet and task, by mean. Under 3 green, 3 to 3.9 amber, 4 or more red, any single 5 red. Slight confusion means refused, but a named small fix clears it.

**Summary**
- Picks: 24 d, 15 a, 4 g, 2 e, 1 b. 13 rows are unanimous, 33 are split. In most splits one reviewer saw only one letter.
- Picks by felt: 12 green, 27 amber, 7 red (08, 14, 19, 22, 43, 50, 53). Each red has named cuts in §5. All picks pass Reach; the 11 Reach fails are all g, and none is a pick (`review/final/reach.log`).
- Cold, all views: 40 pass, 64 fail, 104 finds. On the picks: 19 of 46. 16 of the 27 fails on picks trace to core faults (§3, §6). No pick ships as is: each row means "ship after the fixes in §5". Only fable would ship 51/d now.

## 1. Pick per view

Felt is mean quiet/task. Cold is passes/total. A row is **split** when a reviewer named the runner-up as the one to ship.

| View | Pick | Runner-up | Felt pick (q/t) | Felt runner-up (q/t) | Cold pick | Cold runner-up | Why |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 00-first-run | a | g | 2.0/2.5 green | 2.0/3.0 amber | 0/3 | 0/6 | Words pass every moment; only focus fails. g has two buttons that save the same thing. **split:** opus and fresh a; fable g (saw only g). |
| 01-default-browser | g | d | 2.0/2.0 green | 1.5/2.5 green | 0/2 | 1/1 | One-line bar, nothing to decode. Its Cold fails are the ⌘K landing, not the bar. **split:** fable and opus g; fresh d (saw only d). |
| 08-shape | d | g | 3.0/4.0 red | 1.0/3.5 amber | 3/3 | 7/15 | g shows On on switches that are off (opus) and has unclear Off boxes (fable). d's task state is a 4 from both, so it needs the named cuts. |
| 42-profile-import | a | d | 2.5/2.5 green | 3.0/4.0 red | 0/0 | 0/0 | Plain page, one control type. **split:** fresh a, refuses d (mixed controls); opus a; fable d (saw only d). |
| 04-browsing | d | g | 2.0/2.5 green | 2.0/2.5 green | 3/3 | 2/3 | Plain prompt and one site menu; 3 of 3 Cold. **split:** fable and fresh d; opus g (saw only g). |
| 05-extensions | a | d | 3.0/3.0 amber | 3.5/2.5 amber | 0/1 | 0/1 | Short list. d's install dialog names a Profile the window is not in (fable, fresh). |
| 60-history | a | d | 3.5/3.5 amber | 3.5/2.5 amber | 1/1 | 0/1 | Calm list, Cold passed. **split:** fable refuses d; fresh prefers d, refuses a (repeated headings); opus a. Close call. |
| 61-downloads | d | a | 3.0/2.0 amber | 3.0/3.0 amber | 1/1 | 0/1 | Chrome-style popover; Cold passed. **split:** fable and fresh d; opus a (saw only a). |
| 62-library | d | a | 3.0/2.0 amber | 4.0/3.5 red | 1/1 | 0/1 | Side panel and save popover read well. a's save popover breaks and repairs mix into the list (opus). |
| 63-bangs | a | d | 2.5/2.5 green | 3.5/3.5 amber | 0/1 | 0/1 | Two compact lines. d says pinned by you beside Pin !w, and its ⌘K Change did nothing (fable, one reviewer). |
| 70-lens | g | d | 2.0/2.5 green | 3.0/3.0 amber | 0/1 | 1/1 | Reads in place, one row of plain actions. **split:** fable and opus g; fresh d (saw only d). |
| 30-window-glance | d | a | 2.0/3.0 amber | 2.5/3.5 amber | 0/2 | 0/1 | Docked panel with one sentence and Change; avoids the Keep trap. **split:** fable and fresh d; opus a (saw only a). |
| 31-inline-glance | d | a | 2.5/3.5 amber | 2.0/2.0 green | 0/0 | 0/0 | Same panel as 30; a has no second state to judge. **split:** fable and fresh d; opus a (saw only a). Felt favours a today. |
| 32-glance-promotion | d | a | 2.0/3.0 amber | 2.0/3.0 amber | 0/0 | 0/0 | "Open a fresh copy as tab" is clear; a puts Keep beside Keep glancing. **split:** fable and fresh d; opus a (saw only a). |
| 33-glance-close | d | a | 1.0/3.5 amber | 2.5/3.5 amber | 0/0 | 0/0 | One bar in the panel; needs Keep open as the safe answer. **split:** fable and fresh d; opus a (saw only a). |
| 34-glance-archive | a | g | 2.0/3.0 amber | 2.0/3.0 amber | 0/1 | 0/2 | Stays in place and reopens the same Glance. **split:** opus and fresh a; fable g. |
| 35-glance-overflow | d | a | 2.0/3.0 amber | 2.5/4.0 red | 2/2 | 1/2 | Says what closed and why; Cold 2 of 2. a's Reopen removes the limit control (opus). **split:** fable and fresh d; opus a (saw only a). |
| 12-create-profile | g | d | 2.0/2.0 green | 2.0/4.0 red | 0/0 | 0/0 | One question, three rows. d's bar is fine but its create form is a 4 (both reviewers). |
| 40-space-binding | a | d | 2.0/3.0 amber | 2.0/2.5 green | 0/0 | 0/0 | Answers its own title and has a verb. **split:** fresh and opus a; fable d (saw only d). d is calmer but never names the Project (fresh). |
| 41-profile-groups | d | a | 2.0/3.0 amber | 2.0/4.5 red | 1/1 | 0/1 | Scales to many Profiles; Cold passed. a's resume page breaks (one letter per line). |
| 43-isolation | d | a | 2.5/4.0 red | 4.0/4.0 red | 2/2 | 4/4 | One card beats a 10-row, 12-button table. d's clear-data page is a 4 from both, so it must change. |
| 03-home | d | a | 2.0/2.0 green | 3.0/3.0 amber | 1/3 | 1/3 | A picture and one Resume. **split:** fable and fresh d; opus a (saw only a). |
| 07-command | d | a | 2.0/2.5 green | 2.0/3.0 amber | 0/1 | 0/1 | The address bar grows into a list. a loses typing after ⌘K. **split:** fable and fresh d; opus a (saw only a). |
| 10-switcher | e | d | 2.0/3.0 amber | 2.0/3.5 amber | 0/0 | 0/0 | Near twins; e has one thing less. See question R-33. |
| 11-spaces | b | a | 2.0/3.0 amber | 3.0/3.5 amber | 0/2 | 0/2 | Nothing shows until asked. a has a wrong-Profile toast (opus) and an always-on panel. |
| 14-restore | d | c | 2.0/4.0 red | 4.0/4.0 red | 0/1 | 1/1 | Already back, one bar. The ws page is a 4 and must lose its policy lines. **split:** fable and fresh d; opus c (saw only c). |
| 15-splits | d | f | 2.0/3.0 amber | 3.0/4.0 red | 0/0 | 0/0 | Edge-to-edge panes. f has text overlap at 960 (fresh) and duplicate headers. |
| 17-workbench | e | d | 2.0/3.0 amber | 3.0/3.0 amber | 0/1 | 0/1 | One line at rest. d is a fine page but hides the page I was on (fable). |
| 13-activation | a | d | 2.0/2.5 green | 2.0/3.0 amber | 0/0 | 0/0 | One bar, page stays. **split:** fresh and opus a; fable d (saw only d). Fresh says d interrupts and uses three nouns. |
| 17d-run-review | d | a | 2.5/2.5 green | 3.0/4.0 red | 1/3 | 0/1 | Plain Start this run card. Its Stop and Turn off faults are safety items. a's warning is the palest text (opus). |
| 17e-health | a | d | 2.5/3.0 amber | 2.5/2.5 green | 0/0 | 0/0 | Close call. **split:** fresh and opus a; fable d (saw only d). Both have a false status line (§2). |
| 25-export-sync | a | d | 2.0/3.0 amber | 3.5/4.0 red | 0/0 | 0/0 | One fill-in sentence. d's preview is a 4 from both. **split:** fresh and opus a; fable d (saw only d). |
| 26-vault | a | d | 3.0/3.5 amber | 2.5/3.0 amber | 0/0 | 0/0 | Finder-like tree, plain conflict. **split:** fresh and opus a; fable d (saw only d). Felt favours d; a has the worst truth fault (§2). |
| 20-routeplan | d | a | 2.0/3.0 amber | 2.0/3.0 amber | 0/0 | 0/0 | Same mechanism as 23; ship one. **split:** fable and fresh d; opus a (saw only a). Fresh: a is fine too; the bubble covers the page title. |
| 21-route-conflict | d | a | 3.0/3.0 amber | 2.0/3.0 amber | 0/0 | 0/0 | Checkbox says what remembering does. **split:** fable and fresh d, fresh refuses a ("the link asked for it"); opus a (saw only a). |
| 22-external-link | d | g | 3.0/4.0 red | 4.0/4.0 red | 1/2 | 1/2 | g is a window in a window, a 4 from both, refused by fable and opus. d's cue is a 4 and needs the cuts. |
| 23-route-announce | d | a | 3.0/2.0 amber | 2.0/3.0 amber | 1/2 | 1/1 | Same family as 20. **split:** fable and fresh d; opus a (saw only a). |
| 24-route-rules | g | a | 2.0/2.5 green | 3.0/3.5 amber | 0/1 | 0/1 | Calmest list. opus refuses a for now. **split:** fable and opus g; fresh a (saw only a). |
| 50-run-context | a | d | 3.0/4.0 red | 3.0/4.0 red | 0/1 | 1/1 | Run's own window is unmistakable, but needs one bar. **split:** fresh and opus a; fable d (saw only d). See §2. |
| 51-lease-grant | d | a | 3.0/3.0 amber | 3.0/3.0 amber | 0/0 | 0/0 | Names what I agree to ("Allow 30 minutes"). **split:** fable and fresh d; opus a (saw only a). |
| 52-lease-audit | a | d | 2.0/3.0 amber | 3.0/4.0 red | 0/1 | 0/1 | Calm page. **split:** fresh and opus a; fable d (saw only d). |
| 53-brokered-actions | d | a | 4.0/4.0 red | 3.5/3.5 amber | 1/1 | 0/0 | Safety decides: only d keeps the stop in the bar, for 10 s. **split:** fable d; opus refuses a; fresh a plus d's strip. Both are red today. |
| 06-threads | d | a | 2.0/3.0 amber | 3.0/3.0 amber | 0/2 | 0/2 | Clear rail; open chat stays a plain tab. **split:** fable and fresh d; opus a (saw only a). |
| 16-knowledge | d | a | 3.0/2.0 amber | 4.0/4.0 red | 0/0 | 0/0 | Keep this page is the clear first press. a is a 4 from both. **split:** fable and fresh d, fresh refuses a; opus a (saw only a). |
| 18-domains | a | d | 2.5/3.0 amber | 3.5/3.5 amber | 0/0 | 0/0 | Scope as plain pills. **split:** fresh and opus a; fable d (saw only d). d's quiet state is a 3.5. |
| 19-provider-binding | a | d | 4.0/3.0 red | 3.0/4.0 red | 0/0 | 0/0 | One calm page. d's 3 of 3 and Link only confuse. **split:** fresh and opus a; fable d (saw only d). |

Family notes. Routing 20 to 23 all pick d, so one mechanism ships. Runs mixes letters (50, 52 a; 51, 53 d), which works only once the bar has one sentence (§4). Knowledge mixes the d rail (06, 16) with a pages (18, 19): check they read as one place.

## 2. Safety and truth first

### 2.1 The Run findings: is losing the banner, panel and Stop real? Settled: both

Test, checked by running: open the state, click the tab HAL-212, read the screen.

| Design and state | Before the click | After the click |
| --- | --- | --- |
| 53/a submit | bar, panel, Stop, hatch | route `02-frame`. All gone. One stale live-region line stays: "about to send… Stop is available" |
| 53/d submit | bar with Don't send, panel | route `02-frame`. All gone |
| 50/a restricted | bar, Stop this Run, End access | route `02-frame`. All gone |
| 50/d restricted | bar, End access ×2, panel | route `02-frame`. All gone |

So the run-log's finding holds, and it holds for d too. No reviewer tried d.

**What is a mock limit.** The mock ties the grant to the mounted view. A click on a plain web tab routes to `02-frame` (`core/frame.js:543-552`), and the unmount wipes the status (`core/frame.js:774`). The timer stops on unmount (`runs-leases.a.js:347`), so nothing is ever sent in the mock. A real browser would keep a grant whichever tab shows. The panic key ⌥⌘. also dies, because view keys only work while the view is mounted (`core/frame.js:503`).

**What is a real design flaw.**
- In a, the only way to stop one send is a small row in the side panel of one tab. The bar has End access only (shot `full-runs-opus/53-brokered-actions.a.strip.png`). Fresh and opus both call that row easy to miss.
- The builder planned for this: with the panel closed, a toast carries Stop (`views/runs-leases/NOTES-fable.md:179`). Core supports it (`API.md:163`, `toast({ action })`). The build never did it: `startHold` only calls `announce` (`runs-leases.a.js:322-328`).
- In d, Don't send sits in the frame's bar, so it is right on paper, but no note or test says what the bar does on another tab.

**Decision for the fix list.** A person must always be able to stop a send, from any tab. May-send is the default, so this is first. Make the grant belong to the frame, not the view. Put the stop in the bar. Add one verify step: "move to another tab during the hold; the bar, the stop and the tab name stay".

### 2.2 Where the Run acts. Settled for a and for d: neither has solved it

Both reviewers of a are right, about different marks. Shots `full-runs-*/50-run-context.a.strip.png`, `53-brokered-actions.a.strip.png`, `53-brokered-actions.d.strip.png`; class names checked by running.

| | Design a (50 restricted, 53) | Design d (50 restricted, 53) |
| --- | --- | --- |
| Selected tab | Pricing · Persona, the Run's tab | Onboarding v3, not the Run's tab |
| Panel or bar | On the acting tab. **Fresh is right** while I stay there | On a tab the Run never touches |
| Hatch | **Opus is right.** Only Document verification shows hatch, and the Run is not acting there | Correct. Only Pricing · Persona is hatched |
| Why | Two faults. (1) a never passes `leaseTabs` (`runs-leases.a.js:103`, `:341`), so the frame uses the default 2-tab fixture (`core/frame.js:137`, `kit/data.js:177`). (2) The selected tab cannot show hatch: `background` shorthand wipes it (`kit/components.css:41`, `core/layouts/strip.css:7`, computed `background-image: none`) | d passes `leaseTabs` (`runs-leases.d.js:311`) |
| Words | 53/a bar "1 tab", 50/a bar "2 tabs", same Run. Log rows name the tab, but are not links (opus) | 50/d bar says "in 1 tab here". "Here" means this space (`runs-leases.d.js:50`, `:70`), but it reads as this page (fable, fresh). 53/d bar names Pricing · Persona |
| Page itself | Shows plan cards, no form, though the log says it filled one (opus) | Shows a page the Run is not on; nothing jumps to the form (fresh) |
| Text mark on the Run's tab | None, hatch only | None, hatch only; aria has nothing (fable) |

Fix for both: pass the grant's own tabs; let hatch show on the selected tab; replace "here" with the tab's name; add a text mark on the tab, for aria too; make log rows jump to the tab.

### 2.3 Other places where the screen misleads

Status: **running** = checked by running, **code** = checked in code, else who reported it. Faults in a runner-up are listed only if the pick shares them.

| # | Where | Problem | Evidence |
| --- | --- | --- | --- |
| S1 | 17d/d progress | Toast says stopped; page still says Working and offers Stop run | code: `project-ops.d.js:300` only toasts. fable Cold |
| S2 | 17d/d, 50/a, 52/a, 06/d, 53/d | After Turn off the page or panel goes blank; no line says off and no way back after the toast | running: 06/d panel empty at 360 px; 53/d panel empty; 17d/d "Nothing to show here." (`project-ops.d.js:278`). fable, opus Cold |
| S3 | 17d/d, 50/a, 52/a | Menu stays open reading "Runs: On" after Runs are off | running on 17d/d. code: §3 item 14 |
| S4 | 50/a, 52/a, 50/d, 52/d | Nobody can tell if a live access ended after Turn off, or if Studio is the whole browser. No everywhere choice | opus, fable Cold |
| S5 | 52/d, 53/a, 53/d | Log shows actions at 13:4x, grant at 15:05: the Run seems to act before I allowed it | fixture: `kit/data-clusters.js:397` vs `kit/data.js:177`. fable, fresh, opus. Mock fault, but it reads as a safety fault |
| S6 | 50/a vs 53/a | Same Run, same tab. 50 says "Your clicks do nothing here"; 53 has no such line. Who can click? | opus, one reviewer |
| S7 | 51/d, 51/a | "Send them" has the same weight as "Read pages". It is the riskiest word | opus, fable. See question 1 |
| S8 | 52/a | "1 sent" folds what was sent; sends should be legible one by one | fresh, opus |
| S9 | 17e/a, 17e/d | a: "Everything is working" above "1 failed". d (runner-up): "Everything is saved" beside Pending, and a 23 Oct row under Today | `project-ops.a.js:267`, opus. `project-ops.d.js:382`, fable, fresh |
| S10 | 26/a | "everything matches what Dunton knows" while a file waits. "Nothing leaves this Mac" while 17e says Sent to Notion and 25 is a Send page | `project-ops.a.js:435`, `:439`. fresh, opus |
| S11 | 26/a | "Take the new one" hides that two writers changed the file. After Compare it says VS Code and a Run. **Real risk of losing work** | opus, one reviewer |
| S12 | 23/d | Site menu says "No rule" while the same note says a rule moved the page | fable. 24/g shows the same clash: "Always open" beside "No rule" (opus) |
| S13 | 30/d | Note still says "No rule for links from Slack" after a change, and promises a per-app rule that does not exist (`glance.d.js:33`) | fable, opus on 30/a. Cold fails |
| S14 | 32/d vs 33/d | Keeping a form loses the typing in 32, but a tab keeps it in 33. One is wrong | opus on the a pair; d has the same two states. Founder or builder must say which is true |
| S15 | 43/d, 43/a | Sign-out box ticked by default; the default press signs me out of 6 services in 4 spaces | `identity.d.js:592`. fresh, opus |
| S16 | 19/a vs 19/d | 18 conversations added, or 3 chosen? "Used by 3 Threads" under "18 added as Threads" | fresh, opus |
| S17 | 06/d, 16/d, 19/d | "Waiting for you · 3" above 5 rows | fable, fresh |
| S18 | 01/g, 42/a, 34/a | 01/g: the banner route shows the macOS dialog, the Settings radio does not. 42/a: title says "Brought over" while one item failed. 34/a: "so closing is never final" is false with Don't keep | opus, one reviewer each |
| S19 | 22/d | Open as a tab acts once; nothing says the small window comes back | fable Cold |

## 3. Core list

Problems in `core/` or `kit/`, each with one root cause. Cold counts use the ledger; "pick" rows are on picked letters. The brief's ten items are 1 (two faults), 2, 4, 5, 6, 7, 8, 9, 10; `drive rclick` is dropped below.

| # | Problem | Root cause | Files | Cold fails it explains | Checked |
| --- | --- | --- | --- | --- | --- |
| 1 | Settings loses focus after a change; radios ignore arrow keys | Every change redraws `.sp-list` with `innerHTML`. There is no key handler and no roving tabindex | `core/settings-page.js:39`, `:63` | 06/a ×2 | running: Space leaves focus on body; ArrowDown changes nothing |
| 2 | ⌘K Enter lands at the top of Settings | `openSettings` passes the row, but the page only adds a tint class. It never scrolls, opens the closed `details`, or moves focus, and it always focuses Search | `core/frame.js:799`, `core/settings-page.js:42`, `:65` | pick: 01/g ×2, 14/d. Runner-up: 03/a, 17d/a, 30/a, 34/g, 61/a. Also 52/a via Change in Settings | running: row 837 px down, inside closed details, focus in Search |
| 3 | ⌘K can open an empty section | Site rows return `''` with no site, but the section heading stays | `core/settings-page.js:11` | pick: 05/a | running: Extensions section, 0 rows |
| 4 | Focus drops to the page after a pick | The menu returns focus to its opener, but the view has just redrawn it. `refocus` already finds the twin element, for Undo only | `core/frame.js:326`, `:337-341`, `:628-633` | none outright; it explains "Tab does not reach the switch" on 43/d | running: 43/a lands on `main`, 08/d on body, 43/d next Tab lands on Profiles. With no pick, Tab does reach the switch |
| 5 | ⌘W on Settings keeps the page | `closeTab` picks the next tab but never routes | `core/frame.js:554-558` | none; it blocked 06/a's check | running: real bug, not a tool fault. Toast "Closed Settings", tab changed, page still Settings |
| 6 | F6 does not reach the route note | The note is last in the F6 ring, and from the page F6 starts at Address. The note promises F6 | `core/frame.js:529-531`, `views/routing/routing.d.js:105` | pick: 23/d why-here | running: F6 → Address; Shift+F6 → Undo |
| 7 | Dangling "Studio ·" | `max-width: 30%` now resolves against the plate button, so the space name gets 0 px | `core/layouts/strip.css:12`, `vtabs.css:5` | none; seen by 3 reviewers | running: 0 px wide; 113 px with the rule removed. Sidebar 6 px, One row fine |
| 8 | Two menus named "Project" | Toolbar menu has no AI item; the AI item sits in a page `···`, also labelled Project | `core/frame.js:390-397`, `views/_shared/opus.workbench.js:156`, `fable.workbench.js:235` | pick: 03/d. Runner-up: 17/d | code. fable Cold |
| 9 | Browser menu has no History, Downloads, Bookmarks, Extensions | Core lists 4 items; only g designs add hooks, and no a or d basics design does. ⌘Y and ⇧⌘J exist, but no menu shows them | `core/frame.js:372-380`, `views/browser-basics/browser-basics.{a,d}.js` | pick: 50/a wrong turn | code |
| 10 | Default tab titles are spec names | Router falls back to the sitemap title: "Project-aware history", "Scoped Knowledge Domains", "Browsing-space binding manager" | `core/router.js:124`, `core/views.js` | none | code. opus, fresh. Question 6 |
| 11 | Address suggestions stay open after focus leaves | Focus in Address opens them; the close listener sits on the overlay, and Address is outside it | `core/frame.js:61`, `views/_shared/opus.command.js:292` | pick: 00/a ×3, with focus starting nowhere | running: 11 Tabs later still open over the heading |
| 12 | Grant belongs to the view | §2.1 | `core/frame.js:543-552`, `:774` | none; opus's walk | running |
| 13 | Hatch hidden on the selected tab; frame falls back to the 2-tab fixture | §2.2 | `kit/components.css:41`, `core/layouts/strip.css:7`, `core/frame.js:137` | none | running |
| 14 | Menu stays open with a stale line | `onPick` returning `true` means keep open. `settings.set` returns true, so an arrow-function `onPick` keeps it open by accident, and a fixed array cannot refresh | `core/frame.js:328`, `core/dunton.js:204`, `project-ops.d.js:290`, `runs-leases.a.js:34` | pick: 17d/d, 50/a, 52/a, in part | running on 17d/d |
| 15 | Side panel stays open and empty after Turn off | Views clear their own root; the frame re-checks the panel only on unmount | `core/frame.js:783-788`, `threads-knowledge.d.js:376`, `:548`, `:579` | pick: 06/d ×2. Runner-up: 52/d | running |
| 16 | ⌘K row: one click only selects | First click selects, second opens; the redraw drops focus, so Enter does nothing | `views/_shared/opus.command.js:286` | Runner-up: 17d/a | running |
| 17 | ⌘K misses "AI in this Project" | "turn off AI" is not in the row's words; "AI" alone is pushed out by letter matches on tabs and inboxes | `core/settings.js:63`, `core/dunton.js:210` | pick: 17/e. Runner-up: 03/a | running: only "keep AI out" finds it |
| 18 | ⌘K cannot carry a scope | `openSettings` takes search and row only, so "for this Profile" opens on Everywhere | `core/frame.js:799`, `core/settings-page.js:35` | pick: 11/b ×2, in part | code. opus |
| 19 | Scope captions come from one function | One place writes "Same as default", "Not chosen yet", "Same as everywhere" | `core/dunton.js:158-162` | pick: 07/d, in part | code. See §4 |

**Dropped after checking**
- `drive rclick` on frame tabs: the tool works. On 06/d a frame tab opens Close tab, Reload and Browser frame. Fable right-clicked the side panel's Threads tab, which has no menu. Not a tool or design fault.
- 60/d "Down arrow dead": not reproduced. Down moves from Until I clear it to 90 days. Redo that Cold find.
- 24/g "row missing under Halden SSO" (fable, opus): not core and not missing. The row is there, cut off by `max-height: 365px` on an inner scroller (`24-route-rules.g.css:12`). The fix is in §5.
- 07/a "⌘K leaves focus on the page": real, but only 07/a. 07/d, the pick, puts focus in Address.

## 4. One wording

All of these are proposals. The founder owns names. "Now" lists the spellings the reviews found.

| Thing | Now | Proposal |
| --- | --- | --- |
| Scope caption | Everywhere · General · Studio · Studio only · Same as Studio · Same as default · Browser default · for Studio · in Studio · Personal only (fable, opus, fresh) | Set here: "Only in Studio", "Only in this Project", "Only on figma.com". Set for all: "Everywhere". Nothing else |
| Inherited value | Same as Studio · Same as Profile · Same as everywhere · Same as this space | "From Studio", "From Everywhere". On the Studio page itself, no caption |
| "Same as default" | 04, 05, 61, 63, 41, 43, 34 and menus. No reviewer could say default of what (fresh: "one fix, five views") | Drop it. A value at its default shows no caption. Same for "Not chosen yet" beside a checked radio (08/d, 03, 00/g) |
| "Keep" (five meanings, opus) | Keep · Keep glancing · Keep more Glances · Keep 7 days · to keep 5 · Keep as a tab · Keep open · Keep (cancel, 43/a) | One verb per act: Open as tab · Stay in Glance · Change limit · Kept for 7 days · Keep open · Cancel. Saving to a Project (17/d has three names): "Save to Project" |
| Profile · space order | Studio · Halden onboarding vs Halden onboarding · Studio vs General on Personal vs General — Personal Profile vs General of the Profile I used last | Always Profile first, then space: "Studio · Halden onboarding". No word "Profile" after the name ("Studio", not "Studio Profile" or "your profile"). "General of your last Profile" |
| "Sign-ins" (two meanings, fresh) | The Profile's logins (40/d, 43/d) and extra named accounts (43/a, 12, 41/a); clear-data says Sign-ins and site data, Logins and site data, Storage | "Sign-in" stays the extra account, the fixture word (`CHECK-astra` identity). Profile's logins become "Saved logins", also in clear-data. Depends on question 3 |
| New Profile entry | Create a Profile or Sign-in · New Profile or Sign-in… · New Profile… · Add a Profile or Sign-in | "New Profile or Sign-in…" |
| Tab count for a grant | 1 tab vs 2 tabs, one Run; "these 2 tabs" under "1 tab" (fresh, opus, fable) | One grant, one count (`accessExamples`). Name it when it is one: "Pricing · Persona" |
| Stopping | Stop · Don't send · Stop this Run · End access · Take over | Three meanings only: "Don't send" (this one send), "End access" (the grant), "Stop Run" (the Run). Drop Take over, or say what it keeps. Saying no: "Don't allow", not Not now (fresh) |
| Bar sentence | "Run r-412 has access to N tabs…" vs "Run (name) can read pages… in 1 tab here"; code first vs task first | d's sentence, task first, with the tab's name; no "here". Codes only in the log |
| Acts vs Runs | Settings "Acts", menus "Runs", one switch; also AI in this Project, Answers, How much Dunton shows (opus, fable) | "Runs" on every screen. The menu must say Scheduled Runs and outside agents stop too, because it writes `ai.acts`. "AI" as a word is the founder's call |
| Remember my pick | Footer button · checkbox · button (21/a, 21/d, 22/d) | 21/d's checkbox: "Always use the space I pick for figma.com" |
| Where a route note lives | Status line vs bubble, and two anchors inside d (20/d, 23/d) | Bubble under the space button; never over the page title (fresh) |
| Decision verbs | Accept · Edit · Not now · Reject vs Compare · Take the new one · Keep the old one | "Accept · Edit · Not now · Reject"; say what Not now does |
| Leaving | Nothing leaves this Mac · Nothing here leaves Dunton · what leaves Dunton | Say only what is true per Project: "Stays on this Mac until you send it" |
| Small pairs | Import vs Bring over · Chrome › Ilinca vs Chrome · Person 1 · External links vs Links from other apps · Test a URL vs Test a link · Views vs tabs · Bookmark to Library vs Bookmark this page | "Bring over" · "Chrome › Ilinca" · "Links from other apps" · "Test a link" · "tabs" · "Bookmark this page" |

## 5. Fix list per picked design

M = mechanical, D = design, W = waits for a wording choice. Only what reviewers named or I verified. Smallest first inside each file. Reviewer in brackets when one reviewer named it.

**Core first (one batch to the integrator, §3 numbers)**
- `core/layouts/strip.css`, `vtabs.css`: drop the 30% max-width (7). M.
- `kit/components.css` or `core/frame.css`: hatch shows on a selected tab (13). M.
- `core/settings.js`: add "turn off AI" and rank the row above letter matches (17). M.
- `core/frame.js`: ⌘W routes (5) M. F6 reaches a showing note first (6) M. `keep` only when a view asks, and refresh reads fresh values (14) M. Reuse the Undo twin refocus after every pick (4) M. Suggestions close when focus leaves (11) M. Browser menu gains History, Downloads, Bookmarks, Extensions with their keys (9) M. One Project menu with the AI item (8) D. Empty side panel closes or shows "Off · Turn on" (15) D. Grant lives in the frame (12) D.
- `core/settings-page.js`: focus stays on the control, arrows move radios, Enter from ⌘K scrolls to the row, opens its details and focuses it, a section with no rows is hidden, a link can name a scope (1, 2, 3, 18). M.
- `core/router.js` and `core/views.js`: plain default titles (10). W.
- `core/dunton.js`: new caption words (19). W.
- `kit/data.js`, `kit/data-clusters.js`: log times after the grant; one tab count. M.
- `views/_shared/opus.command.js`: a click on a row opens it; an engine change names its scope first (fable) (16). M.
**`views/runs-leases/runs-leases.d.js` (51/d, 53/d)**
- M: drop "Local worker" (fable, fresh). Countdown bar shows only Don't send (fable). Bar names the tab first. Remove "Don't send is in the bar above the page" and put the button in the panel. Style refusals apart from actions (fable).
- M: 51: fix the two "in"s (fresh). Dialog takes focus.
- D: 51: give "send" its own line; show the ask on the tab it wants, or make the name a jump (fresh, opus). Trim the 53 panel; felt must drop from 4.
**`views/runs-leases/runs-leases.a.js` (50/a, 52/a)**
- M: pass `leaseTabs` in 50 and 52. Fill the address box (fresh, opus). One End access. Tab title matches the task. Change in Settings jumps to the row.
- D: 50: one bar, not two; pick one of Take over, Stop this Run, End access; drop Back to my tabs (fresh, opus). Felt must drop from 4. 52: list sends, downloads and uploads as their own lines (fresh, opus). After Turn off, keep the page and say Runs are off.
**`views/project-ops/project-ops.d.js` (17d/d)**
- M: Stop flips the page to Stopped and hides Stop run. Menu line flips to Off. Keep the page after Turn off. Drop empty step 3 (fresh). Tab title matches Ask Dunton (fresh). Rewrite "Can't" as one sentence; "Reaches" (fresh).
- D: give "…" a visible word (fable). Offer "Ask me before each run" (fable).
**`views/project-ops/project-ops.a.js` (13/a, 17e/a, 25/a, 26/a)**
- M: Fix round: move 13's note back from General to its real space. 13: fix the dangling dot's words, name Q1 hiring as a Project, add a way to dismiss (fresh, opus).
- M: 17e: status must not say Everything is working over a failure; drop Dunton 1.4; a failed row says what failed. 25: fix the sentence ("Make a copy once", stray ".", the fourth blank), main button placement (opus). 26: status changes when a file waits; say which text is shown; drop "Dunton watches it" (opus).
- D: 17e: a real task state (fresh, opus: identical to quiet). 25: slots look pressable (fresh). 26: say both writers before offering Take the new one (S11). All /a pages: add the way back to the Project (fresh).
**`views/routing/routing.d.js` (20, 21, 22, 23), all d**
- M: Fix round: move the 23 link back to its real space. Drop "You were in…", the second "Profile", the × (fable, fresh). One date format. Paused live text matches the note (fable, fresh). Note words say Shift+F6, or follow §3 item 6. Site menu must not say No rule. Drop 22's pink outline and "Dunton doesn't guess from the page". One name for Open once in.
- D: bubble never covers the page title (fresh). 21: say why two rules match and which wins; say what Cancel does (fable, fresh). 22: Open as a tab says it is once, or offers Always as a tab (fable). Felt must drop from 4.
**`views/routing/24-route-rules.g.css`, `.g.js` (24/g)**
- M: remove `max-height`, so the Halden SSO row shows. Drop Active labels (fable). Tab title matches the page title. Drop the "Site policy" and "No rule" lines; one Change, not Change rule plus Edit scope (opus).
**`views/arrival/arrival.a.js` (00/a, 42/a)**
- M: 00: focus starts on the selected tile; different icons for Tab strip and One row; one sentence for One row; scope on the frame step; first Done says Next (opus). Delete the Now tag. Heading is a question or a plain fact (fresh).
- M: 42: stray " ."; heading aria; finish "Quit Chrome, then"; honest title; say what happens to the 200 (opus).
- D: 42: pickers look like pickers (fresh, opus).
**`views/arrival/01-default-browser.g.js` (01/g)**: M: drop Same as default, one word for glance. D: Make it opens the system dialog, and Settings shows the same dialog (opus).
**`views/arrival/arrival.d.js` (08/d)**: M: drop Not chosen yet and the n of 4 counters; fix "For Studio ." (fresh). Felt must drop from 4. D: define page lens and Home view; Provider conversations becomes a link (fresh). Note: first-run offers "Projects and AI"; this page has no such option (fresh).
**`views/browser-basics/browser-basics.d.js` (04/d, 61/d, 62/d)**
- M: Fix round: drop the local `NO_SPACE_PROFILE` map; use the new download fixtures. 04: prompt takes focus (fable); drop the fine print; one star label. 61: day groups in order (fresh). 62: drop the tenancy line.
- D: 61: break the heading of buttons into a heading and one settings line (fable). 62: Tidy up moves into the menu (fable).
**`views/browser-basics/browser-basics.a.js` (05/a, 60/a, 63/a)**
- M: 05: drop the three "cannot be removed". 60: title the options menu; say what happens to older history; merge repeated headings. 63: mark the Enter row (fresh, and the superseded triage); "Pin" and "Turn off" name what they act on; visible Change; stop "in" wrapping (opus).
- D: 05: rewrite the line as "Can read figma.com: when I click" and make it look pressable (opus).
**`views/browser-basics/70-lens.g.js` (70/g)**: M: scope in the status; fix the quiet fixture. D: focus moves into the colours panel, arrows move between colours, first focus is not Return to original (opus).
**`views/glance/glance.d.js` (30, 31, 32, 33, 35)**
- M: one Open as tab per panel; drop "Esc keeps open"; ring Keep open as the safe answer; rename Keep glancing; dim the strap button under the warning; note updates after a change; space name never truncates at 960 or 1024. One name for the space in note and limit (fable). Unfill Open as tab (fresh).
- D: chip reads as a setting; drop or honour the Slack rule (S13); drop or label the card fan (fable, fresh). Make 32 and 33 agree (S14).
**`views/glance/glance.a.js` (34/a)**: M: toast names its scope; correct "never final"; stop the right column wrapping. D: anchor the popover to a visible control; say why signed-out rows do nothing (fresh, opus).
**`views/identity/12-create-profile.g.js` (12/g)**: M: name the site; shrink the title (opus). W: reword the third row.
**`views/identity/identity.a.js` (40/a)**: M: name the Project; fix "Talk…"; trim footer hints (fresh); "managed b…" cut at 1440.
**`views/identity/identity.d.js` (41/d, 43/d)**
- M: 43: the switch answers a click on its label (`identity.d.js:628`, a plain span). Drop the glossary and inner back link (fable, fresh). 41: drop the "/" hint (fresh).
- D: 43: do not tick the sign-out box by default (S15); clear-data must drop from 4. 41: Studio is both a Profile and a group name (fable, fresh).
**`ports/` picks**
- `03-home.d.js`: M: new-tab choice above the fold at 1024×640; button flips after the pick; drop Watching (fable, fresh). W: "palette".
- `07-command.d.js`: M: a typed URL must not default to switching window (fable); drop "on this Mac", kind labels (fresh).
- `10-switcher.e.js`: M: drop the footer sentence; words on the "!" badge. D: tell the two Halden rows apart (fable, fresh).
- `11-spaces.b.js`: M: focus moves into the sheet; head the right column; "1 extensions". D: give the sheet a visible door (opus).
- `14-restore.d.js`: M: strip the policy lines from ws; name the "2 need you"; explain Working Set once (fable, fresh). Felt must drop from 4.
- `15-splits.d.js`: M: title the list; shorten "its own Window" rows.
- `17-workbench.e.js`: M: drop Known, size the drawer to its content, drop Find (fresh).
**`views/threads-knowledge/threads-knowledge.d.js` (06/d, 16/d)**: M: Waiting count matches the rows; grey or explain the dots (fable, fresh). Move "Looks the same as" into the record (fable). D: after Turn off, keep Knowledge showing or close the panel; add "Threads are off · Turn on" in the Project menu (fable).
**`views/threads-knowledge/threads-knowledge.a.js` (18/a, 19/a)**: M: 18: a line on Pin vs Keep a copy; "disagree" gets a subject; search placeholder follows the pill. 19: delete the status line; "Put it" gets an object; say what Unlink does (fresh, opus). Felt must drop from 4. D: settle 18 vs 3 Threads (S16).
**Fix round items that fall away**: identity a (12) and routing a (empty states) were for letters not picked; do them only if those letters return. CHECK-astra has no items on the four g picks (01, 12, 24, 70). Its 00/g and 08/g items stay with those letters. No Astra fix pass, as logged.

## 6. Cold finds to redo after the fixes

Redo only the listed moments. Then re-measure the chosen variants only (`--views`), because core changes stale every row (run-log).

| Group | Moments |
| --- | --- |
| Picks, core fault | 00/a ×3 · 01/g ×2 · 03/d ai.project · 05/a site-line · 06/d rail-off, rail-off-profile · 11/b ×2 · 14/d launch · 17/e ai.project · 23/d why-here · 50/a run-window-menu · 52/a audit-menu |
| Picks, after the view's own fix | 07/d typing · 22/d as-tab · 30/d why-here, as-tabs · 34/a kept-for · 03/d first-tab · 17d/d before-run-profile, while-running · 24/g saved-rule-correction · 63/a card-foot · 70/g bright-article |
| Runner-ups, only if the letter returns | 03/a ×2 · 06/a ×2 · 17/d · 17d/a · 30/a · 34/g ×2 · 52/d · 61/a · 60/d (Down arrow not reproduced) · 62/a · 63/d |

**Unconfirmed item: 00/g scripted click on a frame radio.** Cause found, final check still open. A scripted mouse from Tab strip or One row left the radio unchanged; the window went to vertical tabs while the radio still said Tab strip. That is `previewFrame` on hover (`00-first-run.g.js:110`), which re-lays the window under the pointer, as `CHECK-astra` arrival item 2 says. So it is not a Playwright artefact. It still needs one try in a real window, by hand, in Tab strip and One row. It only matters if 00/g comes back.

## 7. Questions for the founder

**1. Can a person choose read-only at the grant step?** Today no: the grant offers tabs and time only (opus, 51/a; 51/d is the same). The read-only switch is the prototype's review panel, not a person's choice. Founder set may-send as the start.
- A. Add one picker to the grant: "Read and fill" / "Also send". Default stays may-send. **Recommended**: it keeps the default, and it fixes S7.
- B. Leave it: all or nothing. C. Ask again at send time, as a second grant.

**2. Run Grant: page step or dialog?** Left open in `REQUESTS.md:383`. 17d/d asks in the page, 51/d in a dialog. Both rated well: 17d/d grant 2 and 3, 51/d 3 and 3.
- A. Both, by moment: a page step when I start a Run myself, because nothing is interrupted; a dialog when a working Run asks for a tab, because it interrupts. **Recommended**: it matches both authors and the reviews.
- B. Dialog everywhere: heavier, by opus's own note. C. Page step everywhere: a working Run's ask then has no page to sit on.

**3. `signin.offer` wording.** The row reads "Offer to sign in to sites in this Profile". It has no owner view (`core/settings.js:167`), and it clashes with "Sign-ins" (§4).
- A. "Ask which Profile to use when I sign in", owned by 12. **Recommended**: it names what 12/g actually asks, and it gives the row a home.
- B. Keep the wording; find it only in Settings. C. Drop the setting.

**4. R-33: should the Recommended preset use 10-D?** Reviewers picked e (fable, fresh), near twins. D is e's one line on a tap, plus a stage on a long hold. No reviewer tested the hold.
- A. Keep e, leave `presets.js` as it is. **Recommended**: it matches the reviews; fresh says All windows is one more thing to predict.
- B. Use d, if you want the stage. Test the hold first.

**5. R-23: datum rule in core or only in the 02-f look?** Nothing in the 27 reviews asks for it. It stays in 02-f today.
- A. Keep it in 02-f only. **Recommended**: no review evidence.
- B. Adopt it in core: every frame changes, so all felt rows would need redoing.

**6. Working tab titles.** Set by the integrator, not chosen: Where links open, Choose where to open, What a Run can see, Run access, Run access history, Sent by a Run, Run review. Others are still spec names (§3 item 10). Reviewers tripped on tab vs heading (fresh, opus).
- A. Rule: the tab title equals the page heading. Then pick each heading once. **Recommended**: one word list, and it clears the tab-versus-heading confusions at once.
- B. Founder writes a title list by hand.
