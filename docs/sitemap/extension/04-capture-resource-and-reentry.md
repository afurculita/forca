---
page: 04-capture-resource-and-reentry
section: project-continuity
status: current-design
phase: 1
---

# 04 — Capture a Resource and re-enter a Project

## Purpose

Turn an explicitly chosen current page or selected small set of tabs into
durable Resources in the window's bound Project. Capture records safe
provenance and bounded readable content; it never treats a live tab, its
cookies, or its form state as Project data.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A user chooses **Capture this page** or **Capture selected tabs** from a bound Project surface. |
| Visible content | Bound Project; exact page/tab count; permission/policy reason when needed; safe title/origin summary; progress; result counts; duplicate/rejected/failed details; re-entry summary after reopening. |
| Allowed actions | Request one-time active-tab or selected-tab permission; confirm the bounded selection; capture; cancel a supported pending request; inspect result; retry the same failed selection; proceed to Working Set restore. |
| Preserved data | Existing Resources and Working Sets always remain. A confirmed Resource contains safe/canonical URL when allowed, title, timestamp, bounded excerpt or hash, and provenance. Rejected/failed items create no partial Resource. |
| Durable owner | Runtime validates target/caps and writes Resources/provenance. The extension obtains browser-granted access only after the explicit action and cannot mark capture complete before the Runtime receipt. |
| Recovery / next state | `unbound → Project Home`; `permission denied → explain/retry after user choice`; `unsafe → rejected/no write`; `saved or duplicate → re-entry summary`; `Runtime failed → preserve prior data/repair or retry`; `reopened → Project re-entry → restore chosen Working Set`. |
| Focus / accessibility | Focus moves to the confirmation/result heading; capture progress is announced once, completion names counts not only color; Escape closes a non-modal chooser without capture; result actions restore focus to the invoking capture control. |

## Required states

- **Unbound window** — capture is unavailable with one route to bind this
  window; no hidden default Project is chosen.
- **Current page ready / selected tabs ready** — show what is in scope before
  capture. Multi-tab capture remains small and explicit, never all open tabs
  by default.
- **Browser permission requested or denied** — distinguish browser permission
  from Runtime approval. Denial changes no Project data and offers a user-led
  retry or selection change.
- **Runtime validating** — show **Saving to _Project_**; prevent duplicate
  submission. The Runtime rejects browser-internal, authentication, payment,
  administrative, form-heavy, and token-query targets.
- **Saved / duplicate** — a receipt identifies the captured/retained Resource
  and count. Duplicate handling must be deterministic and explain whether the
  prior Resource was retained; it never silently discards a distinct capture.
  Project Knowledge may index, source-link, and show the confirmed Resource
  automatically after the receipt; this does not create accepted Memory.
- **Rejected / failed / canceled** — name the target and reason, preserve all
  previous Project work, and offer only safe next actions. No automatic retry
  or queued capture.
- **Re-entry after close/restart** — reload the Runtime-backed Project,
  objective, Resource count, and available Working Sets. A closed tab changes
  none of these facts.

## Boundaries

No background collection, persistent `<all_urls>` permission, browser history,
cookies, passwords, downloads, form values, model/provider call, or external
write. Web text is `untrusted_web_content`; it cannot alter capability or
Project policy.

## Contract links

- [state contract](state-contract.md)
- [Project Knowledge](12-project-knowledge.md)
- [Chrome capture safety](../../product/08-dunton-for-chrome-mvp.md)
- [Runtime](../../architecture/03-local-runtime.md) and [permissions](../../architecture/05-permissions-security-and-egress.md)
