# Codex vs Forca: what Codex has that Forca lacks

Written 2026-12-13.

Tracked in Tasks (project `forca`): every gap below is a task in the goal **Codex ideas** (LOCAL-133 to LOCAL-162, labels `codex` and `tier-1` to `tier-3`). Gaps an OpenBot or OpenWork task already covered got the `codex` label instead (LOCAL-32, 34, 50, 53, 57, 85, 91, 95, 97). Rules and the sandbox are the goal **Agent rules and sandbox** (plan `fleet/plans/agent-rules-sandbox.md`).

Compared:

- OpenAI Codex as of 2026-12-13: the desktop app, the IDE extension, the CLI, Codex cloud and its integrations. The open-source CLI is at commit `31cc1e2`. Source: https://github.com/openai/codex (Apache-2.0). The app and cloud are closed source, so their features come from the docs and the changelog.
- Forca main branch, commit `d4f7de62b` (2026-12-13).

Method: three research passes, one area each: (1) the desktop app and IDE screens, (2) the agent core and CLI, (3) cloud and integrations. Each pass listed Codex features with a source, then searched Forca for each one. "Missing" means code searches with several word choices came back empty. Some claims were checked again by hand. There are no chat-archive, suggested-change, Office preview, zip preview, Appshot, voice conversation, command-rule or OTLP-export matches in `src/`. Chat archiving is **Partial**: workspaces can be archived (`isArchived`), but single chats cannot.

Limits: the Codex changelog is about 219k characters. The passes read December 2026 in full and earlier months from a third-party copy (gradually.ai), so very small items from earlier in 2026 may be missing.

Path prefixes:

- `CX:` means `/tmp/codex-research/codex`. This is a read-only clone. Clone it again if it is gone.
- `F:` means the Forca repo root.

Sources (old `developers.openai.com/codex/...` links now redirect to `learn.chatgpt.com/docs/...`):

- changelog: https://learn.chatgpt.com/docs/changelog
- settings and commands: https://learn.chatgpt.com/docs/reference/settings, https://learn.chatgpt.com/docs/reference/commands
- launch posts: https://openai.com/index/introducing-the-codex-app/, https://openai.com/index/codex-for-almost-everything/
- cloud, environments, security, integrations: https://learn.chatgpt.com/docs/cloud, `/docs/environments/cloud-environment`, `/docs/enterprise/agent-security`, `/docs/third-party/{github,gitlab,slack,linear}`, `/docs/automations`, `/docs/dots`, `/docs/codex-sdk`, `/docs/github-action`, `/docs/administration`, `/docs/security`

Effort to build natively in Forca: **S** is about a day, **M** about a week, **L** a major project. Every gap must be rebuilt natively in Forca. Never embed or call the Codex app. Codex is Apache-2.0, so its open-source code can guide a design, with credit.

---

## 1. The short version

- **Forca already matches the Codex app on most daily features:** worktrees, diff comments, commit/push/PR, the review page, terminals, the built-in browser with comment mode, Computer Use, dictation, image input, plan and to-do display, side chat, a follow-up queue, automations, skills, plugins, mobile and web clients, SSH, crash recovery, and PR review and Linear/Slack bots.
- **Forca is clearly ahead on:**
  - about 49 agents from many vendors, not one, with one shared set of permission modes, one model picker, one MCP manager and one skills installer
  - handing a chat from one agent to another, and orchestration across vendors
  - more bot channels (Telegram, Discord, iMessage, Lark) and more GitHub events
  - GitLab, Azure DevOps, Asana and local task trackers
  - you choose where work runs: local, SSH, WSL, your own servers, any cloud VM
  - several accounts per provider, with usage tracking
  - secrets from Keychain, AWS or 1Password
  - Android as well as iOS (Codex mobile docs mention iOS only)
  - open source, and Forca can run from source
- **Codex's real leads fall into four groups:**
  1. **Safety layer.** Codex has its own OS sandbox, command rules, a network allowlist and admin-enforced rules. Forca's permission modes only pass flags to each agent. Only Codex sessions get a real sandbox inside Forca.
  2. **Cloud.** Hosted machines that keep working while the laptop sleeps, one-click best-of-N, and moving a task between local and cloud.
  3. **Memory and context capture.** Memories across all chats, Appshots (send any window to the chat), image generation, Office file previews, and spoken voice chat.
  4. **For developers and teams.** SDKs, a GitHub Action, `exec` with a JSON event stream and an output schema, review rules in AGENTS.md, a security scanner, and team admin (roles, analytics, audit logs).

---

## 2. Build order

Ranked by user value against effort.

### Tier 1: high value, S to M

| #   | Gap                                                                                                           | Effort | How to build natively in Forca                                                                                                                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Shared memory across chats and terminals                                                                      | M      | Already designed in `F:fleet/plans/shared-memory.md`. It reuses the bot memory code (`F:src/main/bots/bot-memory-*.ts`). Work is in progress on branch `feat/shared-agent-memory`.                                                              |
| 2   | Command rules for every agent ("always allow `pnpm test`", "never `rm -rf`")                                  | M      | Forca already sees tool calls through its hooks (`F:src/main/agent-hooks/`) and already answers approvals. Add one rules file per project and per user, checked before the approval prompt. Codex's format is a model: `CX:docs/execpolicy.md`. |
| 3   | Review rules in AGENTS.md, severity filter (P0/P1 only), one-off focus                                        | S      | Extend the "Pull request review" bot template (`F:src/shared/bots/bot-template-catalog/coding.ts`). Read a `## Review guidelines` section from AGENTS.md.                                                                                       |
| 4   | Small review-pane wins: show GitHub ` ```suggestion ` blocks with copy/apply; fold test-file diffs by default | S each | Diff and PR page code: `F:src/renderer/src/components/pull-request-page/`, `F:src/renderer/src/components/editor/combined-diff/`.                                                                                                               |
| 5   | One-click best-of-N with a compare view                                                                       | M      | Today it is a 7-step recipe (`F:docs/site/content/docs/recipes/parallel-agents.mdx`). Add "Run N times" to the new-task dialog, start N worktrees, and show their diffs side by side. Can mix vendors, which Codex can't.                       |
| 6   | Network allowlist for bots and automations                                                                    | M      | Forca only passes system proxy settings on (`F:src/main/network/configured-proxy-child-env.ts`). Add a local filtering proxy per session with a domain allowlist and an "off / package managers only / list" choice.                            |
| 7   | Appshots: one key sends any app window to the chat                                                            | M      | Reuse the Computer Use screenshot code (`orca computer`) and the native chat attachment path.                                                                                                                                                   |
| 8   | `orca agent run` with a JSONL event stream and `--output-schema`                                              | M      | Extend `F:src/cli/agents/agent-send-wait.ts`. Automations and scripts need fixed, machine-readable results.                                                                                                                                     |

### Tier 2: useful, S

- Archive and unarchive single chats. Workspaces can already be archived.
- Fork a chat **into a new worktree** (fork exists: `F:src/renderer/src/components/native-chat/fork/`).
- Pop-out chat window, always on top (only the dashboard pops out today: `F:src/renderer/src/components/dashboard-popout/`).
- "Go to next chat that needs me" shortcut (unread flags exist).
- Install updates when idle, not only on quit (`F:src/main/updater/updater-service.ts`).
- Import and share a custom theme.
- Browse a ZIP without extracting it.
- Export Forca's own traces over OTLP (today they go to a local file: `F:src/main/observability/tracer.ts`).
- Linear: show progress in the issue's Activity panel (Linear agent sessions), not only thread replies.
- Environment auto-setup: detect npm, pnpm, pip or poetry and write the setup script.

### Tier 3: larger bets, M to L

- **OS sandbox for every agent** (L). Wrap any agent process in Seatbelt on macOS and bubblewrap on Linux. Then "auto" mode is safe for all 47+ agents, not only Codex. Codex's code shows how: `CX:codex-rs/sandboxing/src/seatbelt.rs`, `linux.rs`.
- **Hosted, always-on compute** (L). One-click hosted provider for the existing Cloud VM recipes (`F:src/main/ephemeral-vm/`), so work goes on while the laptop sleeps.
- **Move a running task between local and cloud and back** (M). Send a session to a VM or paired server, then pull its diff back.
- **Office previews**: docx, xlsx and pptx (M). Agents now make these files.
- **Image generation in chat** (M). Generalize the avatar image code (`F:src/main/avatar-generation/`). Ties in with `F:fleet/plans/native-design.md`.
- **Spoken voice conversation** (M). Forca has dictation only.
- **Slack approval cards** with Allow/Deny and Cancel buttons (M).
- **GitLab bot connector** for `@bot` in merge requests (M).
- **TypeScript and Python SDKs**, and a **GitHub Action** (M each).
- **Secrets that only setup scripts can see** (M). Remove them before the agent runs.
- **Security scanner**: findings list, threat model, checked fixes (L). Today there is only a "Security check" bot template.
- **Team admin**: roles, a team analytics dashboard, audit logs, admin-enforced agent rules (L). Forca's managed policy only has `requireSignIn`, `allowedOrgIds`, `offlineGraceHours` and `disableTelemetry`.
- **Record and Replay**: turn a screen demo into a skill (L).
- **Site tools (WebMCP)** in the built-in browser (M).
- Skip: Codex Micro hardware keyboard.

---

## 3. Desktop app and IDE screens

| Feature                                      | Codex source       | Forca                                           | Proof or search words                                                                                | Effort |
| -------------------------------------------- | ------------------ | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------ |
| Worktrees per agent                          | launch post        | Has                                             | `F:src/renderer/src/components/worktree-creation/`                                                   | –      |
| Comments on diff lines                       | launch post        | Has                                             | `F:src/renderer/src/components/diff-comments/`                                                       | –      |
| Commit, push, create PR                      | launch post        | Has                                             | `F:src/renderer/src/store/github/pull-requests/pull-request-actions.ts`                              | –      |
| PR review page, labels                       | changelog Dec 1    | Has                                             | `F:src/renderer/src/components/pull-request-page/`                                                   | –      |
| Show PR "suggested change" blocks, with copy | changelog Dec 8    | Missing                                         | `suggestion`, ` ```suggestion `, `isSuggestion`                                                      | S      |
| Fold test-file diffs by default              | changelog Dec 10   | Missing                                         | `isTestFile`, `defaultCollapsed`                                                                     | S      |
| Terminal with tabs                           | post 2             | Has                                             | `F:src/renderer/src/components/terminal-pane/`                                                       | –      |
| Built-in browser, comment mode               | post 2             | Has                                             | `F:src/renderer/src/components/browser-pane/annotate/`                                               | –      |
| Per-site browser and download permissions    | changelog Dec 4    | Has                                             | `F:src/main/browser/site-settings/permissions/`                                                      | –      |
| Site tools (WebMCP)                          | changelog Aug 25   | Missing                                         | `webmcp`, `navigator.modelContext`                                                                   | M      |
| Computer Use                                 | post 2             | Has                                             | `orca computer`                                                                                      | –      |
| Dictation                                    | features           | Has                                             | `F:src/renderer/src/components/dictation/`                                                           | –      |
| Spoken voice conversation                    | commands (⌃⇧V)     | Missing                                         | `voice chat`, `realtime`, `speechSynthesis`                                                          | M      |
| Image input and attachments                  | features           | Has                                             | `F:src/renderer/src/components/native-chat/composer/NativeChatComposer.tsx`                          | –      |
| Appshots                                     | changelog Sep 11   | Missing                                         | `appshot`, `captureWindow`                                                                           | M      |
| Image generation in chat                     | post 2             | Partial (avatars only)                          | `F:src/main/avatar-generation/`                                                                      | M      |
| Plan and to-do display                       | post 2             | Has                                             | `F:src/renderer/src/components/native-chat/tools/tasks/NativeChatTaskList.tsx`                       | –      |
| One pane for plan, sources and artifacts     | post 2             | Partial                                         | `F:src/renderer/src/components/artifacts/`                                                           | M      |
| Office previews                              | post 2             | Missing (`docx` etc. only in Google Drive code) | `docx`, `xlsx`, `pptx`, `mammoth`                                                                    | M      |
| CSV and PDF preview                          | changelog Nov 23   | Has                                             | `F:src/renderer/src/components/editor/EditorContent.tsx`                                             | –      |
| Browse ZIP without extracting                | changelog Nov 19   | Missing                                         | `jszip`, `yauzl`, `zipPreview`                                                                       | S      |
| Sound per event                              | changelog Sep 22   | Has                                             | `F:src/main/host/electron-notification-chosen-sound.ts`                                              | –      |
| Themes, accent, fonts                        | settings           | Has                                             | `F:src/renderer/src/components/settings/appearance/themes/`                                          | –      |
| Import or share a theme                      | settings           | Missing                                         | `importTheme`, `customTheme`                                                                         | S      |
| Shortcut editor, command menu                | commands           | Has                                             | `F:src/renderer/src/components/settings/shortcuts/ShortcutsPane.tsx`                                 | –      |
| Find in chat, search past chats              | commands           | Has                                             | `F:src/main/native-chat/transcript-find/`, `F:src/renderer/src/components/session-search/`           | –      |
| Side chat                                    | commands           | Has                                             | `F:src/renderer/src/components/native-chat/composer/editor/NativeChatSideChatPill.tsx`               | –      |
| Pop-out chat, always on top                  | settings           | Partial (dashboard only)                        | `F:src/renderer/src/components/dashboard-popout/`                                                    | S      |
| Archive single chats                         | settings           | Partial (workspaces only)                       | `isArchived` on workspaces; no `archiveChat`                                                         | S      |
| Fork a chat into a new worktree              | changelog Nov 17   | Partial (fork only)                             | `F:src/renderer/src/components/native-chat/fork/`                                                    | S      |
| Pin, mark unread, fold all projects          | commands           | Has                                             | `F:src/renderer/src/store/slices/workspace-attention/workspace-unread-flag.ts`                       | –      |
| "Next chat needing attention"                | commands           | Partial                                         | unread flags exist; no `nextAttention`                                                               | S      |
| Follow-up and steering queue                 | changelog Dec 10   | Has                                             | `F:src/renderer/src/components/native-chat/composer/controls/use-native-chat-steer-chord-preview.ts` | –      |
| Suggested next message (Tab)                 | changelog Oct 9    | Has (Codex sessions)                            | `F:src/main/codex/structured/turns/codex-composer-predictions.ts`                                    | –      |
| Suggested work to start the day              | post 2             | Missing                                         | `suggestedPrompt`                                                                                    | M      |
| Memories across chats                        | post 2             | Missing (planned)                               | `F:fleet/plans/shared-memory.md`                                                                     | M      |
| Personality choice                           | launch post        | Partial (Codex `/personality` only)             | `F:src/main/codex/structured/`                                                                       | S      |
| Record and Replay                            | changelog Jun 2026 | Missing                                         | `recordWorkflow`                                                                                     | L      |
| Skills and plugins UI                        | launch post        | Has                                             | `F:src/renderer/src/components/skills/`, `F:src/renderer/src/components/plugins/`                    | –      |
| Automations                                  | post 2             | Has                                             | `F:src/renderer/src/components/automations/`                                                         | –      |
| Activity panel                               | changelog Dec 1    | Has                                             | `F:src/renderer/src/components/activity/`                                                            | –      |
| Install updates when idle                    | changelog Dec 1    | Partial (on quit)                               | `F:src/main/updater/updater-service.ts`                                                              | S      |
| Resume chats after a crash                   | changelog Nov 10   | Has                                             | `F:src/renderer/src/components/native-chat-recovery/`                                                | –      |
| SSH projects, mobile, deep links             | post 2             | Has                                             | `F:src/renderer/src/components/ssh-host-form/`, `F:src/renderer/src/components/mobile/`              | –      |

---

## 4. Agent core and CLI

Forca has no model loop of its own. It drives agents through their own protocols: the Codex app-server, Claude's structured mode, and ACP. So most Codex core tools reach Forca only as **pass-through**: Forca passes the Codex setting on, but offers nothing of its own to other agents.

| Feature                                             | CX proof                                                                | Forca                                                              | F proof or search words                                                                                             | Effort |
| --------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | ------ |
| OS sandbox (Seatbelt, Landlock/bubblewrap, Windows) | `CX:codex-rs/sandboxing/src/seatbelt.rs`, `codex-rs/windows-sandbox-rs` | Partial (pass-through, Codex only)                                 | `F:src/shared/agent-launch/permissions/codex-permission-policy.ts`; searched `seatbelt`, `sandbox-exec`, `landlock` | L      |
| Approval modes                                      | `CX:codex-rs/core/src/tools/approvals.rs`                               | Has: four modes for all agents; each agent enforces them           | `F:src/shared/agent-launch/permissions/agent-chat-permission-mode.ts`                                               | –      |
| Command rules (`prefix_rule`)                       | `CX:docs/execpolicy.md`                                                 | Missing                                                            | `prefix_rule`, `commandRule`, `blockedCommand`                                                                      | M      |
| Network allowlist, proxy that adds credentials      | `CX:codex-rs/network-proxy/`                                            | Partial (pass-through)                                             | `F:src/main/codex/structured/launch/codex-structured-sandbox-policy.ts`                                             | M      |
| Auto-review of approvals ("guardian")               | `CX:codex-rs/core/src/guardian/`                                        | Partial (shows Codex's denials)                                    | `F:src/shared/agent-session/requests/approvals/agent-session-auto-review-approval.ts`                               | M      |
| config.toml and named profiles                      | `CX:docs/config.md`                                                     | Partial (pass-through); Forca profiles are account profiles        | `F:src/main/codex/configuration/toml/`                                                                              | S      |
| AGENTS.md                                           | `CX:codex-rs/core/src/agents_md.rs`                                     | Has (for all agents)                                               | `F:src/main/acp/launch/acp-instructions.ts`                                                                         | –      |
| Memories                                            | `CX:codex-rs/memories/README.md`                                        | Partial (bots only)                                                | `F:src/main/bots/bot-memory-*.ts`                                                                                   | M      |
| Skills                                              | `CX:docs/skills.md`                                                     | Has (installed across agents)                                      | `F:src/main/skills/`                                                                                                | –      |
| User-written lifecycle hooks                        | `CX:codex-rs/hooks/src/`                                                | Partial (mirrors Codex hooks; Forca's own hooks only track status) | `F:src/main/codex/trust/hooks/`, `F:src/main/agent-hooks/`                                                          | M      |
| MCP client                                          | `CX:codex-rs/rmcp-client`                                               | Has (one manager for all agents)                                   | `F:src/main/mcp-servers/mcp-host-list.ts`                                                                           | –      |
| Run as an MCP server                                | `CX:codex-rs/cli/src/mcp_cmd.rs`                                        | Partial (bot tools and an stdio bridge)                            | `F:src/cli/mcp/mcp-connect.ts`                                                                                      | M      |
| App-server protocol                                 | `CX:codex-rs/app-server-protocol`                                       | Has (own RPC, daemon, mobile relay)                                | `F:src/shared/rpc-contract/`                                                                                        | –      |
| `exec`: headless, JSONL, `--output-schema`          | `CX:codex-rs/exec/`                                                     | Partial (`--wait --json` gives final reply only)                   | `F:src/cli/agents/agent-send-wait.ts`                                                                               | M      |
| Resume, fork                                        | `CX:codex-rs/cli/src/main.rs`                                           | Has, plus handoff between agents                                   | `F:src/main/ai-vault/session-handoff-snapshot.ts`                                                                   | –      |
| Context compaction                                  | `CX:codex-rs/core/src/compact.rs`                                       | Partial (pass-through `/compact`, usage meter)                     | `F:src/shared/native-chat/native-chat-context-usage-summary.ts`                                                     | M      |
| `/review` AI code review                            | `CX:codex-rs/tui/src/slash_command.rs`                                  | Partial (human diff comments sent to agent)                        | `F:src/shared/file-review/`                                                                                         | S      |
| Plan mode                                           | `CX:codex-rs/collaboration-mode-templates/templates/plan.md`            | Has                                                                | `F:src/shared/agent-session/options/permissions/agent-session-interaction-mode.ts`                                  | –      |
| Sub-agents, agent roles                             | `CX:codex-rs/core/src/tools/handlers/multi_agents_v2.rs`                | Has (orchestration, bots, background tasks)                        | `F:src/main/runtime/orchestration`                                                                                  | –      |
| Web search tool                                     | `CX:codex-rs/core/src/web_search.rs`                                    | Missing natively (each agent's own tool)                           | `F:src/main/bots/bot-look-around-policy.ts`                                                                         | M      |
| Unified exec, background terminals                  | `CX:codex-rs/core/src/unified_exec`                                     | Has, stronger (real terminals)                                     | `F:src/main/pty`                                                                                                    | –      |
| OTEL export                                         | `CX:codex-rs/otel`                                                      | Partial (local file only)                                          | `F:src/main/observability/tracer.ts`; searched `otlp`                                                               | S      |
| Ollama, LM Studio                                   | `CX:codex-rs/ollama`, `codex-rs/lmstudio`                               | Partial (pass-through)                                             | `F:src/main/codex/structured/launch/codex-model-provider-config.ts`                                                 | M      |
| Reasoning effort                                    | `CX:docs/config.md`                                                     | Has (all agents)                                                   | `F:src/shared/agent-session/options/model-catalog/agent-session-model-efforts.ts`                                   | –      |
| Auth                                                | `CX:codex-rs/login`                                                     | Has (several accounts per agent)                                   | `F:src/main/codex-accounts`                                                                                         | –      |
| TypeScript and Python SDKs                          | `CX:sdk/typescript`, `sdk/python`                                       | Missing (only `orca` CLI and RPC)                                  | searched `sdk`, `@orca/sdk`                                                                                         | M      |

---

## 5. Cloud and integrations

| Feature                                                                       | Codex source                           | Forca                                                      | Proof or search words                                                    | Effort |
| ----------------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------ | ------ |
| Hosted cloud tasks that run while the laptop sleeps                           | `/docs/cloud`                          | Partial (VM recipes on your own provider)                  | `F:src/main/ephemeral-vm/`                                               | L      |
| Environments with setup scripts                                               | `/docs/environments/cloud-environment` | Has                                                        | `F:docs/site/content/docs/model/orca-yaml.mdx`                           | –      |
| Maintenance script on resume, container cache, reset button                   | same                                   | Partial (snapshot, suspend/resume)                         | `F:src/main/ephemeral-vm/workspace-suspend.ts`                           | S      |
| Auto setup (detect npm, pip, poetry)                                          | same                                   | Missing                                                    | `auto setup`, `package manager detect`                                   | S      |
| Internet controls (off, package managers only, allowlist, HTTP method limits) | `/docs/enterprise/agent-security`      | Missing                                                    | `egress`, `allowlist`, `network sandbox`                                 | M      |
| Secrets only for setup scripts                                                | environment page                       | Partial (Keychain, AWS, 1Password; the agent can see them) | `F:src/main/credentials/project-secrets/`                                | M      |
| Environments shared with a team                                               | environment page                       | Missing (built for one user)                               | `shared environment`                                                     | L      |
| Best-of-N (1–4 attempts)                                                      | third-party write-up                   | Partial (manual recipe)                                    | `F:docs/site/content/docs/recipes/parallel-agents.mdx`                   | M      |
| Move work local ↔ cloud and apply the diff                                    | changelog                              | Partial (hand off to paired server; no move back)          | `moveWorktree`, `handoff remote`                                         | M      |
| Mobile: tasks, QR pairing, approvals, diffs, steering                         | `/docs/mobile`                         | Has                                                        | `F:docs/site/content/docs/mobile.mdx`                                    | –      |
| Web client                                                                    | `/docs/cloud`                          | Has                                                        | `F:src/renderer/src/web`                                                 | –      |
| Automatic PR review, `@codex review`                                          | `/docs/third-party/github`             | Has                                                        | `F:src/shared/bots/bot-template-catalog/coding.ts`                       | –      |
| Review rules in AGENTS.md, P0/P1 filter                                       | same                                   | Missing                                                    | `Code Review Rules`, `P0/P1`                                             | S      |
| `@codex fix` pushes to the PR; fix on CI failure                              | same                                   | Has                                                        | `F:docs/site/content/docs/bots/connectors.mdx`                           | –      |
| GitLab MR review and `@codex`                                                 | `/docs/third-party/gitlab`             | Partial (view MRs; no bot connector)                       | `F:docs/site/content/docs/review/github.mdx`                             | M      |
| Codex Security (scans, findings, threat model)                                | `/docs/security`                       | Partial (one bot template)                                 | `F:src/shared/bots/bot-template-catalog/coding.ts:152`                   | L      |
| Slack @mention, thread follow-ups                                             | `/docs/third-party/slack`              | Has (each bot its own Slack app)                           | `F:docs/site/content/docs/bots/connectors.mdx`                           | –      |
| Slack Allow/Deny cards, Cancel button                                         | same                                   | Missing                                                    | `block_actions`, `approve button`                                        | M      |
| Linear assign/mention, triage rules                                           | `/docs/third-party/linear`             | Has                                                        | `F:docs/site/content/docs/bots/connectors.mdx`                           | –      |
| Linear Activity panel progress                                                | same                                   | Partial (thread replies only)                              | `agentSession`, `agentActivity`                                          | S      |
| Automations: schedules, event triggers, inbox, run now                        | `/docs/automations`                    | Has                                                        | `F:src/main/automations/`, `F:src/main/webhooks/`                        | –      |
| "Dot" always-on agent across channels                                         | `/docs/dots`                           | Has (bots)                                                 | `F:src/main/bots`                                                        | –      |
| Dot voice calls, RCS texting                                                  | same                                   | Partial (dictation; iMessage)                              | `voice call`                                                             | M      |
| Hosted cloud browser you can take over                                        | same                                   | Partial (local browser, own servers)                       | –                                                                        | L      |
| Codex SDK                                                                     | `/docs/codex-sdk`                      | Missing                                                    | `orca-sdk`, `@orca/sdk`                                                  | M      |
| GitHub Action                                                                 | `/docs/github-action`                  | Missing                                                    | `orca-action`, `action.yml`                                              | M      |
| Roles, groups, user provisioning                                              | `/docs/administration`                 | Missing                                                    | `F:docs/site/content/docs/managed-configuration.mdx` covers sign-in only | L      |
| Admin-enforced agent rules                                                    | `/docs/enterprise/agent-security`      | Partial (four policy keys)                                 | same file                                                                | M      |
| Team analytics and API                                                        | `/docs/enterprise/workspace-analytics` | Partial (local per-user stats)                             | `F:src/main/stats`                                                       | M      |
| Compliance API, audit events                                                  | same                                   | Missing                                                    | `audit log`, `compliance`, `rbac`                                        | M      |
| Plugin directory, marketplace from GitHub                                     | `/docs/plugins`                        | Has (git sources; no central reviewed list)                | `F:src/main/plugins`                                                     | –      |
