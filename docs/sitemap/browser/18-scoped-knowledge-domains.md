---
page: 18-scoped-knowledge-domains
section: project-and-profile-context
status: proposed
phase: 7
traces-to: product/13; architecture/12; ADR-0019; product/12
---

# 18 — Scoped Knowledge Domains

## Purpose

Make Organization, Team, and Project knowledge available from one native
Knowledge Library while keeping ownership, entitlement, and context selection
unmistakable. A Project can search permitted **Organization X** and **Team Y**
knowledge beside its own records, then deliberately pin or select a particular
version. This is not a global memory surface, a shortcut around a Run Grant,
or a way to silently publish Project work.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A person opens the Knowledge scope switch, chooses a shared-domain result, follows an update/withdrawal/review notice, or starts **Share learning with Team** from selected stable Project work. |
| Visible content | Current Project; selected scope(s); Organization/Team owner and entitlement; result source, version, freshness, classification, and provenance; pin/context selection; publication candidate/review state; and availability/recovery result. |
| Allowed actions | Search/browse entitled domains; open provenance; pin an exact shared version; explicitly capture into the Project; select exact versions for a future Run; prepare a command-originated correction/publication candidate; review a Team publication; inspect update, withdrawal, or receipt. |
| Identity and route | Organization/Team membership is shown as a collaboration entitlement, distinct from Profile, named browsing space/origin-to-space rule, Browser Context, provider Binding, and RoutePlan. Opening a domain never changes a Window's browser identity. |
| Preserved data | Project records, pins, and review receipts are Runtime-owned; shared publication versions are collaboration-domain owned; filters and layout are local View state. Local indexes are rebuildable and policy-aware. |
| Durable owner | Runtime validates Project writes and context selection; the later collaboration service validates entitlement/publication; Browser core owns presentation and browser effects only. |
| Recovery / next state | `not subscribed → request/choose a permitted domain`; `unavailable/withdrawn → show prior reference + policy-safe recovery`; `candidate → publication review`; `published → Team availability`; `conflict/stale → inspect source or publish correction`; `Run selection → Grant/egress review`. |
| Focus / accessibility | Focus reaches the domain switch or search result heading; scope/owner/version are text labels, never color-only; review/withdrawal states announce their exact effect; Escape returns to the invoking Library state. |

## Required states

- **Project-only Library** — the normal early state. It explains that shared
  domains are unavailable until a collaboration Knowledge Link/entitlement is
  configured; it never infers an employer, Team, or account from a Profile.
- **Available Organization/Team domains** — the Library offers clearly labelled
  scope filters: **This Project**, **Team Y**, **Organization X**, and **All
  available**. Blended search ranks useful results but preserves ownership,
  version, source, classification, and freshness in every row.
- **Shared result** — opening a result shows its immutable publication version,
  original source lineage, curator/publisher receipt, rights/retention, and
  whether it may be pinned or explicitly captured. A shared result is not
  silently turned into Project Memory.
- **Command correction** — “correct this Team/Organization guide” resolves to
  the same immutable source version and prepares a Project-local correction or
  publication candidate. It never offers inline mutation of a shared domain or
  treats a command query as curator approval.
- **Pin or use in a Run** — pinning records one exact version under Project
  policy. **Use in this Run** creates an explicit candidate context list; the
  next screen names selected shared and Project references, executor, egress,
  budget, and expiry. A Knowledge Link is not a Grant.
- **Project release to Team** — a release/action opens a candidate built from
  selected stable Project records. It names included/excluded items, sources,
  redactions, classification, audience, expiry, and downstream effect. A
  Project publisher/Team curator accepts or returns it; release status alone
  never auto-publishes knowledge.
- **Published, superseded, or withdrawn** — an accepted publication creates a
  Team-owned immutable version. New versions are offered as labelled updates;
  withdrawal stops new availability and explains pins/references without
  rewriting prior Run receipts or silently deleting separately captured Project
  records.
- **Conflict or access change** — Team/Organization material that contradicts
  Project evidence is a cited conflict, not an override. Entitlement loss shows
  an unavailable state and a policy-safe recovery route, never cached contents
  masquerading as current access.

## Automation boundary

| Automatic mechanics | Review required |
| --- | --- |
| policy-aware indexing; hashes/versions; release-linked candidate collection; provenance/rights checks; duplicate, freshness, and conflict candidates; approved-version delivery; receipts | semantic summary/classification/redaction acceptance; selection of Project material; widening audience; new publication; membership/retention policy; external/model egress; policy-approved release-channel changes |

## Boundaries

- Organization/Team knowledge is a collaboration-domain reference, never a
  Profile, credential, provider Connection, or browser identity.
- A Project-level export/mirror can carry only Project-owned work and
  policy-permitted pins/captures; it cannot re-export a linked Team or
  Organization library. Later domain destinations require curator/policy
  authority and export immutable eligible publication versions only.
- Available knowledge is not ambient model context. Every Run sees an exact,
  versioned selected set through its Grant and egress review.
- Project knowledge remains Project-owned. Publication creates an attributable
  Team/Organization version; it does not change the original record in place.
- This is Phase 7 collaboration architecture. It requires a versioned DPPS and
  collaboration-format evolution before implementation; this Browser page does
  not authorize a cloud store, team sync, or provider integration today.

## Design direction

Materialize **B19 — Knowledge scope and release**. Compare a calm domain
switcher, a clearly labelled mixed-result search, and a release-publication
review against an ordinary browsing state. The design must make the difference
between *available*, *pinned*, *selected for a Run*, and *published to Team*
clear without making routine browsing feel like an enterprise admin console.

## Contract links

- [Scoped Knowledge Domains product contract](../../product/13-scoped-knowledge-domains.md)
- [Project Knowledge](16-project-knowledge.md)
- [Project workbench](17-project-workbench-copilot.md)
- [Knowledge-aware command box](07-knowledge-aware-command-box.md)
- [Browser state contract](state-contract.md)
- [ADR-0019](../../decisions/ADR-0019-scoped-knowledge-domains-and-publication.md)
- [Project export and sync destinations](25-project-export-and-sync-destinations.md)
