# 03 · New Tab Project Home · Fable variants

## What the current design gets wrong

1. "No New Tab Page" leaves a fresh View blank, so the one moment a person is between tasks shows nothing about the work waiting for them · Serial Position / Peak-End · sitemap "Resolved direction (2026-08-20)".
2. The Claude Design prompt asks for a Project *list* with counts as the main content; counts answer no question in the first 3 seconds, only "what changed and what next" does · Hick · "Claude Design prompt › Layout / Content".
3. Attention is drawn as five bare icons (`○ ◔ ● ! ✓`) with no word beside them; the glyphs fail the greyscale check and are not learnable at a glance · Jakob / accessibility floor (name and mark, never colour or glyph alone) · B4 "Icon states to render".
4. The address field is pushed off Home ("⌘T summons the palette"), yet Jakob says a new tab is first a place to type a URL; a Home without a visible address field makes "go somewhere" a hidden mode · Jakob · sitemap "Resolved direction".
5. The required "Selected" state is defined, but nothing in the prompt says what the person sees while selected (destination space, backing Profile) before they activate · Identity before consequence · "State brief › Identity and route".
6. The empty, missing and Runtime-unavailable states are listed as rows of a table; none says what is still safe (browsing, the Views, the Profile) in its first sentence · state contract "what changed → what is safe → next" · "Required states".

## Shared decisions across A, B, C

- Objective brief order (B23-A): objective, resume point, "Since you left", last receipt, working-set size, review count.
- Attention always reads as glyph **and** word, tinted by zone family (decision = review sunflower, result = receipt coral, working = status violet, monitoring = tray teal, quiet = muted). Ranked: decision → result → working → monitoring → quiet.
- Selecting is not activating: Space/click selects and shows the destination space + Profile in words; Enter/double-click activates. Activation names the space; nothing inherits a Profile.
- Focus lands on the heading or the desk line, never in the field (contract). "Type to go": any printable key without modifiers moves to the address field, so Jakob is served without swallowing browser shortcuts. ⌘L also focuses it.
- Create flow: ⌘N → name + one-sentence objective, local validation, `Creating…`, then a receipt tape with the returned id and "no space yet · opens in <space> on <Profile> when you activate it".
- Runtime unavailable shows both verdicts (Browser core OK · Runtime unreachable since 15:18) and a list that is "not empty, unknown".
- Missing and archived each get their own message; neither substitutes another Project.
- Cross-Project "Uses / Waiting for" lines render nothing because `data.js` has no relationship data (absent relationships render nothing, per sitemap).

## Variants

### A · Memo (`a-memo.html`)
- Idea: a fresh View in a Project space is a one-column memo: address field, the objective as the headline, Resume where you left off, "Since you left · 2 h ago" with the decision, Run r-412 and the Thread, then receipt/working set/review facts. Projects sit in a ranked rail on the right (B4-A sidebar list).
- Borrows from / beats: Things "Today" (one list, one next action) and Linear Inbox (ranked by need) — beats both by putting the objective first and giving every row its own one-word verb (Resume ↵, Decide D, Review R). Beats Safari Start Page by never showing a grid of favicons.
- Fixes: 1, 2, 3, 4, 5, 6.
- Trade-off: the most "page" of the three; it costs a real View and a scroll when the Project is busy. The rail duplicates whatever 02-frame puts in the sidebar.
- Keys: type to go · ⌘L field · ↵ on heading = Resume · R review · D decide · ↑↓ Projects · Space select · ↵ open · ⌘N new · ⌘⇧H Home · Esc clear.
- States: Re-entry Halden · General space · First run · Runtime unavailable · Project missing · Project archived (+ opened page, create pending/created as interactions).

### B · Switchboard (`b-switchboard.html`) — the glass one
- Idea: Home is a glass board laid over the page you would land on (the resume point is visible underneath). The current Project is a wide brief card; the other five are ranked cards in a 3-column grid (B4-B overlay grid). Esc lifts the board and the page is simply there; ⌘⇧H brings it back.
- Borrows from / beats: Arc space home and macOS Mission Control — beats Arc by making the switcher and the brief one surface with one keyboard model (arrows, Space, Enter), and by showing where Resume lands before you press it.
- Fixes: 1, 2, 3, 5, 6 (4 partly: the field is on the board, not on the page).
- Trade-off: glass over a busy page needs the scrim to stay readable (checked in Cream, Ink, Paper); at 960 wide the grid drops to two columns and the board scrolls. A board is one more layer to learn than a page.
- Keys: ←↑↓→ cards · Space select · ↵ open (on the brief: Resume) · R review · D decide · Esc lift/show · ⌘L field · ⌘N new · ⌘⇧H toggle.
- States: Re-entry Halden · General space · First run · Runtime unavailable · Project missing · Project archived · Board lifted.

### C · Just type (`c-just-type.html`) — the bold one, closest to "no New Tab Page"
- Idea: a fresh View is almost blank: one large "Where to?" field and one desk line — `! Halden onboarding redesign — decision waiting · Run r-412 ready · 6 Views  [Resume ↵] [Details ⇥]`. Tab or ↓ unfolds the full brief in place. The six Projects live in a 52px glass strip on the far left as ranked two-letter tiles with the attention glyph; hover/focus peeks name, reason and destination space + Profile; ⌘1–6 opens by rank (B4-D peek rail).
- Borrows from / beats: Arc's new-tab command bar and Raycast's "just type" — beats Arc by keeping one honest line of context without a dashboard, and beats Chrome NTP by having no shortcuts grid at all. Home is a floor (B22-E), not a destination you must read.
- Fixes: 1, 3, 4, 5, 6 (2 by omission: counts only appear after ⇥).
- Trade-off: the strip is a second column in the sidebar, which 02-frame may not want; two-letter tiles need the peek to be learnable; the one-line summary hides the objective until ⇥.
- Keys: type to go · ⌘L field · ↵ Resume · ⇥ / ↓ details · Esc fold · R review · D decide · ⌘1–6 Projects by need · strip ↑↓ · Space select · ↵ open · ⌘N new · ⌘⇧H Home/details.
- States: Re-entry (one line) · Re-entry details open · General space · First run · Runtime unavailable · Project missing · Project archived.

## My pick

**A · Memo** should win: it is the only one that is useful in 3 seconds *and* complete without a second gesture, it reads like a browser page (address, back button, scroll), and it keeps identity in words at every step. It should steal two things from C: the "type to go" field as the hero (a fresh View in a *General* space should look like C, field first, one quiet line), and ⌘1–6 by rank. From B it should steal the "selected" footer wording that names the destination space and Profile before Enter. If 02-frame already carries a ranked Project list in its sidebar, A's right rail disappears and the memo becomes a single 720px column, which is its best form.
