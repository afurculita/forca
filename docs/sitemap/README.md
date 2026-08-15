# Dunton sitemaps

Page-level interaction contracts, split by host surface. A sitemap page is a
screen in exactly one host, so this is the one part of the docs corpus kept as
a per-surface tree rather than a `surface:`-tagged flat folder
([STATUS.md](../STATUS.md) § Surface map).

| Surface | Folder | Scope |
| --- | --- | --- |
| Dunton for Chrome | [extension/](extension/) | MV3 host: HUD overlay, side panel, New Tab Project Home, explicit capture, Working Set restore, Desktop pairing. |
| Dunton Browser | [browser/](browser/) | First-party Chromium host: browser chrome, Profiles, Browser Contexts, pre-navigation routing, Glance, leases, native Lens Views. |

## Why the surfaces cannot share one contract

The two hosts sit on opposite sides of the navigation boundary, so their state
contracts are structurally different rather than merely differently scoped.

```text
extension   explicit user action → browser permission → Runtime validation
            → Runtime write → receipt

browser     user action OR incoming link / OS / protocol event
            → RoutePlan resolution (BEFORE navigation)
            → browser-core validation → Runtime validation (independently)
            → navigation or operation → receipt
```

Chrome owns navigation, so the extension can only react to it; the extension
contract has no pre-navigation step and no `profile`, `browser_context`,
`route_plan`, `placement`, `binding`, or `lease` field. Dunton Browser owns
navigation, and pre-navigation route resolution is its central promise
([ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)).

Each folder therefore carries its own `state-contract.md` and its own
`_design-context.md`. The two design contexts give **opposite** instructions
about browser chrome: the extension must never draw a tab strip, omnibox, or
Profile manager; the browser owns all three. Do not use a page brief from one
folder as a design source for the other.

## Shared upstream sources

Both sitemaps are downstream of the same platform corpus and lose to it on any
conflict:

- [DUNTON.md](../DUNTON.md) — product constitution
- [GLOSSARY.md](../GLOSSARY.md) — canonical terminology
- [architecture/07 — browser-first platform](../architecture/07-browser-first-platform.md) — host/UI/Runtime authority boundary
- [roadmap/00 — implementation sequence](../roadmap/00-implementation-sequence.md) — what is allowed next
- [decisions/](../decisions/) — accepted ADRs
