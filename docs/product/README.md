---
surface: platform
---

# Product contracts

These documents describe accepted product behavior and boundaries. They do not
schedule implementation. [`DUNTON.md`](../DUNTON.md) is the constitution,
accepted [`decisions/`](../decisions/) hold decision authority, and
[`features/`](../features/) own delivery.

## Status metadata

Status has two independent dimensions:

- `contract_status` says whether the product or architecture contract is
  accepted. It does not imply that code exists.
- `delivery_status` says whether the capability is specified, proposed for the
  future pool, gated, queued, in progress, completed, or superseded.

RFC `status` records the RFC's disposition and names the resulting ADR. Feature
charters use `delivery_status`. Research uses its own disposition vocabulary.
Never infer delivery from an accepted contract.

Documents without explicit status metadata predate this convention; their
implementation state is recorded in [`STATUS.md`](../STATUS.md), not inferred
from their filename or prose.

## Index

| # | Contract | Scope |
| --- | --- | --- |
| 00 | [Project experience](00-project-experience.md) | The durable Project experience |
| 01 | [Project switcher](01-workspace-switcher.md) | Re-entry and switching |
| 02 | [Working Set and resource lifecycle](02-working-set-and-resource-lifecycle.md) | Resource states and continuity |
| 03 | [Smart Routing](03-smart-routing.md) | Explicit Project-aware routing |
| 04 | [Re-entry Brief and Attention Inbox](04-reentry-brief-and-attention-inbox.md) | Derived attention and re-entry |
| 05 | [Runs, review, and merge](05-runs-review-and-merge.md) | Bounded work and reviewed changes |
| 06 | [Extension versus browser capabilities](06-extension-vs-browser-capabilities.md) | Host boundaries |
| 07 | [Consolidated feature backlog](07-feature-backlog.md) | Product inventory, not delivery order |
| 08 | [Dunton for Chrome MVP](08-dunton-for-chrome-mvp.md) | Extension MVP |
| 09 | [Browser contexts, spaces, and routing](09-browser-contexts-and-routing.md) | Browser identity and navigation |
| 10 | [Outcome-led Project Home](10-outcome-led-project-home.md) | Project orientation |
| 11 | [Project workbench copilot](11-project-workbench.md) | Shared Project workbench |
| 12 | [Project Knowledge](12-project-knowledge.md) | Project-owned knowledge |
| 13 | [Scoped Knowledge Domains](13-scoped-knowledge-domains.md) | Later collaboration boundary |
| 14 | [Project export and sync destinations](14-project-export-and-sync-destinations.md) | Portable interchange and projections |
| 15 | [Open Project Vaults and external editing](15-open-project-vaults-and-external-editing.md) | Local-file openness and reconciliation |
| 16 | [Heft and Reach](16-heft-and-reach.md) | How heavy a screen feels and how easily a setting is found |

Use the [feature index](../features/README.md) for current order and the
[docs/code ledger](../STATUS.md#docs-vs-code-ledger) for implementation truth.
