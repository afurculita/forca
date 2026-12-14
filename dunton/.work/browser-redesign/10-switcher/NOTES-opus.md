# 10 · Project switcher · Opus variants

## What the current design gets wrong
1. The page never makes the core fact physical: a Window never mixes spaces, so switching to another space brings a *different Window* forward. Designs then draw a switch as "the tab strip changes", which teaches the wrong model · Jakob's Law (people already know Windows) · § Required states, "Same-Profile, different-space switch".
2. "A direct labelled choice is silent" and "identity before consequence" are never reconciled. The page says what must *not* appear after a cross-Profile switch, but not what the person reads *before* it · Identity before consequence · § State brief "Identity and route" + § Claude Design prompt "Must hold".
3. A Project with no space has no place in a map grouped by Profile, because it belongs to no Profile yet. Designs bury it in a list row · Law of Common Region · § Required states, "First Project use".
4. The resolver-picked route must be shown next to the direct one, but no surface is named for it, and Fable's set has no such state · Von Restorff (the announcement must be the only loud thing) · § Claude Design prompt, "Variations".
5. The triggers have no positional jump. ⌘1–9 is the browser convention for tabs and the Slack convention for workspaces, so the fastest path to a known Project is still a picker · Fitts + Jakob + Doherty · § State brief, "Trigger".
6. Every row carries why + space + Profile + counts + keys, so the one fact that matters gets lost · Hick + Miller · § State brief "Visible content" (six facts per Project), and all three Fable variants.

## Variants

### D · Window stage (`d-window-stage.html`)
- **Idea:** Mission Control for Projects. Hold ⌥Tab, or click the space plate, and the Window steps back onto a stage. Every space is shown as its live Window, on its Profile's shelf: Studio on top, Personal and Halden (client) side by side. Projects with no space sit in a dashed "No space yet" column. Enter flies the chosen Window forward until it fills the screen.
- **Borrows from / beats:** macOS Mission Control and Fable's B flip deck. It beats B because each card is a real Window, about 340×212, showing the page you get back (B's cards were too small to read), and because the switch animation *is* a different Window coming forward. It beats Mission Control because shelves group Windows by Profile (mark + name + account) and positions never reorder.
- **Fixes:** 1, 2, 3, 6.
- **Trade-off:** it uses the most pixels and the most motion. Thumbnails need cached snapshots in a real build. With 20 Projects a shelf scrolls sideways.
- **Keys:** ⌥Tab tap = previous · hold = walk, let go = switch · click the plate = stage stays open · type = filter (non-matches dim in place) · `!` = needs you · ←→ along a shelf, ↑↓ between shelves · ↵ · Esc (clear, then close) · S/P/H = Profile for a first space.
- **States:** open (previous preselected) · typing "lis" (Personal shelf ringed, S→P line) · mid-switch (Lisbon Window coming forward, Halden stays on its shelf) · after Halden → Async runtime · after Halden → Lisbon (direct, silent) · resolver route (announced, undo) · first space (one dashed slot per shelf) · archived Project · Runtime unavailable.

### E · One line (`e-one-line.html`)
- **Idea:** a radically small, Spotlight-sized switcher on a Safari-style compact frame. Open it with ⌥Space (Alfred's default) or the plate. The type is big (30px query, 21px answers) and it shows at most five answers. A same-Profile answer gets one quiet line under the list. A cross-Profile answer gets a **door**: S → P marks, "A different Window comes forward, on Personal", the account, and what stays. Only a change of identity adds chrome.
- **Borrows from / beats:** Spotlight, Alfred, Raycast, and Fable's C go palette. It beats C on density: no preview pane, no sections, no status footer, five rows. It keeps C's best idea (big mark + shift line) but shows it only when identity changes. The compact one-row frame also tests a frame other than the sidebar.
- **Fixes:** 2, 4, 6.
- **Trade-off:** the list is ranked, so it reorders, which gives the weakest spatial memory of the six. It has no map of all Projects.
- **Keys:** ⌥Space open · ⌥Tab tap = previous, hold = walk · type · ↑↓ · ↵ · ⌘1–⌘5 = row · `!` · Esc (clear, then close) · S/P/H.
- **States:** open (previous first, then attention rank) · typing "lis" (door to Personal) · two spaces called General (told apart only by mark + Profile name) · after-same · after-cross · resolver · first space · archived · Runtime unavailable.

### F · Desk rail (`f-desk-rail.html`)
- **Idea:** the peek rail (B4-D), the one form Fable did not try. A 76px rail of fixed slots, grouped by Profile. A Profile's mark opens its general space, its Project tiles sit below, and Projects with no space sit in a dashed group. ⌥1–⌥6 jump with no picker. Hovering a tile shows its label. Holding ⌥Tab peeks every name, level with its tile, plus the destination. ⌥⌘↑↓ walk desk by desk and stop once at a **Profile seam** (92px mark, name, account). That two-step exists only when identity changes *and* the move was unlabelled. A slot key or a click goes straight.
- **Borrows from / beats:** the Slack and Discord workspace rail (⌘1–9), Arc's space swipe, macOS Spaces. It beats Fable's A map rail because 44px positions are learnable and a known Project is one chord with zero UI. The seam makes crossing Profiles physical without adding a confirmation to labelled choices.
- **Fixes:** 1, 2, 3, 5.
- **Trade-off:** the monograms (HO, AR, ML) must be learned. A permanent rail costs 76px. 20 Projects overflow the rail (it would need scrolling or folders).
- **Keys:** ⌥1–⌥9 · ⌥Tab tap/hold · ⌥⌘↓/↑ (at a seam: press again to cross, or the other way to stay) · grid button = pinned peek · type · ↑↓ · ↵ · Esc · S/P/H.
- **States:** hold-peek (previous preselected) · typing "lis" · ⌥⌘↓ stops at the Personal seam · after-same · after-cross · resolver · first space · archived (its slot stays, so nothing else moves) · Runtime unavailable.

### Shared by D, E and F
- **One key grammar:** ⌥Tab or ⌃Tab tap = previous Project, silent. Hold = walk. Let go = switch. Esc = stay.
- **Direct vs resolver:** "After Halden → Lisbon" shows zero identity chrome; only the plate changes to "P Personal · Lisbon move". "Resolver route" shows a notice with S → P marks, the reason (your idealista.pt rule), "Undo: open it on Studio ⌘Z" and "Change the rule". The two states sit next to each other in the state menu.
- **What you leave:** "Halden onboarding redesign keeps its 6 Views on Studio, exactly as they are. The Run … keeps going." Every other Window's toolbar shows "Run · Async runtime · 3 of 5".
- **Errors:** *Archived:* what happened → nothing opened, you are still in Halden onboarding → Restore and open / Choose another. *Runtime unavailable:* two verdicts (Browser core ✓ 6 spaces · Runtime ✕ since 15:18) → Windows safe, switching still works, names from 15:12 → Retry.
- **First space:** the Profile's mark letter is its key. No Profile is preselected. "Its 9 sources were captured on Studio" is shown as a fact, not a default.
- **Not drawn:** a Project with two spaces (data.js has none; D and F would show two labelled Windows or tiles, E two rows). The dormant re-entry brief (it would sit in the destination area, only when warranted).

## My pick
**D · Window stage** should win, and it should steal F's slot keys. D is the only variant where the hard rule is the interaction itself: you see every Window on its Profile, and the one you pick physically comes forward while yours stays on its shelf. That makes it as clear as a map. Its ⌥Tab tap and hold make it as fast as ⌘Tab. Adding F's ⌥1–⌥9 (stage positions never move, so numbers stay true) gives a known Project a zero-UI path. From E, keep the rule that identity text gets loud only when the destination crosses Profiles. D already does this in its top line; keep it that strict. If the founder wants the smallest footprint, F is the same map folded into a rail.
