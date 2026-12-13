# Plan: one-click New Tab

Status: proposal, nothing built. Goal: the most common new tabs take one click.

## What happens today

The "+" button always opens a menu. So every new tab costs at least 2 clicks.

| Flow                                   | Today (mouse)                                   | Today (keys)                      |
| -------------------------------------- | ----------------------------------------------- | --------------------------------- |
| New chat with the default agent        | + → Claude row (2)                              | ⌥⌘T                               |
| New agent with a task already typed    | + → chevron → type prompt → Launch (3 + typing) | none                              |
| New agent with another model or effort | + → chevron → pick model → Launch (4)           | none                              |
| Another agent (Codex, Teams)           | + → row (2)                                     | unbound by default                |
| New terminal                           | + → terminal icon (2)                           | ⌘T                                |
| New browser tab                        | + → globe (2)                                   | ⇧⌘B                               |
| New Markdown / drawing / emulator      | + → icon (2)                                    | ⇧⌘M / – / ⌥⇧⌘E                    |
| Go to an open tab, file, URL, history  | + → type → Enter (1 + typing)                   | none (no shortcut opens the menu) |

Other gaps found:

- Typing a sentence in the menu search runs a **web search**. In an agent app, a sentence is
  usually a task for an agent.
- The agent setup card (model, effort, prompt) is forgotten when the app restarts. There is
  no "recent setups" list.
- Pressing Enter with an empty search opens a terminal, not the default agent.
- No keyboard shortcut opens the "+" menu.
- Double-clicking empty space in the tab strip does nothing (browsers and VS Code open a new
  tab there).

## Options explored

**A. Split "+" button (recommended core).** Click "+" runs one "primary" action right away.
A small chevron next to it (or right-click / long-press on "+") opens the full menu. Same
pattern as VS Code's terminal "+⌄" and most terminal apps. One click for the main case,
two for everything else, and the menu stays one target away.

**B. Pinned buttons in the tab strip.** Let the user pin items from the menu (terminal,
browser, Codex…) as small icons next to "+". One click each. Reuses the existing
"Customize" gear, which already reorders and hides the menu icons. Costs tab-strip width,
so cap it at 3 and pin nothing by default except what the user picks.

**C. Blank "New Tab" page (Chrome / Arc model).** "+" opens an empty tab with a big
prompt box, tiles and recent items. One click always gives a tab, but a terminal or a
browser then needs a second click, and an empty tab is a new kind of state to manage.
Rejected: an agent chat tab with its composer focused already is that page for the main
case.

**D. "Same as last time" button.** "+" repeats the last tab type you made. Rejected: the
result changes under you, so you have to read the button before every click.

**E. Modifier clicks** (⌥-click "+" = terminal). Cheap to add but nobody finds it. Maybe as
an extra, never as the main answer.

## Recommended design

Combine A + B, plus fixes inside the menu.

```
 tab strip:   [ tab ][ tab ][ tab ]  ( + ⌄ )  [>_] [🌐]
                                      │  │      └─ pinned items (optional, max 3)
                                      │  └─ opens the full menu
                                      └─ primary action: new Claude chat, composer focused
```

1. **"+" click = primary action.** New setting `newTabPrimaryAction`:
   - `default-agent` (Forca default): new tab for the default agent, on its default surface
     (chat or terminal), with the input focused. You type the task straight away.
   - `terminal`, `browser`: for people who live in those.
   - `menu`: today's behaviour, for anyone who wants it back.
     The tooltip says what it does: "New Claude chat (⌥⌘T) · ⌄ for more".
2. **Chevron, right-click or long-press on "+" = the menu.** Double-click on empty strip
   space = primary action.
3. **Pins.** In the existing Customize submenu, each item gets "Show in tab bar". Max 3.
4. **Inside the menu:**
   - The first row is always the primary action, so Enter on an empty search runs it.
   - A typed sentence puts "Ask Claude: ‹text›" first and web search second. Enter starts the
     agent with that text as its first prompt. URLs, paths and file names keep today's rules.
   - Add up to 3 **recent setups** under the agents ("Claude · Opus · high effort",
     "Codex · gpt-5.4"). One click relaunches that exact setup. Save them in settings, so
     they survive a restart.
   - Each agent row's setup card gets "Set as default", so the primary action is easy to change.
5. **New shortcut** `tab.openNewTabMenu` to open the menu with the search focused. Leave it
   unbound until we find a free chord on all three platforms.

### Result

| Flow                            | Today      | New                                           |
| ------------------------------- | ---------- | --------------------------------------------- |
| New chat with the default agent | 2          | **1** (+)                                     |
| New agent with a task           | 3 + typing | **1** + typing (+, then type in the composer) |
| Agent with a saved setup        | 4          | 2 (⌄ → recent setup)                          |
| Another agent                   | 2          | 2, or **1** if pinned                         |
| New terminal / browser          | 2          | 2, or **1** if pinned (⌘T / ⇧⌘B still work)   |
| Go to an open tab, file, URL    | 1 + typing | 1 + typing (⌄ or the new shortcut)            |

## Edge cases to handle

- **Bot home, bot group, floating panel, `terminalOnly` strips** have their own menus. The
  primary action there must follow that menu's first item (new side chat, new thread,
  terminal), or the split button is hidden and "+" keeps opening the menu.
- **No agent installed or all disabled:** primary action falls back to terminal.
- **Remote hosts and folder workspaces:** the primary action uses the same launch path as
  ⌥⌘T today, so it works wherever ⌥⌘T works.
- **Narrow strips:** pins hide before "+" does. "+⌄" hides as one unit, like "+" today.
- **Mobile:** not affected (no tab strip there).
- **First run tour** targets `tab-create-menu`. Point it at the chevron.

## How this fits the fork rules

This changes upstream files (`tab-bar-surface.tsx`, the omnibox classifier, the agent picker,
settings types). That breaks the "small hooks only" rule unless we:

1. Build the split button, pins and recent setups as new files under
   `src/renderer/src/components/tab-bar/fleet/` and swap them in at one seam line in
   `tab-bar-surface.tsx`.
2. Send "Ask ‹agent›: ‹text›" in the omnibox and "Enter = primary action" upstream as a PR,
   since they change upstream logic, not just layout.

## Build order (each step is usable alone)

1. Split "+" with the `newTabPrimaryAction` setting, double-click on empty strip.
2. "Ask Claude: ‹text›" in the omnibox (**built 2026-12-13**: `src/renderer/src/fleet/new-tab/ask-agent-rows.tsx`,
   plus a wider menu, a bigger search box and taller rows), and Enter = primary action (not built).
3. Recent setups (saved).
4. Pins in Customize.
5. `tab.openNewTabMenu` shortcut, "Set as default" in the setup card.
