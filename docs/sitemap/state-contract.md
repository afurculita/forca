---
surface: extension
status: current-contract
---

# Extension sitemap state contract

Every Dunton for Chrome screen, panel, popover, overlay, and recoverable
error state uses this contract. It makes the UI an honest view of Project and
Runtime state rather than a collection of independent screens.

## Required state fields

| Field | Semantics |
| --- | --- |
| `availability` | Whether the extension can reach a compatible, paired Runtime; never inferred from a stale UI cache. |
| `project` | `none`, `selected`, `missing`, or `archived`; the portable Project record is canonical. |
| `window_binding` | `unbound`, `bound`, or `stale`; it maps this device/window to a Project and is never portable Project identity. |
| `resource_or_set` | The selected Resource(s) or Working Set, with count and safe summary only; a browser tab is not durable data. |
| `operation` | `idle`, `requesting_permission`, `validating`, `pending_runtime`, `succeeded`, `rejected`, `failed`, or `canceled`. |
| `policy` | `allowed`, `ask`, `denied`, or `not-applicable`, with the specific capability/origin/reason. Browser permission and Runtime policy are distinct checks. |
| `durability` | `not-written`, `pending`, `confirmed`, or `recovery-required`. Only a Runtime receipt produces `confirmed`. |
| `recovery` | The precise next action: retry safe request, reconnect/repair, choose another target, return to Project Home, or inspect local details. |
| `a11y` | Initial-focus target, keyboard sequence, shortcut/Escape semantics, live announcement, and focus-restoration target. |

Persist only durable Project records in the Runtime. Temporary overlay layout,
open popovers, and in-flight visual progress are presentation state; a
window binding is device-local. Never persist raw page text beyond the bounded
captured excerpt/content hash, credentials, cookies, form values, browser
history, or unreviewed external data.

## Shared state families

| Family | States and required behavior |
| --- | --- |
| Availability | `unpaired` routes to Desktop-guided repair; `pairing` shows a real local check; `healthy` names Runtime version; `unavailable` preserves existing Project data and offers retry/repair; `incompatible` explains required update. No page suggests installing a native host from the extension. |
| Data | `pending_runtime` is reversible and visibly pending; `confirmed` shows a receipt/result; `rejected` means no write; `failed` names whether recovery is safe; `recovery-required` exposes the durable item and next action. Closing a tab or UI never deletes a Resource. |
| Process | Begin only from an explicit user action. Disable duplicate submission while a request is pending, allow cancel only when the Runtime supports it, and restore a stable, truthful state after restart. Never background-retry, auto-capture, or silently promote a provisional result. |
| Policy | Explain the minimum request and its purpose before asking. Browser `activeTab`/selected-tab permission is separate from Runtime target validation. Local read, Project write, execution, credentials, and cloud egress never inherit from one another. The Phase-1 loop has no Run, provider, credential, or egress grant. |
| Accessibility | Use semantic controls and visible labels; do not communicate status by color alone. Move focus into a newly opened surface, trap focus only for a modal permission/recovery decision, announce meaningful completion/failure once, support Escape/Close/cancel consistently, and return focus to the invoking control. Respect browser zoom, narrow viewports, reduced motion, and hostile-page CSS/CSP. |

## Transition rules

```text
explicit user action → browser permission (if needed) → Runtime validation
→ Runtime write/operation → receipt or exact failure → stable next state
```

- A local optimistic row may say **Saving**, never **Saved**.
- A Runtime denial/rejection leaves the Project unchanged and names why.
- A retry repeats only the same bounded request after the person asks again;
  it never adds tabs, permissions, payload, or egress.
- UI restart reloads the Runtime-backed Project and operation state; it does
  not reconstruct authority from a cached panel.
- Any state involving a future Run must add Run ID, selected Resources,
  time-bounded grant, executor, egress scope, audit receipt, and review state.
