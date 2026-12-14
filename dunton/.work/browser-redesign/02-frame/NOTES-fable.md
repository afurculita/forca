# 02 · Browser frame · Fable variants

Territory: **Evolve**. All three keep the founder's earlier picks (sidebar lineage, provenance stack, summoned palette with no resting text field, no New Tab Page) and push each rung of the Density Ladder to be the best frame it can be. C is the bold one.

## What the current design gets wrong

1. Back, forward, reload and the address have no stated home; the design prompt only says "no resting toolbar" · Jakob's Law (every browser puts these top-left; a user hunts for them in the first ten seconds) · sitemap § Purpose + § Claude Design prompt "no resting text field".
2. The Provenance Invariant names three facts but the masthead gives them no reading order or type ramp, so Profile and space can read as one "workspace" label · Von Restorff + the ADR-0012 collapse the page itself warns about · § Identity and route.
3. The lease state names Run, Profile, scope and expiry but revocation sits "in the provenance surface" with no target size or key · Fitts + proof gate B · § Required states "Lease active", `_challenges.md` B10.
4. Kept / tide line / Now / Earlier today is four zones before the first tab; a General space then drops to one. The frame changes shape between spaces · Miller + Jakob · § Visible content, § Required states "General space".
5. Thread tabs are specified as glyph + dot + badge but nothing says what happens when the Thread's View is closed, so the row risks reading like a deleted tab · B16 constraint · § Required states "Thread tab open".
6. The workbench entry is "the quiet Project zones" with no single control, no key and no stated return path · Hick + Fitts · § Boundaries last paragraph, B17.

## Variants

### A · Quiet spine (`a-quiet-spine.html`)
- Idea in one sentence: one opaque sidebar whose masthead is the provenance stack as three stacked facts in three type registers (Profile mark + name small, space name in Bricolage display, origin in mono with back / forward / reload beside it), closed by the datum rule; Kept, tide line, Now, utility foot; the page sits in a shallow bezel.
- Borrows from / beats: Arc's sidebar (we add a readable address and nav row where Arc hides them behind hover) · Zen's calm column (we keep identity above the tab list instead of a space icon strip) · Edge vertical tabs (we add the Project row and the Thread object/view split).
- Fixes: 1 (nav row is the third fact of the stack), 2 (type ramp = reading order; "Profile" and "space · Project …" are written out), 3 (lease plate in the masthead with a 26px Revoke and ⌘⇧R), 6 (one Project card at the top of Kept, ⌘J, workbench is a bounded central canvas with "Back to page · esc").
- Trade-off: the masthead costs ~150px of column height before the first View, and the sidebar is the only place the address lives, so people coming from Chrome look at the top of the page first and find nothing.
- Keys: ⌘L go · ⌘T new View (also any typed letter) · ⌘K Knowledge · ↑↓ ↵ esc in the palette · ⌘1–9 switch View · ⌘W close · ⌘[ ⌘] back / forward · ⌘J workbench · ⌘⇧R revoke lease · esc closes workbench or popover.
- States: default · palette (Knowledge) · lease · runtime-down · overflow (14 Views, "earlier today" sinks) · general (no Project) · workbench · route announced · loud on risk · Thread View active. Narrow (960) tightens the column to 236px; the stack survives whole.

### B · Hairline + rail (`b-hairline-rail.html`)
- Idea in one sentence: a 32px glass hairline across the window top carries what every browser puts there (back · forward · reload · address) with the provenance stack folded in as the breadcrumb `Profile ▸ space ▸ origin › path`, its bottom edge is the progress bar; the sidebar holds only Views and collapses to a favicon rail that expands over the page as glass; the workbench is a right-hand sidecar.
- Borrows from / beats: Safari compact tabs (we keep the address visible at all times and never hide it behind the tab) · Chrome (same muscle memory top-left, but the strip is 32px and names Profile and space before the URL) · Dia's side panel (the sidecar opens with no model call and says so).
- Fixes: 1 (Jakob: nav and address are top-left, always) · 2 (the breadcrumb is a sentence: who ▸ where ▸ what page) · 3 (B10 option A: under a lease the whole hairline becomes the lease band with Revoke and the countdown in it; the host never truncates, the path and Project name step aside first) · 4 (the sidebar is the same three groups in every space; General only loses the Threads group) · 6 (one Project button at the top-right edge, ⌘J, sidecar with its own close).
- Trade-off: a 32px strip is a toolbar by another name and spends vertical space on every page; the rail at 960 hides titles until hover, which is a second step to find a tab.
- Keys: as A, plus ⌘S opens the rail as an overlay at narrow widths, ⌘R animates the progress edge, ⌘J toggles the sidecar.
- States: default · palette (Go, address pre-selected) · lease · runtime-down · overflow (16 Views, list scrolls to the active one) · general · workbench sidecar · route announced (seam card under the hairline) · loud on risk (the hairline turns into the warning band) · Thread View active. Narrow (960) shows the favicon rail; the hairline keeps all three facts.

### C · Frame chip (`c-frame-chip.html`) — the bold one
- Idea in one sentence: the Ghost rung as the default: the page takes the whole window; the OS window frame (40px glass) carries one **frame chip** that is the provenance stack with a View count (`[S] Studio · Halden onboarding · 6 Views`), then back · forward · reload and a centred origin; Views live in a glass drawer that slides over the page from the chip, the left edge or ⌘S, and a pin turns the drawer into a real sidebar; the workbench is a focus View that takes the page area with the frame still visible.
- Borrows from / beats: Safari's single centred address (we add who and where in the same row, never colour alone) · Arc's hidden sidebar (ours is reachable from a labelled control that also counts your Views, not only a hot edge) · Vivaldi's density (one switch, pin, no settings page) · macOS fullscreen (the ghost chip keeps Profile · space · host on screen).
- Fixes: 1 (nav and address where every browser has them) · 2 (one chip, three segments, three facts; the chip is the first thing after the traffic lights) · 3 (under a lease the chip itself swells into the status-violet plate with Run, Profile, scope, countdown and Revoke; the path and Project name step aside so the host never truncates) · 4 (the frame is identical in a General space; the chip says "no Project") · 6 (Project button at the right edge, ⌘J, focus View with a primary "Back to page · esc").
- Trade-off: the tab list is one gesture away instead of always on; a first-time user must notice "6 Views" or the pin. The Density Ladder's "last surface standing" is now a 40px band, so the chip must never lose a fact under lease or risk (handled: the band hides lower-value text first).
- Keys: as A, plus ⌘S toggles the drawer, pin button keeps it, ⌃⌘F fullscreen shows the ghost chip, esc closes drawer or focus View.
- States: default · drawer open · palette (Go) · lease · runtime-down (seam card top-right) · overflow (drawer, 16 Views) · general · workbench focus View · route announced · drawer pinned as sidebar · loud on risk · Thread View active · fullscreen ghost chip. Narrow (960) needs no layout change.

## Shared decisions (all three)

- Identity is name + mark in every surface (chip, masthead, breadcrumb, palette header, spaces popover); the greyscale toggle keeps Studio / Personal / Halden apart by letter.
- Thread rows: thread glyph, leading continuation dot (● open now, ◐ reply waiting, ○ idle), the person's title, trailing monochrome "Claude" badge. The close button's title says the Thread stays in the Project.
- The palette is the same three-mode overlay in all three (Go ⌘L · New View ⌘T · Knowledge ⌘K). Knowledge mode names the Project and counts, shows find / change / ask as three verbs, and its footer says "typing never calls a model or reads this page". Ask is the last row and says the grant comes first.
- Runtime health is always two verdicts ("browser ok · runtime ok"); when the Runtime is down the Project control says "paused", Knowledge mode says why, and the message follows what failed → what is safe → Retry / Details.
- Route announced is a chrome-ground plate or seam card with the other Profile's mark, the reason (origin bound to Profile) and Undo · Keep. A deliberate space switch in the popover is silent.

## My pick

**B · Hairline + rail** should win. It is the only one of the three that passes the ten-second test for someone arriving from Chrome or Safari (back, forward, reload, address top-left, tabs in a list) while still making the provenance stack the first thing you read on that line, and its lease band is the strongest answer to B10: the whole strip changes colour and carries Revoke, so a leased window can never look like an ordinary one. It should steal two things: A's Project card with the attention line ("Decision · Pick a document-check vendor") as the sidebar's first row, because the hairline's Project button is too small to carry that sentence, and C's pinnable drawer so the sidebar can get out of the way without a settings trip. If the founder wants the page to feel bigger than any other browser, C is the honest alternative, but only with first-run coaching on the "6 Views" segment.

## Round 2 · ported as frame looks (2026-10-28)

The frame is core now, so A, B and C became `Dunton.frameLook` looks in `one/ports/02-frame.{a,b,c}.*`. A port keeps
the design and changes nothing the frame owns: no tab list, address field or control of my own.

- **A · Quiet spine** (`quiet-spine`, Sidebar frame only). `decorate()` re-orders the sidebar's own rows: window
  buttons left with the Project button and menu right; the plate stacks into Profile (mark · name · "Profile") and the
  space name in the display face; back · forward · reload sit beside the mono address; the datum rule closes the
  masthead; the contour ground on the column; the selected tab in the accent wash. Window Heft at rest 8.7 (plain 8.3).
- **B · Hairline + rail** (`hairline-rail`, all four frames, CSS only). The toolbar thins to a 32 px glass hairline
  (38 px in One row) with Profile ▸ space ▸ mono address; the tab column's selected tab in the accent wash; at 960 in
  Vertical tabs the column is a 48 px favicon rail that widens to 232 px over the page on hover or focus (checked:
  48 → 232, titles shown). Heft at rest 6.5–8.3 (= plain); 7.2 in Vertical tabs at 960 (plain 8.3).
- **C · Frame chip** (`frame-chip`, all four frames, CSS only). A 40 px glass band; the plate is a bordered chip with
  two segments, Profile | space; the address centred in the mono face like a window title; in the Sidebar frame the
  column is glass, the page runs edge to edge and the chip's two facts stack without a box. Heft at rest 6.5–8.3 (= plain).
- Dropped on measure: colouring the lease band with the status zone pushed `lease` red in Vertical tabs and Sidebar
  (20–24 vs plain 16–19); the core lease (hatching + Revoke) stays. The round-1 lease plate with scope and countdown, the
  route-announced plate, the loud-on-risk band, the Project card with the attention sentence, the ⌘J workbench entry and
  the Thread continuation dot are frame or view behaviour, not a look; they wait on their owner views (17, routing).
- Not measured by the ledger: no checkpoint includes `frameLook=`; numbers above come from a scratch run of
  `DuntonHeft.measureWindow` over `02-frame/core` × look × frame × width × theme × state (request R-10).
- Inherited, not mine: `overflow` (40 tabs) is red in every frame with or without a look; One row cuts tabs off inside
  its tab list at `overflow`.
