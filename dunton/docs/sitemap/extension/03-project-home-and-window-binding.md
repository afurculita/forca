---
page: 03-project-home-and-window-binding
section: project-continuity
status: current-design
phase: 1
---

# 03 — Project Home and window binding

## Purpose

Use the New Tab Project Home or side panel to create/select a portable local
Project, then visibly bind the current Chrome window to it. This makes the
capture destination intelligible without making a window, tab group, or
browser profile part of Project identity.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | New Tab/side panel opens, a user invokes **Bind this window**, or a capture/HUD discovers an unbound or stale binding. |
| Visible content | Runtime health; Project list with title/objective and safe Resource/Working Set summary; current-window binding fact; clear empty, loading, missing, and stale states; and, only after a separately chartered deterministic projection, compact derived Project attention with its source, freshness, evidence, and one safe next action. |
| Allowed actions | Create a Project; select one; bind/rebind the current window; open its re-entry state; where the specified-future capability is available, browse its Project files or open its local Project Vault; recover Runtime connection. Rebinding requires explicit confirmation of the destination; it never moves Resources between Projects. |
| Preserved data | Project objective, Resources, Views/Working Sets, and provenance remain in the Runtime-backed portable Project. The device-local `window_id → project_id` mapping changes only after a successful Runtime receipt. |
| Durable owner | Runtime owns Project creation/listing and the durable write. Binding is device-local Runtime state; extension panels only request/display it. |
| Recovery / next state | `no Projects → create → selected`; `unbound → select/create → bound`; `stale/missing → explain → choose another Project or return home`; `unavailable → repair → reload canonical state`. |
| Focus / accessibility | Opening Home focuses the Project heading or first action; create/select controls have explicit names; binding confirmation is keyboard-operable and returns focus to the bound-project status. |

## Required states

- **Loading / unavailable** — show that the Project list is being loaded from
  the Runtime or name the connection problem; do not show an empty list as a
  successful result until confirmed.
- **No Projects** — explain that a Project stores work locally and offer one
  primary **Create Project** action.
- **Project list / selected Project** — selection is visible and does not bind
  the window by implication; `selected` and `bound` are separate facts.
- **Create pending / created** — validate required title/objective locally,
  show **Creating**, then show the returned Project identity. A failure creates
  no partial Project.
- **Window unbound / bound** — unbound capture routes here; bound state names
  both Project and current-window scope. A stale binding is never silently
  redirected to another Project.
- **Rebind confirmation / result** — state what future captures target; retain
  the old Project's Resources unchanged; success enables capture/re-entry.
- **Missing or archived Project** — explain the binding cannot be used and
  require a new explicit selection rather than guessing a replacement.
- **Later derived Project attention** — this is outside Phase 1. A later
  charter may show only the five canonical roll-ups and expand an item to its
  named source, concrete reason, last-verified time, evidence, and safe next
  action. It is not a task list, an agent-session inventory, or a new
  Project-state field; stale or unverified facts render as decision required
  with their unverified-since time. That five-field shape is
  [36](36-project-review-page.md)'s review-packet anatomy — source, reason,
  last-verified, evidence, one action; any future observed-session card is
  reserved there, not built.
- **Later Share & sync entry** — once the Runtime destination contract exists,
  a selected Project may offer **Export Project** or **Mirror to…**. The entry
  opens [14](14-project-export-and-sync-destinations.md) and never writes a
  destination, connects an account, or changes this window binding directly.
- **Specified-future Project files / Vault entry** — a selected Project may
  offer **Browse Project files** once the Runtime/Desktop capability exists,
  and separately offer **Open Project Vault** for a local-editor handoff. The
  entries open [15](15-open-project-vault.md) for a typed named-Root read model
  or bounded external editing/reconciliation; neither exports, mirrors,
  imports, connects a sync peer, or changes this window binding.

## Boundaries

No Project inference from history, tabs, sites, people, provider accounts, or
browser Profiles. No provider sync, agent Run, HUD layout, or browser-native
routing belongs here. Tab-group mapping may later be a device-local convenience
but must not change this contract.

RFC-0002 supplies no external-session connection or screen in this phase. Only
after its capped D5-B spike and a later charter may a user-selected local,
read-only Herdr observation contribute to the derived attention above. It
cannot discover, launch, control, or import raw output from the session; it is
never portable or a Dunton Run.

A later Project-files/Vault entry is a typed Runtime/Desktop handoff, not an
extension filesystem permission. Chrome receives neither an editor handle nor
a raw filesystem handle; it renders only selected Project/root status and typed
tree, preview, search, comparison, review, or recovery results.

## Contract links

- [state contract](state-contract.md)
- [Open Project Vault](15-open-project-vault.md)
- [Project continuity charter](../../features/project-continuity-loop/README.md)
- [Chrome MVP](../../product/08-dunton-for-chrome-mvp.md)
