# Plan: many chats per room (FOR-284)

Status: draft, waiting for approval. Goal: "Many chats per room" in Forca Tasks.

## What changes for the person

Today a room is one chat: the chat on the left, the tabs it opened on the right. A second chat
always makes a second room. With this plan a room's work can grow through several chats:

- A chat started from inside a room joins that room. It shows in the room's sidebar tree as a row
  under the item it was started from (the page, file, terminal or chat on screen).
- The left side shows the chat that made what you are looking at. Pick a page the second chat
  opened, and the second chat comes to the left. Pick a chat's row, and it comes to the left with
  the last thing you looked at from it on the right.
- The right side keeps showing the room's tabs, from every chat in it.
- ⌘T and the top Start box still start a new room (decided 2026-12-23). Only starts from inside a
  room join it.
- A chat can leave its room: "Move this branch into a new room" takes it, with what it opened.

Prototype: `fleet/plans/room-tree-mockups/streams.html` (the "Left chat" switch, sub-chat rows).

## How it fits the code today

A room is the entry under its chat's key in `forca.chatRooms.rooms.v1`; there is no room id.
Tab owner links are flat (tab to chat). A chat is never owned by another chat
(`canHaveChatOwner`), and the left pane shows the chat that is active in it.

The plan keeps every saved room as it is. A room stays keyed by its first chat (its founder).
A new saved map, `forca.chatRooms.members.v1`, lists the other chats in each room:
`{ [chat]: { room, from, at } }`, where `from` is the tab it started under. A chat is in at most
one room. Old data needs no migration: a room with no members is today's room.

## Open questions (asked as Decide tasks)

1. Left side: "the chat that made the selected item" (recommended) or "the first chat stays".
2. Which starts join the room: the room's own "+" and Start box aimed at the room, the quick chat
   while a room is on screen, and "Let it act" (recommended); or only an explicit "New chat in
   this room" action.
3. The floating tab chat (`fleet/plans/tab-chat.md`, one floating chat per room) shows the chat on
   the left (recommended), or always the founder.

## Phases

1. **Model.** The members store and pure rules: the room of a chat, the chats of a room, the chat
   that made a tab (walk up `from` and owner links), what happens when a member or the founder
   closes (the next oldest chat becomes the founder; the room entry moves to its key). Unit tests
   for these rules, since a mistake loses a room's tabs. No visible change.
2. **Joining.** Starts from inside a room add the new chat as a member, under the item on screen,
   instead of making a new room. Room placement lets a member chat sit in the room's left pane
   (`room-placement-model.ts`, `canHaveChatOwner`). The new chat comes to the left.
3. **Left side follows the selection.** Picking an item shows its maker chat on the left; picking
   a chat row shows its last item on the right. The right side shows tabs of all the room's chats.
   The room watch compares rooms, not chats, so moving between chats of one room never swaps
   rooms (`chat-room-watch.ts`, `chat-room-actions.ts`, `screen-model.ts`).
4. **Sidebar tree.** One tree per room. Member chats are rows nested under their start item, with
   their own status dot. "Move this branch into a new room" on a member chat makes it a founder.
5. **Tab chat and checks.** The floating chat follows the left chat. An e2e journey: start a room,
   start a second chat from a page in it, switch between the two by picking items, move the second
   chat out. SEAMS.md and this plan's status updated.
