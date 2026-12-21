# Plan: simpler rooms. Few rules, one place for each decision

Status: approved 2026-12-21 with the owner's answers (end of file). Goal "Simpler rooms", tasks FOR-491 to FOR-500.
All steps built 2026-12-21: 0 `95bbafbb4b`, 1 `6f770f487d`, 2 `419d88a294`, 3 `eeaf9198b4`,
4 `c9483c434a` and `6fca7f5793`, 5 `85bbe13520`, 6 `52745d95bc`, 6b `33a3513251`, 7 `4d940a6375`,
`8bfcfb8012` and `f66b77de84`, 8 the FOR-500 commits that add this line. The blind study was not
re-run yet (see step 8 below).

Source: a review by Fable (two rounds) and Astra (one round; its second round hit a usage limit) of
`src/renderer/src/fleet/chat-rooms/` (about 140 files, 14k lines) and the eight room plans. Both
read the code; neither ran the app. Their full
reports are not committed. This file keeps what they agreed on and where they differ.

This plan replaces parts of `spaces-rooms.md`, `room-tree.md`, `shared-tabs.md`, `simple-screens.md`
and `no-tab-strip.md`. Where they disagree, this file wins once approved.

## Why rooms feel inconsistent

One fact explains most of it. **A room is not a place. It is a filter.**

Each workspace has one pair of real panes for all its rooms (`ChatRoomPanes`,
`chat-room-model.ts:33`). Every chat sits in the left pane. The tabs of every room sit together in
the right pane. The room "on screen" is the chat selected on the left; the tab row is filtered to
that chat's tabs. Other rooms' tabs are still there, only left out of the row.

On top of that base, about ten plans in one week each added a layer. The result is about 25 ideas a
user meets in the first hour, and these root causes:

1. **Rooms borrow the workspace's panes.** So hide state, parts and shared tabs need extra code to
   act "per room", and sometimes act on the whole workspace instead.
2. **Where a new tab opens is guessed after it is made.** The owner is worked out from the pane it
   landed in, a recent click, a pending Start box action or a timer. Each entry point does it its
   own way.
3. **The tree is no longer drawn, but it still decides things.** The hidden "opened from" link
   still steers close, the ⇱ branch move, the room map and dev pages.
4. **Many separate ways to hide, split and close,** each with its own scope and name.
5. **Special cases became their own systems:** emulator, bottom pane, loose views, shared homes,
   map, All tabs grid.

## The worst inconsistencies (both reviewers found these in code)

| #   | What the user does                             | What goes wrong                                                                                                                                           | Cause                                                                                              |
| --- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1   | Opens a page, terminal or emulator from a room | The result depends on which "+" was used. The emulator has four different results. A row's "+" in Part 2 opens in the main right pane.                    | Each entry point has its own rule; the row "+" selects a row to aim (`ChatRoomTreeRow.tsx:90-93`). |
| 2   | Clicks Hide or Fill on a part's tab row        | It acts on the whole workspace, not the part or the room. Switch rooms and the next room is hidden too.                                                   | `setSideOnly` is per workspace (`ChatRoomStripButtons.tsx:88-105`).                                |
| 3   | Wants to hide things                           | Nine ways to hide, each with its own scope and name.                                                                                                      | No single room record says what is shown.                                                          |
| 4   | Clicks a row in Tabs                           | It looks different depending on which pane the tab sits in. A loose tab in the main right pane fills the room; in an extra part it stays beside the chat. | `room-loose-view.ts:88-91`.                                                                        |
| 5   | Closes a tab                                   | Row ✕, menu and ⌘W give three results. Close jumps to the hidden "opener", not a neighbour.                                                               | `showRoomParentBeforeClose` (`room-key-actions.ts:167-179`).                                       |
| 6   | Splits                                         | Three split systems (room parts, outside splits, upstream panes). ⌥-click means "part" or "split" depending on where the tab lives.                       | Three separate features.                                                                           |
| 7   | Looks at another room's page next to this chat | Not possible; "Beside" on another room's tab is refused.                                                                                                  | One shared right pane per workspace.                                                               |
| 8   | Comes back to a room on a Shared tab           | The Shared tab is forgotten; the newest owned tab shows instead.                                                                                          | Only owned tabs are saved as last tab (`chat-room-watch.ts:75-76`).                                |
| 9   | Closes a shared terminal                       | It dies in every room, with no warning before.                                                                                                            | Toast comes after (`shared-tab-close.ts:105-113`).                                                 |
| 10  | Starts a room from a page                      | The sidebar puts the page on top; the screen puts the chat left, with the page floating.                                                                  | Arrange always moves the chat left (`chat-room-actions.ts:213-226`).                               |
| 11  | Uses "Put back"                                | It can do half the job: tabs the next part refuses stay, and nothing says why.                                                                            | `room-pane-close.ts:47-57`.                                                                        |
| 12  | Opens "All tabs"                               | Shared tabs are missing, while the tab row next to it shows them.                                                                                         | `ChatRoomCoverLayer.tsx:129,147`.                                                                  |

Plans and code also disagree: `simple-screens.md` still says "nothing built"; the plan says ⌘\
hides the chat but the code hides the tabs; "the parent stays left" is built only for chats.

## The new rules (what a user learns in a minute)

1. **A room is its parent and its tabs.** The parent is a chat, page, file or terminal. Parent
   left, tabs right, flat. When a page room gets a chat, the page stays left and the chat floats
   over it. The sidebar and the tab row show the same tabs in the same order.
2. **Every tab has one home: a room, Shared, or Tabs.** Nothing changes home by itself.
3. **New things open where you asked.** From a room (a button, a row's "+", a link in its chat,
   page or terminal): that room, that part, shown. From Tabs: Tabs. From an agent: its own room,
   not shown, with a blue dot. If the thing is already open, it is shown where it lives, with
   "Move it here".
4. **Moving and arranging are different.** Drag a row onto a chat, Tabs or Shared to change its
   home. "Beside" (⌥-click, or drag to an edge) only changes what is on screen. "Unsplit" undoes
   it. A blocked action says why.
5. **Hide keeps things running. Close ends the tab.** ⌘\ hides or shows the room's tabs, from one
   button in the room header. The floating chat gives a tab the whole room. Closing a shared tab
   asks first: "Close in all rooms". Close picks a neighbour.
6. **A room comes back as you left it:** hidden or not, chat floating or not, and the selected tab
   in each part, shared tabs too.
7. **Clicking a tab anywhere shows it where it lives.** A room's tab brings its room. A Tabs tab
   shows alone.
8. **One highlight means "on screen now".** Blue dot: new from an agent. Green dot: running.

## What goes away

- The ⇱ branch move, the room map (⌃⌘M), the hidden "opened from" link as a rule (at most a small
  "opened from" or "served by" line stays), dev pages nested under their terminal, and the
  "newest siblings" Settings number.
- "Fill the room with this view" (the floating chat does that job).
- Loose-view fixes (`room-loose-view.ts`): a tab that leaves a room leaves its panes.
- The separate bottom-pane store: the lower part is a normal part.
- Part ownership and shared-tab "homes": parts are worked out from the frame.
- The All tabs grid (the sidebar is the list).
- The tinted shared section in the tab row (Shared stays as a group in the sidebar).
- Part sizes saved per room (one set of sizes per workspace).
- Code left from the removed Chat/Room switch.

Rough result: `chat-rooms/` from about 11,700 to about 8,500 lines; 10 stores to 6; about 5 fewer
upstream seams. These are estimates.

What actually went (step 8, 2026-12-21): the branch move, the room map, the opened-from link as a
rule, dev-page nesting and the newest-siblings setting; Fill; `room-loose-view.ts`; the bottom-pane
store (`room-bottom-pane.ts` stays for ⌘J, which hides a room's lower parts); part ownership and
shared homes; the All tabs grid; the shared section in the tab row; the `decided` flag left from the
Chat/Room switch. Step 8 also folded `workspace-open-tabs.ts`, `room-tree-model.ts`,
`use-room-tree-rows.ts`, `looseTrees`, `roomViewOrder`, `side-by-side-shelf-model.ts` and the DOM
read in `sidebar-tab-order.ts` into `sidebar-model.ts`. `loose-tab-model.ts` stays (moving a tab
out of a room uses it). Result: `chat-rooms/` code (tests left out) went from about 12,200 to about
11,550 lines, 11 stores to 9, and 8 saved keys to 6 (two old keys are read once and dropped). Far
less than the estimate: most of the work moved rules into pure, tested models rather than deleting
them.

## Four sources of truth

1. **`placeNewTab`** (pure): who asks, which room, which part, what kind → home, pane, select or
   not, create or reveal, or blocked and why. Callers pass the room and part; nobody selects a row
   to aim. Replaces `chat-room-new-tab.ts`, `room-emulator*.ts`, `agent-home*.ts`,
   `tab-owner-inherit.ts`, `chat-out-of-room-side.ts`, Start box placement and most timers.
2. **`showTab(worktreeId, tabId)`**: finds where a tab lives and brings it on screen. Used by
   sidebar rows, keys, history, links, the palette and the emulator button.
3. **`sidebarModel`** (pure): the shelf, each chat with its Shared rows and its tabs by part, and
   Tabs. Tab keys, ⌃Tab order and the highlight read it instead of the DOM.
4. **`roomFrame`** (pure): what a room draws: left, parts with tabs and selection, tabs hidden,
   chat floating. Read from one saved entry per room.

## User journeys to test

Each step adds or updates e2e checks for the journeys it touches. Use seeded data, a fixed window
size and one narrow size where nothing depends on hover.

1. Open a page, terminal and emulator from room B right after room A was on screen.
2. Open from Part 2, by its tab row "+" and by its sidebar row "+".
3. Open the emulator from every button, when none is open, when one is open in this room, and when
   one is open in another room.
4. Hide the tabs in an empty room, a full room and a room with several parts; switch rooms and come
   back.
5. Float the chat, switch rooms, come back.
6. Close a popup tab: the neighbour shows, not a hidden opener.
7. Select a Shared tab, switch rooms, come back: the Shared tab is still selected.
8. Add a chat to a room started from a page: the page stays left, the chat floats.
9. Close a shared terminal: Forca asks first.
10. Move a tab out of a room, then click it in Tabs: it shows alone, the same in every pane.

## Steps (each ships working)

| Step | What                                                                                                                                                                                                                                                                                                                         | Size   | Fixes                                        |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | -------------------------------------------- |
| 0    | One written contract: these rules and the owner's answers. Fix the Status lines of the older plans. A list of user journeys to test (open from room B after room A; open from Part 2; emulator from every button; hide in an empty, full and many-part room; switch after hiding; close a popup; come back to a Shared tab). | 1 day  | Plan drift                                   |
| 1    | One saved entry per room: tabs hidden, chat floating, last tab per part (shared too). Replaces `sideOnly`. One hide button in the room header. Remove Fill. One close path for ✕, menu and ⌘W; close picks a neighbour. Ask before closing a shared terminal.                                                                | 3 days | 2, 3, 5, 8, 9                                |
| 2    | Row "+" passes its chat and part. An emulator that is already open is shown where it lives, never taken.                                                                                                                                                                                                                     | 2 days | 1 (today's emulator complaint)               |
| 3    | A tab that leaves a room leaves its panes. Delete `room-loose-view.ts`.                                                                                                                                                                                                                                                      | 2 days | 4                                            |
| 4    | `showTab` everywhere. "It lives in another room" offers "Move it here".                                                                                                                                                                                                                                                      | 3 days | 7 (today's page-from-another-room complaint) |
| 5    | `placeNewTab`, with a test for every opening path. Move callers one at a time, then delete the timers.                                                                                                                                                                                                                       | 1 week | 1, root cause 2                              |
| 6    | Flat for real: drop "opened from" as a rule, ⇱, the map, dev-page nesting, the "newest siblings" setting. Keep at most a small "opened from" or "served by" line.                                                                                                                                                            | 3 days | 5, root cause 3                              |
| 6b   | The parent really sits left: the left pane takes a page, file or terminal. A chat added to that room floats over it. The sidebar's root row matches the screen.                                                                                                                                                              | 1 week | 10                                           |
| 7    | Parts and Beside: parts worked out from the frame, sizes per workspace; "Put back" finishes or says why; any tab can be shared, from Tabs too; no tinted shared section in the tab row; remove the All tabs grid.                                                                                                            | 1 week | 6, 11, 12                                    |
| 8    | One sidebar model; clean up `fleet/SEAMS.md`; re-run the blind study and compare.                                                                                                                                                                                                                                            | 3 days | Highlight drift                              |

Step 8 note: the blind study was not re-run. Its brief, screenshots and results lived in `/tmp/rt`,
which is gone. Re-running it needs the scene script again (a screenshot run of the busy scene in
`tests/e2e/fleet/room-two-chats-e2e-setup.ts`), the 13-question brief, four fresh participants
and a hand-written truth sheet to score them against.

Steps 0 to 4 fix today's three complaints and are low risk. Total is about 5 weeks. Budget a third
of each step for tests: about 2,700 lines of tests follow the old rules.

Note: other chats are working on the emulator and the page-from-another-room cases right now. Their
fixes should follow rule 3 and rule 7, or be folded into steps 2 and 4.

## Where the reviewers differed

- **Base.** Astra wanted each room to own real panes (and later two rooms side by side). Fable
  showed this makes shared tabs move on every room switch and fights the rule that empty panes
  close. Both now agree: keep the one shared frame for this cleanup. Real panes per room can come
  later, only if question 2 is yes.
- **Page as room parent.** Astra: keep it and put the page on the left for real. Fable: only chats
  make rooms. The owner chose Astra's way (step 6b).
- **Fill.** Astra: rename to "Hide chat" plus "Focus this part". Fable: remove it; the floating
  chat and zoom already do it. This plan follows Fable.

## Owner's answers (2026-12-21)

1. **Page, file and terminal parents stay.** The parent really sits on the left; a chat added to
   that room floats over it (step 6b). The decision of 2026-12-16 stands.
2. **No two rooms side by side for now.** One room on screen. Asking for another room's tab offers
   "Move it here" or "Share with all rooms".
3. **The hidden "opened from" link stops steering things.** Close picks a neighbour. The ⇱ branch
   move, the room map, dev pages under their terminal and the "newest siblings" setting go. This
   replaces the decisions on dev-page placement and the newest-siblings number (2026-12-16).
4. **An emulator already open elsewhere is shown where it lives,** with "Move it here". The same
   rule for every button. (Both reviewers agreed; taken as the default.)
5. **One hide control per room,** in the room header, on ⌘\, saved per room. Fill goes away. An
   empty room shows the parent alone with a "+". (Both reviewers agreed; taken as the default.)
6. **Yes to all three:** part sizes are the same for every room in a workspace; any tab can be
   shared, and the tinted shared section leaves the tab row; the All tabs grid goes.
