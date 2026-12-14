# Plan: bot-first first run

Today a new Forca user finishes onboarding and never hears about bots. Their first bot is at best
3 clicks away in the sidebar, and only if the agent it needs is installed and signed in. OpenBot
gets a new user to a talking agent in about 5 clicks, but it makes them sign in to an OpenBot
account by email first (`fleet/research/openbot-vs-forca.md`, section 5.2, Tier 1 #1).

Goal: **from the end of onboarding to a bot that is talking to you, in 2–3 clicks, with no
account.** If the computer has no AI agent signed in, offer a free path.

Upstream status: fork only. All new screens live in `src/renderer/src/fleet/first-bot/`.
Upstream files get two small marked seams.

## What already exists (and is reused)

- **Bot creation.** The RPC `bots.create` needs only a `name`
  (`src/shared/rpc-contract/bots-lifecycle-params.ts:51-91`). A new bot starts its first turn by
  itself (`BOT_CREATED_KICKOFF`, `src/shared/bot-created-kickoff.ts`), so it already speaks
  first. Opening the bot afterwards: `openCreatedBot` (`components/bots/bot-create-open.ts`).
- **Default agent.** `newBotAgent` picks the host default, else the first ready agent in priority
  order (`src/shared/bots/bot-agent-choices.ts:119-159`).
- **Agent readiness.** Each agent reports `available`, `installable` or `missing`
  (`agent-session-agent-availability.ts`). The bot menu reads it through
  `useAgentMenuObservation(..., { offerAgentSetup: true })`.
- **In-app install.** Forca installs 9 agent CLIs itself, with no terminal: claude, codex,
  opencode, opencode2, cursor, copilot, grok, kimi and omp (`managed-agent-cli-registry.ts:30-40`).
  The UI hook is `useManagedRuntimeInstall` (used by `BotSetupInstall.tsx`).
- **Sign-in.** It is only checked when a launch fails (`native-chat-sign-in-notice.ts`), and the
  sign-in strip then retries by itself.
- **No Orca account needed.** Creating, chatting and schedules work signed out. Only Slack,
  GitHub, Linear and webhooks need Orca Cloud (`BotCloudSignInNotice.tsx:27-34`).
- **Empty state.** The sidebar shows a "Your AI teammate" card with New bot and Skip when there
  are no bots (`SidebarBotsEmptyState.tsx`).

## The flow

1. The user finishes onboarding as today: agent surface, agent, theme, integrations, notifications.
2. Instead of closing to an empty window, Forca opens **"Meet your first bot"**, a full-window
   screen in the same style as onboarding.
3. **Pick a brain**, one row each, sorted for this computer:
   - Agents that are installed and ready come first ("Claude · ready").
   - Agents Forca can install itself come next ("Codex · Forca installs it").
   - The row **"Use free models · no account needed"** uses OpenCode's free models, if the check
     in phase 0 confirms they work signed out.
   - Picking a row that needs a download starts it at once. The screen goes on while it downloads.
4. **Pick a starter**, or skip. These are cards that fill in a name, a purpose, a face and a
   colour:
   - Everyday: Inbox Helper, Trip Planner, Personal Organizer, Writing Partner, Learning Coach.
   - Work, from the existing template catalog, only those that need no setup: Code Reviewer,
     Release Notes.
   - The name and purpose stay editable. "You can change all of this later."
5. **Create.** Forca makes the bot and opens its chat. The bot speaks first, as it already does.
   The welcome offers three first tasks that fit the bot's role (phase 2).
6. **Skip** is always there and closes the screen. The sidebar card still offers New bot later.

That is 2 clicks with a ready agent (a row, then Create), or 3 with a starter card.

**Existing users** never see this screen: it only follows onboarding. The sidebar empty-state
card's **New bot** button opens the same screen for anyone who has no bots.

## Seams in upstream files

| File                                                                                                       | Change                                                                                                       |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `src/renderer/src/components/onboarding/use-onboarding-flow-actions.ts` (`complete()`, about lines 95–101) | After the existing completion, call `openFirstBotScreen()` from `fleet/first-bot` when the user has no bots. |
| `src/renderer/src/components/bots/SidebarBotsSection.tsx` (about line 347)                                 | The empty-state card's `onNewBot` opens the same screen.                                                     |

Both get a `// Forca fork:` comment and a row in `fleet/SEAMS.md`.

## Phases

- **Phase 0: check the free path (S, half a day).**
  - Install the managed OpenCode on a clean profile.
  - Run one turn on a `*-free` model with no sign-in.
  - Note the download size, the time to the first reply, and any country limits.
  - If it fails, drop the free row and show only ready and installable agents.
- **Phase 1: the screen (M).**
  - The brain rows, the starter cards, name and purpose, Create and Skip.
  - The two seams, and the empty-state hook.
  - Unit tests for row sorting and the draft built from a card.
  - An e2e test that walks from the end of onboarding to the open bot chat.
- **Phase 2: the welcome turn (S).**
  - A bot made from this screen gets a kickoff that greets the user in their app language.
  - It then offers three short first tasks for its role, as reply buttons, using Forca's
    existing bot reply choices.
- **Phase 3: polish (S).**
  - Each blocked button says why ("Codex is still downloading").
  - A failed download retries from the same row.
  - An installed agent that isn't signed in shows the existing sign-in strip inside the screen.

## Decisions (founder, 2026-12-13)

1. **Where it opens:** a screen right after onboarding, and from the sidebar's empty-state card.
   It is not a new onboarding step.
2. **The free row:** ship it only if the phase 0 check passes.
3. **Starters:** everyday and work, mixed.

## Phase 0 result (2026-12-13): passed

- The binary was OpenCode 2.5.1, the same one Forca's managed install downloads. It comes from
  the ACP registry, and its sha256 checked out. The download is 118 MB; unpacked, it is 238 MB.
- It ran with an empty home folder and no API keys in the environment.
  - `opencode models --standalone` listed 11 free models.
  - `opencode run --standalone` replied on `opencode/deepseek-v4.1-flash-free` in 8 s, and on
    `opencode/big-pickle` in 11 s.
- The free list changes. OpenBot's pinned free models (`beam-free`, `glm-5.3-flash-free`) are not
  in today's list. So the screen must **read the list live** (`opencode-model-catalog-listing.ts`)
  and pick a model whose id ends in `-free`, or `big-pickle`. It must never hard-code one.
- A bot is pinned to that model with `bots.create({ agent: 'opencode', launch: { model } })`.
- Not yet proven: a full bot chat through Forca's ACP launch while signed out. The phase 1 e2e
  test covers it.
- Use `--standalone` in any check: without it, OpenCode 2 starts a background service.

## End-to-end check and phase 3 (2026-12-14)

**The real app, run with Playwright on a fresh, isolated profile:** onboarding ran through its
steps, then "Meet your first bot" opened.

- The rows listed four installed agents (Claude, Codex, Copilot and Qwen Code), then four Forca
  can download (Grok, OMP, OpenCode 2 and Kimi), then the free row.
- Picking Claude and Trip Planner, then pressing Create, made the bot and opened its page.
- Claude wasn't signed in there, because the test home folder is empty. The bot page showed
  "Start Claude Code: Claude isn't signed in" with **Sign in** and **Try again**. So the
  sign-in strip already follows Create, on the bot's own page.
- Forca can't know whether an agent is signed in before it launches. Rows now say "Installed on
  this computer", not "Ready".

**Bugs found and fixed in first-bot:**

- The app's tips tour ("New agents start here") was drawn over the screen. The screen now holds
  tours back while it is open (`setContextualToursBlockingSurfaceVisible`), and it sits on
  onboarding's layer (`z-[100]`).
- A starter's mascot was sent as a bare id (`G1`), so the bot showed the letters "G1". It is
  now sent as `mascot:G1`.

**Phase 3 done:**

- Each blocked Create says why in one line, including a failed download ("Codex didn't
  download. Pick it again to try again.").
- A failed row shows the host's error in red, and picking it again retries the download.
- The row rules live in `first-bot-row-state.ts`, with tests.

**Free path: fixed and passed (2026-12-14).**

- The bug: Forca's own OpenCode install failed its check after unpacking. OpenCode 2.5.1 prints
  `--version` with colour codes (`\x1B[1mopencode\x1B[0m \x1B[2mv\x1B[0m\x1B[1m2.5.1…`), and
  `parseCliVersion` would not take a version right after the `m` of a colour code. This broke the
  managed OpenCode install for every user.
- The fix: `parseCliVersion` (`src/shared/app-lifecycle/identity/app-version.ts`) strips colour
  codes first, with tests that use the real output. It is worth an upstream PR.
- The e2e test then passed with the free row, in 7.8 minutes on a fresh profile with no keys:
  - The download, unpack and check took about 21 s.
  - The row read "Runs on big-pickle through OpenCode".
  - The free bot replied while signed out.
- The phase 2 welcome worked:
  - A one-line hello, and one line on what it helps with.
  - Three first tasks, which came as a question card with a "Type your answer" box. OpenCode has a
    question tool; the kickoff falls back to a numbered list only for agents that don't.
