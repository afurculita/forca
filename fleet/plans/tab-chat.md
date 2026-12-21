# Plan: every tab can talk — a floating chat over pages, terminals, files and changes

Note 2026-12-21: `rooms-simplify.md` replaces parts of this plan. Where they disagree, that plan wins.

Status: approved 2026-12-16; steps 1 and 2 being built (branch `fleet/tab-chat`). Mockups: `fleet/plans/tab-chat-mockups/index.html`.

Today only the chat is "smart". A page, a terminal, a file or a diff is just a tab next to it.
This plan makes each of them a first-class part of a room: you can talk about the tab you are
looking at, from a chat window that floats over it. In a terminal you can also type plain
English instead of a command.

## Decisions

User, 2026-12-16:

- **Page chat starts quick, agent on demand.** The floating chat first gives fast answers from
  the tab's content (Haiku). A button, "Let it act", turns the talk into a full agent chat that
  can click, type and run things.
- **Same chat, two looks.** A room has one chat. It can sit on the left (today's room), or fold
  into a floating window over the tab on the right. Unfold puts it back on the left. There is no
  separate chat per tab.
- **Terminal English, both by size.** A short ask ("find the 5 biggest files here") gives one
  suggested command. A bigger task ("set up the database and run the migrations") is handed to
  an agent that works in that terminal, inside the room.
- **First version covers all four tab kinds:** web pages, terminals, files, changes (diffs).

My picks, open to change:

- **Quick answers in a room that already has an agent.** The floating window has a small
  `Quick | Agent` switch. With no agent yet, it starts on Quick. In a room with an agent, it
  starts on Agent. A quick question never goes into the agent's history, so it stays cheap.
- **"Let it act" carries the quick talk over.** The new agent chat's first message holds the
  quick questions and answers so far, plus the tab's context.
- **Risky terminal commands need a second Enter.** `rm -rf`, `git push --force`, `sudo`,
  `DROP TABLE`, `curl … | sh` and similar.
- **The agent asks before each command in your terminal.** A bar over the terminal shows the
  command with Run / Skip / "Allow the rest of this task". main refuses the agent's send until
  you answer, like "Take the wheel" does for pages (`agent-wheel-hold.ts`).

## Words

- **Floating chat**: the room's chat, folded into a small window over the right side.
- **Quick answer**: a one-off reply from a fast model about the tab. No agent, no tools.
- **Tab context**: what we send about a tab: its kind, title, address or path, the selected text,
  and a capped slice of its content.
- **English line**: typing plain English at a terminal prompt.

## What already exists (verified 2026-12-16)

- **Rooms and owners.** `fleet/chat-rooms/chat-room-model.ts`, store `chat-room-store.ts`.
  A tab's owner chat: `useChatTabOwners.link(worktreeId, tabId, chat, by)` in
  `tab-owner-store.ts:51`. Open a chat as a room: `openChatAsRoom` (`chat-room-actions.ts:248`).
- **Start and talk to an agent.** `launchAgentInNewTabWithOutcome`
  (`lib/agent-session/launch/new-tab/launch-agent-in-new-tab.ts:47`) and `sendMessageToAgent`
  (`lib/agent-session/messaging/agent-message-send.ts:11`). Quick chat uses both
  (`fleet/chat-rooms/quick-chat/quick-chat-launch.ts:207`).
- **One-shot model call.** `runGenerationRequest` (`src/main/text-generation/agent-generation-request.ts:46`).
  The pattern to copy is `summarizeSubagent` (`src/main/fleet/subagent-summary/subagent-summary-run.ts:33`)
  and its RPC `fleetSubagentSummary.summarize`, called from the renderer with `callRuntimeRpc`.
- **Page content.** URL and title are in `browserPagesByWorkspace`. main has `browser.snapshot`,
  `browser.eval` and `browser.screenshot` (`src/main/runtime/rpc/methods/browser/browser-core.ts`).
  The renderer can grab a picture with `window.api.browser.captureCleanPage`. The annotate flow
  (`browser-pane/annotate/delivery/use-browser-page-annotation-send.ts`) already sends picked
  elements to an agent.
- **Terminal content.** `readTerminalContextText` (`lib/agent-session/context/terminal-context-text.ts:6`)
  gives the last 800 rows. `window.api.pty.getCwd(id)` gives the folder. `window.api.pty.write`
  writes to the shell. Our zsh, bash and PowerShell start-up scripts print prompt marks (OSC 133
  A/B/C/D), so we know where the typed line starts and when a command ends.
- **Places to draw over a tab.** Over a page: `browser-page-viewport-overlays.tsx:141` (where
  `AgentDrivePageOverlay` sits). Over a room's right side: `ChatRoomCoverLayer.tsx`. Terminal
  header: `TerminalPaneHeaderOverlay.tsx`.
- **Missing.** No floating or draggable window anywhere in fleet code. No way to show a chat
  outside its own pane. No AI in terminals.

## Design

### 1. Floating chat (all tab kinds)

- A **✦ Ask** button sits in the pane's tab strip, next to the room buttons. It shows only when
  the pane's active tab is a page, a terminal, a file or a diff. One place covers all four kinds.
  ⌥Space opens and closes it too (user, 2026-12-16).
- The window floats in the bottom-right corner of the right side. You can drag it and resize it.
  The room remembers where it was. Esc hides it. It never covers the tab strip.
- Above the input box, a **context chip** shows what the chat sees: `🌐 vercel.com/dashboard`,
  `▸ zsh · ~/app`, `📄 src/app.ts · lines 12–40`, `± 3 files changed`. Click × on the chip to ask
  without it. Selected text adds a second chip ("Selection · 14 lines").
- **Quick mode.** Each question is sent with the tab context to a fast model (Haiku by default,
  set in Settings). The answer shows in the window. The window keeps the last few turns, so you
  can ask follow-ups. Nothing runs, nothing is clicked.
- **Let it act.** Starts a full agent chat (the default agent from Settings), makes the tab
  belong to it, and turns the tab's group into a room. The window stays floating, now showing the
  real chat. The agent can then drive the page (`orca browser`), edit the file, or run commands.
- **Unfold** (⇱ in the window's corner) puts the chat back on the left side of the room. **Fold**
  (a ⇲ button on the room's chat pane) does the reverse.

### 2. What each tab kind sends

| Tab      | Always                                                                    | When you select something   | Agent mode adds                          |
| -------- | ------------------------------------------------------------------------- | --------------------------- | ---------------------------------------- |
| Page     | URL, title, page text (cap 30k chars, from `browser.eval` of `innerText`) | selected text               | page id so it can drive it; a screenshot |
| Terminal | folder, shell, last 200 lines, last command and its exit code             | selected lines              | terminal id so it can run commands there |
| File     | path, language, the file (cap 30k chars)                                  | selected lines with numbers | path to edit                             |
| Changes  | the diff (cap 30k chars), file list                                       | selected hunk               | —                                        |

All context building is pure functions with tests (`fleet/tab-chat/tab-context-*.ts`).

### 3. English line in terminals

- Works only at a shell prompt: after mark A (or B), before mark C, and not in a full-screen program
  (vim, less, an agent CLI).
- On Enter, Forca reads the typed line from the screen and checks it:
  1. Starts with `#`: always English (the shell would ignore it anyway).
  2. First word is a known command, alias, builtin or function, or the line has `| > < $ = --`
     or a path: it is a command. Enter goes to the shell as normal.
  3. Otherwise, if it has 3 or more words and reads like a sentence: English.
     A small `✦ English` mark at the end of the line shows the guess while you type, so you know
     before you press Enter. ⌥Enter always sends the line to the shell as typed.
- For English, Forca eats the Enter, clears the shell line, and shows a card just above the
  prompt: "✦ thinking…". The fast model gets the line plus the terminal context and answers
  one of two shapes:
  - **One command.** Forca types it into the shell line (not run) and the card explains it in one
    line. Enter runs it. Esc clears it. If it is risky, the card turns amber and the first Enter
    only says "Enter again to run".
  - **A bigger task.** The card says "This needs several steps" and offers **Hand to agent**.
- **Hand to agent** sends the request and terminal context to the room's agent (it starts one if
  the room has none) and folds the chat over the terminal. The agent runs its commands in this
  terminal through `orca terminal send`. Before each one, a bar over the terminal shows the
  command with **Run**, **Skip**, and **Allow the rest of this task**. main holds the send until
  you answer.

## Steps

Built so far (2026-12-16, branch `fleet/tab-chat`): steps 1 and 2. Code in
`src/renderer/src/fleet/tab-chat/`, `src/main/fleet/tab-chat/`, `src/shared/fleet/tab-chat/`.
The window belongs to a pane and talks about the tab active in it; each tab keeps its own short
thread until the app quits. The header shows only "Quick" until step 3 adds the Agent side.
Test: `tests/e2e/fleet/tab-chat.spec.ts` (fake `claude`; terminal, page, ⌥Space, chip off).

Step 3 built 2026-12-16. A folded room drops its chat pane from the shown layout
(`useChatRoomShownLayout` seam) and the floating window's body carries that pane's CSS anchor, so
the real chat view draws inside the window unchanged. The window has Quick | Agent, ⇱ (back to the
left), and – (shrink to a pill; ⌥Space and ✦ Ask do the same). In a room's tab pane, the quick
window's Agent folds the room chat. "Let it act" (on a tab no chat owns) starts a chat through the
quick-chat launch, hands it the tab, makes it a room and folds it. Test:
`tests/e2e/fleet/tab-chat-room.spec.ts`. Not built: a fold button on the chat's own header.

Step 4 built 2026-12-16 (`english-line*.ts`, one seam in `terminal-pane-created-handler.ts`). zsh
and bash print only mark A (prompt start) and C, not B, so the typed text starts where the cursor
was on the first key after mark A, kept with an xterm marker. The handler is added after
`connectPanePty`, so it sees marks before upstream's handler, which hides them. The line check uses
shell syntax plus small English words; there is no PATH lookup. Dim or grey cells
(autosuggestions) and a right-side prompt are skipped. The card sits above the prompt, or under it
when the prompt is at the top. A task card offers "Just give me a command" until step 5 adds Hand
to agent. Main RPC `fleetTabChat.command` (Haiku, JSON reply). Test:
`tests/e2e/fleet/english-line.spec.ts`. Known gaps: no English line without shell integration
(ssh, other shells), and vi-mode shells may not clear the line with Ctrl+E Ctrl+U.

Step 5 built 2026-12-16. "Hand to agent" on the task card resolves the terminal's handle, calls
`fleetTabChat.guardTerminal` (main refuses when no Forca window can ask, so a server never runs
unasked), then sends the room's agent the task, the handle and the last terminal lines (a new room
chat via the Let it act path when the terminal has no owner). Main's hold is one seam at the top
of `sendTerminal` and `sendTerminalAgentPrompt` (`src/main/fleet/tab-chat/terminal-send-gate.ts`):
only CLI and Orca text sends wait, never typing; sends to one terminal are asked in order; the
answer comes from the first window that replies (`terminal-send-approval-windows.ts`). No answer in
5 minutes counts as Skip; the CLI now waits 6 minutes for `terminal.send`. Allow the rest lasts
until the next hand-off; a hand-off expires after 2 hours. The bar sits at the top of the pane
showing the terminal (`TerminalApprovalBar.tsx`). The hold is by terminal, not by caller: any CLI
send to that terminal asks while the hand-off lasts. The English line also keeps its own copy of
the keys typed, for when the shell's echo lags, and learns the prompt text for keys typed before
the prompt mark. Test: `tests/e2e/fleet/hand-to-agent.spec.ts` (the test plays the agent's CLI).

Step 6 built 2026-12-16. Settings → Chat UI → Tab chat (`fleet/tab-chat/settings/`): floating
chat on/off (off hides ✦ Ask, lets ⌥Space through and closes an open window; a folded room keeps
its window), quick model (now the agent picker, below), floating or docked, English in terminals on/off,
and the user's own risky words (one per line; a command holding one needs Enter twice). They live
in local storage with the HUD's layout and model. Tests: `tests/e2e/fleet/tab-chat-files.spec.ts`
(a file, a diff, the model reaching `claude`, turning the chat off and on) and a last step in
`english-line.spec.ts` (English off: Enter runs the line as typed).

Step 6, agent picker (2026-12-16). The Haiku/Sonnet/Opus pill became the chat page's own picker
(`TabChatModelPicker.tsx`: `AgentLaunchPickerDropdown` in its switcher look, fed by
`useHarnessSwitcherEntries`): search, agent rail, models, effort, Ultracode and Fast. The
composer pill and Settings' "Quick answers use" row both open it. One saved choice
`{ agent, model, effort, fast, ultracode }` lives in the prefs as `choice`; an old
`model: 'haiku' | 'sonnet' | 'opus'` moves over as Claude on that model
(`shared/fleet/tab-chat/tab-chat-choice.ts`). Quick answers send agent, model and effort;
main runs them through `runGenerationRequest` with the effort as `thinkingLevel` (dropped when
the model would refuse it). Fast and Ultracode do not apply to quick answers (text generation
has no switch for them); the picker says so. "Let it act" and "Hand to agent" start the
picked agent with all of it, through `agentPickerLaunchInputs` as a new chat from the picker
does. The English line stays on Claude Haiku. Tests: `tab-chat-choice.test.ts`,
`tab-chat-store.test.ts`, and the picker steps in `tab-chat.spec.ts` (Opus at High, then Codex
from the rail) and `tab-chat-files.spec.ts` (Settings, Sonnet at Medium, kept after a reload).

1. **Tab context.** Readers for page, terminal, file and diff, with caps and tests.
2. **Quick answers.** A main RPC `fleetTabChat.ask` (copy of the subagent-summary pattern, one lane
   per tab, cancel on a new question). The floating window with Quick mode, the ✦ Ask buttons,
   the shortcut, the context chips. Works on all four tab kinds.
3. **Fold and unfold.** Show the room's real chat inside the floating window. This is the hardest
   part: the chat view is mounted by `StructuredAgentSessionPaneOverlayLayer`, positioned over its
   pane. The plan is to give it the floating window's box instead of the pane's box. "Let it act"
   lands here too.
4. **English line.** The line check (pure, tested), the Enter catch, the suggestion card, the
   risky-command second Enter, the `✦ English` mark, ⌥Enter.
5. **Hand to agent.** Start or reuse the room's agent with the terminal context, the approval bar,
   main's hold on agent sends to that terminal.
6. **Settings and checks.** Settings → Chat UI: floating chat on/off, quick model, English line
   on/off, risky list. e2e tests in the real app for each tab kind, screenshots.

## Not in this plan

- Voice input.
- A quick answer that streams word by word. v1 shows the whole answer when it is ready.
  `runGenerationRequest` runs the Claude CLI, so a reply takes a few seconds.
- Auto-running commands with no question asked.

## Risks

- **Showing the chat outside its pane (step 3).** If moving the chat view into the window proves
  fragile, the fallback is: the floating window holds its own composer and a short live transcript,
  while the full chat stays mounted (hidden) on the left.
- **Guessing English wrong.** A command that looks like English (`make install the thing`) gets
  caught. The mark before Enter, `#`, and ⌥Enter keep this cheap to fix. We log misses in dev.
- **Page text from sites that block scripts or use canvas.** Fall back to the snapshot tree, then
  to a screenshot in agent mode.
