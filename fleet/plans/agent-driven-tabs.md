# Plan: show clearly which browser pages an agent drives

Status: built 2026-12-14. Mockups: `fleet/plans/agent-tab-mockups/index.html`.

Decisions (user, 2026-12-14): build designs 1, 2, 6, 7 and 8 from the mockups. Pages an agent
controls always open in a room with its chat.

## What it does

1. **Tab (designs 1 and 2).** While an agent drives a page, its tab shows the agent's face instead
   of the site icon and a light that runs around the tab's edge. The tab keeps the page's title;
   the state shows as a small badge on the icon (changed 2026-12-19 after blind study 2: a live
   line like `Claude · clicking` in place of the title hid which page was which).
   The colour says the state:
   - working: the app's agent colour, light running;
   - needs you (the chat is blocked or waiting): amber, light running fast, "needs you";
   - done (the chat finished, or the agent let go less than 6 s ago): green, "done";
   - you took over: grey dashed edge, "you're driving".
2. **Page (design 6).** The existing glow takes the state's colour. The agent cursor wears a name tag.
   A pill at the top says what is happening, with one button:
   - working: "Take the wheel". main then refuses the agent's commands on that page with a message
     telling it to wait for the person (`src/main/fleet/browser/agent-wheel-hold.ts`);
   - you took over: "Give it back";
   - needs you / done: "Open the chat" / "Back to the chat".
     A small log in the corner shows the last 4 steps.
3. **Overview (design 7, after Aside).** ⌥⇧⌘B opens a grid of every page an agent drives or drove,
   with a live picture of each (refreshed every 2 s while open). Click one to open it next to its chat.
4. **Room rule (design 8).** When an agent drives a page its chat doesn't own yet, the page becomes
   the chat's and the chat becomes a room. If the person is looking at the page or the room, the room
   lays out now and shows the page on the right, with a toast. Otherwise it lays out when the person
   opens the chat. A page is pulled in once per chat per app run, so a person can drag it back out.
   A page an agent opens with `orca tab create` goes into the room the same way, at once. A page the
   chat already owns still turns a plain chat into a room (2026-12-16: before, owning the page
   stopped the rule, so the page stayed in the shared browser group).

## How it works

- main already marks pages an agent drives (`browser-agent-activity.ts`). The activity event now also
  carries the RPC method (`browser.click`, …), read from the active RPC call.
  `agent-drive-labels.ts` turns it into plain words.
- `agent-drive-store.ts` keeps each page's state; `agent-drive-model.ts` holds the rules (tested).
- The chat's state comes from `agentStatusByPaneKey` of the chat tab whose session id the activity
  event names. Pages driven by terminal agents or older CLIs show "Agent" and no chat button.

## Not done

- Pages streamed from a paired host or driven from an SSH host get no new tab look; upstream's
  "Controlled by host" stays.
- No Esc shortcut for "Take the wheel" (the page's webview has the keyboard).
- Moving a page into a room leaves no ghost tab behind; a toast says what happened instead.
