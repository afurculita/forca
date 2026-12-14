---
title: Dunton — Extension HUD
type: charter
app: dunton
feature: extension-hud
delivery_status: planned
date: 2026-08-14
surface: extension
roadmap_phase: 1
depends_on: [project-continuity-loop, runtime-policy-and-consent, project-threads]
owns_adr: [ADR-0021]
requires_adr: [ADR-0024]
tags: [charter, chrome-extension, hud, project-ui, accessibility]
---

# Extension HUD

## Outcome

The HUD is Dunton for Chrome's primary Project workbench: user-summoned,
temporary, accessible, and backed by the same approved Runtime contract as the
side panel and New Tab. It centers the active Project Thread and makes a bound
Project's objective, durable context, re-entry state, and safe next actions
immediately visible without becoming an ambient browser chatbot or a second
Project store.

## Why and constraints

The HUD makes daily Project control immediate without pretending an extension
owns browser chrome. It must appear only by explicit toolbar or hotkey action,
stay contained to the current page, and disappear cleanly. Its rich context is
Runtime-confirmed Project state—not page body text, browsing history,
bookmarks, cookies, form values, account data, or inferred context. The side
panel stays the durable review and recovery surface; shared operations remain
typed rather than being reimplemented per host.

## In scope

- Toolbar/hotkey entry; bound Project snapshot (objective, durable
  Resource/Working Set summaries, re-entry facts, and local capture/restore
  receipt), binding state, explicit current-page capture, selected-tab capture
  handoff, and close/teardown behavior.
- A visible next-step action rail: capture this page, choose selected tabs,
  restore a chosen Working Set, open the Project, or change binding. It makes
  no model request and writes nothing by itself.
- Centering the active Project Thread — history, source chips, composer, and
  the remembered-consent indicator — per the
  [project-threads charter](../project-threads/README.md) and
  [ADR-0024](../../decisions/ADR-0024-central-project-threads.md). The HUD
  presents the Thread; it adds no conversation authority of its own.
- Adaptive overlay, docked, and drawer layouts; keyboard focus, Escape, and
  narrow-viewport support.
- Reuse of the existing service worker and Runtime contract through the
  host-neutral Project-surface seam; surface parity for shared side-panel
  controls and a future native Browser workbench without importing Chrome APIs
  into shared UI.
- Chromium E2E behavior on ordinary, CSP-heavy, and narrow pages, plus manual
  unpacked-Chrome QA.

## Explicit non-goals

- Persistent host permissions, background collection, cross-navigation HUD
  persistence, page-body/browser-history/bookmark reads, selected-window
  sweep/AI, assistant answers over unselected or ambient context,
  provider/model administration, fake tab strip or omnibox, browser
  automation, or Site Lens extraction/recomposition.

Site Lenses are a later, separately chartered active-document capability. They
may reuse the HUD as an explicit entry point, but they do not broaden this
HUD's data-access or persistence contract.

## Acceptance criteria

- No HUD or injection occurs before an explicit invocation.
- Close, Escape, and navigation remove page UI and listeners.
- The extension has no static `<all_urls>` permission and reads no cookies,
  history, or form values.
- A capture request contains only the Runtime-approved exact current-page
  target.
- Bound states show only Runtime-confirmed durable Project facts; a current
  page's identity appears only in the explicit capture confirmation, never as
  implicitly captured page context.
- Empty, stale, and unavailable states state what is absent or preserved; they
  do not invent a Project summary, recent browsing, or a suggested model task.
- Narrow layouts remain usable without losing a pending selection.
- HUD and side panel invoke identical typed Project-surface operations; the
  Browser will mount those operations natively rather than run the MV3 HUD.

## Verification and handoff

Run `npm run check` and `npm test`, then record manual unpacked-Chrome results
in `qa/`. HUD acceptance requires the policy-and-consent feature's gate to be
green for Runtime-approved capture/policy operations; it does not by itself
enable a provider, model, or Run — Thread tiers carry their own consent and
grant gates per
[ADR-0024](../../decisions/ADR-0024-central-project-threads.md). Resolve the
user-visible hotkey and visual
defaults in feature design; do not use them to justify new browser privileges.

## Contract links

- [Chrome MVP](../../product/08-dunton-for-chrome-mvp.md)
- [HUD sitemap](../../sitemap/extension/10-hud-layouts.md)
- [Project-workbench variant](../../sitemap/extension/10b-hud-project-workbench.md)
- [browser-first platform](../../architecture/07-browser-first-platform.md)
- [Runtime policy and consent](../runtime-policy-and-consent/README.md)
- [wedge re-derivation decision](../wedge-rederivation/decisions.md)
