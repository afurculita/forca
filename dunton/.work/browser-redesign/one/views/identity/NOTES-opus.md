# Identity cluster · Opus (letter d) · "One box is one Profile"
Views `12-create-profile`, `40-space-binding`, `41-profile-groups`, `43-isolation`. Design only; code waits for API 1.
World: `DN`.
## 1. Mechanism
**One box is one Profile.** On every identity surface, the only thing drawn with an edge is a Profile. The box
header is the Profile mark, name and account. Everything inside the box shares that Profile's sign-ins, passwords,
extensions, history and site data. Spaces are plain lines inside their Profile's box and never appear outside it.
Groups and Projects are words (a heading, a title), never boxes. Every action sits inside the box it changes and
names its destination. Every consequence is listed inside the box it hits; what survives is listed under the box,
outside it. The frame's plate (mark · Profile · space) is the same box at its smallest. The box appears four ways:
12 shows the new, empty box being made; 40 shows the boxes that hold one Project's spaces; 41 is the list of boxes;
43 is one box opened up as a whole page.

**Why it beats the obvious alternative.** The obvious design is a settings tree plus a Profiles × Projects table,
or a Profile badge on every row. A table makes you read across two axes, and a column per Project reads as "a
Project is an identity". That is the B13 matrix, the worst case for the 65-year-old. Badges add a signal and words
to every row and say nothing about sharing. The box shows sharing by containment (Common Region): two spaces in one
box plainly share; two boxes plainly do not. It costs one neutral border per open Profile, keeps nesting at depth
1, and needs no sentence once seen: same box, same sign-ins.

**Grammar** (the build contract for `views/_shared/d.identity.{js,css}`):

| Thing | Drawn as | Never |
| --- | --- | --- |
| Profile, open | `box`: 1 px neutral border, radius 10, page background; header = `DK.mark` 20 px (`data-heft=identity`), name 15 px semibold, account 13 px muted | a coloured edge or stripe; its own fill; inside another container |
| Profile, closed | `profileLine`: mark, name, one meta phrase, chevron; no border | a border |
| Space | `spaceLine` inside its box: name, state words on the right; 40 px tall; the whole line opens or focuses its window | outside its box; a border or fill |
| Group | 13 px semibold muted heading with a count | a border, fill or tint |
| Truth line | 13 px muted, inside a box that holds 2+ spaces: "These 3 share sign-ins, passwords, extensions and history." | outside the box |
| Unavailable | the same box, dashed 1.5 px border, muted content | a warning colour |
| Locked | header, lock glyph and one button only | any title, count, thumbnail or space name |
| Being destroyed | border turns `danger`; inside = what goes; under it = what stays | a modal |

A surface about one Profile (the 43 page) is that Profile's box. Overlays and the band hold closed Profile lines,
so they hold no box. Nesting stays at depth 1 everywhere.

**Five surfaces, shared by the four views.** `band` (chrome-band, 12 only). `picker` (one overlay, "which
Profile": 12 choose, 40 no space, 41 needs a default). `profiles page` (`dunton://profiles`, 41). `project spaces
page` (`dunton://project/<id>/spaces`, 40, with Project resume at its head for 41). `profile page`
(`dunton://profiles/<id>`, 43; the deletion preflight lives here and 40 and 41 send you to it). Retire, clear and
delete confirm inline, in the box line they affect. No dialogs in this cluster.

**Keys.** No new global keys. On my pages, `/` focuses "Find a Profile" when focus is on the page and not in a
field. A list is one Tab stop with ↑/↓ inside (roving tabindex). → or Enter opens a closed Profile; ← closes it.
Enter on a space line opens its window. Shift+F10 or ⋯ opens the line menu. Esc closes the nearest inline confirm
or overlay and returns focus to the control that opened it. Palette: "New Profile", "Profiles", "Studio settings",
"Resume Halden onboarding redesign", "Lock protected spaces now".
## 2. Per view
### 12 · Create a Profile (`rest: offered`, `main: create`, familiar `chrome`)
**Trigger.** A known account-chooser page ("Use another account", "Add account") on a site where this Profile
already holds a sign-in (`signIns`), or "Open in another Profile" from a link or tab menu. Never on a timer, never
on Project creation. At most once per site per Profile.

**Offered at the sign-in moment** · chrome-band. Focus stays in the page so typing is not lost. `aria-live` polite:
"Signing in to another account? Choices are in the bar above the page. Press F6." F6 lands on the first button.
```
│ [S] Studio · Halden onboarding   accounts.google.com/AddSession                    (frame) │
│ Signing in to another account? Anything you sign in to here is shared by all 3 Studio      │
│ spaces.   [ Sign in here, in Studio ]  [ Use another Profile ▾ ]  [ New Profile… ]       ✕ │
│                       Google · Sign in · Email or phone [__________]           (the page)   │
```
The three buttons are one `data-choice-set` (Hick: three). ✕ is "Close" (= Cancelled). The first button's
accessible name is "Sign in here, in Halden onboarding · Studio". With one Profile, "Use another Profile" is
absent. Tab/Shift+Tab across the three, Enter, Esc closes.
- **Continue in current named space** · the band closes and focus goes into the page's email field. Announce
  "Staying in Halden onboarding · Studio." Stored: only "don't offer again on accounts.google.com in Studio".
- **Cancelled** · band gone, focus back where it was, announce "Nothing changed." Nothing stored.

**Choose existing** · picker under "Use another Profile", focus on the first line.
```
                   ┌ Open this page in another Profile ─────────────────┐
                   │ [P] Personal · General                       ›     │
                   │ [H] Halden (client) · Halden SSO             ›     │
                   │     Managed by Halden Bank IT                      │
                   │ Opens in a new window. This window stays in Studio.│
                   └────────────────────────────────────────────────────┘
```
A listbox: ↑/↓, Enter. Each line is the plate form, Profile · its General space. No account emails, no "signed in
to Google": account state is never shown as a reason. Groups are plain headings in the list. Past 6 Profiles,
"Find a Profile" leads and has focus; pinned, then recent, at most 6 lines. Enter opens a new window in that space
with the same URL, fresh. The current window is untouched.

**Create** · picker under "New Profile…". The overlay edge is the new box (nothing nested inside it).
```
                   ┌ [F] Name  [ Freelance____________ ] ───────────────┐
                   │     Group [ None ▾ ]  optional                     │
                   │ Starts empty. Nothing comes from Studio: no        │
                   │ sign-ins, passwords, extensions, history or site   │
                   │ permissions.          General      its first space │
                   │                              [ Cancel ] [ Create ] │
                   └────────────────────────────────────────────────────┘
```
Focus in Name ("Name of the new Profile"). The mark preview takes the name's first letter and the next free shape
and texture as you type. Enter = Create. Empty name: "Give it a name" under the field (Create stays enabled).
Group offers existing groups and "New group…". Esc goes back to the band. Failure: "Couldn't create Freelance:
this Mac is out of space. Nothing was changed. [Try again]".

**Created** · a new window on the new Profile's General space, same URL, fresh. Its band, once:
```
│ [F] Freelance · General is a new, empty Profile. Your Studio window is unchanged.        ✕ │
```
Focus goes to the email field; the sentence is announced. No Project space, no rule, nothing tied to Halden
onboarding redesign.
### 40 · Space binding manager (`rest: one-space`, `main: several-spaces`, familiar `new`)
Project spaces page, from the Project menu ("Spaces…"), Project settings, a box line's ⋯, or a route-repair link.
Every state shares the head "Halden onboarding redesign › Spaces" and the lead "Each space belongs to one Profile.
The Profile holds the sign-ins."

**No Project space** · picker at the first browser action of a new Project. No preselection: focus starts on the
question; ↓ enters the list.
```
                   ┌ Which Profile should Q1 hiring sign in with? ┐
                   │ [S] Studio            new space "Q1 hiring"  │
                   │ [P] Personal          new space "Q1 hiring"  │
                   │ [H] Halden (client)   new space "Q1 hiring"  │
                   │ Or for now: browse in General · Studio  ›    │
                   └──────────────────────────────────────────────┘
```
Choosing makes the space and opens its window. Toast "Made Q1 hiring on Studio" [Undo] (removes the empty space).
On the page, the same state reads "No space yet. That's normal for a new Project." above the same lines.

**One space** (quiet)
```
 ┌ [S] Studio   ilinca@tessellate.studio ───────────────────────── ⋯ ┐
 │ Halden onboarding                                    this window  │
 └───────────────────────────────────────────────────────────────────┘
   [ Add a space… ]
```
The header name links to the 43 page; ⋯ = "Studio settings", "Delete Studio…". Line ⋯ = "Rename", "Use another
Profile…", "Retire…", "Resume here by default".

**Several spaces** (main) · two of the Project's spaces on Studio, one on Halden (client).
```
 ┌ [S] Studio   ilinca@tessellate.studio ───────────────────────── ⋯ ┐
 │ Halden onboarding                                    this window  │
 │ Halden research                              2 windows · 1 h ago  │
 │ Both share Studio's sign-ins, passwords, extensions and history.  │
 └───────────────────────────────────────────────────────────────────┘
 ┌ [H] Halden (client)   i.radu@halden-bank.eu ─────────────────── ⋯ ┐
 │ Managed by Halden Bank IT · extensions locked                     │
 │ Halden staging                                       3 days ago   │
 └───────────────────────────────────────────────────────────────────┘
```
Enter on a line focuses or opens that space's own window ("Open Halden research · Studio"). Never this window.
- **General space** · Q4 pricing page has no space of its own and uses General on purpose. Above one Studio box:
"Q4 pricing page has no space of its own. It browses in:"; the box line reads "General · Studio's everyday
browsing · no Project · used by 3"; under the box, `[ Give it its own space… ]`.

**Temporarily unavailable** · dashed box, muted lines, no "move" anywhere.
```
 ┆ [H] Halden (client) can't be opened right now ───────────────────┆
 ┆ Halden staging                              paused · 1 window    ┆
 ┆ Its window is paused and links that open here wait. Everything   ┆
 ┆ comes back as it was when Halden (client) returns.  [ Try again ]┆
```
The only other path is the page's "Add a space…", an explicit new space.

**Wrong-Profile repair** · line ⋯ → "Use another Profile…". The page body becomes the plan; each change shows in
the box it touches.
```
 Use another Profile for Halden onboarding · Pages reopen fresh in the new space. Sign-ins don't come along.
 ┌ [H] Halden (client) ▾ ────────────────────────────────────────────┐
 │ + Halden onboarding                               new space       │
 │ Reopen here, signed out:                                          │
 │ [x] Onboarding v3 · Flows        [x] Mobile onboarding · comp…    │
 │ [ ] HAL-219 Decide the vendor…   Show all 40 ▸                    │
 └───────────────────────────────────────────────────────────────────┘
 ┌ [S] Studio ───────────────────────────────────────────────────────┐
 │ Halden onboarding         [x] retire after the new space opens    │
 └───────────────────────────────────────────────────────────────────┘
 [ Cancel ]                                 [ Make it and reopen 2 pages ]
```
The select lists the other Profiles only. Pinned and the last 5 active pages start ticked; 40 tabs fold behind
"Show all 40". Toast "Halden onboarding is now on Halden (client). Old space retired." [Undo] (un-retires the old
space; the new one stays and is named).

**Retired** · the confirm opens under the line; afterwards a muted line stays inside the box.
```
 │ Retire Halden research? Closes 2 windows. Its 3 Glance archives    │
 │ stay readable. 1 link rule stops: halden-bank.eu → Halden research.│
 │ [ Keep ]  [ Retire ]                         Change that rule ›    │
 │ (after) Retired 27 Oct: Halden research · not used for links or resume │
```
"Change that rule" opens 24 filtered to that rule. Retiring never moves archives or rules.
- **Profile deletion preflight** · box ⋯ → the shared preflight on the 43 page (below).
- **Profile deleted** · this page shows the No Project space state with "Its space on Studio went with Studio."
- **Active Run (Acts on)** · a line in use shows "A Run is using this space" (`data-ai-feature=runs`); retire and
  delete name it first ("Stops the Run on Halden onboarding"). With Acts off the line does not exist.
### 41 · Profile groups and resume (`rest: few-profiles`, `main: many-profiles`, familiar `chrome`)
Profiles page; head "Profiles" with `[ New Profile… ]` on the right.

**Single Profile** · no search, no groups, no pins, no "Hidden spaces" (unless protection is on).
```
 Profiles                                                   [ New Profile… ]
 ┌ [S] Studio   ilinca@tessellate.studio ───────────────────────────── ⋯ ┐
 │ General                                                   2 windows   │
 │ Halden onboarding                                       this window   │
 │ Async runtime                                           25 min ago    │
 │ These 3 share sign-ins, passwords, extensions and history.            │
 └───────────────────────────────────────────────────────────────────────┘
   Want separate sign-ins? A new Profile starts empty.
```
**Few Profiles** (rest, DN's three) · all three boxes open: the window's Profile first, then by last use. Personal
holds General and Lisbon move with its truth line; Halden (client) holds Halden SSO and its policy line. Groups and
pins live only in each header's ⋯ ("Add to a group…", "Pin to top"); nothing on the page shows them.

**Many Profiles** (main, 15) · boxes close to lines; pinned first; groups closed; "Find a Profile" leads.
```
 Profiles                         [ Find a Profile   / ]      [ New Profile… ]
 Pinned
   [S] Studio                 this window · 3 spaces                    ›
   [H] Halden (client)        1 space · Managed by Halden Bank IT       ›
   [A] Acme (client)          2 spaces · yesterday                      ›
 Clients · 7                                                            ▸
 Studio team · 3                                                        ▸
 Home · 2                                                               ▸
```
Typing filters by Profile, group, account and space name. A space hit shows its Profile line with that space under
it ("Acme (client) › Acme portal"). Enter on a Profile line opens its box in place.
- **Grouped** · one group open at a time. The open heading "Clients · 7 ▾" is followed, the first time only, by
"Groups only sort this list. Profiles in a group share nothing.", then its 7 Profile lines. Heading ⋯ = "Rename
group", "Remove group (Profiles stay)", "Move up", "Move down".
- **Project resume available** · head of the Project spaces page; 03, 07 and 13 reuse this exact button:
`[ Resume in Halden onboarding · [S] Studio ]` with "Focuses its window. Other windows stay as they are." beside
it. Silent after: focus moves to that window; announce "Halden onboarding · Studio".
- **Project resume needs a default** · "Halden onboarding redesign has nothing to resume: Halden research was
retired." Then, only if a default exists, `[ Resume in Halden onboarding · [S] Studio ]` "this Project's default";
otherwise `[ Pick a space… ]`, which opens the picker.
- **Profile resume available** · a line inside the box, only when that Profile has no open window:
`│ Reopen Studio's last session: 3 windows from Mon 18:40   [ Reopen ] │`. It sits inside Studio's box, so it
can only touch Studio's spaces. Next to the Project button, the scope difference is visible: Project resume names
one space; Profile resume sits inside one box.
- **Other Project spaces** · after a resume, the other lines say "not reopened" ("Halden staging · not
  reopened"). Each opens only from its own line.
- **Nothing to resume** · box line "Nothing to reopen. [ New window in General ]"; Project head "Nothing to resume
  yet. [ New View in Halden onboarding · Studio ]".
- **Temporary Profile unavailability** · the dashed box from 40; lines read "can't resume until Halden (client)
  returns". No resume into another Profile is offered.
- **Deletion** · header ⋯ "Delete Halden (client)…" → the shared preflight.
### 43 · Per-Profile isolation (`rest: scoped-list`, `main: clear-data`, familiar `chrome`)
Profile page. The page is the box. Every sub-list starts with its scope ("Studio › Site permissions").

**Scoped list** (rest)
```
 ┌ [S] Studio   ilinca@tessellate.studio      (‹ Profiles above)  [ Studio ▾ ] ┐
 │ Everything here is Studio's only. Its 3 spaces share all of it.          │
 │ Spaces                       General · Halden onboarding · Async runtime ›│
 │ Sign-ins and site data       1.2 GB · signed in to 6 sites               ›│
 │ Site permissions             38 sites                                     ›│
 │ Extensions                   4                                            ›│
 │ History and downloads                                                     ›│
 │ Reopen last session          3 windows from Monday                        ›│
 │ Delete Studio…                                                            │
 └──────────────────────────────────────────────────────────────────────────┘
```
`Studio ▾` switches scope, one Profile at a time. Its menu ends "Each Profile keeps its own. There is no combined
view." That is where people look for "All Profiles", so the answer sits there and nowhere else. A section replaces
the list inside the box, with "‹ Studio" to go back (the System Settings habit).
- **Same-Profile spaces** · "Studio › Spaces": the three space lines, then "These spaces share every item on this
page. A space sorts windows and links; it keeps no data of its own. Need separate sign-ins? [ New Profile… ]".

**Storage usage**
```
 │ Studio › Sign-ins and site data                                   1.2 GB │
 │ Signed in to Google Workspace, Figma, Linear, Slack, GitHub, Claude      │
 │ Saved site data   840 MB   what sites keep, including sign-ins           │
 │ Faster loading    310 MB   copies of pages and pictures                  │
 │ Offline apps       48 MB   sites that work without internet              │
 │ Biggest: figma.com 410 MB · linear.app 96 MB          See all 214 sites ›│
 │ [ Clear… ]                                                               │
```
**Clear data** (main) · the confirm replaces the Clear button inside the box; "not touched" sits under the box.
```
 │ Clear from Studio:  [x] Saved site data and sign-ins  [x] Faster loading  [ ] Offline apps │
 │ You'll be signed out of Google Workspace, Figma, Linear, Slack, GitHub and Claude in all   │
 │ 3 Studio spaces.                               [ Cancel ]  [ Clear 1.15 GB ]               │
 └────────────────────────────────────────────────────────────────────────────────────────────┘
   Personal and Halden (client) are not touched.
```
Ticks start on the type the person came from. Focus starts on Cancel. After, in place: "Cleared 1.15 GB from
Studio. You're signed out of 6 sites." No Undo; the confirm said what goes.

**Permissions** · arrives scrolled to the site the person came from (site settings → "All of Studio's site
permissions").
```
 │ Studio › Site permissions        Studio's choices. Other Profiles choose for themselves.      │
 │ [ Find a site ]                                                                               │
 │ figma.com    Microphone ( Ask | Allow | Block )   Camera Ask ▾      Ask · Studio's default     │
 │ meet.google.com          Microphone allowed · Camera allowed                                 › │
 │ halden-bank.eu           Notifications blocked                                               › │
 │ 3 more recent · Find a site for the other 33                                                   │
```
The radio group is "Microphone for figma.com"; radios are "Ask / Allow / Block microphone for figma.com". The same
site may differ in Personal; this page never shows Personal's choice.
- **Extensions** · "Studio › Extensions": 1Password, uBlock Origin Lite, Grammarly, React Developer Tools, each with
  a switch; under them "On in all 3 Studio spaces." For Halden (client) the switches are text: "Set by Halden Bank IT".
- **History and downloads** · "Studio's history and downloads. Each item shows the space it came from. Other
  Profiles' items are not here." [ Open history ] [ Open downloads ] (60, 61).
- **Session restore** · "Studio › Reopen last session": "3 windows from Mon 26 Oct 18:40. They reopen in their own
  spaces: General (1), Halden onboarding (2)." [ Reopen ]. Under the box: "Only Studio's windows come back."
- **Ephemeral contexts (later, gated)** · section "Private windows": "Studio's private windows share one empty set
  of sign-ins. It is erased when the last one closes. They never appear in history or suggestions."
  [ New private window ]. Under the box: "Guest windows belong to no Profile."
- **Personas (later, gated)** · section "Sign-in sets" (Persona is a banned word): "A sign-in set keeps separate
  website sign-ins inside Studio. History, passwords, extensions, permissions and downloads stay shared." Lines
  "Default" and "Test accounts", each ⋯ = "Sign out everywhere (this set)", "Delete set…" (inline preflight). Sets
  are lines, not boxes: they are not a full boundary, and a box would overclaim.

**Protected Profile (later, gated)** · section "Protection".
```
 │ ( ) Not protected   (•) Locked   ( ) Hidden and locked                     │
 │ Stops someone using this Mac while it's open. It doesn't stop anyone who   │
 │ can sign in to this Mac, malware, websites or the network. Downloaded      │
 │ files stay ordinary files. Locks again on sleep, Mac lock and restart.     │
 │ [x] Also when I switch spaces, after [ 5 minutes ▾ ]   [ Lock protected spaces now ] │
```
There is no hidden-without-lock option. "Hidden and locked" appears only after the leak audit passes.
- **Locked Profile** · on every list and on its own page, the box is only
  `┌ [H] Halden (client)  (lock) Locked ── [ Open with Touch ID ] ┐`. No space name, title, count or thumbnail.
  ("Unlock" is a banned word.)
- **Hidden and locked Profile** · absent from every list and from the scope menu. When protection is on, the
  Profiles page always ends with a neutral "Hidden spaces ›" that asks for system authentication before any name
  or count.
- **Temporarily unavailable Profile** · dashed page box: "Halden (client) can't be opened right now. Its windows
  are paused: they can't load, send, download or upload. Links that open here wait. Everything comes back as it was
  when it returns." [ Try again ]. No settings are read or shown.

**Profile deletion preflight** (shared by 40, 41, 43) · the box turns `danger`; inside = goes; under = stays.
```
 ┌ [S] Studio · delete from this Mac ──────────────────────────────────────┐
 │ These go for good:                                                       │
 │ 3 spaces: General, Halden onboarding, Async runtime                      │
 │ 2 open windows and their tabs, including this one                        │
 │ 4 Glance archives · 5 link rules and Studio's link history               │
 │ Sign-ins, passwords, history, extensions and site data                   │
 │ 12 "saved from Studio" notes on Project Sources (the Sources stay)       │
 └──────────────────────────────────────────────────────────────────────────┘
   These stay: your Projects with their Threads and Sources.
   Downloaded files stay in Downloads.  [ ] Also delete the 37 files Studio downloaded
   [ Cancel ]   [ Delete Studio ]
```
Focus starts on Cancel; Esc = Cancel. With Acts on and a Run in a Studio space, the first inside line is "1 Run
stops: Summarize Tokio issue" and the button reads "Stop the Run and delete Studio".

**Profile deleted** · where the box was on the Profiles page: "Studio was deleted. Nothing on this Mac points to
it now." No Undo. 40 shows the No Project space state for its Projects.
## 3. Moments of need
**`site.permissions`** (the one row that names this cluster; owners 04 and 43).
- Moment `43-mic` · state `permissions` · frame any · primary · "figma.com can't use my microphone in Studio".
- Where: page, the figma.com line in Studio › Site permissions, showing value and source from
  `ctx.settings.explain`: "Ask · Studio's default", then "Allow · set in Studio for figma.com".
- Pointer, 1 step: `{ click: 'role=radio[name="Allow microphone for figma.com"]' }`. Keys:
  `[{ tabTo: 'role=radiogroup[name="Microphone for figma.com"]' }, 'ArrowRight']` (2 Tab stops). Expect
  `{ value: 'allow', scope: 'site', site: 'figma.com' }`, in Studio only.
- Undo: `ctx.settings.set(…, { say: 'Microphone allowed for figma.com in Studio' })` → the frame toast [Undo].
  Words: "microphone" is in the name. Backstop: palette "Site permissions" and Settings search (row-owned).
- Forecast Reach 85, Cold pending. From 04, the site settings menu's last line "All of Studio's site permissions ›" lands here.

**Rows to request** (`core/REQUESTS.md` after the freeze; built only if accepted):
- `project.defaultSpace` (project): moment 41 · `project-resume-needs-a-default` · "Monday it opened the wrong
  space". In place: line ⋯ "Resume here by default"; the resume button then adds "this Project's default".
- `protect.relockOnSwitch` (profile, gated): moment 43 · `protected-profile` · "it keeps asking for Touch ID". In
  place: the "Also when I switch spaces" tick. `signin.offer` (profile): Settings only, found by "stop asking".
## 4. Per frame (the box grammar never changes; only placement does)
- **Tab strip** (default): the band spans the width under the toolbar; the picker anchors under the band button;
  pages are one column, max 720 px, centred.
- **Vertical tabs** and **Sidebar only**: the band and picker cover the page column only, never the sidebar. The
  plate sits at the sidebar top, so the band starts with the mark and Profile for people who don't look left.
- **One row**: the plate shows only mark and Profile, so the band and picker name the space in words.
- **960 × 700**: the band wraps to two lines (sentence, then buttons). The picker caps at 520 px and scrolls inside.
  Box lines put meta under the name. With a 220 px sidebar the page column is about 700 px: no other change.
- **Minimal level**: no Project words. 40 has no entry (Projects are hidden) and renders only its General space
  state. 41 drops Project resume and shows space names only. 12 and 43 are unchanged.
- **AI off**: nothing in this cluster is AI. The one `data-ai-feature` is the Run line (`runs`), gone with Acts off.
## 5. Heft (forecast against §2a v1, frame excluded)
| View | At rest | Busiest | Budget | Biggest cost |
| --- | --- | --- | --- | --- |
| 12 | offered band ≈ 1 (27 words, 3 buttons) | create overlay ≈ 5 (35 words → 4.5); 15-Profile picker ≈ 7 (6 lines → choices 4.8) | overlay ≤ 20 | the empty-by-default sentence |
| 40 | one space ≈ 1 | repair page ≈ 17 (6 ticks → choices 6; ~70 words → 4; 12 controls → 4; ink → 3) | page ≤ 25 | the reopen checklist |
| 41 | three open boxes ≈ 11 (6 space lines as one choice → 6; controls 2) | grouped, 7 lines open ≈ 16 (choices 8) | page ≤ 25 | the open group's list |
| 43 | scoped list ≈ 10 (6 sections → choices 6) | clear data ≈ 9; permissions ≈ 9; preflight ≈ 7 (65 words → 3.4) | page ≤ 25 | the section list |

Heaviest window: Tab strip frame ≈ 10 + 17 = 27, under 32. Marks are `identity`; boxes and lines are neutral; the
only colour is the accent on one primary button, or `danger` in the preflight, never both: extra hues 0. Account
and meta are 13 px, nothing under 12. Box on page = depth 1 (x = 0); no box inside an overlay. No signals.
## 6. Risks
1. **No dialogs for Clear and Delete.** Chrome habit is a modal; a reviewer may refuse the inline confirm for the
   Chrome newcomer. Fallback: float the same box as a dialog (about 6 more points of dialog Words).
2. **12 keeps focus in the page.** The contract says focus enters the choice. I chose not to steal keystrokes from a
   sign-in field; the announcement plus F6 reaches the band. If refused: move focus only when no field is focused.
3. **Sign-in page detection can misfire.** Cut first: offer only on known account-chooser pages.
4. **"Sign-in set"** replaces the sitemap's Persona (banned in `vocabulary.json`): a naming conflict for the founder.
5. **The box can read as a card.** Only Profiles get an edge, it is neutral, and nothing else on these pages has
   one. A second bordered thing on any of these pages is a bug.
6. **Cut order** if Heft or felt fails: close all but the window's box in Few Profiles (≈ 11 now); the grouped
   helper line; the per-type ticks in Clear; the "Biggest" storage line; the Created band (announce only).

**Fixture requests** (after the freeze): 12 more Profiles in 3 groups with pins; a Project with no space ("Q1
hiring"); spaces "Halden research" (Studio) and "Halden staging" (Halden (client)), both on the Halden Project; per-Profile
storage, permissions, last session, downloads; a not-yet-made Profile "Freelance" (or a `ctx.shell` new plate); a 4th `DK.mark` shape.

## 7. Build changes (2026-10-29, API 1.1)
- 12: the band now asks one thing ("Signing in to another account? All 4 Studio spaces would share it." + "Choose a Profile…").
  The three-way choice moved into the picker (Sign in here · other Profiles · New Profile or Sign-in…). Why: three
  buttons in the band measured 37.9, red on the band budget.
- Founder: "Sign-in set" is now **Sign-in** (list "Sign-ins"). Create asks the `createChoice` question first.
- 43 Storage shows the total only until R-43d-1 gives sizes by type. Rows built: `site.permissions`, `protect.relockOnSwitch` (43),
  `project.defaultSpace` (41, "Resume here by default" beside each usable space; heaviest config, since Minimal hides Projects).
- Palette commands from § 1 were not added (rows' own palette commands cover the Backstop).
