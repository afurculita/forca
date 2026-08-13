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
3. Copy the extension ID shown by the browser.
4. From the repository root, install the local Runtime for that exact ID:

   ```sh
   node apps/runtime/scripts/install-native-host.mjs --extension-id <extension-id> --browser chrome
   ```

5. Reload the extension, click its toolbar button, and create a Project.

Arc on macOS passed the earlier Native Messaging transport spike, but this MVP
uses Chrome's Side Panel API and is **Chrome-first**. Do not promise Arc support
until its panel behavior is manually validated. The Runtime installer can write
an Arc host manifest with `--browser arc`; that validates the transport only,
not the entire UI surface.

## Permission behavior

The manifest has no static web-host permission. Clicking the toolbar opens the
panel and gives the active page a temporary `activeTab` grant for current-page
capture. Choosing multiple tabs prompts for tab metadata and the exact selected
web origins at the moment of capture.
