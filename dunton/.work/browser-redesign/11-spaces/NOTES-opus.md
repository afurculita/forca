# 11 · Browsing spaces and Profile management · Opus variants

## What the current design gets wrong
1. Identity is a small letter tile in one pink everywhere. The three Profiles barely differ, and in greyscale only a 9px letter is left · B2 constraint (name and mark, never colour alone; the indicator is the last thing dropped) and Von Restorff · `_challenges.md` B2, state brief "Focus / accessibility".
2. Every change happens in a separate surface (manage mode, a sheet, a settings page). Renaming or moving one View costs a mode switch first · Jakob's Law and Fitts (act on the thing where it is) · "Allowed actions".
3. "A Profile isolates, a space organizes" is taught with words (a legend, an explainer card). Words get read once; behaviour is felt every day · Tesler's Law and mental-model fit · "a plain statement of what a Profile holds".
4. Rows repeat what the group already says: an account email and "General · no Project · Studio" on every space row · Hick and Miller · "Visible content".
5. Going to the neighbouring space of the same Profile, the most common move, always needs a list. Nothing makes it immediate · Doherty and Fitts · Claude Design prompt, "Goal: make the route to another named space immediate".
6. The sign-in consequence of moving a View appears after the destination is chosen, not on the destinations themselves · Identity before consequence · "Logged-in state hint".

## Variants
### D · Livery (`d-livery.html`)
- Idea: a familiar top tab strip and toolbar where the Profile owns the whole window's material (its tint as a wash, plus a texture that survives greyscale: Studio ruled lines, Personal dots, Halden hatching). Spaces live in one menu on the left; the Profile lives in a card on the right.
- Borrows from / beats: Chrome's per-Profile frame colour and profile button, Edge's workspaces menu, Safari's tab context menu. Beats Chrome because the frame carries texture, mark and name (not hue alone) and because spaces sit inside each Profile. Beats Fable A/B by keeping both surfaces small and where people already look, and by splitting them in space: left organizes, right isolates. Its one-time illustrated explainer appears once and never again.
- Fixes: 1, 2 (rename, reorder, link and retire happen inside the menu), 4 (rows show name, Views and a Project only when linked), 6 (the Move submenu says "same sign-ins" or "not signed in to withpersona.com" per Profile before you pick).
- Trade-off: the tinted strip is loud in Cream for people who want a neutral browser; it needs a "quiet frame" preference. The menu is one more step than Fable A's in-sidebar rename.
- Keys: ⌘⇧M spaces menu · ↑↓ ↵ open · R rename · ⌥↑↓ reorder · L link · ⌫ retire · N new space · P Profile card · ⌥⌘M move this View · esc closes one layer. Drag a tab onto the space button and the menu springs open.
- States: browse, menu, first-time explainer, create, move-view, retire, managed (Halden window + locks), unavailable, greyscale, rename, link, profile card, one Profile.

### E · Lanes (`e-lanes.html`)
- Idea: each Profile is a lane and its spaces sit side by side in it. ⌃← ⌃→ or a two-finger swipe moves between the spaces of one Profile, and the swipe stops at the lane's end with "End of Studio". ⌘⇧M zooms out to every lane at once, where spaces are live thumbnails you manage by direct manipulation.
- Borrows from / beats: Arc's swipe between spaces, macOS Mission Control, Safari's compact bar on glass. Beats Arc, where a swipe can silently cross into another Profile; here the gesture itself is the boundary. Beats Fable C (a document you read) because the overview is the live windows: drag a View's favicon onto another space to move it, drag a thumbnail to reorder, double-click a name to rename. A cross-Profile drop says "opens signed out" while you hover, then asks once.
- Fixes: 1 (tinted glass, lane position dots, mark and name), 2, 3 (the swipe teaches the rule), 5 (neighbouring space is one gesture), 6.
- Trade-off: the most novel of the six. The overview is a real mode, and six live thumbnails cost memory. Swipe needs a trackpad; the keyboard twin is ⌃← ⌃→ and M-then-arrows for moving a View.
- Keys: ⌃← ⌃→ swipe · ⌘⇧M overview · in overview ←→↑↓ pick · ↵ open · R rename · ⌥←→ reorder · M lift a View, arrows carry it, ↵ drop · L link · ⌫ retire · N new space in this lane · P Profile panel · esc.
- States: browse, overview, wall (swipe stops), move-view (drag across Profiles), create, retire, unavailable, greyscale, profile panel (Halden locks), rename, link, one Profile.

### F · Rail (`f-rail.html`)
- Idea: identity is a sentence along the bottom of every window, Profile › space › site, the way VS Code's status bar names the machine you are on. Each Profile has an emblem shape (Studio a square, Personal a circle, Halden a shield), so it survives greyscale without hue or texture. The rail is also the door: one keyboard-first list rises from the emblem, every space hangs under its Profile like files under a folder, and ⌘K shows the actions for whatever is picked.
- Borrows from / beats: VS Code's status bar and remote indicator, Raycast's list and action panel, Edge's slim vertical tabs, Finder's outline view. Beats Fable B's two-column sheet on speed: ⌘⇧M, type "lis", ↵. Typing "new" offers "New space in Studio / Personal / Halden (client)", so choosing the Profile is part of the command. Space actions and Profile actions are two different ⌘K lists, so the difference between organizing and isolating is visible in what you are allowed to do.
- Fixes: 1 (shape + name, plus the address-field chip near prompts), 2, 4, 6 (in Move mode every destination row shows "same sign-ins" or "signed out of withpersona.com").
- Trade-off: the least visual of the six; it rewards keyboard people more than pointer people. A bottom rail is further from where permission prompts appear, so the address field repeats the emblem.
- Keys: ⌘⇧M list · type to filter or run a command · ↑↓ ↵ · ⌘K actions · ⌘R rename · ⌘L link · ⌘⌫ retire · ⌘N new space · ⌥⌘↑↓ reorder · ⌘M move this View here · ⌥⌘M move this View… · esc steps back.
- States: browse, list, space actions, Profile actions (Halden locks), create, move-view (sign-in hints), retire, unavailable, greyscale, move-confirm, rename, link, Halden window, one Profile.

## My pick
E · Lanes. It is the only variant where nobody has to read anything to learn the rule: you swipe freely between Studio's spaces because they share everything, and the swipe stops where Studio stops. The overview then makes every everyday change a direct one (drag a View, drag a space, type over a name) on the real windows, and the consequence of crossing a Profile appears while you hover, not after. It should steal D's whole-window livery (the texture in the tab bar, not just tinted glass) so identity reads from across the room, F's emblem shapes for the marks so greyscale never depends on texture alone, and F's ⌘⇧M-type-↵ list as the fast path when you already know the space's name. From Fable it should take C's legend line about moved Views reopening with the new Profile's sign-ins.
