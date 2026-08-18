---
page: 20-source-tray
section: sweep
traces-to: specs/2026-08-13-sweep-wedge-v2-design.md §User flow 2
covers: explicit source selection and capture-all-swept-pages
status: gated
---

# 20 — Source tray

## Purpose

The source tray is the Tier-2 selection surface — for Sweep first, and for
any Thread action whose Run needs named Resources
([ADR-0024](../../decisions/ADR-0024-central-project-threads.md)). A person sees the
exact tabs proposed for capture, adjusts the selection, and understands that
every selected page will become a local Project Resource before synthesis. It
does not inspect tabs in the background or send page content to a model.

## State contract

| State | Trigger and visible state | Preserved data | Actions and recovery | Owner | Accessibility |
| --- | --- | --- | --- | --- | --- |
| Preparing | Person invokes Sweep from a bound HUD. | Project/window binding; no tab body is retained. | Load permitted current-window metadata or cancel. | Extension + Runtime policy | Announce loading; do not move focus unexpectedly. |
| Selectable | Tabs are listed with origin, title, safety state, and selection. | Explicit selected ids and optional question. | Select/deselect, inspect a row, continue to grant review, or cancel. | Extension UI | Checkbox semantics, select-all with count, keyboard row navigation. |
| Held sensitive | Guard detects login, payment, admin, token-bearing, or form-heavy page. | URL metadata and hold reason; no excerpt/body. | Exclude by default; view explanation; only a policy-approved explicit override can continue. | Runtime capture policy | State reason in text; never rely only on warning color. |
| Preview available | Runtime can produce bounded capture preview. | Canonical URL, bounded excerpt, size estimate, provenance. | Inspect exact payload on page 21; return without changing selection. | Runtime capture pipeline | Preview has labelled disclosure and copy-safe text. |
| Capture partial | Some selected Resources captured; one or more failed/skipped. | Captured Resources, selected set, failure reasons, question. | Retry named sources or continue using successful Resources; no hidden substitution. | Runtime capture pipeline | Per-row status and summary announcement. |
| Ready for grant | Selected Resources have durable ids. | Exact Resource ids, capture timestamps, question. | Review Run Grant on page 22 or edit selection. | Runtime Run manager | Explain that the next screen is authorization, not execution. |
| Empty | Nothing safe/selected. | Existing Project data. | Return to HUD, select a safe page, or cancel. | Extension UI | Clear empty explanation and keyboard route back. |

## Rules

- Selection authorizes local capture, not model execution or external egress.
- A source is a captured Resource with provenance, canonical URL when safe,
  bounded excerpt, hash, and timestamp—not a live tab reference.
- Failed extraction may create a visible URL-only stub only when policy allows;
  it is never silently represented as full page evidence.
- The tray serves Tier-2 selection: Sweep first, and the composer's source
  chips reference its selected Resources when a Thread intent becomes a Run.
  Simple capture uses the explicit current-page/selected-tab flows.
- Later, an entitled Organization/Team Knowledge result can enter only as an
  exact immutable publication version selected through a Knowledge Link. It is
  not captured from a tab, does not add a whole domain, and still goes through
  the same Run Grant/egress review.

## Cross-references

- [Capture preview and guards](21-payload-inspector-guards.md)
- [Run Grant](22-run-grant-and-egress-review.md)
- [Scoped Knowledge Domains](13-scoped-knowledge-domains.md)
- [Sweep design](../../specs/2026-08-13-sweep-wedge-v2-design.md)
