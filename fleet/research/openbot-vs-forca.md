# OpenBot vs Forca bots: what OpenBot has that Forca lacks

Written 2026-12-13.

Compared:

- OpenBot commit `958b30a` (2026-12-13), release v0.89.0. Source: https://github.com/nightly-labs/openbot
- Forca main branch, commit `09f79d205` (2026-12-13)

Method: five research passes read both codebases side by side, one area each. Nothing from OpenBot was run. Every claim has a file path as proof. "Missing" means a code search came back empty. The search words are in the agent notes. The top "Missing" claims were checked again by hand: no system-wide hotkey, no always-on-top window, no IMAP, no WhatsApp, no text-to-speech, no custom ACP agents, no finish check.

Path prefixes:

- `OB:` means `/tmp/openbot-research/openbot`. This is a read-only clone. Clone it again if it is gone.
- `F:` means the Forca repo root.

Effort to build natively in Forca: **S** is about a day, **M** about a week, **L** a major project.

Licence warning: OpenBot "is not free software" (OB:`README.md`, Nix section). Use it for ideas only. Never copy its code. Every feature below must be rebuilt natively in Forca.

---

## 1. The short version

- **OpenBot is a direct rival to Forca bots.** It is "a team of AI agents on your computer". Its parts are Electron, a phone app, a web client, a headless server and chat-app bridges. It ships a release almost every day.
- **Forca already matches or beats OpenBot on most of the bot core:**
  - creating bots by asking in chat, avatars, folders, and memory with history and Undo
  - skills, automations, waits, branching, a crash-safe queue, and approvals
  - notifications, rooms with @mentions, and agent-to-agent mail
  - Slack, Telegram, Discord and MCP
  - the embedded browser, Computer Use, and dictation
- **Forca is clearly ahead on:**
  - more agents: 25 for bots and about 47 for terminals, against about 13
  - its own Computer Use drivers
  - a deeper browser: extensions, passkeys and cookie import
  - iMessage and Lark
  - GitHub and Linear triggers, Composio, and native Google tools
  - work items, orchestration, and bots on paired computers sharing one room
  - SSH and WSL hosts
  - the MIT licence. OpenBot is PolyForm Noncommercial, so using it for work needs a paid licence.
- **Corrected in the second pass (section 5):**
  - Android is _not_ a Forca lead. OpenBot has Android and Wear OS apps (OB:`apps/mobile/app.json`, `apps/mobile/wear/`).
  - "No account needed" is _not_ a lead for bots. Forca's Slack, events and sharing need an Orca cloud sign-in (F:`src/renderer/src/components/bots/BotCloudSignInNotice.tsx`).
  - Safety is mixed. OpenBot defaults to full access, but any agent can be set to "workspace only", with OS-level confinement (OB:`packages/contracts/src/ipc-agents.ts` `AGENT_ACCESS_MODES`, `src/backend/process-confinement.ts`). Forca has approval modes per bot, but OS confinement for Codex only.
  - Both apps have branching (OB:`packages/ui/src/features/conversation/threads/BranchDivider.tsx`).
- **The build order in section 5.2 replaces section 2.**
- **OpenBot's real leads fall into four groups:**
  1. **Desktop presence:** "Ask about the screen" hotkey, the floating Agent Dock, a rich tray menu, and spoken replies and voice chat.
  2. **Bot output:** Dashboard pages, a finish check that catches early stops, and workflows.
  3. **Reach:** WhatsApp, any-provider email, custom ACP agents, custom OpenAI-compatible endpoints, local model detection, and backup models across providers.
  4. **Teams:** humans sharing one room, a lead bot that routes questions, owner cards for each request, and access levels.

---

## 2. Build order: what removes the most reasons to pick OpenBot

Ranked by user value against effort. Tier 1 items are high value and up to about a week each.

### Tier 1: high value, S to M

| #   | Gap                                                                                                                                                                                                                                                                        | Effort | How to build natively in Forca                                                                                                                                                                                                                                                                                                                                                              |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Finish check + "Keep working" button.** OpenBot notices when an agent stopped before the task was done (OB:`src/backend/agent/finish-check.ts`).                                                                                                                         | S–M    | When a turn ends (F:`src/main/bots/bot-turn-ended.ts`), run a cheap check with a small model. Copy the background runner in F:`src/main/bots/bot-memory-tidy-up-runner.ts`. If the task is not done, show a notice whose button sends a steer message.                                                                                                                                      |
| 2   | **Discord, Telegram and iMessage as automation triggers.** Today Forca triggers only on Slack, GitHub, Linear, webhooks, Gmail and Calendar.                                                                                                                               | S–M    | Add the sources to `AUTOMATION_EVENT_KINDS` in F:`src/shared/automation-event-triggers.ts`. Feed them from F:`src/main/connector-cloud/connector-triggers.ts`, F:`src/main/telegram/telegram-bridge.ts` and F:`src/main/imessage/imessage-bridge.ts` into F:`src/main/automations/automation-trigger-runs.ts`. Gmail already works this way: F:`src/main/google/google-trigger-runtime.ts`. |
| 3   | **Custom OpenAI-compatible endpoints + Ollama / LM Studio detection** for bots (OB:`src/backend/pi-custom-endpoints.ts`, `packages/ui/src/features/custom-providers/`). Forca has this for voice only.                                                                     | M      | Run them through the Pi or OpenCode agent Forca already has. Write the endpoint into its model config at launch (F:`src/main/acp/launch/`). Reuse the dialog F:`src/renderer/src/components/settings/voice/OpenAiCompatibleProviderDialog.tsx`. Detect local servers by checking ports 11434 and 1234.                                                                                      |
| 4   | **Custom ACP agents:** the user adds any ACP program, and a scan finds installed ones (OB:`src/backend/custom-acp-agents-client.ts`, `acp-agent-scan.ts`).                                                                                                                 | M      | Add a `custom-acp` agent kind the user can define, and allow it in F:`src/shared/bots/bot-agents.ts`. Launch it with F:`src/main/acp/launch/` and the generic dialect F:`src/main/acp/acp-dialects/acp-dialect.ts`. Read its models with F:`src/main/acp/discovery/acp-listing-session-models.ts`.                                                                                          |
| 5   | **Ask about the screen.** A system-wide hotkey grabs an area of the screen. The user marks parts or hides them, then asks (OB:`src/main/screen-ask-window.ts`, `src/renderer/src/features/screen-ask/`). Forca has no system-wide hotkey at all.                           | M      | Register an Electron `globalShortcut` in a new module in the main process. Capture with `desktopCapturer`, or reuse F:`src/main/computer/desktop-script/snapshots/`. Open a clear full-screen window for selecting and marking. Send the PNG through the native chat attachments (F:`src/renderer/src/components/native-chat/attachments`). Show the reply in the Agent Dock (item 6).      |
| 6   | **Agent Dock (a floating chat that stays on top) and a fuller tray menu.** OpenBot's tray lists each agent using Computer Use, with Stop (OB:`src/main/agent-dock-window.ts`, `computer-use-tray-menu.ts`). Forca's tray has only Open, Settings, Updates and Quit.        | M      | Add a small always-on-top `BrowserWindow` that shows F:`src/renderer/src/components/native-chat/NativeChatView.tsx` for a chosen bot. Extend F:`src/main/tray/system-tray-menu.ts` and `mac-menu-bar-protocol.ts` with: Ask about the screen, Show dock, and Stop Computer Use for each bot (F:`src/main/computer/computer-provider-lifecycle.ts`).                                         |
| 7   | **Lead routing in rooms.** A lead bot picks who answers and posts "X will answer" (OB:`docs/architecture/channels-and-messaging.md` §328–356). Forca has fixed reply modes only.                                                                                           | M      | Add `{ kind: 'lead', botId }` to `BotGroupReplyMode` in F:`src/shared/bots/bot-group-record-schema.ts`. In F:`src/main/bots/bot-group-delivery.ts`, try mentions first. Otherwise run one short lead turn with no tools that returns member ids. The routing line it posts can be corrected.                                                                                                |
| 8   | **A bot sends work into a room and gets the result back,** and bots can create and edit rooms (OB:`src/backend/channel-request-returns.ts`, `agent/channel-agent-tools.ts`).                                                                                               | M      | Add `orca bot group list / send / create` specs under F:`src/cli/specs/` that call `bots.groups.*`, with session checks like `BOT_ITEM_WRITE_METHOD_NAMES` in F:`src/shared/bots/bot-items.ts`. Send the answer back the way F:`src/main/bots/bot-group-peer-answer.ts` does.                                                                                                               |
| 9   | **One owner per room request, with Continue / Reassign / Cancel cards, plus Archive and Restore for rooms.**                                                                                                                                                               | S–M    | When a room request starts, create a work item for it (F:`src/main/bots/bot-items-writes.ts`). Show the cards in `BotGroupTurn.tsx`, wired to `bots.items.reassign` and `bots.items.cancel`. Stop one item through F:`src/main/bots/bot-group-stop.ts`. Archive is a flag on the record plus a sidebar filter.                                                                              |
| 10  | **WhatsApp** (OB:`packages/whatsapp`, `src/backend/messaging/whatsapp*`).                                                                                                                                                                                                  | M      | Copy the Telegram shape: F:`src/main/telegram/` plus F:`src/main/runtime/rpc/methods/bots-telegram.ts`, which becomes a new `bots-whatsapp.ts`. Use the official WhatsApp Cloud API through F:`cloud/apps/connector-wake`. This avoids the account-ban risk of OpenBot's unofficial linked-device client.                                                                                   |
| 11  | **Email with any provider (IMAP and SMTP):** agent tools, a new-mail trigger and a send step (OB:`src/main/email/`, `docs/architecture/email.md`). Forca has Gmail only.                                                                                                   | M      | Build a new F:`src/main/email/`. Copy the tool shape of F:`src/main/google/google-gmail-read.ts` and `google-gmail-write.ts`, and the polling in `google-trigger-checker.ts`. Add an `email: new_email` trigger. Keep app passwords in F:`src/main/credentials/`.                                                                                                                           |
| 12  | **Backup models across providers.** When an agent hits its limit, it switches to another model or provider (OB:`docs/architecture/providers.md` "Backup models and failover"). Forca switches accounts only within the same provider.                                      | M      | Give each bot an ordered list of backup agents and models. When F:`src/main/rate-limits/` shows a limit and F:`src/main/providers/accounts/automatic-account-switch.ts` has no account left, move to the next ready entry. Move back when the limit resets.                                                                                                                                 |
| 13  | **Safe hand-over in the browser.** The agent uses a saved login or card without seeing it (`list_logins`, `submit_secret`, card fill), and can hand the tab to the user and get it back (OB:`src/backend/browser-card-fill.ts`, `docs/architecture/browser.md` §takeover). | M      | Add agent tools on top of F:`src/main/browser-passwords/browser-password-vault-access.ts` and `browser-password-guest-service.ts`. The "take over / give back" card can reuse F:`src/main/bots/bot-item-question-origin-card.ts`. Show who has control with `browser-pane/agent-cursor/browser-agent-activity-state.ts`.                                                                    |
| 14  | **Phone share extension:** send files or text from any iPhone or Android app into a bot chat (OB:`apps/mobile/modules/share-extension`).                                                                                                                                   | M      | Reuse the attachment staging (`BOTS_ITEM_ATTACHMENT_STAGING_RUNTIME_CAPABILITY` in F:`src/shared/bot-runtime-capabilities.ts`) and the bot chat routes in F:`mobile/src/bots/`.                                                                                                                                                                                                             |

### Tier 2: high value, large

| Gap                                                                                                                                                                                                                                                                                                                                                           | Effort    | Native plan                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard pages.** OpenBot's newest headline feature (v0.84–0.89). An agent writes a saved page of number tiles, charts, tables and buttons. You ask about one part of it. It can refresh on a schedule and be published to the web with a password (OB:`src/backend/dashboard-pages-store.ts`, `dashboard-refresher.ts`, `agent/dashboard-page-tools.ts`). | L         | Save pages in `pages/` in the bot's home folder, reusing F:`src/cli/bots/bot-reply-html-pages.ts`. Render them with F:`src/shared/native-chat/visuals/native-chat-visual-shell.ts` on a new Dashboard tab in the bot's right panel. Refresh them with an automation (F:`src/shared/automations/automation-definition.ts`). Post a "page changed" card from F:`src/shared/native-chat/bot-cards/`. Publishing could ride on the Cloudflare account later. |
| **Spoken replies and voice conversation,** on the desktop and on the phone, with an Action Button and Live Activity (OB:`src/main/voice-speech-service.ts`, `apps/mobile/src/features/voice`). Forca has dictation only.                                                                                                                                      | M–L       | Reuse the model download code in F:`src/main/speech/` (`model-catalog.ts`, `model-manager.ts`, the worker) for a local voice. Add a cloud voice through `openai-compatible-speech-provider-store.ts`. Loop it with dictation (`stt-service.ts`) in the composer. On the phone, build on F:`mobile/src/dictation/` and add an iOS App Intent.                                                                                                             |
| **Humans sharing one room.** Every member reads and posts (OB:`channels-and-messaging.md` §300). Forca rooms belong to the owner only. Bots are shared one at a time.                                                                                                                                                                                         | L         | Add a share list to `BotGroupSchema` using the `BotShareSchema` pattern (F:`src/shared/bots/bot-team-shares.ts`). Reuse the checks in F:`src/main/bots/team-share/bot-share-access.ts` and `teammate-call-admission.ts`. Add a "person" author to `BotGroupMessage`.                                                                                                                                                                                     |
| **Remote desktop from the phone:** see and control the host screen (OB:`src/main/remote-desktop-manager.ts`, `apps/mobile/src/features/remote-desktop`).                                                                                                                                                                                                      | L         | Stream the host screen over the phone relay (F:`mobile/src/transport/relay/`) with the screencast types (F:`src/main/browser/cdp/screencast/`). Send input through the native Computer Use drivers (F:`native/computer-use-*`).                                                                                                                                                                                                                          |
| **Workflow canvas:** a visual graph of agents, conditions and approvals, with versions, export and import (OB:`src/backend/workflows/`, `plans/013-…`). Forca has task graphs and decision gates through the CLI only.                                                                                                                                        | M, then L | First add a "then hand the result to bot X" field to automations (F:`automation-definition.ts`, fired from `automation-trigger-runs.ts`). Later, draw a canvas over F:`src/main/runtime/orchestration/coordinator/` and `decision-gates/`.                                                                                                                                                                                                               |

### Tier 3: medium value

Each one is worth doing after Tier 1. The number in brackets is the effort.

- **Bots and skills**
  - Learning skills on its own: a "Save as skill?" card when work repeats (M). Use F:`src/shared/bots/bot-request-card.ts` and `bot-own-skills.ts`.
  - Usage per bot, cache hit rate and savings against API prices (S–M). Put it next to F:`src/main/claude-usage/worktree-attribution.ts` and map each session to its bot with `bot-home-of.ts`.
  - Compact a chat before its prompt cache expires, and compact idle chats over 200K tokens (S–M). Use F:`src/shared/agent-session/conversation-context/`.
  - Memory review that reads old chats for missed memories (S–M). Also fits the shared-memory nightly review plan.
  - SOUL.md change history with Undo, like `bot-memory-history.ts` (S).
- **Rooms and teams**
  - Memory per room, and a shared rolling summary of the room (M).
  - Access levels on shares (view / chat / manage), an admin role and an audit log (M).
  - Visible wait reasons in rooms, such as "busy in another room" (M).
  - File transfer between bots across paired computers (S–M).
- **Browser and Computer Use**
  - "Teach a task": record the user's clicks into a skill (M).
  - Video recording of a browser tab (S–M).
  - CAPTCHA and Turnstile handling (M).
  - Picture-in-picture of the agent's browser (S–M).
  - A browser profile setting per bot (S).
  - An on-screen cursor and window highlight during Computer Use (M).
- **Integrations**
  - Several accounts on one MCP server (S–M).
  - Start local MCP servers with the managed Node runtime (F:`src/main/node-runtime/`), so they work on a clean machine (S). This needs a check first.
  - A bigger app catalog paired with skills (S per entry).
  - Live Bitwarden and 1Password vaults for agent logins (M).
- **Clients**
  - An Obsidian plugin that chats over the relay (M).
  - Phone: widgets, Live Activities, Shortcuts and App Intents, and a Face ID app lock (S–M each).
- **Hosting**
  - A published Docker image built from F:`config/docker/headless-pairing/Dockerfile` with `orca serve --supervise` (S–M). This also makes the Coolify box easy.
  - Export or import a whole server (M).
- **Small items**
  - Fixed output steps in automations: reply, react, post or email without an agent turn (M).
  - Shared tables that all bots can use (M).
  - A per-bot default for busy-message mode (S).
  - Backup model reasoning effort (S).
  - Proxy per browser profile (S).

### Skip, or do last

- **Not useful for a personal fork:** billing, credits and a status page. A public agent marketplace is in the same group (M, Med), unless Forca grows a community.
- **Rare devices and platforms:** Apple Watch, CarPlay, Nix, Umbrel, ECS, an AppArmor profile, a Xvfb server display, and hosting many tenants on one Mac.
- **Little gain:**
  - outside memory services such as Mem0 (Forca's own memory is already stronger)
  - a `.ics` feed of routines, pinned messages, and emoji reactions in the app
  - an extension that replies on X
  - Webhook extras: own domain, `whsec_` format.
  - An Arabic and Hebrew UI, which needs right-to-left layout work.
- **Already planned elsewhere:** a theme palette for the whole app (today it covers the terminal only) and app self-update (switched off on purpose in F:`src/main/fleet/fleet-updater.ts`).

---

## 3. Area by area

`Has` rows are listed briefly. Gaps are in section 2.

### 3.1 Agent core

**Forca has:**

- chat-driven creation (F:`src/cli/bots/bot-create.ts`, `bot-proposal.ts`)
- avatars (F:`AvatarGenerateFace.tsx`)
- a home folder per bot (F:`bot-home-workspace.ts`)
- memory with sources, history and Undo (F:`src/shared/bots/bot-memory-*.ts`)
- skills (F:`bot-own-skills.ts`)
- automations with check scripts, quiet runs, failure reports and session reuse (F:`src/main/automations/`)
- waits (F:`bot-waits.ts`)
- a chat tree and side chats (F:`bot-chat-tree-*.ts`, `/btw`)
- native fork of Claude and Codex chats (F:`use-native-chat-fork.ts`)
- context use shown by category
- a queue stored in a journal, with pause, move, edit and crash recovery (F:`src/main/native-chat/agent-session-journal/queued-messages/`)
- busy-message mode
- templates and zip import and export
- a permission mode per bot
- three notification switches per bot
- suggested next messages, and chat titles made automatically

**Forca is ahead on:**

- **Memory:** sources, history and Undo, a nightly tidy-up, and recovery of lines a chat dropped. OpenBot keeps a flat list capped at 128–512 entries.
- **Branching:** OpenBot's plan 010 puts off native forks.
- **Work items:** each has an owner, questions, waits on pull requests, and workers in worktrees.
- **Connections per bot:** each bot can have its own Slack app, Linear, GitHub, Discord, Telegram and Feishu.
- **Usage limits:** a chat continues on its own after a limit resets.

### 3.2 Teams and rooms

**Forca has:**

- rooms with many bots (F:`bot-group-record-schema.ts`, `BotGroupChat.tsx`, and on the phone)
- @mentions and handoffs between bots (F:`bot-group-mentions.ts`)
- questions between bots, with replies they wait for (F:`bot-group-peer-requests.ts`)
- Stop for the whole room, room automations and images
- orchestration send, reply, ask and interrupt
- a lasting mailbox
- `orca bot list`
- bots that act for a member and keep that member's limits (F:`bot-conversation-acts-for.ts`)
- removing a member's devices and sessions

**Forca is ahead on:**

- bots on paired computers in the same room (F:`bot-group-remote*.ts`)
- threads inside a room that start every member fresh
- work items as a board
- orchestration with task graphs and worktrees
- a live view where a teammate watches the owner's shared bot workspace
- a "Who can ask" list per connector

### 3.3 Integrations

**Forca has:**

- Slack (F:`bots-slack.ts`, `slack-mirror.ts`)
- Discord (F:`connector-discord-cloud-client.ts`)
- Telegram (F:`src/main/telegram/`)
- agents that post on their own (F:`connector-act.ts`)
- Approve and Deny buttons inside chat-app threads
- signed webhooks with filters and history (F:`src/main/webhooks/`)
- MCP with OAuth sign-in and token revoke (F:`src/main/mcp-servers/`)
- a local scripts API (the `orca` CLI)

**Forca is ahead on:**

- iMessage and Lark/Feishu
- 21 GitHub and 4 Linear trigger kinds
- native Composio, with its events as triggers
- native Gmail, Calendar, Docs, Sheets and Drive
- project secrets from AWS and 1Password
- a marketplace for app UI plugins
- Jira, GitLab, Bitbucket, Gitea and Azure DevOps

### 3.4 Browser, screen and voice

**Forca has:**

- a persistent agent browser with about 60 commands (F:`src/main/browser/agent-browser/`)
- egress through other machines
- cookies with import
- an element picker that reads React source and picks several elements at once
- an animated agent cursor
- Computer Use with its own drivers on all three systems (F:`native/computer-use-*`)
- keep-awake while agents work
- dictation that runs locally or in the cloud, with a clean-up pass on the text
- HTML visuals and MCP Apps inside chat
- notifications with away rules and push

**Forca is ahead on:**

- Chrome extensions, passkeys, and certificate settings in the browser
- request interception and network capture
- device emulation
- Computer Use that runs in the background without taking the mouse

### 3.5 Platforms and providers

**Forca has:**

- 25 bot agents, covering every agent OpenBot lists except Mistral Vibe, which works only in terminals (F:`src/shared/bots/bot-agents.ts`)
- usage and limit readings
- agent CLI downloads and updates
- a systemd or launchd server via `orca serve service install`
- install over SSH from the desktop app
- a web client served by each host
- a resource gauge
- remote diagnostics and updates
- bots on the phone
- diagnostics export with private data removed, and telemetry you can turn off
- AppImage, deb and rpm packages, Windows, and WSL

**OpenBot is ahead on:**

- a one-line `curl | sudo bash` server install
- a published Docker image
- an account that finds all your servers from one public web URL
- 17 languages against Forca's 11

---

## 4. Notes for the next comparison

- OpenBot ships almost daily, so this list will drift. Run the comparison again every few weeks.
- Fastest way to see what is new: pull only the `### Added` bullets from `OB:CHANGELOG.md`, which is about 19,600 lines, with awk. Do not read the whole file.
- The open checks from the first pass are answered in section 5.8.
- Fastest way to list every user-facing OpenBot feature: OB:`packages/i18n/src/messages/en/*.ts`, about 12,600 short lines. The site pitch is in OB:`packages/i18n/src/messages/en/sitePage.ts`. The comparison pages are in OB:`apps/auth-api/src/content/compare/`.
- Related plans already in progress here:
  - F:`fleet/plans/shared-memory.md`, which covers the nightly memory review.
  - F:`fleet/plans/task-trackers.md`.
  - F:`fleet/research/openwork-vs-forca.md`, whose list overlaps with this one on Microsoft 365, office files and calendar triggers.

---

## 5. Second pass (2026-12-13, evening)

There were three more passes:

- **Fable.** An independent review that started from the code and the user interface. It read the earlier report only after writing its own findings.
- **A full changelog sweep.** It went through all 1,306 `Added` bullets across 149 releases. About 795 were already covered, 215 were business or hosted-service items, and about 110 were new.
- **A roadmap and pitch pass.** It read the unreleased notes, plans, site copy and comparison pages, and answered the open checks.

The main corrections were checked again by hand.

### 5.1 Corrections to sections 1–3

| Earlier claim                             | Correct fact                                                                                                                                    | Proof                                                                                                                                                                   |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Forca is ahead with an Android app        | OpenBot has Android and Wear OS too                                                                                                             | OB:`apps/mobile/app.json` (platforms ios, android), `apps/mobile/wear/`                                                                                                 |
| OpenBot runs every agent with full access | Full access is only the default. Each agent can be "workspace only", and the macOS process is confined.                                         | OB:`packages/contracts/src/ipc-agents.ts` (`AGENT_ACCESS_MODES = ["full","workspace"]`), `src/backend/process-confinement.ts`, `src/backend/agent/workspace-sandbox.ts` |
| Forca's permission modes make it safer    | Forca asks before actions (approval modes), but OS confinement is Codex only. For other agents, OpenBot's containment is stronger.              | F:`src/shared/bots/bot-access-reach.ts` ("only Codex sets one")                                                                                                         |
| Forca needs no account                    | Not for bots. Slack, events and sharing need an Orca cloud sign-in (`connector.orca.dev`). This is also a risk for the fork.                    | F:`src/renderer/src/components/bots/BotCloudSignInNotice.tsx`, en.json `"Signed out of Orca · Slack, events, sharing off"`                                              |
| Forca is ahead on branching               | Both apps have it. OpenBot ships "Branch from here" as a side thread with copied history. Only native Claude and Codex forks are put off there. | OB:`packages/ui/src/features/conversation/threads/BranchDivider.tsx`, `plans/010-…`                                                                                     |
| Custom endpoints: voice only              | Forca also honours a Codex config that names Ollama or LM Studio. The gap is the UI and detection.                                              | F:`src/main/codex/structured/launch/codex-model-provider-config.ts`                                                                                                     |
| Forca is ahead with Chrome extensions     | True inside Forca's own browser. But OpenBot ships its own extension for the user's real Chrome, and Forca has none.                            | OB:`apps/browser-extension/`                                                                                                                                            |

### 5.2 Revised build order (replaces section 2)

**Tier 0: fix first (bugs and trust)**

| Item                                                                                                                                                                                                                                                           | Effort   | Notes                                                                                                                                                                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MCP servers fail on a Mac without Node.** Forca starts local MCP servers with the login-shell `PATH`. It never uses its own pinned Node, so `npx`-based servers fail with "`npx` wasn't found". OpenBot fixed this by shipping Bun (OB:`plans/003-…`, done). | S        | Fix: when `npx` or `node` is missing, put the pinned Node folder on `PATH`. Places: F:`src/main/mcp-servers/shared-process/shared-mcp-processes.ts:86-111`, F:`src/main/node-runtime/pinned-runtime-materializer.ts`, F:`src/main/bots/bot-tools-claude.ts:81` |
| **Orca cloud dependency.** Slack, events and sharing for bots stop working without an Orca cloud sign-in.                                                                                                                                                      | Decision | Choose: keep upstream's cloud, or self-host the connector service (`cloud/` in the repo) on the user's own Cloudflare account. This decides how safe the fork is long term.                                                                                    |

**Tier 1: high value, a day to a week each, in this order**

| #   | Item                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Effort | Source             |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------ |
| 1   | **Bot-first first run.** After install, offer "Create your first bot", with everyday starter ideas and a free path that needs no sign-in. Download the agent _before_ the first failure. OpenBot gets there in two clicks (OB:`src/renderer/src/features/onboarding/FirstRunChoice.tsx`, `packages/ui/src/features/agents/FirstAgentSetup.tsx`). Forca's onboarding never mentions bots, and its agent download appears only after a bot fails (F:`src/renderer/src/components/bots/BotSetupInstall.tsx`). | M      | Fable              |
| 2   | **Finish check + "Keep working"** (section 2, #1)                                                                                                                                                                                                                                                                                                                                                                                                                                                          | S–M    | first pass         |
| 3   | **Visible wait reasons**, such as "uses the browser before X" or "at its usage limit until 14:00". Moved up from Tier 3: it is cheap and builds trust (OB:`packages/i18n/src/messages/en/channel.ts`, `queue.ts`).                                                                                                                                                                                                                                                                                         | S      | Fable              |
| 4   | **Dashboard pages.** Moved up from Tier 2 and re-sized from L to M. Forca already has HTML replies, the visual shell, automations for refresh and artifact publishing (F:`src/main/artifacts/artifact-publisher.ts`).                                                                                                                                                                                                                                                                                      | M      | Fable              |
| 5   | **Desktop presence pack:** a system-wide hotkey for "Ask about the screen", the floating Agent Dock, a fuller tray menu, and a status strip with reply, answer and stop (OB:`src/main/dynamic-island-window.ts`).                                                                                                                                                                                                                                                                                          | M each | first pass + sweep |
| 6   | **Reliability for unattended bots:** backup models across providers, plus "spread" across all accounts of a provider, not only switching at the limit (OB:`src/backend/agent/provider-accounts.ts`)                                                                                                                                                                                                                                                                                                        | M      | first pass + sweep |
| 7   | **Custom OpenAI-compatible endpoints + Ollama / LM Studio detection**                                                                                                                                                                                                                                                                                                                                                                                                                                      | M      | first pass         |
| 8   | **Discord, Telegram and iMessage as automation triggers**                                                                                                                                                                                                                                                                                                                                                                                                                                                  | S–M    | first pass         |
| 9   | **Secrets pack:** a protected secret form in chat (a pasted key goes to the vault), and a vault for API keys, cards and two-step (TOTP) codes. Agents use them without seeing them, with take-over and give-back of the browser tab (OB:`src/backend/vault-items.ts`, `password-vault.ts`, `packages/ui/src/features/conversation/ui-blocks/`).                                                                                                                                                            | M      | sweep + Fable      |
| 10  | **Spoken replies on the desktop** through a cloud voice. This is split from full voice chat, which stays in Tier 2.                                                                                                                                                                                                                                                                                                                                                                                        | M      | Fable              |
| 11  | **Rooms:** lead routing, owner cards (Continue, Reassign, Cancel), bots sending work into a room, Archive                                                                                                                                                                                                                                                                                                                                                                                                  | M      | first pass         |
| 12  | **Email drafts and workflow steps.** OpenBot's next release adds a "New email" trigger and an "Answer new email" template that drafts replies (OB:`changelog.d/t3-email-workflow-blocks.md`). Forca can get there first on Gmail with a "save reply as draft" step on F:`src/main/google/google-trigger-runtime.ts`.                                                                                                                                                                                       | S      | roadmap            |
| 13  | **WhatsApp**, through the official Cloud API                                                                                                                                                                                                                                                                                                                                                                                                                                                               | M      | first pass         |
| 14  | **Cards in chat:** setting and connect cards (a reply opens the exact setting, or a "connect this app" card), and form, confirm and choice blocks for _any_ agent, not just Claude and Codex (OB:`src/backend/agent/setting-links.ts`; F today: `src/renderer/src/components/native-chat/prompts/NativeChatQuestionCard.tsx`, Google cards only in `GoogleSetupConnectCards.tsx`)                                                                                                                          | S–M    | sweep + Fable      |

**Tier 2: high value, large**

- **"Workspace only" OS sandbox for all agents.** It has a folder allow list and an exclude list per bot. OpenBot has it. Forca limits only Codex. (M–L)
- **Humans sharing one room.** (L)
- **Workflow canvas.** Start with chaining automations ("then hand the result to bot X"). (M, then L)
- **Own Chrome extension.** A side-panel chat, and agents working in the user's real Chrome tabs with allow rules per site (OB:`apps/browser-extension/src/BrowserSharing.tsx`). (L)
- **Voice chat on the phone.** (L)
- **Site memories.** The bot remembers how each website works, with a "Learn from my browsing" switch (OB:`src/backend/browser-host.ts`). (M)
- **Remote computer access with approval for each action.** This is coming in OpenBot: agents on a server use the member's own computer and ask before each action (OB:`changelog.d/t3-remote-computer-access.md`). Forca's paired computers are close. (M)

**Tier 3: medium value**

Each item has its effort in brackets. Some items were moved down from Tier 1; this is noted where it applies.

- **Agents and providers**
  - Custom ACP agents. Moved down: Forca already has 25 bot agents. (M)
  - Plan card before long tasks for every agent. Today only Claude has it. (M)
  - Agents get the user's location on request. (S)
- **Phone**
  - Share extension. Moved down. (M)
  - Face ID app lock. (S)
  - Widgets, Live Activities and Shortcuts. (S–M each)
- **Email**
  - Any-provider email (IMAP and SMTP). Moved down: Forca has native Gmail. (M)
- **Organising bots and their work**
  - Sidebar folders, pins and a hidden group for bots and rooms. Moved up from low value. (S–M)
  - Schedule page: a day, week or month calendar of all automations with past results. F:`src/shared/automations/scheduling/automation-schedule-calendar.ts` already works out the run times. (S–M)
  - Library page: every file from all bot chats, with folders. (M)
  - A list of programs each bot left running, with Stop. (S–M)
  - Short step labels written by the agent, also shown in "Working on it…" posts in chat apps. (S–M)
  - A tool that lets a bot search its own other chats, built on F:`src/main/bots/bot-chat-search-host.ts`. (S)
- **What agents can read and make**
  - Agents watch online videos (YouTube and others). (S–M)
  - Word and Excel previews. (S–M)
  - Image and video generation in chat, with an approval card. (M)
  - Built-in chart types in replies. (S–M)
- **Apple and network**
  - Apple apps for agents: Calendar, Contacts, Mail, Notes and Reminders. (M)
  - Private network mode: reach Forca only through Tailscale or the same Wi-Fi. (M)

**Moved to "skip"**

- **Remote desktop from the phone.** Forca's phone app already reaches terminals, chats and the browser.
- **The full Email page:** rules, templates, signatures, aliases and undo send. (L)
- **Low-value extras:** CRM, a year recap video, payments from a crypto wallet, and Apple Health.

### 5.3 Design ideas to copy, even where Forca has the feature

Each item names OpenBot's version first, then what Forca does today where that matters.

- **Everyday starter ideas.** OpenBot's create screen suggests Inbox Helper, Trip Planner, Shopping Scout and Learning Coach (OB:`packages/i18n/src/messages/en/agent.ts`). Forca's templates are only for work: coding, releases, support and on-call.
- **Bot settings in four plain groups: Brain, Knows, Does and Rules** (OB:`en/agentSettings.ts`). Forca's bot settings are one flat list.
- **Undo instead of "Are you sure?".** Deleting an agent shows an Undo toast (OB:`packages/ui/src/features/agents/AgentDeleteUndoToast.tsx`).
- **A mode for each memory.** Each memory can be "Use in every chat", "Used when relevant" or "Let the agent decide". Each is also labelled "Learned automatically" or "Added manually" (OB:`en/memory.ts`).
- **Empty states that sell the result.** The routines empty state shows example outcomes such as "inbox zero by 9:04" (OB:`packages/ui/src/features/conversation/RoutineCalendarEmpty.tsx`).
- **Routine rules written as plain questions.** For example, "At the limit: wait or skip?" and "App was closed: skip or run once?". Results sent to chat apps show whether they arrived, with a "Send again" button.
- **More queue actions.** A queued message can steer the running turn now, or "Run in new thread".
- **An error boundary for each chat row** (OB:`ChatRowBoundary.tsx`). One broken message does not blank the whole chat.
- **Time zone and daylight-saving notices for routines**, with an offer to move them.
- **Safe quit.** "Hold ⌘Q to quit while agents work" (OB:`src/main/quit-shortcut.ts`). After 3 failed starts, a recovery window opens (OB:`src/main/start-recovery-window.ts`).
- **Chat header and bubbles.** The header shows the bot's title, for example "Brock · Store manager". Your bubbles take the bot's colour.
- **Visible instruction changes.** The chat says "Updated its instructions" when a bot changes them. The instructions file has a formatted view.

### 5.4 Polish list

Each item is small, under a day. Together they make OpenBot feel finished.

- **Messages**
  - Delete a message (F search `deleteMessage`: nothing found).
  - Mark a single message unread.
  - Click a quote to jump to the original.
  - A "Wrap long lines" button on code blocks.
  - Copy a table as CSV.
  - Image files named in a reply show as previews.
- **Composer**
  - Lists continue on Enter.
  - Tab and Shift+Tab indent list items.
  - A pasted image sits at the cursor.
  - Click an attached image to see it before sending.
- **Uploads:** a progress bar for each file, and a failed file stays with a Retry button.
- **Image viewer:** swipe between images, a thumbnail strip, double-click to zoom, and a gallery for messages with several images.
- **Sidebar**
  - Tabs for All, Unread and chosen folders.
  - Unread chats first.
  - Back and Forward between chats.
  - A name card when you point at an avatar.
- **Side panel:** drag tabs to reorder, split into up to 3 groups, and add a Terminal tab.
- **Webhooks:** a "Send test event" button (nothing found in F:`src/main/webhooks`).
- **Resources:** an alert sent to a chosen person when disk, memory or CPU passes a set level. Forca already has the gauge.
- **Looks:** chat backdrops, GIF avatars, more avatar shapes, and an interface size slider (67–200%).

### 5.5 Coming soon in OpenBot (`changelog.d/`, open plans)

| Coming                                                                                 | Get ahead?                        |
| -------------------------------------------------------------------------------------- | --------------------------------- |
| Agents on a server use the member's computer, with approval for each action            | Yes. See Tier 2.                  |
| Email workflow blocks and an "Answer new email" template; the Email page on by default | Yes. See Tier 1 #12.              |
| Faster voice calls, with simple questions answered by GPT inside the call              | Later. See Tier 1 #10 and Tier 2. |
| Obsidian sidebar chat                                                                  | No. A niche audience.             |
| CRM (experimental), Live Activity "step N of M", the hosted "100x" scale work          | No.                               |

### 5.6 How OpenBot sells itself, and what Forca can claim

Sources:

- Site copy: OB:`packages/i18n/src/messages/en/sitePage.ts`.
- 16 comparison pages, against Hermes, Manus, Devin, OpenClaw, Claude Cowork and others: OB:`apps/auth-api/src/content/compare/`.

**Pricing:**

- Free, with every feature, for personal and noncommercial use.
- Work use needs a paid licence (PolyForm Noncommercial 1.0.0).
- Hosted servers cost €30, €50 or €100 a month for 1, 5 or 10 members (OB:`packages/contracts/src/billing.ts:44-115`).

**Claims Forca can make today:**

- A team of agents with names, instructions, workspaces and handoffs.
- "Use the AI plan you have." Forca supports the same agents, except Muse Code and Mercury.
- Your data stays on your computer.
- Free, and open source. Forca's case is stronger: MIT allows work use.
- Keeps the computer awake while agents work.
- iPhone, Android and web apps that work without a VPN.

**Claims Forca cannot make yet:**

- Add any ACP agent, OpenAI-compatible endpoint, Ollama or LM Studio.
- People and agents in shared channels.
- A visual workflow builder.
- A backup model on another provider.
- Private network mode.
- A phone app lock.
- Agents fill cards without seeing them.
- WhatsApp.
- Live voice.
- 17 languages.
- A Chrome extension.
- Roles for each agent: view, chat or manage.
- Hosted servers that run 24/7.

**Partial claims:** "change the provider, keep the agent" (an in-chat provider switch keeps the chat) and automatic compaction.

**Where Forca can turn the safety story around:** Forca asks before actions, and OpenBot does not. Adding a "workspace only" sandbox for all agents (Tier 2) would give Forca both.

### 5.7 Where Forca _is_ ahead (confirmed in both passes)

- **Agents:** 25 bot agents and about 47 terminal agents.
- **Computer Use:** Forca's own drivers, which work in the background.
- **Browser depth:** extensions, passkeys, cookie import, request interception and an element grab that reads React source.
- **Connections:** iMessage and Lark, 21 GitHub and 4 Linear trigger kinds, Composio, and native Google tools.
- **Work:** work items, orchestration with worktrees, and rooms that include bots on paired computers.
- **Memory:** sources, history and Undo, plus a nightly tidy-up.
- **Queue:** a crash-safe queue that keeps working after a crash.
- **Hosts:** SSH and WSL hosts, plus deb and rpm packages.
- **Licence:** MIT.
- **Switching:** Forca already imports bots from OpenBot, OpenClaw and Hermes (F:`src/main/bots/bot-import-sources.ts`). This is a ready switching path, and it is worth advertising.

### 5.8 Open checks, answered

- **`@everyone` in rooms: works for people.** It expands to all members (F:`src/shared/bots/bot-group-mentions.ts:21,68-74`). A bot that writes `@everyone` reaches no one (lines 138–141). `@all` is not supported.
- **The resources popover shows CPU and memory** (F:`src/renderer/src/components/status-bar/resources/popover/resource-usage-metrics.tsx:57-95`).
- **F:`mobile/src/bots/MobileBotComputerPage.tsx` is a read-only info page.** It shows the computer, the account and the folder. It is not a remote screen.
- **MCP servers do not use the managed Node.** They will fail on a clean Mac. See Tier 0.
