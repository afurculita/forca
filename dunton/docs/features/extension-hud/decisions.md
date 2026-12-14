---
title: Dunton — Extension HUD — decisions
type: decisions
app: dunton
feature: extension-hud
---

# Decisions — Extension HUD

Append-only.

## 2026-08-20 — Record ADR-0021 ownership

**Decision**: This charter owns
[ADR-0021](../../decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md).

**Reason**: The knowledge-aware command surface is expressed here first, and the
coverage audit found ADR-0021 uncited by any charter.

**Evidence basis**: the [decision coverage map](../../roadmap/03-decision-coverage.md).

## 2026-08-20 — The HUD adds no conversation authority

**Decision**: Thread tiers, consent, and grants belong to
[project-threads](../project-threads/README.md); the HUD only presents them.

**Reason**: A presentation surface that could relax a tier would make the tier
model host-dependent, and the Runtime enforces tiers precisely so it is not.

**Evidence basis**: the charter's verification note; ADR-0024's tiered model.

## 2026-08-20 — Site Lenses may enter through the HUD without widening it

**Decision**: A later Site Lens may use the HUD as an explicit entry point, but
does not broaden the HUD's data-access or persistence contract.

**Reason**: Entry point and authority are separable. Conflating them is how an
explicit reader becomes an ambient page-access grant.

**Evidence basis**: the charter's non-goals; ADR-0016's independent gates.

## 2026-09-24 — The HUD is an extension-origin iframe

**Decision**: `hud-inject.js` mounts an iframe of `hud.html` inside a closed
shadow root. Only `hud.html` is web-accessible, with `use_dynamic_url`. The
HUD opens with its own command (`Alt+Shift+H`, `MacCtrl+Shift+H` on Mac); the toolbar still opens the side panel.
Mounts are Sidebar (360px), Floating (380×480), and Drawer (40vh); a viewport
under 600px always gets the Drawer without reloading the frame.

**Reason**: The HUD shows Thread answers and sources. UI in the page's own DOM
— even a closed shadow root — is readable by a hostile page that patches
`attachShadow` before injection. An extension-origin frame is not. The frame
also reuses `threads.js` and the side panel's exact Runtime requests, which is
the charter's "identical typed operations" rule. A static check keeps the
Thread card block byte-identical in both hosts.

**Evidence basis**: apps/extension/test/hud.test.mjs (mount lifecycle on
ordinary, narrow, and CSP-locked pages; forged page messages ignored; HUD page
over a real Runtime).

## 2026-09-24 — The HUD pauses itself when the page hides or covers it

**Decision**: When embedded, `hud.js` watches its own visibility with
IntersectionObserver v2 (`trackVisibility`). While the frame is transparent,
transformed, filtered, or covered, its controls are `inert` and a banner says
why. If the page removes the host element, the mount closes and removes every
listener.

**Reason**: Independent review found that the page controls the HUD's host
element. It cannot read the frame, but it could make it invisible and bait a
click onto "Grant and run once" or a consent button (clickjacking).

**Evidence basis**: hud.test.mjs "anti-clickjacking" and "removes the host"
scenarios.
