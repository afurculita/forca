# Dunton sitemaps

Page-level interaction contracts, split by host surface. A sitemap page is a
screen in exactly one host, so this is the one part of the docs corpus kept as
a per-surface tree rather than a `surface:`-tagged flat folder
([STATUS.md](../STATUS.md) § Surface map).

| Surface | Folder | Scope |
| --- | --- | --- |
| Dunton for Chrome | [extension/](extension/) | MV3 host: HUD overlay, side panel, New Tab Project Home, explicit capture, Project Knowledge, Working Set restore, Desktop pairing, and later shared command-style knowledge intent, Runtime-owned portable export/Destination Binding handoff, plus governed Organization/Team Knowledge Links. |
| Dunton Browser | [browser/](browser/) | First-party Chromium host: named browsing spaces backed by Profiles, identity-stable Windows, pre-navigation routing, a native Project workbench and Knowledge Library, a knowledge-aware command box, portable export and richer destination-plan/recovery UI, later Organization/Team Knowledge Domain review, first-class LLM conversation tabs, explicit provider Project bindings, Glance, leases, native Lens Views. |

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

For Dunton Browser, a persistent Profile-backed Browser Context is surfaced as
a named browsing space. Profiles isolate storage and identity; spaces organize
Project/ordinary browsing and route destination. Each human Browser Window is
immutably bound to one named space, so tabs, splits, and Inline Glances cannot
mix contexts. The browser sitemap, not the extension sitemap, defines that
contract and its Profile-loss recovery behavior.

Each folder therefore carries its own `state-contract.md` and its own
`_design-context.md`. The two design contexts give **opposite** instructions
about browser chrome: the extension must never draw a tab strip, omnibox, or
Profile manager; the browser owns all three. Do not use a page brief from one
folder as a visual/chrome design source for the other.

The separate contracts do not make the Project UI optional in either host.
Every shared Project workflow that the extension has shipped must have a
browser-native counterpart with the same Runtime operation, consent/recovery
meaning, and durable result. The browser records that counterpart in its
[central Project workbench](browser/17-project-workbench-copilot.md) and
supporting conformance contracts; it reuses semantics and host-neutral UI,
never the extension's MV3 shell or injected layout.

## External agent-host boundary

The accepted native Project-file and bounded Coding-Run contracts do **not**
authorize a VS Code integration or an Agent Host Protocol (AHP) client. Under
[ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md), that work is a
parked external-harness exploration; the only permitted work is its explicitly
bounded five-working-day (40 person-hours) threat-model/compatibility spike.
It does not create a host adapter, connection, live session/terminal surface,
Agent Desk, or delivery-queue item.

Until ADR-0008's reopening gate is met, no sitemap page may make an external
agent host an alternate route to Project files, Changes, review, execution, or
browser authority. The existing typed file surface and the named Code
Environment/Coding-Run boundary remain governed by
[ADR-0022](../decisions/ADR-0022-open-project-vaults-and-external-edit-reconciliation.md)
and [ADR-0023](../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md).

### Observed external sessions

[RFC-0002](../rfcs/RFC-0002-project-attention-and-external-agent-sessions.md)
does not authorize a sitemap page, connection, or observer today. Its only
allowed next step is the D5-B compatibility and threat-model spike, capped at
five working days (40 person-hours); the spike creates no product code,
persistent adapter state, user-facing surface, or delivery-queue item.

Only a later charter, after that spike and the existing policy, Run, receipt,
and recovery gates, may add a user-selected local Herdr observation. It is a
device-local, read-only attachment of one selected session to one Project, not
a portable Binding, a Dunton Run, or an alternate execution/review path. The
first attachment may expose only its allow-listed status metadata and a safe
source route. It may not discover or start a session, observe remote or tunnel
sources, show raw output, control the session, or promote it into a Run.

## One unified prototype per surface

Each surface gets **one** Claude Design prototype, pinned at the **top of its
canvas**, containing **every page** in that surface's sitemap, with **every
variant exposed as a live tweak axis** rather than as a separate frame. Design
rounds fold into that single build; they never fork a second one.

| Surface | Assembly contract |
| --- | --- |
| Dunton for Chrome | [extension/_unified-prototype.md](extension/_unified-prototype.md) |
| Dunton Browser | [browser/_unified-prototype.md](browser/_unified-prototype.md) |

Each contract holds the axis registry (one axis per cross-cutting challenge, with
`global` vs `page-local` scope, current default, and status), the always-on axes,
the page coverage table, the per-round fold-in rule, and the combination checks.

The reason is that a choice made on one screen does not generalize on its own.
Flipping an axis re-renders every page it affects, so the founder judges a
decision by its consequence across the surface — and can catch two options that
are individually strong but jointly incoherent, which no per-screen review
surfaces. Options a founder would rather ship as a real user setting than resolve
once are tagged `ship-as-preference` in the registry; that tagged list is the
handoff to implementation.

Surfaces do **not** share a prototype, for the same reason they do not share a
state contract.

## Shared upstream sources

Both sitemaps are downstream of the same platform corpus and lose to it on any
conflict:

- [DUNTON.md](../DUNTON.md) — product constitution
- [GLOSSARY.md](../GLOSSARY.md) — canonical terminology
- [architecture/07 — browser-first platform](../architecture/07-browser-first-platform.md) — host/UI/Runtime authority boundary
- [roadmap/00 — implementation sequence](../roadmap/00-implementation-sequence.md) — what is allowed next
- [decisions/](../decisions/) — accepted ADRs
