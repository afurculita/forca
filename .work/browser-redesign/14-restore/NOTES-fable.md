# 14 · Working Set restore · Fable variants

## What the current design gets wrong

1. The sitemap says "there is no restore-everything default", so the common case (quit at night, launch in the morning) needs a selection step every time · Jakob + Hick (Chrome and Firefox make the common case one click) · sitemap "Required states → Selection".
2. It never says *where* each window comes back: three windows on two Profiles are described as one Working Set, not as three windows each returning to its own space · Identity before consequence · "State brief → Visible content".
3. The lost form text is only a footnote in the data, not a first-class message; Chrome loses it silently too · Peak–End (the failure is the memorable part) · "Recovery / next state".
4. No undo after a restore: once 20 tabs open, the only fix is closing them one by one · Postel / error recovery · "Allowed actions" (cancel mid-restore only).
5. Session restore and Project Working Set restore are the same mechanism in the text, but one is a browser-core record and the other needs the Runtime; "Runtime unavailable" would block both · Authority rule (two independent checks) · "Durable owner".
6. A restore into a different Profile is "announced", but the design prompt never shows the *explicit* alternative (open in the capture space), so the only visible path is the signed-out one · One obvious next action · "Boundaries → Open in capture space".

Shared mechanism in all three variants: everything is selected by default; **↩ brings it all back**, ⌘↩ brings only this window, esc keeps the session for 30 days ("later" is never "lost"). Nothing loads until you look at it, so restoring all is cheap and safe. Each window returns to its own space on its own Profile; the Profile mark and name sit on every window header. The unsaved form and the expired Linear sign-in are stated up front in one honest block (not kept / sign-in / safe) and again in the receipt toast. Undo ⌘Z closes what was restored and keeps the session. A locked Profile holds its Views in place; the only way to open them elsewhere is an explicit, named, signed-out action. Runtime down shows two verdicts (browser core ready / Runtime unreachable) and session restore still works. Project Working Set restore names the destination space + Profile and placement before anything opens, and shows the two Resources captured under Halden (client) with the explicit "Open these 2 in Halden SSO instead" choice.

## Variants

### A · Desk as it was (`a-desk-as-it-was.html`)
- Idea: the launch screen *is* the frame. The sidebar is already filled with parked Views; a sheet on survey paper shows the three windows as three stacks (space, Profile, Views) and ↩ brings them back; you prune afterwards instead of picking first.
- Borrows from / beats: Firefox lazy session restore (nothing loads until clicked) + Chrome's one-click bubble, but with a visible answer to "what comes back and where" and an honest "not coming back" line Chrome never shows.
- Fixes: 1, 2, 3, 4, 5, 6.
- Trade-off: opt-out selection; someone who wants 3 of 13 clicks ten times (or presses 2 and 3 to drop whole windows).
- Keys: ↩ all · ⌘↩ this window · esc start fresh · 1 2 3 toggle a window · ↑↓ rows · space toggle · ⌘A all/none · ⌘Z undo · ⇧⌘T show last session.
- States: launch · partial · restoring (7 of 13, traverse rail, esc keeps what opened) · done + undo toast · Profile unavailable · Runtime unavailable · Project's Working Set (destination, placement, cross-Profile group) · No Working Set.

### B · Return ticket (`b-return-ticket.html`)
- Idea: the summoned palette, on glass, in the switcher's list grammar: three groups, one checklist, a filter field, a status column per View (ready / sign-in needed / form text not kept / Thread tab), two verdict dots in the footer.
- Borrows from / beats: Firefox about:sessionrestore (checklist) and Tab Stash, but typed filtering, whole-window toggles on number keys, per-row truth about what will happen, and a Working Set mode in the same surface.
- Fixes: 1, 2, 3, 4, 5, 6; best at partial restore (Miller: grouped, filterable).
- Trade-off: a dialog over the window; the honest block and key legend make the palette the densest of the three.
- Keys: ↩ all checked · ⌘↩ this window · esc later (clears filter first) · type to filter · ↑↓ rows and groups · space toggle · 1 2 3 window · ⌘A · ⌘Z undo · ⇧⌘T.
- States: same eight as A.

### C · Three doors (`c-three-doors.html`) — the bold one
- Idea: the window steps back, Mission-Control style, and shows last night's three windows as small true previews (mini sidebar, mini page) with the Profile plate under each. ↩ brings all back; ←→ picks a door; space keeps or skips it; ↓ opens its View list.
- Borrows from / beats: macOS Mission Control / Exposé (recognition over reading) and Arc's archive, but with identity on every door, honest tags pinned to the exact window (Linear sign-in, Persona form text), a frosted lock plate for an unavailable Profile, and one keystroke for the common case.
- Fixes: 1, 2, 3, 4, 5, 6; zero reading: you recognise the desk instead of parsing a list.
- Trade-off: previews cost space (plates truncate at 960 px) and the mini text is thumbnail-scale, not UI-scale; per-View picking takes one more key than B.
- Keys: ↩ all · ⌘↩ focused window · ←→ door · space keep/skip · ↓ pick Views · ↑ back · 1 2 3 · esc later · ⌘Z undo · ⇧⌘T.
- States: same eight as A.

## My pick

**A** should win. It makes the common case what Chrome and Firefox never managed: no dialog, no reading, one ↩, and the window you land in already looks like your desk because the parked Views are in the sidebar before you decide anything. It keeps all the honesty (not kept / sign-in / safe, two verdicts, locked Profile, undo) in one calm sheet that is also the Project Home for a Working Set. It should steal **B's status column** (a per-row "ready / sign-in needed / form text not kept" instead of notes on two rows only) and **C's lock plate** copy on the locked window, and it should keep B's filter field in mind for Working Sets of 20+ (Miller), where the three-stack sheet will need a fourth group or a filter.
