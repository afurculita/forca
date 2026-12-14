# Browser basics · Astra · g
Design only, 2026-10-28. Views 04, 05, 60, 61, 62, 63, 70. API not assumed frozen.

## Mechanism
**Open the row where the question arose.** Each surface has one plain scope line, familiar content rows, and a specifically named action beside the affected thing. Activating that action opens a flat editing row immediately below it; closing it returns focus to its trigger. One editing row is open at a time, with drafts retained when another opens. This carries from site permissions to extension access, history filters, download attachment, bookmark capture, direct search and reader appearance. It beats an always-present filter bar or a generic settings drawer because the subject, effective value and consequence stay together. Repeated Profile/Project badges disappear; real exceptions stay as words. Conventional browser prompts retain their native behavior and use the same subject/scope/action order.

## Shared grammar and constraints
- Wireframes below: `|` is alignment, not a painted border; `[words]` is a control; `{field}` is editable. State names, slots and key instructions are annotations, never UI. Each state inherits its view's scope header unless it replaces the whole surface.
- `K` means Tab/Shift-Tab through the displayed controls in reading order; Enter activates links/buttons; Space toggles; arrows operate native menus/radios. Escape closes the current edit/menu and returns focus to its opener. It never deletes, grants, or submits. No new global key.
- Page headings receive programmatic focus on navigation. A first focusable “Skip to results” bypasses search/options. Lists use semantic rows and normal links, not an invented grid; lengthy lists are scrollable, with a “Back to search” link at each date/folder boundary. No automatic focus movement on updates.
- Actions and editing rows are visible without hover. Full names wrap when consequential; ordinary list titles can use two lines, with a labelled “Details” action exposing the complete title and URL. Origins, Profile names and destination names never ellipsize in a confirmation. No tooltip-only facts.
- Opaque warm Cream/Paper/Ink, Plex Sans 15px UI, 13px metadata, 18px reading text; Bricolage for headings only. 36px minimum targets, 44px comfortable rows; 2px visible focus. One magenta action/focus family, no decorative hues, card stacks, stripes, dots, animated signals, gradients or Instrument fonts. Error severity is also a word.
- The frame owns tabs, address, identity, toast and active-access indication. These sketches refer to existing frame controls; they do not redraw them. A scope line labels a data surface, not a second identity plate. Detached decisions repeat the Profile because the consequence must be independently intelligible.
- Minimal retains ordinary controls, explicit capture and one Project entry. With Answers/Acts off, remove model actions, suggestions, generated summaries, Run-launch entries and assistant wording entirely. Local reading, keyword search and native bookmarks still work. No invitation to turn a feature on.
- With an already-active browser permission, the shell's required access indication and Revoke remain, including during shutdown. Never hide authority to reduce Heft. Run-only test states require their feature on; ordinary download states do not acquire Run wording when it is off.
- Standard keys remain: address ⌘L, bookmark ⌘D, back/forward ⌘[/⌘], reload ⌘R, hard reload ⌘⇧R, new window ⌘N, tabs ⌘1–9, reopen ⌘⇧T, Undo ⌘Z. New Project ⌥⌘N; Projects ⌃1–6; revoke ⌥⌘.; pane focus ⌃⌥←/→; switcher ⌥Tab. Platform-native History/Downloads menu accelerators are displayed by the host. No Ctrl-Tab interception.
- No automatic capture, query retention, Profile aggregation, model use or routing from historical attribution. Captures name a Project and receive a Runtime receipt; Profile/space/window facts remain browser-local. Ordinary browsing works without Runtime; capture and Lens authorization do not pretend to work without it.
## 04 · Ordinary browsing
Rest is a web page with no additional surface. Site settings is the existing button before the address; “Downloads”, “History”, “Extensions” and “Read with Dunton” remain findable in the browser menu. K applies to every fragment.
```text
QUIET / NAVIGATION · page; keys: native navigation keys, Escape stops loading
| [Back] [Forward] [Stop] {figma.com/design/k2Pq/Onboarding-v3}
| Onboarding v3 · Flows                         (the web page)
LOADED / REDIRECT / TRAVERSAL · page; keys: reload, back/forward; hold Back opens history
| [Back] [Forward] [Reload] {final destination URL}
BLOCKED POP-UP · overlay from native pop-up indicator; keys: K; default focus Close
| Pop-up blocked from figma.com · Studio Profile
| figma.com/auth [Open pop-up] [Keep blocked]
POP-UP ROUTE UNRESOLVED · dialog; keys: K; Escape keeps it blocked
| Open this pop-up in [General - Studio Profile v]
| [Open in General - Studio Profile] [Cancel]
DOWNLOAD IN PROGRESS / COMPLETE · overlay; keys: K; opens 61 on filename
| Downloads · Studio Profile · Destination: Downloads
| Halden KYC requirements v2.pdf | 1.2 of 2.4 MB [Cancel]
| When complete: 2.4 MB · Complete [Open file] [Show in folder]
PERMISSION PROMPT · overlay; keys: K; initial focus Block, never Allow
| figma.com wants to use your microphone · Studio Profile
| [Block] [Allow]       Applies to figma.com in Studio Profile.
DENIED / BROKEN PAGE · overlay from Site settings; keys: site paths in Moments below
| figma.com · Studio Profile
| Blocking on this site [On] · Studio default
| Microphone for this site [Ask] [Allow] [Block] · Set for this site
HISTORY · page; keys: K; focus Search history
| History · Studio Profile | {Search history} [Filter history]
| Today | 10:42 [Pricing · Persona] [Details]
NETWORK ERROR · page; keys: K; initial focus heading
| You're offline. Check your connection, then try again. [Try again]
DNS ERROR · page; keys: K; ⌘L edits address without a special recovery flow
| We couldn't find figma.com. Check the address. [Try again]
CERTIFICATE ERROR · page; keys: K; initial focus Go back
| Your connection to figma.com isn't private. [Go back] [Details]
| Details: The site's certificate has expired. No custom bypass.
CRASHED TAB · page in original Window; keys: K; Enter on Reload tab
| This tab stopped working. [Reload tab]
| Halden onboarding - Studio Profile
SESSION RESTORE · chrome-band; keys: K; restoration is host-owned, not a new tab list
| 13 tabs restored in 3 windows. [Review restore] [Undo restore]
RESTORE PROFILE MISSING · page in its original window; keys: K
| Personal Profile is unavailable. These tabs haven't moved. [Try again]
RUNTIME UNAVAILABLE · page; keys: all native keys still work
| Onboarding v3 · Flows                         (same ordinary page)
DIFFICULT / 40 TABS + ACTIVE ACCESS · page; keys: native tab search; ⌥⌘. revokes
| [shell's tab overflow] {address} [shell's access status and Revoke]
```
Pop-ups/redirects resolve before opening; a Profile-only event uses that Profile's General space or asks. No credential or tab is moved into this Window. The download fragment contains one actual state at a time. Permission decisions use native lifetime semantics, not an invented persistent grant. Restore preserves each window's space; unavailable windows cannot borrow another Profile. Runtime loss adds no ordinary-browsing warning.
## 05 · Extensions
Page header: “Extensions · Studio Profile”. The list is one Profile's list. Details is a flat expansion; permission summaries never claim less access than the manifest. Eight installed items scroll naturally; show about five at 960, with no dashboard counts or space badges per item.
```text
NONE INSTALLED / QUIET · page; keys: K
| Extensions · Studio Profile | No extensions installed. [Find extensions]
INSTALLED LIST · page; keys: K; extension title opens Details, not an external site
| Extensions · Studio Profile [Find extensions] [Profile scope]
| 1Password | On | Reads pages you allow [Details]
| uBlock Origin | On | Reads and changes websites [Details]
ENABLE / DISABLE · page, Details row; keys: K; Space toggles; announcement names Profile
| [Enable 1Password: On] · Studio Profile | Failure: Couldn't disable. Still on. [Try again]
SEVERAL SPACES, ONE PROFILE · page, open Profile scope row; keys: K
| General, Halden onboarding and Async runtime share Studio Profile's extensions and data. [Close]
SPACE UNDER ANOTHER PROFILE · page in another Window; keys: K; focus its heading
| Extensions · Personal Profile | 1Password | Off | Separate installation [Details]
INSTALL REVIEW · dialog; keys: K; initial focus Cancel
| Install 1Password in Studio Profile?
| Can read and change pages you allow. [All permissions] [Cancel] [Install]
INSTALL PENDING · page, same row; keys: K; status announced once
| 1Password | Installing in Studio Profile [Cancel installation]
INSTALLED · page, same row; keys: K; no automatic toolbar pin
| 1Password | Installed in Studio Profile [Site access] [Done]
REJECTED · page, same row; keys: K
| 1Password wasn't installed: package signature couldn't be verified. [Try again] [Close]
PER-SITE RESTRICTION · page, Site access row; keys: arrows choose, Space changes
| 1Password · Studio Profile | Site access: Only when clicked
| [Only when clicked] [On specific sites] [On all sites]
| Specific sites expands: {https://figma.com} [Add site]; row says Only figma.com.
COMPATIBILITY DISABLED · page, Details row; keys: K
| Example extension | Disabled: incompatible with this Dunton version. [Check for update] [Remove]
MIGRATION REVIEW · dialog; keys: K; Cancel focused; nothing selected by default
| Import extensions into Studio Profile? [ ] Include extensions
| Review their permissions before installing. [Cancel] [Review extensions]
MIGRATED PER ITEM · page; keys: K; permission review precedes each installation
| Import results · Studio Profile | 1Password · Installed | Example extension · Incompatible [Details]
FIRST-PARTY COMPONENTS · page, separate text section; keys: K
| Built into Dunton | Local Project connection | Browser component [Details]
REMOVAL / DIFFICULT LONG NAME · dialog; keys: K; Cancel focused
| Remove “Research citation manager for academic libraries” from Studio Profile?
| Extension data will be removed. Reinstall to use it again. [Cancel] [Remove]
MANAGED / FAILURE TO CHANGE · page, open Site access row; keys: K
| Halden Secure Access · Halden (client) Profile | Site access managed by Halden Bank IT. [Policy details]
```
“Open Personal extensions” is a Profile-menu action that opens/focuses the Personal Window, never an aggregate switch in this list. Another explicit install in Personal names Personal again; no data copy. Compatibility notices are signed data, never executable code. First-party details state their privileges; no misleading third-party enable switch. “Example extension” is a fixture request, not an assertion about a real extension's compatibility.
## 60 · History
Header: “History · Studio Profile”; subordinate line: “Only this Profile's history.” Search is always visible; “Filter history” opens one edit row. No standing filter bar. Date groups remain chronological. Each entry's plain second line records its actual space or “No Project recorded”; it never infers one.
```text
UNATTRIBUTED / QUIET · page; keys: K; focus Search history
| History · Studio Profile | {Search history} [Filter history] [History settings]
| Today | 10:42 [Pricing · Persona] | No Project recorded [Details]
ATTRIBUTED · page; keys: K; title opens through current routing
| Today | 10:42 [Onboarding v3 · Flows] [Details]
| Opened in Halden onboarding - Studio Profile
SAME-PROFILE SPACE FILTER · page, Filter history row; keys: K, native select arrows
| Studio Profile | Space [Halden onboarding - Studio Profile v] [Apply] [Cancel]
| Spaces share this Profile's history; this narrows the list.
PROJECT FILTER / MANY PROFILES · page; keys: K; remove filter returns to same search
| History · Studio Profile | Project: Halden onboarding redesign [Remove filter]
| Results from Studio Profile only. [Choose a different filter]
KEPT FROM HISTORY · page, Details then Capture row; keys: K; Enter chooses explicit target
| Pricing · Persona | Source: https://withpersona.com/pricing
| Project [Halden onboarding redesign v] [Capture to Project] [Cancel]
CAPTURE RECEIPT / DEFAULT CAPTURE NONE · page, same row; keys: K
| Captured to Halden onboarding redesign. [Open Resource]
GLANCE HISTORY · page, History settings row; keys: K
| Record visits in Glances [On] · Studio Profile · Window and inline previews [Close]
TEMPORARY PROFILE UNAVAILABLE · page; keys: K; query retained locally, entries concealed
| Studio Profile is unavailable. Its history can't be shown. [Try again]
RETENTION · page, History settings row; keys: K
| Keep history [90 days v] · Studio Profile [Review change]
| This would remove visits older than 90 days. [Cancel] [Remove older visits]
DELETION · dialog; keys: K; Cancel focused; no fictional Undo after permanent deletion
| Delete 3 visits from Studio Profile history?
| Their recorded spaces will also be removed. [Cancel] [Delete visits]
PROFILE DELETION HANDOFF · dialog owned by 43; keys: K; Cancel focused
| Delete Studio Profile? Its history and recorded spaces will be removed.
| Captured Project Resources remain. [Cancel] [Review Profile deletion]
EMPTY / SEARCH FAILURE · page; keys: K; focus remains in search
| No history matches “document verification”. [Clear search]
| Read failure instead: History couldn't be read. [Try again]
DIFFICULT / LONG PROJECT + WEEK OF HISTORY · page; keys: K; date headings navigable by SR
| Project: Halden onboarding redesign for remote document verification
| Studio Profile only [Remove filter] | Tuesday 20 October | matching entries
```
Retention changes preview destructive scope before applying; permanent deletion does not promise Undo. Deleting a Profile destroys its history and attribution, including any history-derived local explanation. Capture failure stays in the Capture row: “Couldn't capture. Your history is unchanged. [Try again]”; history is never given to an assistant or used as a routing signal.
## 61 · Downloads
Header: “Downloads · Studio Profile”; one line: “Shared by this Profile's spaces.” Each file shows origin, size, state and recorded source space as text. Completed rows primarily Open file; “File actions” expands the other operations. Completion never opens, indexes or attaches a file.
```text
IN PROGRESS · overlay from Downloads; keys: K; cancel removes partial file, close is not cancel
| Downloads · Studio Profile · Folder: Downloads
| Halden KYC requirements v2.pdf | drive.google.com | 1.2 of 2.4 MB [Cancel]
| From Halden onboarding - Studio Profile
COMPLETE, UNATTACHED / QUIET · page; keys: K
| [Halden KYC requirements v2.pdf] | 2.4 MB · Complete [File actions]
| drive.google.com · From Halden onboarding - Studio Profile
PROFILE-SCOPED LIST · page; keys: K
| Downloads · Studio Profile | {Search downloads} [Download settings]
| onfido-pricing-2026.pdf | 880 KB · Complete | onfido.com | No space recorded
ATTACH REVIEW · page, File actions row; keys: K; initial choice is explicit Project
| Attach Halden KYC requirements v2.pdf to [Halden onboarding redesign v]
| Creates a Project Resource. [Attach to Project] [Cancel]
ATTACHED · page, same row after Runtime receipt; keys: K
| Attached to Halden onboarding redesign. [Open Resource]
| Source: drive.google.com · 2.4 MB · Captured 27 October, 10:42
LOCAL CAPTURE-SPACE HINT · page, attached row; keys: K
| Open in capture space: Halden onboarding - Studio Profile [Open in capture space]
REOPEN WITH / WITHOUT HINT · page, File actions row; keys: K
| With hint: [Open in capture space: Halden onboarding - Studio Profile]
| Without hint: Open Resource in [General - Studio Profile v] [Open Resource]
CAPTURE SPACE TEMPORARILY UNAVAILABLE · page, same row; keys: K
| Attached to Halden onboarding redesign. Capture space is unavailable.
| [Open Resource in another space]   No capture-space button or substituted hint.
PROFILE DELETION · dialog handed to 43; keys: K; Cancel focused
| Delete Studio Profile? Download records and capture-space shortcuts will be removed.
| Attached Project Resources remain. [Cancel] [Review files and deletion]
RUN-INITIATED / ACTIVE ACCESS · page; keys: K; shell Revoke or ⌥⌘.
| onfido-pricing-2026.pdf | onfido.com | 440 of 880 KB [Cancel]
| Downloaded by Run r-412; access ends 15:35. [View action log]
| From Halden onboarding - Studio Profile · Not attached to a Project
FAILED · page, same row; keys: K
| Halden KYC requirements v2.pdf | Connection lost; partial file removed. [Retry] [Dismiss]
CANCELLED / PARTIAL CLEANUP FAILED · page; keys: K
| Download cancelled. Partial file removed. [Retry]
| Cleanup failure instead: Partial file couldn't be removed. [Show partial file] [Retry removal]
DANGEROUS FILE · page, same row; keys: K; safe action first
| setup.exe | downloads.example.org | 18 MB · Blocked: potentially harmful file
| [Delete file] [Review warning]
ATTACH FAILURE / FILE MISSING · page, same row; keys: K
| Couldn't attach. The file is still in Downloads. [Try again]
| Missing file instead: File moved or deleted. [Download again] [Remove from list]
DIFFICULT / LONG FILE + RUN + WARNING · page, one expanded row; keys: K
| Halden onboarding research synthesis - September interviews - reviewed version.pdf
| drive.google.com | 2.4 MB | Blocked: couldn't check this file [Review warning]
| Run r-412; access ended 15:35. [View action log] | Halden onboarding - Studio Profile
```
File actions also offers “Show in folder”, “Remove from list” and separately “Delete file…” with the exact filename in confirmation. Deleting records does not silently delete disk files. Profile deletion uses 43's explicit keep/delete-files choice; records and local capture hints disappear atomically, attached Resources survive. Resource opening from an existing View inherits that View; resume chooses one space first. A hint is a separate explicit destination, never a default route, export field or Runtime input. Run download fixtures must explicitly authorize downloading; DN's current read/fill lease is not such evidence.
## 62 · Your bookmarks
**Panel in the rail's Profile region, never a full-page Library and never a Project panel.** Neutral paper, star glyph and “Your bookmarks · Studio Profile” remain together even beside a coloured Project. In frames without an open rail, its Profile anchor opens the same panel at the page edge. Collections filter within the current native folder; they never form a second tree. K applies throughout.
```text
PLACEMENT / BROWSE / QUIET · panel; keys: K; Escape closes panel to Profile anchor
| Your bookmarks · Studio Profile [Close]
| {Search your bookmarks} | Research > Competitors [Folder actions]
| [Pricing · Persona] [Details]
EMPTY · panel; keys: K; ⌘D still bookmarks the active page
| Your bookmarks · Studio Profile | Bookmarks stay here, separate from Projects. Use Cmd+D to bookmark.
FIRST BOOKMARK · overlay from star; keys: K; save already completed synchronously
| Bookmarked in [Research > Competitors v] - saved to your profile.
| Search inside bookmarked pages? [Keep off] [Search page text]
| Stays local - never shared with Projects or assistants.
SAVE CONFIRMED · frame-owned toast + optional star overlay; keys: ⌘D opens edit again
| Bookmarked in Research > Competitors - saved to your profile. [Undo]
| Optional edit: [Add note] [Add to Collection] [Read later] [Capture to Project]
ALREADY BOOKMARKED · overlay; keys: K
| Already bookmarked in Research > Competitors. [Add to Collection]
| [Save another copy to folder...] [Done]
SEARCH · panel; keys: K; focus stays in search, result count announced once
| Your bookmarks · Studio Profile | {verification}
| [Document verification · Onfido] | Matches title [Details]
| Other match reasons: Matches URL / folder / note / Collection / capture / date / page text.
CAPTURE CROSSING · panel, neutral source row above separate Project destination; keys: K
| From your profile: Pricing · Persona | https://withpersona.com/pricing
| To Project [Halden onboarding redesign v] [Capture to Project] [Cancel]
CAPTURE RECEIPT / CAPTURED MARKER · panel; keys: K
| Captured to Halden onboarding redesign - visible to this Project and its assistant.
| Also captured in Halden onboarding redesign ✓ [Open Resource]
CAPTURE FAILURE · panel, same row; keys: K
| Couldn't capture. Your bookmark is unchanged. [Try again] [Cancel]
CONTEXTUAL RESURFACING, OPT-IN · panel anchored to Profile, not Project; keys: K
| Your bookmarks · Studio Profile | [Pricing · Persona] [Capture to Project] [Dismiss]
| Same site as this page; saved in Research > Competitors. Not shared with Projects.
HYGIENE · panel, Folder actions > Review bookmarks; keys: K; ignore has no penalty
| Pricing · Persona | Link unavailable when last checked [Review link]
| Another copy in Research [Compare copies] | Unread since May [Mark read]
SIDECAR REPAIR · panel, Details row; keys: K
| Bookmark saved. Its note couldn't be saved. [Retry note] [Open bookmark]
TRASH / NATIVE DELETE · panel; keys: K; Undo restores original native item/location
| Bookmark removed. Its note is in Trash. [Undo]
| Trash: Pricing · Persona [Restore] [Delete everywhere...]
DELETE EVERYWHERE · dialog; keys: K; Cancel focused
| Delete this bookmark and all saved details permanently?
| Existing Project captures remain. [Cancel] [Delete bookmark and details]
EXPORT · panel, Folder actions > Export; keys: K; field report scrolls in reading order
| Export your bookmarks · Studio Profile [Export bookmarks.html] [Include archive: Off]
| HTML: Title, URL, folder, order - exact. Date - transformed. Notes, Collections - omitted.
| Archive unavailable: Notes and Collections won't be exported. [Back to bookmarks]
INDEX OFF / NO SEMANTIC SEARCH · panel, search settings row; keys: K
| Search page text [Off] · Studio Profile. Index deleted; titles and notes still searchable. [Close]
PRIVATE / SENSITIVE URL · overlay; keys: K; no persistent save on arrival
| Bookmarks from a private window need a destination Profile. [Choose Profile] [Cancel]
| Sensitive address instead: This address contains private information. [Cancel]
DIFFICULT / LONG FOLDER / 40 MATCHES · panel; keys: K; no tiny condensed text
| Research > Client onboarding > Remote identity verification [Change folder]
| 40 matches | [Mobile onboarding: remote identity verification requirements] [Details]
```
First-bookmark indexing is once per Profile, off until chosen; native save never waits. With no existing folders, the first-save row is `| Bookmarked in [Dunton > Inbox v] - saved to your profile.` Existing folders remain untouched. Folder actions opens `| Collection [All v] [Apply] [Cancel]`; afterward only the applied Collection name and Remove remain. Search options is beside the focused search field and opens its flat settings row. With AI off the indexing line becomes “Stays local - never shared with Projects” and capture receipt “Captured to Halden onboarding redesign - visible in this Project.” Semantic/model-dependent recall disappears entirely. Plain keyword indexing remains behind its local opt-in; without it, search never fetches content. Resurfacing is absent unless explicitly opted into and permitted; plain site matching never queries Project context.
Captured marker is text, not a coloured badge. Crossing uses two separated headings and a short movement of the selected title into the Project receipt; reduced motion shows both settled rows immediately. No nested cards. Only the Profile side retains the bookmark/capture association; Project search and Project models never enumerate bookmarks. “Delete everywhere” means bookmark plus sidecar here, never an implicit deletion of Project Resources.
Export review expands a flat field table before download: every native and sidecar field receives exact/transformed/omitted for each artifact. HTML dates state their actual conversion; native node IDs are omitted. If a lossless archive is available, its manifest covers notes, Collections, reading/capture/repair state and every remaining field; never claim losslessness without that complete manifest. The three sample lines above summarize, not replace, that report. No fake download/toast-only success.
## 63 · Direct search
Known resolution is a compact, flat omnibox completion, not a persistent search toolbar. Reading order: service, hostname, unchanged query, source, resulting URL. The following proposed “Built in” wording conveys core provenance without jargon. Bangs choose URLs only; destination space is explained separately after normal routing.
```text
QUIET / URL WINS · page; keys: ⌘L, Enter navigates normally
| {https://example.org/!wiki} -> ordinary navigation; no bang row
KNOWN BANG · overlay under address; keys: Enter navigates immediately; Tab reaches actions
| Wikipedia · en.wikipedia.org | octopus | Built in
| https://en.wikipedia.org/w/index.php?search=octopus
| [Pin] [Disable] [Search normally instead] [My Bangs]
| [Search with Google v] · Studio Profile
FIRST CUSTOM / UNFAMILIAR USE · overlay, same row; keys: Enter, no second confirmation
| Wikipedia · en.wikipedia.org | octopus | Custom
| https://en.wikipedia.org/w/index.php?search=octopus
| Your search goes directly to en.wikipedia.org. [Pin] [Disable] [Search normally instead]
UNKNOWN / AMBIGUOUS / MALFORMED · overlay; keys: Enter searches full input with default engine
| No exact match for !w. Search Google for “!w octopus”.
| [Search with Google v] · Studio Profile [My Bangs]
LITERAL ESCAPE · overlay; keys: Enter searches literal !wiki octopus
| Search Google for “!wiki octopus”. Bang not applied.
| [Search with Google v] · Studio Profile
MY BANGS / EMPTY · overlay replacing completion; keys: K; Escape restores exact input
| My Bangs · Studio Profile | No saved routes. These belong to your Profile. [Add route]
MY BANGS / POPULATED · overlay; keys: K
| My Bangs · Studio Profile | Sorted by your pins [Change order]
| !wiki | en.wikipedia.org | Pinned [Edit] | !docs | docs.example.org | Disabled [Edit]
CREATE CUSTOM ROUTE · overlay, same edit row; keys: K; validate on Save, preserve entered text
| My Bangs · Studio Profile | Shortcut {!docs}
| Template {https://docs.example.org/search?q={query}} | Final host: docs.example.org
| [Save route] [Cancel]
REJECTED TEMPLATE · overlay, same row; keys: focus offending field, K
| Use HTTPS / Include {query} exactly once / Remove the username and password.
| [Save route] [Cancel]
BROKEN SAVED ROUTE · overlay; keys: Enter uses default search; Tab to Repair
| !docs can't open: its saved address is invalid. [Repair route]
| Search Google for “transaction isolation”. [Search normally instead]
!as COMPOSITION / UNKNOWN NAME · overlay; keys: Enter after known routing; unknown asks
| Wikipedia · en.wikipedia.org | octopus | Built in
| After routing: Open as Research · Studio Profile.
| Unknown: No saved sign-in named “Research” here. [Choose saved sign-in] [Continue without it]
TWO-LINE EXPLANATION AFTER NAVIGATION · overlay from existing Why? entry; keys: K
| Search destination: en.wikipedia.org/w/index.php?search=octopus, from !wiki.
| Opened in General - Studio Profile: no saved site rule.
CATALOGUE UPDATE FAILED / LONG QUERY · overlay only on My Bangs or query interaction; keys: K
| Couldn't update built-in routes. Previous verified routes remain available. [Try again]
```
Route actions never steal typing focus. One action pins/disables; Undo restores the route and query. Long queries wrap/scroll intact while host and source remain visible; templates must be reviewable without horizontal scrolling. Reject credentials, unsafe schemes and malformed placeholders without silent repair. A broken remote site keeps its query transient for recovery; no network probe, resolver call, proxy or query log. Two-line rationale closes without retaining its query. Recency sorting says “Sorted by recent use”; it never reads history or page content. No Project commands or agent actions in My Bangs. !as selects an existing browser-local named session only after routing; never enumerate website accounts or imply that an unknown name creates one.
## 70 · Reading view
Default is full replacement in `page`; the original remains one action away. A pinned, unboxed heading row contains origin, Return to original and Reading appearance. This is the same open-row mechanism; source text is the content, never a card. No model step is needed.
```text
QUIET / NOT INVOKED · page; keys: browser menu > Read with Dunton
| Original Wikipedia article, unchanged. No reader panel, prompt or background extraction.
NOT AVAILABLE · overlay after invocation; keys: Escape restores invocation focus
| Reading view isn't available on this page: unsupported page type.
| Sensitive / blocked alternatives: This is a sign-in page. / This page is blocked.
AUTHORIZED AND RENDERING · page; keys: K; no animated pulse
| en.wikipedia.org [Return to original] | Preparing this page for reading. [Read receipt]
| Receipt: en.wikipedia.org · Public article · You · this document · 2 seconds · Allowed.
RENDERED / REVERSIBLE / WIKIPEDIA · page; keys: K; Escape returns to original
| en.wikipedia.org [Return to original] [Reading appearance] [Contents] [Capture]
| Octopus | The octopus is a soft-bodied, eight-limbed mollusc. [Source: Introduction]
| Anatomy [Source: Anatomy] | Infobox [Show details] | References [1] [2]
DISCUSSION / DEEP THREAD · page; keys: K; arrows only inside native branch control
| news.ycombinator.com [Return to original] [Reading appearance] [Capture]
| Local-first browsers | Branch: Storage [Parent comment] [Collapse 8 replies]
| mara · 2 hours ago | Keeping the file format readable matters. [Original comment]
SPLIT LENS · page managed by shell split; keys: ⌃⌥ arrows change pane, K inside pane
| Original: General - Studio Profile | Reading: General - Studio Profile
| Wikipedia original section         | en.wikipedia.org [Return to original]
| Source article                     | Octopus [Source: Introduction]
ANCHORED / REFERENCE · page, same flat row; keys: Enter moves focus to source anchor
| Anatomy [Source: Anatomy] | Reference 1 [Original citation]
READING APPEARANCE · page, open row; keys: K and native radios; Escape closes row first
| Reading appearance · Studio Profile | Text [Standard v] | Theme [Same as browser v]
| Spacing [Comfortable v] | Layout next time [Full page v] [Close]
NAVIGATED AWAY / CLOSED · page; keys: native browser navigation
| Destination page, normally routed. Previous reading projection is discarded.
CAPTURED · page, Capture row; keys: K, explicit target, then receipt
| Capture “Octopus” to [Halden onboarding redesign v] [Capture to Project] [Cancel]
| Captured to Halden onboarding redesign. [Open Resource] [Return to original]
EXTRACTOR MISMATCH / LOST ANCHOR · original page; keys: K
| Reading view couldn't match this page. The original is shown.
DENIED / RUNTIME UNAVAILABLE · original page; keys: Escape closes explanation
| Reading access was denied for this sensitive page. Original page remains open.
| Service failure instead: Reading view couldn't start. Original page remains open.
DIFFICULT / SPLIT + LONG CONTENT + ACCESS ACTIVE · page; keys: split keys and shell Revoke
| Original: General - Studio Profile | Reading: General - Studio Profile
| Original page                      | Anatomy and physiology [Source: Anatomy]
```
At narrow pane widths the infobox/contents become labelled disclosures in reading order. HN indentation stops at two levels; a textual parent path and Parent comment preserve arbitrarily deep ancestry. Deleted comments read “Comment deleted”; they do not collapse the branch. Visible Source links accompany every rearranged/generated item, including optional selected-source outputs when enabled; no colour-only distinction. Source quotations are italic, generated prose roman and labelled “Summary” with its anchors. No summaries or question entry remain with their feature off.
Appearance values: Text = Standard/Larger/Largest; Spacing = Compact/Comfortable; Theme = Same as browser/Cream/Ink/Paper; Layout next time = Full page/Split/Overlay. All are Profile-local, reversible and apply only after explicit invocation, never automatic reading or a standing grant. Full page is primary. Overlay uses identical rows in `overlay`, at most 600×420px, one reader at a time. Equal-width splits keep 100% text, stack at 960 if needed, and never mix spaces. Source links focus the exact original anchor; failed matching restores the original, never a partial reader. Escape closes appearance first, then leaves reading; Return to original always leaves in one action and restores source focus/scroll. Navigation invalidates the projection even during rendering. Capture has separate provenance/receipt; active access remains only in shell chrome.

## Moments of need · concrete paths, all four frames
These are the three current `settings.js` owner rows. Labels/values are inventory-exact; source text is mandatory. Paths are designs, not replay evidence. No settings, API or path files are written during this phase.
| Setting and need | In-place words and scope | Pointer path | Keys from moment |
| --- | --- | --- | --- |
| `site.blocking` · 04 · broken page | “Blocking on this site: On · Studio default”; after change “Off · Set for figma.com in Studio Profile” | Site settings for figma.com → Blocking on this site; 2 actions | ⌘L, Shift-Tab, Enter, Enter; first menu item toggles |
| `site.permissions` · 04 · denied microphone | “Microphone for this site: Block · Set for figma.com in Studio Profile” | Site settings for figma.com → Allow; 2 actions, radio group already visible | ⌘L, Shift-Tab, Enter, Down, Down, Enter; compatible with current core order |
| `search.engine` · 63 · known/unknown bang, wants DuckDuckGo | “Search with Google · Studio Profile”; edit heading “Search with · Studio Profile” | Search with Google → DuckDuckGo; 2 actions | From address, Tab ×5 in known state / ×1 in unknown state, Enter, Down to DuckDuckGo, Enter |
Engine choices are Google / DuckDuckGo / Kagi / Ecosia. Visual, DOM, screen-reader and Tab orders agree; the last row loses the misleading “Tab to change” hint when four route actions precede it. Enter in the address always submits; arrows still select completion. Engine changes affect only ordinary search/fallback in Studio, never !wiki's destination. Blocking's action name includes “turn off blocking”; other names include “Allow microphone for this site” and “Search with DuckDuckGo”, retaining inventory labels and matching actual need phrases.
All three show the effective value plus `settings.explain` source. Changes use the shared setter/toast with Undo within 400ms; reversal restores old value, Profile/site scope and trigger focus. Undo never revokes an unrelated site's permission or changes another Profile. Refresh is a separate native Reload action if a page needs it.
Backstops: Settings (⌘,) and palette (⌘K) find each exact need phrase: “this site does not work”, “site is broken”, “turn off blocking”; “let it use the microphone”, “microphone”, “site permissions”; “I want DuckDuckGo”, “search engine”, “search with”. Palette labels: “Turn off blocking on this site”, “Site permissions”, “Search with DuckDuckGo”. Accessible names retain their visible labels; do not claim Words credit from descriptions alone.
Later contextual controls, not invented registry rows: 05 extension popup → “Site access” (2 actions, Tab ≤3); 60 History settings → retention/Glance history (2 actions, Tab ≤4); 61 Download settings → destination (2 actions, Tab ≤4); 62 first bookmark indexing (1 action) and Search options → “Search page text” (2, Tab ≤3); 70 Reading appearance → text/theme/spacing (2, Tab ≤3). Keyboard opens each labelled entry with Enter, then native select/radio keys. Give each a Settings + palette backstop when added to the inventory. Library indexing off deletes the index; it does not delete bookmarks.
Reach remains **pending**: 77.5 design points plus 15 unreviewed Cold points, a potential 92.5 only if all paths, names and scope expectations pass. Targets: primary ≥80, every moment ≥60, contextual entry ≤8 Tab stops. Replay every need phrase and scope/Undo assertion after API freeze; Cold requires a fresh person's first attempt.

## Frames and small windows
| Frame | What changes |
| --- | --- |
| Sidebar only | Existing 232px rail; Library is a neutral Profile-anchored panel alongside/over the page, not inside a Project group. Pages use remaining width. |
| Vertical tabs | Same geometry; frame owns its 40-tab scroll/overflow. Library overlays page rather than adding a third permanent column. |
| Tab strip | No extra rail at rest. Profile anchor opens the same Library panel; data pages fill content width. |
| One row | No second address/tab row. Site and bang overlays anchor to existing address; frame tab chooser remains sole tab list. |
At 960×700 use 16px page gutters and a single content column; list metadata wraps below names. Short overlays max 360px wide; Library 360px, max 480px tall, internally scrollable, never a full-height permanent panel. Dock only with ≥640px page width left; otherwise overlay. Dialogs max 420px, max available height with scrolling. No horizontal scrolling or font scaling. At 200% text, menus/panels can fill available content width and grow vertically; controls wrap, body scrolls, sticky exit stays reachable. Recheck separately at the required 1024×640 large-text persona size.
Header scope stays above the scrollable list; a filter is one removable plain line, not another toolbar. Search and one task-labelled entry are the only standing controls on data pages. Reading splits stack vertically if two legible columns do not fit, retaining both space/Profile captions. Draft input, selected row, query and focus survive frame/density/theme changes.

## Heft estimates · forecasts, not measurements
Worst geometry: 960×700, long names, comfortable density, Standard with Answers/Acts on where relevant. Rest means each task surface's quiet state; ordinary browsing with it closed must stay at frame reference +5. Page green/amber limits 25/40; overlay 20/30; panel 22/35; dialog 22/32; task-open assembled window 32/45. Frames independently ≤12 green, ≤20 amber. No summing surface scores to invent a window score.
| View | Rest surface estimate | Busiest state / surface estimate | Assembled window forecast | Largest cost / amber reason |
| --- | ---: | --- | ---: | --- |
| 04 | 0 extra | Site controls open: overlay 24 | 31 | Explanatory permission words; normal permission prompt about 16 |
| 05 | page 22 | Eight extensions + access details: page 31 | 39 | Honest permission summaries; one expansion, list scroll |
| 60 | page 17 | Project filter + capture review: page 28 | 36 | Explicit scope and destination; no row badges |
| 61 | page 20 | Long blocked file + Run attribution: page 33 | 42 | Safety and authority facts; never cut those |
| 62 | panel 18 | Export field-loss review: panel 32 | 43 | Panel territory and required field report; amber during explicit export |
| 63 | 0 extra | Custom route validation: overlay 27 | 35 | Exact template/host disclosure; known-route completion about 18 |
| 70 | page 21 | Split discussion + appearance: page 33 | 42 | Source anchors and two identity captions; body remains readable |
Worked upper estimate for 62 export: 360×480 / 960×700 = 25.7% territory → 17.7 ht; 8 grouped controls → 3.6; 88 weighted visible words → 10.9; ≤4 choices, no extra hues/small type/nesting/signals → 0; total ≈32.2 ht. Scroll the complete field report, never omit it to obtain this number. Ordinary bookmark browse uses a shorter ~340px panel. Errors/confirmations target ≤40 words and two principal actions; longer reviews use the parent page/panel instead of an oversized dialog.
Estimates have roughly ±5 ht uncertainty and can fail. Source/fixture strings count at quarter weight only when actually in DN; authored descriptions count fully. Reader text cannot be disguised as an excluded fake website. Later measurement needs both configs, all four frames, 1440×900/960×700, Cream/Ink, both densities, full exception states, plus fresh Felt/Cold review. No pass claim from this document.

## Refusal risks and first cuts
- **Wrong scope expectation:** newcomer expects a Project filter or bookmark to collect across Profiles. Refuse immediately. Preserve scope headings and split capture receipt; cut ornament, counts and optional follow-ups first. LAW-MENTAL-MODEL outweighs visual uniformity across the Library crossing.
- **Findability tax:** Chrome newcomer misses site settings; Arc user tries ⌘K; older reader misses an unlabeled glyph. Cold-test the three need phrases without hints. Keep named controls and both backstops; cut secondary sorting/metadata before hiding the entry. LAW-JAKOB and LAW-FITTS govern.
- **Keyboard traps:** screen-reader reading order disagrees with bang Tab promise; nested Escape destroys reader unexpectedly; 40-item lists become a Tab marathon. Verify live focus and accessible names in every frame. Cut duplicate row actions; preserve landmarks, native links and explicit escape. No claimed accessibility proof from ASCII.
- **Library territory:** the export report may exceed panel amber after real content/large text. Cut optional export commentary and separate the archive choice into the same panel's next step; retain every field verdict, scope and Back. Do not solve by smaller type or moving Library to a forbidden full page.
- **Reader split at 960:** two tiny pages would refuse the design. Stack with labelled panes; cut permanent contents/infobox before source anchors or Return to original. LAW-HICK does not justify hiding the exit.
- **Boundary creep:** ordinary browsing must survive missing Runtime; Lens/capture must fail honestly. A downloaded file's history is not Project evidence. Never infer attachment from DN.downloads.project or assume DN.lease permits downloading.
- **API/fixture dependencies:** request, after freeze, typed extension/install states, Profile-local history/Glance policy, download origin/status/authorized download permission, bookmarks/export manifests, validated bangs/account choices, and Wikipedia/HN anchor fixtures. Notes use illustrative copy for those absent records; no fake implementation or author-owned data fork. Panel anchoring, menu keyboard order, return-focus and rail hooks need integrator confirmation through the normal request lane later.
- 62/63 carry pre-charter exclusion text; this user explicitly requested their design notes, which this file supplies. It does not enroll either in shipping or alter architecture. Only this notes file is edited: the explicit write boundary takes precedence over the general TRACKER update instruction. No code, git, other authors' files or fabricated test results.
