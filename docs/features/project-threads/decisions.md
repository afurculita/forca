---
title: Dunton — Project Threads — decisions
type: decisions
app: dunton
feature: project-threads
---

# Decisions — Project Threads

Append-only.

## 2026-08-20 — Complete the charter's missing acceptance criteria

**Decision**: Add Acceptance criteria, Verification and handoff, and Contract
links to the charter.

**Reason**: The audit found the queue's #3 item — the launch centrepiece — had
none of the three. A charter without acceptance criteria cannot gate anything.

**Evidence basis**: the feature contract check, which failed this charter on all
three required sections.

## 2026-08-20 — Own ADR-0024-note as stage 2

**Decision**: Provisional page Threads are staged after the base Thread model,
owned by this charter.

**Reason**: A provisional Thread is a *state* of the Thread object. It cannot be
built before the object exists, and giving it a separate charter would recreate
the two-conversation-objects problem ADR-0024 exists to prevent.

**Evidence basis**: ADR-0024-note clause 1 ("one object") and its acceptance
note.

## 2026-08-20 — Excerpt on first send, not on open

**Decision**: A provisional Thread reads no document body until the person sends
their first message.

**Reason**: Preserves ADR-0024's "opening a Thread reads no page body", which
this charter and [extension-hud](../extension-hud/README.md) both cite as an
acceptance criterion — and keeps provenance stable, since excerpt and message
are captured in one moment.

**Evidence basis**: founder decision 2026-08-20; ADR-0024-note clause 3 as
amended. The sitemap page
[06b](../../sitemap/extension/06b-page-chat-and-promotion.md) was corrected to
match, having previously held the excerpt on open.

## 2026-08-20 — Name the Grant family members precisely

**Decision**: Tier 1 takes a scoped consent; Tier 2 takes a Run Grant, plus a
Binding Use Grant for a connector.

**Reason**: The charter previously said "inline Run Grant" for both, which
conflated egress permission with capability authority. ADR-0031 P5 gave these
distinct names precisely so this tier table could be unambiguous.

**Evidence basis**: ADR-0031 P5; the amended [glossary](../../GLOSSARY.md).

## 2026-08-20 — The remembered-consent chip is a tested UI state

**Decision**: A remembered Tier-1 consent must never render the composer
identically to Tier 0, and this has its own test.

**Reason**: The failure is silent and consequential — a person believing they
are answering locally while context egresses to a provider.

**Evidence basis**: the charter's in-scope "remembered-consent indicator" and
ADR-0024's tiered-authority model.
