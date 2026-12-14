# Identity cluster — Fable (letter a) — design notes

Views: 12 Create a Profile · 40 Browsing-space binding manager · 41 Profile groups and space resume · 43 Per-Profile
isolation. Fixture names from `kit/data.js`: Profiles **Studio** (ilinca@tessellate.studio), **Personal**
(ilinca.radu@gmail.com), **Halden (client)** (i.radu@halden-bank.eu, managed by Halden Bank IT); spaces General,
Halden onboarding, Async runtime (Studio) · General, Lisbon move (Personal) · Halden SSO (Halden); Project
"Halden onboarding redesign". Module: `views/identity/identity.a.js` + `.css` + `.paths.js` (one module, four views).

## 1. Mechanism — the Profile line

Every identity surface is a **list of Profile lines**: `[mark] Name · account` followed by indented space lines
(`Halden onboarding · last used 2 h ago`) and, where it matters, **one plain sentence of consequence** in body type
("These two windows share Studio's logins."). Exactly one Profile is named at the top of any page that shows
Profile data; a Project is only ever a *space name under a Profile*, never a column or a card. The same lines appear
in two places: a **sheet** (slot `overlay`, 440 px, hung from the address field) when a decision is due *now* — about
to sign in (12), a Project with no space (40), a resume with no destination (41) — and the **Profiles page** (slot
`page`, one column, 640 px max) for everything you manage later (41 list, 43 one Profile, 40 one Project's spaces).
Consequential acts (clear, retire, replace, delete) expand **in place** on that page as a list of what will happen
and two buttons whose labels repeat the object ("Delete Studio and everything listed" / "Keep Studio"). Lists longer
than seven show the five most recent plus a "Find …" field (the seven rule). No grid, no tabs, no dialog, no chips,
no colour except the Profile's own mark (`data-heft=identity`). **Why it beats the obvious alternative** — a Settings
tree with a Profile dropdown plus a Profiles × spaces matrix: the dropdown hides *which Profile am I looking at*,
and the matrix is exactly the bloat §3 bans and the one thing a 65-year-old cannot read. A line reads top-down in
one pass, states scope and consequence in the same breath, and is the same thing in the sheet and on the page, so
the second time you meet it you already know it. B13 answer: **per-Profile surface**, with the sheet as the
inline-in-context entry; no global tree, no scope selector.

Shared rules for every state below: body 15 px, metadata 13 px (nothing under 12); Profile mark is the only hue
(a managed Profile gets the plain words "managed by Halden Bank IT", not a badge); long names truncate at the
line's end with the full name on hover and in the ⋯ menu; every space line names its Profile when its Profile is not
the page heading. The cluster has **no `data-ai-feature` element**: a Steward proposal arrives as an ordinary
Thread message outside this cluster, so AI off changes nothing here (off means gone is trivially true).

## 2. Per view

### 12 — Create a Profile (slot: overlay = the sheet)

Trigger: a sign-in page is in front (`DN` site `gmail`, `slack` or `github` sign-in). The sheet hangs from the
address field's left edge, over the page, which stays interactive: typing in the page's form closes the sheet
(= "Stay in Studio"). Focus enters the first option. `role=dialog aria-modal=false`, announced "Sign-in on Studio.
Three choices." Keys: ↑↓ move, Enter picks, Esc = nothing changes, Tab leaves the sheet into the page.

**Offered at the sign-in moment** (rest)
```
 ┌ accounts.google.com/signin ──────────────────────────────────┐
 │ Keep this sign-in in Studio?                                  │
 │ Studio · ilinca@tessellate.studio · the Profile of this window│
 │                                                               │
 │ ● Yes, stay in Studio                                  Enter  │
 │ ○ Another Profile…      opens this page in its own window     │
 │ ○ A new, empty Profile… nothing is copied from Studio         │
 │                                                               │
 │ Esc · nothing changes                                         │
 └───────────────────────────────────────────────────────────────┘
```
**Continue in current named space** — Enter on the first option. Sheet closes; `announce("Still in Studio")`. No
toast (nothing changed). When the window is a Project space the first line reads "Halden onboarding · Studio ·
the space of this window" so the person sees both names.

**Choose existing** — second option expands the same sheet (no second surface):
```
 │ Open this page in                                     ← Back  │
 │ ○ Personal · ilinca.radu@gmail.com                            │
 │ ○ Halden (client) · i.radu@halden-bank.eu · managed by        │
 │   Halden Bank IT                                              │
 │ It opens in that Profile's General window. This window stays  │
 │ in Studio. Nothing is copied.                                 │
```
Groups appear as plain headings in this list; a "Find a Profile" field appears at eight or more Profiles (seven
rule). No account or signed-in state is read or shown as a hint; the list is names only.

**Create** — third option expands:
```
 │ New Profile                                           ← Back  │
 │ Name   [ Contoso                                   ]          │
 │ Group  [ None ▾ ]            ← only when a group exists        │
 │ It starts empty: no logins, passwords, extensions, history or │
 │ site permissions come from Studio.                            │
 │ [ Create Contoso and open this page there ]                   │
```
The button is disabled until the name has one character and reads the typed name live. Enter in the Name field
= the button.

**Created** — a new window opens in Contoso's General space with a fresh copy of the sign-in URL; the Studio window
stays as it was. Toast (frame, `data-heft=transient`): "This window is Contoso · new, empty Profile" with **Undo**
(closes the window and deletes the empty Profile within the toast's life). `announce` the same. The Project is
untouched; no space is created for it (40 asks later, in its own moment).

**Cancelled** — Esc, or typing into the page, or clicking outside: the sheet leaves, `announce("Nothing changed")`.

Difficult: a 48-character Profile name truncates on the option line and is shown in full under the Name field;
fifteen Profiles → seven rule in "Choose existing".

### 40 — Browsing-space binding manager (slots: overlay for the moment, page for lifecycle)

**No Project space** (rest) — the sheet, at the Project's first browser action (⌘T or a click in Project
"Halden onboarding redesign" that has no space). It never silently uses Studio:
```
 ┌ Project · Halden onboarding redesign ─────────────────────────┐
 │ Which Profile should this Project browse with?                │
 │ A Project browses in a space of its own window. The space     │
 │ uses one Profile's logins, history and extensions.            │
 │ ○ Studio · ilinca@tessellate.studio       this window's Profile│
 │ ○ Personal · ilinca.radu@gmail.com                            │
 │ ○ Halden (client) · i.radu@halden-bank.eu                     │
 │ ○ No space yet · browse in Studio's General window            │
 │ The space will be called Halden onboarding redesign. Rename   │
 │ later. [ Make the space ]              Esc · nothing changes  │
 └───────────────────────────────────────────────────────────────┘
```
Nothing is pre-selected; focus is on the list, Studio first, labelled "this window's Profile". Enter on a Profile =
Make the space. The result opens the new space's window; toast "Halden onboarding redesign now browses in Studio ·
Undo" (undo retires the empty space). Choosing "No space yet" opens General and nothing is remembered.

Lifecycle states live on the **Project spaces page** (slot page), reached from the Project button menu → "Where this
Project browses", from any space line's ⋯ on a Profile page, and from Settings search / palette "Where Halden
onboarding redesign browses".

**One space**
```
 ← Profiles
 Where Halden onboarding redesign browses
 Resume opens Halden onboarding · Studio.                               [ Change ]

 Studio · ilinca@tessellate.studio
    Halden onboarding            last used 2 h ago · 1 window      [ Open window ] ⋯

 Add a space on another Profile…
```
Quiet on purpose: one Profile line, one space line. The backing Profile is still in text.

**Several spaces** (two on Studio, one on Halden; needs a data request, see § 6)
```
 Studio · ilinca@tessellate.studio
    Halden onboarding            last used 2 h ago · 1 window      [ Open window ] ⋯
    Halden onboarding — reviews  last used Thu 22 Oct              [ Open window ] ⋯
    Two windows, one set of logins: both use Studio's.
 Halden (client) · i.radu@halden-bank.eu · managed by Halden Bank IT
    Halden onboarding (bank)     last used yesterday               [ Open window ] ⋯
```
"Open window" focuses the space's window or opens it; it never changes this window. The ⋯ menu: Open window ·
Make this the resume space · Rename · Replace with a space on another Profile… · Retire this space…

**General space** — appears under its Profile as `General · ordinary browsing, no Project`; it is a valid resume
target: "Resume opens General · Studio" with the same Change button.

**Temporarily unavailable** — the Profile line changes, its spaces lose their buttons:
```
 Halden (client) · not available right now
    Halden onboarding (bank)     paused
    Its window is paused: no browsing, downloads or extensions until Halden (client) is back.
    Nothing is moved to another Profile.                 [ Add a space on another Profile… ]
```
**Wrong-Profile repair** — ⋯ → "Replace with a space on another Profile…" expands under the space line:
```
    Replace Halden onboarding (Studio) with a new space on
    ○ Personal · ilinca.radu@gmail.com   ○ Halden (client) · i.radu@halden-bank.eu
    The new space starts empty. Logins and history never move between Profiles.
    [ Make the new space ]  [ Keep things as they are ]
```
After making it, the new space line shows one follow-up sentence: "New and empty. Open fresh copies of pages from
Halden onboarding here: [ Choose pages… ] · then [ Retire Halden onboarding (Studio) ]". Choose pages lists the old
space's open tab titles as checkboxes (seven rule) and opens them in the new window as new loads.

**Retired** — ⋯ → "Retire this space…" expands: "Retire Halden onboarding? Its 1 window (14 tabs) closes. 1 saved
link rule and 3 Glance archives stop pointing here. Nothing is deleted. [ Retire Halden onboarding ] [ Keep ]". The
retired line stays for the session: `Halden onboarding · retired · 1 window closed, 1 link rule paused ·
[ Bring back ]`, and "Resume opens" moves to the next usable space or reads "nothing yet".

**Profile deletion preflight / Profile deleted** — identical to 43's (one place, one text); this page only links
"Delete Studio… (on Studio's page)" from the Profile line's ⋯.

Keys: Tab walks lines and buttons in reading order; Enter on a space line = Open window; ⋯ opens with Enter or
Shift+F10 and is a `DK.menu`; Esc collapses an expansion (= Keep). Minimal level: this view is absent (no Projects).

### 41 — Profile groups and space resume (slot: page; the sheet for "needs a default")

**Single Profile** — the Profiles page *is* Studio's page (43) with heading "Studio · your only Profile" and a last
line "New Profile…". No group, search, favourite or list scaffolding exists.

**Few Profiles** (2–7, rest)
```
 Profiles
 [S] Studio            ilinca@tessellate.studio          this window   ⋯
     General · Halden onboarding · Async runtime
 [P] Personal          ilinca.radu@gmail.com                           ⋯
     General · Lisbon move
 [H] Halden (client)   i.radu@halden-bank.eu · managed by Halden Bank IT ⋯
     Halden SSO
 New Profile…                                            Hidden spaces…
```
A Profile line opens its page (43). ⋯: Open a window · Pin to top · Put in a group… · Rename · Delete….
"Hidden spaces…" is always present and neutral (43, gated): it asks for a password before any name.

**Many Profiles** (≥ 8) — a "Find a Profile" field under the heading; pinned first, then the five most recent;
"All 15 Profiles" expands the rest (seven rule). Typing filters live; ↓ moves into the list.

**Grouped** — groups are plain headings in the list ("Clients"), each line unchanged. One sentence under the page
heading whenever any group exists: "Groups only sort this list. Profiles in a group stay fully separate." Group ⋯:
Rename group · Remove group (lines stay).

**Project resume available** — on the Project spaces page (40) the first line reads "Resume opens Halden onboarding
· Studio" and the frame's Project button menu first item reads **"Resume in Halden onboarding · Studio"** (request
R-a2 for the menu item; until then the page line alone). It focuses or opens that space's window; silent because the
destination was on the label.

**Project resume needs a default** — the 40 sheet with the first sentence swapped: "Halden onboarding redesign
has no space to resume into. Which Profile should it browse with?" Retired spaces are listed above the Profiles as
`○ Bring back Halden onboarding · Studio`. Never pre-selects; never inherits the active Profile.

**Other Project spaces** — the sheet and the resume line end with "Other spaces are not touched." Resume opens one
window; Async runtime and Lisbon move stay as they are.

**Profile resume available** — a row on the Profile's page (43): "Last time, Studio had 3 windows (41 tabs) open.
[ Reopen Studio's windows ]". Only Studio's spaces reopen; nothing signs in again; the current window is untouched.

**Nothing to resume** — the same row: "Nothing to reopen for Personal. [ New window in Personal ]".

**Temporary Profile unavailability** — list line `[H] Halden (client) · not available right now`, no ⋯ except
"Add a space on another Profile…"; its spaces say "paused". A resume into another Profile is not offered.

**Deletion** — one text, on the Profile's page (43 preflight). From this list, ⋯ → Delete… navigates there.

Keys: Tab through lines; Enter opens; type-ahead when the Find field is present (focus starts in the list, `/` moves
to Find so browser shortcuts are not swallowed); Esc clears Find. New chords: none.

### 43 — Per-Profile isolation (slot: page)

**Scoped list** (rest) — the Studio page. Every row is label · value sentence · one action. No boxes.
```
 ← Profiles
 [S] Studio · ilinca@tessellate.studio
 Everything here belongs to Studio only. Personal and Halden (client) have their own pages.

 Spaces        General · Halden onboarding · Async runtime
               Three windows, one set of logins, history and extensions.         [ Where Projects browse ]
 Storage       1.2 GB · logins and site data 310 MB · cache 840 MB                 [ Clear… ]
 Sites         14 sites have permissions in Studio                                 [ Sites ]
 Extensions    6, the same in every Studio window                                  [ Extensions ]
 History       kept for Studio only                                                [ History ]
 Downloads     list kept for Studio only · files are in your Downloads folder      [ Downloads ]
 Reopening     Last time Studio had 3 windows (41 tabs) open                       [ Reopen Studio's windows ]
 Browser frame Same as default · Tab strip                                         [ Change ]
 Colour        Studio's colour on the frame: On                                    [ Turn off ]
 Protect       Not locked                                                          [ Lock settings ]
 Delete Studio…
```
**Same-Profile spaces** — the Spaces row's sentence ("Three windows, one set of logins…") is permanent; where a
list shows space labels (History, Downloads) the heading repeats "in Studio — all three spaces share these".

**Storage usage** — plain sizes, three named kinds, no developer words. Managed Profile adds the sentence
"Managed by Halden Bank IT · extensions locked" under its heading.

**Clear data** — Clear… expands under Storage:
```
 Storage   Clear from Studio:  [x] Logins and site data 310 MB — signs you out of 23 sites in all three
                                   Studio windows   [ ] Cache 840 MB   [ ] History
           Personal and Halden (client) are not affected.
           [ Clear what is ticked ]  [ Keep ]
```
**Permissions** — Sites replaces the page body (the back arrow returns):
```
 ← Studio
 Sites with permissions in Studio
 The same site may have other permissions in Personal. That is fine; they are separate.
 [ Find a site                 ]
 figma.com          Microphone  [ Ask ▾ ]   Camera  [ Block ▾ ]
 meet.google.com    Microphone  [ Allow ▾ ] Camera  [ Allow ▾ ]
 … five most recent, then "All 14 sites"
```
Each select is `data-setting="site.permissions"`, accessible name "Microphone for figma.com"; change → toast
"Microphone for figma.com: Allow · Undo".

**Extensions** — same pattern: "Extensions in Studio — on in every Studio window, not in Personal unless installed
there" + six lines `name · on/off`. Halden (client): "Managed by Halden Bank IT: extensions cannot be changed."

**History and downloads** — rows link to 60/61 scoped to Studio; the heading there repeats the scope line. No
"all Profiles" anywhere; nothing on this page lets you leave Studio except "← Profiles".

**Session restore** — the Reopening row; it restores only Studio's windows (41's Profile resume).

**Ephemeral contexts (later, gated)** — one row when the flag is on: "Private windows · one shared set for Studio,
cleared when the last one closes. Guest windows belong to no Profile." No action.

**Personas (later, gated)** — not drawn: the object name is banned in `vocabulary.json`. Needs a plain name first
(request R-a3, proposal "Site sign-ins"); it would be one row under Spaces: "Site sign-ins · 2 · each keeps its own
cookies; history, passwords and extensions stay Studio's" + "Sign out everywhere in this one".

**Protected Profile (later, gated)** — Lock settings expands under Protect:
```
 Protect   ○ Not locked   ○ Locked   ○ Hidden and locked
           A lock protects Studio from casual use of your Mac while it is open. It does not protect
           against anyone with your password, other programs, websites or the network. Downloaded
           files stay ordinary files.
           Lock again when: Dunton reopens · Mac sleeps or locks · after [ 15 min ▾ ] away   (always)
                            [ ] when I switch to another space (after 30 s)
           [ Lock Studio now ]
```
**Locked Profile** — in every list the line is `[S] Studio · locked · [ Open with password ]` and nothing else: no
count, titles or thumbnails. Its own page shows only the heading and the password field. Windows, tabs, Glances
and reopen records lock and open together.

**Hidden and locked Profile** — absent from this list, launchers, search, recents and resume. "Hidden spaces…" at the
foot of the Profiles page asks for the password first, then shows the Profile line.

**Temporarily unavailable Profile** — the Profile page body is replaced by: "Halden (client) is not available right
now. Its 1 window is paused: no browsing, downloads or extensions until it is back. Nothing is moved to another
Profile. [ ← Profiles ]".

**Profile deletion preflight** — Delete Studio… expands at the foot of the page (no dialog; the page is the list):
```
 Delete Studio?  This cannot be undone. It removes from this Mac:
 • Studio's logins, passwords, history, cache and site permissions
 • 3 spaces — General, Halden onboarding, Async runtime — their 3 windows and 41 tabs close
 • 4 Glance archives and 2 saved link rules that point to Studio
 • The note of which space each saved page came from (the page's Project copy stays)
 Projects Halden onboarding redesign and Async runtime evaluation stay and will ask for a Profile next time.
 Downloaded files stay in your Downloads folder.  [ ] Also delete Studio's 3 downloaded files
 [ Delete Studio and everything listed ]   [ Keep Studio ]
```
The Delete button is the cluster's only non-identity hue. Focus lands on "Keep Studio".

**Profile deleted** — back on the Profiles page; the Studio line is gone; `announce` and a plain line for the session
under the heading: "Studio was deleted. Nothing points to it any more." No Undo (total teardown, said beforehand).

Keys: Tab in reading order; Enter on a row's action; Esc collapses any expansion (= Keep); `←` on the heading is a
link (Backspace does nothing — browser habit). Minimal level: "Where Projects browse" and the Project sentence in
the preflight are absent.

## 3. Moments of need (settings rows)

Only one row names my views: `site.permissions` (owners 04, **43**). I also offer `profile.colour` and
`frame.profile` in place because they belong on a Profile's page. All three go in `identity.a.paths.js`.

| Row | When | Where in place | Pointer | Keys |
| --- | --- | --- | --- | --- |
| `site.permissions` (primary for 43) | "Let it use the microphone" after a denied prompt; or auditing what a site may do in Studio | 43 Permissions: Sites list, the select on the site's line | Profiles page → Studio → **Sites** → `Microphone for figma.com` ▾ → Allow (3 steps from the page; 2 from Studio's page) | F6 to page, Tab to **Sites**, Enter, Tab to the select (Find is skipped unless typed into), ↓, Enter |
| `profile.colour` | "Why is my browser green?" (secondary; primary is the frame's context menu) | 43 Colour row: "Studio's colour on the frame: On · Turn off" | 1 step on Studio's page | Tab to **Turn off**, Enter |
| `frame.profile` | "Studio should use vertical tabs" | 43 Browser frame row: "Same as default · Tab strip · Change" → four radios with the frame names | 2 steps | Tab to **Change**, Enter, ↓ to Vertical tabs, Enter |

Every change goes through `ctx.settings.set(id, value, { scope, say })`; the toast carries Undo; the row shows value
and source ("Same as default · Tab strip"). Backstop: palette "Site permissions", "Profile colour on the frame",
"Browser frame for this Profile" already exist in `settings.js`; Settings search finds the Studio page by "Studio",
"profile", "clear data", "delete profile", "microphone".

## 4. Per frame

- **Page** (40, 41, 43): one column, 640 px max, centred under the chrome, 24 px gutters; at 960 × 700 the column
  is the window minus gutters and action buttons stay on the line (labels truncate first). No change across frames.
- **Sheet** (12, 40 no-space, 41 needs-default): width `min(440, window − 32)`; left edge = `shell.address.rect`
  left, top = address bottom + 6. **Sidebar only**: the address lives in the sidebar, so the sheet's left edge is the
  sidebar's right edge + 8 and its top is the address top (it floats over the page, never inside the sidebar).
  **One row**: hangs under the single row like a dropdown. **Vertical tabs / Tab strip**: as drawn.
- Frame identity plate (Profile mark) is the frame's; the sheet and page repeat the Profile name in text so nothing
  depends on the plate.

## 5. Heft, measured (build 2026-10-29, API 1.1; `ledger/heft.jsonl`, Cream comfortable; 960 in brackets)

| View · state | Surface | Measured | Note |
| --- | --- | --- | --- |
| 12 quiet (no sheet; General space) | window | 9.5–10.8 across frames | passes the rest rule in all four frames, both configs |
| 12 offered | overlay ≤ 20 | 6.3 [11.8] | words ≈ 41 |
| 12 existing-many (15 Profiles, grouped) | overlay | 15.6 [26.7 amber] | amber at 960 only: the sheet's territory share of a small window; five rows + Find already applied |
| 40 one-space (quiet) · several | page ≤ 25 | 0.8 · 6 | |
| 40 no-space (task, the sheet) | overlay | 14.9 [23 amber] | amber at 960: territory of a 440 px sheet in a 960 window; four Profile lines + "No space yet" |
| 40 repair · retired · unavailable | page | 17.1 · 4.9 · 7.4 | |
| 41 few (quiet) · many · grouped | page | 6 · 18.8 · 13.3 | |
| 41 resume (task) · resume-default | page · overlay | 3.2 · 14.1 [22.3 amber] | same sheet as 40 no-space |
| 43 scoped (quiet) · clear (task) | page | 18.7 · 24 | words ≈ 120 is the standing cost |
| 43 delete preflight (heaviest state) | page | 22.4–25 [25.5–25.6 amber] | amber at 960 vtabs/sidebar: the list of what is destroyed; nothing to cut without hiding a consequence |
| 43 storage · permissions · protect · sign-ins | page | 20.6 [25.5 amber sidebar 960] · 5.1 · 4.8 · 6.5 | |

Window with a task surface open: worst 35.3 (43 scoped, sidebar 960 heaviest), amber ≤ 45. Nesting depth 0 everywhere.
Reach (pending Cold find): `site.permissions` 100 · `frame.profile` 100 · `profile.colour` 95 · `protect.relockOnSwitch` 95 ·
`project.defaultSpace` 80. `gone.cjs`: 0 problems (the cluster has no AI element). `verify.cjs`: 1104 checks, 0 problems.

**Build departures from the design** (contract, founder decision or a measure forced each):
- 12: the third option is "Something new…" and first asks Profile or Sign-in (`createChoice`, founder 2026-10-28); states `new` and
  `create-signin` added. The quiet state is `quiet` (no sheet) in Studio's General space, where a Gmail sign-in lives; with the
  sheet as the quiet state, and in a Project space, the frame alone fails the rest rule in heaviest config (R-12a-1).
- 43: Sign-ins row and page added (founder). Browser frame and Colour rows sit right under Spaces so every setting is within
  eight Tab stops; Protect is a sub-page for the same reason. The quiet "What is this?" and "What comes back?" toggles are gone
  (the Storage and Reopening states show the explanation instead): fewer controls at rest.
- 41: `project.defaultSpace` is offered as inline radios in the resume state (one step, the label carries the need words); the
  "Resume in <space> · <Profile>" item is a `menu: 'project'` frame hook (integrator R-a2).
- 40: the no-space sheet uses the Project "Talk: local-first browsers" (the fixture Project without a space of its own).
Requests filed: R-12a-1 (rest rule vs a Project space in heaviest config).

## 6. Risks, cuts and requests

1. **The sign-in sheet steals focus mid-task** (12). A reviewer may call Enter-on-arrival a wrong first action.
   Cut first: drop focus capture — the sheet renders, focus stays in the page, ↓ or click enters it; then shrink to a
   one-line `chrome-band` "Signing in on Studio · Another Profile ▾" if still refused.
2. **Two pages for one topic** (40's Project spaces page beside 43's Profile page). Cut: fold 40's lifecycle into the
   Spaces row of each Profile page plus the Project button menu item; keep only the sheet for the no-space moment.
3. **Deletion without a dialog** (43). Jakob's law says confirm in a dialog; I chose the page to keep words within
   budget and avoid a scrim over a list the person needs to read. If refused: move the same text into `dialog`,
   accept amber on Words (≈ 36 → trim bullets to counts: "3 spaces, 3 windows, 41 tabs").
4. **Words on the Studio page** (≈ 120) — the biggest standing cost. Cut: drop the History and Downloads rows into
   one line "History and downloads · kept for Studio only"; drop the Reopening row when nothing is recoverable.
5. **"Resume" wording** may read as a Project action to a Chrome newcomer; test "Open Halden onboarding redesign in
   Halden onboarding · Studio" in Cold find and keep whichever scores.
6. **Gated states**: Protected/Locked/Hidden are drawn minimally per the sitemap's "later layer"; Personas are not
   drawn (banned word).

Requests for `core/REQUESTS.md` (to file when the API freezes): **R-a1** `data.js`: a second Studio space for Project
halden ("Halden onboarding — reviews") and a Halden (client) space for the same Project, so "several spaces, two
sharing one Profile" is real data; counts for windows/tabs/Glance archives/link rules per Profile for the preflight;
a 15-Profile fixture flag for the many state. **R-a2** frame: Project button menu first item "Resume in <space> ·
<Profile>" driven by the Project's resume target. **R-a3** vocabulary: a plain name for Personas before 43's row is
built. **R-a4** `shell.address.rect` in Sidebar-only frame must report the sidebar address field so the sheet can
hang from it.
