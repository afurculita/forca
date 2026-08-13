# ADR-0010: Separate the browser core from the shared Project UI

**Status:** Accepted
**Date:** 2026-08-13

## Context

Dunton must feel like a familiar browser while adding durable Projects and
careful agent capabilities. An extension can validate Project semantics but
cannot own Chrome's browser chrome or security boundaries. A full browser must
not entangle product UI with Chromium internals or give a web UI ambient
authority over profiles, downloads, credentials, and browser control.

## Decision

Use one integrated Dunton platform with a strict code and authority boundary:

- a shared Project UI renders state and issues typed commands;
- a browser core owns profiles, tabs, navigation, downloads, extension
  lifecycle, browser contexts, and browser-level permissions;
- the local Runtime owns portable Project state, native capabilities, policy,
  and agent execution;
- browser commands and Runtime messages use versioned contracts rather than
  direct object access.

Dunton for Chrome mounts the shared UI in Chrome's side panel and New Tab
surface. Dunton Browser embeds it as a privileged internal component. Neither
surface may fake browser chrome that its host does not own.

**Amendment (2026-08-13):** Dunton for Chrome additionally mounts the shared
UI in a user-invoked HUD overlay injected into the visited page — the primary
presentation surface (wedge-rederivation decisions.md). Side-panel and New
Tab mounting remain; neither surface may fake browser chrome its host does
not own.

## Consequences

### Positive

- Product logic and UI can evolve quickly without a permanent Chromium patch
  burden.
- The extension and browser share Project semantics while honestly exposing
  different capability ceilings.
- Profile, Project, View, and Run remain separate security and lifecycle
  concepts.
- A future Electron browser-host prototype can be discarded without replacing
  the UI or Project Runtime.

### Negative

- Contracts, state synchronization, and testing add up-front design work.
- A future Chromium browser requires an internal embedding API and release
  engineering, not merely a React shell.
- The extension cannot promise native browser features before Dunton Browser
  ships.

## Revisit when

The browser engine changes, a platform-native UI becomes essential for
accessibility or performance, or the shared component boundary proves less
maintainable than a narrow native presentation layer.
