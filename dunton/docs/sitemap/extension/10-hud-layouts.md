---
page: 10-hud-layouts
section: hud
traces-to: product/08; product/10; product/11; RFC-0002; features/extension-hud; features/project-threads; ADR-0024
covers: user-summoned Project workbench centered on the Thread, its states, and the gated Run handoff
status: current
---

# 10 — HUD layouts and Project workbench

## Purpose

The HUD is Dunton for Chrome's primary, temporary **Project workbench**,
centered on the active [Project Thread](06-project-threads.md). It should feel
powerful from the first open because it puts the bound Project's objective,
durable context, re-entry facts, conversation, and safe next actions in one
place—not because it becomes an unrestricted browser chatbot with ambient
context.

It is user-summoned, uses the same typed Runtime operations as the side panel
and New Tab, and disappears cleanly. A rich HUD means **durable Project and
Runtime context**, never ambient page, account, history, or provider context.
It is Chrome's temporary expression of the shared
[Project workbench copilot](../../product/11-project-workbench.md), not a
separate copilot with broader authority.

## Workbench contract

When a window is bound, the HUD may show only Runtime-confirmed, local facts:

- Project name and objective;
- device-local window-binding fact and Runtime health;
- captured-Resource and Working Set counts, plus the re-entry next action;
- the latest relevant local capture or restore receipt, if one exists;
- the active Project Thread — history, source chips, and composer — under the
  tiered contract of [06 — Project Threads](06-project-threads.md) and
  [ADR-0024](../../decisions/ADR-0024-central-project-threads.md); and
- explicit actions: capture the current page, open the selected-tab capture
  chooser, restore a chosen Working Set, open the Project, or change Project.

The **next-step rail** groups those actions under the Project objective. The
composer is the Thread's, not a second ambient input: Tier-0 local answers by
typing over visible selected context, Tier-1 egress behind named (rememberable,
visibly indicated) consent, Tier-2 actions only through the Run Grant. A
current-page title/origin may appear only inside the explicit capture
confirmation; the resting workbench does not extract or display page body
text, and a chip references a durable Resource, never a live tab.

Empty Project context is a first-class, truthful state: show that no Resources
or Working Set exist yet and route to explicit capture. Do not invent a
summary, recommendation, recent browsing list, or model capability.

RFC-0002 adds no observed-session state to this HUD. Its D5-B spike is
research only. Only a later charter, after the existing policy, Run, receipt,
and recovery gates, may let the HUD render a user-selected local Herdr
observation as a compact Project-attention item.

## Layout contract

The same semantic control set has three responsive presentations: a compact
right dock or expandable floating workbench on wide pages, and a bottom drawer
on narrow pages. The page remains usable behind the overlay. The workbench
hierarchy is:

```text
Project identity + Runtime health + layout + close
Continuity: objective + re-entry / local receipt
Context: captured Resources + Working Set (chips)
Thread: history + composer (source chips · tier indicator)
Next-step rail: Capture · Select tabs · Resume · Open / change Project
```

One Runtime operation may be pending at a time, but the Project snapshot stays
visible around it. The side panel and New Tab remain the durable places for
Project selection, full history, repair, and large review. The HUD never gains
a second authority or data store merely because it is larger.

For a composition-led visual alternative, compare the proposed
[10b — Project workbench variant](10b-hud-project-workbench.md). It may vary
layout density and the treatment of a future intent slot, but cannot override
this page's state, authority, or tier boundaries.

## State contract

| State | Trigger and visible state | Preserved data | Allowed action and recovery | Owner | Accessibility |
| --- | --- | --- | --- | --- | --- |
| Closed | Default; HUD is absent. | Nothing is read or injected. | Toolbar or hotkey opens it. | Extension invocation | Hotkey has an announced shortcut; no hidden focus target. |
| Connecting | HUD opens while Runtime health and the existing binding are checked. | Current window id and existing binding only. | Wait, open health help, or close; never retry invisibly. | Runtime health | `status` announces once; close remains available. |
| Unbound | Window has no Project binding. | Page is untouched; unfinished work in another surface remains there. | **Choose Project** routes to Project Home/side panel; capture is unavailable until binding succeeds. | Project/window binding in Runtime | Explain why capture is unavailable; the keyboard route is first. |
| Bound workbench | Project name/objective, binding, durable Resource/Working Set counts, re-entry fact, active Thread, and next-step rail appear. After the Knowledge gate it may also show a compact Project Knowledge/review count. | Project id and binding; no page body is read. | Capture current page, open selected-tab chooser, restore, open/change Project, converse in the Thread per its tier states, open Project Knowledge after its gate, or close. | Runtime Project store | Project/context regions have headings; every action has visible text. |
| Thread composer | The bound workbench centers the active Thread: history, source chips naming the exact selected context, and the composer. A remembered Tier-1 consent renders its persistent indicator chip. | Thread record and selected context ids in the Runtime; the unsent draft stays View-local. | Type for a Tier-0 local answer; confirm named Tier-1 egress or revoke a remembered consent inline; route a Tier-2 intent to the [Run Grant](22-run-grant-and-egress-review.md). Full states in [06 — Project Threads](06-project-threads.md). | Runtime Thread store | Chips, tier indicator, and confirmations are labelled text; Escape preserves the draft. |
| Gated Knowledge intent | A user-invoked Project input can offer **Find** locally or prepare a visible **Change** draft; it names the bound Project, scope, sources, and proposed durable effect. | Input, local result cards, and unsubmitted draft stay temporary; no page body/history/account is read. | Open Knowledge, inspect candidates, save the exact person-authored low-risk result after confirmation, or route a semantic change to Review. | Runtime Project store | Mode, Project, scope, and direct-save versus review path are text labels; Escape preserves/returns the unsubmitted draft according to the invoked surface. |
| Later observed-session attention | Only after RFC-0002 D5-B and a later charter. A compact, source-attributed, user-selected local Herdr observation may show allow-listed status, concrete reason, last-verified time, freshness, and a safe route. | Device-local association only; no Project output, Binding, Run, or browser state. | Inspect, or user-requested Open in Herdr when its selected source route is available; detach through its dedicated health flow. | Runtime adapter boundary | External label/reason is literal plain text; no link, Markdown, data-derived action, or focus-stealing notification. |
| Empty Project context | Bound Project has no captured Resources or no Working Set. | Objective and binding remain. | Capture explicitly, open Project, or close; never imply a missing tab is durable. | Runtime Project store | State the empty fact in words and preserve normal focus order. |
| Capture confirmation | Person chooses **Capture this page** or selected-tab capture. | Exact target/selection, safe browser-provided identity, and prior Project data. | Review scope, request the minimum browser permission when needed, confirm, cancel, or return. | Browser permission + Runtime capture policy | Confirmation names the exact target/effect; focus returns to its invoking action. |
| Capturing | An explicit Runtime-approved capture is pending. | Binding and bounded request; completed Resources remain durable. | Cancel only before a durable request starts; show each failure and retry explicitly. | Runtime capture pipeline | Progress is announced without stealing focus. |
| Local receipt / re-entry | Capture/restore completes, or a Project is reopened after restart. | Objective, captured Resources, Working Set, and Runtime receipt. | Inspect result; restore a chosen set; open Project; re-capture explicitly; do not restore automatically. | Runtime Project store | Completion names counts and receipt facts; restore selection supports keyboard multi-select. |
| Runtime unavailable | Native Runtime cannot accept the request. | No capture/write is claimed; visible user choices stay until HUD closes. | Retry, open connection help, return to Project Home, or close. | Runtime/Desktop | Assertive error plus preservation statement; no color-only error. |
| Tier-2 Run entry | Sweep and policy/consent capability are enabled after the [Source tray](20-source-tray.md) has selected exact captured Resources. | Project id, immutable Resource ids/snapshots, and any question remain bounded. | HUD displays the exact selection/count and **Review Run** opens the Run Grant; the Source tray owns selection. Cancel returns to the workbench. Typing or opening HUD never starts a Run. | Runtime Run manager | Scope, count, egress, and review route are explicit before approval. |
| Closed by user/navigation | Close, Escape, navigation, or document teardown. | Durable Project records and Runtime-owned work; no page listeners. | Reinvoke after navigation; recovery surfaces show durable results. | Extension lifecycle | Escape closes; focus returns to the invoking control when possible. |

## Guardrails

- Injection occurs only after toolbar or hotkey invocation and is removed on
  close, Escape, and navigation. No background content script or persistent
  host permission is introduced.
- The resting HUD reads no page text, current browsing activity, history,
  bookmarks, cookies, downloads, form values, or credentials. Selected-tab
  capture has its own explicit chooser and optional-origin permission.
- A bound window is a convenience mapping, not a Project identity or browser
  Profile. A captured Resource is durable; a live tab is not.
- The HUD must not display an unavailable capability. Model conversation
  follows [ADR-0024](../../decisions/ADR-0024-central-project-threads.md)'s
  tiers through the Thread composer: Tier-0 local answers over selected
  context, Tier-1 egress behind named consent whose remembered form is always
  visibly indicated, Tier-2 actions only through the Run Grant. A Project
  binding or capture permission never grants a model, credential, egress, or
  external-write right.
- The shared **Find / Change** knowledge intent appears only after the Library
  and receipt/review contract exists. It is not Chrome browser chrome and does
  not read the active page/history or invoke a model merely because the person
  types into *it*; model conversation belongs to the Thread composer.
- Typed input in that box resolves to exactly one of four disambiguated
  receivers — Project note, Change parser, Resources recall, or the Thread
  composer — never a fifth open-chat surface; see
  [10b's box contract](10b-hud-project-workbench.md) (board 28f).
- A Tier-2 question may use the composer's spatial location, but it
  transitions through the [Run Grant](22-run-grant-and-egress-review.md)
  before any tool, write, or automation action.
- A future observed session is not a provider control or Run control. The HUD
  cannot discover or start it, observe a remote/SSH/tunnel source, show raw
  output, send a message, pause, approve, interrupt, or turn it into a Dunton
  Run. A stale, malformed, unavailable, or identifier-reused observation is
  decision required with its unverified-since time, never a confident status.
- The shape of any future attention item is fixed: source, reason,
  last-verified time, evidence, and one action — [36](36-project-review-page.md)'s
  review-packet anatomy. The observed-session card is reserved in that
  anatomy, not built.

## Cross-references

- [Chrome MVP](../../product/08-dunton-for-chrome-mvp.md)
- [Project Threads](06-project-threads.md)
- [Project workbench copilot](../../product/11-project-workbench.md)
- [Project Knowledge](12-project-knowledge.md)
- [Outcome-led Project Home](../../product/10-outcome-led-project-home.md)
- [Extension HUD charter](../../features/extension-hud/README.md)
- [Project context picker](11-context-pickers.md)
- [Project workbench variant](10b-hud-project-workbench.md)
- [Source tray](20-source-tray.md)
- [RFC-0002](../../rfcs/RFC-0002-project-attention-and-external-agent-sessions.md)
