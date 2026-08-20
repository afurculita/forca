---
title: Dunton — Project composition — decisions
type: decisions
app: dunton
feature: project-composition
---

# Decisions — Project composition

Append-only.

## 2026-08-20 — Charter created to own ADR-0015

**Decision**: Create this charter as the accountable owner of
[ADR-0015](../../decisions/ADR-0015-explicit-project-composition.md).

**Reason**: ADR-0015 was accepted on 2026-08-20 and immediately became an
unowned accepted decision.

**Evidence basis**: the [decision coverage map](../../roadmap/03-decision-coverage.md);
ADR-0015's acceptance note recording eight dependents already relying on its
vocabulary.

## 2026-08-20 — Freeze the Change Set contract before anything else ships

**Decision**: Make the single frozen Change Set contract this charter's first
deliverable, ahead of Share, Outpost, and Link.

**Reason**: Six accepted ADRs cite Change Set as their review model while no
frozen contract exists. Every day that continues, each citing feature is free to
invent its own review shape, and reconciling them later is breaking work.

**Evidence basis**: ADR-0015 § "Delivery gates" item 3; the dependents table in
its acceptance note (ADR-0008, 0018, 0021, 0022, 0023, 0024).

## 2026-08-20 — Refuse out-of-scope return kinds loudly

**Decision**: An Outpost return that contains existing-record edits, deletions,
policy, permission, automation, Craft, binding, external-action, or file-merge
changes **refuses them with a reason** rather than skipping them.

**Reason**: Silent skipping makes a partial return indistinguishable from a
complete one, which is exactly the provenance failure the review model exists
to prevent.

**Evidence basis**: ADR-0015 § "Scope held at acceptance"; the standing project
rule that "completed" is wrong if anything was skipped silently.

## 2026-08-20 — State non-revocability at the moment of sharing

**Decision**: The interface says, at share time, that an accepted recipient copy
cannot be recalled.

**Reason**: People reasonably assume digital sharing is revocable. The snapshot
model makes it not, and discovering that later is a trust failure.

**Evidence basis**: ADR-0015 § "Trade-offs" and § "Scope held at acceptance" —
"product language must never imply otherwise".
