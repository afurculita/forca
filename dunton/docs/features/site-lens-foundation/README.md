---
title: Dunton — Site Lens foundation
type: charter
app: dunton
feature: site-lens-foundation
delivery_status: planned
date: 2026-08-15
surface: platform
roadmap_phase: 3a
depends_on: [project-continuity-loop, runtime-policy-and-consent, extension-hud, sweep-wedge]
owns_adr: [ADR-0016]
requires_adr: [ADR-0007]
tags: [charter, site-lenses, browser-read, provenance, views, privacy]
---

# Site Lens foundation

## Outcome

After the current trusted Chrome loop and Sweep are proven, a person can
explicitly open a supported public page in a local Dunton Lens. The result is
a temporary, source-anchored View that is beautiful, reversible, and clearly
separate from capture, Project state, and model use.

## Why and constraints

The product opportunity is a better web experience: Wikiwand-class reading for
Wikipedia and a much better navigation surface for sites such as Hacker News.
The foundation must not turn that opportunity into ambient page collection or
a generic browser plugin system.

The Runtime remains the authority for browser access and durable writes. The
extension/browser host never treats a Lens descriptor or page content as an
authority source. A Lens projection is untrusted, temporary View state.

## In scope

- An audited `browser.read_visible` request for one exact, active document,
  including origin, route sensitivity, duration, actor, receipt, and deny path.
- First-party, versioned Lens descriptors with public route policy, extractor
  version, supported native renderer modules, and fixture references.
- An ephemeral `LensPageProjection` and source-anchor contract, local anchor
  resolution, original-return behavior, and document-epoch invalidation.
- A native renderer-module allow-list and sanitized fixture/visual-regression
  harness.
- Clear separation between opening a Lens, explicitly capturing a Resource,
  changing a Profile preference, and starting a selected-source Run.

## Explicit non-goals

- Persistent host permissions, background scanning, page history collection,
  ambient logged-in-tab access, browser automation, account actions, or
  page-to-model egress.
- DPPS changes or automatic persistence of a Lens projection.
- Arbitrary remote adapters, downloaded code/CSS, community plugins, network
  access for descriptors, or Forgehouse integration.
- AI summaries, generated timelines, argument digests, or claim verification
  outside the existing Run/egress/review lifecycle.

## Acceptance criteria

- A rejected or blocked route yields no extraction, persistence, or egress.
- The Runtime—not the host or descriptor—authorizes the exact page read and
  records allow and deny receipts.
- Navigation, close, Escape, and **Return to original** tear down the Lens
  and invalidate its projection.
- No Lens open changes Project state. Capture remains a separate explicit
  action with normal provenance.
- Every visual derivative can resolve to a local source anchor where the Lens
  claims one exists.
- Fixture and visual-regression tests catch route, extraction, and renderer
  regressions without using user browsing data.

## Verification and handoff

Run the existing extension, protocol, Runtime, and policy suites; add
fixture-backed Lens and visual checks. Record manual Chromium behavior for
allowed, blocked, CSP-heavy, narrow-viewport, navigation, and original-return
cases. The next feature charter is the public Wikipedia Reading Lens.

## Contract links

- [Site Lenses architecture](../../architecture/11-site-lenses.md)
- [Runtime policy and consent](../runtime-policy-and-consent/README.md)
- [Extension HUD](../extension-hud/README.md)
- [Sweep](../sweep-wedge/README.md)
