---
surface: platform
contract_status: accepted
delivery_status: gated
---

# Scoped Knowledge Domains

## One Knowledge Library, clear ownership

People should be able to find the knowledge their organization and team have
already earned while working in a Project—without wondering whether every
private Project, browser tab, or conversation has become shared context.

Dunton therefore presents one **Knowledge Library** with clearly owned
domains, rather than one undifferentiated memory system:

```text
Organization X  →  approved organization knowledge
Team Y          →  released team knowledge and practices
Project A       →  active working knowledge for this effort
Run             →  selected temporary context only
```

Project A's own evidence, notes, Memories, Decisions, and outputs remain its
canonical working knowledge. Organization X and Team Y appear as available
reference sources only when the person is entitled to them and the Project has
the relevant Knowledge Link. They are never silently copied into the Project or
sent to a model because a person opened the Library.

When a person creates or explicitly affiliates a Project with Team Y, Dunton
can provision visible default Links to Team Y and Organization X after an
entitlement check. This makes the useful sources available from the start
without inferring an employer from a browser Profile, importing data, or
silently selecting it for a Run. Optional Links can be narrowed or removed;
policy-mandated Links remain visible and still never force egress.

## The everyday Project experience

The Knowledge Library has a simple scope switch:

| Scope | What the person sees | What it means |
| --- | --- | --- |
| **This Project** | Working sources, notes, accepted/proposed Memory, Decisions, and outputs | Project-owned state. |
| **Team Y** | Released learning, practices, and approved team references | Team-owned, versioned references. |
| **Organization X** | Approved policies, playbooks, standards, and reusable evidence | Organization-owned, versioned references. |
| **All available** | A labelled blend of the three | A search convenience, not a pooled data store. |

Each result shows its owner, source, version, freshness, classification, and
why it is available. A result may be opened, cited, or selected; it is not
automatically remembered locally.

The actions stay straightforward:

- **Keep in Project** creates a Project-owned source, note, or review proposal.
- **Pin this version** records an explicit, reproducible reference to a Team
  or Organization item in the current Project.
- **Use in this Run** puts exact references and versions into the normal Run
  context review. The person still sees the executor, egress, and budget before
  anything is sent.
- **Share learning with Team** creates a reviewable release candidate from
  selected Project work.
- **Publish to Organization** is a Team-curator action, not an ordinary
  Project save action.

The command box can use these same actions conversationally, but not change
their authority: “find the Team guide” is a labelled local lookup; “keep it”
creates a Project-owned pin/capture with lineage; and “correct it” prepares a
Project-local correction or publication candidate against an exact shared
version. It never edits Team/Organization knowledge in place or sends a whole
domain to a model.

## When Project work is released

The release flow is designed for the common moment: Project A ships something,
and its hard-won decisions, tested procedure, evidence, or release notes should
help Team Y next time.

```text
Project A release
  → Dunton prepares a candidate from linked, stable work
  → reviewer checks the exact learning, sources, redaction, audience, and expiry
  → Team Y receives an immutable, attributed published version
  → Team Projects can discover and deliberately reuse it
```

Dunton can automate the tedious part: gather linked release material, preserve
citations, compare versions, find duplicates, flag old sources, create a
summary/release-note proposal, and show what changed. It does not silently
publish a model interpretation, make a private finding team-visible, or widen
the audience because a Project changed status.

The original Project record stays in the Project. The Team gains a published
version with its own source trail, curator receipt, and lifecycle. A later fix
creates a new version or withdrawal notice; it does not rewrite history behind
someone's back.

## Example: Organization X, Team Y, several Projects

Mira works at **Organization X** on **Team Y**. She has Projects for a product
launch, a customer migration, and a research effort.

1. The launch Project has Team Y and Organization X as available knowledge
   sources. Mira searches *release rollback* and sees an Organization standard,
   a Team Y procedure, and current Project evidence clearly labelled by owner.
2. She pins the current Team procedure to the launch Project and selects the
   Organization standard plus two Project sources for a bounded Run. The Run
   review names all four exact versions; nothing else from either library goes
   to the model.
3. At release, Dunton prepares a Team-publication candidate from the approved
   rollback guide, decision record, tested validation steps, and citations.
   Mira and a Team curator remove a customer-specific note, set an expiry, and
   publish it as a Team Y release-learning version.
4. A future Project in Team Y can discover the new procedure. It is available
   to search; it does not overwrite that Project's existing Decisions. Later,
   the Team may publish a redacted, organization-wide version through a second
   review.

This also handles a person who belongs to several teams: only the Team domains
they are entitled to appear, and each Project shows exactly which domains it
can use.

## What is automatic, what is reviewed

| Automatic after an explicit save/release trigger | Proposed for review | Always controlled by a person/domain curator |
| --- | --- | --- |
| Indexing, deduplication, source and version lineage, release-linked candidate collection, freshness checks, delivery of an already-approved version, receipts | Summaries, classification/redaction suggestions, relationships, source gaps, update/release candidate | Accepting semantic Memory; changing a Decision; audience expansion; publishing a new version; withdrawal policy; sending selected knowledge to a model/service; changing membership or retention policy |

An organization may later define narrowly scoped, deterministic release
channels for already-approved templates. Those need visible policy, fixed
selectors, audit, rollback, and expiry; they are not an implicit consequence of
using automation.

## Trust boundaries

- **Knowledge is not policy.** Organization/Team content can guide work but
  cannot grant capabilities, alter a Project constitution, or overrule a local
  Decision automatically. Security/egress policy remains separate.
- **Availability is not context.** A Knowledge Link lets the person find a
  published source. It does not send it to a model or grant a Run permission.
- **Publication is not a move.** Sharing selected Project learning creates a
  separate version in the receiving domain; it leaves the Project's original
  records intact.
- **Membership is not a credential.** It grants entitlement checks, not access
  to Profile sessions, Connections, browser storage, or provider accounts.
- **Access changes are visible.** If an item is withdrawn or a membership
  changes, Dunton shows what is no longer available and preserves attributable
  historical references according to retention policy.
- **Reading is not redistribution.** A Project export/mirror can carry its
  own records and policy-permitted pins/captures, not a whole linked Team or
  Organization Library. Later domain-level destinations export only eligible
  immutable publication versions under curator and domain policy.

## Delivery boundary

This is a collaboration-phase model, not part of the current extension MVP or
DPPS v0.1. The initial Project Knowledge Library remains useful on its own.
Before Organization/Team domains ship, Dunton needs a versioned collaboration
format for domains, memberships, publication versions, Knowledge Links,
entitlements, revocation, export/redaction, conflict handling, and audit.

## Related

- [Project Knowledge](12-project-knowledge.md)
- [Knowledge domains and publication architecture](../architecture/12-knowledge-domains-and-publication.md)
- [ADR-0019](../decisions/ADR-0019-scoped-knowledge-domains-and-publication.md)
- [Project composition](../architecture/09-project-composition.md)
- [Browser Knowledge Domains sitemap](../sitemap/browser/18-scoped-knowledge-domains.md)
- [Project export and sync destinations](14-project-export-and-sync-destinations.md)
