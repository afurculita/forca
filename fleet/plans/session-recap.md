# Plan: session recap (what a chat did, at a glance)

Status: A and B built on 2026-12-14 (`9e9c309db`); C, D and E built the same day. Mockups: `fleet/plans/session-recap-mockups/index.html`.
C, D and E: see "Built after A and B" at the end.

## The goal in one sentence

Open a chat or hover it in the sidebar, and in two seconds you know what it changed, what it did,
what it is doing now, and whether it needs you, including the work of its subagents.

## The test that says we are done

1. Start a Claude chat that edits 3 files and starts 2 subagents.
2. While it runs, the strip under the chat's header shows the tool running now, "3 files +x −y"
   and "2 subagents · 1 running". No model is involved yet.
3. When the turn ends, the strip's open view shows a headline and a "Done" list written by Haiku.
   Each file has a dot in the color of the agent that changed it.
4. Hover the chat's row in the sidebar. A card shows the same headline, "Done" list, file count and
   subagent count, plus the live "now" line.
5. Pick "Sonnet" or "Off" in the strip's footer. The next summary uses it (or none is written).

## Two layers

- **Facts** (no model, instant, free): files changed with +/− lines and who changed each, the
  subagents with their state and job, the tool running now, and the chat's state.
- **Summary** (a fast model, Haiku by default): `headline`, `done[]`, `now`, `needsYou`.

## What we build on (already in the code)

- `nativeChatTurnDiffs(messages, turnKeys, …)` (`src/shared/native-chat/tools/native-chat-turn-diffs.ts`)
  counts files and lines per turn. Passing one key for every message gives the whole chat.
- Every `NativeChatMessage` carries `agentId?` (none = the main agent). That attributes edits.
- The pane's controller (`useStructuredAgentSession`) exposes `messages`, `subagentRoster`
  (`NativeChatSubagentEntry`: `label`, `state`, `operation`, `lastMessage`), `isWorking` and
  `turnActivity` (the "now" text the chat already shows).
- The sidebar has `agentStatusByPaneKey` (`AgentStatusEntry`: `state` working/blocked/waiting/done,
  `toolName`, `prompt`, `lastAssistantMessage`) for every chat, open or not.
- `runGenerationRequest` runs one prompt with any agent and model. `summarizeFleetTask`
  (`src/main/fleet/trackers/summary/fleet-task-summary.ts`) is the template, called through a
  runtime RPC method so it works on remote hosts too.

## Design

### Data

`src/shared/fleet/session-recap/`:

- `SessionRecapFacts`: `files[{path, added, removed, deleted, agents[]}]`, `added`, `removed`,
  `agents[{id, label, state, job}]`, `now`, `working`, `at`.
- `SessionRecapSummary`: `headline`, `done[]`, `now`, `needsYou`, `model`, `at`, `cursor`
  (how many messages it has seen).
- `SessionRecapRecord`: `{ sessionId, facts, summary? }`.
- `SessionRecapConfig`: `{ model: 'haiku' | 'sonnet' | 'opus' | 'off' }`. Default `haiku`.

### The summary prompt stays small

The renderer turns messages into a short event log, never the whole transcript:
user prompts, tool name + file path per call, subagent jobs and results, the last reply (cut to
~600 characters). Each update sends the previous summary plus only the events after its `cursor`.
A long session costs the same per update as a short one (about 2–4k tokens in, 300 out with Haiku).
The model must answer with one JSON object. A strict parser drops anything else.

### When it updates

- Facts: recomputed live in the strip; saved to the host (debounced, 3 s) so the sidebar peek
  can show them for chats whose pane is not mounted.
- Summary: when a turn ends (`isWorking` goes from true to false) and there are new events,
  or when the user clicks Refresh. Never while the model is off.

### Where it is stored

On the chat's host: `~/.orca/fleet-session-recaps/<sessionId>.json` (atomic writes).
Config: `~/.orca/fleet-session-recap.json`.

### Runtime methods (`fleetSessionRecap.*`)

`get(sessionId)`, `saveFacts(sessionId, facts)`, `summarize(sessionId, input)`, `config()`,
`setConfig(config)`. Summarize uses Claude with the chosen model (alias `haiku`, `sonnet`,
`opus`), its own lane, and the home folder as cwd, like the task summary.

### A. Strip (in the chat pane)

Mounted under the pane header in `NativeChatStructuredSession.tsx` (one seam line).
Closed: state dot, "now" line, files pill, subagents pill. Open: headline, "Needs you" box,
"Done" list, files list with agent dots (click opens the file), agents list, footer with the
model picker, "updated … ago", Refresh and Copy as Markdown.
Hidden when the chat has no messages yet.

### B. Peek (sidebar hover card)

A hover card on each chat row in the workspace card agent list (one seam in the row component).
It reads the saved record (`get`) when the card opens and mixes in the live `AgentStatusEntry`
for state and "now". Shows: title, state, headline, "Needs you", files pill, subagents pill,
"Done" list (first 4), "updated … ago". No record yet → only the live line and "No recap yet".

## Build order (each step works on its own)

1. Shared: types, facts builder, event log, prompt + parser, with unit tests.
2. Host: store, summarize, runtime methods, registry seam.
3. Renderer: client, `useSessionRecap` hook, strip, seam in the chat pane, fixture.
4. Renderer: peek hover card, seam in the sidebar row, fixture.
5. i18n keys, SEAMS rows, checks, commit.

## Limits we accept for now

- Facts cover the messages the pane has loaded. A very long chat with old history not loaded
  counts only the loaded part (the strip says "loaded part" when history is partial).
- A chat whose pane was never opened since this ships has no saved record. Its peek shows only
  the live line.
- Summaries use Claude. A machine without the Claude CLI gets facts only and a clear message.

## Later

C (recap panel with tree and timeline), D ("while you were away"), E (all-sessions table),
a "same model as the chat" choice, and moving fact-building to the host so every chat has a
recap without being opened.

## Built after A and B (2026-12-14)

- **C. Recap panel.** "Open full recap" in the strip's footer opens a panel from the right with
  four tabs: Summary; Agents (the main agent and its subagents as a tree, each with state, job,
  file count and result; a subagent hangs under the subagent that started it, from
  `parentAgentId`); Files (grouped by folder or by agent); Timeline (your prompts, newest first,
  each with its tool calls, subagent starts and the agent's last reply, with times; no model).
- **D. "While you were away".** Each chat remembers, in local storage, the newest message you saw
  and when. Coming back after the chosen minutes (5 by default; 15, 30 or never, picked on the
  card) with new messages shows a card under the strip: time away, prompts sent, files and
  subagents of the new part only, and a short Haiku catch-up (`fleetSessionRecap.catchUp`, not
  saved). "Show these changes" opens the panel's Files tab.
- **E. All chats at a glance.** A sidebar options menu item opens a dialog with every chat: needs
  you first, then running, then stopped, newest first. Each row shows the question, the "now"
  line or the last headline, plus file and subagent counts. Click to open the chat.

## Moved to the bottom, recaps in the chat (2026-12-15)

- The recap bar sits at the bottom of a chat, first in the dock above the composer. Opening it shows
  the summary above the line, so the line stays next to the composer. Its panel button opens the
  full recap: Summary, Agents, Files and Timeline (the worklog).
- Coming back after the away time, with work done since: the host writes a "since you left" recap
  into the chat as a row (`presentation: 'fleet-session-recap'`), so every return keeps its recap in
  the history. Summaries off or failed: the row carries the facts only. The row's "Open full recap"
  and "Show changes" open the same panel. The away time setting moved to the recap footer.
- Claude chats no longer send `/recap` on return (founder's choice, 2026-12-16): Forca's own recap
  row is enough. Typing `/recap` in a Claude chat still asks Claude.
- **Written like Claude Code's own recap** (founder's choice, 2026-12-16). In a Claude chat every
  recap (the bar after each turn, the "since you left" row, Recap now) is a `side_question` asked
  inside the running chat: the chat's own model reads the whole conversation from its warm prompt
  cache, runs no tools, and nothing is added to the chat. The wording comes from Claude Code's
  recap prompt ("under 40 words, 1-2 plain sentences, lead with the overall goal and current task,
  then the one next action"). Like Claude Code, it is skipped when the chat's prompt cache has
  gone cold (the adapter's `promptCacheClock`) or Claude is not running: the bar keeps its last
  summary and says why, and a "since you left" row reuses a summary written after you left, or
  shows the facts only. Other agents keep the Haiku recap built from the chat's events.
  `src/main/fleet/session-recap/session-recap-route.ts`, `claude-side-question.ts`.

## Ideas from upstream PRs (2026-12-15)

Three ideas from open upstream PRs, built the Forca way.

- **A recap is no news** (from #22629, which hides Codex's background recap from alerts). A turn
  whose prompt is only `/recap` ends quiet: no desktop alert, no phone push, no unread dot. A
  recap you ask for is not news about the work. `src/main/fleet/session-recap/recap-turn-quiet.ts`, hooked into
  `withHostTurnEnd`.
- **Recap now** (from #44213, an Orca-owned `/recap` for OpenCode). The bar has a Recap now button,
  and the full recap has a Recap now link. Both write a recap row into the chat that covers the
  messages since the newest recap row (the whole chat when there is none). Its title reads
  "Recap · since <time>". In chats whose agent has no `/recap` (Codex, OpenCode and others),
  typing `/recap` does the same and never reaches the agent. Claude keeps its own `/recap`.
- **Ask the agent what it remembers** (from #65958, a read-only Codex fork that answers inside the
  compaction row). The full recap has an "Ask <agent> what it remembers" link. It opens Orca's side
  chat (the one `/btw` opens), which copies this chat and asks the agent for a recap there. This
  chat stays as it is. The link's tooltip says it uses one turn of the agent. Only chats Orca can
  copy show it.
