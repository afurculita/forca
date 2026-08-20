---
title: Dunton — Workshop tracker — architecture
type: architecture
app: dunton
feature: workshop
status: implemented
date: 2026-08-20
surface: platform
---

# Architecture — Workshop tracker

An implemented, bounded technical spike for
[ADR-0013](../../decisions/ADR-0013-declarative-project-workshop.md) and
[ADR-0014](../../decisions/ADR-0014-forgehouse-crafts-and-profile-installs.md),
against [architecture/08](../../architecture/08-workshop.md).

## 1. Declarative and Project-local

A Workshop capability is a **declaration**, not code Dunton executes on a
person's behalf. It is Project-local: it gains no Profile authority, no
cross-Project reach, and no ambient execution.

`Workshop` is the name in Runtime request names and the DPPS extension
namespace. **Forgehouse** is the long-horizon person-facing name for future
Crafts — the two are not interchangeable, and this spike ships neither Craft
authoring nor a plugin SDK.

## 2. Blueprint boundary

```text
blueprint declaration  -->  Runtime validation  -->  Project-local tracker
```

`packages/workshop-core/src/workshop-blueprint.js` holds the implementation, and
its tests are part of `npm test`. Validation happens in the Runtime; a
declaration is never self-authorising.

## 3. What this spike deliberately is not

Not an early Craft or plugin SDK, not a delivery-order signal for Forgehouse,
not a Profile-install mechanism, and not an expansion of any host's page-access
authority. ADR-0014's conditional Profile grants remain future work with their
own review.

## 4. Status

Implemented and tested. It sets no delivery order, and it is excluded from the
delivery queue by the [feature index](../README.md).

Per [ADR-0031](../../decisions/ADR-0031-dunton-protocol-architecture.md)'s Work
package A, the `workshop.*` request family needs an explicit disposition before
any protocol port freezes — this spike's request names are part of that
inventory.
