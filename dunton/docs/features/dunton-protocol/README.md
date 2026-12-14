---
title: Dunton — Protocol architecture
type: charter
app: dunton
feature: dunton-protocol
delivery_status: proposed
date: 2026-08-20
surface: platform
depends_on: []
owns_adr: [ADR-0031]
requires_adr: [ADR-0003, ADR-0007, ADR-0010]
tags: [charter, protocol, authority, compatibility, recovery]
---

# Dunton Protocol architecture

## Outcome

Dunton's hosts, Runtime, Project Service, and executors communicate through a stable product contract with explicit authority, compatibility, recovery, and commit boundaries.

## Delivery boundary

Work package A is analysis only: inventory existing authority and messages, resolve port ownership and wire naming, and map a second executor. No port freezes before that inventory.

Work package E owns the BrowserHost contract and conformance suite. It does not
create an independently versioned stable wire major while Helium is the only
consumer; that obligation begins when a second consumer exists.

## Acceptance criteria

- Every current message has one authority owner, durability class, recovery rule, and compatibility disposition.
- Decision B and the carried open questions are resolved only by their named work packages.
- Frozen contracts have conformance fixtures and one-generation compatibility behavior.

## Contract links

- [ADR-0031](../../decisions/ADR-0031-dunton-protocol-architecture.md)
- [RFC-0013](../../rfcs/RFC-0013-stable-dunton-protocol-architecture.md)
