---
page: 03-new-tab-project-home
section: shell-foundation
status: proposed
phase: 5
---

# 03 — New Tab Project Home

## Purpose

The native Project Home: create or select a Project, see its objective,
Resources, and Working Sets, and re-enter it. This is the browser's counterpart
to the extension's New Tab surface, with one structural difference — activating
a Project here can resolve a Browser Context and Profile, which the extension
can only approximate.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A new tab opens, or the person navigates to Project Home from the sidebar or command bar. |
| Visible content | Project list with title, objective, and safe Resource/Working Set counts; each Project's resolved Profile when it has a binding; recent and favourite Projects first; Runtime health when degraded. |
| Allowed actions | Create a Project; select one; activate it; open its Working Set; open its binding; recover a Runtime connection. |
| Identity and route | Listing a Project reveals its default Profile Binding if one exists. **Selecting is not activating** — no Profile change, Browser Context creation, or navigation happens until the person activates. |
| Preserved data | Project records are Runtime-owned and portable. Recency, favourites, and list layout are browser-local. |
| Durable owner | Runtime owns Project creation and listing. Browser core owns the tab this renders in and any context resolved on activation. |
| Recovery / next state | `no Projects → create → selected`; `selected → activate → 13`; `missing/archived → explain → choose another`; `Runtime unavailable → browsing still works → repair`. |
| Focus / accessibility | Focus lands on the Project heading or first action, never in a search field that swallows browser shortcuts. Creation and activation are keyboard-operable and announced. |

## Required states

- **Loading / Runtime unavailable** — never render an empty list as a confirmed
  empty result. Ordinary browsing remains fully available.
- **No Projects** — explain that a Project stores work locally and portably;
  offer one primary **Create Project** action.
- **Project list** — recency and favourites lead; Profile is shown where bound
  so activation holds no surprise.
- **Selected** — visible selection with no side effect on identity or
  navigation.
- **Create pending / created** — validate title and objective locally, show
  **Creating**, then the returned identity. A failure creates no partial
  Project.
- **Missing or archived** — the entry explains itself and requires an explicit
  new choice rather than substituting a replacement.

## Boundaries

No Project inference from history, open tabs, visited sites, people, or
provider accounts. No provider sync and no Run entry point. Project Home does
not switch Profile on its own — that belongs to activation
([13](13-project-activation-and-browser-context.md)) and, where identity
changes, to the announcement contract
([23](23-cross-profile-announcement-and-undo.md)).

## UX laws

- **Serial Position Effect** — first and last items in the Project list are
  remembered best. Recency and favourites belong at the top; do not bury the
  primary create action at the bottom of a long list.
- **Hick's Law** — a new tab is opened constantly and thoughtlessly. Every
  additional choice here is paid many times a day.
- **Aesthetic–Usability Effect** — this is the most-seen surface in the
  product. It is the right place to spend design capital, and the wrong place
  to spend the person's attention.

## Open challenges

- **B4 — switcher form factor** (shared with page 10): sidebar list vs overlay
  grid vs command palette vs peek rail.
- **B1 — shell geometry**: whether Project Home is a page, a rail state, or an
  overlay depends on the winning shell.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make re-entering ongoing work the natural thing to do when a new tab
> opens, without turning a new tab into a dashboard.
>
> **Layout.** Render inside the winning shell from Round 1. Show the Project
> list with objective and safe counts, recency and favourites leading, and the
> Profile shown where a Project is bound.
>
> **Content.** 0 Projects, 3 Projects, and 20 Projects. Include one archived
> and one missing Project. Show the five attention icon states — `○ quiet`,
> `◔ monitoring`, `● working`, `! decision required`, `✓ result ready` — as an
> aggregated signal, not a count badge per row.
>
> **Audience.** Someone with several long-running Projects who opens 60 tabs a
> day and does not want to be greeted by a productivity system.
>
> **Variations.** One variation per **B4** option. For each, show the empty
> state and the 20-Project state — the two cases that break list designs.
>
> **Must hold.** Selecting is not activating: no Profile change, Context
> creation, or navigation happens on selection. A missing Project never
> auto-substitutes a replacement. Ordinary browsing is one keystroke away.

## Contract links

- [state contract](state-contract.md)
- [13 — Project activation and Browser Context](13-project-activation-and-browser-context.md)
- [10 — Project switcher](10-project-switcher.md)
- [Project switcher](../../product/01-workspace-switcher.md)
