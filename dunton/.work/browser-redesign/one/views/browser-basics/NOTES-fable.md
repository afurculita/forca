# Browser basics · Fable (letter a) · design notes

Views 04, 05, 60, 61, 62, 63, 70. 62 and 63 are exploratory (pre-charter). Written before the API froze; no code.
Fixture names are from `kit/data.js`: Profiles Studio (S, square), Personal (P, circle), Halden (client) (H, shield, managed);
spaces General · Halden onboarding · Async runtime (Studio), General · Lisbon move (Personal), Halden SSO (Halden).

## 1. Mechanism: "The title says whose. Headers say where. Rows say nothing."

Every data page in this cluster (history, downloads, extensions, bookmarks, my bangs) is a plain Chrome page with one
Dunton addition: its **title names the Profile** in the person's words ("Studio's history") and the title's last word
is the only filter ("· all spaces ▾"). Inside the list, the space an item came from is shown as a **run header**: one
quiet line where the space changes, chronology untouched, like the date lines in a chat. Rows carry no chip, badge,
colour or glyph. Outside data pages (prompts, bubbles, bands, the Lens header, the Route Card) the same rule holds as
**one scope line, only where the Profile changes what will happen** ("In Studio. Other Profiles are not affected."),
and never on error pages, where nothing about the Profile matters. Capture and attach are one plain row action that
appears only at Standard level; at Minimal they are gone. Why it beats the obvious alternative (a Profile/Project chip
on every row plus a filter bar): a chip repeats the same fact N times, so Words, Hues and Signals grow with the list;
a filter bar is a control row nobody asked for and the top bloat risk for this cluster (synthesis § 3). Here the
scope costs one title and the attribution costs words only where it changes. A newcomer with one space never sees a
run header at all, because a header only appears when the Profile has two or more spaces; they see Chrome.

Cluster-wide rules I build to:
- Title grammar: `<Profile>'s <thing>` for personal data (history, downloads, bookmarks, bangs); `<Thing> in <Profile>`
  for things the Profile owns but did not make (extensions). Managed Profile adds its policy line under the title.
- Run header grammar: `In <space>` · unattributed runs: `Not in a space`. Header shows only when the Profile has ≥ 2
  spaces. Headers are `<h3>`, 13 px, text colour at 70 %, no rule line, no fill, no icon.
- The title chooser is a `menuitemradio` menu: `All spaces` · one entry per space · divider · `Not in a space`. While
  filtered, one line under the title: `Spaces on Studio share one history. This only narrows the list.` (downloads:
  `…share one downloads list and one folder.`).
- Capture/attach is a row action named by its verb and target: `Keep in Halden onboarding redesign…` (history),
  `Attach to Halden onboarding redesign…` (downloads), `Capture to a Project…` (bookmarks, Lens). Receipt is a toast:
  `Kept in Halden onboarding redesign — visible to this Project` (+ ` and its assistant` only when Answers is on).
- Delete is `⌫`, confirmed by an Undo toast, never by a dialog. Permanent Profile deletion is 43's; I only name what
  it destroys in the preflight line it owns.
- Slots: pages use `page`; the download bubble, the title chooser and the Route Card use `overlay`; permission prompt,
  install, capture target and custom-route form use `dialog`; crash-restore, blocked pop-up and permission-result
  lines use `chrome-band`. No `panel` in this cluster.
- Keys (no clash with Chrome): ⌘Y history · ⌘⇧J downloads · ⌥⌘B bookmarks · ⌘D bookmark this page · ⌥⌘R Read with
  Dunton (Chrome has no ⌥⌘R; ⌘⇧R is hard reload, see REVIEW) · Esc leaves a Lens · `!` and `!!` are typed, not chords.
  Lists are one Tab stop with ↑↓, Enter opens, ⌫ deletes, ⇧F10 opens the row menu, `/` focuses the page search.

## 2. Per view

### 04 · Ordinary browsing quality

Required: Navigation, Pop-up, Download, Permission prompt, History, Error pages, Session restore, Runtime unavailable.
Navigation and History are the frame's and 60's; 04 adds nothing to them (that is the point of the page). Runtime
unavailable changes nothing on any state below; the states are built with no Runtime dependency at all.
**Permission prompt** (dialog, anchored under the address field like Chrome):
```
┌ figma.com wants to use your microphone ────────────┐
│ In Studio. Your other Profiles are not affected.   │
│                              [ Block ]  [ Allow ]  │
└────────────────────────────────────────────────────┘
```
Words: exactly those. Allow and Block each write `site.permissions` for figma.com in Studio. Keys: focus enters the
dialog; Tab between Block and Allow; Enter; Esc = ask again later (nothing saved). Managed Profile (Halden): second
line reads `In Halden (client). Halden Bank IT decides this.` and the buttons are gone, one `OK`.
After Block, a chrome-band for 6 s: `Microphone blocked for figma.com in Studio · Change · Undo` (`Change` opens the
site menu at the Microphone radios: Ask · Allow · Block, value and source shown: `Block · for figma.com in Studio`).
**Blocked pop-up** (chrome-band, stays until dismissed or navigated):
`Blocked a pop-up from figma.com · Open it · Always allow pop-ups on figma.com · ✕`
Keys: F6 to the band, Tab between the three, Enter. `Always allow` writes a site row (not in the inventory; see § 3).
**Download started** (overlay bubble under the download button at the right end of the address field; opens 2 s
after a download begins, closes when the pointer leaves, reopens on click):
```
Studio's downloads                      Show all
Halden KYC requirements v2.pdf   1.2 of 2.4 MB · 4 s left   ✕
onfido-pricing-2026.pdf          Done · Thu 22 Oct
```
Title is the mechanism's title; `Show all` opens 61. Rows: name, progress or `Done · when`. No space header in the
bubble (3 rows, one Profile, nothing to disambiguate). Keys: Tab to the download button, Enter opens the bubble,
↑↓ rows, Enter opens the file, ⌫ cancels or removes, Esc closes. Long name: single line, middle ellipsis, full name
in the row's accessible name and tooltip.
**Error pages** (page; no Dunton title, no scope line, no Profile mark, no Dunton wordmark):
```
                 This site can't be reached
          brr.engineering took too long to respond.
          Check your connection, then try again.
                     [ Try again ]
```
Certificate: `Your connection is not private` · `The certificate for onfido.com is not trusted on this Mac.` ·
`[ Back to safety ]` · small link `Details`. DNS: `brr.engineering does not exist. Check the address.` Keys: Enter =
primary button; the address field keeps ⌘L. Max 25 words on any error page.
**Session restore after a crash** (chrome-band on the restored tab):
`This tab crashed and came back. Still in Studio › Halden onboarding. · ✕`  Restore of a whole window after a quit
is 14's; a crashed window reopens with 14's receipt line, not mine. One Window, one space: the restored tabs can only
be the ones that lived in this Window.

Quiet: a normal page shows none of the above. Difficult: three prompts at once stack into one dialog, one `In Studio…`
line, one pair of buttons per line; a fourth waits for the first decision.

### 05 · Extension compatibility and management

Page `dunton://extensions`, title `Extensions in Studio`. Required states below.
**Installed list** (page):
```
Extensions in Studio
Used in every Studio space: General, Halden onboarding, Async runtime.          Get extensions ↗

1Password                      Reads and changes what you type on all sites           [On ]  ⋯
uBlock Origin Lite             Blocks content on all sites                            [On ]  ⋯
Grammarly                      Only on docs.google.com, mail.google.com               [On ]  ⋯
React Developer Tools          Turned off: not compatible yet. Why ·  Reinstall       [Off]  ⋯

Part of Dunton
Halden Secure Access   Added by Halden Bank IT · cannot be removed here
```
Line 2 under the title answers "several spaces, one Profile": the spaces are listed in words, once. Each row: name,
one plain-language permission sentence (max 9 words; `⋯ › Permissions` shows the full list), On/Off switch, row menu.
Per-site access restricted shows as the permission sentence itself (`Only on …`) — the narrowed state is the row's
sentence, no badge. Disabled by compatibility: the sentence states it and offers `Why` (a popover with the signed
reason, dated) and the recourse. `Part of Dunton` is a separate section with no switches; Dunton's own components
never share a row style with third-party rows (no switch, no `⋯`, a `Part of Dunton` heading). Managed Profile:
title `Extensions in Halden (client)` + line `Managed by Halden Bank IT · extensions locked`; switches are gone.
Row menu (⋯ / ⇧F10): `Permissions` · `Site access ▸ (On all sites · Only on sites I pick · When I click it)` ·
`Open in another Profile…` · divider · `Remove`. Keys: Tab to list, ↑↓, Space toggles the switch, Enter = Permissions.
**None installed**: title, line 2, then `No extensions in Studio. Extensions you add here work in every Studio
space.` · `Get extensions ↗`. Nothing else.
**Space under another Profile**: the page never switches Profiles. Choosing a Halden space opens or focuses the Halden
Window, whose page is titled `Extensions in Halden (client)`. No cross-Profile list exists anywhere.
**Install pending / installed / rejected** (dialog):
```
┌ Add Grammarly to Studio? ────────────────────────────┐
│ It can:                                              │
│ · Read and change what you type on sites you allow   │
│ · See the address of pages you open                  │
│ Works in every Studio space. Not in Personal.        │
│                              [ Cancel ]  [ Add ]     │
└──────────────────────────────────────────────────────┘
```
Installed: toast `Grammarly added to Studio · Undo`. Rejected: dialog body replaced by `Grammarly was not added.
<reason in one sentence>. · [ OK ]`. Max 3 permission lines; a 4th becomes `and 2 more…` expanding in place.
**Migrated during import** (reached from 00): title `Extensions from Chrome`, rows `name · Added to Studio` or `name ·
Skipped: <reason>`; `Done`. **Difficult**: 40 rows stay one line each; `Find an extension` appears only above 12 rows.

### 60 · Project-aware history

Page `dunton://history` (⌘Y), title `Studio's history · all spaces ▾`.
**Attributed + unattributed, same list** (page, Standard, Profile with 3 spaces):
```
Studio's history · all spaces ▾                                 [ Search history        ]

Today
In Halden onboarding
10:42   Persona · Pricing                                        withpersona.com
10:38   Onfido · Document verification pricing                   onfido.com
10:31   Halden KYC requirements v2.pdf                           drive.google.com
Not in a space
09:50   Inbox (3) · ilinca@tessellate.studio                     mail.google.com
In Async runtime
09:12   tokio-rs/tokio · Issue #6431                             github.com
Yesterday
In Halden onboarding
…
```
Headers appear only where the space changes, inside each day. Rows: time, title, host, nothing else. Row menu:
`Open` · `Open in a Glance` · `Keep in Halden onboarding redesign…` (Standard only, names the Project of the row's
space; unattributed rows get `Keep in a Project…`) · `Show only Halden onboarding` · `Remove from history` · `Remove
all from withpersona.com`. Keys: ↑↓ rows, Enter opens, ⌫ removes with Undo toast, ⇧F10 menu, `/` search.
**Same-Profile space filter / Filtered by Project**: the title chooser (click `all spaces`, or Tab to it and Space):
`All spaces · General · Halden onboarding · Async runtime · ── · Not in a space`. Filtered:
```
Studio's history · Halden onboarding ▾                           [ Search history        ]
Spaces on Studio share one history. This only narrows the list.      Show all spaces
```
Headers disappear while filtered. The chooser lists this Profile's spaces, never Projects, so a cross-Profile result
can never be asked for.
**Kept from history** (Standard): `Keep in …` opens the 16 capture dialog (not mine) with the row's title and URL;
toast `Kept in Halden onboarding redesign — visible to this Project` (+ ` and its assistant` with Answers on). The row
in history is unchanged: no badge, no tick. Nothing is swept by default; there is no "keep all" anywhere.
**Glance history**: Glance visits are ordinary rows under their space header. No marker.
**Temporary Profile unavailability** (page, Halden locked by IT): title `Halden (client)'s history`, body one line:
`Halden (client) is not available right now. Its history comes back when it does.` No other Profile's rows appear.
**Retention and deletion**: title ⋯ (`⇧F10` on the title) → `Keep history for ▸ 90 days · 1 year · Forever` (value
and source: `Forever · for Studio`) · `Clear history…` (dialog: `Clear Studio's history? · Last hour · Today · All
time · [ Cancel ] [ Clear ]`). Profile deletion is 43's; its preflight line reads `Studio's history and the spaces
noted on it`.
**Minimal / newcomer**: one space (General) → no headers, no `Keep in…`, title `Studio's history` with no chooser
(the chooser exists only with ≥ 2 spaces). This is Chrome's history page with a possessive title.
**Difficult state**: a 300-character page title ellipsizes at the end; host stays visible. 2,000 rows: virtualised;
day headings sticky; run headers not sticky.

### 61 · Project-aware downloads

Page `dunton://downloads` (⌘⇧J), title `Studio's downloads · all spaces ▾`. Second line: `Saves to Downloads ·
Change` (folder; not in the inventory). The download bubble in 04 is the same list cut to 3 rows.
**In progress · complete unattached · failed · Run-initiated · attached** (page, Standard):
```
Studio's downloads · all spaces ▾                                       [ Search downloads   ]
Saves to Downloads · Change

Today
In Halden onboarding
Halden KYC requirements v2.pdf         1.2 of 2.4 MB · 4 s left              Cancel
onfido-pricing-2026.pdf                880 KB · Attached to Halden onboarding redesign
  By the Run "Compare Persona and Onfido pricing" · allowed until 10:50       Show in Finder
Thu 22 Oct
Not in a space
brr-talk-slides.key                    Failed: the site stopped sending · Retry   Remove
```
(Personal's `arroios-floorplan.jpg` is not here: this list is Studio's.)
Rows: name · one status phrase · one action. Attached shows as the status phrase, not a badge: `Attached to <Project>`,
and the row menu gains `Open in Halden onboarding` (the local capture-space hint; shown only when the hint exists and
the Profile is available). Run-initiated: a second line under the row names the Run and the allowed-until time in
plain words (banned word "lease" never appears); it is the only two-line row and that is its Von Restorff cue. Failed:
reason in ≤ 7 words; `Retry` and `Remove` (removing deletes the partial file and says so in the Undo toast: `Removed
brr-talk-slides.key and its partial file · Undo`). Cancelled: `Cancelled · Retry · Remove`.
Row menu: `Open` · `Show in Finder` · `Attach to Halden onboarding redesign…` (Standard, names the Project of the row's
space; unattributed: `Attach to a Project…`) · `Copy link` · `Remove from list` · `Delete file…`. Keys as 60.
**Attach** (Standard): dialog `Attach onfido-pricing-2026.pdf to a Project`, Project list (≤ 5, the row's Project
first and focused, never pre-selected), `[ Cancel ] [ Attach ]`; toast `Attached to Halden onboarding redesign —
visible to this Project` (+ assistant words with Answers on). A Run row's menu has no Attach entry.
**Dangerous file warning**: Chrome's own: the row reads `setup.dmg · This file may harm your Mac · Keep · Discard`.
No scope line (the Profile changes nothing here).
**Capture space unavailable / Profile deletion**: `Open in Halden onboarding` is absent while Studio is unavailable
(no greyed item). 43's preflight names `Studio's downloads list and its "open in space" notes; attached files stay in
their Projects`.
**Minimal**: no `Attach`, no attached phrase, no Run rows (Acts off means no Runs). Chrome's downloads page with a
possessive title. One space → no headers, no chooser.

### 62 · Profile bookmarks (exploratory)

Keep saving exactly Chrome. The title mechanism carries the Profile half: `Personal's bookmarks` (62 wants "Your
bookmarks"; with three Profiles "your" cannot say which, so the Profile name is the possessive. First thing to swap
back if testing shows the possessive reads as someone else's). The star is the only glyph on this side; Projects
use the capture glyph and never a star.
**Save confirmed** (⌘D; overlay bubble under the star, as Chrome):
```
★ Bookmarked in Research › Competitors — saved to your profile
  Folder  [ Research › Competitors ▾ ]        [ Remove ]  [ Done ]
  Add a note · Read later · Capture to a Project…
```
The third line is the optional follow-up; the chips are plain text buttons, no fill. `Capture to a Project…` exists at
Standard only. Keys: focus lands on Done; Tab cycles; Esc = Done.
**Already bookmarked**: first line `Already in Research › Competitors — saved to your profile`; `[ Save another
copy… ]` replaces Remove's position on the right only inside the folder menu, not as a top-level button.
**First bookmark**: the bubble adds one line once: `Keep Chrome's folders, or start a Dunton folder? [ Keep ] [ Start ]`.
The indexing opt-in is a separate one-time line on the page's empty state, not in the bubble: `Search inside saved
pages? Stays on this Mac — never shared with Projects or assistants. [ Turn on ]` (the word "assistants" only with
Answers on).
**Browse / search / empty** (page `dunton://bookmarks`, ⌥⌘B):
```
Personal's bookmarks · all folders ▾                            [ Search bookmarks     ]

Research › Competitors
★ Idealista · Arroios T2                      idealista.pt     Also captured in Lisbon move ✓
★ Portal das Finanças · NIF                   portaldasfinancas.gov.pt
Reading list
★ Talk: local-first browsers                  brr.engineering   Unread · 3 weeks
```
Folders are the run headers here (the native tree is the grouping; Collections are the chooser's second section:
`All folders · <folders> · ── · Collections ▸`). `Also captured in Lisbon move ✓` is the one allowed cross-reference,
as a status phrase at the row end, Standard only. Search results add a `why` phrase under the row in the same style:
`Matched in note: "compare with Penha"`. Empty state: `No bookmarks in Personal yet. Press ⌘D on any page. Bookmarks
stay in your profile — they are part of no Project.`
**Capture crossing** (Standard; dialog `Capture to a Project` with the Project list, as 61's Attach). Receipt toast:
`Captured to Lisbon move — visible to this Project and its assistant`. The crossing is shown by the two toasts the
person has now seen (saved to your profile / visible to this Project), not by an animation; motion is the first
thing I cut and the pair of sentences is the mental model (62's rule 4).
**Contextual resurfacing (opt-in, Standard)**: a chrome-band under the chrome, in the frame's Profile dress (the frame
already wears Studio's plate): `You bookmarked this in Research › Competitors on 3 Oct · Open · Capture…` It never
appears inside a Project surface; it is a band under the chrome. Off by default.
**Hygiene**: chooser entry `Needs attention (4)`: `Not reachable since 12 Oct · Remove`, `Also in Reading list · Keep
one`, `Unread · 3 months`. **Sidecar repair**: status phrase `Note not saved · Retry`; the bookmark is normal.
**Trash**: ⌫ → chooser entry `Recently removed`; `Delete everywhere` lives only there. **Export**: title ⋯ → dialog
listing `bookmarks.html (folders, titles, addresses, order: exact)` · `notes.json (notes, Collections: exact; reading
state: omitted)`.

### 63 · Direct-search bangs (exploratory)

The omnibox dropdown is 07's; I add one row type, the **Route Card**, and one page, `Studio's bangs`.
**Typing a known bang** (overlay; the Route Card is the first dropdown row, never focused by itself):
```
[ !wiki octopus                                                    ]
  Wikipedia · en.wikipedia.org          "octopus"          built in    Pin · Turn off · Search normally
  Search Google for "!wiki octopus"
```
Reading order: service, host, query, source (`built in` · `pinned` · `yours`), then actions. Enter submits the
card. ↓ moves the highlight onto the card; Tab then walks Pin · Turn off · Search normally; Esc returns to typing.
The card never changes the space: the frame's route line (23's) stays separate and says where it opened.
**First use of a custom or unfamiliar route**: card's second line once: `Your search goes to kagi.com.` (disclosure,
not a question). **Unknown or ambiguous bang**: card reads `No bang "!wk". Searching Google for "!wk octopus".`
**Literal escape** `!!`: card reads `Searching for "!wiki octopus" as typed.` **URL wins**: no card.
**`!as`**: card adds `Opens as <name>` after the source; unknown name: `I don't know "<name>". Open as…` with the
frame's chooser. (I state the behaviour; the word "Persona" never appears in UI.)
**Two-line explanation** after navigation: 23's band carries the route line; my second line under it, same style:
`Wikipedia search, built from !wiki` · `Opened here: Halden onboarding, your rule for en.wikipedia.org`. Two lines,
never merged.
**My bangs shelf** (page `dunton://bangs`, from the card's `Pin` toast `Pinned !wiki · Show all`):
```
Studio's bangs · all ▾                                                [ Search bangs        ]
Pinned
!wiki   Wikipedia       en.wikipedia.org/w/index.php?search=%s     Unpin   ⋯
Yours
!lin    Linear          linear.app/tessellate/search?q=%s          Edit    ⋯
!old    Old intranet    Broken since 20 Oct: host not found · Repair · Searches Google meanwhile
Turned off
!g      Google          google.com/search?q=%s                     Turn on
                                                                  [ Add a bang… ]
```
Run headers are the three sections; rows name the final host in full. Empty: `No bangs of your own yet. Type ! in the
address bar to use a built-in one, or add one. Bangs stay in Studio — part of no Project.` Ranking: the card ranks
pinned first, then recent; a footnote on the shelf says `Order: pinned, then most recent.`
**Create a custom route** (dialog): `Shortcut [ !lin ]` · `Search address [ https://linear.app/…?q=%s ]` · live line
`Will open linear.app` · rule errors in place: `Needs https://` · `Needs one %s` · `Remove the password from the
address`. `[ Cancel ] [ Save ]`; Save disabled until all rules pass, with the failing rule stated.

### 70 · Native Lens Views

**Not available** (overlay popover from the Read button at the right end of the address field):
`Can't read this page with Dunton: it is a sign-in page.` / `…: this site is on your blocked list.` / `…: the page has
no article.` One sentence, `OK`. No further offer.
**Authorized and rendering → Rendered, reversible** (page replaces the web page; the frame's address field keeps the
original URL; a thin Lens header is the first row of the page):
```
Reading · en.wikipedia.org › Octopus            Aa ▾    Split    Return to original (Esc)
┌──────────────┬───────────────────────────────────────────────────────────────────────┐
│ Contents     │ Octopus                                                               │
│ Anatomy      │ An octopus is a soft-bodied, eight-limbed mollusc…              [§1] │
│ Behaviour    │                                                                       │
│ Intelligence │ Anatomy                                                          [§2] │
│ Citations    │ …                                                                     │
└──────────────┴───────────────────────────────────────────────────────────────────────┘
```
The header is the scope line: `Reading · <host> › <title>`; the Profile is not named because a Lens cannot change it
(the frame's plate already says Studio). `Aa` opens the Tweaks popover: `Text: Standard · Larger · Largest` ·
`Theme: Cream · Ink · Same as the site` (Profile-local; values show `for Studio`). Every rearranged item carries a
`[§n]` anchor at the row end that jumps to the original section; anchors are links, 12 px, text colour. Keys: focus
enters the Lens body; Tab walks anchors; Esc or Enter on Return goes back; ⌥⌘R toggles.
**Split Lens** (≥ 1200 px wide only; narrower windows offer no Split): 15's split with the original left and the Lens
right; both panes' headers name the space and Profile as 15 draws them; mine adds nothing.
**Anchored**: HN discussion: comments as a tree with one indent level per reply, `[↑ parent]` and `[#]` permalink
anchors per comment, branch fold `▸ 12 replies`. Generated or moved material is set in the reading face; source
quotes in the site's own words keep a left rule only inside the body (no edge stripe on cards; there are no cards).
**Navigated away**: the Lens closes; nothing persists; no toast. **Captured** (Standard): header gains `Capture…` after
Split; dialog as 61's Attach; receipt toast. Reading never saves; saving never opens a Lens.
**Extractor mismatch**: the original page stays; popover `Dunton couldn't read this page cleanly, so it left the
original as it is.` **AI off**: the Lens is unchanged (an extractor, not a model). Reading help (summaries) is 06's
and marked `data-ai-feature="lens"`; with it off, no summary row exists and the header has no Ask entry.

## 3. Moments of need (settings rows this cluster owns, plus later rows)

| Row | When | Where in place | Pointer | Keys |
| --- | --- | --- | --- | --- |
| `site.permissions` | 04 · prompt · "let it use the microphone" | the prompt's `Allow`/`Block` are the setting; result band `Microphone blocked for figma.com in Studio · Change · Undo` | prompt: 1 click. Band: `Change` → radio `Allow` = 2 | prompt: Tab, Enter. Band: F6, Tab, Enter, ↓↓, Enter |
| `site.blocking` | 04 · page broken / pop-up blocked · "this site does not work" | pop-up band `Site settings` → menu checkbox `Blocking on this site · On · for figma.com in Studio`; plus the frame's site button | 2 | F6, Tab×3, Enter, Enter |
| `search.engine` | 63 · typing · "I want DuckDuckGo" | last dropdown row `Search with Google · change`; Enter on it opens the four engines as radios | 2 | ⌘L, type, End, Enter, ↓, Enter |
| not in inventory: pop-up allow (04), extension site access (05), history retention (60), download folder (61), bookmark indexing (62), reading text/theme (70) | named in § 2 | named in § 2 | 1–2 | ≤ 6 stops |

Undo: every in-place change shows `Undo` in a toast within 400 ms; scope stated in the toast (`for figma.com in
Studio`). Backstop: all three rows have palette labels and `need` phrases already in `settings.js`; my `.paths.js`
adds the three moments above. The later rows need inventory entries from the integrator before they can be scored
(request below).

## 4. Per frame

Nothing here draws chrome, so frames change only anchors and width. Prompt, download bubble, Not-available popover
and Route Card anchor to the address field in every frame (One row: below the single row). Under 1100 px of page
width (Vertical tabs and Sidebar at 960 × 700) the host column in 60/61/62 is hidden, not shrunk, and the host moves
to the row's tooltip and accessible name. Split Lens needs ≥ 1200 px in every frame. Bands sit under the chrome.

## 5. Heft estimate (v1 weights; page budget green ≤ 25, dialog ≤ 22, overlay ≤ 20, band counts in the frame)

| View · state | Est. | Biggest cost | Note |
| --- | --- | --- | --- |
| 04 rest · prompt (dialog) · bubble (overlay) · error page | 0 · ~9 · ~8 · ~4 | prompt: territory; 3-prompt stack ~16 | nothing at rest |
| 05 rest, 4 rows · install dialog | ~7 · ~19 | dialog words ~32 → 7.3, territory .12 → 6.3 | 4th permission folds |
| 05 busiest: 40 rows + search | ~15, red risk | permission sentences are my copy (~360 words, saturated) | cut in § 6.4 |
| 60 rest · filtered + row menu | ~8 · ~14 | ink .28 → 4.6; menu of 6 → choices 6 | headers ≈ 6 words |
| 61 rest · attach dialog over list | ~9 · ~22 window | Run row second line (+9 words); dialog ~15 | green (≤ 32) |
| 62 rest · save bubble | ~9 · ~11 | first-bookmark line (+12 words) | — |
| 63 Route Card · shelf | ~10 · ~11 | 3 card actions; shelf URLs (¼ once in `DN`) | 07 owns the dropdown |
| 70 Lens page · Tweaks popover | ~6 or saturated red · ~9 | the article body unless tagged `data-site` | request R-a4 |

## 6. Risks and what I cut first

1. **Title-as-chooser is missed** ("all spaces ▾" reads as a title). Cut first: a plain line under the title,
   `Showing all spaces · Change` (+1 line, +3 words). Cold find decides.
2. **Run headers look clickable** (Arc habit). If reviewers click them, the header becomes the filter (click = show
   only that space) and the row-menu entry goes: one mechanism, not two.
3. **Possessive title reads as a person's name** ("Personal's history" is awkward). Fallback grammar `History ·
   Personal` across the cluster; 62's `Your bookmarks` for the one-Profile case.
4. **05 at 40 rows goes red on Words** (permission sentences are my copy). Cut: show the sentence only on restricted
   or disabled rows; the rest live in `Permissions`.
5. **70 is unmeasurable as a page** unless the projected body is `data-site` (it is untrusted web content by contract).
6. **"its assistant" in receipts** must vanish with Answers off: the span is `data-ai-feature="threads"`, text built
   from `Dunton.settings.get('ai.answers')`.
7. 62/63 are pre-charter: hygiene, resurfacing, export and `!as` are the first states to drop if the panel is tight.

Requests for `core/REQUESTS.md` (I may not write there): R-a1 `DN.history` for Studio, a week, `space` or `null`, one
300-char title · R-a2 `DN.bookmarks` for Personal with folders, a note, a captured row · R-a3 `DN.bangs` built-in list
plus two custom · R-a4 `data-site="lens"` allowed on the projected body · R-a5 inventory rows for § 3's later rows if
they are to be scored · R-a6 a failed download `brr-talk-slides.key` in `DN.downloads`.
