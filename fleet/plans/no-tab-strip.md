# Plan: every workspace switches tabs from the sidebar (no tab strip)

Note 2026-12-21: `rooms-simplify.md` replaces parts of this plan. Where they disagree, that plan wins.

Status: approved 2026-12-18. Head: variant B, the quiet head. Task: LOCAL-317 (goal g-ddc1a0f7, room tree).

Decided 2026-12-16 (LOCAL-315): normal workspaces lose the tab strip too, so the app has one way
to switch tabs: the sidebar. Rooms already work this way (`room-tree.md`, steps 4 and 8).

## What the strip does today, and what replaces it

Paths are under `src/renderer/src/`.

| Today, in the strip                                                                                | After                                                                                                                                                                 |
| -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Click a tab to show it                                                                             | The sidebar: Tabs list and each chat's tree. ⌃Tab overlay stays.                                                                                                      |
| ✕ on a tab, middle-click                                                                           | ✕ on the pane's head and on the sidebar row. ⌘W stays.                                                                                                                |
| "+" new-tab menu                                                                                   | The sidebar Start box (already there). The head's + aims it at this pane, as in rooms.                                                                                |
| Tab right-click menu (pin, rename, colour, split, window, share, export, containers, keep loaded…) | The same menu on the head's ⋯ and on a right-click of the head. The sidebar row menu keeps its own.                                                                   |
| Double-click to rename, ⌘R                                                                         | Double-click the head's title. ⌘R opens the head's rename.                                                                                                            |
| Drag a tab: reorder, to another pane, to a pane edge (new split), out of the window                | Drag a sidebar row onto a pane ("Move here") or onto a pane's edge (new split). Out of the window: the row menu's "Move to window". No manual order (see question 4). |
| Pane "⋯" menu (move group to window, tabs in this pane, close split pane)                          | The head's ⋯, below the tab's items.                                                                                                                                  |
| Fork strip buttons (allowed kinds, ✦ Ask), window chips                                            | On the head, right side.                                                                                                                                              |
| Ctrl+1–9, ⌘⇧[ ], ⌘⌥[ ] (strip order)                                                               | Follow sidebar order. `tab.moveLeft/Right` (unbound) hidden.                                                                                                          |
| Window drag area                                                                                   | The head is a drag area, as the room head is.                                                                                                                         |

The head is `RoomViewHead.tsx` made general: the view's icon and title (with the path from its
parent when it has one), then ✕, +, split, ✦ Ask and ⋯. One head per pane. A pane split in two
shows two heads.

## Not changed

- The floating terminal panel keeps its strip. It is its own window-like panel.
- The sidebar Start box keeps its hidden strip (`fleet/start-box/StartBoxHiddenStrip.tsx`). It
  only borrows the "+" menu and draws nothing.
- Rooms: no change. They already have heads.

## Code that reads the strip and must move

- The "New agents start here" tour points at the "+" (`contextual-tours.ts:95`, required to
  start). Point it at the Start box.
- Title bar colour (`app-shell/chrome/sync-title-bar-overlay-colors.ts:259`) and split handles
  (`pane-resize/PaneSplitResizeHandle.tsx:20,72`) look for `[data-tab-group-strip-id]`. The head
  carries the same attribute.
- Terminal pane detach onto a strip (`terminal-tab-strip-drop-target.ts`): detaching drops onto
  a head instead.
- `fleet/huecode/use-forca-tab-lens.ts` looks for the active pill. It reads the head instead.
- e2e tests that click strip pills (`[data-tab-id]`). A shared helper shows a tab from the
  sidebar, and the tests use it. Upstream tests run with the strip (see question 2).

## Steps

Each step ships on its own, behind a setting, and keeps the app working.

1. **The head for every pane.** Make `RoomViewHead` general (`ViewHead`). With the setting on,
   every pane of a normal workspace draws it instead of `TabGroupHeaderStrip`
   (`components/tab-group/TabGroupPanel.tsx`, the same seam rooms use). ✕, + and ✦ Ask work.
   e2e: switch from the sidebar, close from the head.
   - Built 2026-12-18: `fleet/no-tab-strip/PaneHead.tsx` (head B), drawn by
     `useChatRoomStripCover` when `useSidebarOnlyTabs` is true (main window, Spaces on, setting on;
     not the floating panel or a teammate's workspace). The top pane's head keeps the title-bar
     height for the window buttons; lower split panes get the 26 px row. Its split button opens
     the new pane's landing. The setting is `sidebarOnlyTabs` in the spaces store, with a switch in
     Settings › Workspaces. e2e: `pane-head.spec.ts`. `turnSpacesOn` keeps the strip unless a spec
     asks for `sidebarOnlyTabs`.
2. **Menus and rename.** The head's ⋯ and right-click show the tab's own menu (terminal, editor
   or browser kind) plus the pane items. Double-click and ⌘R rename. e2e: pin, rename, close
   split pane from the head.
   - Built 2026-12-18: ⋯ and right-click open `PaneHeadMenu.tsx`. It shows the sidebar row's
     tab items (`TabRowMenuItems`, now the one tab menu for row and head), then the pane's: window
     moves, which tabs it takes, close split pane. Rename is in place (`use-pane-head-rename.ts`)
     for terminals and chats, as in the strip; ⌘R reaches it through the strip's rename event.
     Not carried over yet: tab colour, Copy Tab ID, containers, chat export, re-title with AI.
3. **Drag from the sidebar into panes.** `RoomPaneDropZones` grows to normal workspaces, and
   gains edge bands that make a new split. The head can be dragged too. e2e: move a tab to
   another pane and to a new split.
   - Built 2026-12-18: with the setting on, Tabs-list rows, a plain chat's tree rows and the
     head's title drag with the room's row drag (`room-row-drag-store.ts`). While one is dragged,
     `PaneDropTargets.tsx` (on the overlay seam, `TabChatLayer.tsx`) covers each pane: the middle
     moves the tab in, a band near each edge (a quarter of the pane) splits that side. Drops go
     through the strip's own calls (`moveTabToGroup`, `dropUnifiedTab` with a split direction).
     The tab's own pane offers only splits, and only when the tab is not alone there.
4. **Keys and the moved code.** Ctrl+1–9 and next/previous follow sidebar order. Tour, title bar
   colour, split handles, pane detach and the tab lens read the head. e2e for the keys.
   - Built 2026-12-18: the keys read the rows the left sidebar draws, top to bottom (chat rows,
     their tree rows, Tabs list rows; `sidebar-tab-order.ts`), counting only this workspace's
     tabs. Folded sections are skipped, as the eye skips them. Ctrl+1–9 pick a row by its place;
     next and previous step from the focused pane's tab and wrap at the ends. The tab shows in its
     own pane, which takes focus. Seams: `activateTabNumberShortcut` and the `switch` command in
     `workspace-tab-commands.ts`. A room on screen keeps its own keys, and with no row drawn the
     strip's order runs. "Next terminal" keeps its own order. `tab.moveLeft/Right` stay unbound
     and move nothing you can see, so they were left alone.
   - The head carries `data-tab-group-strip-id`, `data-worktree-id` and `data-shell-top-strip`, so
     the title bar colour, the split handles' grab areas and a terminal pane dropped on a head
     (it moves into that pane) find it with no upstream change. The "New agents start here" tour
     points at the sidebar Start box (`tab-create-menu` target), which opens the same "+" menu, so
     the tour still moves on when that menu closes. The tab lens is drawn only by the strip, so
     with no strip it is simply not there; the sidebar row already shows which tab is on screen.
5. **Turn it on.** Set the default (question 2). Check every step by hand in the running app.
   Checked 2026-12-18. The setting was already on by default from step 1 (`spaces-model.ts`:
   a missing value counts as on). A walk-through in a fresh test copy of the app, with the
   default left alone, passed every step: Spaces off keeps the strip; Spaces on shows one quiet
   head and no strip; sidebar rows switch the view; the head's buttons show on hover; ⋯ and
   right-click open the tab's menu with a "This pane" group; a terminal renames by
   double-clicking its title; dragging a row to a pane's edge splits it; Ctrl+1 and next tab
   follow the sidebar's order; Settings → Spaces shows the switch on; turning it off brings the
   strip back in every pane. Screenshots were looked at by eye. Rooms were not walked again;
   their e2e specs cover them.

## Decided (2026-12-18)

1. **Spaces off:** the strip stays. It goes only when Spaces is on, where the sidebar lists every
   tab.
2. **Rollout:** a setting "Switch tabs from the sidebar only", on by default (with Spaces on).
   Upstream e2e tests run with it off.
3. **The head's look:** variant B, the quiet head (`no-tab-strip-mockups/index.html`). A 26 px
   muted row: the view's icon and title, with buttons (+, split, ✦ Ask, ⋯, ✕) shown on hover. The
   focused pane gets a thin blue line under its head. Rooms keep their own head for now.
4. **Tab order:** no manual order for now. The Tabs list keeps its order, and Ctrl+1–9 follow it.
