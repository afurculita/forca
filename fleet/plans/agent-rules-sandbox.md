# One set of rules and one sandbox for every agent

Written 2026-12-14. Status: phase 1 (rules) and phase 2 steps 1 to 5 (macOS sandbox and its website filter, both off by default) are on main, waiting for a test in the app. Steps 6 and 7 are not started.

Tracked in Tasks as the goal **Agent rules and sandbox** (project `forca`): phases LOCAL-163 to LOCAL-168, decisions LOCAL-167, LOCAL-169 and LOCAL-170, checks LOCAL-171 to LOCAL-173, follow-ups LOCAL-174 to LOCAL-182.

## Why

Forca runs about 47 agents. Today its permission modes (Ask, Accept edits, Auto, Full access) only pick each agent's own mode, and each agent enforces that mode itself. Only Codex sessions get a real OS sandbox. "Always allow" and the rules editor (commits `5bd2cad6e`, `401996f98`) work for Claude only.

Goal: rules you write once ("always allow `pnpm test`", "never `rm -rf`") apply to every agent. Then every agent runs in an OS sandbox, so "Auto" is safe for all of them, not just Codex.

Research behind this plan: `fleet/research/codex-vs-forca.md` sections 2 and 4. Three code maps were made on 2026-12-14 (approval flow, process starts, Codex and sandbox-runtime designs). Their key findings are below.

---

## Phase 1: one set of rules for every agent

### Rule format

Same words as Claude's rules, because users already know them and Forca can already parse them (`src/shared/claude/permission-rules/claude-permission-rules.ts`):

| Rule                          | Means                                      |
| ----------------------------- | ------------------------------------------ |
| `Bash(pnpm test:*)`           | shell commands that start with `pnpm test` |
| `Bash(rm -rf:*)`              | shell commands that start with `rm -rf`    |
| `Edit(src/**)`                | file edits under `src/`                    |
| `Read(**/.env)`               | reading any `.env` file                    |
| `WebFetch(domain:github.com)` | fetching from github.com                   |
| `mcp__linear__*`              | any tool of the `linear` MCP server        |

Each rule sits in one of three lists: **allow**, **ask** or **deny**.

How they combine:

- Deny beats ask, and ask beats allow. A deny in any place wins.
- **Deny works in every mode, Full access too**, wherever the agent lets Forca see the call first (see the table below).
- Allow only matters when the agent would ask. It saves a click. It never widens Full access.
- A compound shell command (`a && b`, pipes, `;`) is allowed only when every part is allowed. A deny on any part denies it all. Reuse the shell splitting in `src/main/bots/bot-look-around-shell-syntax.ts`.

### Where rules live

- **All projects:** Forca's own settings (user data). Edited in Settings → Agents → "Rules for all agents".
- **One project:** Forca's project config (`src/shared/project/project-config-types.ts`, resolved by `resolveProjectConfig`). Kept by Forca, not in the repo, so nothing leaks to the team by accident.
- **Import:** one button copies the rules in Claude's settings files into Forca's lists. Claude's files stay as they are, and Claude keeps reading them.
- The existing Claude rules editor stays. The new section sits above it.

### One shared checker

New folder `src/shared/agent-permission-rules/`:

- `normalize`: turns each agent's request into `{ agent, kind: shell | edit | read | fetch | mcp | other, toolName, command, paths, cwd }`.
- `match`: returns `allow`, `ask` or `deny`, plus the rule that matched.
- Pure functions with unit tests. No I/O.

### Where the checker is called

From the approval-flow map. One seam per agent family, because none of them shares a request shape early enough:

| Family                                | Seam                                                                                                                                                                                                                                        | Allow | Deny before run                                                                                                                                                                                                                        |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude chats                          | `canUseTool` in `buildClaudePermissionCallbacks` (`src/main/claude/structured/permissions/claude-structured-inbound-control.ts`) for allow; an always-on SDK `PreToolUse` hook (pattern: `claude-structured-read-only-options.ts`) for deny | yes   | yes, in every mode                                                                                                                                                                                                                     |
| Codex chats                           | `disposeCodexServerRequest` (`src/main/codex/structured/prompts/codex-server-request-disposition.ts`), next to `codexReadOnlyAnswer`                                                                                                        | yes   | when Codex asks (Ask, Auto). For Full access, also write deny rules as Codex `prefix_rule(..., decision="forbidden")` into the managed `CODEX_HOME` rules file. **Check first** that Codex enforces `forbidden` with approval `never`. |
| ACP agents (Gemini, OpenCode, Goose…) | `acpStructuredPermissionHandler` (`src/main/acp/requests/acp-structured-permission-handler.ts`), before the full-access branch; pick the option by its `kind`                                                                               | yes   | yes, also in Forca's Full access (Forca answers for the agent there)                                                                                                                                                                   |
| Claude Code in a terminal             | `answerAgentToolPluginHooks` (`src/main/agent-hooks/.../agent-tool-plugin-hooks.ts`)                                                                                                                                                        | yes   | yes                                                                                                                                                                                                                                    |
| Other terminal agents                 | none: their hooks only report                                                                                                                                                                                                               | no    | no. The pane shows "Rules are not enforced for this agent".                                                                                                                                                                            |

Bots and orchestration workers use these same chat seams, so they get the rules too.

### What the user sees

- **"Always allow" on every agent's approval card**, not only Claude's. It saves a Forca rule for this project. The suggested rule is built from the request (for example `Bash(pnpm test:*)` from `pnpm test --watch`). The user can edit it before saving.
- A line in the chat when a rule answers: "Allowed by rule `Bash(pnpm test:*)`" or "Blocked by rule `Bash(rm -rf:*)`". Click it to open the rule.
- Workers answering for other agents still pick only allow-once or deny. They can never save a rule.

### Phase 1 steps

1. Shared checker with tests (`src/shared/agent-permission-rules/`).
2. Rule storage for all projects and per project, plus RPC methods to read and change them (pattern: `claude-permission-rules-methods.ts`).
3. Wire the Claude, Codex, ACP and terminal seams. Each one is a small commit with tests.
4. "Always allow" for every agent, plus the "answered by rule" line.
5. Settings section "Rules for all agents", with Import from Claude.
6. Codex Full access: write deny rules into `CODEX_HOME` (after the check above).

### What was built, and what changed from this plan

- Code lives in fleet folders: `src/shared/fleet/agent-rules/`, `src/main/fleet/agent-rules/`, `src/renderer/src/fleet/agent-rules/`, and RPC methods in `src/main/runtime/rpc/methods/fleet/fleet-agent-rules.ts`.
- Rules are kept in `~/.orca/fleet-agent-rules.json` on the host that runs the agents, not in the project config. Project rules are keyed by repo id with the project's main folder; a worktree finds them through git's `.git` file and `commondir`.
- Only a person may change rules: `agentRules.change` and `.importClaude` refuse the orca CLI an agent runs.
- Ask rules don't apply in Full access (Full access approves every ask). Deny rules do, except as listed below.
- Codex: a `forbidden` rule is checked before every command in every mode (checked in `codex-rs/core/src/exec_policy.rs` and with `codex execpolicy check`). Only plain-word `Bash(...)` deny rules for all projects go into `rules/forca-agent-rules.rules`, because one Codex home serves many projects and Codex drops a file it can't parse. Codex reads it when a session starts.
- Not enforced: other terminal agents; Claude Code in a Windows terminal (its hook script doesn't wait for an answer); Codex file edits in Auto and Full access (apply_patch never reads rules); Codex project deny rules in Auto and Full access; Codex MCP tool approvals. The pane line "Rules are not enforced for this agent" became a note in the settings section.
- The "Allowed by rule" / "Blocked by rule" chat lines are plain text; opening the rule from them is not built.

---

## Phase 2: an OS sandbox for every agent

### Build our own, borrow the tested parts

- Write Forca's own profile builder in TypeScript, one profile per session. This follows the "native, not embedded" rule.
- Port tested parts from two Apache-2.0 projects, with credit in a NOTICE file:
  - **Codex** (`codex-rs/sandboxing/src/seatbelt.rs`, `seatbelt_base_policy.sbpl`): the `deny default` base, the short list of allowed Mach services, and the hardening (block `TIOCSTI`, block the two `fcntl` calls, block XPC).
  - **Anthropic sandbox-runtime** (`github.com/anthropics/sandbox-runtime`): the list of files that are always protected (`.bashrc`, `.zshrc`, `.gitconfig`, `.git/hooks`, `.git/config`, `.mcp.json`…), the domain-filtering proxy, and the `log stream` trick that finds which command caused a denial.
- Do not depend on sandbox-runtime as a library. It is a 0.0.x beta, one instance per process, has Claude-specific defaults, and on Linux it needs `bwrap`, `socat` and `rg` installed by hand. Forca must never ask for manual installs.

### What a sandboxed agent may do

- **Read:** the whole disk, except denied paths (default: `~/.ssh`, `~/.aws`, `~/.gnupg`, browser profiles, Forca's own credential stores).
- **Write:** the worktree; its outside git folder (`gitdir` and `commondir`, so `git commit` works, unlike Codex); temp folders; the agent's config home (`CLAUDE_CONFIG_DIR` under `claude-profiles/<id>/home`, `CODEX_HOME` under `codex-accounts/<id>/home`, ACP private temp dirs); `chat-scratch` and `agent-session-attachments`; package caches (`~/.npm`, `~/.pnpm-store`, `~/.cache`, `~/Library/Caches`).
- **Never write**, even inside the worktree: the protected file list above.
- **Network:** only through Forca's proxy, which checks each session's allowed domains. The default list has package registries, GitHub, and the agent's own API hosts. Tools that ignore the proxy are blocked, not leaked. (Built in step 5; the proxy does not live only in the main process, see below.)

### Where the sandbox wraps processes

From the process-start map. Nothing in `src/` uses Seatbelt today.

| Process                                                      | Wrap point                                                                                                                                                                                                             |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chat agents (Claude, ACP, Pi…), in the app and in the daemon | `src/main/provider-process/provider-process-spawn.ts` `scopedOwnerSpec` / `installProviderOwnerScope`. Combine it with the existing cgroup wrap. Pass `spec.cwd` to the hook. Also cover the legacy supervised branch. |
| Terminal agents                                              | `src/main/daemon/pty-subprocess/native-pty-spawn.ts` `spawnOnce`, next to `wrapPtySpawnInTerminalScope`. Only when an agent is launched. On macOS, put `sandbox-exec` inside the `/usr/bin/login` wrapper.             |
| Terminal fallback when the daemon is off                     | `src/main/providers/local-pty/local-pty-runtime-spawn.ts`                                                                                                                                                              |
| Shared servers (Codex pool, ACP shared servers)              | When a session is sandboxed, put its worktree in the shared-server key, so each worktree gets its own server.                                                                                                          |
| Shared MCP servers                                           | Not sandboxed in the first version. Marked in the UI.                                                                                                                                                                  |
| Codex                                                        | Not wrapped by Forca. Codex runs its own sandbox, and Seatbelt can't be nested. Forca passes its writable folders and network rules to Codex instead.                                                                  |
| Claude Code                                                  | Forca's sandbox replaces Claude's own sandbox setting, which Forca turns off for sandboxed sessions (Seatbelt can't be nested).                                                                                        |
| SSH, WSL, VMs                                                | orcad on the remote Linux host spawns through the same seams, so it gets bubblewrap there. The install must not sit behind the `!state.isServeMode` check in `main-process-pty-startup.ts`.                            |

### When the sandbox blocks something

- **macOS:** each profile tags its denials. One `log stream` per app reads them. The chat shows "Sandbox blocked writing to `~/.zshrc`".
- **Run outside the sandbox once:** an approval card, like Codex's escalation request. Deny rules from phase 1 still apply.
- **Linux:** go by the exit code and error text, as Codex does.

### Phase 2 steps

1. macOS profile builder, pure, with tests (snapshot the profile text for fixed inputs).
2. Wrap chat agents on macOS (not Codex), behind a setting that is off by default. Test with Claude, Gemini and OpenCode in a real worktree: install, test and commit must all work.
3. Wrap terminal agents on macOS.
4. Show denials in the chat, plus "Run outside the sandbox once".
5. Network proxy with a domain allow list per session.
6. Linux: bundled bubblewrap plus a seccomp helper, including orcad on SSH, WSL and VMs.
7. Turn the default on (see the decisions below).

### What was built in phase 2 (steps 1 to 4), and what changed from this plan

- Code: `src/shared/fleet/agent-sandbox/` (profile builder, denial parser, credits in `NOTICE`), `src/main/fleet/agent-sandbox/` (launch wrap, switch, denial watch), `src/renderer/src/fleet/agent-sandbox/` (the chat line), and the switch in Settings > Agents under "Rules for all agents".
- The switch is "Sandbox agents (macOS, beta)", off by default. It lives in `~/.orca/fleet-agent-sandbox.json`, so the app and the terminal daemon read the same file. When on, it applies in every mode, Full access too (decision 4 is about the default in step 7).
- Paths go into the profile as `-D` parameters. The worktree, gitdir and commondir are found at launch by a small `/bin/sh` step, not by Forca, so no file read blocks Forca's event loop. The home folder and `/` never become a writable root.
- Chat agents: the wrap sits in `provider-process-spawn.ts` and wraps only the agent's command, inside Forca's provider owner, so the owner stays outside. It needs no install in the app or daemon, and covers the legacy supervisor. Codex is never wrapped.
- Terminal agents: only terminals Forca opens to start an agent (not Codex). login(1) stays outermost and the sandbox wraps what it runs, so the shell stays a login shell.
- A sandboxed ACP shared server runs in its chat's worktree, so the key holds the worktree. Claude's own sandbox is turned off through the SDK `sandbox` option. Claude Code in a terminal keeps the user's own setting.
- Also never written: `.zshenv`, `.zlogin`, `.bash_login`, Claude's `settings.json` / `settings.local.json`, and the profile's `settings.json` under `CLAUDE_CONFIG_DIR` (hooks there would run outside the sandbox). Forca's own secrets that can't be read: the e2ee keypair, session authority key, sealed MCP key, Codex accounts, and its browser's cookies and partitions.
- "Run outside the sandbox once" is not per command: Forca can't run one command outside a sandbox that wraps the whole agent. It stops the chat's agent and lets its next start run without the sandbox, once. The start after that is sandboxed again.
- Not covered: shared MCP servers, terminal denials in the UI, `ps` and other setuid tools (Seatbelt blocks them), commit signing through 1Password (`op-ssh-sign` talks to the 1Password app), git over SSH (`~/.ssh` can't be read).
- Checked with real `sandbox-exec`: `FORCA_SANDBOX_E2E=1 pnpm test src/shared/fleet/agent-sandbox/seatbelt-sandbox-exec.test.ts`.

### What was built in phase 2 step 5 (the website filter), and what changed from this plan

- Code: `agent-network-sites.ts` and `agent-network-blocks.ts` in `src/shared/fleet/agent-sandbox/` (site lists, patterns, chat line), and in `src/main/fleet/agent-sandbox/`: `agent-network-proxy.ts`, `-proxy-core.ts` and `-socks.ts` (the proxy), `-address-guard.ts`, `-sessions.ts` (tokens), `-keeper.ts` (who serves the port, the decision) and `-blocks.ts` (chat lines). UI: `AgentNetworkSetting.tsx` in Settings and `AgentNetworkBlockRow.tsx` in the chat.
- **Where the proxy lives (changed from "the main process").** Agents outlive the process that starts them: chat agents can run under the provider relay host or the terminal daemon, and the daemon can hand its terminals to a newer daemon. So every Forca process that starts agents (app, terminal daemon, relay) runs a small keeper. They share one port, saved in `~/.orca/fleet-agent-network/proxy.json`. One of them listens; if it exits, another takes the same port within about 2 seconds, so running agents keep their proxy address. Every copy reads the same files, so any copy answers for any session.
- **The switch:** "Limit websites (beta)", under "Sandbox agents", off by default. It is saved in `~/.orca/fleet-agent-sandbox.json` (`limitNetwork`, `sites`, `projectSites` by repo id with the project's main folder), next to the sandbox switch.
- **A session's list:** defaults (npm, yarn, Node, PyPI, crates.io, Go proxy and sum, RubyGems, GitHub with `*.githubusercontent.com` and `codeload.github.com`), the agent's own API and sign-in hosts (Anthropic for Claude, Google for Gemini, and so on; an agent Forca doesn't recognize gets the common model providers), the user's sites for all projects and for the session's project, and phase 1 `WebFetch(domain:x)` allow rules. `WebFetch(domain:x)` deny rules block, and a deny wins. Patterns follow Codex: `x.com`, `*.x.com` (subdomains), `**.x.com` (both); a bare `*` is refused.
- **Tokens:** each sandboxed launch gets a random token, used as the proxy user name. Its chat, folder and agent are saved in `~/.orca/fleet-agent-network/sessions/`, which sandboxed agents can't read. No token, an unknown token or an unlisted site is refused (fail closed). If no port is known at launch, the agent gets a closed port, so no internet.
- **The profile (changed):** outbound TCP may reach only localhost (any port), not only the proxy port: Forca's agent hooks and tool relay listen on 127.0.0.1, and agents test their own dev servers. Binding is allowed on any address (dev servers that listen on `::`). Unix sockets are allowed. Everything else, including UDP and QUIC, is blocked by Seatbelt.
- **Variables:** `HTTP_PROXY`, `HTTPS_PROXY`, `ALL_PROXY` (SOCKS5 on the same port) and `NO_PROXY=localhost,127.0.0.1,::1`, also in lower case, plus `NODE_USE_ENV_PROXY=1` (Node 24+ fetch ignores proxy variables without it). They are set inside the sandbox with `env(1)`.
- **Address check:** an allowed name that resolves to loopback, link-local (169.254.169.254), multicast, this Mac's own addresses or a cloud metadata address is refused, and the proxy dials the address it checked.
- **Chat line:** "Sandbox blocked a connection to `example.com`" with "Allow this site". It adds the site to the chat's project list (all projects when the folder is not in a known project). New connections pass at once; the agent doesn't restart. A site blocked by a deny rule or by the address check gets a line without the button. Terminal agents' blocks are not shown (no chat).
- **Codex:** not wrapped. Codex has its own network proxy and permission profiles (`[permissions.<name>.network]` with `domains` allow and deny, chosen by `default_permissions`). Forca could write its list there. Not built: it needs a profile per project in a shared Codex home.
- **Not covered:** programs that ignore proxy variables (Java without flags, some native tools) are blocked, not filtered. A local program that forwards traffic (a local proxy or VPN helper) is reachable, because localhost is open. git over SSH stays blocked. If another program takes the port, Forca picks a new one for new agents; agents already running lose the internet until they restart. Agent detection for API hosts is by command name.
- Checked with real `sandbox-exec` and the real internet: `FORCA_SANDBOX_E2E=1 npx vitest run --config config/vitest.config.ts src/main/fleet/agent-sandbox/agent-network-sandbox-exec.test.ts < /dev/null`. curl to the npm registry works; curl to example.com gets 403 `blocked-by-allowlist`; `curl --noproxy '*'` can't connect; Node fetch works to an allowed host and fails to a blocked one; `git ls-remote` and `npm view` work; SOCKS5 works; `127.0.0.1.nip.io` and `169.254.169.254.nip.io` are refused even when listed.

---

## Decisions

Made by default. Change any of them before the step that uses it.

1. **Rule words:** Claude's syntax for every agent.
2. **Project rules live in Forca, not in the repo.** A shared repo file can come later.
3. **Deny rules apply in Full access too.** Allow rules never widen a mode.
4. **Sandbox default:** off while it is being built. After step 7 it turns on for Ask, Accept edits and Auto. It stays off in Full access, because Full access means no limits.
5. **Git commits work inside the sandbox.** The outside git folder is writable, but `.git/hooks` and `.git/config` are not.
6. **Sandboxed sessions don't share a Codex or ACP server across worktrees.** This costs some memory.
7. **No Windows sandbox for now.**
