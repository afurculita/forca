---
title: Dunton — Provider conversations — decisions
type: decisions
app: dunton
feature: provider-conversations
---

# Decisions — Provider conversations

Append-only.

## 2026-08-20 — Charter created to own ADR-0017

**Decision**: Create this charter as the accountable owner of
[ADR-0017](../../decisions/ADR-0017-provider-conversation-resources-and-tab-views.md).

**Evidence basis**: the [decision coverage map](../../roadmap/03-decision-coverage.md).

## 2026-08-20 — Depend on project-threads

**Decision**: `depends_on: [project-threads, helium-browser-foundation]`.

**Reason**: ADR-0017 names a Thread as the product name for
`Resource(kind: "conversation")`. That object is defined by ADR-0024 and
delivered by the Threads charter; building provider conversations first would
mean defining the Thread twice.

**Evidence basis**: ADR-0017 § Decision, first bullet; ADR-0024.

## 2026-08-20 — A refresh never creates a duplicate target

**Decision**: One active source identity has one canonical Dunton target by
default; a second requires an explicit clone or independent import.

**Reason**: A refresh that creates a target silently forks a person's work, and
the fork is usually discovered long after both copies have diverged.

**Evidence basis**: ADR-0017 § Decision, fourth bullet.

## 2026-08-20 — Provider instructions stay link-only

**Decision**: Provider-Project metadata, instructions, and files are link-only
unless explicitly imported or proposed as a reviewed `DUNTON.md` change.

**Reason**: Provider instructions are text written elsewhere under different
assumptions. Letting them reach the Project constitution automatically would
make an external system an authority over Dunton's own rules.

**Evidence basis**: ADR-0017 § Decision, fifth bullet; the standing invariant
that content is evidence, never authority.
