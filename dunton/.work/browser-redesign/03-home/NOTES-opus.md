# 03 · New Tab Project Home · Opus variants

## What the current design gets wrong

1. Home is all recall, no recognition. Every list asks the person to remember what each Project looked like. Nothing shows the page they left. · Recognition over recall · "State brief › Visible content" (titles, objective, counts).
2. Time is only a sort order. "Recency leads" orders the list, but the person cannot see what is new since they left and what is old. · Chunking (Miller) and Peak-End · "Required states › Project list".
3. Nothing stops Home from nagging. A surface opened 60 times a day would replay the same "since you left" every time. No rule says when the brief should shrink. · Hick, habituation · "UX laws › Hick's Law".
4. The focus rule fights Jakob. "Never in a search field" also bans the one convention every browser shares: ⌘T puts the caret in the address bar. That field is chrome and blocks no browser shortcut. · Jakob · "Resolved direction (2026-08-20)" and "Focus / accessibility".
5. Shortcuts in the current set collide with browser keys. ⌘N already means New Window, and ⌘1–9 means "go to tab N" (Fable A and C use them for New Project and Projects). · Jakob · Fable `NOTES-fable.md` keys.
6. The General space Home has no job of its own. The prompt gives it the same Project list, and Fable A repeats the Views the sidebar already shows. · Hick and redundancy · "Claude Design prompt › Layout".

## Variants

All three use other browser frames than Fable's sidebar: Chrome-style (D), Safari separate (E) and Safari compact (F). All three name the destination space and Profile before Enter, and selecting never changes the window. When the Runtime is down they show both checks. They use ⌥⌘N for New Project and ⌃1–6 for Projects by rank (Arc uses ⌃ for spaces). Objectives reuse Fable's sentences, so all six variants compare on the same content.

### D · Snapshot (`d-snapshot.html`)
- Idea in one sentence: Home is a picture of where you left off. The real page you left is the hero, "Since you left" sits beside it, and a shelf shows each Project as a small picture of its Working Set. Selecting a Project swaps the picture to a labelled preview ("nothing opens until ↵"), and ↵ zooms that picture into the real window.
- Borrows from / beats: Safari Start Page, macOS Mission Control, Arc space previews. It beats Safari by showing your work, not frequently visited sites. It beats Fable A because a picture is recognised faster than text. It beats Fable B's card grid because each card is a picture, not a box of words.
- Fixes: 1, 4, 5, 6.
- Trade-off: pictures need a privacy rule. Here they are "kept on this Mac only", and a managed Profile's policy may forbid them. Projects with no space of their own (Talk, Q4 pricing, taxes) have no picture. The effect depends on the site; the Figma canvas is mostly empty.
- Keys: ⌘T puts the caret in the address bar (as in Chrome and Safari) · ↵ on an empty address = Resume · ↓ goes into the page · ←→↑↓ select Projects (preview only) · ↵ or double-click opens · ⌃1–6 select by rank · Esc goes back · ⌘L · ⌥⌘N.
- States: Re-entry Halden · Selected Lisbon (preview) · General (pictures of where your work is, plus a destination bar) · First run · Created (receipt, then "selected, not opened") · Runtime unavailable (the picture and Resume still work; spaces still open) · Missing · Archived.

### E · Day page (`e-day-page.html`)
- Idea in one sentence: Home is the Project's day, as a time line. "Now" sits at the top. Everything since you left is printed in magenta overprint (the survey-sheet ink for "added since the last survey"), above a datum line that reads "You left here · 13:20" and carries Resume. Below it come Earlier today and This week. A side column holds only what waits on you, where you left off, and the other Projects. In the General space the page becomes "Today across your Projects".
- Borrows from / beats: Things Today, Linear Inbox, a git log. It beats Things because nothing needs maintaining: every row comes from Project records. It beats Linear because a clear "you were here" boundary splits the list. It beats Fable A by showing when things happened, and by giving General its own job.
- Fixes: 2, 3, 5, 6. For 3: back after 3 minutes, the datum moves to 15:17 and says "nothing new since"; the layout stays put.
- Trade-off: this is the longest page, so older entries fold away. data.js has no event times, so 14:04 and 13:20 are illustrative. A time line can drift toward an activity log; it must hold Project records only, never browsing history.
- Keys: focus lands on the heading (contract) · type to go (any letter starts typing in the address bar) · ↵ on the heading = Resume · ⌃1–6 select · ↑↓ in Projects · ↵ or double-click opens · Esc · ⌘L · ⌘T · ⌥⌘N.
- States: Re-entry · Back after 3 min · Selected Lisbon (preview of its day) · General (today across Projects, 3 waiting) · First run · Created (the first event on the line is the receipt) · Runtime unavailable ("not empty, unknown", Resume still works) · Missing · Archived.

### F · Palette + pinned Home (`f-pinned-home.html`) · the glass one
- Idea in one sentence: there is no new-tab page. ⌘T drops a glass palette over the page you are on; nothing exists until ↵, and Esc costs nothing. Under the field one line says "A new tab opens in Halden onboarding · S Studio Profile". The palette's zero state is the switcher: "This Project · Home", then the other Projects ranked, each naming its space and Profile. Home is a fixed, pinned View at the start of each Project space's tab row (B22, B24). It reads decision-first: the open decision with its evidence ([S1] and [S2] as source quotes, the r-412 proposal as an unreviewed tag), then Since you left, Resume and the Working Set.
- Borrows from / beats: Arc command bar, Raycast, Safari compact tabs, Chrome zero-suggest. It beats Arc by saying where a new tab will open, and its identity, before you type. It beats Fable C by never blanking the screen: the page you were on stays visible.
- Fixes: 3, 4 (the palette field is the address), 5, 6.
- Trade-off: re-entry is not automatic; you open Home with ⌘⇧H or the pinned tab. Decision-first overturns B23's objective-first order whenever a decision waits. The zero state shows attention on every ⌘T, so it is kept to one row for this Project.
- Keys: ⌘T or ⌘L opens the palette · type to go · ↑↓ · ↵ acts · on Project rows the first click selects and ↵ or a second click opens · ⌃1–6 · ⌘⇧H Home · ⌥⌘N · Esc returns to the page.
- States: Palette (zero state, Halden) · Home (re-entry) · Typing (search, an open View, a local Knowledge find with no model) · Selected Lisbon · General · First run · Runtime unavailable (both checks, spaces still listed) · Missing · Archived. Created is reachable by interaction (Create Project in the first-run palette).

## Kit gaps (built inside my files)
- No objective per Project (reused Fable's sentences).
- No event times (r-412 finished 14:04 and "left 13:20" are illustrative).
- No archived or missing Project records.
- `Sites.render` covers 5 sites: others get a neutral stub, and the Talk outline is drawn as generated paper.
- No Project relationships, so the "Uses" and "Waiting for" lines render nothing, as the sitemap requires.
- No icon set: I used a Lucide subset.
- No monoline illustration: I drew a theodolite.

## My pick

**D · Snapshot** should win. It is the only variant that uses recognition at the moment of return: you see the page you left before you read a word. It keeps the address bar in the chrome, where every browser keeps it. It also gives the General space a real job: pictures of where your work is, not a second list of Views.

It should steal four things:
- From E: the datum line ("You left here · 13:20") and the "nothing new since 15:17" rule, so Home never nags.
- From F: the line saying where a new tab opens, and decision-first evidence when a decision is waiting.
- From Fable A: the objective as the headline, and its copy.

Across all six, D with these steals beats Fable A, which is still the best text-only option.
