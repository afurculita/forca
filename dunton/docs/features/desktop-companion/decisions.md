---
title: Dunton — Desktop companion — decisions
type: decisions
app: dunton
feature: desktop-companion
---

# Decisions — Desktop companion

Append-only.

## 2026-08-20 — Charter created to own ADR-0011

**Decision**: Create this charter as the accountable owner of
[ADR-0011](../../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md).

**Reason**: ADR-0011 was accepted with no owning charter, while the shipped
extension MVP already depends on installation and pairing. It was the most
urgent of the eleven coverage gaps because it backs a surface that exists.

**Evidence basis**: the
[decision coverage map](../../roadmap/03-decision-coverage.md) recorded ADR-0011
as an unowned accepted decision; `apps/runtime/scripts/install-native-host.mjs`
is the development installer ADR-0011 names as "not the long-term consumer
entry point".

## 2026-08-20 — Rank second in the release order; depend only on the continuity loop

**Decision**: Rank this above all browser-side work and give it
`depends_on: [project-continuity-loop]`.

**Reason**: It is not future browser work. It is the missing supportable
onboarding for a surface already shipping, and it needs nothing from
BrowserHost.

**Evidence basis**: ADR-0011's flow terminates at "Dunton for Chrome sends a
versioned health request"; the [status ledger](../../STATUS.md) lists Dunton
Desktop onboarding among the not-implemented items while the extension scaffold
is implemented and tested.

## 2026-08-20 — Keep two confirmations, not one

**Decision**: Preserve both the host-target confirmation and the
browser-approved extension install as separate, visible steps.

**Reason**: They authorise different things — a native registration and a
browser extension. Merging them for a smoother first run would mean a person
approved a registration they never saw.

**Evidence basis**: ADR-0011 § "the external-browser setup is therefore one
guided onboarding experience, but it has two deliberate confirmations".

## 2026-08-20 — `version-skew` must name the lagging side

**Decision**: Treat a generic update prompt as a defect; the paired state names
which side is behind.

**Reason**: Desktop and the extension update through different channels — one
by application update, one by store review. A generic prompt sends people to
the wrong one, and the extension cannot update itself.

**Evidence basis**: ADR-0011 § "pairing uses narrow, stable identities"
(store-release IDs differ per store); ADR-0031's rolling-compatibility
requirement for `dunton.client-project`, the port carrying this skew.
