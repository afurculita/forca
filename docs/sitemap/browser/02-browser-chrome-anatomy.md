---
page: 02-browser-chrome-anatomy
section: shell-foundation
status: proposed
phase: 5
---

# 02 — Browser chrome anatomy

## Purpose

Define the persistent frame of Dunton Browser: tab strip, omnibox and command
bar, Project sidebar, and the named browsing-space + Profile indicator. This is
the one surface visible during every other state in this folder, so it carries
the product's central safety promise — **you can always see which named space
and backing identity this Window uses before anything consequential happens.**

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Always present. Updates on named-space selection, route resolution, Run lease, and Runtime health change. |
| Visible content | A tab strip for this Window's one browsing space, with mixed web and Thread tabs; omnibox/command bar; Project sidebar/chat rail; the active Project space or General space and its backing Profile shown together by name and icon; Runtime health when degraded; an active lease when one exists. Thread tabs carry a legible provider/continuation state without replacing the tab's title. When the knowledge-aware command route is invoked, it also names mode, Project, and scope. |
| Allowed actions | Ordinary browser actions; switch or open a named browsing space; open Profile management; open/focus a Project Thread; open the central Project workbench; open the command bar; find Project Knowledge locally; prepare a typed change or scoped Ask handoff; inspect the current route; revoke an active lease. |
| Identity and route | A Window has exactly one Browser Context. The space and backing Profile are rendered as distinct facts, never merged into a workspace control. Colour may reinforce but never carry identity alone. A deliberate selection of a labelled space is silent; a resolver-selected cross-Profile route is announced with its rationale. |
| Preserved data | Chrome state is View state — geometry, strip order, sidebar width. None of it is portable Project data. |
| Durable owner | Browser core owns every element here. The embedded Project UI contributes the Project sidebar and identity indicator through typed read models, never raw browser objects. |
| Recovery / next state | Degraded Runtime keeps browsing fully functional and marks Project features as unavailable rather than failing silently. A missing or archived Project shows in chrome and routes to Project Home. |
| Focus / accessibility | Standard browser keyboard model first (Jakob's Law). Sidebar, identity indicator, and command bar are all reachable by keyboard with visible focus, and the identity indicator is announced when it changes. |

## Required states

- **Ordinary** — one named Project space or General space and its backing
  Profile are active, nothing is pending, and the chrome is quiet.
- **Thread tab open** — an LLM conversation occupies an ordinary native tab.
  Its Project and provider/continuation state are inspectable without treating
  either as browser identity.
- **General space** — browsing works normally outside a Project. The sidebar
  offers Project Home rather than blocking, while chrome names the Profile's
  General space so ordinary browsing is not silently treated as Project work.
- **Resolver-selected route announced** — old and new Profile and the chosen
  named space are legible long enough to notice, with an undo affordance for
  the current navigation. A labelled space selection does not create this
  state.
- **Route pending** — a navigation is resolving; the chrome shows that a
  decision is in flight rather than appearing frozen.
- **Lease active** — a Run holds a browser lease; the chrome names the Run,
  Profile, scope, and expiry, and offers revocation from here.
- **Runtime degraded / unavailable** — Project features are visibly unavailable;
  ordinary browsing is untouched.
- **Knowledge command invoked** — an explicit command mode names the Project
  and scope, then distinguishes local retrieval, change draft, and scoped
  conversation. It is not a resting chat field or an ambient browser read.
- **Narrow / reflow** — the space and Profile indicator survives at the
  smallest supported width; it is the last thing dropped, never the first.

## Boundaries

The chrome never merges Project, named space, and Profile into a single
"workspace" control — that collapse is the exact failure ADR-0012 exists to
prevent. A space organizes Windows and inherits its backing Profile's storage;
it does not isolate same-Profile Project spaces. A tab strip never contains
Views from more than one space. No ambient AI affordance, no page-content
readout, and no agent status beyond an explicit lease belongs in the resting
frame. An explicitly invoked knowledge-aware command mode is allowed, but it
must name Project/scope and cannot read page content, history, accounts, or
selected knowledge implicitly. The Project sidebar does not gain authority by
being privileged: it still issues typed commands that browser core validates.
An open Thread is not ambient provider access: its provider state comes only
from an explicit Binding/adapter.

The quiet Project sidebar is also the entry to the central native workbench
([17](17-project-workbench-copilot.md)). Opening it performs no capture, model
call, navigation, or Profile change. It must not turn browser chrome into a
permanent unscoped chat rail.

## UX laws

- **Jakob's Law** — this is a browser. Familiar tab, omnibox, and control
  behavior is the baseline; Dunton's additions sit beside those conventions
  rather than replacing them. The most distinctive shell that fails this is
  worse than the plainest shell that passes.
- **Von Restorff Effect** — the identity indicator must be the element that
  stands out, because it is the one carrying the safety promise. If something
  else in the chrome is more visually prominent, the hierarchy is wrong.
- **Fitts's Law** — named-space switching, Profile management, and lease
  revocation are the three controls reached under pressure. Size and position
  them accordingly.
- **Miller's Law** — the chrome must stay legible with many Views and spaces;
  group the launcher by Project rather than showing an undifferentiated list.

## Open challenges

- **B1 — navigation shell geometry** (primary): vertical sidebar vs horizontal
  strip + rail vs hybrid vs command-first minimal.
- **B2 — identity indicator** (primary, safety-bound): paired chip vs split
  placement vs window-frame treatment vs status rail.
- **B3 — command surface**: omnibox-absorbed vs separate palette vs
  rail-anchored, with the same Project-bound find/change/Ask route.
- **B16 — conversation tab identity**: a Thread must be recognizable as a
  first-class tab without provider branding taking over the strip.
- **B17 — central workbench presence**: the Project entry can expand to a
  focused workbench without displacing ordinary browser navigation.
- **B10 — lease visibility**: how an active lease appears in the frame.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Design the persistent frame of Dunton Browser — the surface every
> other screen in this folder lives inside — such that the active named space
> and backing Profile are legible at a glance without the browser feeling
> administrative.
>
> **Layout.** Full application window. Show the tab/View presentation, the
> omnibox or command surface, the Project rail, and the identity indicator
> together at real density with 12+ open Views across 3 named spaces. Do not
> mix those spaces in one horizontal tab strip; show the other spaces as
> separate Windows or launcher targets.
>
> **Content.** Real Project names of varying length; four Profiles that must be
> distinguishable **in greyscale**; a degraded-Runtime state; an active lease
> state; a route-pending state; and one invoked command-box state that makes a
> local knowledge lookup clearly different from a model-backed conversation.
>
> **Audience.** Someone who switches browsers reluctantly and will judge this
> in the first ten seconds against the browser they already use.
>
> **Variations.** One full variation per **B1** option (A/B/C/D) crossed with
> each **B2** option (A/B/C/D) — sixteen combinations is too many, so render
> all four B1 shells with the paired-chip identity first, pick the shell, then
> render the four B2 treatments inside the winner.
>
> **Must hold.** Space and Profile identity by name **and** icon, never colour
> alone. The identity indicator survives the narrowest supported width and is
> the last element dropped. Project, space, and Profile are never merged into
> one "workspace" control. Ordinary browsing must still look ordinary. The
> command surface must not imply page/history/context access or a permanent
> chat rail.

## Contract links

- [state contract](state-contract.md)
- [Browser-first platform](../../architecture/07-browser-first-platform.md)
- [ADR-0010](../../decisions/ADR-0010-browser-core-and-shared-ui.md)
- [Central Project workbench](17-project-workbench-copilot.md)
- [Knowledge-aware command box](07-knowledge-aware-command-box.md)
- [Project switcher](10-project-switcher.md)
- [Browsing spaces and Profile management](11-browsing-spaces-and-profile-management.md)
