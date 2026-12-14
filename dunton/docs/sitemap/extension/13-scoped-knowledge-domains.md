---
page: 13-scoped-knowledge-domains
section: project-knowledge
status: proposed-phase-7
phase: 7
traces-to: product/13; architecture/12; ADR-0019; product/12
---

# 13 — Scoped Knowledge Domains

## Purpose

Give Dunton for Chrome a shared Project-library expression of Organization,
Team, and Project knowledge. A person can see which published domains are
available to the bound Project, search clearly labelled results, pin an exact
version, select it for a future Run, or prepare Project learning for Team
review. Chrome does not become a team knowledge-base client, browser-identity
manager, or a separate collaboration store.

This is a later Phase-7 shared capability. Until collaboration domains and
their portable/sync contract exist, the extension exposes only Project
Knowledge from page 12.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A person opens the shared-domain scope from Project Home/side panel/HUD, follows a publication/recovery notice, pins a result, selects it for a future Run, or chooses **Share learning with Team**. |
| Visible content | Bound Project; Organization/Team domain names and entitlement/availability; source, owner, version, freshness, classification, and provenance; publication candidate status; Runtime/collaboration availability. |
| Allowed actions | Browse entitled shared references; inspect provenance; pin/capture explicitly; add exact versions to the Source Tray; prepare/review a publication candidate; inspect receipt, update, withdrawal, or access recovery. |
| Preserved data | Project pins/captures and receipts are Runtime state; collaboration-domain publication state is service state; HUD/panel placement and query are presentation state. |
| Durable owner | Runtime owns Project changes and validates context selection. The future collaboration service validates domain entitlement/publication. Chrome displays typed state and never claims success before a receipt. |
| Recovery / next state | `unbound → bind/choose Project`; `not available → explain Knowledge Link/entitlement`; `candidate → review`; `withdrawn → source/recovery`; `selected → Source Tray/Grant`; `Runtime/collaboration unavailable → preserve data + repair/retry`. |
| Focus / accessibility | Scope, owner, version, and withdrawal use visible text; focus enters scope/search; a publication review is labelled and reversible; Escape closes only the invoked surface. |

## Required states

- **Project-only** — the extension does not infer an employer, Team, or account
  and does not show shared data before entitlement has been confirmed.
- **Available shared results** — Organization/Team results remain labelled by
  domain, version, source, classification, and freshness. Search is a lookup,
  not capture, egress, or context injection.
- **Pin / capture / Run selection** — a pin saves an exact reference; an
  explicit capture makes a Project-owned copy with lineage; Run selection goes
  through the Source Tray and ordinary Grant/egress review. A Knowledge Link is
  not a credential or Grant.
- **Share learning with Team** — the extension may start a typed Runtime
  request for a reviewable publication candidate, but it never silently shares
  a Project's sources, Thread text, notes, or generated findings.
- **Update, withdrawal, access change, or conflict** — present a calm
  explanation and exact next action. A higher-domain knowledge result never
  overwrites Project Memory or a Project Decision automatically.

## Boundaries

- No extension-owned knowledge database, background team sync, session/cookie
  access, transcript harvesting, or hidden model context.
- Membership and Organization/Team policy are collaboration entitlements, not
  Profile Connections or browser identity. Chrome never switches a Profile to
  make knowledge appear.
- Automated work may index, compare versions, prepare candidates, and deliver
  an already-approved immutable publication. Semantic promotion, audience
  expansion, publication, policy change, and model/service egress remain
  reviewed.
- Project-level export/mirror carries Project-owned records and permitted
  pins/captures only; it cannot republish a linked Team/Organization library.
  Later Domain destinations require curator/policy authority and immutable
  publication versions.

## Design direction

Materialize **C12 — Knowledge scope and release** in a compact Project Home,
side-panel, and invoked-HUD state. Explore a scope switch, mixed owned-result
labels, a single exact-version context selection, and a restrained Team-release
review without turning the Chrome extension into browser chrome or an
enterprise-admin dashboard.

## Contract links

- [Scoped Knowledge Domains](../../product/13-scoped-knowledge-domains.md)
- [Project Knowledge](12-project-knowledge.md)
- [Source Tray](20-source-tray.md)
- [Extension state contract](state-contract.md)
- [ADR-0019](../../decisions/ADR-0019-scoped-knowledge-domains-and-publication.md)
- [Project export and sync destinations](14-project-export-and-sync-destinations.md)
