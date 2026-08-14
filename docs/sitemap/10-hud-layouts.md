---
page: 10-hud-layouts
section: hud
traces-to: product/08; features/extension-hud; roadmap phase 1
covers: user-summoned Project HUD and its Phase-1 states
status: current
---

# 10 — HUD layouts and Project continuity

## Purpose

The HUD is the primary, temporary control surface for Dunton for Chrome. It
helps a person identify the Project bound to this window, capture the current
page, and resume or restore a Working Set. It is **not** an ambient collector,
provider picker, chat surface, or Run review. Provider choice and Sweep appear
only when the Phase-3 Run capability is enabled.

## Layout contract

Use one semantic control set in three responsive presentations: a right dock
on wide pages, a floating panel when the person chooses it, and a bottom drawer
on narrow pages. The page remains usable behind the overlay. The chrome is:

```text
Project binding · Runtime health · capture/status · layout · close
```

The body has one current task at a time: bind/rebind, capture, re-entry, or
recovery. The side panel and New Tab remain the durable places for Project
selection, history, and recovery. HUD controls call the same typed Runtime
operations as those surfaces.

## State contract

| State | Trigger and visible state | Preserved data | Allowed action and recovery | Owner | Accessibility |
| --- | --- | --- | --- | --- | --- |
| Closed | Default; HUD is absent. | None is read or injected. | Toolbar or hotkey opens it. | Extension invocation | Hotkey has an announced shortcut; no hidden focus target. |
| Connecting | HUD opens while Runtime health is checked. | Current window id and existing binding only. | Wait, open health help, or close; never retry invisibly. | Runtime health | `status` announcement; close remains available. |
| Unbound | Window has no Project binding. | Page is untouched; any unfinished local draft in other surfaces remains. | “Choose Project” routes to Project Home/side panel; capture is unavailable until bind succeeds. | Project/window binding in Runtime | Explain why capture is unavailable; keyboard route is first action. |
| Bound ready | Project name, Working Set count, and capture readiness appear. | Project id and window binding; no page body yet. | Capture current page, open Project, restore Working Set, or close. | Runtime Project store | Project name is a labelled status; controls have visible text. |
| Capturing | Explicit capture request is in progress. | Binding and user-selected request; completed Resources remain durable. | Cancel only before a durable request starts; show each failure and retry explicitly. | Runtime capture pipeline | Progress is announced without stealing focus. |
| Re-entry | Project was reopened after browser/window restart. | Objective, captured Resources, and Working Set. | Inspect re-entry summary; restore chosen Working Set; do not restore automatically. | Runtime Project store | Restore list has selection counts and keyboard multi-select. |
| Runtime unavailable | Native Runtime cannot accept the request. | No capture is claimed; current user choices stay in the HUD until closed. | Retry, open connection help, or close. | Runtime/Desktop | Assertive error plus a preservation statement; no color-only error. |
| Closed by user/navigation | Close, Escape, navigation, or document teardown. | Durable Project records and in-flight Runtime work; no page listeners. | Reinvoke after navigation; recovery surfaces show durable results. | Extension lifecycle | Escape closes; focus returns to invoking control when possible. |

## Guardrails

- Injection occurs only after toolbar or hotkey invocation. It is removed on
  close, Escape, and navigation; no background content script or persistent
  host permission is introduced.
- The resting HUD never reads page text, cookies, history, form values, or
  credentials. Capture remains an explicit action.
- A bound window is a convenience mapping, not a Project identity or browser
  Profile. A captured Resource is durable; a live tab is not.
- Phase-1 HUD must not display an available model/provider, Sweep action,
  draft, or external destination. Those require a reviewed Run Grant.

## Handoff

For Phase 3, the same layout gains a clearly gated Run entry state only after
the Runtime policy-and-consent gate and the Sweep feature are enabled. It must
show the selected Resources and grant review before any model or network action.

## Cross-references

- [Chrome MVP](../product/08-dunton-for-chrome-mvp.md)
- [Extension HUD charter](../features/extension-hud/README.md)
- [Project context picker](11-context-pickers.md)
- [Source tray](20-source-tray.md)
