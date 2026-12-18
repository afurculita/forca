# Plan: the Start box gets its own results list and agent chip

Status: built, 2026-12-18 (steps 1 to 6). Follow-up to `fleet/plans/launcher-sidebar.md`. Step 5
was built first (the user's call, 2026-12-18). The own list is on by default;
`localStorage['forca.startBox.ownList.v1'] = '0'` (or `window.__forcaStartBox.setOwnList(false)`)
brings the floating menu back.

Mockup: tab "D · Start box" in `fleet/plans/launcher-sidebar-mockups/index.html`. This plan builds
the parts of that mockup that step 2 left out.

## Where we are

Today a click on the Start box opens the focused pane's tab bar "+" menu as a floating menu
beside the sidebar. That was the quick way: every launch action (open a terminal, a page, a file,
start an agent) comes from that pane's tab bar (`TabBarProps`), so we borrowed the whole menu.

What the mockup has and we still lack:

- You type in the box itself, and the results show in the sidebar in place of the tree.
- A row of chips under the box: an agent chip ("✳ Claude ⌄") and one-click kind icons.
- Agent options (model, effort, own worktree) open as rows inside the list, not as a side menu
  that covers the main pane.

## What changes for the user

- **The box is a real text field.** ⌘T or a click puts the cursor in it. The tree stays in view
  while the box is empty. As soon as you type, the results cover the sidebar below the box. Esc
  clears the text and brings the tree back. Esc on the empty box leaves it and returns focus to
  where you were.
- **The line at the foot of the results** says where the selected item goes: "Opens under pnpm
  dev · ⌥ New room" or "Starts a new room". It is a button too: a click sends the item to a new
  room.
- **The chips under the box** are always shown, as in the mockup:
  - The agent chip shows the default agent, the same one Settings sets. Its menu has the recent
    setups on top (moved here from the "+" menu), then every agent. Picking an agent changes the
    default agent in Settings, so the box, ⌥⌘T and every other new-chat button agree. It also
    changes the "Ask ‹agent›" row and what Enter on the empty box starts.
  - Kind icons: Terminal, Browser, New Markdown, Open Markdown…, plugin kinds, Mobile emulator.
    One click opens that kind under the view on screen. Hovering shows the dashed "Lands here"
    row in the tree. The existing Customize setting still hides and orders them.
  - ⌘T shows at the end of the row as a hint.
- **Agent options inline.** An agent row has a ›. → or a click opens its options as rows under
  it in the same list. ← closes them.
- **⌘T twice** still opens a terminal under the view on screen.

## How to build it

The trick that keeps this small: the pane's tab bar stays the owner of the launch actions. It
already mounts for the box's target pane, unseen inside rooms (`StartBoxHiddenStrip`). Instead
of opening its dropdown, it renders the search field and results with `createPortal` into a slot
in the sidebar. The React tree stays in the tab bar, so all its actions keep working. The page
layout puts it in the sidebar.

- `TabBarCreateEntry` (the search field and results) does not need a dropdown around it. Its
  rows are a plain listbox. So it can render in the sidebar as it is, with a new
  `layout: 'menu' | 'sidebar'` prop for the narrow width and the foot line.
- `StartBoxMenuPortal` becomes `StartBoxResultsPortal`: a plain portal into the sidebar slot, no
  `DropdownMenu`. The window-level key hacks go away: the entry tells the store about ⌥Enter
  and ⌘Enter through a new `onBeforeOpen(newRoom)` prop.
- The typed text lives in the start-box store, not only in the entry. If focus moves to another
  pane while you type, the portal source changes but the text stays.
- The agent chip and the kind chips render through the same portal, because they also need
  the tab bar's launch actions (`launchAgentRow`, the create-row actions).
- Up/Down at the end of the list stops there. Today it jumps into the menu's kind row, which the
  sidebar does not have.

Upstream files this touches, each needing a row in `fleet/SEAMS.md`:
`TabBarCreateEntry.tsx` and `TabBarCreateEntryRow.tsx` (layout prop, inline options),
`tab-bar-surface.tsx` (the new portal), and `TabBarNewTabMenuContent.tsx` (the recents line
moves out).

## Steps

1. **Results in the sidebar (built 2026-12-18).** The open box draws a layer over the sidebar
   (`StartBoxListLayer.tsx`); the pane's tab bar draws its own search field and results into it
   through `StartBoxMenuPortal`'s `list` prop, with the menu rows left out (`startBoxList`). The
   empty box covers only itself, so the tree stays in view; typed text shows the results under it,
   as tall as they need up to the sidebar's bottom, with the foot line. Esc clears the text, then
   closes the box and puts the focus back; → on an agent opens its options; a press outside
   closes it. Behind a switch that is off: `localStorage['forca.startBox.ownList.v1'] = '1'`, or
   `window.__forcaStartBox.setOwnList(true)`. Different from the text above: no `layout` prop on
   the upstream search field. That file is at its line limit, so the layer restyles the field and
   handles Esc, → and the typed text from outside (now `start-box-keys.ts`).
2. **Clean up the keys (built 2026-12-18).** One module, `start-box-keys.ts`, holds every key of
   the box, with a table of them at its top: Enter, ⌥Enter and ⌘Enter (new room), ⇧Enter
   (background), Esc, → and clicks, for both the floating menu and the own list. It is set up once
   while the box is open (`watchStartBoxKeys`), and the typed text lives in the store, not read
   from the page. ⇧Enter, or ⇧-click on a result, opens the result as a tab behind the view on
   screen (`start-box-background.ts` puts the shown tab back), keeps the box open, types the text
   back in and puts the cursor at its end (`start-box-search-restore.ts`). Different from the
   text above: no `onBeforeOpen` prop on the upstream entry, which is at its line limit; the
   window listeners stay, in that one module. ⌘T, ⌘T twice and ⌥ are covered by the e2e tests.
3. **Kind chips (built 2026-12-18).** `StartBoxKindChips.tsx` draws the "+" menu's kind items
   (terminal, browser, Markdown, plugin kinds, mobile emulator) as a row of icons under the box,
   with `TabBarCreateRowIcons` and the order and hidden items the Customize setting saved. The
   upstream `TabBarStaticCreateMenu` gets a `renderRow` prop so the same items, with the same
   actions, draw as chips in the own list. One click opens that kind under the view on screen and
   closes the box; ⌥-click opens it in a new room. Different from the text above, as the command
   box plan recommends (`fleet/plans/command-box.md`, open question 2): the chips show only while
   the box is empty, at the right end of the row, where the C+ toolbar will go; no ⌘T hint. The
   dashed "Lands here" row already shows while the box is open, so hover adds nothing. The chips
   are for the mouse only for now; from the keyboard, ⌘T twice still opens a terminal.
4. **Agent chip (built 2026-12-18).** `StartBoxAgentChip.tsx` sits at the left of the chip row
   under the box (`StartBoxKindChips.tsx` holds both). It shows the default agent: the saved
   `defaultTuiAgent` when that agent is here, else the first ready agent, which is the one the
   menu puts first. Its menu has `StartBoxRecentSetups` on top (a pick launches it, closes the
   box and leaves the default alone), then "Default agent" with every agent ready on this host
   (`start-box-agents.ts`). A pick writes the default the way Settings and the new workspace
   composer do (`start-box-default-agent.ts`): this computer's settings, or the paired server's
   own when it has them. The agent rows are ordered by that setting, so the "Ask ‹agent›" rows and
   Enter follow with no extra state. The chip stays while text is typed; the row then sits under
   the results, above the foot line. Picking a default notes no place for a new view
   (`START_BOX_NO_PICK_ATTR` in `start-box-keys.ts`). Not in the chip: Auto and Blank Terminal,
   which stay in Settings. The own list has no menu rows, so there the
   recent setups live only in the chip; the floating menu keeps its own.
5. **Agent options inline (built first).** Inside the Start box, an agent's › or → opens its
   options as a panel right under the row, in the same list. ← on the empty model search or Esc
   closes it. Done with a React context (`fleet/start-box/agent-setup-inline.ts`) that the Start
   box menu turns on; `AgentLaunchSetupSubmenu` then renders `AgentLaunchSetupInline` instead of
   the side menu. It covers both the typed results and the agent rows of the empty menu. The tab
   bar menu (bot homes, floating panels) keeps its side menu.
6. **Tests, then flag on (built 2026-12-18).** The list is on by default: `readOwnList()` in
   `start-box-store.ts` now reads any value but '0' as on. `tests/e2e/fleet/start-box.spec.ts`
   moved to the list: opening and Esc, where a view lands (kind chips, ⌥), ⌘T, typed text, and
   the inline options, which now pick Sonnet and check the new chat's model pill says so. One test still
   checks ⇧Enter in the floating menu, which bot homes and floating panels keep. The kind chips,
   the agent chip and the list itself already had their tests (steps 1 to 4). Shared helpers in
   `tests/e2e/fleet/start-box-e2e.ts`: `fillStartBox`, `startAgentFromStartBox` (used by the
   chat and room specs that started Claude from the menu) and `switchStartBoxToMenu`. Upstream's
   `openNewTabMenu` helper turns the list off first, since those tests check the menu's own rows.
   `start-box-room.spec.ts` uses the kind chips. Fixture: `StartBoxChips.fixture.tsx` (empty box,
   typed text, agent menu); the open list itself needs a live tab bar, so the e2e tests cover it.
   Typed text in the tests is filled, not typed key by key: a page that just opened can take the
   keyboard for a moment and drop a key.

## Risks

- The sidebar is narrow (about 240px). Long file paths and page titles must cut off cleanly.
  The rows already put the file name first (`FilenameFirstPath`).
- Focus: the entry's focus hooks (`useTabEntryMenuOpenFocus`, `useTabEntryMenuReturnFocus`)
  expect a menu. In the sidebar they must return focus to the pane, not to a "+" button.
- A pane with a bot home or a floating panel shows a different menu today. Those panes keep the
  floating menu until they get their own check.

## Decisions

Answered by the user on 2026-12-17 and 2026-12-18:

- The agent chip shows and sets the same default agent as Settings, so every new-chat button
  agrees.
- Bot homes and floating panels keep the floating menu until they are checked. Every other pane
  uses the sidebar list once the flag is on.
- From the search palette chat (`fleet/plans/palette-mockups/`), shared with the Start box:
  ⇧Enter opens the selected result in the background and focus stays in the box; ⌥Enter stays
  "new room". Open pages show as results when the typed text matches them; the empty box still
  shows the tree, never a list of open pages.

## Open questions

1. **Inline agent options (step 5): now or later?** It touches the upstream row code the most.
   Recommended: build steps 1 to 4 and 6 first, and step 5 last as its own task.
