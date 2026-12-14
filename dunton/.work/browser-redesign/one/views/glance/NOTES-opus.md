# Glance cluster · Opus (letter d) · design notes

Views 30–35. One module when the API freezes: `views/glance/glance.d.js` (+ `.css`, `.paths.js`) defines all six
views on two shared parts, `bar()` and `note()`. Data comes from `DN` (fixtures requested below).

## 0. Requests to file in `core/REQUESTS.md` before the build (integrator-owned; I did not edit core)

- **R-G1 Desktop stage** (30, 33, 35): a `data-site` source app (Slack) in front, the main frame behind it as an
  inactive window, the Glance window in `overlay`.
- **R-G2 Measure a Glance like a window**: territory counts only its bar + note; its live page is `data-site`.
  Today a reading-size Glance scores 20 before it shows one word.
- **R-G3 Frame key routing** while a Glance has focus (all reserved keys): ⌘W closes the Glance through the view's
  close path (which may ask), ⌘L focuses its address, F6 cycles page → bar → note.
- **R-G4 New row `glance.keep`** "Keep closed Glances for": 1 day · 7 days (default) · 30 days · Don't keep. need:
  "get back a Glance I closed", "how long closed Glances are kept", "don't keep closed Glances". Scope **browser**,
  not space (synthesis row 14): one archive lists every space, so a per-space time gives each row its own rule.
- **R-G5 `DN.glances`**: open ones {url, title, site, space, from, openedAt, busy: null|typing|download|permission|
  media} and 9 closed records across Studio, Personal, Halden (one suspended), titles taken from `DN.views`.
- **R-G6 Undo inside a Glance**: `set(…, { say })` toasts in the main window, off-stage here. Either `toastIn: el`,
  or I render my own Undo that sets the old value (my fallback).
- **R-G7 `Sites.render` links** report ⌥-click, ⌥Enter and "Open in Glance" with the link's rect and element.

## 1. Mechanism: one bar, one note line, nothing anywhere else

Every Glance, window or inline, wears **one bar**: Close, the address, the space it runs in, and "Open as tab".
That bar is the only Glance UI in the whole browser. When a Glance has something to say (why it opened here, that
it is already open, that it closed an older one, that closing loses your typing, that it is a fresh copy), the bar
grows **one note line** under itself: plain words and at most three buttons, on the Glance the message is about.
A note that needs an answer becomes a held question. Focus moves into it, only that Glance waits, Escape means
"keep it open", and the main window is never touched. The main window's chrome shows no Glance stack, count,
archive button or limit badge in any state. With 0 or 9 Glances open, the frame is the same. Closed Glances live
where closed tabs live: History › Closed Glances, a side panel opened only on request.

**Why it beats the obvious alternative.** The obvious design is a Glance manager: a stack or tray in the chrome with
a count, an archive button and limit messages, plus system dialogs for the close checks and toasts for events. That
is the cluster's top bloat risk, a second tab system that stays visible. It also splits each message from its
window: a toast in the main window about a Glance that sits over Slack makes you match two places. With the note,
every word sits on the window it is about, appears only while it is true, and uses the same layout in all six
views. Learn one Glance and you know them all.

## 2. Shared parts

**Window Glance** (30, 33, 35): docked right on the pointer's screen, width clamp(520px, 44vw, 760px), full height
minus 12 px, 12 px from the edge, radius 14. No traffic lights, tab row or bookmarks: a tall sheet with "Close" and
"Open as tab" says "not a tab yet" without a label. Open: slide 16 px + fade, 160 ms; close: fade, 100 ms.

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ✕ Close  ‹  brr.engineering/posts/thread-per-…  ▣ General · Studio ▾  [Open as tab ▾] │  bar 44 px
├──────────────────────────────────────────────────────────────────────────┤
│ (note line, only when there is something to say)                         │  +40 px
├──────────────────────────────────────────────────────────────────────────┤
│ live page (data-site)                                                    │
└──────────────────────────────────────────────────────────────────────────┘
```

- **✕ Close**: icon and word, 32 px, name "Close this Glance", tooltip "Close · find it later in History › Closed
  Glances". **‹ Back** shows only after you navigate inside; **↻ Reload** only on a failed load.
- **Address**: domain at full ink, path muted; long URLs cut the path, never the domain. Click or ⌘L to edit.
- **Space plate** `DK.plate(space, { compact: true })`: the Profile mark, the space name and the Profile name. Long
  names cut the space name first ("Halden onbo… · Studio") and never the Profile. With Profile colour on, the bar
  gets the same wash the frame uses, tagged `data-heft=identity`. No stripes. The plate opens the **space menu**.
- **[Open as tab ▾]**: the one accent button (frame token, not default blue). Its chevron menu has
  "Open as tab ⌘O" and "Open beside the current tab ⇧⌘O".

**Space menu** (`DK.menu`; the only place for route, rationale and another space):
```
  Opened in General · Studio
  Links from other apps open here.          ← the why; for a rule: "Your rule for figma.com links."
  ─────────────────────────────
  Open a fresh copy in                      ← data-choice-set (another-space request, 31/32)
    ▣ Halden onboarding · Studio
    ▣ Async runtime · Studio
    ● General · Personal
    ⛨ Halden SSO · Halden (client)
  ─────────────────────────────
  Links from other apps open in             ← links.external, Window Glance only
    ◉ A Glance in General   ○ Studio   ○ Personal
  Change this rule…                         ← only when a rule chose (goes to 24)
```

**Inline Glance** (31, and the inline cases of 32/33): a sheet over the page area only, docked right, 62% of the
page width (520–880 px), inset 12 px. The source stays readable on the left under a 12% veil; the opening link keeps
a 2 px underline and light fill ("you were here"). It grows from the link's rect (200 ms) and shrinks back into it
(160 ms). Same bar, with the plate as quiet text and **[Side by side]** before **[Open as tab]**.

**Note line**, two modes, same element, a hairline under the bar, same surface colour. No icon, no coloured box.
- *Say* (`role=status`): one sentence, up to two buttons; folds on the first scroll, click or key, or after 8 s if
  transient.
- *Ask* (`role=alertdialog`, modal in this Glance only): question 15 px semibold, 32 px buttons, `DK.kbd` "Esc keeps
  open", a 12% veil so your typing stays visible. Enter = focused button; Escape cancels and returns focus where
  you were; ⌘W and Close do nothing more while it asks.

**Keys** (declared: Escape, Enter, Meta+O, Shift+Meta+O, ArrowUp/Down, Delete, Backspace; ⌘W, ⌘L, F6 via R-G3).
Escape closes an untouched Glance and asks on a busy one. ⌘O opens as tab (Arc habit), ⇧⌘O side by side. Inline:
⌥-click or ⌥Enter on a link, or the link menu (⇧F10) → "Open in Glance ⌥↩". Links inside stay inside, `_blank` too;
⌘-click still opens a background tab in the same space, as in Chrome.

## 3. Per view (state ids are slugs of the `core/views.js` labels; rest / main marked)

### 30 Window Glance · slot `overlay` on the desktop stage · settings `links.external` · familiar `arc`

**opened (rest).** A Slack link opened. Slack stays in front on the left; the Glance takes focus.
```
┌ Slack ─────────────────────────────┐┌─────────────────────────────────────────────┐
│ #halden-squad                      ││ ✕ Close  brr.engineering/posts/thr…  ▣ General · Studio ▾ [Open as tab ▾]│
│ Mara: this explains the p99 spike  │├─────────────────────────────────────────────┤
│ brr.engineering/posts/thread-pe…   ││ Thread-per-core, measured (live page)       │
└────────────────────────────────────┘└─────────────────────────────────────────────┘
```
Words: the bar only. For the first 3 Glances ever, the note says: "This is a Glance, a quick window for links from
other apps. Close it when you're done, or open it as a tab to keep it." (22's first-week cue; it folds when you
scroll.) Announce: "Glance: Thread-per-core, measured, in General, Studio." Keys: page has focus; Escape closes.

**main-workspace-untouched.** The same Glance. Behind Slack the main window keeps its place in the window order,
its tab count (6) and its active tab. Nothing in it moves or blinks. No words.

**route-explained-when-needed (main).** Only when Dunton, not you, picked the space.
```
├ No rule for links from Slack, so this opened in General · Studio.                    [Change] ┤   one-time
├ Your rule for figma.com links opened this in Halden onboarding · Studio.        [Change rule] ┤   remembered
```
"Change" opens the space menu; "Change rule" opens 24 filtered to figma.com. A control you used that names the space
is silent. Assumption for Routing to confirm: the default route ("links from other apps open in a Glance in
General") speaks only in the first week. After that the why is one click away in the space menu, because a note on
30 links a day is noise.

**navigated-within.** ‹ Back appears and the address shows the new page. Same space; no note; ordinary security.
**closed-untouched.** The stage shows Slack focused and the Glance gone in 100 ms. No prompt, no Dunton words.
Focus returns to Slack (macOS announces Slack). The record goes to Closed Glances.

**closed-interactive · promoted · overflow.** These render 33 *typed-input-present*, 32 *clean-promotion* and 35
*overflow-safe-eviction*: the same note and the same words, in this window.

**difficult** (extra state). Halden (client) at 960: plate "⛨ Halden SSO · Halden (client)", address cut to
"halden.atlassian.net/bro…"; a failed load adds ↻ beside ✕. With Acts on and a Run holding this space, the frame's
own `DK.lease` mark sits before the plate in the frame's words; with Acts off it is gone.

### 31 Inline Glance · slot `overlay` over the page · familiar `arc`

**glance-open (rest).** ⌥-click on "spawning" in the middle of a paragraph of "Thread-per-core, measured".
```
┌ frame chrome, unchanged ─────────────────────────────────────────────────────────┐
│ …the scheduler parks a      │ ✕ Close  tokio.rs/tokio/tutorial/spawning           │
│ worker when [spawning]▔▔▔   │ General · Studio ▾        [Side by side] [Open as tab]│
│ a task that blocks…         ├─────────────────────────────────────────────────────┤
│ (source under a 12% veil)   │ Spawning · Tokio tutorial (live page)               │
└─────────────────────────────┴─────────────────────────────────────────────────────┘
```
Announce: "Glance over your page: Spawning · Tokio tutorial. Escape returns to your page." Keys: Escape dismisses,
⌘O opens as tab, ⇧⌘O side by side, ⌘W closes the Glance (never the tab under it). Clicking the source dismisses.

**inherited-identity.** The same sheet on a Halden SSO page: the plate reads "⛨ Halden SSO · Halden (client)" as
quiet text. No note: neither the window nor its space changed.

**another-space-requested.** ⌥-click a figma.com link while your rule sends figma.com to Halden onboarding. Nothing
opens over the page. A Window Glance opens over the main window with:
`├ Your rule for figma.com links opened this in its own window, in Halden onboarding · Studio.  [Change rule] ┤`

**dismissed.** The sheet shrinks into the link; focus is on it; "Back on your page."; the source is untouched.

**promoted-split.** [Side by side] turns the sheet into the right pane of a 15 split; the source is the left pane;
both stay in General · Studio. [Open as tab] runs 32 *clean-promotion* (the sheet flies into a new tab next to the
source's tab, and that tab becomes active).

**interactive-glance.** Close, Escape or click-away while busy raises 33's question in this sheet's note.

**opt-in-automatic-glance** (later, not first release). On a site where you turned it on, an outbound link opens
inline with: `├ Links out of linear.app open in a Glance, as you asked.   [Stop doing this] ┤`

**difficult.** Sidebar frame at 960: the page area is about 700 px, the sheet takes its 520 px minimum, and a 180 px
strip of the source stays visible with the marked link. The address is cut to the domain.

### 32 Glance promotion · slot `overlay` → `page` · familiar `arc`

**clean-promotion (rest).** Open as tab: the main window of the Glance's space comes forward, and the Glance shrinks
into the slot of a new tab right of the active one (vertical frames: a new row under the active row), 240 ms. It is
the same live page: same scroll, same video frame. No dialog, no toast. Announce "Opened as a tab in General,
Studio." If that space has no window open, the Glance grows into a new normal window instead.
```
 Glance ──shrinks──▶  [Inbox (12)] [#halden-squad] [Thread-per-core, measured ●active] [+]
```
**promotion-to-split.** Open beside the current tab (Window) or Side by side (Inline): the page becomes the right
pane in that space's window; the source or current tab stays on the left (15's grammar).

**state-loss-warning (main).** The host cannot move the live page. Ask mode, before anything is lost:
```
├──────────────────────────────────────────────────────────────────────────┤
│ This page can't move to a tab without loading it again. That would lose:  │
│   what you typed in 3 fields                                              │
│   the sign-in you started with Halden SSO                                 │
│ [Keep glancing]  [Open a fresh copy as tab]                Esc keeps open │
└──────────────────────────────────────────────────────────────────────────┘
```
The focus starts on "Keep glancing". The lost items are plain lines, not boxes, and each names what the host found.
A reload can never be silent.

**another-space-request.** Space menu → Open a fresh copy in → "Halden onboarding · Studio". A fresh tab opens in
that space's window, which comes forward. The Glance stays open where it was. It is silent, because you named the
space. Nothing live is carried over.

**promotion-declined.** "Keep glancing" or Escape closes the note; the Glance is unchanged; focus is on the field.

**promotion-after-archive-restore.** A Glance restored from 34 opens with
`├ A fresh copy, loaded again from Closed Glances. ┤`. Open as tab then runs as a clean promotion of that fresh page.

### 33 Glance close safeguards · slot `overlay` (in the Glance's own note) · familiar `new`

All cases use ask mode on the Glance being closed. Escape means "keep open". There is never an offer to save the
page, never a Project, never a block with no way out. If the host knows the page cannot move, "Open as tab" is
left out and the question says "It can't move to a tab without loading again."

**untouched-close (rest).** Nothing. The Glance fades in 100 ms and focus goes back to where it came from. The frame
is drawn on purpose with no Glance and no message.

**typed-input-present (main).**
`│ You typed in 2 fields on this page. Closing loses it.   [Open as tab] [Close anyway] [Keep open]  Esc keeps open │`
Focus starts on Open as tab. "Close anyway" keeps only the address in Closed Glances, as every close does.

**download-in-progress.**
`│ Halden KYC requirements v2.pdf is still downloading (1.2 of 2.4 MB). It keeps going if you close.  [Close] [Keep open] │`
Focus starts on Close: nothing is lost, and Downloads keeps the file.

**permission-request-open.**
`│ calendly.com is asking to use your microphone. Closing answers no, this time only.  [Close] [Keep open] │`

**active-media.**
`│ A video is playing. Closing stops it.   [Close] [Open as tab] [Keep open] │`
Focus starts on Close. Open as tab keeps it playing (a live move). The register is lighter: no "anyway".

**overflow-eviction.** You type in the oldest Glance and a new link arrives. The busy one is never chosen. The new
Glance says:
`├ To keep 5 open, Dunton closed Spawning · Tokio tutorial. The one you were typing in stays.  [Reopen] [Change limit] ┤`

**session-end-or-restart.** ⌘Q: each busy Glance asks "Dunton is quitting. You typed in 2 fields here." [Open as tab
and quit] [Quit anyway] [Don't quit]. After an unplanned restart, busy Glances reopen at launch (if their space
exists) with `├ Dunton restarted. This is a fresh copy; what you typed could not be kept. ┤`; else suspended in 34.

**profile-loss.** The Profile is unavailable for now: the page stops under a 40% veil, with
`├ Halden (client) is not available right now, so this Glance is paused. It comes back when the Profile does. [Close] ┤`
It never moves to another Profile and is never archived by itself. Deleting the Profile is 34 *profile-deleted*.

### 34 Glance Archive · slot `panel` (⌃\ side panel) · settings `glance.limit`, `glance.keep` · familiar `chrome`

No entry in the chrome. Ways in: browser menu → History → **Closed Glances** (where Chrome keeps Recently closed);
⌘K "closed glances"; the Dock menu (works from Slack); the Close tooltip; "Reopen" in eviction notes.

**empty (rest).**
```
┌ Closed Glances ────────────────────────────────────── ✕ ┐
│ Kept for 7 days · Change                                │
│ Nothing here yet.                                       │
│ When you close a Glance window, its address waits here  │
│ for 7 days, in case you want it back. Only the address, │
│ title and time are kept.                                │
```
**populated (main).** Grouped by recency only. One row is a line of title (13 px) and a meta line (12 px). There are
no boxes; hover and focus give a soft fill.
```
│ Kept for 7 days · Change        Clear all 8 │
│ LAST HOUR                                   │
│ [f] Thread-per-core, measured               │
│     brr.engineering · ▣ General · Studio · 12 min ago      (hover/focus: [Open as tab] [✕]) │
│ [f] T2 apartment in Arroios · €1,450/month  │
│     idealista.pt · ● Lisbon move · Personal · 40 min ago   │
│ EARLIER TODAY   …   YESTERDAY   …           │
│ [f] MOB-88 Liveness check on new devices    │
│     halden.atlassian.net · ⛨ Halden SSO · Halden (client) · not available now │
```
Keys: the list is one Tab stop. ↑/↓ move between rows. Enter opens it again in a Glance. ⌘O opens as tab. Delete
removes ("Removed", and focus moves to the next row). The row's name reads "Thread-per-core, measured, brr.engineering,
General, Studio, closed 12 minutes ago". Right-click gives Open again / Open as tab / Remove, so nothing depends on
hover.

**restored.** Click a row: the row leaves the list and a Window Glance opens bound to that exact space, with the
32 restore note ("A fresh copy, loaded again from Closed Glances."). Focus moves into it.

**promoted-from-archive.** Open as tab: a fresh tab in that space's window. Announce "Opened a fresh copy as a tab in
Lisbon move, Personal."

**retention-configured.** "Change" swaps the panel body (the list is hidden, so two lists never compete):
```
│ Keep closed Glances for                  │
│ ○ 1 day  ◉ 7 days  ○ 30 days  ○ Don't keep │   glance.keep · for all spaces
│ Glances open at once in General · Studio │
│ ○ 3  ◉ 5  ○ 10  ○ No limit               │   glance.limit · this space
│ [Done]                                   │
```
A change shows "Undo" in place for 6 s. The header then reads "Kept for 30 days · Change".

**expired-cleared.** Expired rows simply drop out of the list. "Clear all 8" empties the list at once, with no undo
and no shadow copy (the label says how many go). The body then says "Cleared. Nothing was kept." above the empty
state.

**space-temporarily-unavailable.** The row is in muted ink with the meta "not available now". It has no Open as tab.
Enter announces "Halden (client) is not available, so this can't open now." It returns only if that exact
Profile and space return.

**profile-deleted.** Slot `dialog`: the part of the Profile deletion check (Identity's dialog) that I supply:
`Deleting Personal also deletes 2 closed Glances: Lisbon neighbourhoods, an honest guide · T2 apartment in Arroios · €1,450/month`.
After deletion they are gone. There is no stand-in row and nothing moves to another Profile.

**difficult.** 40 records across 3 Profiles at 960: the same groups, long titles cut to one line, the meta never
cut before the Profile name. The panel scrolls and the header stays put.

### 35 Glance duplicates and overflow · slot `overlay` on the desktop stage · settings `glance.limit`

Several Window Glances in one space overlap like windows: each newer one docks in place and the older ones sit 24 px
further left behind it, so only their edges show (the OS's own overlap, no new control). Clicking an edge brings that
one to the front. The limit counts Window Glances per space. An Inline Glance is one per View.

**duplicate-within-one-space.** The same URL in the same space: the existing window comes to the front with a lift
(scale 1→1.02→1, 260 ms). There is no reload; scroll and input are kept. Transient note:
`├ Already open. You opened this 4 min ago from Slack.                [Open another copy] ┤`
Announce "Already open: Thread-per-core, measured. Brought to the front."

**same-url-another-space.** Two windows, each with its own plate ("▣ General · Studio" and "▣ Halden onboarding ·
Studio"). No note. They are not duplicates, even on one Profile.

**under-the-cap (rest).** An ordinary open, the same as 30 *opened*. No words.

**overflow-safe-eviction (main).** The oldest untouched Glance fades out of the deck and the new one says:
`├ To keep 5 open in General, Dunton closed the oldest: Spawning · Tokio tutorial.   [Reopen] [Change limit] ┤`
"Reopen" brings it back over the limit, because you asked for it; the limit applies only to incoming links.
"Change limit" adds the radio line below (see the next state). Normal Views, splits and promoted pages are never
touched.

**overflow-nothing-safe-to-evict.** Ask mode on the new Glance:
`│ You have 5 Glances open in General and each has something in progress, so none was closed. Keep this one too? [Keep all 6] [Close this one] │`

**cap-reached-repeatedly.** The third eviction today. The note offers the setting in place instead of repeating:
```
├ Dunton closed Onboarding v3 · Flows to keep 5 open, the 3rd time today.                   [Reopen] ┤
│ Glances open at once in General:   ○ 3   ◉ 5   ○ 10   ○ No limit                                   │
```
After clicking 10: "Now up to 10 at once in General. [Undo]" (R-G6).

**cap-disabled.** Nine Glances overlap and nothing is ever evicted. No words; your choice.

## 4. Moments of need (`.paths.js`; names are what `reach.cjs` reads)

| Row | Moment (view · state) | The person's words | In place | Pointer | Keys | Undo |
| --- | --- | --- | --- | --- | --- | --- |
| `glance.limit` **primary** | 35 · cap-reached-repeatedly | "it keeps closing my Glances" | the note's radio line, value and source: "◉ 5 … in General" | click `radio "Glance limit: 10"` (1) | F6 (bar), F6 (note), Tab (past Reopen), → (selects 10) | note `button "Undo"` |
| `glance.limit` | 35 · overflow-safe-eviction | "more Glances" | the note | `button "Change limit"`, `radio "Glance limit: 10"` (2) | F6, F6, Tab, Enter, → | same |
| `glance.limit` | 34 · retention-configured | "Glance limit" | panel header | `button "Change: Glance settings"`, radio (2) | ⌃\ when open, Tab, Enter, Tab ×2, → | in-panel Undo |
| `glance.keep` (R-G4) **primary** | 34 · populated | "how long are these kept?" | header "Kept for 7 days · Change" | `button "Change: Glance settings"`, `radio "Keep closed Glances for 30 days"` (2) | Tab, Enter, → → | in-panel Undo |
| `links.external` (owner 22) | 30 · route-explained (default) | "Slack links should open in Studio" | the space plate, which shows "General · Studio" and why | `button "Opened in General, Studio. Change where"`, `menuitemradio "Open links from other apps in Studio"` (2) | F6 (address), Tab (plate), Enter, End, ↑ ↑, Enter | frame toast Undo (the Glance stays where it is; only the next link moves) |

Radio names carry the need words ("Glance limit: 10"); visible labels stay short ("10"). Fallbacks: Settings ›
Glance and the palette rows. The bar follows `text.size` and `profile.colour` with no extra control. The later row
"Close safeguards: Always ask · Never for this site" is left out until it exists.

## 5. Per frame

- **Window Glance (30, 33, 35)** is the same in all four frames (its own window, no tab row). Only the promotion
  target differs: Tab strip and One row get a new tab right of the active one; Vertical tabs and Sidebar only get a
  new row under the active row. At 960 it is 520×676 and the bar cuts the path, then the space name.
- **Inline Glance (31)** covers the page area only: narrower in Vertical tabs and Sidebar only, where the 520 px
  minimum leaves a 180–240 px source strip at 960. **Archive (34)** uses the frame's panel slot in every frame.
- **The chrome has zero Glance UI in every frame and state**, the testable answer to the bloat risk: the
  frame-at-rest Heft row is the same with 0 and 9 Glances open.
- Minimal level and AI off: Glances have no AI parts, so nothing goes away; only the lease mark (Acts) disappears.

## 6. Heft estimate (overlay or panel ranges, §2a; two numbers where territory decides)

"Now" is the rules as written (a Glance's whole rect counts as territory). "R-G2" counts the bar and note only.

| View | Rest: state, est. | Busiest: state, est. | Biggest cost |
| --- | --- | --- | --- |
| 30 | opened: 20.0 now (green, at the edge) · ≈0.5 R-G2 | route-explained + navigated: ≈22 now (amber) · ≈2.5 | territory; then the 7th control (Back + Change) |
| 31 | glance-open: 20.0 · ≈0.5 | interactive-glance, 3 buttons: ≈27 (amber) · ≈8.5 | territory; then controls (8) |
| 32 | clean-promotion: +0 (the frame with one more tab = shape reference) | state-loss-warning: ≈28 (amber) · ≈9.5 | words (≈37: the two named losses) |
| 33 | untouched-close: 0 (nothing drawn) | typed-input-present: ≈27 (amber) · ≈7 | controls (3 buttons + bar) |
| 34 | empty: 13.7 at 1440 · 20.9 at 960 (green) | populated, 8 rows, one suspended: 18.7 at 1440 · 25.9 at 960 (amber) | panel territory at 960 (a 300 px panel = .31 of the window) |
| 35 | under-the-cap: as 30 rest | cap-reached-repeatedly: ≈29 now (amber, near red) · ≈9 | controls: the 4 radios + Reopen + bar = 9 |

Frame at rest: +0 in every state. Small text, nesting, hues and signals are 0 throughout (12 px minimum, no box in a
box, the mark is identity, nothing moves at rest). The 34 settings swap hides the list: ≈16 / ≈23, not ≈37.

## 7. Risks: where a reviewer would refuse it, and what I cut first

1. **Territory under the current rules.** Note states are amber only because a reading-size surface counts as
   territory (R-G2). If R-G2 is refused, I keep the size: a Glance too narrow to read fails its purpose.
2. **⌥-click** downloads a link in Chrome and Safari on Mac; Zen uses it for Glance. "Download linked file" stays in
   the link menu. Fallback if refused: ⇧-click (it replaces "new window", the habit a Glance replaces).
3. **Escape flips meaning** in ask mode (keep open). "Esc keeps open" is on screen; a keyboard reviewer may hesitate.
4. **Silent default route after week one** (30). The Routing reviewers may want the why every time. If so, it moves
   into the plate's tooltip, not into a note.
5. **The older Glances' edges in 35** may read as a tab stack to the Arc user. **Cut first**: stack exactly, no
   edges. **Then cut**: the Dock menu entry, the first-3-Glances explainer, and the later opt-in automatic state.
6. **"Open as tab"** names the result, not the Glance (the vocabulary bans calling a Glance a tab). If a reviewer
   reads it as "this already is a tab", the fallback label is "Move to tab".
7. **Restarting into Glances** (33) may surprise someone at launch. The alternative: keep them only in Closed Glances
   with "had typing" on the row.

Four people: the **Chrome newcomer** reads Close against Open as tab and finds closed ones in History; the **Arc
user** gets ⌘O and ⌘K "closed"; the **65-year-old** gets labelled 32 px targets and nothing hover-only; the
**screen-reader user** hears each question as it takes focus, returns to the opening link, and hears each eviction.
