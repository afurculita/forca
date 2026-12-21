# Plan: shared tabs in rooms

Note 2026-12-21: `rooms-simplify.md` replaces parts of this plan. Where they disagree, that plan wins.

A room shows only its own tabs. Some things should be in every room of a space: the dev server
terminal, the app's page, a file you keep open. This plan adds a shared section to each pane of a
room. A tab dropped there shows in every room of the space, in the same pane.

## Decisions

- Options 1 and 2 of the brainstorm, together (2026-12-15). Option 1 is the shared section in the
  tab strip. Option 2 is a bottom pane for terminals. With splits, option 2 is just a bottom pane
  whose tabs are shared.
- Every pane except the chat gets a shared section. The chat pane never shares (2026-12-15).
- You share a tab by dragging it into the section. You unshare it by dragging it out
  (2026-12-15).
- The section is subtle: no title, just a small icon, a light tint and a thin teal line. Each
  shared tab has a small ⧉ mark after its name. There is no list of shared tabs in the sidebar
  (2026-12-15).
- Splits start out belonging to the space: every room has the same panes. This is how the code
  works today (`useChatRooms.panes` is saved per workspace). Later, each room gets its own splits
  (2026-12-15). A shared tab remembers its pane. A room without that pane shows it in its first
  right pane. That is step 7.
- Tabs with no owner stay plain room tabs, shown in every room as today. They are not shared
  (2026-12-15). **Changed 2026-12-17:** a room shows only its own and shared tabs. A tab with no
  owner lists under Pages, not under any chat, so the room left it out of the sidebar. Picked from
  Pages, it fills the room's space alone (`room-loose-view.ts`); the chat brings the room back.
- "Share with all rooms" stays in the tab's right-click menu after drag and drop ships, for
  keyboard users. "Give to this room" is its pair (2026-12-15).
- ⌘J folds and unfolds the bottom pane. The person confirmed it is free (2026-12-15).

## Design

The prototype is `fleet/plans/shared-tabs-mockups/split-panes.html`. Open it in a browser. The
first round of options is in `fleet/plans/shared-tabs-mockups/index.html`.

## Words

- **Shared tab**: a tab that shows in every room of the space. It has no chat owner.
- **Shared section**: the start of a room pane's tab strip, where shared tabs sit.
- **Room section**: the rest of the strip, after the divider. It holds the room's own tabs.

## What already exists

- **Owner links.** `chat-rooms/tab-owner-model.ts` keeps `links` (tab id → chat) per workspace.
  The store is `tab-owner-store.ts`. It is saved in renderer localStorage
  (`forca.chatRooms.tabOwners.v1`). Main never sees it.
- **The room filter.** `chatSideTabIds` (`chat-room-model.ts:321`) decides which tabs a room shows:
  tabs owned by this chat and shared tabs (until 2026-12-17 also tabs with no owner, and tabs whose
  owner chat is gone; see `loose-tab-model.ts`). It is used by
  `useChatRoomStripTabs` (`use-chat-room-view.ts:82`).
- **One right pane for all rooms.** Every room in a workspace uses the same right tab group.
  Switching rooms does not move tabs. It only changes what the strip shows (`keepOwnSide` in
  `chat-room-watch.ts:42`). So a shared tab only needs the filter to let it through. Nothing has
  to move and no terminal restarts.
- **No splits on the right yet.** A room is exactly two panes, `ChatRoomPanes = {left, right}`
  (`chat-room-model.ts:28`). `isRoomSplit` (`:261`) only matches that shape. If you split the
  right side today, the room stops being found.
- **Drag and drop.** Tabs use dnd-kit, with one `DndContext` in
  `components/tab-group/WorkspaceTabDragLayer.tsx`. Drops go through `resolveTabDragDrop` and
  `commitTabDragDrop` (`drag/tab-drag-drop-commit.ts`). `storedIndexForDisplayedDrop`
  (`drag/tab-drop-displayed-order.ts`) already maps a drop in a filtered strip back to the real
  order.
- **The strip.** `TabGroupHeaderStrip.tsx` → `WindowedTabStrip.tsx` → `SortableTab.tsx` /
  `BrowserTab.tsx`. Upstream's `PinnedHomeTabSlot.tsx` is a slot at the start of a strip. Use it
  as the layout example for the section icon.
- **Agents typing into terminals.** `terminal.send` in
  `src/main/runtime/rpc/methods/terminal/terminal-send-method.ts`. It already has guards that
  refuse input (`isTerminalInputPaused`, `assertTerminalAgentSendable`). Calls from the CLI are
  marked `'programmatic'`.
- **"Everywhere" pins.** Browser pins with `scope: null` show in every space
  (`fleet/browser/new-tab/pins-model.ts`). That is a different thing (bookmarks, not live tabs),
  but the word should not clash. Don't reuse `Tab.isPinned`: upstream uses it for "keep on close
  others".

## Behaviour

### 1. Shared tabs (data)

1. `WorkspaceTabOwners` gets `shared: Record<tabId, { at: number; from?: ChatKey }>`. `from`
   remembers the chat that owned the tab before, for undo.
2. Sharing a tab removes its chat link and adds it to `shared`. Unsharing removes it from
   `shared` and links it to the room on screen.
3. `chatSideTabIds` shows a shared tab in every room. It returns shared tabs first, then the
   room's own tabs, so the strip can draw the section.
4. When a tab closes, its `shared` entry goes. Closing a shared tab closes it for every room. The
   toast ("Closed in all rooms · Undo") comes in step 2: the owner watch sees every close the
   same way (the person, the CLI, a closing workspace), and a closed terminal can't come back, so
   the toast needs the close to come from the person and Undo only for pages and files.
5. Deleting a chat, or "Make it a chat", leaves shared tabs alone.
6. Tabs with no owner keep showing in every room, as today, in the room section. They are not
   shared. (Replaced 2026-12-17: rooms no longer show them; see the first list above.)

### 2. The shared section (strip)

1. Only in rooms, only in panes that are not the chat. Outside rooms nothing changes.
2. The strip starts with a small ⧉ icon. Shared tabs follow it. A thin divider separates them
   from the room's own tabs. The section has a light teal tint and a thin teal line under it.
3. Each shared tab has a small ⧉ mark at the top right of its pill. The section icon's hover
   says "Shared with all rooms". (Built in step 2: the mark is drawn by CSS, so the tab itself has
   no extra hover text; its hover card stays as it was.)
4. An empty section is just the icon in a faint dashed box.
5. Clicking the icon folds the section to "⧉ 3". The fold is saved per pane.
6. Above a shared tab's content there is one small muted line: "Shared with all 3 rooms" (or
   "Shared with every room in this space" while there is one room). For a terminal it adds the
   "Agents can type" switch in step 4.
7. Folded, the open shared tab stays in the strip, so the pane never loses the tab on screen.

### 3. Dragging

1. Dropping a room tab into the section shares it. The toast says "Shared with all rooms · Undo".
2. Dropping a shared tab into the room section unshares it. It now belongs to the room on screen.
3. During a drag, every shared section gets a soft outline. Only the section under the pointer
   shows "Drop to share". Nothing changes size while dragging. The prototype showed that
   growing slots push the room section away and the drop lands in the wrong place.
4. Dragging between panes keeps the tab's state: shared stays shared and room stays room, unless
   you drop it into the other section.
5. Dropping a tab on the chat pane keeps today's behaviour.

### 4. Splits in a room

1. The right side of a room can be split down or right. The chat stays one pane on the left.
2. Every pane on the right is filtered to the room and has its own shared section.
3. Closing a pane moves its tabs (shared and room) into the pane next to it.
4. In steps 5 and 6, splits belong to the space. Switching rooms keeps them. Step 7 gives each
   room its own splits.
5. Fill mode (`chat-room-fill.ts`) and the divider keep working with a split right side.

### 5. Bottom pane (option 2)

1. "Add bottom pane" in the room's ⋯ menu splits the right side down. The new pane is for
   terminals. It does not get special rules.
2. ⌘J folds and unfolds the bottom pane.
3. Later, maybe: a space setting that starts every new room with a bottom pane holding the dev
   server. Not in this plan.

### 6. Agents and shared terminals

1. Agents can only read a shared terminal by default. The person can turn on "Agents can type"
   for each terminal.
2. Main needs to know which terminals are read-only, because the owner data lives only in the
   renderer. The renderer sends main the list of read-only terminal ids when it changes. Main
   keeps it in memory.
3. `terminal.send` refuses programmatic input to a read-only terminal with a clear message: "This
   terminal is shared with every room. Ask the person to turn on 'Agents can type'." Typing by
   the person is never blocked.

### 7. Sleeping tabs

When you leave a space, shared pages sleep with the space's room pages (`space-sleep.ts`).
Terminals keep running, as today.

## Build order (each step works on its own)

Each step ends with unit tests, an e2e check, and a screenshot check in the running app.

1. **Shared data and filter.** The `shared` field, share and unshare actions, the filter change,
   and closing. "Share with all rooms" and "Give to this room" in the tab's right-click menu, each
   with an Undo toast. Agents driving a shared page don't take it, and shared pages sleep with the
   space.
   - Proof: share a page in room A. Switch to room B: the page is there and does not reload.
     Unshare it in B: it is gone from A.
2. **The shared section in one pane.** The icon, tint, line, divider, ⧉ mark on tabs, fold, the
   line above shared content, and the "Closed in all rooms · Undo" toast (see Behaviour 1.4).
   - Proof: screenshots of empty, one, three and folded sections next to the prototype.
3. **Drag to share and unshare.** A dnd-kit drop zone for the section, wired into
   `resolveTabDragDrop` / `commitTabDragDrop`, with the right index through
   `storedIndexForDisplayedDrop`. Keep the menu item from step 1 for keyboard users, and add its
   pair, "Give to this room".
   - Proof: an e2e test drags a tab into the section, switches rooms, and finds it there. It then
     drags it out and checks it is gone from the other room.
   - Built: a tab dropped on the section icon or on a shared tab is shared; a shared tab dropped on
     a room tab goes to the room on screen. "Drop to share" shows just under the strip, because
     the drag preview covers the icon while the pointer is on it.
4. **Read-only shared terminals.** The renderer → main list, the `terminal.send` guard, and the
   switch.
   - Proof: an agent runs `orca terminal send` to a shared terminal and gets the refusal. Turn
     the switch on, and the same send works.
   - Built: main keeps each workspace's read-only list by PTY id, sent by the renderer through
     the runtime method `fleetSharedTabs.setReadOnlyTerminals` (so a server workspace's runtime
     hears it too). Only programmatic input (`orca terminal send`, agent prompts) is refused.
5. **Splits in a room.** Change `isRoomSplit`, `findRoomSplit`, `foldRoomSplit`, `keepOwnSide`
   and `filledRoomLayout` to accept any tree on the right. Apply the filter and the section to
   every right pane.
   - Start with a 1-hour spike: split a room's right side and switch rooms. Check that terminals
     keep their output and pages don't reload. If they do, stop and report.
   - Proof: two rooms, right side split down. Each pane shows its own shared tabs in both rooms.
     Closing a pane moves its tabs next door.
   - Done. The spike passed: switching rooms kept the bottom pane's tabs, page instances and
     terminal output. The list of right-side panes is `roomRightPanes` (`room-right-panes.ts`).
     A room strip now draws shared tabs first whatever the pane's order, so a tab moved in from a
     closed pane joins the section. Closing the main right pane makes its neighbour the new one.
6. **Bottom pane.** The ⋯ menu item and ⌘J.
   - Proof: add a bottom pane, share the dev server into it, press ⌘J in two rooms.
   - Done. "Add bottom pane" splits the room's right pane down (70/30) and opens a terminal there.
     The pane is kept per workspace (`forca.chatRooms.bottomPane.v1`), so every room shares it, and
     so does its fold. Folded, it is left out of the drawn layout; its terminals keep running. ⌘J
     adds one when there is none. It does not fold when the pane above it is split too, since that
     would move the other dividers.
7. **Each room has its own splits.** Save the split tree per room, not per workspace. A shared tab
   keeps the id of its pane. A room without that pane shows the tab in its first right pane, and
   moves it back when the pane comes back.
   - Start with a spike: how do two rooms with different tab groups swap without restarting
     terminals or reloading pages? Today every room uses the same groups, so this is new ground.
   - Proof: room A split down, room B not split. The dev server shows at the bottom in A and in
     B's only right pane. Switching back and forth keeps its output.
   - Done. The spike showed a pane left out of the drawn layout keeps its page (no reload) and its
     terminal output. A pane made while a room is on screen is that room's own
     (`forca.chatRooms.roomPanes.v1`); the main right pane and older panes are every room's. Each
     room draws main's layout without other rooms' own panes (`drawn-split-paths.ts`; each drawn
     split keeps its real path for its divider). A shared tab in a pane the room leaves out comes
     to its main right pane and keeps `home`; it goes back when home shows. Main closes a pane
     once its last tab moves out and never saves empty panes, so a bottom pane holding only shared
     tabs is made again (same size) when its room comes back. The bottom pane is per room now
     (`forca.chatRooms.bottomPane.v2`). When the main right pane closes, the pane that took its
     place becomes it.

Steps 1–4 work with today's one-right-pane rooms and can ship first. Step 5 is the biggest risk.
Step 6 needs step 5. Step 7 needs step 5.

## Tests

- Unit: `tab-owner-model.test.ts` (share, unshare, close, undo), `chat-room-model.test.ts` (filter
  order: shared first; tabs with no owner; owner chat gone), and a new test for the split-room
  shape in step 5.
- E2e in `tests/e2e/fleet/`: a new `shared-tabs.spec.ts` built on `makeChatRoom`
  (`chat-room-hook.ts`). It covers drag to share, switching rooms, unshare, and the agent
  refusal.

## Strings and settings

- New strings under `fleet.chatRooms.shared.*` in `src/renderer/src/i18n/locales/en.json`.
- No new setting at first. The "Agents can type" switch is per terminal.

## Risks

- **Windowed strip.** `WindowedTabStrip` only draws the tabs that are visible. A wrapper around
  the shared tabs could break that. Draw the tint and line on each shared tab instead, plus the
  icon slot at the start, so no wrapper is needed.
- **Splits change room detection.** Many room functions assume exactly two panes. Step 5 touches
  all of them. The spike comes first.
- **Main doesn't know owners.** The read-only list is pushed from the renderer. If a window
  reloads, it must send the list again on start.
- **Two windows.** The owner store syncs across windows through the `storage` event. Shared state
  rides on the same path, so a share in one window shows in the other.

## Open questions

None right now. All four from the first draft were answered on 2026-12-15 (see Decisions).
