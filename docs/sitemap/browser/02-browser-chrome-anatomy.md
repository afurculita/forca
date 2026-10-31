---
page: 02-browser-chrome-anatomy
section: shell-foundation
status: proposed
phase: 5
resolved-by: ../../specs/2026-08-20-sidebar-only-chrome-design.md
---

# 02 — Browser chrome anatomy

## Purpose

Define the persistent frame of Dunton Browser. **The frame is the person's
choice** (founder, 2026-10-27; replaces B1's 2026-08-20 "sidebar-only"). It is
asked once during onboarding ([00](00-first-run-and-import.md)) and can be
overridden per Profile and per space ([11](11-browsing-spaces-and-profile-management.md)):

- **Sidebar only** — one vertical column carries provenance, Views, and
  utilities; no tab strip and no resting toolbar. The 2026-08-20 design; the
  Density Ladder applies to this frame.
- **Vertical tabs** — Views in a list on the left under a full-width address
  bar; the window takes the Profile's tint.
- **Tab strip** — Views across the top with the address bar below; identity
  leads the address (`[S] Studio › Halden onboarding`).
- **One row** — Views and the address share one compact row.

A space follows its Profile's frame and a Profile follows the onboarding
choice, unless either is overridden. A Window shows its space's frame (a
Window never mixes spaces, so this is always well defined). Until the person
answers the onboarding question, and if they ignore it, the frame is the
**Tab strip**. The frame changes layout only: every frame carries every
contract on this page, and no frame has a bookmarks bar. Pages that place
something "in the sidebar" or "on the rail" describe the Sidebar-only frame;
each other frame must give that element a home. In every frame the viewport
belongs to the page. Prototypes of all four: `.work/browser-redesign/02-frame/`
(A/B sidebar only, E vertical tabs, D tab strip, F one row).

This frame carries the product's central safety promise through the
**Provenance Invariant** — *at least one always-visible surface shows
Profile + Space + Origin together; placement is configurable, existence is
not; the last surface standing inherits the whole stack.*

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Always present. Updates on named-space selection, route resolution, Run lease, density change, and Runtime health change. |
| Visible content | The same four zones in every frame (Sidebar only stacks them in one column; the other frames place them in their tab list or strip and toolbar): (1) **provenance spine** masthead — Profile, named space, and active-tab origin as three stacked facts; (2) **Kept** — the durable working set, captured resources, and Threads; (3) **Now** — ephemeral session tabs below the tide line, sinking into "Earlier today"; (4) **utility footer** — downloads, Library, extensions tray, history, mini-player, Runtime health when degraded. Optional per-space **Hairline** (~24px breadcrumb strip at viewport top) per the Density Ladder. Thread tabs carry a legible provider/continuation state without replacing the tab's title. An active lease renders in the provenance surface. |
| Allowed actions | Ordinary browser actions; summon the palette (`⌘L`/`⌘T`/`⌘K`/type-to-navigate); switch or open a named browsing space; open Profile management; open/focus a Project Thread; open the central Project workbench; drag tabs across the tide line (capture/demote); keep to Project or bookmark to Library as two distinct actions; find Project Knowledge; inspect the current route; revoke an active lease; collapse the sidebar to rail or Ghost; change the frame for this space or its Profile. |
| Identity and route | A Window has exactly one Browser Context. The space and backing Profile are rendered as distinct facts, never merged into a workspace control. Colour may reinforce but never carry identity alone. A deliberate selection of a labelled space is silent; a resolver-selected cross-Profile route is announced through the provenance surface (Route Plate) with rationale and undo. In split views each pane carries a persistent corner origin tag; the spine tracks the focused pane. |
| Preserved data | Chrome state is View state — geometry, zone order, sidebar width, per-window density override. The per-space density default is space-local. The frame choice is browser-local: one onboarding default, an optional per-Profile override, and an optional per-space override. None of it is portable Project data. |
| Durable owner | Browser core owns every element here. The embedded Project UI contributes the Project zones and provenance read models through typed interfaces, never raw browser objects. |
| Recovery / next state | Degraded Runtime keeps browsing fully functional and marks Project features as unavailable in the spine/footer rather than failing silently. A missing or archived Project shows in chrome and routes to Project Home. |
| Focus / accessibility | Standard browser keyboard model first (Jakob's Law), plus type-to-navigate. Every keyboard verb has a pointer twin. Spine, zones, and palette are keyboard-reachable with visible focus, and provenance changes are announced. |

## Required states

- **Ordinary (Spine rung)** — sidebar visible, content at y=0, provenance
  stacked in the masthead, chrome quiet.
- **Hairline rung** — a ~24px strip shows `origin ▸ path` breadcrumbs left and
  route/lease state right; its bottom border is the progress bar. It may
  auto-hide on scroll only while the sidebar is visible — the last surface
  standing never hides.
- **Ghost rung** — sidebar hidden; the frame chip (OS window-frame slot)
  carries the full provenance stack; hover expands it, click restores the
  sidebar. In fullscreen the chip is a corner ghost that fades in on mouse
  movement.
- **Thread tab open** — a Thread object lives in Kept; its Now tab is a
  disposable view. Provider renders as a monochrome trailing badge and
  continuation state as a leading dot, never replacing the user's title.
- **General space** — spartan column: no Kept zone, no tide line; Now + footer
  only. Chrome names the Profile's General space so ordinary browsing is not
  silently treated as Project work. Dragging selected tabs onto the masthead
  (or `/project new`) births a Project whose Kept zone materializes in place.
- **Resolver-selected route announced** — the provenance surface unfurls with
  old and new Profile and the chosen named space, legible long enough to
  notice, with an undo affordance for the current navigation. A labelled
  space selection does not create this state.
- **Route pending** — the provenance surface shows a decision in flight
  rather than appearing frozen.
- **Lease active** — the provenance surface names the Run, Profile, scope,
  and expiry, and offers revocation from here.
- **Loud-on-risk** — HTTP, an invalid certificate, or a lookalike domain
  swells the provenance surface into a banner across the viewport top until
  acknowledged.
- **Split view** — each pane gains a persistent corner origin tag the moment
  the window splits.
- **Palette summoned** — `⌘L`/`⌘K`/typing opens the centered overlay, and so
  does `⌘T` when the person chose the palette for New View; otherwise `⌘T`
  opens a new tab with Project Home ([03](03-new-tab-project-home.md)).
  Knowledge mode names Project and scope per
  [07](07-knowledge-aware-command-box.md). In the Sidebar-only frame there is
  no resting text field; the other three frames have an address bar, and `⌘L`
  focuses it.
- **Runtime degraded / unavailable** — Project features are visibly
  unavailable; ordinary browsing is untouched.
- **Narrow / reflow** — below the width threshold the sidebar auto-collapses
  to the rail and expansion overlays content. The provenance surface survives
  at the smallest supported width; it is the last thing dropped, never the
  first.

## Boundaries

The chrome never merges Project, named space, and Profile into a single
"workspace" control — that collapse is the exact failure ADR-0012 exists to
prevent. A space organizes Windows and inherits its backing Profile's storage;
it does not isolate same-Profile Project spaces. A tab column never contains
Views from more than one space. No ambient AI affordance, no page-content
readout, and no agent status beyond an explicit lease belongs in the resting
frame. The palette is explicit invocation: it must name Project/scope and
cannot read page content, history, accounts, or selected knowledge
implicitly. **No configuration resurrects a resting toolbar or bookmarks bar
— the Hairline is the ceiling.** *Keep in Project* and *Bookmark to Library*
are two distinct actions writing to two distinct boundaries (ADR-0025); the
Library never appears inside the Project zones. Transient browser UI docks to
the Seam with the shared card anatomy (provenance line → body → actions), not
ad-hoc bubble placement. The Project zones do not gain authority by being
privileged: they still issue typed commands that browser core validates. An
open Thread is not ambient provider access: its provider state comes only
from an explicit Binding/adapter.

The quiet Project zones are also the entry to the central native workbench
([17](17-project-workbench-copilot.md)). Opening it performs no capture, model
call, navigation, or Profile change. It must not turn browser chrome into a
permanent unscoped chat rail.

## UX laws

- **Jakob's Law** — the shell is deliberately unfamiliar (no top chrome), so
  the recovery paths must be instinctive: type-to-navigate answers "just
  start typing", the first-run ghost-bar echo answers old muscle memory, and
  in-page behavior stays untouched. [04](04-ordinary-browsing-quality.md) and
  proof gate C still measure ordinariness.
- **Von Restorff Effect** — the provenance spine is the masthead; nothing in
  the column may be more visually prominent than it.
- **Fitts's Law** — named-space switching, Profile management, and lease
  revocation are the three controls reached under pressure; the masthead and
  footer give them large, edge-anchored targets.
- **Miller's Law** — the tide line and capture-aware composting keep the
  column legible at high tab counts: Kept stays small because it is curated,
  Now stays small because it decays.

## Resolved and open challenges

**B1** (shell geometry → sidebar-only; since 2026-10-27 the person's choice of
four frames, see Purpose), **B2** (identity → Provenance Invariant + Density
Ladder), **B3** (command surface → summoned palette), and **B16** (Thread
identity → object/view split) were resolved 2026-08-20 — see
the [design record](../../specs/2026-08-20-sidebar-only-chrome-design.md) and
[_challenges.md](_challenges.md). Still open on this surface: **B10** (lease
visibility detail) and **B17** (central workbench presence).

## Claude Design prompt

> **Goal.** Design the four frames of Dunton Browser (sidebar only, vertical
> tabs, tab strip, one row) — the surface
> every other screen lives inside — such that the provenance stack (Profile,
> named space, origin) is legible at a glance without the browser feeling
> administrative. Behavior is locked per the design record; this pass decides
> visuals: widths, type ramp, zone treatment, chip and tag styling, seam
> cards, motion curves.
>
> **Layout.** Full application window, frameless, traffic lights inline in
> the masthead. One vertical column in four zones — provenance spine, Kept,
> tide line, Now, utility footer — with content at y=0. Render at real
> density: 12+ open Views, a Kept zone with 5 items including 2 Threads,
> across 3 named spaces (other spaces as separate Windows or launcher
> targets, never a mixed column).
>
> **Content.** Real Project names of varying length; four Profiles that must
> be distinguishable **in greyscale**; a degraded-Runtime state; an active
> lease state; a route-pending and a route-announced state; a loud-on-risk
> banner; a split view with per-pane corner origin tags; the summoned palette
> in navigate mode and in knowledge mode (a local knowledge lookup clearly
> different from a model-backed conversation); a seam permission card with
> its provenance line; the spartan General-space column beside a Project
> column.
>
> **Variations.** (1) Spine rung vs Hairline rung of the same window — the
> Hairline shows `origin ▸ path` breadcrumbs and route state in ~24px.
> (2) Ghost rung: the frame chip resting and hover-expanded. (3) Two
> treatments of the tide line — how sinking/composting reads visually.
>
> **Must hold.** Space and Profile identity by name **and** icon, never
> colour alone. The provenance surface survives the narrowest supported width
> and is the last element dropped. Project, space, and Profile are never
> merged into one "workspace" control. Ordinary browsing must still look
> ordinary. No resting text field, no toolbar, no bookmarks bar, no New Tab
> Page. The palette must not imply page/history/context access or a permanent
> chat rail. Provider badges on Threads stay monochrome and secondary to the
> user's title.
>
> **Audience.** Someone who switches browsers reluctantly and will judge this
> in the first ten seconds against the browser they already use.

## Contract links

- [design record — sidebar-only chrome](../../specs/2026-08-20-sidebar-only-chrome-design.md)
- [state contract](state-contract.md)
- [Browser-first platform](../../architecture/07-browser-first-platform.md)
- [ADR-0010](../../decisions/ADR-0010-browser-core-and-shared-ui.md)
- [ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [ADR-0025](../../decisions/ADR-0025-profile-bookmarks-and-library.md)
- [Central Project workbench](17-project-workbench-copilot.md)
- [Knowledge-aware command box](07-knowledge-aware-command-box.md)
- [Project switcher](10-project-switcher.md)
- [Browsing spaces and Profile management](11-browsing-spaces-and-profile-management.md)
- [Working-set restore](14-working-set-restore.md)
- [Splits and layout](15-splits-and-layout.md)
