# Plan: split the screen into areas, and a sidebar that shows them

Status: rejected 2026-12-18 ("it makes the whole interface about splits"). Replaced by
`simple-screens.md`.

Mockup: `fleet/plans/splits-redesign-mockups/index.html`. Open it in a browser. It shows the same
busy session in three designs, and every row and button works. When this text and the mockup
disagree, the mockup wins on looks and this text wins on behaviour.

## Why

A blind study (4 people, screenshots of a busy session) showed that nobody could find things.
Nobody found the second chat's conversation. Nobody knew where "Changelog draft" was. The owner
said the same: "I don't understand where a tab is, in what split, where I can find it." And:
"From the sidebar I should be able to figure out how things are split."

The cause is in the model, not in the looks:

- There are two layouts. The workspace has panes, and a room has its own panes (chat left, things
  right). Both live in one layout tree and a flag hides one of them. The flag flips by itself.
- New things land where the cursor is, not where they belong. So one chat's page lands in another
  chat's pane.
- Clicking a chat row only focuses a tab. It does not bring the chat on screen.
- The sidebar lists things by who owns them. It says nothing about where they are.

## Goals

- G1. Split the screen into independent areas. Put any item in any area. Things stay put. Agents
  never move or replace them.
- G2. The sidebar alone tells how the screen is split, what each area holds, and where any item is.
- G3. A click on a sidebar row always brings the item on screen. You know where before you click.
- G4. A chat's things stay findable as that chat's. Ownership does not decide where they show.
- G5. One idea of "area". Plain words.

## Words

- **Item**: a chat's conversation, a terminal, a page, a file or a diff. All items are equal.
- **Area**: one rectangle of the screen. It shows one item. It can hold more items behind that one.
- **On screen**: the item an area shows now.
- **Behind**: an item that lives in an area but is behind the one that shows.
- **Put away**: an open item that is in no area. It keeps running. Its row stays in the sidebar.
- **The area you are in**: the area with the cursor. Its head has a blue line.

Areas are named by where they sit: "left", "middle", "right top". Nobody has to name them.

## The model (same for all three options)

1. The screen is one tree of areas. There is no second layout for chats. A chat's conversation is
   an item like any other. It can sit in any area.
2. Every open item is in one of three states: on screen, behind (in one area), or put away. The
   sidebar shows the state of every row with one mark each.
3. **Things with a place show in their place.** A click on a row that is behind shows it in its
   own area. What was showing stays in that area, behind it. Nothing else moves.
4. **Things you open land in the area you are in.** This covers the Start box, a put-away row, a
   link you click and the + button. One exception: a thing never covers its own chat. It goes
   where that chat's other things already are, or into a new area beside the chat.
5. **Things an agent opens never show by themselves.** They wait behind, in the area that already
   holds that chat's things. If the chat has no such area, they are put away. See "Rules for
   agents".
6. A click on a row that is already on screen puts the cursor in it. For a chat, the cursor goes
   into its message box. The area flashes once so the eye finds it.
7. A new empty area takes the next row you click, wherever that row was. This is how you fill a
   split: split, then pick.
8. Hovering a row shows on the screen where a click will put it ("Shows here", "Opens here").
9. A chat's things stay listed as that chat's and carry its colour, in any area. The area's head
   shows the colour and the chat's name of what it shows.
10. Closing an area puts its items away. It closes nothing. Closing an item is a separate action.

## The options

All three use the model above. They differ in how the sidebar is laid out.

### A. The sidebar follows the screen

One section per area, in the order the areas sit on screen ("Left area", "Middle area", "Right top
area"). The first row of a section is what shows. The rows under it are behind it. Put-away things
sit in a last section. Each row has a colour dot and the name of its chat. Chips at the top dim
everything but one chat.

- G1: yes. G2: yes, and the most literal. G3: yes.
- G4: weak. A chat's things are spread over the sections. You find them by colour or by the chips.
- G5: yes.
- Cost: large. The sidebar tree is rebuilt around areas.
- It drops: the chat tree (a chat's things under the chat, a page under its dev server), and the
  Chats list as the place to see which chat needs you. Rows also jump between sections every time
  you move something, so a row is never where you last saw it.

### B. The sidebar stays by owner, every row shows its area, and a map sits on top (recommended)

The sidebar keeps one list: the project's things, then each chat with its things under it. Every
row ends with a small picture of the screen with one box marked:

- filled box: on screen, in that area;
- outlined box: behind, in that area;
- dashed box: put away, and a click will open it in that area.

At the top of the list sits a map: the split drawn as boxes, each with the name of what it shows
and "+2 behind". A click on a box goes to that area. Hovering a box lights up its rows.

- G1: yes. G2: yes. The map shows the split; the row pictures show where each thing is.
- G3: yes. The picture and the hover say where before the click.
- G4: yes, and the best of the three. Nothing moves in the list when you move it on screen.
- G5: yes.
- Cost: medium. The sidebar keeps its shape. It gains the map and the row pictures.
- It drops: nothing from the sidebar's structure. It drops the room layout (see "What goes").

### C. One screen per chat

Every chat has its own screen with its own areas. The project has one too. A click on a chat swaps
the whole screen. Inside a screen, areas and marks work as in B. You can bring an item of another
chat into the screen you are on.

- G1: partly. Two chats side by side means bringing one into the other's screen first.
- G2: partly. The sidebar shows the split of the screen you are on, not of the others.
- G3: yes, but a click can swap the whole screen, which is a big jump.
- G4: yes. G5: partly. There are now screens and areas, two levels.
- Cost: large. Every chat needs its own saved layout.
- It drops: one screen for everything. It is the closest to today's rooms, made whole.
- Its best part is kept in B as an action: "Show this chat alone".

## Recommendation: B

B answers "how is the screen split" with a picture, and a picture shows left, right, top and
bottom better than a list of sections can. It answers "where is this thing" on the row itself, so
there is nothing to look up. It keeps the list stable: a row stays under its chat when you move it
on screen, so both questions ("whose is it" and "where is it") have a fixed place to look. It
keeps the Chats list, which is where you see which chat needs you. It also fits the owner's
earlier wish for one scrolling list with no switcher in the sidebar. And it costs the least,
because the sidebar keeps its shape.

A is the honest runner-up. Pick it if the split matters more than the chats. C is the simplest for
agents but takes away the thing the owner asked for: several independent things on one screen.

### What stays

- Owner links and parents (`room-tree.md` steps 1 to 3, 6, 9). A chat's things are still its own,
  and a page still sits under its dev server in the list.
- The quiet head on every pane, and switching from the sidebar only (`no-tab-strip.md`).
- Dragging a sidebar row onto a pane or a pane's edge (`no-tab-strip.md` step 3).
- The split keys: zoom, even sizes, focus and move by direction (`split-layouts.md`).
- Spaces, the Start box, the blue "new" dot and the green "running" dot.

### What goes

- The room as a layout: the fixed "chat left, things right" pair, the flag that hides the
  workspace's panes, and the fill and hide switch (`spaces-rooms.md` part 2, `room-tree.md` "The
  screen", steps 4 and 8). A chat and its things are now a group in the sidebar, nothing more.
- The Chat or Room choice when starting a chat. Every chat works the same way.
- "Shared with all rooms". With one layout, any item can sit in any area, so nothing needs sharing.
- Folding by focus path ("1 more…"). New rule: a row that is on screen is never folded. Only
  behind and put-away rows fold.
- The glass highlight on several rows. One row is highlighted: the one you are in.

### What is new on screen

- Area head: colour dot and chat name of the item, its title, "+3 behind" (opens the list of what
  is behind), "1 new" when an agent's thing waits there, split right, split down, put away, close
  area.
- Sidebar row, on hover: move to another area (opens a small map to pick from), open beside, put
  away. On a chat row: show this chat alone.
- "Show this chat alone": the screen shows only that chat, conversation left and its things right.
  Your areas are kept. One button, "Back to all areas", brings them back exactly.
- The Start box shows the area a new chat will open in, before you press Enter.

## How B solves the study's confusions

1. **Clicking a chat does not show it.** A click always brings the conversation on screen: in its
   own area if it has one, else in the area you are in. The cursor goes into its message box. The
   row's picture says where before the click.
2. **No pane says who owns it; a chat's things are scattered.** Every area's head shows the chat's
   colour and name. In the list, a chat's things stay under the chat, each with its area marked.
   Agents can no longer put things in other chats' areas, so the scatter does not start.
3. **Opening silently replaces the view, with no trace.** The replaced item stays in the same
   area. The head says "+1 behind" and its row turns from a filled box to an outlined one. "Open
   beside" is on every row.
4. **Unclear marks; "1 more…" hides something on screen.** Three marks, one meaning each: filled,
   outlined, dashed. One highlighted row. Rows on screen never fold.
5. **"Agent is driving" on the person's own pages; owner unclear.** The head names the chat:
   "Fix the checkout bug is driving this page". The row carries that chat's colour.

The study's task ("put Changelog draft and notes build side by side, nothing of chat A in the
way") is now: press "Show this chat alone" on "Write release notes", click Changelog draft, then
drag notes build onto the right edge.

## Rules for agents

- An agent never changes what an area shows. It never moves the cursor. It never splits, closes or
  resizes an area. It never moves an item.
- An agent's new terminal or page goes behind, in the area that already holds its chat's other
  things. If its chat has nothing in an area yet, the new thing is put away.
- It never lands in an area that holds only the person's things or another chat's things.
- The owner is known before the thing is made, so it is placed by owner and never by where the
  cursor is. (Today main forwards the owner only after the tab exists.)
- The person is told in three quiet ways. The new row appears under its chat with a blue dot. The
  area where it waits shows "1 new" in its head. The chat's conversation gets a chip, "Opened
  Checkout · Show". No toast, no jump.
- "Show" on that chip never covers the chat. It shows the thing with the chat's other things, or in
  a new area beside the chat.
- An agent may change what is inside its own page (drive it). The head then names the chat.
- When an agent closes its own thing that was on screen, the area shows the item behind it. If
  there is none, the area stays, empty, with a line that says what was closed.

## Build order (if B is picked)

Each step ships on its own.

1. One layout. A chat's conversation becomes a normal item. Remove the room's pane pair and the
   hide flag. This ends causes 1, 3, 4 and 5 in `/tmp/rt/blind/causes.md`.
2. Place by owner. Main sends the owner before the tab is made. Agent things go behind or are put
   away. Put-away items need a holding place that is never drawn; check how upstream's tab groups
   allow that before starting.
3. The three marks on rows, the fold rule, and the new area head.
4. The click rules, the hover preview, and the cursor into the chat's box.
5. The map and the Start box hint.
6. Show alone, put away, close area, and the move picker.

## Open questions

1. **Should the first thing a chat opens show beside the chat by itself?**
   Suggested: no. It waits, and the chat shows "Opened Checkout · Show". One click, and the person
   stays the only one who changes the screen. Add a setting later if the click gets tiring.
2. **Drop the word "Room" and the Chat or Room choice?**
   Suggested: yes. Every chat is a conversation plus its things. "Show this chat alone" gives the
   room look when you want it.
3. **A put-away thing opens in the area you are in. Is that right, or should it always get a new
   area?**
   Suggested: the area you are in. The row shows the place first, and "open beside" is one button
   away. Always making a new area would fill the screen with slivers.
4. **With Spaces off the tab strip stays. Do the new rules apply there too?**
   Suggested: yes for the rules (agents wait, things keep their place), no for the map and the row
   pictures, since that sidebar does not list tabs.
