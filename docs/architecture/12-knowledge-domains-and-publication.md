---
surface: platform
contract_status: accepted
delivery_status: gated
---

# Knowledge domains and publication

## Purpose

Dunton needs to make valuable knowledge reusable across an organization, its
teams, and the Projects where work is actually done—without turning shared
knowledge into ambient model context or losing the ownership and provenance of
Project work. This is the collaboration model for that problem.

It complements, rather than changes, the core boundaries:

- **Profile** is identity and security.
- **Project** is a durable work boundary and owns its working records.
- **View** is local presentation state.
- **Run** is bounded execution with selected context and temporary authority.

A **Knowledge Domain** is an ownership and publication boundary for knowledge.
It is not a fifth replacement scope, a Profile, a browser container, or a Run.

## The four knowledge positions

```text
Organization Domain              Team Domain                 Project Domain
approved common knowledge   ←    released team knowledge ←   working knowledge
publication policy                team practices                evidence + memory
entitlement governed              entitlement governed          Project canonical

                                          Run
                              exact selected references only
                              temporary; no durable ownership
```

| Position | Durable owner | Can write | How a Project consumes it |
| --- | --- | --- | --- |
| **Organization Knowledge Domain** | Organization collaboration service | Organization-authorized curators and approved publication flows | Entitled reference search or explicitly pinned version. |
| **Team Knowledge Domain** | Team collaboration service | Team curators and approved Project/Team publications | Entitled reference search or explicitly pinned version. |
| **Project Knowledge** | The Project's portable records | Runtime under Project policy and review | Local library, search, and selected Run context. |
| **Run context** | The bounded Run | No durable semantic knowledge write | Exact, versioned selected input; result can propose changes. |

An organization may have multiple teams and a person may belong to several of
them. A Project can link to the Organization Domain and to zero or more
Team Domains. The model deliberately does not invent a universal hierarchy or
make all knowledge visible: each Knowledge Link is constrained by membership,
classification, retention, and the Project's stated purpose.

## Conceptual control-plane model

The shared layer has its own records and authority. It must not be squeezed
into Project-owned Memory or provider Bindings:

| Concept | Canonical owner | Responsibility | Never contains/does |
| --- | --- | --- | --- |
| **Organization** | Collaboration control plane | Tenant identity, baseline policy, Teams, Organization Domain | Does not become a browser Profile or Project package. |
| **Team** | Organization control plane | Group membership, Team Domain, curator roles | Does not grant access to every Project a member touches. |
| **Knowledge Domain** | Organization or Team | Published knowledge versions, domain-level governance | Does not own Project working records or credentials. |
| **Domain entitlement** | Organization control plane | `discover`, `read`, `propose`, `publish`, `curate`, or `admin` subject to policy | Does not grant model egress, browser access, or source-Project access. |
| **Knowledge Link** | Project plus control-plane reference | Project-scoped allowed domain/channel, filters, pin/follow policy | Does not contain membership tokens, copied library content, or a Connection. |
| **Knowledge Publication / Release** | Target Domain | Immutable selected version, provenance, audience, receipt, supersession/withdrawal | Does not mutate original Project records in place. |
| **Project pin** | Project | Exact publication/version reference or permitted immutable snapshot with lineage | Does not keep a revoked source silently readable. |
| **Run context reference** | Run | Frozen selected Project/Domain version for one execution | Does not persist as accepted Memory or make future Runs eligible. |

The control plane may expose a membership/entitlement assertion to the Runtime,
but it never hands the UI a raw token or turns an assertion into a Profile
Connection. Project exports preserve only permitted opaque Link references and
pinned/captured lineage; they do not export live membership, ACLs, or domain
caches.

## Owned records and derived libraries

Within a Project, the existing Resources, Memories, Decisions, Tasks,
Artifacts, Relationships, and cited Run outputs remain canonical. **Project
Knowledge** is their derived local library.

Organization and Team libraries use the same human vocabulary—Sources,
Remembered, Outputs, Review—but must retain independent ownership. A Project
search result from a shared domain is a **published reference**, not an
unattributed Project Memory. A person may pin a particular published version
or explicitly capture it into the Project when local continuity or export is
needed. The pinned/captured record always keeps its source domain and version.

```text
Shared published record
        │
        ├── reference in a Project search result (no Project copy)
        ├── pinned version in a Project (explicit reproducibility reference)
        └── captured/accepted Project record (explicit local copy, with lineage)
```

Search/index caches are rebuildable and policy-aware. They may index the
metadata and content a device is entitled to retrieve, but they never become
the canonical shared store or keep revoked content available by accident.

## Knowledge Links and context flow

A **Knowledge Link** is the logical association from a Project to a named
shared domain or publication channel. It defines:

- the source domain and its current entitlement/membership basis;
- permitted categories, classifications, and retention behavior;
- whether the Project follows latest approved publication or pins versions;
- local cache/offline rules and the recovery state when entitlement changes;
- the explicit selector used to create a Project reference or a Run context.

It does **not** carry a credential, team membership token, browser session,
provider Connection, or authority to change the source domain.

Project creation or an explicit primary-Team affiliation may cause the
Organization control plane to provision visible default Links to the eligible
Team and Organization domains. That provisioning is a policy-governed
association, not a Profile/account inference or data import. Optional Links
can be narrowed or removed by the Project's authorized person; a mandated Link
remains visible and still cannot select context or egress on its own.

The consumption path is always explicit:

```text
membership / organization policy
        → Project Knowledge Link
        → search result or selected published version
        → Run context review
        → Run Grant + egress decision, when a model/executor is used
```

The membership/policy check controls whether a source can be discovered or
read. The Run Grant controls use in execution and any egress. Neither implies
the other. If access is withdrawn, a shared result becomes unavailable with an
explanation; an already completed Run keeps its attributed, versioned input
record for audit subject to its retention policy.

## Publication and release flow

A **Knowledge Publication** transfers selected knowledge from an owner domain
to a wider target domain. It is one-way, versioned, and reviewed. It is not a
live shared folder or two-way synchronization.

### Project release to Team

1. A Project release, accepted Artifact, or explicit **Share learning with
   Team Y** action identifies a stable Project revision.
2. The Runtime automatically prepares a **publication candidate** from
   explicitly linked material: source references, accepted Memory, Decisions,
   implementation/Artifact versions, freshness, duplicates, and policy checks.
3. A Project publisher and/or Team curator reviews selection, wording,
   sensitivity, redaction, licensing, expiry, audience, and downstream effect.
4. Acceptance creates an immutable Team publication version with full lineage.
5. Entitled Team Projects can discover it through their Knowledge Links. They do
   not silently import it, and existing Projects do not receive new model
   context simply because a release happened.

The Project's source records remain Project-owned. The Team domain owns the
published version. Subsequent Project edits result in a proposed update, never
mutate a previous team release.

### Team publication to Organization

Team-to-Organization follows the exact same mechanics with an Organization
curator/policy review. A Team may publish a synthesized or redacted version
that links back to released Project evidence. It must not automatically expose
every Team publication upward.

### Corrections, withdrawal, and conflict

Published knowledge uses additions, supersession, expiry, and withdrawal rather
than hidden destructive edits. Withdrawal stops future discovery/delivery and
raises review/recovery for pins or Knowledge Links. It does not erase a Project
record that was deliberately captured/accepted under a separate permitted
policy. Conflicts between shared knowledge and Project evidence are surfaced as
cited contradictions; shared knowledge does not automatically override a
Project Decision or constitution.

## Publication record requirements

Before shared-domain implementation, the format must support a publication
record with at least:

| Field group | Why it matters |
| --- | --- |
| Source and target domain IDs; source entity IDs, revisions, and hashes | Provenance, idempotency, and reproducibility. |
| Publication version, status, supersession/withdrawal state, timestamps | Stable review and update semantics. |
| Publisher, curator/approver, release/change-set cause, receipts | Attribution and audit. |
| Classification, retention, rights/license, redactions, audience policy | Safe sharing and legal/organizational governance. |
| Reference/pin/capture downstream links | Explain impact and avoid hidden copies. |
| Entitlement and cache/recovery result | Avoid showing stale access as current permission. |

DPPS v0.1 does not yet define these records. It retains a single Project
package and only `project`/`run` Memory scopes. A future version must introduce
this model as a coherent collaboration format—not as provider-specific fields
or undocumented `extensions` blobs—and update schemas, examples, validation,
migrations, events, export/redaction, and sync/conflict behavior together.

## Destination projections of shared knowledge

Reading a Team or Organization Knowledge Domain does not permit a Project to
republish it through Notion, a folder, or any other destination. A Project
export can include only Project-owned records and policy-permitted pins/copies;
it carries an opaque Knowledge Link rather than a whole linked library.

Later, a Domain may maintain its own Destination Binding for eligible immutable
publication versions. That control-plane binding needs a domain curator's
authority and preserves publication version, source/target domain, audience,
classification, rights, retention, redactions, mapping, and delivery receipt.
It is distinct from both a Project Binding and a person's Profile Connection.
External mirrors never change a publication or access policy merely because
their target was edited or deleted.

## Automation tiers

| Tier | Can happen automatically | Must stay reviewed |
| --- | --- | --- |
| **Local mechanics** | Index/build cache, hash/version, source and lineage links, duplicate/freshness detection, release-diff computation, receipts | None of these assert semantic truth or widen access. |
| **Publication preparation** | Collect policy-eligible candidates, identify missing source/rights metadata, suggest redactions/classification/summaries, create preview | Selection, semantic rewrite, acceptance, audience expansion, and publication. |
| **Post-approval delivery** | Distribute an immutable accepted version to its stated entitled subscribers; refresh availability/index state; surface updates | Adding a new audience, reclassifying content, auto-promoting a Project finding, or republishing inferred meaning. |
| **Later policy-approved channel** | Only a closed, deterministic, explicitly approved release selector with audit, rollback, expiry, and delivery receipts | Any open-ended model-driven publishing rule or policy change. |

This makes release administration fast without allowing the system to infer
which unfinished Project material is safe or useful to share.

## UX model

Inside a Project, the Knowledge Library presents ownership as a first-class
filter rather than a hidden ranking feature:

```text
Knowledge in Project A
  Project A — Working knowledge
  Team Y — Released team knowledge · available
  Organization X — Approved organization knowledge · available
```

Results show scope/owner/version before a person opens or selects them. The
most useful actions are plain language:

- **Keep in Project** — create a Project-owned source, note, or proposal.
- **Pin this version** — retain a stable shared reference for this Project.
- **Use in this Run** — add the exact reference/version to a bounded context
  review; it does not send data yet.
- **Share learning with Team** — prepare a reviewable publication candidate
  from selected Project knowledge or a release.
- **Publish to Organization** — a Team-curator action with its own audience
  review.

Routine updates are quiet; new availability, withdrawal, a conflict, or a
publication awaiting review becomes an Attention/Review item rather than a
surprise in ordinary browsing.

## Non-goals and invariants

- No global, invisible context pool or provider-owned canonical knowledge base.
- No automatic import of all organization/team data into a Project export.
- No use of Team/Organization knowledge as model context without exact Run
  selection, Grant, and egress review.
- No membership, Connection, Profile, or browser-session transfer through a
  Knowledge Link or Publication.
- No silent outward sharing caused merely by Project completion/release.
- No automatic override of local Project decisions by a higher domain's
  knowledge content.

## Related

- [ADR-0019](../decisions/ADR-0019-scoped-knowledge-domains-and-publication.md)
- [Project Knowledge](../product/12-project-knowledge.md)
- [Scoped Knowledge Domains](../product/13-scoped-knowledge-domains.md)
- [Project composition](09-project-composition.md)
- [Context and capability layers](10-context-and-capability-layers.md)
