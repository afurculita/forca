---
title: Dunton — Platform navigation adapters — decisions
type: decisions
app: dunton
feature: platform-navigation-adapters
---

# Decisions — Platform navigation adapters

Append-only.

## 2026-08-20 — Charter created to own ADR-0028

**Decision**: Create this charter as the accountable owner of
[ADR-0028](../../decisions/ADR-0028-platform-navigation-adapters.md).

**Evidence basis**: the [decision coverage map](../../roadmap/03-decision-coverage.md)
recorded ADR-0028 as an unowned accepted decision.

## 2026-08-20 — Launch proves four platforms, not seven

**Decision**: Encoded controls for Google, YouTube, X, and Amazon only.
Facebook, Instagram, and TikTok ship plain routes with advisory controls.

**Reason**: Only four have documentable URL contracts today. Shipping encoded
controls for the other three would mean claiming an encoding Dunton cannot prove
and cannot maintain across their web-route churn.

**Evidence basis**: ADR-0028 § "Launch proves four platforms, not seven"; RFC-0010's
adapter capability baseline, which marks the social platforms "where stable".

## 2026-08-20 — Route Sets cap at five, and the template is trimmed

**Decision**: Five cards, as a contract. RFC-0010's six-destination
*Find a person or brand* template is trimmed to match.

**Reason**: An unstated cap plus a six-item shipped template would have made the
first Route Set violate its own limit. The cap is the contract; the template
follows it.

**Evidence basis**: RFC-0010 review question 5 and its transient-route-set
templates; ADR-0028's disposition of that question.

## 2026-08-20 — First use always shows the Route Card, including for an ASIN

**Decision**: No direct-open on first use of a platform adapter, per platform
per Profile.

**Reason**: A recognised identifier is exactly the case where a person cannot
tell from their own input which external host they are about to reach.
ADR-0026 already requires unfamiliar-route disclosure; a second, looser rule for
identifiers would be inconsistent.

**Evidence basis**: ADR-0028's disposition of RFC-0010 review question 7;
ADR-0026 § "the Route Card explains the destination".

## 2026-08-20 — Defer app-versus-web preference

**Decision**: Out of scope until Dunton has a proven cross-platform
universal-link policy.

**Reason**: The preference governs a handoff that leaves the browser, so an
adapter-local setting would let a URL builder influence behaviour outside the
stage it owns.

**Evidence basis**: ADR-0028's disposition of RFC-0010 review question 3.
