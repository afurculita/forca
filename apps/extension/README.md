# Dunton for Chrome MVP

This is a loadable Manifest V3 extension, intentionally kept free of a build
step for the first local validation loop.

## It does

- show a Project-aware side panel and New Tab Project Home;
- create local portable Dunton Projects through the Runtime;
- bind a Project to the current browser window on this device;
- explicitly capture the current page or selected pages;
- restore saved web resources into normal browser tabs.

## It does not do

- collect browser history, cookies, passwords, form values, or background page
  content;
- automate a browser or give an agent ambient access to logged-in tabs;
- replace Chrome's tabs, omnibox, profiles, or download manager;
- write to Notion, cloud services, or an AI provider.

## Load it locally

1. In Chrome, enable developer mode on the extensions page.
2. Choose **Load unpacked** and select this `apps/extension/` directory.
3. From the repository root, see the recognized installed Chromium browsers and preview the Native Messaging registrations:

   ```sh
   node apps/runtime/scripts/install-native-host.mjs --list-browsers
   node apps/runtime/scripts/install-native-host.mjs --browser auto --dry-run
   ```

4. Register the local Runtime for all recognized installed browsers:

   ```sh
   node apps/runtime/scripts/install-native-host.mjs --browser auto
   ```

   The unpacked extension carries a pinned **development** public key, so its
   Native Messaging identity is stable: `ofibbafcmgflgggjaaejeboaigmljjkh`.
   Native hosts still use an exact allow-list—there is no wildcard form. If a
   previously loaded local build used a different ID, preserve it temporarily
   during migration:

   ```sh
   node apps/runtime/scripts/install-native-host.mjs --browser auto \
     --allow-extension-id <previous-extension-id>
   ```

5. Reload or re-add the unpacked extension in each browser, click its toolbar
   button, and create a Project. A key change may cause Chromium to show the
   unpacked build as a new extension; Projects remain in `~/.dunton/`.

The installer discovers recognized browser bundles only; it does not read
browser profiles, extensions, cookies, history, or passwords. It can register
host manifests for Chrome, Chromium, Edge, Arc, Dia, Brave, and Vivaldi family
targets where their known locations apply. This MVP remains **Chrome-first**:
Native Messaging registration does not guarantee that every browser supports
the Side Panel UI. Dia's path is currently marked experimental.

## Consumer installation direction

This unpacked setup is for development. A production browser extension cannot
install its own native host. Dunton Desktop will instead install and update the
Runtime, let the user opt into recognized browser registrations, then open the
browser-approved extension installation flow. After installation, the side
panel verifies the Runtime through a versioned health check and makes the
connection status visible. See
[ADR-0011](../../docs/decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md).

## Permission behavior

The manifest has no static web-host permission. Clicking the toolbar opens the
panel and gives the active page a temporary `activeTab` grant for current-page
capture. Choosing multiple tabs prompts for tab metadata and the exact selected
web origins at the moment of capture.
