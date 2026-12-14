# 11 · Browsing spaces and Profile management · Fable variants

## What the current design gets wrong
1. The page promises "a plain statement of what a Profile holds and what a space does not" but gives it no place; the launcher is just grouped rows, so the hardest idea in the product is left to be inferred · Tesler's Law (the complexity has to live somewhere visible, or the person carries it) · State brief → Visible content.
2. After creation a space has no verbs: no rename, reorder, retire, or Project link anywhere on the page, so every later change has no home · Jakob's Law (every tab or space manager offers these in place) · Allowed actions.
3. Nothing says what retiring a space does to its open Views or what the Profile keeps; the only destructive flow described is Profile delete · Peak-End Rule (the end of a space is the moment that gets remembered) · Recovery / next state.
4. The "logged-in state hint" is required on every row, but it only decides anything when a View moves or a route conflicts; on the launcher it is noise · Hick's Law · Required states → Logged-in state hint.
5. The managed Profile in the sample world (Halden, extensions locked by policy) has no state on the page; only Protected (locked/hidden) Profiles are covered · Postel's Law / error prevention (say what the lock forbids before the person hits it) · Required states.
6. Eleven required states, five of them gated for later (ephemeral, Guest, hidden spaces, Personas), weigh on an MVP surface that should scale down to one Profile · Hick's Law and Miller's Law · Required states.

## Variants
### A · Shelf (`a-shelf.html`)
- Idea: manage spaces where they already live, in the sidebar; "Manage" (⌘⇧M) widens the sidebar into a workbench with handles, menus, Profile chips (Sign-ins, Extensions) and "New space in …" under each Profile.
- Borrows from / beats: Arc's sidebar spaces, Edge vertical tabs. Beats Arc by grouping spaces under a named, marked Profile with its holdings on the shelf header, and by stating plainly that a new space inherits the Profile's sign-ins.
- Fixes: 1 (explainer card in manage mode), 2 (inline rename, ⌥↑↓ and drag reorder inside a Profile only, retire, link), 3 (retire sheet names the Views and what the Profile keeps), 5 (managed notice + locked sheet), 4 (sign-in hint only in the move sheet).
- Trade-off: the sidebar carries a lot in manage mode; the Views list hides while managing; a 15-Profile case needs the sidebar to scroll.
- Keys: ⌘⇧M manage/done · ↑↓ move · ↵ open · N new space · R rename · ⌥↑↓ reorder · ⌫ retire · esc close.
- States: default, manage, create, move-view, retire, unavailable, managed, one-profile, greyscale, link-project, rename, reorder.

### B · Passport (`b-passport.html`)
- Idea: the Profile tile in the masthead opens a glass sheet with two columns, Profiles on the left as passports (what each holds), the chosen Profile's spaces on the right; create, rename, link, retire and "move a View" all happen in that same geometry.
- Borrows from / beats: Chrome's profile picker and 1Password vaults. Beats Chrome by showing spaces inside each identity instead of a flat grid, and by making a cross-Profile move state its sign-in consequence per destination before the button is pressed.
- Fixes: 1 (the layout itself; one sentence per column), 2, 3, 4 (hints only on destinations), 5 (managed passport, locked chip, SSO note), 6 (collapses to one column with one Profile; passports scroll for many).
- Trade-off: one more step than A for a quick rename; glass over a dark page needs the 92% panel tint to stay legible (checked in Ink).
- Keys: ⌘⇧M open/close · ←→ column · ↑↓ move · ↵ open · N new · R rename · ⌥↑↓ reorder · ⌫ retire · esc back/close.
- States: default, sheet, create, move-view, retire, unavailable, managed, one-profile, greyscale, link-project, rename.

### C · Floor plan (`c-floor-plan.html`)
- Idea: a settings page (dunton://spaces) that opens as an ordinary View; Profiles are rooms with a wall between them labelled "nothing crosses", spaces are desks inside a room, and a desk can move inside its room but never through a wall. A one-line legend names what stays in the room and what crosses.
- Borrows from / beats: Chrome's settings-as-a-tab (Jakob), Firefox containers. Beats both by drawing the isolation boundary instead of describing it, and by keeping Profile-level actions on the room's plaque and space-level ones on the desk.
- Fixes: 1 (the picture), 2, 3, 4, 5 (managed plaque, locked chip, disabled Remove), 6 (one room, no walls, with one Profile).
- Trade-off: it is a destination, not a sidebar gesture; at 960 wide the rooms stack and the walls go horizontal; it is the boldest and the least like the earlier sidebar-only picks.
- Keys: ⌘⇧M open/close · ↑↓ desks · ←→ rooms · ↵ open · N new in this room · R rename · ⌥↑↓ reorder · ⌫ retire · esc close.
- States: default, create, move-view, retire, unavailable, managed, one-profile, greyscale, link-project, rename, remove-profile, browsing.

## My pick
B · Passport. It teaches "a Profile holds, a space organizes" with its shape: the left column is identities, the right column is places inside the chosen identity, and every task, including moving a View, is done by picking a passport first and a place second. It scales down to one column with one Profile and up to a scrolling passport list with fifteen. It should steal A's in-sidebar quick actions (rename and reorder without opening the sheet) so the common edits stay one gesture away, and C's "nothing crosses" wall label as the divider between its two columns, plus C's legend line about moved Views reopening with the new Profile's sign-ins.

## Port to the one prototype (wave 1, 2026-10-28)
- Files: `one/ports/11-spaces.{a,b,c}.{js,css,paths.js}` + `one/views/_shared/fable.js` (model, menus, dialogs shared by the three).
- A Shelf → `side-panel` (the frame owns the sidebar now); B Passport → `overlay` (quiet state closed); C Floor plan → `page`. Create, retire, add and remove are `dialog` states; move-a-View and link-a-Project are frame menus with the sign-in consequence on each destination.
- Frame per Profile / space: the Profile menu and the space ⋯ carry `Browser frame: <value> · <source>` with the four frames and a "Same as …" reset; a row shows "<frame> here" only when it stores its own.
- Cut for Heft (not hidden): per-Profile "New space" rows (now in the Profile menu and the N key), the manage explainer, the legend to one line, 32 px plaque marks (three hues) to 18 px.
- Blocked by requests R-10 (space verbs on the shell: local model meanwhile), R-11 (menu notes at 12 px: consequences folded into labels), R-12 (side-panel territory at 960).
