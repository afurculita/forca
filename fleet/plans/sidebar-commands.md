# Quick commands in the left sidebar

Decided 2026-12-16: variants C + D from the mockups (run bar with a sheet, plus a runs board).

## What it does

- The tab bar's split "▶ Build ⌄" button is gone. Quick commands live at the foot of the left
  sidebar, above the space dock.
- **Run bar (C).** A big button runs the last command used in this pane. It shows the last
  result: a spinner while running, ✓ passed, ✗ failed. The chevron slides up a sheet with every
  command, a search box, "This project" and "Everywhere" groups, ↑↓ and ↵ to run, ⌘E to edit,
  and "+ New". ⇧⌘R and the app menu open the sheet.
- **Run cards (D).** A shell command run from here gets a card while it runs or after it fails.
  - Running: a timer, the latest output line, "Open :port" when it printed a local address
    (opens a browser split), Restart, Stop (sends Ctrl+C).
  - Failed: the exit code, the last line, "Ask agent to fix" (sends the command, exit code and
    last 80 lines to the room's chat, or starts the room's agent), Run again, hide.
  - Passed and stopped runs leave no card; the run bar shows the result.
- Agent-prompt commands open a chat as before and get no card. The chat already shows in the
  sidebar.

## Run list and dev apps (2026-12-21)

The big cards took over the sidebar and could not be put away. They are now a compact list.

- One header line ("5 running · 1 failed") folds the whole list. Folded, it still shows the
  ports. The fold is saved (localStorage, every window).
- Each run is one line: spinner or ✗, name (click shows its terminal), ":port" (opens the page),
  time. Hover gives Restart and Stop, or Ask agent to fix, Run again and Hide for a failed run.
  The last output line is the row's tooltip. "Stop all" sits on the header.
- The list shows every run of the project, whichever chat or workspace started it.
- **Dev apps.** In the sheet, the pin on a command marks it as a dev app of this project
  (`dev-apps-store.ts`, saved per repo). "Start dev apps" (top of the sheet, and "Start n" on the
  list header) starts every marked app that is not running. Each gets its own terminal, shared
  with all rooms, so no single chat owns it.

## How runs are followed

- A run is keyed by its terminal tab and kept in memory for this window (`command-runs-store.ts`).
  It goes away when the tab closes.
- The end comes from the shell's OSC 133;D (exit code). The finished event now carries the tab id.
- A command that ends before its terminal view starts listening loses that fact upstream. The fact
  router hands it to `unconsumed-command-finished.ts` first, so instant commands still end.
  The end can also come before the store links the new pty to its tab. Then it waits (up to 15
  seconds) until the link lands (`command-runs-store.ts`).
- Output is read from the live terminal once a second (`use-command-run-output.ts`). A terminal
  that is not on screen keeps the last line it had.

## Not done yet

- Runs started from elsewhere (the ⋯ pane menu, Cmd+J) get no card.
- With the left sidebar closed, ⇧⌘R does nothing: the sheet lives in the sidebar.
- "Run in a split" from the sheet.
