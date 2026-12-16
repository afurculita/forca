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

## Step 2: one profile, and the `orca` command (not started)

- Point the live build at the real profile so chats and settings live in one place.
- `/opt/homebrew/bin/orca` points into `/Applications/Forca.app`; agents use it. Point it at the
  source build.
- Check what only a packaged app does: web links into Forca (link window), `orca://` links,
  notifications, Keychain prompts.

## Step 3: retire the daily Mac install (not started)

- Stop the daily build and install on this Mac; keep `/Applications/Forca.app` as a fallback.
- The Linux server build stays as it is.
