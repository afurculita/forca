---
title: Dunton — Extension HUD
type: charter
app: dunton
feature: extension-hud
status: planned
date: 2026-08-14
surface: extension
phase: 1
depends_on: [project-continuity-loop, runtime-policy-and-consent]
tags: [charter, chrome-extension, hud, project-ui, accessibility]
---

# Extension HUD

## Outcome

The HUD is Dunton for Chrome's primary Project control surface: user-summoned,
temporary, accessible, and backed by the same approved Runtime contract as the
side panel and New Tab.

## Why and constraints

The HUD makes daily Project control immediate without pretending an extension
owns browser chrome. It must appear only by explicit toolbar or hotkey action,
stay contained to the current page, and disappear cleanly. The side panel stays
the durable review and recovery surface; shared operations remain typed rather
than being reimplemented per host.

## In scope

- Toolbar/hotkey entry; current Project/picker, binding state, current-page
  capture, Working Set/Resume summary, and close/teardown behavior.
- Adaptive overlay, docked, and drawer layouts; keyboard focus, Escape, and
  narrow-viewport support.
- Reuse of the existing service worker and Runtime contract; surface parity for
  shared side-panel controls.
- Chromium E2E behavior on ordinary, CSP-heavy, and narrow pages, plus manual
  unpacked-Chrome QA.

## Explicit non-goals

- Persistent host permissions, background collection, cross-navigation HUD
  persistence, selected-window sweep/AI, fake tab strip or omnibox, and browser
  automation.

## Acceptance criteria

- No HUD or injection occurs before an explicit invocation.
- Close, Escape, and navigation remove page UI and listeners.
- The extension has no static `<all_urls>` permission and reads no cookies,
  history, or form values.
- A capture request contains only the Runtime-approved exact current-page
  target.
- Narrow layouts remain usable without losing a pending selection.
- HUD and side panel invoke identical typed operations.

## Verification and handoff

Run `npm run check` and `npm test`, then record manual unpacked-Chrome results
in `qa/`. HUD acceptance requires the policy-and-consent feature's gate to be
green. Resolve the user-visible hotkey and visual defaults in feature design;
do not use them to justify new browser privileges.

## Contract links

- [Chrome MVP](../../product/08-dunton-for-chrome-mvp.md)
- [browser-first platform](../../architecture/07-browser-first-platform.md)
- [Runtime policy and consent](../runtime-policy-and-consent/README.md)
- [wedge re-derivation decision](../wedge-rederivation/decisions.md)
