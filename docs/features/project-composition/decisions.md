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

## 2026-09-11 — A dependency is a subscription to a published Outcome

**Decision**: "Waiting for" means the target Project subscribes to one named
Outcome that the source Project publishes with evidence. The Outcome travels
as a one-item Project Share. Nothing else about the source crosses. A source
update is never readiness evidence by itself.

**Reason**: The two alternatives both break a founder boundary. A person
marking work "ready" is a task status — the planning tool Dunton refuses to
become. An agent inferring readiness from the source Project's Runs is ambient
cross-Project reading, which ADR-0015 forbids. Publishing a named Outcome is
the only option that fits both.

**Evidence basis**: founder acceptance 2026-09-11 in the
[relationships discussion](../../research/2026-09-11-project-relationships-and-shared-knowledge-discussion.md)
§ "Merged reviewer proposals"; ADR-0015 § "Decision" (Share is the only
one-way transfer); [GLOSSARY](../../GLOSSARY.md) § Outcome.

## 2026-09-11 — Two relationship words, not three

**Decision**: The user-facing relationships are **Uses** (with a version
stance: keep this version, or follow updates) and **Waiting for** (a named
Outcome). There is no "Related to" relationship.

**Reason**: A relationship with no effect is built and then unused. Ordinary
links already give navigation. Every extra noun is a setup step, and the
founder's test is that a person can save, act, and return without organizing
relationships first.

**Evidence basis**: founder clarification 2026-09-11 ("knowledge and actions,
not project management"); the same discussion note.

## 2026-09-11 — An Area is the personal shared-knowledge home

**Decision**: A person's reusable knowledge (company facts, brand guide,
conventions, research) lives in an Area Project. Other Projects use it through
a Share or Link. No new container type is added for this.

**Reason**: A fourth container beside Profile, Project, and Knowledge Domain
would need its own authority rules and would leave the Profile Library's
bookmarks role ambiguous. Knowledge Domains stay team and organization
scoped and are gated on entitlement and sync.

**Evidence basis**: same discussion note; [ADR-0019](../../decisions/ADR-0019-scoped-knowledge-domains-and-publication.md)
non-goals; [GLOSSARY](../../GLOSSARY.md) § Area.

## 2026-09-11 — Every Run states what it can see

**Decision**: A Run shows one sentence naming exactly what it can read: this
Project plus the explicitly selected items, and nothing from other Projects
or Domains beyond those. The sentence is present before the Run starts and in
its review.

**Reason**: ADR-0019's "availability is not injection" is a policy the person
cannot otherwise check. One visible sentence turns it into something they can
verify at a glance, and answers the real question — did the AI read my other
Project?

**Evidence basis**: same discussion note; ADR-0015 § "Decision" (an agent
receives an accepted Share only as explicitly selected context); sitemap
[17d](../../sitemap/browser/17d-native-run-workspace-and-review.md) carries
the state.
