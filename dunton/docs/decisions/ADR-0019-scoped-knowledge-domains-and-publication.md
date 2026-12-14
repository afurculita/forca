# ADR-0019: Use scoped Knowledge Domains and reviewable publication

- **Date:** 2026-08-16
- **Status:** Accepted, later-stage

## Context

People work inside more than one durable circle. An organization may have an
approved knowledge base; a team may maintain operating knowledge that should
be reused by its Projects; and each Project needs a private working body of
evidence, decisions, and memory. Releasing part of a Project should make the
right learning reusable by its team without turning every Project into a copy
of every other Project—or silently exposing unfinished work.

Treating this as one global "memory" pool is unsafe and hard to correct. It
would blur ownership, sensitivity, freshness, and the distinction between
knowledge that is *available to look up* and context that is *actually sent to
a model or Run*. It would also confuse organization policy with the content of
an organization knowledge base.

## Decision

### Knowledge has owned domains, not one ambient hierarchy

A **Knowledge Domain** is an owned, governed collection of published or
working knowledge. It is a collaboration model, not a replacement for
Profile, Project, View, or Run:

| Domain | Owns | Typical audience | Role in a Project |
| --- | --- | --- | --- |
| **Organization** | Organization-approved knowledge and publication policy | Entitled organization members | Searchable reference, never automatic Run context. |
| **Team** | Team practices, released Project learnings, and team-curated knowledge | Entitled team members | Searchable reference, never an implicit copy of team work. |
| **Project** | Working sources, accepted Memory, Decisions, Artifacts, and proposed findings | Project participants | Canonical working knowledge for that effort. |
| **Run** | A temporary selected context set and observations | One bounded execution | Not a Knowledge Domain; it owns no lasting shared memory. |

**Project Knowledge** remains the Project-owned, derived library established by
ADR-0018. Organization and Team knowledge are separate owned domains that a
Project may be allowed to discover and reference. An organization or team
membership is an access-policy fact; it is not a Profile credential, a Project
Binding, or model authority.

Organization policy can constrain classification, retention, and egress. Its
knowledge content is still evidence, not authority: text in a knowledge item
cannot create a Connection, Binding, Grant, automation, or policy exception.

### Availability is not injection

A Project may have one primary Team affiliation where helpful, plus explicit
read-only **Knowledge Links** to eligible Team and Organization domains. The
ordinary Knowledge Library can search linked domains together,
but every result states its owner, scope, publication version, source,
classification, freshness, and availability. A Project can pin an approved
reference/version when reproducibility matters; it does not need to import the
entire domain.

```text
Organization X Knowledge ───────────┐
                                    ├─ available reference search in Project A
Team Y Knowledge ───────────────────┤
                                    │
Project A Knowledge (owned work) ───┘
                                    ↓ explicit selected references
                              bounded Run Grant / egress review
```

Opening a Project, opening Knowledge, or running a search never sends all
available Organization, Team, or Project material to a model. A Run receives
only the exact selected references and publication versions shown in its
context/egress review. A Knowledge Link grants discoverability under policy; it
does not grant provider, credential, browser, or write authority.

When a person deliberately creates or affiliates a Project with Team Y, an
Organization policy may provision visible default Links to Team Y and
Organization X after entitlement checks. This is a convenient, inspectable
association—not Profile/account inference, an import, or a change to Run
context. A person can narrow or remove optional Links; mandated policy Links are
still visibly labelled and can never force egress.

### Releasing Project learning creates a published version; it does not move it

When Project work is ready to be shared, Dunton creates a **Knowledge
Publication** candidate. The candidate names selected sources, accepted
Memories, Decisions, Artifacts, and supporting provenance; it also carries
classification, licensing/retention, redaction, freshness, and lineage checks.

```text
Project working knowledge
  → deterministic release candidate (automatic preparation)
  → publisher/Team curator review
  → immutable Team publication version
  → available to entitled Team Projects as a reference
  → optional Team-curated Organization publication
```

The original Project records remain owned by the Project. "Becomes team
memory" therefore means that an approved, attributable Team-owned published
version is created from selected Project knowledge; it never mutates the
Project record's scope in place or silently copies unrelated Project material.
Publishing upward from a Team to the Organization is the same one-way,
reviewed process. It is not automatic aggregation.

Every published version records at least:

- source domain, entity IDs, content hashes, and source revisions;
- publisher, curator/approver, time, release/change-set reason, and policy
  checks;
- classification, retention, license/rights, freshness/expiry, redactions,
  and permitted audience;
- downstream references and later supersession, withdrawal, or correction.

A later correction can publish a new version or withdraw future availability.
It does not rewrite a previously selected Run context or secretly erase a
Project copy that was deliberately captured or accepted under its own policy.

### Automate preparation and distribution mechanics, not semantic promotion

The Runtime may automatically build indexes; preserve provenance; find
duplicates, release-linked records, stale sources, and policy violations; make
publication candidates; calculate diffs; and deliver an already-approved
immutable publication to entitled subscribers. These actions create receipts.

It may propose classification, redaction, summary, relationships, release
notes, supersession, or a publication set, but those semantic recommendations
remain reviewable. Creating/widening an audience, accepting a generated claim
as Team or Organization memory, publishing an inferred interpretation, and
changing access/retention/publication policy require the authorized person or
domain curator. A later narrowly defined, policy-approved mechanical release
channel needs its own explicit policy, immutable selector, audit, rollback, and
format decision; it is not implied by ordinary automation.

### Conflicts preserve local agency

Organization and Team knowledge can contradict or be less current than a
Project's evidence. Dunton surfaces this as a cited conflict or freshness
signal. Higher-level knowledge does not overwrite Project Memory, Decisions,
or constitution. Organizational *policy* may constrain what may be published
or sent externally; organizational *knowledge* remains reference material.

### This is a future collaboration-format evolution

DPPS v0.1 represents one portable Project and supports only `project` and
`run` Memory scopes. It has no canonical Team/Organization domain, Knowledge
Link, publication, membership, or revocation record. This decision
does not add undocumented extension fields or change those schemas.

Implementing shared domains requires a versioned collaboration/DPPS evolution
with domain and membership semantics, publication/Knowledge Link records,
portable reference and export rules, event/conflict/revocation behavior,
schemas, examples, validator coverage, changelog, and migration rules. Until
then, team and organization knowledge may be shown only as clearly external,
reference-only integrations—not as silently persisted DPPS state.

## Consequences

- People can work with organization and team knowledge from inside a Project
  without a global context pool or mass import.
- Released Project learning becomes durable Team knowledge with provenance,
  review, and a stable version rather than a mutable shared folder.
- A Project remains the canonical owner of its working state; team and
  organization domains own their separate published records.
- Search and discovery can be fast and largely automatic, while use in a Run,
  semantic promotion, and audience expansion remain legible decisions.
- Collaboration requires a deliberate later data-model and sync investment;
  it is not an extension-MVP feature.

## Related

- [Scoped Knowledge Domains](../product/13-scoped-knowledge-domains.md)
- [Knowledge domains and publication architecture](../architecture/12-knowledge-domains-and-publication.md)
- [Project Knowledge](../product/12-project-knowledge.md)
- [Project composition](../architecture/09-project-composition.md)
- [ADR-0018](ADR-0018-project-knowledge-and-reviewable-automation.md)
