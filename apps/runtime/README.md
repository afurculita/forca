# Dunton Runtime MVP

The Runtime is the trusted local process behind both Dunton surfaces. It owns
portable Project folders and device-local view bindings; it does not expose a
listening HTTP port.

For the MVP, the Native Messaging host starts the Runtime on demand for one
versioned request. This keeps communication from registered external Chromium
browsers local and restricted to explicitly installed extension origins. A
future durable Runtime process may reuse the same protocol without changing the
extension.

## What it stores

By default, Projects live under `~/.dunton/projects/<project-id>/` as ordinary
DPPS-compatible folders. A device-only `~/.dunton/device-state.json` records
which browser window last selected which Project; it is not part of a Project
export.

The MVP stores URLs, titles, a bounded captured excerpt, a content hash, and
provenance. It never stores browser cookies, passwords, form values, or native
provider credentials.

## Development install

1. Load `apps/extension/` unpacked in a Chromium browser.
2. Preview the recognized locally installed browser registrations:

   ```sh
   node apps/runtime/scripts/install-native-host.mjs --browser auto --dry-run
   ```

3. Register the native host for every recognized installed browser:

   ```sh
   node apps/runtime/scripts/install-native-host.mjs --browser auto
   ```

   The installer derives Dunton's pinned unpacked-development extension ID
   from `apps/extension/manifest.json`; it never needs to inspect browser
   profiles. For a temporary migration, append an earlier exact ID with
   `--allow-extension-id <id>`.
4. Reload or re-add the extension, then open the Dunton side panel. Host
   registration is separate from extension installation and does not guarantee
   side-panel parity outside Chrome.

The installer writes an executable wrapper using the absolute Node binary that
ran the installer. This deliberately avoids the bare `PATH` supplied by Arc's
Native Messaging environment.

## Product installation boundary

The command above is a development tool, not the intended end-user setup.
Browsers do not let an extension install its own native host. In a consumer
release, Dunton Desktop will own Runtime installation, updates, repair, and
per-user Native Messaging registration, then guide the user through the
browser's approved extension-install flow. The extension will perform a
versioned health check and show its connected state.

The Desktop installer may discover only recognized browser applications and
must show the user the selected targets before writing a host manifest. It must
not inspect browser profiles, extension inventories, cookies, history, or
credentials. Native-host origins remain exact allow-list entries; development
and store-release extension IDs may coexist during a migration. See
[ADR-0011](../../docs/decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md).

## Checks

```sh
npm run selftest:runtime
npm test
```
