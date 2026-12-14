# Claude Code vs Forca: what Claude Code has that Forca lacks

Written 2026-12-13.

Tracked in Tasks (project `forca`): the goal **Claude Code ideas**, LOCAL-183 to LOCAL-219, label `claude-code`. Built items 1, 2, 3 and 7 are Done tasks (LOCAL-183 to LOCAL-186), with the two upstream PRs (LOCAL-187, LOCAL-188), real-app checks (LOCAL-189 to LOCAL-192) and follow-ups. Open gaps carry `tier-1` to `tier-3`. Four gaps a Codex task already covered got the `claude-code` label instead: LOCAL-139, 145, 149 and 158.

Compared:

- Claude Code as of 2026-12-13. Sources: the docs at code.claude.com, and changelog versions 2.1.333 to 2.1.346. Older changelog entries were only read where a doc page cites them.
- Forca main branch, commit `d4f7de62b` (2026-12-13).

Method:

- One research pass listed about 200 Claude Code features across the CLI, the desktop app's Code tab, the web app, the IDE extensions, Remote Control, Slack, GitHub and the SDK.
- A second pass checked 56 of those features against Forca's own GUI and marked each one Has, Partial or Missing, with a file path as proof.
- "Missing" means a code search came back empty. The search words are listed so the result can be checked again.
- These claims were checked again by hand:
  - MCP elicitation was declined automatically, because `onElicitation` was never set. Now fixed.
  - "Always allow" is rewritten to apply to the current session only.
  - There is no output-style code.
  - There is no chat export.
  - There is no per-hunk accept or reject.
  - The CLAUDE.md editor is absent.
  - `/goal` exists for Claude.

Path prefix: `F:` means the Forca repo root.

Effort to build natively in Forca: **S** is about a day, **M** about a week, **L** a major project.

---

## 1. The short version

- **The key fact:** Forca's native chat runs Claude through the official Agent SDK (`@anthropic-ai/claude-agent-sdk`). The SDK drives the user's own `claude` CLI in stream-json mode (F:`src/main/claude/claude-stream-json-connection.ts`). So most Claude Code behavior already passes through. Slash commands, skills, subagents, `/compact`, `/goal`, rewind and fork all work. A Forca terminal also runs the full Claude Code CLI. The gaps below are about **Forca's own GUI**: things Claude Code shows or manages natively that Forca does not.
- **Forca already matches Claude Code on most of the chat core:**
  - plan mode with an approval card
  - rewind with file restore
  - compact plus a context meter
  - the todo list
  - queue, interrupt and steer
  - resume, fork, rename and history search
  - the model, effort and fast-mode controls
  - slash command autocomplete
  - background tasks
  - worktrees
  - the built-in browser and computer use
  - image paste and @-mentions
  - usage and cost charts
  - dictation, push and desktop notifications
  - artifacts, Mermaid, and find in a chat
  - the folder trust prompt
  - Jupyter notebooks
  - an iOS and Android emulator pane
  - `.worktreeinclude`-style file copying, through `worktree.include` in `orca.yaml`
- **Forca is clearly ahead on:**
  - more than 30 agents in one GUI, and switching agents mid-chat
  - handing a chat to another agent
  - bots with memory, and group chats
  - Slack, Telegram, iMessage and Lark bridges
  - auto-continue after usage limits
  - chats that survive an app restart, through a relay
  - several Claude accounts with switching
  - a deeper browser
  - task trackers
  - its own mobile app and paired servers
- **Claude Code's real leads fall into five groups:**
  1. **Config you can see and edit:** hooks, CLAUDE.md and memory, permission rules that persist, settings scopes, sandbox, custom agents, plugins and marketplaces, and output styles.
  2. **Review loop:** a review card with "walk through" and "apply fixes", per-hunk accept or reject, and a PR monitor that fixes CI and merges by itself.
  3. **MCP completeness:** elicitation forms, scopes, a resource and prompt browser, and MCP tasks.
  4. **Self-checking UI work:** a preview pane set up by a config file, with auto-verify.
  5. **Anthropic cloud:** cloud sessions, teleport, Remote Control, routines, ultrareview, the Code Review app and Claude in Slack. These are hosted services, so most of them are out of scope (see section 4).

---

## 2. Build order

Ranked by user value against effort.

### Tier 1: high value, S to M

| #   | Gap                                                                                                    | Today in Forca                                                                                                                                                                                                                                                                                                         | Effort | How to build natively                                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **MCP elicitation form** — **fixed (`fix(fleet): Claude chats show MCP forms…`)**                      | Forca never set the SDK's `onElicitation` callback, so the SDK declined every MCP request for input, and the relay path for kept agents also answered `decline`. (The first pass blamed `onUserDialog`; that callback is a different dialog, and answering `cancelled` there is correct.)                              | S      | Done: `F:src/main/claude/structured/permissions/claude-mcp-elicitation.ts` reuses the ACP form, sign-in link and confirm cards.                                |
| 2   | **"Always allow" that persists** — **fixed (`feat(fleet): "Always allow" on Claude approval cards…`)** | "Allow for this session" still lasts only for the chat. A new "Always allow" button appears when Claude suggests a rule it can save. It hands Claude its suggestions unchanged, and Claude writes them to the settings file it named (usually `.claude/settings.local.json`). Hovering the button shows what it saves. | S      | Done: `F:src/main/claude/structured/permissions/claude-saved-permissions.ts`.                                                                                  |
| 3   | **Permission rules editor** — **fixed (`feat(fleet): Claude permission rules editor…`)**               | Settings → Agents → "Claude permission rules": allow, ask and deny lists for all projects (`~/.claude/settings.json`), a project shared with the team, or a project just for you. Managed rules show read-only. SSH projects are not covered yet.                                                                      | M      | Done: `F:src/main/claude/permission-rules/`, `F:src/renderer/src/components/settings/agents/permissions/claude-rules/`.                                        |
| 4   | **CLAUDE.md and auto-memory editor**                                                                   | None for Claude. Bots have their own memory (F:`src/renderer/src/components/bots/settings-view/BotMemoryTopicFiles.tsx`). Search words: `CLAUDE.md` and `autoMemory` in the renderer.                                                                                                                                  | S–M    | A Memory page per project: the CLAUDE.md levels, `.claude/rules/`, and the auto-memory folder. Link with `fleet/plans/shared-memory.md`.                       |
| 5   | **Hooks manager**                                                                                      | Forca installs only its own hidden status hooks (F:`src/main/claude/hooks/claude-managed-hook-events.ts`). The user cannot see or edit their own hooks.                                                                                                                                                                | M      | List hooks from every settings scope, with event, matcher and command. Add, edit, turn off and test. Hide Forca's managed hooks.                               |
| 6   | **Per-hunk accept or reject**                                                                          | Whole files only. Search words: `revertHunk`, `acceptHunk`, `stageHunk`.                                                                                                                                                                                                                                               | M      | Hunk buttons in the turn diff rollup (F:`src/renderer/src/components/native-chat/tools/diffs/NativeChatTurnDiffRollup.tsx`), using `git apply -R` on one hunk. |
| 7   | **Chat export**                                                                                        | None. Search words: `exportChat`, `exportConversation`.                                                                                                                                                                                                                                                                | S      | Export a chat as Markdown or JSON from the chat menu and from AI Vault.                                                                                        |
| 8   | **Review card in chat**                                                                                | `/code-review` runs as text. There is no native card. Search words: `walkthrough`, `apply fixes`, `ReviewCard`.                                                                                                                                                                                                        | M      | Parse review findings into a card with severity, "walk me through" and "apply fixes" (all or one).                                                             |
| 9   | **PR monitor: auto-fix CI, merge when green**                                                          | Parts exist: the checks panel can send failures to an agent by hand (F:`src/renderer/src/components/right-sidebar/checks-panel/review-actions/use-checks-panel-ai-queue.tsx`), and GitHub auto-merge can be turned on. Nothing watches and fixes by itself.                                                            | M      | A per-PR "babysit" switch. On a red check, send the failure to the owning chat. On green plus approvals, merge.                                                |

### Tier 2: useful, S to M

| #   | Gap                                                                              | Today in Forca                                                                                                | Effort |
| --- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------ |
| 10  | Output styles picker                                                             | No code. Search word: `outputStyle` (only tests and fixtures).                                                | S      |
| 11  | Normal / thinking / verbose view switch                                          | Thinking rows expand one at a time. There is no global switch.                                                | S      |
| 12  | Archive one chat; auto-archive when its PR merges                                | Only workspace cleanup rules exist.                                                                           | S      |
| 13  | Deep links that open a prompt or a session                                       | `orca://` links open bots, skills and plugins only (F:`src/main/startup/open-routing/orca-deep-link-url.ts`). | S      |
| 14  | "Suggested tasks" buttons that start new chats                                   | Missing. Composer prompt suggestions exist.                                                                   | S      |
| 15  | Per-skill usage and context cost (like `/skill-doctor`)                          | The context ring has categories, but there are no per-skill stats.                                            | S      |
| 16  | Custom agents (`.claude/agents/`) editor                                         | Missing. Bots fill a similar role.                                                                            | S–M    |
| 17  | Claude plugins and marketplaces (install, enable, update)                        | Forca only finds skills inside Claude plugins (F:`src/main/skills/discovery/claude-plugin-skill-sources.ts`). | M      |
| 18  | Settings scopes UI and sandbox toggle                                            | Forca reads only `managed-settings.json` (F:`src/main/claude/configuration/claude-managed-settings-file.ts`). | M      |
| 19  | MCP scopes (user, project, local), resource and prompt browser, MCP tasks        | Add, remove, OAuth and MCP Apps exist. These three are missing.                                               | M      |
| 20  | Dev-server preview from a config file, with auto-verify                          | The browser finds dev servers by port scan. There is no config file and no self-check.                        | M      |
| 21  | Editor diagnostics and selection shared with the agent (like the IDE MCP server) | Selections are sent by hand only. Diagnostics are not shared.                                                 | M      |
| 22  | Session details panel (environment, changes, context in one place)               | These are spread across the context ring, the diffs and AI Vault.                                             | S      |
| 23  | `/goal` native control for Claude                                                | Goal rows work. The banner and control are Codex only (`threadGoal: false`).                                  | S      |
| 24  | Bedrock, Vertex and Foundry sign-in UI                                           | Only env variables are detected.                                                                              | S–M    |
| 25  | Custom Claude status line in chat                                                | Forca's own hidden statusline only.                                                                           | S      |
| 26  | `/insights`-style report on past sessions                                        | Missing. Usage charts exist.                                                                                  | S–M    |
| 27  | OpenTelemetry export                                                             | Missing. Search words: `opentelemetry`, `OTEL_`, `otlp`.                                                      | M      |
| 28  | A `/workflows` view; `/batch` with one PR per worker                             | The worker dock and orchestration exist. There is no dedicated view and no PR per worker.                     | M      |
| 29  | Move a live chat between local and a remote machine                              | Missing. Hand off only stays on the same host.                                                                | L      |

---

## 3. Full checklist (56 items)

Has: 1 plan mode, 3 rewind, 4 compact and context meter, 5 todo list, 6 queue, interrupt and steer, 7 resume, fork, rename and search, 9 slash commands, 14 background tasks, 15 worktrees, 20 browser and computer use, 21 images and @-mentions, 24 usage, cost and limits, 26 voice and notifications, 28 artifacts, 36 emulator pane, 37 worktree include, 38 open in editors, 43 session list with peek, 45 Mermaid, 46 find in chat, 48 notebooks, 51 clickable paths, 54 folder trust.

Partial: 2 permission modes, 8 model, effort and fast (no output styles), 10 skills and plugins, 12 subagents and teams (no `.claude/agents` UI), 13 MCP, 16 scheduled tasks (local automations, no `/loop` UI, no cloud routines), 17 remote (SSH, VMs, mobile relay; no Anthropic cloud), 18 code review, 19 diffs, 25 status line, keys, vim and themes, 30 providers, 31 view modes, 32 groups and archive, 33 PR monitor, 35 preview, 39 cross-session tools (no archive), 40 `/goal`, 41 channels (automations with "Reuse", not Claude `--channels`), 42 deep links, 47 diagnostics and selection, 49 workflows, 50 skill stats, 53 session details.

Missing: 11 hooks UI, 22 CLAUDE.md and memory editor, 23 settings scopes and sandbox, 27 export, 29 LSP tool, 34 review card, 44 OpenTelemetry, 52 suggested tasks, 55 teleport, 56 MCP tasks.

Note on 29 (LSP): Claude Code gets LSP through code-intelligence plugins. Because Forca runs the user's own `claude` CLI, such plugins may already work in native chat. This was not tested.

Proof paths for every item are in the agent notes. The main ones are in the tables above.

---

## 4. Out of scope: Anthropic-hosted services

These run on Anthropic's servers or GitHub. They are not app features, so they cannot be rebuilt in Forca as-is. Forca's own answer is listed where one exists.

| Claude Code service                                     | Forca's nearest equivalent                                                              |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Cloud sessions, "Continue in cloud", `--teleport`       | Short-lived VMs (F:`src/main/ephemeral-vm/`), paired servers                            |
| Remote Control from claude.ai or the Claude phone app   | Forca mobile app with relay (F:`src/main/runtime/mobile-cloud-relay/`)                  |
| Cloud routines (`/schedule`)                            | Local automations with cron and event triggers                                          |
| Ultrareview (a cloud fleet of reviewers)                | None. Could be built on orchestration (fan out reviewers, then verify each finding). M. |
| Code Review GitHub app, Claude Approvals, GitHub Action | None in Forca. They work on their own beside Forca.                                     |
| Claude in Slack (Claude Tag)                            | Forca Slack bots and Slack mirror                                                       |
| Server-managed settings, ZDR, analytics dashboard       | Not relevant for a single-user desktop app                                              |

---

## 5. Corrections made during research

- The first pass said `/goal` was Codex only. In fact, Claude's `/goal` passes through, and Forca parses it into goal rows (F:`src/main/claude/structured/journal/claude-thread-goal.ts`). Only the native goal banner is Codex only.
- Claude Code features marked "unverified" in the inventory were left out of the gap list: image paste, vim mode, MCP resources through @, and `/export`.
