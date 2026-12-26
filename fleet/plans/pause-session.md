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
permission callback (`canUseTool`) or a PreToolUse hook that Forca already answers in main; it
waits until Resume. Subagent tool calls go through the same gate. Codex needs its own gate
(phase 1 finds where). A turn with no tool calls simply finishes its reply. Hold costs nothing,
breaks nothing and works on every platform.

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

## Where it runs

- **Remote hosts:** new runtime methods `agentSession.pause` and `agentSession.resume`, next to
  `agentSession.cancel` in `src/main/runtime/rpc/methods/structured-sessions/`. The host freezes
  its own processes. The renderer and mobile call them the same way for local and remote chats.
- **Mobile:** the same two methods; a Pause/Resume button in the mobile chat.
- **Windows:** Hold works from the start. No freeze exists yet: phase 5 adds `NtSuspendProcess`
  on the chat's job object. Until then Windows shows Hold only.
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
2. **Hold and freeze core.** The hold gate for Claude and Codex chats; freeze and thaw a chat's
   whole tree in daemon and main; paused state kept in the daemon; watchdogs skip paused
   sessions; close and stop resume first.
3. **Runtime methods and UI.** `agentSession.pause` / `agentSession.resume` (remote too), Pause
   button, paused bar, sidebar mark, Resume and send, mobile button.
4. **Workers.** Pause and resume follow the chat's workers and their terminals.
5. **Windows.** Freeze through the chat's job object; show the button on Windows.

## Not now

- Pausing on a schedule or automatically when load is high (a follow-up once pause exists).
- Pausing a plain terminal that is not a chat.
