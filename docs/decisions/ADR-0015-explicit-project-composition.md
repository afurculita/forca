# ADR-0015: Compose Projects through explicit Shares, Outposts, and Change Sets

- **Status:** Proposed
- **Date:** 2026-08-14

## Context

Projects are Dunton's durable, portable work boundaries. People nevertheless
need to bring selected understanding from one Project to another, experiment
without destabilizing the original, and selectively return useful work. A
global context pool, a live bidirectional bridge, or a traditional implicit
fork would weaken Project boundaries and make agent authority difficult to
explain.

DPPS v0.1 currently supports Run-centric changes only. It has no normative
portable representation for cross-Project snapshots, derived-Project lineage,
or generalized review receipts.

## Decision

Dunton will use a small, explicit composition model:

- **Project Share** is the user-facing one-way transfer of a reviewed,
  attributed snapshot. The default payload is a Project Brief, optionally with
  selected Artifacts, Resources, Decisions, Tasks, or source-backed Memory.
  It never grants live access to the source Project.
- **Project Link** is a later opt-in, one-way follow relationship. The source
  publishes a new version and the target explicitly accepts it. A two-way
  relationship is two independently reviewed Links.
- **Outpost** is a derived `Scratch` Project with a new Project ID, a frozen
  parent base revision, and lineage. It is not a fifth fundamental object or a
  live fork.
- **Change Set** is the common review model for an incoming Share, an Outpost
  return, a Run, or a Craft update. It records base state, selected proposed
  changes, dispositions, conflicts, and an idempotent merge receipt.

The everyday actions are **Share with a Project**, **Try a different
direction**, and **Bring discoveries home**. `Bridge` remains a technical
transport term, not a cross-Project product term.

No Share, Link, or Outpost transfers credentials, cookies, Browser Contexts or
named-space identifiers, origin-to-space rules, Connection authority, roots,
active automations, enabled Craft authority, or Run grants. An agent receives
an accepted Share only as explicitly selected target-Project context; it cannot
traverse to the source Project.

Selected local files and live external objects cross only as metadata or an
explicit immutable snapshot/Artifact, never as a live root, host-local path,
or continuing source authority.

Later Organization/Team reusable knowledge is governed separately by
[ADR-0019](ADR-0019-scoped-knowledge-domains-and-publication.md): a Knowledge
Publication creates a shared-domain version with entitlement and curator
review. It is not a Project Share, Project Link, or route to ambient
cross-Project access.

The first Outpost-return implementation is additive and review-led. New
Resources, Tasks, Artifacts, and relationships can be selected. Memories and
Decisions remain proposed records. Existing-record edits/deletions, policies,
permissions, automations, Crafts, provider bindings, external actions, and
file merges require dedicated comparison or later three-way merge semantics;
they never apply automatically.

## Consequences

### Positive

- Cross-Project learning is useful without losing containment or provenance.
- People do not need to decide whether an experiment is temporary or permanent
  at creation time; an Outpost can be kept, promoted, merged selectively, or
  archived later.
- One Change Set surface keeps review behavior understandable across Runs,
  experiments, Shares, and Craft changes.
- An Area remains the simpler model for enduring shared context across a set of
  efforts.

### Trade-offs

- Snapshot-first sharing is less magical than a shared live workspace.
- A later DPPS revision must define entity schemas, payload layout, lineage,
  receipts, import/export/redaction behavior, migration, validation, and
  conflict rules together.
- The product needs clear provenance and review interfaces before these flows
  should ship.
- Shares cannot be assumed revocable in the sense of erasing an already
  accepted recipient copy.

## Related

- [ADR-0003](ADR-0003-dunton-owns-canonical-project.md)
- [ADR-0004](ADR-0004-profile-project-view-run.md)
- [ADR-0005](ADR-0005-local-first-portable-folder.md)
- [ADR-0006](ADR-0006-steward-and-isolated-workers.md)
- [ADR-0007](ADR-0007-native-runtime-and-capability-broker.md)
- [ADR-0014](ADR-0014-forgehouse-crafts-and-profile-installs.md)
- [ADR-0019](ADR-0019-scoped-knowledge-domains-and-publication.md)
- [Project composition](../architecture/09-project-composition.md)
