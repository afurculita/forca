---
page: 11-context-pickers
section: hud
traces-to: product/08; features/extension-hud; features/runtime-policy-and-consent
covers: Project binding, capture target, and future Run context handoff
status: current
---

# 11 — Context pickers and binding

## Purpose

Phase 1 has one context decision: which local Project is bound to this Chrome
window. This is deliberate. The HUD routes binding to Project Home or the side
panel rather than pretending that a compact overlay is a general destination
picker. It has no provider/model picker before a Phase-3 Run Grant exists.

## State contract

| State | Trigger and visible state | Preserved data | Actions and recovery | Owner | Accessibility |
| --- | --- | --- | --- | --- | --- |
| No binding | New or unassigned window. | No page content; other Project data is unchanged. | Open Project Home; create/select a Project; cancel returns to unbound HUD. | Runtime binding record | Announce “No Project bound”; focus lands on Choose Project. |
| Choosing Project | Explicit route to durable picker. | Window id and pre-existing Project selection. | Search/select/create only through the approved Project surface; back makes no change. | Runtime Project store | Dialog/page has labelled search and an Escape route. |
| Binding pending | Person selected a Project. | Requested Project and window id. | Confirm, cancel, or resolve Runtime failure; never bind silently. | Runtime authority | Describe exact Project and window in confirmation. |
| Bound | HUD shows Project name and re-entry state. | Durable binding plus Project records. | Open Project, capture explicitly, restore Working Set, or change binding. | Runtime Project store | Project badge is a status with a keyboard-accessible Change action. |
| Rebinding | Person chooses Change binding. | Existing binding remains until confirmation. | Confirm replacement; cancel retains old binding. | Runtime authority | Warn that capture goes to the new Project; do not use color alone. |
| Stale/missing Project | Binding points to unavailable/migrated local Project. | Binding id and recoverable Project metadata. | Repair by locate/import/select; no capture until resolved. | Runtime recovery | Error identifies the affected Project and recovery route. |
| Future Run context | Phase-3 feature gate is on and selected Resources exist. | Project id, exact Resource ids, question, proposed executor—not page ambient state. | Continue to grant review on page 22 or return to tray; cancel discards only the pending request. | Runtime Run manager | Summary exposes count and exact selection before approval. |

## Rules

- Project binding belongs to the local Runtime and is durable across extension
  restart. It does not grant any provider, file, browser, or network access.
- Capture target selection is separate from Project choice. The current page
  remains unread until a capture action is approved.
- Provider, model, budget, credential, and egress choices are unavailable in
  Phase 1. When Runs ship, they are reviewed in the Run Grant flow—not stored
  in a loose per-window preference.
- Never present a cloud destination or a second, ambiguous document container
  here; the local Project is the only destination.

## Cross-references

- [HUD layouts](10-hud-layouts.md)
- [Run grant and egress review](22-run-grant-and-egress-review.md)
- [Permissions and egress](../architecture/05-permissions-security-and-egress.md)
