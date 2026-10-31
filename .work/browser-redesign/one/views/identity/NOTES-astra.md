# Identity · Astra · g

Design notes only · 2026-10-28 · views 12, 40, 41, 43. No implementation or API-freeze assumption.

## Mechanism

**Name the place, explain the effect, then act.** Every screen is one plain sheet: a scope heading, one consequence sentence, flat choices, and a verb that names its destination. Choosing a row replaces the sheet; Back returns to that row and scroll position. Creation, repair, resume, and privacy use this same grammar. A short decision floats over the interrupted page; a long inventory takes the page. This beats the obvious Profiles × spaces × Projects matrix because the person answers one concrete question without learning three axes. A Profile is managed; a named space is opened in its own Window. Neither a colour nor an unlabeled “Continue” has to explain that distinction.

## Shared reading and interaction rules

- Wireframes show exact visible copy; square brackets are controls, not surrounding cards. Named fixture values are examples, never inferred account evidence. New fixtures need integrator provision after freeze.
- `K` applies to every state below: Tab/Shift+Tab follow reading order, Enter activates a focused button/link, Space toggles a checkbox, native select/radio keys work. No single-letter shortcuts. Inputs never submit creation, deletion, or clearing on Enter.
- `Back` names its destination. Escape dismisses view 12 or returns one local step; on a root management page it returns to its invoker. A change already committed is not undone by Escape. Announce outcomes and return focus to the invoker or new heading.
- Page entry focuses the heading (not a tab stop); Tab first reaches Back, then the first task control. Review pages put Cancel immediately after the heading. Destructive buttons are last in document flow, never default focus or sticky over unread consequences.
- Menus use arrows, Home/End, Enter, Escape; lists are ordinary links, not nested application grids. Search filters Profile names/groups only and announces the result count. No browser-page keystroke interception.
- Keep browser keys: Cmd/Ctrl+L address, Cmd/Ctrl+K command box, Cmd/Ctrl+T new tab, Cmd/Ctrl+N new Window, Cmd/Ctrl+1–9 tabs, Ctrl+Tab tabs. Accepted **macOS** shell keys remain Option+Tab switcher, Ctrl+1–6 Projects, Option+Cmd+N new Project, Option+Cmd+. revoke, Ctrl+Option+arrows panes, Cmd+Shift+T reopen. Windows Ctrl+digits remain tabs; Project keys await the shell's platform map. This cluster adds no global chord.
- One 600 px maximum reading column; no settings sidebar, badges, nested cards, colour stripes, pulsing signals, or illustrations. Product tokens: cream/ink/paper, magenta focus/action, IBM Plex Sans body, Bricolage headings; no new palette or Instrument font. Body 16 px, metadata 14 px, targets at least 44 px.
- Scope and destination names wrap in full, including the Profile. No ellipsis, hover-only disclosure, or icon-only actions. At large text the page scrolls vertically; action labels wrap rather than shrink.
- Every named-space label includes its Profile in text. A Profile heading explicitly says “Profile”. A Project heading explicitly says “Project”. Selecting another space opens/focuses its Window; management never changes this Window's identity.
- Browser Core owns identity state and mutations. Project contents remain Runtime-owned. Local groups, routes, recovery, locks, and capture-opening hints never become portable Project data or model context.
- Minimal retains explicit identity, privacy, recovery, and security controls. Ordinary one-Profile browsing adds no Project management furniture. Explicitly opened Project management retains its task context. Answers/Acts off removes all related controls, prose, suggestions, and empty sections.
- A live browser-access indicator and Revoke belong to the frame, remain exposed during consequential flows, and are never duplicated here. Turning a feature off must settle/revoke its access before its UI disappears.

## 12 · Create a Profile

All states use the `overlay` slot, anchored below the shell's identity/address area, width ≤ 480 px and height ≤ available page height minus 32 px. The real sign-in page remains visible. No automatic form reading or intercepted credential submission: the offer follows an explicit “Open in another Profile” action at the sign-in moment.
### Quiet / cancelled — overlay absent; K: focus returns to invoking control
    | Sign in to Figma                                      |
    | Email [                                            ] |
Cancelled means no navigation, Profile, space, rule, or Project change; announce “Nothing changed.” No persistent receipt replaces the offer.
### Offered at sign-in — overlay; K: focus first action, Enter continues
    | Sign in with which Profile?                          |
    | [Continue in Halden onboarding — Studio Profile]      |
    | [Choose an existing Profile]                         |
    | [Create a Profile]                           [Cancel] |
Exactly three task choices; Cancel is dismissal. “Continue” closes the sheet and returns to the same page without submitting the form.
### Continue in current named space — overlay absent; K: original sign-in control
    | Sign in to Figma                                      |
    | Email [                                            ] |
The shell still reads “Halden onboarding — Studio Profile”; announce “Continuing in Halden onboarding — Studio Profile.” No toast or new navigation.
### Choose existing — overlay; K: first destination, Tab traverses links
    | Choose a Profile                     [Back to choice] |
    | Opens a new tab in that space's Window.               |
    | [Open General — Personal Profile]                    |
    | Clients                                             |
    | [Open Halden SSO — Halden (client) Profile]   [Cancel] |
Use configured groups only, and actual named General spaces, including “Halden SSO”. No email, login status, or account-derived recommendation. More than six Profiles adds “Find a Profile” above this same list; a locked entry requires authentication first, a hidden one is absent.
### Create — overlay; K: Name; Tab reaches explicit create action
    | Create a Profile                     [Back to choice] |
    | Profile name [Client review                       ] |
    | Group (optional) [No group                       v] |
    | Starts empty. No cookies, passwords, extensions,     |
    | permissions, history or network settings are copied. |
    | Opens General — Client review Profile in a new      |
    | Window. No Project is added.                        |
    | [Create Profile and open General]          [Cancel] |
Generate a distinct mark automatically; no icon picker competes with naming. Button accessible name includes the entered Profile name. Blank-name validation: “Enter a Profile name.” Duplicate visible name: “A Profile already uses this name. Choose a different name.” Focus the invalid field; preserve the group.
### Created — overlay closes; K: focus new Window's heading then sign-in control
    | General — Client review Profile                     |
    | Sign in to Figma                                    |
    | Email [                                          ] |
First line belongs to shell, not view chrome. Open only the explicitly chosen sign-in URL afresh; do not copy form fields or credentials. Old Window and Project remain. Announce “Client review Profile created. General opened in a new Window.” Explicit creation with no URL opens its General Home.
### Difficult: long name / creation failure — overlay; K: Name, then retry
    | Create a Profile                                    |
    | Profile name [Halden external compliance review]    |
    | Could not create the Profile. Nothing was added.    |
    | [Try again]                     [Back to form] [Cancel] |
Only report “Nothing was added” after Core confirms rollback. If creation succeeded but navigation failed, show “Profile created. The page could not open.” and “[Open General — Halden external compliance review Profile]”; retry never creates a duplicate Profile. Outcome words replace the consequence sentence, not a banner above it.

## 40 · Browsing spaces for a Project

Every state is `page`; heading stays scoped to the named Project. K applies throughout. Entry from Project settings or first browser action returns to that exact caller; “Manage … Profile” enters 43, never navigates the current page as that identity.
### No Project space — page; K: heading, Back, first Profile choice
    | Halden onboarding redesign · Project                |
    | Choose a Profile for this Project's browsing space. |
    | [Create a space using Studio Profile]               |
    | [Create a space using Halden (client) Profile]       |
    | [Choose another Profile]                            |
    | [Browse in General — Personal Profile instead]      |
No Profile is preselected. After a choice, show “Space name [Halden onboarding]”, “Uses Studio Profile's logins and browser data.” and “[Create Halden onboarding — Studio Profile]”. Choosing General does not bind it to this Project. No “new Profile for this Project” shortcut.
### One space / quiet — page; K: heading, Back, Open, Details
    | Halden onboarding redesign · Project                |
    | [Open Halden onboarding — Studio Profile]           |
    | Ready · Last used today at 13:20                    |
    | [Space details]                 [Create another space] |
Open focuses an existing destination Window or creates one. Its accessible description says which. Space details exposes Profile sharing, retirement, and replacement, without daily warning furniture.
### Several spaces / same Profile — page; K: each named Open link
    | Halden onboarding redesign · Project                |
    | [Open Halden onboarding — Studio Profile]           |
    | [Open Vendor checks — Studio Profile]               |
    | These two spaces share Studio's logins and data.    |
    | [Open Client review — Halden (client) Profile]       |
    | [Space details]                 [Create another space] |
Each row also has “Ready · Last used …” in its second line, using actual dates. Details first asks which named space when no row was the invoker; no second global selection axis.
### General — page; K: Open or Back
    | General — Studio Profile                            |
    | Ordinary browsing, outside a Project.              |
    | Shares Studio's logins and browser data.            |
    | [Open General — Studio Profile] [Manage Studio Profile] |
### Temporarily unavailable — page; K: Check again then explicit replacement
    | Halden onboarding — Studio Profile                  |
    | Studio Profile is unavailable. Its pages are stopped. |
    | Links and saved opening locations are paused.       |
    | [Check again]                 [Create another space] |
Never show Open. Exact Profile recovery restores availability; announce “Studio Profile is available. You can open this space.” Only the person's Open resumes it. Locked/hidden redaction takes precedence over this inventory.
### Wrong-Profile repair, choose replacement — page; K: Profile select, name, Create
    | Halden onboarding — Studio Profile                  |
    | Need different sign-ins? Create a replacement space. |
    | Profile [Halden (client) v]  Name [Client review]    |
    | Existing pages stay here. No sign-ins are copied.   |
    | [Create Client review — Halden (client) Profile]    |
Profile select has no ambient default; the shown choice is the person's selection. A replacement alone does not retire, reroute, or change the Project's last-active/default destination.
### Wrong-Profile repair, fresh opens / 40 tabs — page; K: checkboxes, then explicit Open
    | Open fresh copies in Client review — Halden (client) Profile |
    | Choose from 40 tabs in Halden onboarding — Studio Profile. |
    | [ ] Pricing · Persona                              |
    | [ ] Document verification · Onfido                 |
    | [Find a tab]       0 selected                     |
    | Forms and sign-ins stay in the original pages.     |
    | [Open selected links in Client review — Halden (client) Profile] |
All choices initially empty; the list scrolls, never paginates or uses “select all” by default. Tab titles and URLs are readable on selection; all 40 choices count in the Heft estimate. Zero selection leaves Open inactive with “Choose at least one tab.” Selection survives filtering.
### Fresh-open result / partial failure — page; K: failed-item links then review
    | Client review — Halden (client) Profile              |
    | 2 links opened afresh. 1 could not open.            |
    | Pricing · Persona — Could not open [Try again]      |
    | Original pages remain in Halden onboarding — Studio Profile. |
    | [Review retirement of Halden onboarding — Studio Profile] |
Retry only failed opens. No cookie transfer, form replay, renderer movement, merged sessions, or automatic retirement. Back preserves the original space.
### Retire / retired — page; K: Cancel first, Retire last
    | Retire Halden onboarding — Studio Profile?          |
    | [Cancel]  Closes 2 Windows and their 6 tabs.        |
    | 3 saved Glances become unavailable; 2 link rules stop. |
    | [Review affected items]  [Retire this space]        |
Review affected items expands the exact Window/tab/Glance/rule names as flat rows before the action. Completion replaces the sheet: “Halden onboarding — Studio Profile · Retired”; “No longer opens links or resumes. Nothing moved.”; “[Review stopped link rules]” goes to 24 for explicit retargeting. No resurrection or silent migration.

    | Halden onboarding — Studio Profile · Retired        |
    | No longer opens links or resumes. Nothing moved.    |
    | [Review stopped link rules] [Back to Project spaces] |
### Deletion preflight / Profile deleted — page; K: shared D below
    | Delete Studio Profile?                             |
    | [Cancel]                                           |
    | Review every affected space and local record.      |
This enters complete shared screen D; after success return to the Project's “No Project space” or surviving-space state. Announce “Profile deleted. Project and saved Resources kept.” Never leave a repairable deleted-Profile tombstone.

    | Halden onboarding redesign · Project                |
    | Profile deleted. Project and saved Resources kept.  |
    | No browsing spaces. [Choose a Profile for a new space] |
### Difficult: active access / failure — page; K: shell Revoke remains reachable
    | Retire Halden onboarding — Studio Profile?          |
    | A page is still in use. Stop access before retiring. |
    | [Cancel]                                           |
Core blocks retirement until revocation is acknowledged; the frame's Revoke remains visible. If retirement fails, “Could not retire this space. It is still available.” with “[Try again] [Cancel]”; never present success from a local UI update.

## 41 · Profiles and resume

All states are `page`; the same sheet replaces lists with details. Groups are headings and ordering only, never containers or restore targets. Project resume is entered from a named Project; Profile restore from “Manage … Profile”. Neither appears as an ambiguous universal Resume button.
### Single Profile / quiet — page; K: heading, Manage, General
    | Profiles                                           |
    | [Manage Studio Profile]                            |
    | [Open General — Studio Profile]                    |
    | [Create a Profile]                  [Hidden spaces] |
No groups, search, favourites, counters, or their menus exist. “Hidden spaces” is the invariant neutral entry described under 43; it never indicates whether anything is hidden.
### Few Profiles — page; K: ordinary links
    | Profiles                                           |
    | [Manage Studio Profile]                            |
    | [Manage Personal Profile]                          |
    | [Manage Halden (client) Profile]                    |
    | [Organize Profiles] [Create a Profile] [Hidden spaces] |
Two to six visible Profiles remain flat. Organize offers favourite and group assignment only on request; no account addresses or browser-data summaries aggregate here.
### Many Profiles — page; K: search after Back; Tab reaches matched links
    | Profiles                    [Find a Profile       ] |
    | Favourites                                         |
    | [Manage Studio Profile]                            |
    | Clients                                            |
    | [Manage Halden (client) Profile]                    |
    | [Show all 15 Profiles] [Organize Profiles] [Hidden spaces] |
    | [Create a Profile]                                 |
At seven visible Profiles search appears. Existing groups/favourites lead; absent groups are never auto-created. “Show all” reveals the remaining flat list; typing finds any Profile immediately. No match: “No Profiles match ‘Harbour’.” “[Clear search] [Create a Profile]”. Hidden Profiles do not change counts or thresholds.
### Grouped / edit group — page; K: Name, assignment checkboxes, Save
    | Clients · Profile group                            |
    | Groups organize this list. Logins and data stay separate. |
    | Group name [Clients]                               |
    | [x] Halden (client) Profile   [ ] Studio Profile     |
    | [Save group]                         [Delete group] |
Create uses “New Profile group”; rename/assign/favourite/order are reversible with Undo. Delete group reviews “Delete Clients group? Profiles and their data stay.” “[Cancel] [Delete group]”. Ungrouping preserves Profiles and focus; never a group Resume or shared-policy control.
### Project resume available — page; K: exact destination action
    | Halden onboarding redesign · Project                |
    | Last used today at 13:20. Opens its own Window.     |
    | [Resume in Halden onboarding — Studio Profile]      |
    | [Other spaces for this Project]                    |
Choose last-active usable named Project space, never a General-space legacy fixture as an implicit Project default. Opening does not restore other Project spaces or overwrite Profile-level recovery choices.
### Project needs a default — page; K: named explicit default or Choose
    | Halden onboarding redesign · Project                |
    | No recent space is available. Your saved default:  |
    | [Open Client review — Halden (client) Profile]      |
    | [Choose another space]                             |
Without an explicit usable default, replace the last two lines with “Choose where to browse this Project.” “[Choose or create a space]” → 40. Do not silently substitute the active Profile.
### Other Project spaces — page; K: selected-space links; Back restores resume focus
    | Other spaces for Halden onboarding redesign        |
    | Opening one leaves the others as they are.         |
    | [Open Vendor checks — Studio Profile]              |
    | [Open Client review — Halden (client) Profile]      |
If sharing Studio with another listed space, append the same sharing sentence as 40. Never merge tabs or change the current Window's Profile.
### Profile resume available — page; K: review destinations then restore
    | Restore Studio Profile's windows                   |
    | General — Studio Profile · 1 Window, 4 tabs         |
    | Async runtime — Studio Profile · 1 Window, 4 tabs   |
    | Reopens only these windows. Sites may ask you to sign in. |
    | [Restore 2 Studio Profile windows]                 |
Do not reopen duplicates already live or override the Project-resume choice. Forty-tab recovery lists Window/space counts first, with “[Review 40 tabs]” revealing titles inside this same Profile; other Profiles' browser state is never inspected.
### Nothing to resume — page; K: explicit destination
    | Studio Profile                                     |
    | No saved windows to reopen.                       |
    | [Open a new tab in General — Studio Profile]       |
Project variant: “Halden onboarding redesign · Project”; “No saved browsing to resume.”; “[Choose or create a space]” → 40. Neither invents a recovery record.
### Temporary unavailability — page; K: Check again or Back
    | Studio Profile · Unavailable                        |
    | Its windows cannot reopen until this Profile returns. |
    | [Check again]                       [Back to Profiles] |
No Resume elsewhere. A failed restore says “Could not reopen Async runtime — Studio Profile. 1 Window reopened.” “[Try the remaining Window again]”; retry is idempotent and preserves successful windows.
### Deletion — page; K: complete shared D
    | Delete Studio Profile?                             |
    | [Cancel]                                           |
    | Review every affected space and local record.      |
After D commits, remove the Profile from this list and return focus to “Profiles”. If none remain, offer “[Create a Profile]” in a neutral manager; never create one automatically.

## 43 · One Profile's browser data

All states are `page` unless marked. Every list, including search results, carries the full Profile heading. “[Choose another Profile]” returns to 41; it never changes this Window's identity. No “All Profiles”, Project filter, or comparative storage chart.
### Scoped list / quiet — page; K: Back then category links
    | Studio Profile · Browser data                      |
    | Everything here belongs to Studio Profile.         |
    | [Storage] [Site permissions] [Extensions]            |
    | [History] [Downloads] [Saved windows]               |
    | [Spaces using Studio Profile] [Profile actions]     |
    | [Choose another Profile]                           |
Profile actions contains Rename, Temporarily disconnect, Review deletion; protection appears only after its gates. Any scoped sublist repeats “Studio Profile” above its rows, including cache, website background tasks and recovery details.
### Same-Profile spaces — page; K: Open links then Back
    | Spaces using Studio Profile                        |
    | These share logins, passwords, history, extensions, |
    | permissions, downloads and all other Profile data. |
    | [Open General — Studio Profile]                   |
    | [Open Halden onboarding — Studio Profile]          |
    | [Open Async runtime — Studio Profile]              |
### Storage usage — page; K: each type opens its scoped detail
    | Studio Profile · Storage · 1.2 GB                   |
    | [Cookies and website data · 480 MB]                |
    | [Temporary page files · 620 MB]                    |
    | [Website background tasks · 100 MB]                |
Use plain type names with detail explanations (“Temporary page files help pages load faster.”). Clearing is a per-type action in that detail, not a prominent clear-everything button.
### Clear data / confirmed — page; K: Cancel first, Clear last
    | Clear cookies and website data for Studio Profile? |
    | [Cancel]  This signs you out across these spaces:  |
    | General — Studio Profile; Halden onboarding — Studio Profile; Async runtime — Studio Profile |
    | Saved passwords and Project Resources stay.       |
    | [Clear Studio's cookies and website data]          |
Success: “Studio Profile · Cookies and website data”; “Cleared. Sites may ask you to sign in.” “[Back to storage]”. Failure: “Could not finish clearing. Some data may remain.” “[Check storage] [Try again]”. Never promise Undo for cleared data.
### Permissions / denied microphone — page or site-info overlay; K: radios on page, menu keys in overlay
    | figma.com · Studio Profile                         |
    | Microphone for this site                           |
    | ( ) Ask   ( ) Allow   (x) Block                     |
    | Blocked · Saved for figma.com in Studio Profile.   |
Heading is present before any editable permission. Page uses native radios; the shell site menu keeps `menuitemradio` with Down/Up and Enter, and displays these choices vertically. After Allow: “Allowed · Saved for figma.com in Studio Profile.” and frame Undo. Personal may still be Block; inspect it separately. A managed restriction reads “Blocked by Halden Bank” and replaces the unavailable control with a readable fact and “[View organization policy]”.
### Extensions — page; K: extension links; no implicit switch on space change
    | Studio Profile · Extensions                        |
    | Every Studio space uses these extensions.         |
    | [uBlock Origin]                   [Manage extensions] |
Permission/site-access review belongs to view 05 in this Profile. Empty: “No extensions installed in Studio Profile.” “[Find extensions]”. Managed settings name the organization; no grey invitation to bypass it.
### History and downloads — two page states; K: ordinary entry links
    | Studio Profile · History                           |
    | [Pricing · Persona] Today 13:20                    |
    | Opened in Halden onboarding — Studio Profile       |
    | Studio Profile · Downloads                         |
    | [Halden KYC requirements v2.pdf] 2.4 MB             |
These are separate sheets, never stacked in the product. History → 60, Downloads → 61, preserving Profile scope and return focus. Attribution is optional within the Profile. Empty copy: “No history in Studio Profile.” / “No downloads recorded in Studio Profile.”
### Session restore — page; K: exact restore action as 41
    | Studio Profile · Saved windows                     |
    | General — Studio Profile · 1 Window, 4 tabs         |
    | [Restore 1 Studio Profile Window]                  |
Only originating spaces/Windows; no cross-assignment, re-authentication, or credential replay. Unavailable uses the unavailable sheet; empty uses “No saved windows to reopen.”
### Ephemeral contexts — gated page; K: Back, explanatory links only
    | Studio Profile · Private windows                   |
    | All Studio Private windows share one private session. |
    | Closing the last one removes that session.         |
    | Private windows never appear in history or resume. |
Guest is a separate neutral sheet: “Guest”; “No Profile. Session removed when this Guest session ends.” Neither feeds suggestions/Library; startup destroys orphaned ephemeral storage. Both explain “Downloads, clipboard copies, printouts and records held by sites can remain.” A protected Profile's Private windows stop on every re-lock. No ephemeral inventory appears in ordinary states.
### Personas — gated page; K: named Persona then scoped actions
    | Studio Profile · Website sessions                  |
    | Client admin · Persona                             |
    | Separate cookies and website data only.            |
    | History, bookmarks, passwords, extensions, permissions, |
    | downloads, network identity and fingerprint stay shared. |
    | [Sign out everywhere (this Persona)] [Review Persona deletion] |
Preflight replaces sheet: “Sign out Client admin — Studio Profile?” / “Delete Client admin — Studio Profile?”; “Clears this Persona's website sessions. Default and other Personas stay.”; “[Cancel] [Sign out Client admin]” / “[Cancel] [Delete Client admin]”. Affected tabs are named before commit. Profile lock/deletion includes every Persona. No anonymous or separate-Profile claim; this source-required name is not used in settings Reach labels.
### Protected Profile — gated page; K: mode radios, then explicit review
    | Studio Profile · Protection                        |
    | (x) Off   ( ) Locked   ( ) Hidden and locked        |
    | Protects against casual use of an unlocked device. |
    | Anyone who can authenticate, the OS, malware, sites |
    | and networks are outside this protection. Downloaded files stay ordinary files. |
    | [Review protection]                               |
Review names every affected space and says “All Studio spaces lock and unlock together.” Mandatory re-lock: restart, device lock/sleep, bounded inactivity timeout, “[Lock protected spaces now]”. Editable “Lock after inactivity [5 minutes]”, “Also lock on [Focus loss / Space switch]”, “Grace period [15 seconds]”. Exact bounds need approved policy; no Never. Hidden mode absent until surface-leak audit passes. Host without key protection says “Screen lock only. Files are not encrypted by this lock.”
### Locked Profile — gated page; K: Unlock invokes OS authentication; Escape cancels
    | Studio Profile · Locked                            |
    | [Unlock Studio Profile]                            |
No title, tab/window count, preview, space association, history, download name or capture provenance survives beneath or in accessibility trees. Failure: “Could not unlock. Try again.” Successful authentication unlocks all this Profile's spaces; focus the requested destination. Existing ordinary Project captures remain visible; their browser origin stays redacted.
### Hidden and locked — gated page; K: neutral entry, then OS authentication
    | Profiles                                           |
    | [Hidden spaces]                                    |
This entry exists with identical placement/copy on every installation, including zero hidden Profiles. Before authentication: no count, names, marks, Project associations or differentiated errors. Afterwards list authorized Profiles, or “No hidden spaces.” Hidden management never creates a hidden-but-unlocked mode; authenticated access is temporary and re-lock restores hiding everywhere.
### Temporarily unavailable / recover — page; K: Check again, Back
    | Studio Profile · Unavailable                        |
    | Its pages and extensions have stopped.             |
    | Saved links and opening locations are paused.      |
    | [Check again]                     [Back to Profiles] |
Disconnect preflight: “Disconnect Studio Profile temporarily?” “[Cancel]”; “Stops its windows, pages and extensions. Data stays. Only this exact Profile can reconnect.” “[Disconnect Studio Profile]”. Core stops navigation, forms, upload/download and cached authority before showing unavailable. Recovery announces exact-Profile return; no substitute Profile.
### Profile deletion preflight — page; K: D, Cancel first
    | Delete Studio Profile?                             |
    | [Cancel]                                           |
    | Review every affected space and local record.      |
Full shared screen D below replaces these introductory lines; it is never a little modal over a large inventory.
### Profile deleted / deletion failure — page; K: heading then safe next action
    | Profile deleted                                    |
    | Projects, saved Resources and downloaded files kept. |
    | [Back to Profiles]                                 |
Success follows Core's atomic teardown only. Failure: “Profile could not be deleted. Nothing was removed.” “[Try again] [Cancel]” only if atomic rollback is verified; unknown result: “Checking deletion status…” with cancellation of waiting, not a second deletion. Deleted identity references never remain as resumable/repairable objects.

## D · One deletion screen, reused by 40, 41 and 43

`page`, same grammar, no nested confirmation. K: heading; Cancel; named inventory; final Delete. All inventory names come from a fresh Core preflight; stale counts require refreshing review. All listed spaces wrap with their Profiles. Representative complete fixture:

    | Delete Studio Profile?                              |
    | [Cancel]                                            |
    | Permanently removes this Profile's local browser data: |
    | Cookies, logins, passwords, history, permissions, extensions and their data, certificates, temporary files, website background tasks and saved sessions. |
    | Spaces: General — Studio Profile; Halden onboarding — Studio Profile; Async runtime — Studio Profile. |
    | Closes 3 Windows and their 14 tabs, panes and open Glances. [Review names] |
    | Deletes 3 saved Glances, 2 saved link rules, saved space setup and past link-opening choices. [Review names] |
    | Removes 6 saved capture-opening locations. [Review Resources] |
    | Projects and ordinary saved Resources stay. No saved route back to this Profile remains. |
    | Downloaded files stay on disk. Their browser records are removed. |
    | This cannot be undone.                              |
    | [Delete Studio Profile and its browser data]         |
Review names expands flat text rows before the action, with exact affected objects; no generic technical identifiers. `ResourceSpaceOrigin` is “saved capture-opening locations”. Gated Personas/Private data are included when present. Hidden Profile review requires authentication; a lock during review redacts it immediately. Downloaded files are not included by this flow; their separate explicit file-deletion flow is outside this cluster. If this Window must close, open a neutral browser-owned completion manager, never a silently chosen General/Profile. Atomic deletion removes orphan contexts, renderers, rules, archives, local hints and decision records. No Undo fiction.

## Moments of need · settings inventory

Current `one/core/settings.js` names this cluster only in **site.permissions** (`43-isolation`, shared with `04-browsing`). No row names 12, 40 or 41. Groups, repair, resume and deletion are actions, not invented settings rows.

| Moment | In-place entry and value/source | Pointer | Keys |
| --- | --- | --- | --- |
| Call page cannot use microphone (primary) | Shell “Site settings for figma.com” exposes the same scoped permission in its menu; “Blocked · Saved for figma.com in Studio Profile” | Site settings → Allow; 2 steps to edit | Cmd/Ctrl+L, Shift+Tab, Enter, Down, Down, Enter, matching the inventory's site menu. Entry is one Tab away. |
| Reviewing a denied permission in 43 | “figma.com · Studio Profile”; Microphone for this site, Ask/Allow/Block already visible | Allow; 1 step | Heading → Tab to Back → Tab to radio group; arrows, Space. |
| Another Profile behaves differently | “Choose another Profile” → “Manage Personal Profile” → Site permissions → figma.com | Explicitly inspect Personal; never reconcile with Studio | Same links by Tab, then radio keys; preserve return focus. This is management navigation, not the primary microphone fix. |

Accessible radio-group name: “Microphone for this site”; description: “Let it use the microphone. Site permissions for figma.com in Studio Profile.” Settings search and Cmd/Ctrl+K must find **let it use the microphone**, **microphone**, **site permissions**. Final controls retain Ask/Allow/Block. Undo appears through shell within 400 ms, restores the prior value and focus, and affects only this Profile/site. Effective value and source refresh together; a permission failure restores old value and says “Could not change microphone access. It is still blocked.”

Reach forecast: primary 2-step path has 22.5 Steps + 20 InPlace + 7.5 Words (the radio says “Allow”; need phrases are in its description) + 10 Undo + 10 Backstop = 70 machine points; 85 only after Cold passes. Direct row can reach 92.5. **Pending**, not tested. Confirm Profile dimension in the frozen setter: current inventory says `target: site` without explicit Profile scope. No write until the adapter can preserve (Profile, site, permission); do not silently use the visible Window's Profile while managing another.

## Four frames and tight windows

| Frame | Adaptation |
| --- | --- |
| Sidebar only | Content uses remaining width; overlay anchors from shell geometry. Profile identity stays in shell. No second identity rail. |
| Vertical tabs | Identical sheet. Forty shell tabs scroll in their own area; only repair explicitly lists selected source tabs. |
| Tab strip | Sheet centers in content; use this default Minimal/AI-off review configuration. |
| One row | Overlay sits below the floating row and never covers its identity or Revoke. Page gets no substitute address bar. |

At 960 × 700, allow a 240 px rail plus a 600 px column with 24 px side padding (648 px fits the remaining 720). Overlay is at most 480 px wide, single column, never side-by-side options. Keep the shell visible; long content scrolls inside its one slot. Also review 1024 × 640 with large text, 200% zoom, keyboard and screen reader; long consequences naturally scroll, with Cancel at the top and commit after the inventory. No horizontal scroll or bottom action covering text.

## Heft estimates, not measurements

Use synthesis v1 weights and visible/grouped controls. No ledger entries yet. Estimates below are surface-only planning ranges at 960; assembled window is measured from its DOM later, never by adding these to frame scores. Names get quarter word weight only after present in DN; all consequence copy counts fully. Extra hues, small text, nesting and signals are zero here; any active-access frame cost remains mandatory.

| View | Rest / main estimate | Busiest estimate | Budget and largest cost |
| --- | --- | --- | --- |
| 12 | Absent 0; offered overlay 14–18 | Creation with wrapped guarantee/error 26–29 | Overlay green ≤20, amber ≤30. Territory ~.27 and 70+ words dominate. Keep error as replacement text; do not stack it above the whole form. |
| 40 | One-space page 3–6 | Forty-tab repair 33–39 | Page green ≤25, amber ≤40. 40-choice set saturates choices; ~13 grouped controls, 145 weighted words, .32 ink imply ~38.8. Cut secondary navigation first. |
| 41 | Single-Profile page 2–5 | Many Profiles with group editing 25–31 | Page green ≤25, amber ≤40. Choices dominate; no browser-state previews. Deletion uses D's separate estimate. |
| 43 | Scoped category page 8–12 | D expanded to named inventory 30–36 | Page green ≤25, amber ≤40. Consequence words and ink area dominate; required losses cannot become tooltip copy. |

Task-window target ≤32, amber allowance ≤45 with reason; projected difficult-window range 38–44 is **unverified**, including active access. Closed surfaces add 0; all frames must meet their calibrated reference +5 at rest and frame green ≤12 for a new default. No calibration, human Felt or Reach result is claimed. Forty-tab repair and deletion may be amber because they are deliberately requested review; everyday states must be green. If measured red, simplify/reflow and remeasure, never rename safety prose as user content or move budgets.

## Refusal risks and first cuts

- **Chrome newcomer:** “Manage Studio Profile” must predict management, “Open … — … Profile” another Window. Refuse if they expect this Window's sign-ins to change. Cut favourite controls before destination words.
- **Arc power user:** moving work may be mistaken for moving sessions. Test replacement with an unsent form; they must predict fresh loads and intact originals before clicking. Cut group ordering before that sentence.
- **65-year-old:** forty links and deletion losses may still read as administration. Test 960 × 700 and large text; refuse at the first wrong action, needed hint or mistaken scope. Cut dates and optional organization controls, not full Profile names or clear/delete consequences.
- **Keyboard/screen reader:** verify heading scope, selected count, filtered-list focus, outcome announcements, Escape return, OS-auth return and shell Revoke reachability. No custom tree/grid shortcuts or forced focus on a destructive action.
- **Privacy:** locked/hidden state must redact underlying DOM, accessible names, live announcements and every launcher/restore record, not just the visible sheet. Gated designs here satisfy the state catalog, not its implementation gates; dormant controls remain absent until those gates pass.
- **API/data:** post-freeze integration needs typed lifecycle/atomic-preflight fixtures, 15 Profiles, 40 tabs, failures, protection states and explicit Profile/site permission scope. These are notes for the integrator, not changes to API.md, settings.js or REQUESTS.md. Current General-space-as-Project-default fixtures must not authorize invalid resume.
- **Blind review pending:** four people must explain what changes and what stays before acting, find the setting without a hint, and recover correctly. A correct click with a wrong expectation refuses that moment. No author forecast substitutes for those first attempts.
