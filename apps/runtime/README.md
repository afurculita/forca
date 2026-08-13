# Dunton Runtime MVP

The Runtime is the trusted local process behind both Dunton surfaces. It owns
portable Project folders and device-local view bindings; it does not expose a
listening HTTP port.

For the MVP, the Native Messaging host starts the Runtime on demand for one
versioned request. This keeps Chrome/Arc communication local and restricted to
the explicitly installed extension origin. A future durable Runtime process may
reuse the same protocol without changing the extension.

## What it stores

By default, Projects live under `~/.dunton/projects/<project-id>/` as ordinary
DPPS-compatible folders. A device-only `~/.dunton/device-state.json` records
which browser window last selected which Project; it is not part of a Project
export.

The MVP stores URLs, titles, a bounded captured excerpt, a content hash, and
provenance. It never stores browser cookies, passwords, form values, or native
provider credentials.

## Development install

1. Load `apps/extension/` unpacked in Chrome or Arc.
2. Copy the extension ID shown by the browser.
3. Install only the matching Native Messaging manifest:

   ```sh
   node apps/runtime/scripts/install-native-host.mjs --extension-id <extension-id> --browser chrome
   ```

   `--browser arc` or `--browser both` is available for a separate Arc Native
   Messaging compatibility check on macOS. It does not by itself make the
   Chrome-first side-panel MVP Arc-compatible.
4. Reload the extension and open the Dunton side panel.

The installer writes an executable wrapper using the absolute Node binary that
ran the installer. This deliberately avoids the bare `PATH` supplied by Arc's
Native Messaging environment.

## Checks

```sh
npm run selftest:runtime
npm test
```
