# Coolify in Forca

See and run your Coolify apps from Forca: a sidebar panel of apps, the app behind the workspace
you are in, alerts when a deploy ends, and commands to deploy or ask an agent why a deploy failed.

Agents can already drive Coolify through the `coolify` MCP server in Orca's list. This plan adds
the part for a person: things to see and buttons to press.

Mockup: [coolify-mockups/panel.html](coolify-mockups/panel.html).

## Decisions (2026-12-28)

- It is an **Orca plugin**, not a change to Forca's source. Code lives in `fleet/plugins/coolify/`
  (a fork-only folder, so no upstream seam and no SEAMS.md row).
- All four parts: panel of apps, this workspace's app, deploy alerts, deploy command.
- The API token comes from **1Password**, the `AI Agents` vault, item `Coolify API token`
  (fields `url` and `credential`). The agents' 1Password service account can only read that
  vault, so when the item is missing the token lives in the plugin's own encrypted store (macOS
  Keychain backed), pasted in the panel's "Connect Coolify" form.
- The token is `Forca Coolify plugin` on team Tolstoy, abilities `read` + `deploy` only. Logs
  need `read:sensitive`, so the Logs button opens Coolify's own logs page instead.

## Built (2026-12-28)

What the plugin API allowed changed a few details of the first design:

- Desktop notifications have no buttons. "Ask an agent why" lives in the panel (on a failed
  deploy) and in the palette ("Coolify: Ask an agent why the last deploy failed").
- Palette commands take no input, so there is no "Deploy…" picker. Deploying any app is a rocket
  button on its row in the panel. "Deploy this workspace's app" runs when exactly one app (or one
  pinned app) matches; otherwise it names the matches.
- A plugin cannot open its own panel. Pressing the status bar item toggles the right sidebar.
- Coolify answers at `http://fleet-orca:8000` (over Tailscale); that is the default address.
- In a monorepo the match also uses the workspace's subfolder against each app's base folder.
  At the repo root with more than 5 matches, the panel asks you to pin apps instead.

## How it works

The plugin uses the `worker-panel` template, with the `trusted-worker` profile:

- **Worker** (Node, `main`): the only part that talks to Coolify. It reads the token with
  `op read`, keeps it in memory, and calls the Coolify REST API (`/api/v1/...`) with `fetch`.
- **Panel** (components panel in the right sidebar): draws what the worker sends. Panels have no
  network, so every button calls the worker with `plugin.request`.
- **Status bar item**: the worker keeps it up to date (`statusBar.update`).
- **Commands**: palette commands handled by the worker.

Capabilities asked for: `storage:own` (pins, last failed deploy), `secrets:own` (token fallback),
`settings:own`, `workspace:read` (find the workspace and its repo), `notifications:show` (alerts),
`agent:launch` (ask an agent).

Coolify API calls used: list applications, services and databases; list deployments of an app;
deploy (`/deploy?uuid=`); restart; app logs. The token needs the `read` and `deploy` abilities,
not `write` or `delete`. Stop is left out on purpose.

### Polling

The worker polls only while the plugin is on: every 2 minutes normally, every 10 seconds while a
deploy it knows about is running. One request per poll (`/deployments` lists running ones), so it
stays cheap.

### Matching a workspace to its app

Each Coolify application records its git repository and branch. The worker reads the focused
workspace's path (`workspace.readContext` + `workspace.list`), runs `git remote get-url origin`
there, and matches `owner/repo` (https or ssh form). If the branch also matches, that app wins;
otherwise the app on the repo's default branch. A manual "Link to this workspace" choice in the
panel overrides it and is saved in plugin storage per project.

Folder workspaces and workspaces on SSH hosts: no local git, so only the manual link works there.

## What the user sees

1. **Panel "Coolify"** (right sidebar). Top: the app for this workspace, if any, with its status,
   domain, last 5 deployments (commit, time, result), and Deploy, Restart, Logs, Open buttons.
   Below: every project in Coolify, folded, each listing its apps, services and databases with a
   status dot (running, deploying, failed, stopped). A search field filters by name or domain.
2. **Alerts.** When a deploy ends, a notification: "forca-relay deployed" or "forca-relay deploy
   failed". Click opens the panel. A failed one has "Ask an agent why".
3. **Status bar item.** `Coolify ✓` when all is healthy, `Coolify · 2 unhealthy` (warning tone)
   otherwise, `Coolify · deploying forca-relay` while a deploy runs. Click opens the panel.
4. **Commands** in the palette: "Coolify: Deploy this workspace's app", "Coolify: Deploy…" (pick
   an app), "Coolify: Open panel".
5. **Ask an agent why it failed.** Starts the default agent in the current workspace with a prompt
   naming the app and the deployment id. The agent reads the log itself through the `coolify` MCP
   server, so no log text is pasted into the prompt.

## Risks to check first (phase 1)

- **Can the worker run `op`?** The 1Password service account token is exported by `~/.zshenv`,
  which shells read but the Forca app may not. If `op` fails in the worker, read the service
  account token from the Keychain (`security find-generic-password -s op-service-account-token -w`)
  and pass it to `op` in the child process env only.
- **The 1Password item does not exist yet.** The founder (or an agent with the token at hand)
  creates `Coolify API token` in `AI Agents` with a token that has `read` + `deploy`.
- **Coolify reachability.** The Mac must reach the Coolify API URL. Check from the worker, not a
  shell.

## Phases

1. **Panel of apps.** Plugin scaffold in `fleet/plugins/coolify/`, token from 1Password, list of
   projects and resources with status, Deploy / Restart / Logs / Open buttons, a clear error card
   when the token or URL is missing.
2. **This workspace's app.** Repo matching, the pinned app at the top, its last deployments, the
   manual link.
3. **Deploy alerts.** Polling, notifications when a deploy ends, the status bar item.
4. **Deploy commands and Ask an agent.** Palette commands; the "Ask an agent why" button and
   notification action. Check whether plugin commands show in Forca's command box; if not, note it
   as side work (that needs a fleet seam, outside this plugin).

## Not now

- Creating apps, editing env vars, stopping or deleting resources (agents do that through MCP).
- Preview deployments per pull request.
- Server metrics graphs.
