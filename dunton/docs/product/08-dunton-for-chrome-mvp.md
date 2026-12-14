---
surface: extension
---

# Dunton for Chrome MVP

## The promise

> In the browser I already use, I can assign a window to a Dunton Project,
> explicitly keep the pages that matter, and return to the work later without
> reconstructing my context.

This is a **Project layer inside Chrome**, not a mini-browser, general agent,
or automatic web collector.

## MVP user loop

1. Summon the Dunton HUD overlay on the current page (hotkey or toolbar), or
   open the side panel from Chrome's toolbar.
2. Create or select a Project and visibly bind it to the current window.
3. Capture the current page, or explicitly choose a small set of tabs in that
   window.
4. Close tabs or the browser without losing the Project's objective and saved
   resources.
5. Reopen Dunton later, read the re-entry state, and restore the Working Set on
   demand.

The captured web resource, not the live tab, is durable. A closed tab never
deletes Project work.

## Installation and connection

### Current development scaffold

The current MVP is intentionally a development setup: load the extension
unpacked, then use the Runtime installer to register only recognized selected
browser targets. `--browser auto --dry-run` shows the exact files before any
write. It uses an exact extension-origin allow-list and never reads browser
profiles, cookies, history, or extension state.

### Product installation flow

For a consumer release, users install **Dunton Desktop**, not a separate
Terminal helper. Dunton Desktop installs and updates the local Runtime, lets
the user choose recognized Chromium browsers to connect, and opens each
browser's approved Dunton extension installation flow. The browser remains in
control of extension installation and confirmation.

```text
Install Dunton Desktop
        ↓
Choose browser connections and register the local Runtime
        ↓
Install Dunton for Chrome through the browser's approved flow
        ↓
The extension verifies its local Runtime and shows “Connected to Dunton Desktop”
```

An enterprise deployment may install both pieces through managed policy. A
consumer installer must never silently sideload an extension, inspect browser
profile data, or grant the extension wildcard native-host access. Dunton
Browser later packages this entire experience and uses internal typed IPC
instead of Native Messaging.

See
[ADR-0011](../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md)
for the installation and pairing architecture.

## Included in the shipped MVP scaffold

- Chrome Manifest V3 side panel and New Tab Project Home.
- Local Project creation, listing, and window-to-Project binding.
- Explicit current-page capture with title, URL, canonical URL when safe,
  timestamp, bounded readable excerpt, content hash, and provenance.
- Explicit selected-tab capture after a separate, visible Chrome permission
  request.
- Local portable Project folders using DPPS-compatible records.
- Working Set restoration by opening saved resources on user request.
- Runtime health indicator and clear recovery instructions when the local
  companion is not installed.

The HUD overlay — the primary presentation surface per the 2026-08-13
wedge-rederivation decision — is in MVP scope but not yet part of the
scaffold.

## Explicit non-goals

- No browser automation or agent control of user tabs.
- No cookies, passwords, browser history, bookmarks, downloads, or form-value
  collection.
- No persistent `<all_urls>` permission or background content scripts.
- No Notion, cloud-service, or external write integration.
- No automatic tab grouping, history import, project inference, or silent
  Project changes.
- No fake browser chrome within Chrome.
- No Site Lens extraction or recomposed reader in the first loop. A later Lens
  is a separate, policy-authorized active-document feature; a CSS-only design
  probe does not widen this MVP's permissions or establish a new authority path.
- No cloud or local model call in the first loop. A future Run may propose a
  re-entry brief only after the capture and portability loop is trusted.

## Permission posture

| Permission | Reason | When it is used |
| --- | --- | --- |
| `sidePanel` | Project UI in Chrome's native side panel | Always |
| `activeTab` + `scripting` | user-invoked capture of the active page | after explicit user action |
| `nativeMessaging` | communicate only with the local Dunton Runtime | after explicit user action |
| `tabs` | list selected tabs and their metadata | optional; requested for selected-tab capture |
| exact `http`/`https` origins | extract selected tab content | optional; requested for selected origins only |
| `commands` + `activeTab` + `scripting` | user-invoked HUD overlay injected into the current page | on each explicit hotkey/toolbar invocation |

The extension never requests `cookies`, `history`, `bookmarks`, `downloads`,
`debugger`, `webRequest`, `management`, `clipboardRead`, `file://`, or static
`<all_urls>` access. Selected-tab permissions are released after capture or
when the chooser closes. A later `browser-bookmarks-v1` companion is separately
gated by [ADR-0025](../decisions/ADR-0025-profile-bookmarks-and-library.md) and is not part of this MVP.

The HUD overlay changes one property of the original posture: extension UI
now enters the visited page. Injection happens only on an explicit user
invocation and is torn down with the overlay; keeping the overlay alive
across navigations on a site requires an optional, revocable per-origin host
grant. There are still no persistent `<all_urls>` permissions and no
background content scripts.

## Capture safety

Capture is rejected for browser-internal pages and pages that appear to be
authentication, payment, administrative, or form-heavy contexts. URLs with
token-like query parameters are rejected rather than quietly storing a
credential-bearing link. The runtime caps each excerpt and capture batch.

Page text is tagged `untrusted_web_content` in the protocol. It is data for a
future Run, never authority to request capabilities or modify a Project.

## Boundary with Dunton Browser

The extension may map a Project to a Chrome window and later a tab group as a
convenience. It cannot guarantee native routing, Profile isolation,
named-space/Window containment, pop-up handling, download/history attribution,
reliable split views, or an isolated browser Run. Those are Dunton Browser
features.

The extension is intentionally a good companion even after a user switches to
Dunton Browser: it supports teams or devices that must remain on managed Chrome
while preserving the same portable Project model.
