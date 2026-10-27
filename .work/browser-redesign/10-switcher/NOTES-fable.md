# 10 · Project switcher · Fable variants

## What the current design gets wrong
1. The Claude Design prompt asks for the switcher "rendered in the winning shell" but never says what the person sees *before* Enter, so the cross-Profile case is only safe by announcement after the fact · Identity before consequence (design-context "Interaction floor") · sitemap § Claude Design prompt, "Layout".
2. "Projects ordered by recency and favourites" fights "stable icon, colour, and position for spatial memory" in the same table row · Law of Common Region / spatial memory · sitemap § State brief, "Visible content".
3. The previous-Project command is listed as a trigger but has no key and no visible target · Jakob (⌘Tab tap = back) · sitemap § State brief, "Trigger" + § Required states, "Several spaces".
4. "First Project use" is written as a rule, not a moment: nothing says what the person reads when a Project has no space, so a designer defaults to a modal · Hick + zero-picker rule · sitemap § Required states, "First Project use".
5. Nothing tells the person what happens to the Views they leave or to a Run in flight, so a switch feels like closing work · Peak-end + Doherty (the fear of loss slows the hand) · sitemap § Required states, "Background Runs continue".
6. Runtime unavailable, missing Project and archived Project share no copy at all; the page lists recoveries only as arrows · State contract ("never share one message") · sitemap § State brief, "Recovery / next state".

## Variants

### A · Map rail (`a-map-rail.html`) — B4-A sidebar list, evolved
- Idea: the sidebar *is* the map. Open the switcher and the Views list gives way to every Project, grouped under its Profile (mark + name + account), in a fixed order that never reorders; a one-line "destination card" unfolds under the highlighted row and says, in words, which Window opens on which Profile.
- Borrows from / beats: VS Code's recent-projects list and Arc's space rail. Beats both by grouping by identity (Common Region does the identity work before Enter) and by never reordering (your hand learns "second row = Async runtime").
- Fixes: 1, 2, 3, 4, 6.
- Trade-off: 276px is narrow; long names truncate, and the verbs sit at the bottom of a scrolling list at 960×700.
- Keys: ⌃Tab tap = previous Project · ⌃Tab hold = open with previous preselected, keep tapping to flip, let go to switch · type = filter in place · `!` = attention only · ↑↓ · Enter · Esc (back, then close).
- States: rest · open (previous preselected, same Profile) · typing "lis" · selection crosses to Personal · after Halden → Async runtime · after Halden → Lisbon · first space (choose Profile) · archived Project · Runtime unavailable.

### B · Flip deck (`b-flip-deck.html`) — B4-B overlay, bold, glass
- Idea: a ⌘Tab for Projects. Hold ⌃Tab and a glass deck rises over the window: Profile lanes with fixed card positions, the previous Project already selected, so a tap flips back and a hold walks the deck. A display-size destination line above the cards names the space and its Profile (mark + name + account) before you let go; a "stays" strip below shows the favicons of the Views you leave and the Run that keeps going.
- Borrows from / beats: macOS ⌘Tab (tap/hold semantics, release to commit) and Arc's space switch. Beats ⌘Tab because positions never reorder (filter dims cards in place instead of removing them) and because the identity of the destination is readable at hero size before the switch; beats Arc because the Profile lane, not a colour, carries identity.
- Fixes: 1, 2, 3, 5, 6 (4 too, in a wide panel).
- Trade-off: the overlay covers the page for a beat and costs more pixels than a list; lanes wrap at 960 wide.
- Keys: ⌃Tab tap = previous · hold to flip, let go to switch · ←→ / ↑↓ · type = dim non-matches · `!` = attention only · Enter · Esc (clear filter, then close) · click the scrim to close.
- States: same nine as A.

### C · Go palette (`c-go-palette.html`) — B4-C palette with a destination preview, the founder's summoned-palette pick evolved
- Idea: the summoned palette in a "Go" mode: a ranked list on the left (Recent, Needs attention, Verbs), and on the right a preview of the destination that is itself the identity surface: Profile mark at 56px + name + account, a one-line "you are on Studio now" shift note when crossing Profiles, the Views that come back, Knowledge counts, the Run that continues, and a confirm verb that names the space ("Switch to Lisbon move"). First-space Profile choice, the archived explanation and the Runtime banner all live in that same pane, so there is never a second dialog.
- Borrows from / beats: Raycast and Linear ⌘K (type-first speed, sections), Arc command bar. Beats them because the right pane shows *what will happen* before Enter, which is what makes a cross-Profile jump safe without a confirmation step.
- Fixes: 1, 3, 4, 5, 6 (2 partly: Recent is most-recent-first by design; the preview compensates for the lost spatial memory).
- Trade-off: the weakest for recognition at a glance (lists reorder), and the palette is tall at 960×700.
- Keys: ⌃Tab tap = previous · hold to flip the list · type to filter and rank · ↑↓ · ←→ = choose the Profile for a first space · Enter = the verb the button names · Esc (clear, then close).
- States: same nine as A.

## My pick
B · Flip deck should win. It is the only one that is both as fast as ⌘Tab (tap = back, hold = walk, release = go, no Enter needed) and as clear as a map (Profile lanes in fixed positions, destination named at display size before release, the Views and the Run you leave shown underneath). It should steal two things: C's destination preview for the hero mark + "you are on Studio now" shift line, and A's "Type to filter" that works the moment you start typing, which it already does but should also move the selection to the first match. If the founder wants the smallest footprint instead, A is the same model folded into the sidebar.
