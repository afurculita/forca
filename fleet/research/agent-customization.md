# How other apps let agents change them, and what Forca should do

Research from 2026-12-13. Four parts: apps you can reprogram while they run, coding-agent tools
that agents extend themselves, "malleable software" and safety practice, and what Orca already
has. Claims marked _unverified_ could not be checked against a source.

## The short answer

1. **Orca already has the main tool: plugins.** Agents should use them first. Plugins reload
   live, run in their own worker, and declare their permissions. Source edits through
   `fleet/live.sh` are the last resort, for things a plugin cannot reach.
2. **Every good system offers a ladder of power.** Settings files, then skills and prompts,
   then plugins, then source. Each step is riskier and needs more checks. Forca has every step,
   with a few gaps.
3. **Safety comes from undo, not from preventing mistakes.** The apps that let users change the
   most (Pharo, Val Town, Patchwork) keep every change in history and make reverting easy.
   Forca's source edits are already git commits. What is missing is automatic recovery when a
   change breaks startup.

## 1. Apps you can reprogram while they run

| App                       | How code gets in                                          | Applies without restart?                               | If a change is bad                                                        |
| ------------------------- | --------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------- |
| Emacs                     | Lisp evaluated in the running editor; hooks; `advice-add` | Yes, at once                                           | No sandbox. Removing a change can leave leftovers behind.                 |
| Neovim                    | Lua, `:source`                                            | Yes                                                    | No sandbox. Reloading does not remove old event handlers.                 |
| Pharo / Glamorous Toolkit | The whole app is live objects                             | Yes                                                    | Every change is written to a log you can replay after a crash.            |
| Hammerspoon               | One Lua config, watched on disk                           | Yes: throws away the runtime and builds a new one      | Clean state every reload. Fix the file to recover.                        |
| Obsidian                  | JS plugins with load/unload; CSS snippet files            | CSS yes; plugins via a community hot-reload plugin     | No sandbox. "Restricted Mode" turns off all outside code.                 |
| VS Code                   | Extensions in a separate process; settings as JSON files  | Settings yes; extensions need "Restart Extension Host" | An extension crash does not close the editor. "Bisect" finds the bad one. |
| Zed                       | Extensions compiled to WebAssembly                        | Dev extensions reload (_unverified_)                   | The strongest sandbox. Each extension has a list of allowed actions.      |
| Joplin, Logseq            | Each plugin in a hidden window or iframe                  | _unverified_                                           | A frozen plugin cannot freeze the app.                                    |
| Hyper (Electron)          | npm plugins that see every app action                     | Cmd+R reloads plugins                                  | Full access. A plugin can likely crash the app (_unverified_).            |

Sources: [Emacs advice](https://www.gnu.org/software/emacs/manual/html_node/elisp/Advising-Named-Functions.html),
[hot-reload.nvim](https://github.com/Zeioth/hot-reload.nvim),
[Pharo change log](<https://eng.libretexts.org/Bookshelves/Computer_Science/Programming_Languages/Book%3A_Pharo_by_Example_5.0_(Ducasse_Zagidulin_Hess_and_Chloupis)/08%3A_Sharing_Code_and_Source_Control/8.04%3A_In_Pharo_You_Cant_Lose_Code>),
[Hammerspoon reload](https://www.hammerspoon.org/Spoons/ReloadConfiguration.html),
[Obsidian plugin security](https://obsidian.md/help/plugin-security),
[VS Code bisect](https://code.visualstudio.com/blogs/2021/02/16/extension-bisect),
[Zed capabilities](https://zed.dev/docs/extensions/capabilities),
[Joplin plugin spec](https://joplinapp.org/help/dev/spec/plugins),
[Hyper plugins](https://github.com/vercel/hyper/blob/master/PLUGINS.md).

## 2. Coding-agent tools that agents extend themselves

| Tool            | What the agent can add                                                                                               | Applies mid-session?                                                                          | Safety                                                                                                               |
| --------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Claude Code     | Skills, commands, subagents, hooks, MCP servers, plugins. "Mods" change the UI and can rewrite or answer tool calls. | Skills and hook settings: yes, watched. Plugins: `/reload-plugins`. Mods reload on their own. | Mods are not sandboxed. `--safe-mode` turns them off. `claude plugin validate` lists what a mod does before it runs. |
| Pi              | TypeScript extensions: tools, commands, shortcuts, UI widgets, prompt rewrites. "Ask Pi to build what you want."     | `/reload`, with shutdown and start events                                                     | Full access. Project extensions load only after you trust the project.                                               |
| OpenCode        | Plugins: tools, hooks, commands, agents                                                                              | Watched folders reload on their own                                                           | Full access.                                                                                                         |
| Codex CLI       | Skills (`SKILL.md`); built-in skill writer                                                                           | Usually detected; docs say restart if not                                                     | Skills can be turned off in config.                                                                                  |
| Hermes Agent    | Creates, patches and deletes its own skills                                                                          | Announced on the next message                                                                 | Writes can wait for your approval. A skill can be locked.                                                            |
| Goose           | Turns on existing MCP extensions                                                                                     | Yes                                                                                           | You approve each one. Admins set an allowlist.                                                                       |
| Cline, Roo Code | Writes a whole MCP server, registers it, connects                                                                    | Yes                                                                                           | Each server is its own process. Auto-approve is off by default.                                                      |
| Cursor          | Hooks that run before tools and shell commands                                                                       | Hooks file reloads on save                                                                    | A hook can block an action.                                                                                          |
| Letta, Voyager  | Edits its own memory (Letta). Writes a library of skills (Voyager), kept only after a self-check passes.             | Yes                                                                                           | Letta: read-only flag, no history. Voyager: the self-check.                                                          |
| OpenHands       | Skills                                                                                                               | No: start a new chat                                                                          | —                                                                                                                    |

Sources: [Claude Code mods](https://code.claude.com/docs/en/plugins/mods/overview.md),
[Claude Code skills](https://code.claude.com/docs/en/skills),
[Pi extensions](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/extensions.md),
[OpenCode plugins](https://opencode.ai/docs/plugins/),
[Codex skills](https://learn.chatgpt.com/docs/build-skills),
[Hermes skills](https://hermesagent.com/docs/user-guide/features/skills),
[Goose extension manager](https://goose-docs.ai/docs/mcp/extension-manager-mcp),
[Roo MCP](https://roocodeinc.github.io/Roo-Code/features/mcp/using-mcp-in-roo),
[Letta memory](https://docs.letta.com/guides/agents/memory-blocks),
[Voyager](https://arxiv.org/abs/2305.16291),
[OpenHands skills](https://docs.openhands.dev/overview/skills).

## 3. Malleable software and safety

Ideas worth borrowing:

- **A gentle slope of power** ([Ink & Switch, "Malleable software"](https://www.inkandswitch.com/essay/malleable-software/)).
  Small changes should be easy, and bigger ones should be reachable step by step.
- **Agent changes arrive as a branch with a plain summary** ([Patchwork](https://inkandswitch.com/patchwork/notebook/07)).
  You accept or reject them like a colleague's edits.
- **Making is slow, checking must be fast** ([Geoffrey Litt](https://www.geoffreylitt.com/2023/03/25/llm-end-user-programming.html)).
  Show diffs and previews, and run a quick test.
- **Every save is a version with a revert button**, whether a human or the AI made it ([Val Town](https://docs.val.town/vals/history)).
- **Check before reload. Reload only the part that changed. Say honestly what needs a restart** ([Home Assistant](https://www.home-assistant.io/actions/homeassistant.reload_all/)).
- **A permission header on each script, enforced at run time** ([Tampermonkey](https://www.tampermonkey.net/documentation.php?q=grant),
  [Figma](https://www.figma.com/blog/how-we-built-the-figma-plugin-system/)).
- **Actions ask first and show a preview** ([Raycast AI extensions](https://developers.raycast.com/ai/learn-core-concepts-of-ai-extensions)).
- **Automations cannot trigger other automations**, which stops loops ([Notion](https://www.notion.com/help/database-automations)).

Safety rules, most important first:

1. **Last-known-good start.** Remember the last version that started cleanly. If startup fails
   twice, go back to it.
2. **Crash-loop auto-undo.** Count crashes soon after start. Undo the newest change first.
   (Android does this: [Rescue Party](https://source.android.com/docs/core/tests/debug/rescue-party).)
3. **A safe mode agents cannot edit.** Start with all customizations off, as Firefox
   [Troubleshoot Mode](https://support.mozilla.org/en-US/kb/diagnose-firefox-issues-using-troubleshoot-mode)
   and VS Code `--disable-extensions` do.
4. **Every change is a commit on a branch, with a summary.** Undo is only trustworthy when it is
   complete.
5. **Check before reload.** Run typecheck, lint and a smoke test before the running app picks up
   the change.
6. **Try it in a copy first.** Run the changed build as a second app with its own profile. The
   running app stays the rescuer.
7. **An off switch per customization**, usable at run time
   ([feature toggles](https://martinfowler.com/articles/feature-toggles.html)).
8. **Permission lists, enforced.**
9. **Run light customizations outside the main process**, so their crash stays contained.
10. **A bisect tool** that turns off half the customizations at a time to find the bad one.

## 4. What Orca already has

| Way in                     | What it changes                                                                                                                                                                                                                                                                                                                 | Live?                                                                                                                                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Plugins**                | 17 kinds: panels, commands, themes, keybindings, settings, status bar items, MCP servers, editors, and more (`src/shared/plugins/contributions/plugin-contribution-points.ts:64`). Hooks can block or rewrite agent launches, prompts, tool calls and terminal input (`src/shared/plugins/events/plugin-hook-payloads.ts:148`). | Yes. `orca plugin dev watch` hot-reloads. Code runs in a worker. Permissions are declared and enforced (`src/shared/plugins/capabilities/plugin-capabilities.ts:20`). Running plugin code needs `--approve`. |
| Skills                     | 11 bundled; `orca skills install` puts them in `.agents/skills`                                                                                                                                                                                                                                                                 | Depends on the agent                                                                                                                                                                                         |
| Automations                | `orca automations create/edit/run`                                                                                                                                                                                                                                                                                              | Yes                                                                                                                                                                                                          |
| `orca.yaml` (per repo)     | Setup scripts, default tabs, commands, secrets, worktree rules                                                                                                                                                                                                                                                                  | Read on the next worktree action; not watched                                                                                                                                                                |
| `~/.orca/keybindings.json` | Shortcuts                                                                                                                                                                                                                                                                                                                       | No. Only Settings > Shortcuts > Reload applies it.                                                                                                                                                           |
| Settings                   | Stored in a database, not a file you edit                                                                                                                                                                                                                                                                                       | The RPC can change them, but the CLI exposes only two                                                                                                                                                        |
| Source (`fleet/live.sh`)   | Anything                                                                                                                                                                                                                                                                                                                        | Screen code: live. Main process: auto-restart, terminals survive.                                                                                                                                            |

The plugin authoring guide is `skills/orca-plugin-authoring/SKILL.md`.

Gaps:

- No `orca settings get/set` command, though the RPC exists.
- No CLI to add or remove MCP servers, though the RPC exists (`src/main/runtime/rpc/methods/mcp-servers.ts:106`).
- `keybindings.json` and `orca.yaml` are not watched.
- No custom CSS outside a plugin theme.
- Plugins cannot add skills yet (the key is reserved), and cannot change Orca's own settings.
- `fleet/live.sh` has no recovery if a merged change breaks startup.

## What Forca should do, in order

1. **Tell agents to try a plugin before editing source.** Add one rule where agents read it
   (`AGENTS.md`, or a Forca skill). "To change Forca, first try `orca plugin create` and
   `orca plugin dev watch`. Edit source only when a plugin cannot do it." Cheapest step, and the
   biggest win: plugins reload live, are contained, and survive upstream syncs without conflicts.
2. **Add crash recovery to `fleet/live.sh`.** Record the last commit that ran cleanly for two
   minutes. If the app crashes twice soon after start, say so and offer to go back to that
   commit, or to open the installed Forca.app. This covers safety rules 1 and 2.
3. **Keep source changes on worktree branches** (already the plan). An agent tests its change in
   its own dev app on its own profile (`pnpm dev` in a worktree does this already). Only a
   merge into `main` makes it live. This covers rules 4, 5 and 6.
4. **Fill the small CLI gaps:** `orca settings get/set`, `orca mcp add/remove`, and a
   keybindings reload command. These are good upstream PRs too.
5. **Later, upstream:** let plugins add skills, and add a safe-mode launch that turns off all
   plugins.
