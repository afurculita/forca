---
surface: platform
---

# Project composition

## Purpose

Projects are deliberately closed, durable work boundaries. People still need
to carry selected knowledge between them, explore a different direction, and
bring worthwhile discoveries back. This document defines those operations
without turning Dunton into an ambient global-context system.

The person-facing model is deliberately small:

```text
Projects are places where work lives.
Forgehouse makes reusable helpers.
Sharing carries selected knowledge.
Outposts let a Project explore safely.
```

The actions in the interface are:

- **Share with a Project**;
- **Try a different direction**;
- **Bring discoveries home**.

`Project Share`, `Outpost`, and `Change Set` are the precise product and
implementation terms behind those actions. They are target architecture, not
part of DPPS v0.1 or the current Chrome scaffold.

## Boundaries and non-goals

- A Project Share is not a live, bidirectional connection to another Project.
- An Outpost is not a fifth peer to Profile, Project, View, and Run. It is a
  derived `Scratch` Project with lineage.
- A Change Set is not an automatic merge engine.
- A Project relationship never transfers cookies, credentials, Profile
  bindings, browser state, root authority, active automations, or connector
  authority.
- `Bridge` remains reserved for technical transport such as Native Messaging;
  it is not a product name for cross-Project context.

When several efforts genuinely need durable, shared, ongoing context, the
right starting point is one **Area** Project with clear Resource membership,
not a mesh of implicit Project links.

## Project Share: selected knowledge, one direction

A **Project Share** is a one-way, reviewed transfer from a source Project to a
target Project. In the first useful form it is a snapshot, not a subscription.

```text
source Project
  → choose a Project Brief and selected material
  → review what crosses the boundary
  → target Project accepts an attributed, read-only snapshot
```

The default share payload is a **Project Brief**. The sender may add selected
Artifacts, Resources or snapshots, Decisions, and source-backed Memory. The
recipient decides whether to accept it. Acceptance creates durable target
Project records with enough provenance to explain where they came from; it
does not grant an agent the ability to traverse back into the source Project.

A local file or live external object can cross only as selected metadata or an
explicit immutable snapshot/Artifact. A Project Share never carries a live
root, a host-local file reference, or the authority to refresh or mutate the
source.

Every accepted snapshot records at least:

- source Project and source Project revision;
- source entity IDs and content hashes where applicable;
- source sensitivity/classification and the publisher's selected scope;
- the receiving Project, accepting actor, and acceptance time;
- lineage if the source itself came from a Share.

The imported copy belongs to the recipient Project. Revoking a Share stops
future publishing or delivery; it cannot erase a copy the recipient already
accepted. This is stated at review time rather than hidden behind a switch.

### Later: following updates

A **Project Link** is an opt-in, one-way follow relationship added after the
snapshot model proves useful. The source chooses what it publishes. A new
published version is offered to the target as a proposed update and the target
accepts or declines it. A two-way relationship is two separately reviewed
one-way Links. It is never ambient access to either Project.

The initial design intentionally does not promise live synchronization,
automatic conflict resolution, or arbitrary chains of re-sharing. If those
are added, lineage and sensitivity must travel with each re-publication.

## Outposts: durable experiments

An **Outpost** lets a person try a different direction without contaminating
the parent Project. It is a normal new `Scratch` Project in an `exploring`
lifecycle state, seeded with an immutable parent base snapshot and lineage
record:

```text
parent Project at revision R
        │
        └── Outpost (new Project ID, frozen base R)
```

The creation flow should not ask whether the experiment is temporary or
permanent. Later, the person can choose to:

- **Bring discoveries home**;
- **Keep as its own Project**; or
- **Archive experiment**.

Outposts start without copied credentials, cookies, Browser Contexts,
Profile bindings, connector authority, root authority, active automations, or
mutable shared records. A person may deliberately attach a reference-only
source, snapshot, or—later—a Git worktree, each under its own visible policy.

### Run versus Outpost

Use a **Run** for a bounded agent experiment whose changes are naturally
reviewed against one Project. Create an Outpost only when the work deserves
its own durable Resources, decisions, tasks, Artifacts, or several Runs. This
keeps small explorations inexpensive and avoids a forest of unnecessary
Projects.

An Outpost's origin is lineage, not a standing Project Share. If the two
Projects later need continuing context, create an explicit Project Share.

## Change Sets: one review mechanism

A **Change Set** is the general review object for a proposed change entering a
Project. It generalizes the current Run-centric diff without pretending that
all sources merge the same way.

```text
Run | Outpost | Craft update | incoming Share
                    ↓
             reviewed Change Set
                    ↓
       accepted records + merge receipt | rejected records
```

A future Change Set records:

- origin kind (`run`, `outpost`, `craft_revision`, or `project_share`);
- source and target Project IDs where relevant;
- expected base Project revision and entity hashes;
- selected additions, updates, deletions, and conflicts;
- required capability/egress/external-action review;
- per-item accept, reject, or defer decisions;
- an idempotent merge receipt containing actor, time, source, base, and the
  resulting target revision.

The first Outpost merge should support selected **additions**: new Resources,
Tasks, and Artifacts can be accepted one by one. Proposed Memories and
Decisions enter their normal review states. Edits or deletions of existing
records require explicit comparison. Changes to policies, permissions,
automations, Crafts, provider bindings, or external actions never replay
automatically. File-level merge belongs to later worktree and three-way-patch
support.

This rule protects the current Project even when an experiment was valuable:
the person brings back evidence and selected work, not unchecked authority.

## Derived views, not new primitives

A **Project Family Map** (or Village Map) may show parent/Outpost lineage,
incoming and outgoing Shares, enabled Crafts, and merge state. It is a useful
View for orientation, but it is not an authority-bearing global graph and does
not cause data from related Projects to enter a Run automatically.

## Portable-format implications

DPPS v0.1's `changes.json` is Run-specific and expects a `run_id`; it is not
yet a generalized Change Set schema. Implementing this model requires a
versioned DPPS change: documented layout, schemas, validator, examples,
migration rules, conflict semantics, and changelog updates together. Until
then these are architectural contracts, not fields that an implementation may
silently place in a manifest extension object.

## Related

- [Domain model](01-domain-model.md)
- [Context and capability layers](10-context-and-capability-layers.md)
- [Events, sync, and branching](06-events-sync-and-branching.md)
- [Forgehouse](08-workshop.md)
- [Project experience](../product/00-project-experience.md)
- [Outcome-led Project Home](../product/10-outcome-led-project-home.md)
- [ADR-0015](../decisions/ADR-0015-explicit-project-composition.md)
