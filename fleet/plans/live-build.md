# Plan: Forca always on, from source, without the dev server's cost

Goal: one Forca that runs the newest code all the time, at the cost of the installed app.

## Step 1: build on save (done 2026-12-16)

- `fleet/live.sh --build` runs the app from a real build in `out/.fleet-live/app`, with no dev
  server. `fleet/live-build/builder.mjs` rebuilds the changed part on save: about 10 seconds for
  screen code, 15 for all three parts.
- The folder mirrors the repo (links to every top-level entry, its own `out/` with the build), so
  test builds into `out/` never touch the running app. Builds go to `out/.fleet-live/staging/out`
  first (the same depth, since the build writes some paths relative to where it was built) and
  are copied in only when they succeed. Old files stay an hour for windows not yet reloaded.
- The app shows "Update ready · Reload" (screen or preload code) or "Update ready · Restart" (main
  code) at the bottom right. A click applies it; so do 30 seconds without a key, click or scroll,
  unless a dialog or menu is open. A restart quits with code 75 and `live.sh` starts it again;
  terminals keep running.
- The login item (`fleet/live-install.sh`) uses this mode. `fleet/live-install.sh instant` goes
  back to the dev server.
- Measured: 5.4 GB in instant mode, 1.4 GB in build mode (the dev server alone was 3.6 GB).

## Step 2: one profile, and the `orca` command (ready, not switched)

`fleet/live-cutover.sh` switches; `fleet/live-cutover.sh back` undoes it.

- The switch quits Forca.app (a normal quit keeps its terminals running), then runs Forca Dev on
  the real profile (`~/Library/Application Support/orca`, through `ORCA_DEV_USER_DATA_PATH` in
  the login item). The two never share a profile: the second to start exits.
- `/opt/homebrew/bin/orca` points at `out/bin/orca`, the source CLI on that profile. The live
  build rebuilds `out/cli` when `src/cli` or `src/shared` changes. Agents inside Forca already get
  their session's CLI through `ORCA_CLI_COMMAND`.
- Links: the dev app bundle now declares `orca`, `http` and `https`, as the packaged app does
  (`fleet-dev-bundle-plist.mjs`). With `FORCA_LIVE_ONLY=1` it may become the default browser:
  Forca menu → "Make Forca Your Default Browser…". Forca.app is unregistered for links.
- Once, after the switch: allow notifications and Keychain access when macOS asks (the dev app
  has its own bundle id, `com.stablyai.orca.dev`).
- Secrets: a dev build renames itself "Orca Dev" before startup, so Electron reads the Keychain key
  "Orca Dev Safe Storage". On the real profile, live-only mode skips that rename and keeps the
  packaged key "orca Safe Storage". macOS asks once to let Forca Dev use it.
- Names: the live build is "Forca" (menu bar, Dock, About, window title). The installed app
  moves to "/Applications/Forca Backup.app"; the daily update keeps it current there. The Dock
  launcher takes the name "/Applications/Forca.app", so Spotlight and the Dock show one Forca.
- Found on the way: a leftover terminal helper from the orca-dev profile keeps the dev bundle "in
  use", and the launcher will not rebuild a bundle in use. The switch stops those helpers first.

## Step 3: retire the daily Mac install (not started)

- Stop the daily build and install on this Mac; keep `/Applications/Forca.app` as a fallback.
- The Linux server build stays as it is.
