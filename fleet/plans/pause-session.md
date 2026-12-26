# Pause a chat session

A chat can be paused and resumed later. Nothing is stopped or lost. Pause has two levels
(decided 2026-12-26, FOR-560):

1. **Hold** (first click). Running commands finish, but the agent starts nothing new: its next
   tool call waits until Resume.
2. **Freeze** (second click, or "Freeze now" in the hold bar). Everything stops at once: the
   agent, its subagents, the commands it runs, its background shells, and (by default) the Orca
   workers it started.

Resume picks up where it was, from either level.

## Why

Reasons to pause without stopping: the Mac is overloaded (load near 900 during syncs), a big
build needs the CPU, the user wants to read what the agent did before it goes on, the usage
limit is close, or the laptop is on battery. Today the only choice is Stop, which throws away the
running turn and kills its commands.

## How it works

**Hold.** The agent's next tool call is held before it runs. For Claude chats this is the
PreToolUse callback Forca already passes in every mode; it waits until Resume. Subagent tool
calls go through the same gate. Codex in Full access has no gate before a tool, so a Codex hold
waits for the next turn instead (see Spike findings). A turn with no tool calls simply finishes
its reply. Hold costs nothing, breaks nothing and works on every platform.

**Freeze.** Freeze sends SIGSTOP to every process of the chat, and Resume sends
SIGCONT. A frozen process uses no CPU and does nothing until resumed. This is the only way to
really pause running commands and subagents. (Claude Code subagents run inside the agent
process, so freezing the agent freezes them.)

- **Finding the processes.** A chat's agent is a piped child, not a terminal
  (`claude-agent-sdk-process-spawn.ts`, `provider-process-spawn.ts`). It runs in its own session
  through the native launcher (`native/provider-exec`). Tools may `setsid` away from its group,
  so pause uses the same whole-tree scan that teardown uses (`provider-exec.c` tree scan,
  `provider-group-orphan-guard.ts`), not one `killpg`.
- **Order.** Stop the agent first, so it cannot see its children stop and react; then the rest.
  Resume the children first, then the agent.
- **Who does it.** Whoever owns the agent: the terminal daemon when the agent is relayed, main
  when it was spawned directly. The daemon keeps the paused state, so a Forca restart does not
  lose it.
- **Forca's own watchdogs** must treat a paused session as quiet on purpose: no stall warning,
  no restart, no "agent stopped answering".
- **Closing or stopping** a paused chat resumes it first, then stops it as today.

## What the user sees

- A **Pause** button next to Stop in the chat composer, and in the chat row menu in the
  sidebar. Shortcut: none at first. First click holds; while held the button reads **Freeze**.
- While held: a quiet bar above the message box, `Paused · 2 commands finishing · Freeze now ·
  Resume`, then `Paused 12 min · Resume` once nothing runs.
- While frozen: `Frozen 12 min · Resume`.
- A pause mark on the chat's sidebar row and in the Work section, for both levels.
- Typing while paused is allowed. The send button reads **Resume and send**.
- A paused chat that has workers shows `Paused with 3 workers`.

## Known side effects of Freeze (shown once, in the Freeze tooltip; Hold has none)

- A command with a time limit may report "timed out" right after resume, because its timer kept
  counting while frozen. The agent usually runs it again.
- Network links can drop while frozen (the model reply stream, SSH, database connections). The
  agent's own retry usually handles the reply stream; phase 1 checks this.
- A dev server the chat started stops answering while paused.

## Spike findings (FOR-555, 2026-12-26)

Tested on a plain `claude -p` 2.1.352 outside Forca (sonnet, Full access), frozen with
SIGSTOP on the whole tree for 3 and 10 minutes. Scripts and logs: `~/.cache/forca-pause-spike/`.

**Freeze works for Claude. Go.**

- Every process in the tree stopped (`T`): the agent, its shell, the running command, its MCP
  server child.
- Frozen mid-reply: on resume the agent dropped the stalled reply stream and asked again at once
  (`status: requesting`). No error showed and the answer came out whole. The cost is the tokens
  of the dropped part, which are paid twice.
- Frozen mid-command (a 60 s loop with a 120 s Bash limit): on resume the limit fired at once.
  Claude Code did **not** kill the command. It moved it to the background, told the model "did
  not complete within its 120s timeout", and the command then finished normally. The agent got
  a background-done notice and corrected itself. Same result at 3 and 10 minutes.

**Hold works for Claude. Go.**

- A PreToolUse hook held a **subagent's** Bash call for 150 s; the call then ran normally. The
  hook input names the subagent (`agent_id`, `agent_type`), so subagents need no extra gate.
- The gate goes in Forca's own PreToolUse callback, `denyHook` in
  `src/main/fleet/agent-rules/claude-agent-rules.ts`. It is added in every mode, Full access
  included. Kept agents in the daemon reach it through `hook_callback`
  (`relay/claude-kept-agent-responder.ts`).
- The matcher must set an explicit long `timeout` (e.g. 24 h). A hook that times out counts as
  a failure, and by default a failure lets the tool run.

**Codex is weaker.**

- In Full access Codex sends no per-command approval (`approvalPolicy: 'never'`), so there is
  no gate before a tool runs. Hold for Codex = the running turn goes on, the next turn waits
  (`admitCodexTurnPermission` in `turns/codex-structured-turn-permission.ts`). The bar says
  `Pauses after this turn`.
- One Codex app-server serves every chat that shares its launch key. Freezing it would freeze
  those chats too, and its hang watch (`CODEX_SHARED_SERVER_HUNG_MS`, 120 s) would kill the
  server. Freeze for Codex is offered only when the chat is alone on its server; otherwise the
  Freeze button is off with that reason. The hang watch must skip frozen time.

**Forca timers a pause must respect** (none were tested live; phase 2 checks them in the app):

- Native chat idle stop (`structured-agent-session-idle-sweep.ts`, 30 min default) would stop a
  chat frozen while idle. Skip paused chats.
- Daemon relay idle stop and the 24 h detached cap (`provider-relay-idle-stop.ts`,
  `provider-relay-detached-cap.ts`). Carry a `paused` flag in `ProviderRelayDetachPolicy`, which
  is sent on every attach, so it survives a main restart.
- Teardown (`provider-process-teardown.ts`) never sends SIGCONT. A frozen tree still dies to
  SIGKILL, but the graceful steps are wasted. Close and Stop send SIGCONT first. Freeze must
  never stop the reap watcher (`direct-provider-group-reap.ts`).
- Control requests to a frozen agent time out after 30 s. They fail, nothing is killed.

## Where it runs

- **Remote hosts:** new runtime methods `agentSession.pause` and `agentSession.resume`, next to
  `agentSession.cancel` in `src/main/runtime/rpc/methods/structured-sessions/`. The host freezes
  its own processes. The renderer and mobile call them the same way for local and remote chats.
- **Mobile:** the same two methods; a Pause/Resume button in the mobile chat.
- **Windows:** Hold works from the start. Freeze (phase 5) calls `NtSuspendProcess` on each process
  of the chat's tree, through a short PowerShell step, since Windows has no SIGSTOP. Upstream has
  no chat view on Windows hosts yet, so today this only matters once chats come to Windows; a
  Windows user's chats on a Mac or Linux host freeze on that host.
- **Folder workspaces:** nothing git-specific; works the same.

## Workers

Hold and Freeze both follow the chat's Orca workers: rows in `dispatch_contexts` whose creator is this
chat, followed down nested dispatches, plus their `worker_bound_terminals`. A worker that runs
in a terminal is frozen with `signalPosixPtyProcessGroups` (it already orders SIGSTOP for a
shell and its jobs). Resume thaws them all. A worker can still be resumed on its own.

## Phases

1. **Spike.** Freeze and thaw a real agent mid-turn and mid-command, for 1 and 10 minutes.
   Record what breaks: the reply stream, Bash time limits, Forca watchdogs, background shells.
   Find the hold gate for Claude and Codex chats. Go or no-go for each level.
2. **Hold and freeze core.** Done 2026-12-27 (b29b29ea7e). Hold gate in the Claude rules hook
   (24 h timeout) and before a Codex turn; freeze and thaw of the agent's tree in main (the
   launcher and its watcher keep running); state in `~/.orca/fleet-session-pause.json` instead of
   the daemon; the idle sweep skips paused chats; close thaws first. Runtime methods
   `fleetSessionPause.get` / `.pause` / `.resume` came here so the phase could be tested on a real
   chat. Tested live on a real Claude chat: freeze stopped its loop for 60 s and resume went on;
   hold let the running loop finish and kept the next command waiting until resume; closing a
   frozen chat thawed and shut it down cleanly. Not tested: Codex, the idle sweep, a Forca restart
   while frozen, the daemon's own idle stop for detached agents.
3. **UI.** Done 2026-12-27. Built: the Pause button beside Stop (Pause, then Freeze, then
   Resume), the paused bar under the recap strip (`Paused 4 min`, `Frozen 12 min`, the reason when
   Freeze is refused, Freeze now, Resume), a pause mark on the sidebar row, and a sent message
   resumes the chat (commands like `/model` do not). Code in `src/renderer/src/fleet/session-pause/`.
   Changed from the design: the send button keeps its Send label (Resume's tooltip says a message
   resumes); the bar shows no count of running commands (the host does not report one yet).
   Left for follow-ups: the mobile button, Pause in the sidebar row menu, the mark in the Work
   section, and the sidebar mark for chats whose pane was never opened since launch.
4. **Workers.** Done 2026-12-27 (41126155a3). Pause and resume follow the chat's workers
   (`session-pause-workers.ts` walks live dispatches down 6 levels, plus their bound terminals).
   A worker chat paused with its parent shows "Paused with the chat that started it", and can
   still be resumed on its own. Worker terminals are frozen only on Freeze, through
   `signalPosixPtyProcessGroups`. The bar says "Frozen with 1 worker". Tested live with a real
   Claude chat and one Haiku worker: freeze stopped the worker's loop, resume restarted it, hold
   covered the worker too. Not tested: workers in a terminal (TUI) agent.
5. **Windows.** Done 2026-12-27. No job object needed: `windows-process-suspend.ts` suspends
   each process of the tree with `NtSuspendProcess` (a PowerShell `Add-Type` step, run hidden),
   parents first, and resumes the same processes children first. Only processes this pause
   suspended are resumed, because a Windows resume undoes one suspend. If nothing could be
   suspended (a locked-down PowerShell, say), the chat stays on Hold and the bar says "Freeze did
   not work here, so it only holds", instead of claiming it froze. Worker terminals freeze the
   same way. Not run on Windows: this Parallels edition has no `prlctl exec`.

## Not now

- Pausing on a schedule or automatically when load is high (a follow-up once pause exists).
- Pausing a plain terminal that is not a chat.
