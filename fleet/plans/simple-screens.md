# Plan: simple screens. One thing on screen, rooms with tabs, and splits that never mix

Note 2026-12-21: `rooms-simplify.md` replaces parts of this plan. Where they disagree, that plan wins.

Status: built 2026-12-18 to 2026-12-19 (FOR-447 to FOR-454). Proposal 2026-12-18, revised three times the same day with the owner's answers. Design
only, nothing built. One part is still open: how the sidebar shows a split outside rooms.

This replaces `splits-redesign.md` (rejected: it made the whole interface about splits). It also
replaces two decisions in `room-tree.md`: "a room has no tab strip" and the nested tree.

Mockup: `fleet/plans/simple-screens-mockups/index.html`. Rows and tabs click and drag. It shows
one split row at the top of Tabs; the decided look for outside splits is the "Side by side" shelf
in `split-storm-2.html` (variant 1). It does not show moving things in and out of a room.

## Why

A blind study (`/tmp/rt/blind/results.md`) showed that people cannot find things in a busy
session. Clicking a chat did not show it. One chat's page sat hidden in another chat's pane.
This plan gives "where is it?" one answer: under its owner, and one click shows it there.

## The model in plain words

1. **The screen shows one thing.** One of your own things (the Tabs list) or one room.
2. **A room is its parent plus tabs.** The parent is what the room started from: a chat, a page,
   a file or a terminal. It stays on the left as the main pane. Everything else in the room is a
   tab on the right, as Claude Desktop shows the things it opens beside a chat.
3. **Under a chat means in its room. Nothing else goes there.** (Owner's rule.) Example: you open
   google.com outside the room and drag it beside the room as a split. It is not part of the
   room. It stays in Tabs and never shows under the chat.
4. **Inside a room, the right side can be cut into parts.** Each part has its own tab row. This
   belongs to the room. It is not called a split.
5. **Outside rooms, you can make a split.** It puts independent things side by side, such as
   "Staging site | db shell". A part can be a whole room: "Fix the checkout bug | Staging site".
6. **One highlight style, one meaning:** on screen now.
7. **Agents never change the screen.** What an agent opens joins its room as a tab and waits.

## Inside a room

- **Left:** the parent, always. "Hide chat" (⌘\\) folds it away. A slim button brings it back.
- **Right:** a tab row across the top, and the selected tab under it.
- **Tabs are flat, in the order they were opened.** No nesting. A page opened from a terminal
  sits next to it as an equal tab.
- **Parts.** Drag a tab onto a side of the right side and it gets its own part, for example
  Checkout above unit tests. Each part has its own tab row, like editor groups. Drag a tab onto
  another part's tab row to move it there. "Show too" on a sidebar row (or ⌥-click) does the
  same as dragging to the side. Up to three parts.
- **Undo.** "Put back" on a part's tab row joins its tabs with the part before it. A part with
  no tabs left goes away. Nothing closes.
- **Remembered per room.** The parts, the tabs in each and the selected tabs come back when you
  return to the room.
- This never makes a split row in the project's part of the sidebar.

**The sidebar is a second way in.** A room's things are still listed under its chat. The rows
match the tabs: the same flat order. If the right side has parts, the rows are grouped by part,
with a thin line between the groups. A tiny muted "Part 2" (or "Part 3") sits on the line, so
the rows below still read as the same chat (FOR-464). Clicking a row selects that tab in the room.
Clicking a tab does the same. The row of each selected tab is highlighted while the room is on
screen: one row per part, the same picture as the tab rows. A blue dot shows on both the row and
the tab.

## What a click does

- A row in Tabs: that thing fills the screen.
- A chat row: its room shows, exactly as you left it.
- A row under a chat, or a tab: that tab is selected in its room. If the room is not on screen,
  it comes.
- **A thing that is a part of a split on screen:** the split stays. (Owner's answer.) The thing
  gets a cue so the eye finds it: its pane flashes once and its head lights up. The cursor goes
  into it.
- What left the screen is not closed. Its row stays. ⌃⌘[ and ⌃⌘] step back and forward.

## Moving things into and out of a room

- **Into a room:** drag a row onto a chat row in the sidebar, or pick "Move to chat…". It becomes
  a tab at the end of that room, and its row sits under that chat.
- **Out of a room:** drag the row or the tab to the Tabs list, or pick "Move out of room". The
  row now sits in Tabs and the thing is yours.
- Moving closes nothing. Dragging onto the **screen** never changes the owner. Only dragging
  onto a chat row or onto Tabs does. So "beside" and "part of the room" cannot be confused.

## Outside rooms: a split

- **Make it.** Drag a row onto an edge of the whole screen. Or press "Beside" on a row. Or
  ⌥-click. While you drag, the edges of the whole screen light up.
- **What can be a part.** Your own things and whole rooms. Dragging a chat row adds its room.
- **On screen.** The parts are separate cards with a gap between them. The parts inside a room
  have only a thin line between them. So the two kinds also look different.
- A split is remembered. Up to four parts. Undoing it closes nothing and changes no room in it.

### How the sidebar shows an outside split

**Decided (owner, 2026-12-18): a "Side by side" shelf above Tabs** (design storm,
`split-storm-2.html`, variant 1; all nine ideas in `split-storm.html`).

- A small section, "Side by side", sits just above the Tabs list. It exists only while at least
  one outside split exists. With no split, the sidebar looks exactly as before.
- Each split is one combined row naming its parts: "google.com | Fix the checkout bug" for side
  by side, "Terminal 1 / db shell" for one above the other.
- The row of the split on screen is highlighted. Click a row to bring that split back.
- Hover a row for "Unsplit". It removes the row and closes nothing.
- The shelf is under no owner. Its parts' rows stay where they are (google.com in Tabs, the room
  under Chats), so a part never looks like it belongs to a room.
- Clicking the row of a part keeps the split on screen; that part's pane gets the cue.

## The two kinds never mix

- What you drag decides the kind, not where you aim. A tab of a room that is on screen can only
  move between that room's parts. Anything else can only make a split.
- **One of your own things dragged beside a room** makes a split. It stays in Tabs. To make it a
  tab of the room, move it in.
- **Another room's tab dragged beside a room** does not go inside. Its whole room opens beside,
  as a split. To make it a tab of this room, move it in.
- Words in the app: "part", "Show too", "Put back" inside a room. "Split", "Beside", "Unsplit"
  outside. "Move to chat…", "Move out of room" for changing the owner.

## Rules for agents

- A thing an agent opens joins its own room as a new tab at the end. It is not selected. It has
  a blue dot on its tab and on its row. So the screen does not change.
- When the room's right side has parts, the new tab goes to the end of the first part. Never to
  the part with the cursor: placing by cursor is what scattered things before.
- It never goes where the cursor is, never into your Tabs list and never into another room.
- The dot goes away when you look at the tab. The conversation gets an "Opened … · Show" line.
- A new chat from the Start box is your action, so its room shows, and takes the whole screen.
- Agents cannot change a room's parts, cannot make or undo a split, and cannot move things into
  or out of a room. If an agent needs one of your tabs, it asks. If you say yes, it moves in.
- "Agent is driving" only shows on tabs of that agent's room.

## How each study confusion is solved

1. **Clicking a chat does not show it.** A chat row always shows its room. A conversation is the
   room's main pane, so it can never sit hidden behind a tab.
2. **No pane says who owns it, and a chat's things are scattered.** A room's things are tabs in
   that room and nowhere else. Your things never sit under a chat.
3. **Opening silently replaces a view, with no trace.** Every open thing in a room is a tab you
   can see. Only your own click changes what is selected.
4. **Unclear sidebar marks.** One highlight means "on screen now". One blue dot means "new, an
   agent opened it". Rows are never folded into "1 more…", because they must match the tabs.
5. **"Agent is driving" on your own tabs.** Agents only drive tabs of their own room.

The study task ("Changelog draft and notes build side by side, nothing from the other chat in
the way") becomes: click Changelog draft, then ⌥-click notes build. Two clicks.

## What we drop from today

- "A room has no tab strip" and the nested sidebar tree with its fold rules (`room-tree.md`).
- The room's fixed panes inside the workspace's layout, and the "filled" flag that hides and
  shows the workspace's panes (`chat-room-watch.ts`). Each room keeps its own parts.
- One always-on layout of panes per workspace. Old layouts become splits when they load.
- Placing new tabs by cursor, and the pane "+" menu as a place to start chats.
- The three sidebar marks (orange bar, focused, selected). One highlight replaces them.

We keep: your own things switch from the sidebar with the quiet pane head (`no-tab-strip.md`),
the Start box, and the keyboard tools in `split-layouts.md` (zoom, even sizes, focus keys).

## Build steps

Each step ships on its own, keeps the app working, and comes with its e2e test. The busy scene
from the blind study (`tests/e2e/fleet/room-two-chats.spec.ts` and the study script) is re-run
after each step.

1. **A room's things are tabs.** A room's right-side panes show a tab row of that room's things
   (upstream's strip, filtered to the room), instead of the path head. Tabs are flat, in opening
   order. The sidebar rows under the chat become flat and match the tabs (no tree, no "N more").
   Clicking a row or a tab selects the same thing. The blue dot shows on both.
2. **Agents place by owner, not by focus.** Main knows the owner before it makes the tab (the
   CLI already sends it), so an agent's terminal or page is made straight in its own room, as an
   unselected tab at the end of the first part. Never into the focused pane, your panes or
   another room. A room that is not on screen just gains the tab.
3. **Each room keeps its own screen.** A room's right side can have up to three parts, each with
   its own tab row; drag a tab onto another row to move it, onto a side for a new part; "Put
   back" joins them. Each room remembers its parts, and switching chats brings each one back.
   Clicking a chat row restores its room as you left it. One row highlighted per part.
4. **Move things into and out of a room.** Drag a row onto a chat, or "Move to chat…", to add
   it; drag a room's row to Tabs, or "Move out of room", to make it yours. Agents cannot do this.
5. **One screen model.** Replace the room's "fills the window" flag: the screen shows one thing,
   one room, or one outside split. Focus moving between panes never changes what is shown.
6. **Outside splits.** Make one by dragging a row onto an edge of the whole screen, "Beside" on
   a row, or ⌥-click. Parts are your own things or whole rooms (a room keeps its own parts
   inside its card). Up to four parts; cards with a gap. "Unsplit" closes nothing.
7. **The "Side by side" shelf.** The section above Tabs, shown only while a split exists: one
   row per split, the on-screen one highlighted, click to bring back, "Unsplit" on hover.
   Clicking a part's own row keeps the split and gives that pane the cue.
8. **Clean up and check.** Remove what the new model replaces (the room tree's fold, the three
   sidebar marks, the fill flag code). Re-run the blind study on the new build with fresh
   participants and compare the scores with the first run.

## Decided (owner, 2026-12-18)

1. With parts, an agent's new tab goes to the end of the first part, never to the part with the
   cursor.
2. With parts, one row is highlighted per part, mirroring the tab rows.
