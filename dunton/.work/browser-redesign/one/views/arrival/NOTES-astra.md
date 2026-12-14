# Arrival · Astra · g
Design notes, 2026-10-28. Views 00, 01, 08, 42. API not frozen; no implementation or measured results.

## 1. Mechanism
**One change at a time, addressed to a named destination.** Every surface reads in the same order: who this affects, the question, a flat list of choices, then the action; the result replaces the question in that same place. A setting uses the same row for its value, explanation, and reversal. Import keeps each data type in its original row through confirmation, progress, and result. There is no setup checklist, completion percentage, collection of offers, or permanent arrival widget. This beats a five-question wizard because browsing is already available, each decision arrives when useful, and declining leaves no unfinished work. Page and chrome-band are different available spaces for this same arrangement, never different chips, cards, or notification systems.

## Shared reading and interaction rules
- Wireframes show exact visible copy; bracketed words are controls, `(o)/( )` radios, `[x]/[ ]` checkboxes. `FRAME:` annotates existing shell content; views never draw chrome. Fixture names/counts below are design examples pending core data.
- Pages: one unboxed column, max 640 px, 24 px side margins; headings 24 px Bricolage, body 16 px IBM Plex Sans, metadata 14 px; controls at least 40 px high. Compact may reduce spacing, never these text sizes. No nested cards, side inventory, numbered setup tracker, fine print, status dots, gradients, or motion at rest.
- Use product Cream/Ink/Paper tokens, warm neutral text, one existing magenta accent for the main action/focus. Frame's Profile shape and texture carry identity. All results use words, not red/green alone. Frame pictures are simple monochrome miniatures; no marketing illustration or Instrument font.
- First launch focuses the real address bar. Nothing steals it. Every deliberately opened page focuses its heading; Tab reaches its first control. Native radios use arrows; checkboxes/switches use Space; Enter activates the focused button only. No default Enter on Import or Set as default.
- `C` below means shell F6 navigation to the active content region; `B` means shell F6 navigation to the offered band. Required integration: each gets a labelled landmark, first control within one Tab, and no more than eight Tab stops from a browser landmark. Exact F6 cycle is a core freeze dependency, not a new shortcut implemented here.
- Escape backs out of an open inline confirmation, then a deliberately opened sheet; it restores the invoking control. Escape never cancels an import or reverses a saved setting. An unsolicited offer dismisses permanently when Escape is pressed inside it; Escape elsewhere retains normal browser meaning.
- On transitions, retain the focused choice/control when possible; if it disappears, focus the replacement heading. Announce only settled changes, completion, or failure, using one polite status region. Running counters do not continually speak.
- Settings changes announce scope and show the shell's single Undo within 400 ms. AI re-enabling occurs only inside Shape settings; outside those settings the recovery link is `Review in Shape`, never a re-enable toast. Re-enabling never resumes stopped work or grants access.
- Preserve standard browser keys. New Project: Option-Command-N; revoke access: Option-Command-period; pane focus: Control-Option-Left/Right; reopen: Command-Shift-T; switch windows: Option-Tab. Arrival adds none. Command-K finds settings; Command-comma opens Settings; core currently uses Control+Comma in fixtures, requiring platform normalization.

## 2. View 00 — First run
### First paint / quiet browser / Shape offered · page
```text
FRAME: General · Personal    [Project]    [Search or enter address]
Personal Profile
Make Dunton yours
(o) Just a browser
( ) Browser and Projects       Projects keep work together.
( ) Projects and AI            Replies when asked. Nothing works on its own.
[Choose frame]  [Keep browsing]
[Import from another browser]  [No thanks]
```
36 words in the offer, excluding existing chrome. Browsing works immediately in Tab strip + Minimal, both AI masters off. The entire view is a normal first tab, with browser controls always usable; no scrim or blocking welcome screen.
Keys: address typing navigates immediately; C, Tab enters the Shape group, arrows select, Tab → Choose frame. Shape is committed by Choose frame, not by radio focus. Choosing Projects and AI enables Answers only; this is the explicit first-run settings gesture allowed by ADR-0034 §12.
Project is the ordinary shell button in Minimal; its `New Project` action opens the existing deliberate Project creation flow. No Project, space association, route rule, or account is created by choosing a shape.
### Shape ignored / dismissed · page emptied of the offer
```text
FRAME: General · Personal    [Project]    [Search or enter address]
```
Keep browsing, navigation away, or closing the first tab consumes the remaining first-run offers. Defaults persist silently; answered choices persist too. A later launch never resurrects them. Settings remains the deliberate route back. Focus follows the person's navigation; Keep browsing focuses the address field.
### Frame offered · page; replaces Shape, never sits beside it
```text
Browser default
Where should your tabs go?
 [|  ]          [|| ]           [===]          [ -- ]
( ) Sidebar only ( ) Vertical tabs (o) Tab strip ( ) One row
[Start browsing]  [Decide later]
```
19 words including labels. Four pictures sit side by side at 960 px in all frames. Hover temporarily previews this window only; click or radio-arrow selection commits immediately with `Browser frame: Vertical tabs · Browser default · Undo`. Pointer leave/Escape restores the committed layout after hover. A preview never writes a default or a saved override.
Keys: C, Tab → selected radio; arrows select and commit with Undo; Space selects the focused radio; Tab → Start browsing. Decide later keeps Tab strip if untouched; after an explicit selection it becomes `Keep this frame` and keeps that choice. Both exit to the address field. Profile/space overrides remain unchanged and are not asked here.
### Import offered / declined · same page row, only on Shape screen
```text
[Import from another browser]  [No thanks]
```
Import opens the shared 00/42 sheet below, after an explicit gesture; no foreign Profile contents are scanned to decorate first paint. The data offer names actual available types and defaults after discovery. No thanks removes this row permanently; it does not remove the command from Settings. Keys: from Shape group, three Tabs reach Import, one more reaches No thanks. Decline announces `Import offer dismissed`, returns focus to Keep browsing, and leaves no success tick.
### Difficult first run · page, 40 existing tabs / long Profile name
```text
FRAME: General · Personal — research and family administration
Browser default
Where should your tabs go?
 [|  ]          [|| ]           [===]          [ -- ]
( ) Sidebar only ( ) Vertical tabs (o) Tab strip ( ) One row
[Start browsing]  [Decide later]
```
Same choice; no tab-cleanup suggestion or second offer. Preserve active tab, tab order, scroll anchor, and keyboard focus through every preview. Long names wrap rather than losing the distinguishing suffix. The host keeps its own overflow handling.
New View is absent here: view 03 owns its first-three-new-tabs line. Default-browser registration is absent here: view 01 owns the first outside link. Import exits into browsing; it never appends unfinished setup questions.
All required 00 data-type/preview/running/results/nothing states are the exact shared 00/42 states next; 00 changes only its return destination.

## Views 00 and 42 — The same import sheet
All states use `page`. Entry from 00 returns to browsing; entry from Settings or Profile management returns to that invoking control. Where wireframes say `[Back to browsing]`, those later entries instead read `[Back to Settings]` or `[Back to Profiles]`, naming the actual destination. The heading says the present step; Back is a plain link, not a clickable five-step tracker. Results remain until dismissed and are revisitable from Import in Settings.
### Source discovery · 42 entry / 00 import invoked
```text
Import from another browser
From [Chrome v]  Profile [Personal v]
To   [Personal v] Profile
Only browsers Dunton can read are listed.
[Choose data]  [Back to browsing]
```
Import invocation explicitly enumerates supported browsers and Profile names; Choose data reads available types/counts. Sources come from the maintained support list, not every Chromium installation. Destination defaults to current Profile; no automatic Profile creation or Dunton-to-Dunton session copy. Changing this target never changes the window's identity. Keys: C, Tab → From; three labelled selectors, then Choose data. Native selector type-ahead handles 40 source Profiles; selected full name wraps above the next step.
### Data-type selection · 00 + 42
```text
Chrome · Personal  >  Personal Profile
Choose what to bring
[x] Bookmarks   Saved links.
[ ] History     Sites you visited; reveals browsing activity.
Sign-ins and extensions — each needs your confirmation
[ ] Passwords   Saved sign-in secrets.
[ ] Cookies     Website data; may sign you in.
[ ] Sessions    Open tabs and saved sign-in sessions.
[ ] Extensions  Add-ons that may read or change websites.
Available: all six types. Selected: Bookmarks.
[Preview import]  [Back]
```
Bookmarks alone default on. Unavailable types remain plain non-interactive rows with the actual reason, never a selectable promise. The Available/Selected sentence updates literally, e.g. `Available: Bookmarks and History. Selected: Bookmarks.` No destination chip repeated on each item.
Keys: C, Tab → Bookmarks; Space toggles. Six rows, Preview is stop seven. Sensitivity remains visible before selecting. Zero selection replaces Preview with `Choose at least one type`; no inert primary button.
### Separate sensitive confirmations · four distinct states, page row expansion
```text
Passwords: Add saved passwords to Personal? [Add passwords] [Keep out]
Cookies: Add cookies to Personal? They may sign you in. [Add cookies] [Keep out]
Sessions: Add tabs and sign-in sessions to Personal? [Add sessions] [Keep out]
Extensions: Add extensions to Personal? They can change websites. [Add extensions] [Keep out]
```
These are four alternative wireframes, never four open questions. Each replaces only its selected row; the checkbox remains unchecked until its own Add action. Keep out has initial focus. Tab/Shift-Tab selects either action; Enter confirms only the focused action; Escape keeps it out. Opening another confirmation leaves the previous type unchecked. Destination/source changes clear all four approvals and return to selection.
Sessions never implicitly authorizes cookies or credentials: those require their own selected, confirmed types. If a signed-in session needs excluded cookies, preview says `Tabs only; sign-ins need Cookies too.` No automatic selection or downstream bundled consent.
### Preview · 00 + 42; ordinary least-sensitive case
```text
Chrome · Personal  >  Personal Profile
Ready to import
Bookmarks     128 saved links
Not selected: History, Passwords, Cookies, Sessions, Extensions.
Adds to Personal, shared by all its spaces. Existing data stays.
Nothing becomes Project content or is sent to a model.
[Import 128 bookmarks into Personal]  [Back]
```
Each selected type gets its exact planned count; the same list expands for the sensitive case. The preview must also list actual duplicate/conflict dispositions (`3 duplicate bookmarks skipped`) before commitment. If the host cannot promise non-replacement, replace the relevant sentence with exact replacements and require review; never show this additive copy for a different plan.
Keys: heading then Tab → Import; Enter only on that button commits. The destination is in both heading and action. Back preserves the selection and returns to its first checkbox. No raw passwords or cookies are previewed.
### Running · 00 + 42; failure does not stop other types
```text
Chrome · Personal  >  Personal Profile
Importing into Personal
Bookmarks     128 of 128 added
History       200 of 860 added
Passwords     Failed — Chrome is locked
Extensions    Waiting
[Stop import]  Completed items will stay.
```
All selected rows retain their position. No synthetic percentage, ETA, confetti, or global success badge. Password failure does not block History or Extensions. Keys: heading then Tab → Stop import; Enter stops further work. Address/navigation and tab switching remain usable; leaving the page does not silently cancel. Reopening Import shows this batch, not another Start action.
### Per-item results · 00 + 42; two successes, one partial, one failure
```text
Chrome · Personal  >  Personal Profile
Import results
Bookmarks     Added 128
History       Added 860
Extensions    Added 2 of 3 — one is incompatible  [View item]
Passwords     Added 0 — Chrome is locked  [Retry passwords]
[Done]
```
View item expands that row: `1 extension skipped: not supported by Dunton.` The host supplies its exact name/reason; never invent them. Retry passwords rechecks its recorded permission and destination, then retries only that failed item. No Retry all. Partial types expose per-item outcomes; retryable individual failures get their own action, incompatible items do not.
Keys: C, Tab → View item, then Retry passwords, then Done. Completing a row announces its outcome once without moving focus. Done restores the invoking Settings/Profile control, or the address field for entry from 00; results never auto-dismiss.
### Cancelled mid-run · 00 + 42
```text
Personal Profile
Import stopped
Bookmarks     Added 128 — kept
History       Added 200 of 860 — kept; 660 not imported
Passwords     Failed — Chrome is locked
Extensions    Not started
[Review remaining items]  [Done]
```
Stop requests may settle an in-flight item; keep `Stopping import… Completed items will stay.` until confirmed counts arrive. Review remaining items previews only uncompleted items, retaining the old receipt and never duplicating completed writes. Sensitive retries require renewed confirmation if target or source changed. Keys: Tab → Review remaining items; Tab → Done. No rollback implied by Stop.
### Nothing importable · 00 + 42
```text
Chrome · Personal
Nothing to import
Dunton could not find readable browser data here.
Nothing was added to Personal.
[Choose another source]  [Back to browsing]
```
For no recognized browser, first line becomes `No supported browser found.` No Retry or automatic loop. Keys: first Tab reaches Choose another source; Back to browsing restores the address field (or invoking Settings control).
### Difficult import · long names, destination disappears, source changes
```text
From Chrome · Personal — research and family administration
To Personal — university applications and travel
Import paused: destination Profile is unavailable.
128 bookmarks were added before it became unavailable.
[View results]  [Back to browsing]
```
Names wrap fully in preview/confirmation; no truncation or hover-only disambiguation. Never switch to another Profile. Resume requires restoring this exact destination and a fresh preview. A changed source produces `Source data changed. Review an updated preview.` with `[Review preview]`, not a silent broader import. Keys: first Tab reaches the named recovery action; Escape cannot retarget or erase results.

## View 01 — Default browser
Same addressed row, compressed into `chrome-band` while browsing; full deliberate version in `page` at Settings → Default browser. No panel, modal, extra status chip, or duplicate band. Current routing explanation must settle first; on that same first external-link visit, the offer replaces its idle explanatory row. An unresolved routing conflict suppresses the offer.
### Not yet offered / quiet · empty chrome-band
```text
FRAME: General · Personal    [address and ordinary controls]
```
No text, badge, setup debt, or empty reserved height. Keys remain browser-native. Import and first launch never trigger this offer.
### Offered · chrome-band, no focus capture
```text
Chrome is your default browser.  Make Dunton your default?
Links use saved choices; otherwise a preview window in General · Personal.
[Make it]  [Not now]  [Where links open]
```
This includes links from other apps and OS web links; a saved choice always displays its space and Profile in the preceding route explanation. The fallback Profile is current/last-active, never an inferred Project. Keys: B, Tab → Make it; Tab → Not now; Tab → Where links open. Escape in the band equals Not now. The latter link opens route rules without changing registration.
### Setting / OS confirmation pending · same band or Settings page row
```text
Default browser
Choose Dunton in the system dialog. Waiting for your choice.
```
Make it invokes the real OS dialog; Dunton never imitates it. The OS controls keys/focus until it returns; then focus returns to the replacement row. No repeat prompt, disabled progress button, or claim of success from launching a dialog.
### Set · band result; persistent page version in Settings
```text
Dunton is your default browser.
[Change back to Chrome]  [Done]
```
Only after OS verification. Change back invokes the supported OS reversal flow, never an unconditional local toggle. Done removes the band; Settings keeps reversal reachable. Keys: Tab → Change back to Chrome; Tab → Done. Rules remain unchanged.
### Declined · empty band; Settings remains an explicit option
```text
Default browser: Chrome
[Make Dunton the default]
```
This copy exists only on the deliberately opened Settings page. The browsing band is empty, including after a restart; no new nag after a system update. No penalty. Keys: Settings heading then Tab reaches Make Dunton the default.
### Reverted · page, after OS verification
```text
Chrome is your default browser again.
Your saved link choices are kept for when Dunton is the default.
[Done]
```
Links now delivered to Chrome do not pass through Dunton's default-browser rules. Keys: Tab → Done returns to the invoking Settings control. Never silently re-register.
### Unavailable / policy refusal · page or existing offered row
```text
Your organization controls the default browser.
Chrome remains your default browser.
[Done]
```
Unsupported platform: `Changing the default browser is unavailable on this system.` OS refusal: `The system did not change your default browser. Chrome is still the default.` These are distinct reason variants; each has the same Done action and no Retry loop or override advice. Keys: Tab → Done.
### Difficult handoff · OS dismissed / stale previous default
```text
Chrome is still your default browser. Nothing changed.
[Done]
```
Dismissed OS confirmation is a settled non-change, never a spinner forever. If a previous default is no longer available, reversal says `Chrome is no longer available. Choose a browser in System Settings.` with `[Open System Settings] [Done]`; only a verified result may say restored. Keys: Tab reaches the named action; no hidden default action.

## View 08 — Shape
All editable states use `page`, reached deliberately through Settings or the named Profile/Project control. Scope is a heading, never a Profile × Project matrix. No Apply button: each toggle/radio changes only the named scope immediately.
### Minimal browser / quiet · empty page slot over real browsing
```text
FRAME: General · Studio    [Project]    [address]    [security]
```
One separate, labelled Project button; no menu ambiguity inside the space label. Minimal still retains any actual Full access, remembered-consent, and active-access indicators supplied by the shell. Keys: browser-native, including Project button and access-revocation shortcut.
### Standard browser, AI off · empty page slot
```text
FRAME: General · Studio    [Projects]    [address]    [security]
```
Full chosen frame with ordinary Project navigation; no Threads/assistant badge, empty rail, or AI invitation. Interface level and AI switches are independent. Keys and tab positions stay stable after off features are removed; removed focused content returns to its nearest surviving parent.
### Profile Shape, all AI off · page
```text
Shape · Studio Profile
How much Dunton shows
(o) Just a browser  ( ) Browser and Projects
Answers  [Off]  A model replies when you ask.  [Show features]
Acts     [Off]  A model works on its own.     [Show features]
```
These are explicit settings, the ADR-0034 §6 exception to off-means-gone, not promotion in ordinary chrome. Keys: C, Tab → interface group; Tab → Answers; Tab → Answers details; Tab → Acts; Tab → Acts details. Switch accessible names include label/state/action; the two disclosures name their master. If refused receipts exist, a final plain `[View refused requests]` link opens the receipt below; absent otherwise, with no count badge.
### Profile Shape, Answers on / Acts off · page
```text
Shape · Studio Profile
( ) Just a browser  (o) Browser and Projects
Answers  [On]   A model replies when you ask.  [Show features]
Acts     [Off]  A model works on its own.      [Show features]
```
Same keyboard order; both lists collapsed. No consent is implied by On; the first actual use still requests its required permissions. Choosing Minimal here does not turn Answers off.
### Mixed Answers · page; expandable flat rows
```text
Shape · Studio Profile
Answers — Mixed: 2 of 4 features on  [On]  [Hide features]
Threads                 [On]   Conversations kept with this Project.
Reading help            [Off]  Answers about the page you choose.
Sweep                   [Off]  Suggests what to keep from chosen pages.
Provider conversations  [On]   Connects chats from your chosen provider.
Acts                    [Off]  A model works on its own. [Show features]
```
Interface row stays above. Each expanded description ends with its actual execution location: `On this Mac`, `At Anthropic`, or `No model selected`; provider conversations names its linked provider. These are alternative exact suffixes selected from actual configuration, never a vague promise that processing is local. Unconfigured features say `No model selected` even if their switch is on.
Keys: toggle then disclosure then four feature switches. Master remains a valid binary switch (`on`), described as mixed; never invalid `aria-checked=mixed` on a switch. Off gates all children, preserving individual choices. On restores that selection, not all four.
### Acts expanded · page; Answers stays collapsed
```text
Shape · Studio Profile
Answers  [On]  A model replies when you ask. [Show features]
Acts     [Off] A model works on its own.     [Hide features]
Project helper   [Off]  Keeps a Project organized. No model selected.
Browser runs     [Off]  Works in the browser. No model selected.
Scheduled runs   [Off]  Starts work at a time you set. No model selected.
Outside agents   [Off]  External agents request work through Dunton.
```
Charter labels Steward/Browser agent Runs map to plain display labels Project helper/Browser runs; core presently lacks the former. This fixture has all four saved child values off. If a child preference is set on, its row explicitly reads `Saved: on · Off because Acts is off`; it cannot enable the master. Outside agents adds `Model location depends on the external agent`; it never implies local execution. Interface remains above. Keys: same disclosure/switch order. One group open at a time, preserving the other group's settings.
### Project Shape under AI-on Profile / Threads off · page
```text
Shape · Halden onboarding redesign
Profile: Studio · Changes apply only to this Project.
How much Dunton shows: (o) Same as Studio ( ) Just a browser ( ) Browser and Projects
AI in this Project: (o) Same as Studio ( ) Off
Threads     Profile: on · This Project: off
( ) Same as Studio  (o) Off
```
This is the focused feature row; surrounding collapsed Answers/Acts and interface control use the same layout. Every Project AI row has only Same as Profile or Off; the row also states the effective value. Keys: Tab to radio group; arrows choose. The interface group separately offers either level and Same as Studio; AI limits do not constrain presentation.
### Project row locked by Profile · page
```text
Threads     Profile: off · This Project: off
Studio has Threads off. This Project cannot turn them on.
[Open Studio Shape]
```
No disabled On switch or clickable padlock. Existing Project Off override remains recorded. Open Studio Shape is a deliberate navigation to the allowed settings surface; it never turns on anything. Keys: Tab reaches that link; the static limit is read before it. Other eligible Project rows keep their inherit/off controls.
### Refused request receipt · page within Shape settings, opened deliberately
```text
Request refused · Halden onboarding redesign
Outside agents are off for Studio.
Caller: Codex CLI    Feature: Outside agents    Time: 14:32
No model request was started.
[Back to Shape]
```
A neutral receipt, no Enable button, upgrade pitch, or live activity feed. Do not expose it as an AI-off browsing offer. Keys: heading then Tab → Back to Shape. Caller, feature, time, and scope are actual recorded facts, never inferred.
### Difficult Shape change · active work / long names / unreadable settings
```text
Shape · Halden onboarding redesign — accessibility and account recovery
Acts off for this Project. New requests blocked. Stopping 1 run.
FRAME: Full access · Halden onboarding redesign    [End access]
```
Off needs no confirmation. The shell keeps access/safety facts until the host confirms they ended; Minimal cannot hide them. Completion replaces the sentence with `Acts off for this Project. 1 run stopped.` Undo inside Shape permits future work but cannot restart this run. Keys: original switch retains focus; the shell revoke shortcut remains available.
If settings cannot be read, replace AI rows with `Your saved choices are unavailable. Model features are off until they can be read.` and `[Try reading again]`. No fallback On values. A rejected write restores the last confirmed value and names it: `Could not turn Acts off. Acts is still on.` Show blocked/stopped copy only after its corresponding enforcement acknowledgment. Scope never silently widens.

## 3. Moments of need and Reach
Current `core/settings.js` names none of 00/01/08/42 as owners. These views still expose the shared rows below; ownership and replay entries must be connected after freeze. Default-browser registration is explicitly **not** a setting in synthesis §2b; import is an operation. Neither receives a fabricated setting ID.
Paths start in the stated moment. `C, Tab` enters the first control; subsequent stops follow the row order shown above. Pointer counts include opening a disclosure but not merely reading. Settings and Command-K must find every existing `need` phrase, without a hidden command silently changing anything. Human Cold find is pending; these are declared paths, not Reach scores.

| Row | Moment and effective scope | Pointer path to editable control | Keyboard path |
| --- | --- | --- | --- |
| `frame` | 00 Frame; `Tab strip · Browser default` | Chosen frame radio (1); click commits | C, Tab, arrows, Space; Undo via shell |
| `shape.level` | 00 first choice; later 08 `Studio Profile` or named Project | Shape radio (1); first run commits at Choose frame (2) | C, Tab, arrows; first run Tab, Enter |
| `ai.answers` | 08 person seeks `turn on answers` / `no chat here`; current Profile value visible | Answers switch (1), in Shape only | C, Tab to interface, Tab to Answers, Space |
| `ai.acts` | 08 `nothing runs on its own`; effective value + named Profile | Acts switch (1), in Shape only | C, Tab, Tab, Tab, Tab, Space (both groups collapsed) |
| `ai.project` | Project Home/Letter `keep AI out`; Project menu names Project and inherited Profile | Project menu → `AI in this Project` → Off (3; editable group after 2) | Focus Project menu, Enter, select named row, Enter, arrows to Off, Space |
| `ai.feature.threads` | 08 `turn off Threads`; local chat menu links same scoped setting | Answers features → Threads switch (2); contextual menu → named Off (2) | C, Tab, Tab, Tab, Enter, Tab, Space |
| `ai.feature.lens` | 08 Reading help; unwanted answers while reading | Answers features → Reading help (2); reading menu → named Off (2) | Same as Threads, two Tabs after disclosure, Space |
| `ai.feature.sweep` | 08 Sweep; unwanted suggestions to keep pages | Answers features → Sweep (2); Sweep menu → named Off (2) | Same, three Tabs after disclosure, Space |
| `ai.feature.provider` | 08 Provider conversations; keep chat as ordinary website | Answers features → Provider conversations (2); chat menu → named Off (2) | Same, four Tabs after disclosure, Space |
| `ai.feature.runs` | 08 Browser runs; before granting work in browser | Acts features → Browser runs (2); run sheet menu → named Off (2) | C to Acts disclosure (stop 5), Enter, Tab to Project helper, Tab, Space |
| `ai.feature.scheduled` | 08 Scheduled runs; unwanted scheduled work | Acts features → Scheduled runs (2); schedule menu → named Off (2) | Same, three Tabs after disclosure, Space |
| `ai.feature.outside` | 08 Outside agents; refused caller or unwanted external work | Acts features → Outside agents (2); receipt → Back to Shape, then group | Same, four Tabs after disclosure, Space; entry remains stop 5 |

Contextual Off actions explicitly say `for this Project` or `for Studio`; they never change both. They belong to the corresponding view owners and are integration agreements, not extra surfaces this cluster draws. When a feature is off, its contextual entry disappears; turning on is found only in Shape. Masters/feature rows expose their current source; Project rows show Profile value and Project override together.
Fallback for every row: Command-comma → type any inventory need phrase → choose result; Command-K → same phrase → opens the matching Shape row with correct scope. Accessible control names include the visible feature label and the need action, e.g. `Threads — turn off Threads`; do not rely on a tooltip. All AI-on paths end in a direct Settings gesture, target Reach 55 under the special rule. Normal primary moments target 80, every other moment 60, with Cold-find acceptance still required.
Supporting moments: `text.size` stays reachable via Browser menu → Bigger browser text, and Command-K → `bigger browser text`; `frame.profile`/`frame.space` remain in the named Profile/space menus with inheritance shown. `newView` remains in 03; `links.external` and `routes` remain in 22/24 via Where links open. Arrival never repeats these controls as a second setup page.
Import entry has both Settings search and palette phrases `import bookmarks`, `bring my passwords`, `import from Chrome`, each opening source selection. Default-browser entry has `default browser`, `open links in Dunton`, `change back to Chrome`, each opening the OS-status row. They are searchable actions, not local preference toggles.

## 4. Four frames and small windows
| Frame | Adaptation, including 960 × 700 |
| --- | --- |
| Sidebar only | Column uses remaining width; four 128–144 px Frame pictures still fit. Never add another sidebar or duplicate Project navigation. |
| Vertical tabs | Same column; 40 tabs remain entirely the frame's concern. Active-access indication remains in the frame, not the settings header. |
| Tab strip | Default first paint; column stays left aligned within a centered max-width area. Band lies below existing chrome. |
| One row | Same document and tab order; no address field is reproduced inside arrival. Band uses the extra vertical room without growing. |
At 960 × 700, page content has one vertical scroll; action rows follow content, never cover the last result. Six import choices fit without reducing type. Long names wrap; source and destination become two lines. The band wraps naturally, including extra lines for long names, with no horizontal scroll. At large text/200% zoom, Frame choices may become 2 × 2 while retaining one four-option decision. At 1024 × 640 large-text review, actions may scroll into view naturally; focus scroll is unobscured.

## 5. Heft forecast — estimates, never ledger evidence
Use synthesis v1 formula. Forecast raw tuple is `(ink territory, grouped controls, words, largest choice set)`; extra hues, small text, nesting cost and signals are zero for these page forms. Counts include all visible copy conservatively; no exemption for invented fixture text. Raw values must be replaced by real DOM measurements after build.
| View / checkpoint | Raw rest → busiest | Surface estimate | Assembled window forecast, default / heaviest | Largest cost |
| --- | --- | --- | --- | --- |
| 00 first Shape → sensitive selection + one confirmation | (.24, 7, 36, 3) → (.38, 9, 140, 6) | 2.3 → 31.0 page; busiest amber ≤40 | 13 / 19 at first paint; 35 / 43 busy | Explicit import meaning and destinations |
| 01 suppressed → offered / detailed OS result | Empty → band about .12 window, 3 controls, 38 words, 2 choices | 0 → about 6–10 band proxy; Settings page ≤12 | 10 / 12 rest; 19 / 27 busy | Consequence of becoming default |
| 08 browsing → mixed master + active safety state | Empty → (.34, 12, 130, 4) | 0 → 26.8 page, amber ≤40 | 10 / 12 rest; 30 / 39 busy | Descriptions and effective scope |
| 42 source choice → sensitive selection + one confirmation | (.25, 5, 30, 3) → (.38, 9, 140, 6) | 2.9 → 31.0 page, amber ≤40 | 14 / 20 rest; 35 / 43 busy | Six types, sensitivity, long destination names |
The 140-word planning ceiling includes long unexempted source/destination names, all six type descriptions, the selection summary, and one expanded confirmation. Preview/results have fewer decisions; measure their longest error expansions separately rather than treating six informational rows as six choices.
Frame-at-rest target ≤12 and assembled rest ≤ each measured replica +5 in every frame; task window green ≤32, amber ≤45. Page green ≤25. The normal bookmarks-only import and collapsed Shape must stay green; amber is reserved for deliberate sensitive/exception detail. Window forecasts are independent estimates, never sums of page + frame scores. Heaviest means Standard, Answers + Acts on, Vertical tabs, 960 × 700; all frames, themes, densities still require measurement.
There is no published chrome-band threshold in the supplied table: the 01 estimate uses overlay thresholds conservatively pending core calibration, not a claimed pass. No dialogs/overlays/panels authored here. Required safety indicators can add cost; remove optional copy or duplicated controls before safety facts. Felt Heft can refuse an apparently green formula result.

## 6. Refusal risks, cuts, and handoff
- **Question stacking:** first run is exactly two pages, one pre-answered choice per page; optional import is one line and a deliberate detour, never a third onboarding question. No New View/default asks here. Cut optional welcome wording before adding another action.
- **Wrong scope:** a reader may think imported data belongs only to General or Shape affects every Profile. Test destination/scope expectation before action. Keep the all-spaces sentence and named Profile; cut decorative frame pictures before scope copy.
- **Sensitive consent:** a checkbox may be mistaken for permission to copy secrets immediately. Its row must stay unchecked until its own Add action, followed by the batch preview. If this still fails, replace the sensitive checkbox with an explicit `Review passwords` action; never collapse four approvals into one.
- **Hover moves the browser:** preview can disorient older users. Keep focus/tab positions stable; Escape restores the committed frame after hover. Keyboard uses native reversible selection. First cut is hover preview (retain pictures and explicit selection), never reduce type or narrow targets.
- **AI off / refusal / missing switch:** ADR-0034 permits Shape settings and first-run choices while off; API/gone wording needs those precise exceptions. Refused receipts live inside settings. Core lacks Project helper/Steward although charter requires four Acts features; add the row before building this state. Do not simulate a working toggle with an invented ID.
- **OS certainty / import certainty:** OS and Browser Core supply confirmations, dispositions, supported source lists, and exact per-item failures. This prototype cannot prove real registration or import. Source examples and the 40-Profile/long-name fixtures need core data; no claims about unimplemented browser capabilities.
- **Cold-find refusal tests:** Chrome newcomer types an address before answering; Arc user uses Command-K to find frame/Shape; 65-year-old imports only bookmarks at 1024 × 640 with larger text; screen-reader user hears destination, confirms cookies only, cancels, and identifies exactly what stayed. Any wrong first action, wrong scope expectation, needed hint, or confidence below 4 refuses that moment. No human validation has run.
- **Integrator requests held here:** arrival settings ownership/paths; missing Acts feature; AI-off exceptions; band budget; shell F6 landmarks/platform keys; reversible frame preview retaining focus; import and OS operation fixtures. No API edits or workaround code before freeze.
- **Write boundary:** only this notes file changed. TRACKER and core/REQUESTS are intentionally untouched under the explicit one-file instruction. Tracker handoff: Arrival Astra g design notes ready; API integration and measured/felt/Cold-find evidence pending.
