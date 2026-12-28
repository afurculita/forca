# Coolify plugin for Forca

See and run Coolify apps from Forca. Plan: `fleet/plans/coolify.md`.

- `src/panel.tsx`: the right-sidebar panel (components UI). It has no network; every button asks the worker.
- `src/worker.ts`: talks to Coolify, polls (every 2 min, every 10 s while a deploy runs), sends deploy alerts, keeps the status bar item and runs the palette commands.
- `src/coolify.ts`: the REST client and the pure helpers (health, repo matching, page links).
- `src/protocol.ts`: the panel–worker contract.

Token: 1Password `op://AI Agents/Coolify API token` (fields `credential`, `url`), read with `op`
inside the worker. If that fails, the token saved in the plugin's encrypted store (the panel's
"Connect Coolify" form). It needs the `read` and `deploy` abilities only.

## Develop

```sh
orca plugin validate .
orca plugin dev load . --approve <fingerprint>   # the first load prints the fingerprint
orca plugin dev request . state.get              # call the worker as the panel does
orca plugin shot local.coolify --panel coolify --width 360
orca plugin logs local.coolify
```
