# 07 · Knowledge-aware command box · Fable variants

## What the current design gets wrong

1. The box hides what Enter will do until after Enter; a URL, a Find and a Change all look like the same list row · Doherty / Jakob (feedback before commit) · sitemap "State brief → Visible content" asks for "proposed effect" but the Claude Design prompt only shows modes.
2. Mode is a picker (**Search Knowledge / Change Knowledge / Ask Dunton**) the person must choose before typing; the omnibox habit is to type first · Hick, Jakob · sitemap "Trigger" row.
3. Project and scope are stated once in a header and then disappear behind results; nothing tells you a result is from *this* Project only · Identity before consequence · sitemap "Identity and route".
4. Ask reads like a chat field: question in, answer out, in the same box · B3 constraint ("never a permanent ambient chat field") · sitemap "Grant and conversational Thread".
5. Runtime failure is one generic error; Find, Change and Ask all go dark, and navigation looks dark too · State contract (Runtime unavailable is its own message; browser core still works) · sitemap "Recovery / next state".
6. The receipt is a toast; nothing names the record, the revision or the undo · Peak-end, "Nothing silent" · sitemap "Receipt / recovery".

## Variants

### A · One field (`a-one-field.html`)
- Idea: one field, no mode picker; the first word you type decides the lane and a lane word (Go · Views · Find · Change · Ask) morphs beside the input, so you always know what Enter does before Enter. Glass shell over the page; preview, handoff and receipt are opaque cards inside it.
- Borrows from / beats: Chrome omnibox (type-first, zero friction) but every row carries its verb and key; Arc command bar (switch to open View) but a View in another space or Profile says so before you switch; Raycast (actions) without a second panel to learn.
- Fixes: 1, 2, 3 (bound line under the input never leaves), 5 (status card per lane; Views and web still live), 6 (receipt tape with revision, sources, undo).
- Trade-off: lane detection is a grammar (`decide:` `note:` `remember:` `ask …`); it has to be learned once, and a long Change preview pushes results out of a 640px box.
- Keys: ⌘K / ⌘T open empty · ⌘L open with current URL selected · Tab / ⇧Tab force a lane · ↑↓ move · ↵ act · ⌘↵ open in split · ⌘1–9 toggle a source · ⇧↵ new Thread · ⌘↵ Run · ⌘Z undo on the receipt · Esc keeps editing, then closes.
- States: open empty, typing a URL, switch View, Find "onfido", Change preview, receipt, Ask handoff, no results, Runtime unavailable, no Project, closed frame.

### B · Two pane (`b-two-pane.html`)
- Idea: a wider sheet with the result list on the left and the exact effect of Enter on the right, live for every selected row: a finding shows its quote and citation, a proposal shows its before/after diff with Accept/Reject/Defer, a View shows which space and Profile it switches to, a Change shows the full record, an Ask shows the source set and the Grant.
- Borrows from / beats: Raycast's detail pane, but ours shows consequence (what is written, what leaves the device, who checks it) instead of metadata; Linear ⌘K's lane chips (⌘1–5) but auto-detected, so typing never needs them.
- Fixes: 1 (the pane is the preview), 3 (Project, space and Profile on every pane), 4 (Ask pane is a Grant, the answer lands in the Thread tab), 6. Change lets ↑↓ switch Decision / Note / Memory without retyping (ambiguity → disambiguation, sitemap "Change draft").
- Trade-off: 920px wide; at 960 the list narrows to 320px and titles truncate. More to read for a plain URL.
- Keys: ⌘K / ⌘T / ⌘L open · ⌘1–5 lanes (press again to go back to auto) · ↑↓ move (in Change: pick the kind) · ↵ act · ⌘↵ split · ⌘1–9 toggle a source in Ask · A / E / R / D on a proposal · ⇧↵ new Thread · ⌘↵ Run · ⌘Z undo · Esc.
- States: same eleven as A.

### C · Typed line (`c-typed-line.html`) — the bold one
- Idea: the prefix you type becomes a token inside the field (`decide: ` → a **Decision** chip, `ask ` → an **Ask** chip), and a sentence of slot chips under the field shows everything Dunton parsed: verb, text, Project, sources, what it resolves, where it goes. Tab cycles the token (Decision → Note → Memory, or Continue Thread → New Thread → Run); Backspace at the start removes it. Find gets a kind filter row (all · finding · proposal · source · View · web) that Tab walks.
- Borrows from / beats: Fantastical's natural-language parse preview, applied to a browser command box; Spotlight's single line, but nothing is guessed silently — every parsed slot is visible and editable before Enter.
- Fixes: 1, 2 (no picker, the token *is* the mode), 3 (Project and Profile are slots in the sentence), 4, 6.
- Trade-off: two rows of chips above results cost height, and the token mechanic is new (a person who deletes the prefix text expects the chip to go too; it does, but only from caret 0).
- Keys: ⌘K / ⌘T / ⌘L open · Tab cycles kind / destination / result kind · ⌫ at start removes the token · ↑↓ move · ↵ act · ⌘1–9 toggle a source · ⌘Z undo · Esc.
- States: same eleven as A.

## My pick

**A · One field** should win. It keeps the omnibox contract that Jakob's law demands (type first, Enter goes) while making the three Dunton routes legible without a picker, and it is the only one that stays small enough to feel like a browser surface rather than a console. It should steal two things: B's live detail for proposals (before/after diff with Accept / Reject / Defer on the row, since review is where silence hurts most) and C's token lift for Change and Ask, so the prefix stops being plain text and the kind can be flipped with Tab instead of retyped.
