# 17 · Project workbench · Opus variants

D, E and F challenge the information design itself, not only where the workbench sits. Each one answers the
four questions (what changed, what needs me, what we know, what is running) with fewer blocks and bigger type.
Provenance is one step away (hover, focus, `I`, or a tab), never printed on every row. All three use the same
content as Fable's set: Run r-412's 3 findings, 1 proposal and sources S1–S4, and the same failure.

Shared code: `_shared-opus.css` / `_shared-opus.js` hold the composer, the status card, the two verdicts, the
receipt tape, the review model and the stand-in pages.

## What the current design gets wrong

1. **Everything shows at once.** The state brief lists about twelve kinds of visible content. Built literally,
   that is 6–8 blocks of small grey meta lines, and no block answers a question by itself. · Hick, Miller ·
   17 § State brief, "Visible content".
2. **Provenance is printed on every row.** "Source, last-verified time and evidence" on every row turns the
   page into a console. Provenance has to be reachable; it does not have to be printed everywhere. · Aesthetic-usability,
   signal over noise · 17 § Required states, "Bound Project workbench".
3. **The "needs you" items have no order.** Reviewing r-412 changes a fact that the Persona/Onfido decision
   uses, but nothing says "review first". · One obvious next action · 17 § Required states; Run entry → 17d.
4. **Review has no rhythm and no finish.** Today it is a list of statuses on another page. It lacks the
   "one item, one choice, next" pace, and it has no single save that ends in a receipt. · Peak-end, Doherty ·
   17 § Recovery / next state; 17d.
5. **The Project mark collides with a Profile mark.** Badges draw the Project as a letter tile "H". The
   Halden (client) Profile's mark is also "H". In greyscale the two read as the same thing. · Identity before
   consequence; never colour alone · `data.js` profiles; 17 § Acceptance criteria. **All Opus variants use a
   shape for the Project (a benchmark glyph in a rounded square) and keep letters for Profiles.**
6. **Capture is a button, not an object.** The person never sees the exact target, the effect and both
   verdicts before the write. The View picker is a separate list instead of the Views themselves. · Jakob
   (bookmark bubble), recognition over recall · 17 § "Explicit current-View capture", "Exact View picker".

## Variants

### D · Letter (`d-letter.html`)
- **Idea:** the Project lives under every page of its space. ⌘J lifts the page down to a live 44 px peek at the
  bottom. The Project then reads as a short letter: one 40 px sentence ("Since you left at 13:20, Run r-412
  finished. One decision still needs you."), two numbered steps, three plain facts (What we know, Threads,
  Running) and the scoped composer.
- **Frame:** a familiar tab strip with a toolbar (Chrome or Safari style). Keep sits inside the address field,
  where the bookmark star is, and opens a bookmark-style bubble with the target, what is kept and what is not,
  and both verdicts. "Choose exact Views" turns the real tabs into checkboxes.
- **Borrows from / beats:** Things' project page and Fable B's prose summary. It beats **B** by making the whole
  page prose, with no three-column desk and no View-list slot. The return target is the live page itself, not
  a button. Provenance appears in the right margin only on hover or focus, or with `I` (Tufte sidenotes).
- **Fixes:** 1, 2, 3, 5, 6. It fixes 4 partly: review is a read-through with one item open at a time and one
  save that ends in a receipt.
- **Trade-off:** you cannot read the page and the letter at once. Only the page's peek stays visible. At
  960×700 the letter scrolls.
- **Keys:** ⌘J lifts or drops the page · Esc goes back one level, then to the page · ↑↓ rows · ↵ open · R review ·
  D decide · K knowledge · I how we know · / ask · ⌘⇧S keep · V choose Views · review: ↑↓, K keep, S skip,
  A accept, E edit, R reject, ⌘↵ save · decide: 1, 2, 3, ↵.
- **States:** letter, review, decide, knowledge by kind, keep this page, kept (receipt), Runtime unavailable,
  Run failed, provider unavailable, no Project.

### E · One at a time (`e-one-at-a-time.html`, glass)
- **Idea:** the Project is a drawer docked under the page. At rest it is one plain sentence in a status line
  ("Since 13:20: Run r-412 finished with 3 findings · 1 decision waiting · 2 need you · ⌘J"). Opened, it answers
  **one question at a time** (Needs you · Changed · Known · Threads · Running). "Needs you" shows one item at
  36 px, with the next item named at the side. Review is triage: a queue on the left, one card in the centre,
  one key per choice, then it moves on by itself, with a progress meter and one save.
- **Frame:** Safari-style compact. One row holds everything, and the active tab is the address field. Glass
  is used on the bar and the drawer shell; content panels stay opaque.
- **Borrows from / beats:** Linear triage and Superhuman's one-thing-at-a-time. It beats **A (sidecar)** because
  the page is never made narrower, and the at-rest presence is a sentence, not counts. It beats
  **C (summoned sheet)** because the page stays in view above the drawer, so you keep a page while you can see
  it. The exact View picker is a list in the drawer, under the pages it names.
- **Fixes:** 1, 2, 3, 4, 5, 6.
- **Trade-off:** while open, the drawer covers the lower half of the page. The other answers are one key away
  instead of on screen at once, which trades a full-page glance for fewer choices on screen.
- **Keys:** ⌘J opens it or puts it at rest · Esc goes back, then to rest · 1–5 questions · ←/→ previous and next
  item · ↵ act · R D K I / · review: ↑↓, K, S, A, E, R, O open the source, ⌘↵ save · ⌘⇧S keep · V choose Views.
- **States:** as D. "No Project" shows the drawer at rest, offering Project Home.

### F · Record (`f-record.html`, glass)
- **Idea:** the Project is its **Record**. ⌘J turns the vertical tab column into a **Stage** of live View
  thumbnails ("you were here"). The content area becomes one timeline with these parts:
  - 7 earlier entries, folded away;
  - a datum rule marking "Since you left · 13:20";
  - the r-412 entry;
  - a datum rule marking "Now";
  - a **waiting box** that holds the decision and the open question, like a pull request's merge box;
  - one line about Runs.

  Review sits in a **Changes** tab shaped like a pull request: `+ finding`, `~ change`, Keep/Skip or
  Accept/Edit/Reject per row, quote and source on the open row, Sources and Receipt as sub-tabs, and one
  **Submit review**. Every write prints its receipt into the Record.
- **Frame:** hybrid, Edge-style: an address bar on top and vertical tabs on the left. Identity is in the column
  header. Glass is used on the bar and the column.
- **Borrows from / beats:** GitHub's pull request conversation and its changed-files view, and macOS Stage
  Manager. It beats **B (desk View)** because your Views stay visible and live while the Project is open.
  Keeping is just ticking thumbnails. Failures sit in time order (Claude down at 15:02, Run stopped at 15:12,
  Runtime down at 15:16), so "what changed" and "what failed" read in one order.
- **Fixes:** 1, 2, 3, 4, 5, 6.
- **Trade-off:** it has the most structure of the three (column, tabs, timeline). A busy Project's timeline gets
  long, so older entries stay folded. Live thumbnails cost memory in a real build.
- **Keys:** ⌘J · Esc · 1–4 tabs · R Changes · D decide · K knowledge · I how we know · / ask · Changes: ↑↓, K, S,
  A, E, R, ⌘↵ submit · decide: 1, 2, 3, ↵ · ⌘⇧S keep (click thumbnails, then ↵).
- **States:** as D.

## My pick

**D · Letter** should win, across all six. It answers the four questions with one sentence and two numbered
steps. It keeps the browser people already know: a tab strip, and Keep where the bookmark star is. It has the
clearest one-key return, because the return target is the live page itself. Among Fable's set, B is the
strongest, and D keeps B's best idea (the prose summary) while cutting B's desk down to a letter. D should
steal two ideas:
- **from E:** the triage review (one card, it moves on by itself, a progress meter) for its review page;
- **from F:** the "since you left" datum rule and the receipt printed into the history, so the finishing moment
  stays in the record.
