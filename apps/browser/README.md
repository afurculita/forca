# Dunton Browser host

This directory is intentionally an architecture boundary, not a premature
Chromium fork. The production browser must be a Chromium distribution or
embedder capable of browser-class profiles, Chrome-compatible extensions,
downloads, pop-ups, security updates, and a default-browser experience.

## The host's responsibility

- Profiles, browser contexts, tabs, navigation, and window lifecycle.
- Native tab strip, omnibox, sidebar, splits, link routing, and pop-ups.
- Downloads, permissions, extension lifecycle, import, updates, and crash
  reporting.
- A private implementation of `packages/browser-contracts` for the shared
  Dunton Project UI.
- A browser capability broker that receives reviewed Run requests rather than
  exposing a raw DevTools endpoint to agents.

## What is intentionally not here yet

- A Chromium source checkout or patch stack.
- An Electron application presented as a full replacement browser.
- A UI that talks to pages or profile storage directly.

The extension MVP validates Dunton's Project semantics first. The resulting
Browser host starts only after the validation gates in
`dunton/architecture/07-browser-first-platform.md` are met.
