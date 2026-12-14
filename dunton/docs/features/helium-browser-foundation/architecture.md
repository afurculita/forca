---
title: Dunton — Helium browser foundation — architecture
type: architecture
app: dunton
feature: helium-browser-foundation
status: draft
date: 2026-08-20
surface: browser
---

# Architecture — Helium browser foundation

Upstream source/build/rebase mechanics are owned by
[helium-upstream-baseline](../helium-upstream-baseline/architecture.md). This
document begins at product integration over its proven output.

Specifies the seams for
[ADR-0001](../../decisions/ADR-0001-use-chromium.md),
[ADR-0010](../../decisions/ADR-0010-browser-core-and-shared-ui.md),
[ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md),
and [ADR-0027](../../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md).

## 1. Upstream discipline

Helium core plus its platform packaging is the selected upstream. Inherited
patches stay auditable, and Dunton product logic stays **outside** Chromium
internals wherever practical — every line inside internals is a rebase cost
forever.

Rebranding and service cleanup are part of the foundation, not a later polish
pass. GPL source-release obligations are met as a condition of shipping.

No Helium production endpoint is a shipped dependency. Dunton owns updater
trust/delivery and its pinned bang catalogue; extension installation, extension
updates, and ad-block updates use explicitly selected, audited delivery paths.
[Issue 14](issues/14-preserve-independent-browser-capability-delivery.md) owns
those capability mechanisms and Issue 11 verifies them. See
[Q2](decisions.md#q2-service-ownership).

## 2. Browser Core versus shared UI

```text
Browser Core                       Shared Project UI
────────────────                   ──────────────────
browser identity                   Project surface
navigation, targets, effects       Thread, Working Set, re-entry
RoutePlan, Window containment      typed operations only
        │                                  │
        └──── typed BrowserHost seam ──────┘
              no raw Chromium objects cross
```

Shared UI never receives raw Chromium objects, and Browser Core and Runtime
validate policy independently.

Browser Core owns browser identity, targets, and effects. Project Service owns
Project semantics and read models. Runtime owns trusted storage, policy, Run
records, grants, recovery, and durable receipts. BrowserHost is a narrow typed
internal boundary with contract and conformance checks now; a stable wire major
is deferred until a second consumer exists. See
[Q6](decisions.md#q6-browserhost-boundary).

## 3. What ADR-0012 contributes here

Named browsing spaces as local projections of persistent Profile-backed Browser
Contexts; immutable Window containment; RoutePlan resolving exactly one
destination contextId; origin-to-space rules. **Profiles isolate; spaces
organize** — a space inherits its Profile's cookies, sessions, history,
passwords, extensions, permissions, and policy, and does not partition them.

Seven charters depend on this foundation for exactly these primitives.

## 4. Adaptive integration

Browse / Assist / Workbench are presentations over the same Project surface.
**Browse remains a complete browser**: opening Dunton, a page, a Project, or a
panel starts no model, inspects no page, and acquires no browser lease.

The content-area baseline is Helium 0.16.2's inherited 3 CSS px frame on the
left, right, and bottom. Dunton permits that exact browser chrome and permits
zero additional agent pixels. The original failed allocation verdict remains
valid under its original contract; Issue 02 owns the versioned contract and
validator follow-up, without a fresh Helium reference capture. See
[Q8](decisions.md#q8-inherited-browser-frame).

## 5. Release engineering is a product requirement

Chromium security updates, release engineering, code signing, updater
reliability, and support are proof-gate D obligations — not follow-up work. A
browser that cannot be security-updated on schedule must not ship, regardless of
feature completeness.

Operations check upstream daily and integrate every security update
immediately, with capacity for weekly and emergency releases. The release
target is 48 hours from an applicable Chromium release to an available signed
Dunton update, counting Helium lag; emergencies target 24 hours. Routine
refreshes allow at most eight hands-on engineer hours, excluding unattended
build wait. Two consecutive overruns pause native expansion and trigger patch
tail simplification, while security work continues. Owner backup and budget,
maintenance burden, and turnaround remain proof-gate evidence rather than
established capacity. See [Q1](decisions.md#q1-upstream-maintenance) and
[Q4](decisions.md#q4-security-update-capacity).
