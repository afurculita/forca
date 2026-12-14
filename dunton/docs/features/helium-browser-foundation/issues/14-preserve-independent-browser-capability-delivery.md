---
status: needs-triage
category: enhancement
app: dunton
feature: helium-browser-foundation
created: 2026-09-11
assignee: ~
depends-on: [01]
delivery: feature
write_paths:
  - apps/dunton/apps/browser/product/contract/**
  - apps/dunton/apps/browser/product/patches/dunton/**
---

# Preserve independent browser capability delivery

## Stories

- US-28, US-33

## Agent Brief

**Category:** enhancement

**Summary:** Select, configure, and implement audited delivery mechanisms for extension installation, extension updates, and ad-blocking updates without Helium production endpoints.

**Desired behavior:** Dunton preserves these browser capabilities through explicit, independently operable delivery paths whose ownership, inherited components, licences, endpoints, and failure behavior are documented and testable.

## Acceptance criteria

- [ ] Each capability has a selected and implemented non-Helium delivery mechanism; a service-free or direct path is permitted when the audit proves it works and meets the capability contract ([Q2](../decisions.md#q2-service-ownership)).
- [ ] Configuration fails closed on undeclared Helium production endpoints and does not silently disable installation or update behavior.
- [ ] The implementation records inherited components, licences, endpoint ownership, integrity/update trust, privacy behavior, and operational owner for Issue 11 verification.
- [ ] Extension installation, extension updates, and ad-blocking updates expose deterministic test seams consumed by Issue 11; passing tests cannot substitute for a missing delivery implementation.

## Out of scope

- A wholesale fork of Helium Services, optional crash reporting, and Issue 11's regression evidence.

## Blocked by

- 01

## Comments

- 2026-09-11 created after the Q2 ownership audit found that closed Issue 01 proves endpoint isolation and Issue 11 owns verification, but no active issue owns the required delivery implementation.
