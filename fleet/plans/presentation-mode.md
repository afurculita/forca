# Presentation mode: show only a deck of pages

Goal g-0e4ae1ff (draft until approved): phases FOR-507, FOR-508, FOR-509, FOR-510. Mockup:
`fleet/plans/presentation-mode-mockups/index.html`.

The founder wants to show only the browser, with a chosen set of pages, for example in a demo or
a screen share. Nothing else of Forca should show: no chats, terminals, agent badges, other spaces
or notices.

Choices in this draft (2026-12-22, proposed by the agent, waiting on the founder's approval):

- **Its own window.** Presenting opens a separate, clean window. In Zoom or Meet you share that
  window only; the main Forca window stays private behind it.
- **First version:** present the tabs open now, or a pin folder. Markdown decks, presenter notes and a
  phone remote come in later phases.
- **Keys:** ⌥→ and ⌥← move between slides. Plain arrows and PageDown still scroll the page.

## Words

- **Deck:** an ordered list of pages to show. **Slide:** one page of a deck.
- **Audience window:** the clean window people see.
- **Strip:** the thin bar at the bottom of the audience window with the slide dots and titles.
- **Presenter window** (phase 4): a second window only the presenter sees, with notes, the next
  slide and a timer.

## What Forca has today

- **Pins** on the New Tab page (`src/renderer/src/fleet/browser/new-tab/pins-model.ts`,
  `pins-store.ts`, saved under `forca.browserNewTab.pins.v1`): a flat list of links, each tied to a
  space. No folders, no real bookmarks.
- **Extra app windows** go through upstream's `openAppWindow` registry
  (`src/main/window/dashboard-popout-window.ts`, `workspace-space-window.ts`): its own HTML page, the
  main preload, saved bounds, closed with the main window. The fork's mini player
  (`src/main/fleet/mini-player/mini-player-window.ts`) and link window (`src/main/fleet/link/link-window.ts`)
  are fork windows built the same way.
- **Agent quiet** from focus tools (`fleet/plans/focus-tools.md`): notices are held inside
  `deliverAgentAttentionNotification` and listed later on a digest card.
- **Browser containers** (`fleet/plans/browser-containers.md`): a container is its own cookie jar,
  so a deck can run with demo sign-ins only.
- **Loading pages ahead** already works in Forca tabs (site-speed test, 2026-12-18).
- **The phone Relay** is live (`fleet/plans/self-hosted-relay.md`).
- To check in phase 1: whether a plugin can open a window with browser pages and hold notices. Today
  that looks unlikely (plugins have panels, not windows with webviews), so the plan assumes fork code.

## Starting

Ways to start presenting:

1. **The tabs open now.** In the sidebar, select tabs (or a room), right-click › **Present these
   tabs**. With nothing selected, it takes the tabs of the room on screen, in sidebar order.
2. **A pin folder** (phase 2): the folder's menu on the New Tab page › **Present**.
3. **A Markdown file** (phase 3): a **Present** button in the file's header when the file has two or
   more links.
4. The command box: `/present` lists the decks above, newest first.

A small start card appears before the window opens (mockup panel 1):

- **Where:** _Window_ (1920×1080, the right size for a screen share) or _Full screen_ on a chosen
  display. Default: Window. With a second display, Full screen picks it by default.
- **Sign-ins:** the space's browser profile (default) or a container.
- **Start fresh:** reload every slide and go to its saved start (default on).
- **Clicker:** PageDown and PageUp move between slides instead of scrolling (default off).
- **Present** (Enter). Forca remembers these choices for each deck.

## The audience window

- Frameless. Only the page shows. No sidebar, rail, tab row, chats, dev pill, link chips, site-theme
  tips, adblock receipts or agent marks.
- No address bar. The strip shows the page's host in small muted text, so viewers can see where the
  page comes from.
- **The strip** (mockup panel 2): dots, the slide's title, `3 / 7`, and **End**. It shows for 2 s
  after a slide changes or when the mouse reaches the bottom edge, then fades out.
- **Slides stay alive.** The next and previous slides load ahead. Up to 6 slides stay loaded; the
  oldest is freed beyond that and loads again when you come back.
- Links clicked inside a slide open in the same slide. A popup opens as a card over it, like in tabs
  today. Back (⌘[) works inside a slide.
- ⌘+ / ⌘− zoom the slide, and the zoom is saved as that slide's start.

Keys while presenting:

| Key                  | Does                                           |
| -------------------- | ---------------------------------------------- |
| ⌥→ / ⌥←              | Next / previous slide                          |
| PageDown / PageUp    | Same, only with Clicker on                     |
| ⌥1 … ⌥9              | Jump to a slide                                |
| ⌥0                   | Show all slides as a grid; Enter opens one     |
| ⌥S                   | Save this slide's scroll and zoom as its start |
| Esc, Esc (within 1s) | End. One Esc still reaches the page            |

## Quiet while presenting

- Agent notices, sounds and dock bounces are held, the same way as focus tools. When presenting
  ends, the main window shows the digest card: "While you presented: 3 updates".
- Focus sessions and presenting can run at the same time. Held notices merge into one digest.
- **Hide Forca from screen share** (switch, on by default): while presenting, the other Forca windows
  call `setContentProtection(true)`. A full-screen share then shows them black, so a stray ⌘Tab never
  shows a chat. To check with Zoom, Meet and the macOS share in phase 1; if a share ignores it, this
  switch goes away. Windows supports the same call; Linux does not, so the switch is hidden there.
- The audience window never shows Forca's own suggestions: autofill offers, the link chip, theme tips.

## Ending

- Esc twice, **End** on the strip, or closing the window.
- The main window comes back as it was. Nothing in the main window changed while presenting:
  the deck's slides are copies, not the user's tabs.
- If a slide was moved to another address while presenting, the end card offers **Keep as tab**
  for those slides.

## Pin folders (phase 2)

- A pin gets an optional `folder` name. Old saved pins have none and load unchanged.
- The New Tab page shows folders as a tile with the first four icons. Drag a pin onto a pin to make
  a folder. The folder's menu: Rename, **Present**, Open all as tabs, Delete.
- The pin order inside a folder is the slide order.
- The saved start (scroll, zoom) of each slide is kept with the pin.

## Markdown decks (phase 3)

A deck can be a Markdown file in any workspace. Agents can write one ("make a demo deck for the
checkout flow"), and it can be committed with the project.

```markdown
# Checkout demo

- [Cart](https://shop.test/cart)
  Show the coupon field first.
- [Payment](https://shop.test/pay) zoom 125%
  Use the test card 4242.
- [Done page](https://shop.test/done#receipt)
```

- Each list item with a link is a slide. The text indented under it is its notes.
- `zoom 125%` after the link sets the slide's zoom. A `#anchor` in the address sets where it starts.
- ⌥S in the audience window writes the start back into the file (the editor shows the change as an
  unsaved edit if the file is open).
- The file is read through the workspace's file system, so decks in SSH workspaces work too.

## Presenter window (phase 4)

- Opens on the other display, or as a small window if there is one display (mockup panel 3).
- Shows the slide on screen, the next slide, the notes, a timer and the slide list.
- Keys work in either window. Clicking a slide in the list jumps there.
- **Rehearse:** a run with the timer saves how long each slide took and shows it next time.

## Left for later

- Phone remote through the Relay: next, back, notes and timer on the phone.
- When a Zoom or Meet screen share starts (`fleet/plans/calls.md` already knows these apps), offer
  "Present a deck?".
- A spotlight cursor and a zoom box for the presenter.
- Importing a Chrome bookmark folder as a pin folder.

## First class citizens

- **Mac, Windows, Linux:** the window, keys and strip work on all three. ⌥ is Alt on Windows and
  Linux. Hiding from screen share works on Mac and Windows only.
- **Remote hosts:** slides are web pages, so they work the same. Markdown decks are read through the
  workspace's file access. Pages served by a paired host use that host's browser profile.
- **Mobile:** nothing in phases 1–4. The phone remote is the mobile part, later.
- **Folder workspaces:** nothing depends on git.

## How it is built

- Fork files only: `src/main/fleet/present/` (window, deck state, IPC), `src/renderer/fleet-present.html`
  and `src/renderer/src/fleet/present/` (audience window, strip, start card), `src/shared/fleet/present/`
  (deck types, the Markdown deck parser).
- Upstream hooks, each one line and listed in `fleet/SEAMS.md`: the renderer build input for the new
  HTML page, the sidebar tab menu item, the command box command.
- Each slide is a `<webview>` in the deck's partition (the profile's or the container's), so
  sign-ins, the ad blocker and site themes behave like in tabs.
- Tests only where a silent break is costly: the Markdown deck parser (read and write back), and
  reading old pins without folders.

## Phases

1. **Present the tabs open now.** The start card, the audience window, the strip, keys, loading
   ahead, quiet with the digest card, hiding Forca from screen share (checked on Zoom and Meet).
2. **Pin folders.** Folders on the New Tab page, Present from a folder, saved starts.
3. **Markdown decks.** Parser, the Present button on a file, notes kept for phase 4, writing starts
   back, `/present` listing decks.
4. **Presenter window.** Second display or small window, next slide, notes, timer, rehearse.

## Open questions for the founder

1. Main use: sharing a screen in calls, or a physical screen in a room? This draft puts calls first
   (Window by default, hide Forca from the share).
2. Is the separate window right, or should presenting take over the main window?
3. Are pin folders and Markdown decks both wanted, or only one?
