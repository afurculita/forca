# Plan: the Start box becomes a command box (palette C+)

Status: all six steps built (FOR-411 to FOR-416); the command box is on by default. "Solved before" shows memory lines only, not past rooms yet. Builds on `fleet/plans/start-box-results.md`
(goal "Start box: own results list and agent chip", FOR-404 to FOR-409).

Mockups: `fleet/plans/palette-mockups/c-plus.html` is the chosen design.
`fleet/plans/palette-mockups/index.html` holds the four first variants (A to D, made with Fable).
The user liked Crest's palette, then chose C (sigils, no pill row) with the full chat input in it.

## Goal

One box for everything. You type in the ⌘T Start box in the sidebar. A short word jumps to things.
A sentence becomes a message to an agent. One character at the start picks a special job. The box
is the real chat input, so everything the chat input can do works here too.

## What the user sees

### The box

- It's the Start box (⌘T), at the top of the sidebar. There's no pill row under it.
- It's the chat input: @ pills, pasted screenshots, attached files, skills, the agent's own `/`
  commands, voice, multi-line text, and grey suggestions that Tab accepts.
- A toolbar sits under the text: agent and effort (`✳ Claude · high ⌄`), Plan, `⎇ Main` or
  `⎇ Own` (main checkout or own worktree), attach, screenshot, mic. The agent chip is the same
  one as FOR-408: it shows and sets the Settings default agent.
- One muted line under the box lists the sigils. The one in use lights up.
- An empty box shows the sidebar tree, never a list of open pages.

### Sigils

The sigils use the chat's own meanings, so the box and the chat feel the same.

| Typed at the start | What it does                                                                     |
| ------------------ | -------------------------------------------------------------------------------- |
| `/`                | Forca commands, then the agent's `/` commands, then skills                       |
| `@` (anywhere)     | Mention a file, open page, terminal, room or chat, or task. It becomes a pill    |
| `#`                | Tasks. Enter opens one. "Start Claude on FOR-…" starts a room linked to the task |
| `!`                | Run the rest as a shell command in a new terminal under the room                 |
| `=`                | Calculate. Units work too (`3 km in mi`)                                         |
| `g `, `gh `, …     | Web keyword and a space: search that site                                        |

Web keywords by default: `g` Google, `gh` GitHub, `yt` YouTube (opens in the video panel), `w`
Wikipedia (opens in reading mode), `npm`, `mdn`. Settings gets a "Search shortcuts" list to add,
edit and hide them. A space can add its own.

### Plain text

- **A short word** shows matches: rooms, open pages, files, terminals, commands, tasks. The last
  row is "Ask ‹agent›: ‹text›". Open pages show when the text matches them.
- **A sentence** (ends in `?`, starts with a verb like why, how, fix, add, or has four or more
  words, or has a pill or a second line) is a message. The rows are:
  1. "Ask ‹agent›": a new room. Always first, so Enter never puts a message into a chat that
     already exists (that chat may be busy).
  2. "Send to ‹chat›", only when a chat is @-mentioned, and only when picked
  3. "Ask in this room", only for a page, file or terminal with no chat yet (a new chat)
  4. "Solved before": matching memory lessons and past rooms, when it's a question
- **Enter never does nothing.** Starting a chat fast is the box's first job. Enter on a message
  starts a new chat with the default agent at once, even when the list is not ready: agents still
  loading, no row selected yet, or a launch still pending. Only arrowing to another row first
  makes Enter run that row. A short word waits about half a second for its match, then starts a
  chat too. A second Enter on the same text makes no second chat.

### Room context

A message attaches this room's last terminal output by default. It shows as a pill in the box,
with a × to remove it. Without a running terminal there's no pill.

### Keys

| Key | What it does                                                                                                          |
| --- | --------------------------------------------------------------------------------------------------------------------- |
| ⏎   | Does the selected row (the top row unless you moved with ↑↓)                                                          |
| ⌥⏎  | New room, as today                                                                                                    |
| ⌘⏎  | Always sends the text as a message, even when it looks like a search                                                  |
| ⇧⏎  | On a row that opens something: open it in the background, focus stays in the box. While writing a message: a new line |
| ⇥   | Accepts the grey suggestion, or turns the selected @ or / item into a pill                                            |
| ⌫   | At the start of the text, removes the last pill                                                                       |
| Esc | Clears the box. Esc on the empty box returns focus to where you were                                                  |
| ⌘J  | In the box: pops the same box out wide over the page, with its text and pills                                         |
| ⌘T  | In the wide box: back to the sidebar                                                                                  |

### ⌘J, the wide box

⌘J in the box pops it out as a wide glass panel over the main pane. Same text, same pills, same
rows, more room. It's for long messages with many pills, and for reading results with long names.
⌘T or Esc puts it back in the sidebar. ⌘J anywhere else still opens the upstream ⌘J palette for
now (see open questions).

## How to build it

- New code lives in `src/renderer/src/fleet/command-box/`.
- **The input is the chat's own.** `AgentLaunchPromptComposer.tsx` already renders the full
  `NativeChatComposer` before any agent session exists, with a launch draft. The box uses it.
  Its @ and / menus (`composer/pickers/`) get extra sources from us, not a new editor.
- **One query parser**, pure code with tests: `command-box-query.ts` turns the text and pills into
  a mode (`jump`, `message`, `/`, `@`, `#`, `!`, `=`, `web`) and a cleaned query.
- **Sources** reuse what exists: the Start box results (`TabBarCreateEntry`) for files, pages,
  terminals and rooms; `cmd-j/quick-actions.ts` for commands; Forca Tasks for `#`; memory search
  for "Solved before".
- **The wide box** is the same React tree moved with a portal into an overlay. The state (text,
  pills, selection) stays in the start-box store, so nothing is lost on the move.
- Upstream files touched get a row in `fleet/SEAMS.md`. The composer has its own rules in
  `src/renderer/src/components/native-chat/composer/AGENTS.md`: render the surroundings fixture
  before and after, at 320px and in both themes. The sidebar is about 300px wide, so the toolbar
  must fit at that width (the mockup does).

## Steps

1. **Query parser and web keywords.** `command-box-query.ts` with tests, the default web keywords,
   and the Settings "Search shortcuts" list. No UI change yet.
2. **Sigils in the Start box list.** Needs FOR-405 (results list in the sidebar). Wire the parser
   into the plain text field: `/ # ! = g␣` rows, the sigil line, short word vs sentence, and the
   keys above. Behind a flag `FORCA_COMMAND_BOX`.
3. **The chat input in the box.** Swap the plain field for `AgentLaunchPromptComposer`: @ pills,
   images, skills, `/` commands, voice, multi-line, toolbar. The ⇧⏎ rule.
4. **Send targets and room context.** "Send to ‹chat›", "Ask in this room", "Ask ‹agent›" in a new
   room, and the room's last terminal output as a removable pill.
5. **⌘J wide box.** The overlay, the portal move, ⌘T and Esc back.
6. **Extras.** Grey suggestions, "Solved before" from memory, units in `=`. Then e2e tests and the
   flag on.

## Decisions

From the user, 2026-12-18:

- Variant C+ over A, B and D: sigils, no pill row, and the full chat input.
- The sigils use the chat's meanings: `/` commands and skills (it replaces C's first `>`), `@`
  mentions anything (not only rooms).
- ⌘J in the box pops it out wide.
- A message attaches this room's last terminal output by default, with a × to remove it.
- ⇧Enter opens in the background; ⌥Enter stays "new room".
- Open pages show as results when the text matches; the empty box shows the tree.

## Open questions

1. **The upstream ⌘J palette.** It jumps to worktrees, sessions and tasks. Recommended: keep it
   as it is until the command box is on. Then decide whether ⌘J anywhere opens the wide box, with
   the worktree list as a source.
2. **Kind chips (FOR-407).** The C+ toolbar takes their place under the box. Recommended: show the
   kind icons only while the box is empty, at the right end of the toolbar.
