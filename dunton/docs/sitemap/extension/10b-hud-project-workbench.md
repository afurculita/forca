---
page: 10b-hud-project-workbench
section: hud
traces-to: sitemap/10-hud-layouts; sitemap/state-contract; product/08; product/10; product/11; features/extension-hud
status: proposed-design-variant
authority: non-canonical
---

# 10b — Proposed HUD Project workbench variant

> **Design exploration, not product authority.** This is a proposed
> visual-density variant to compare with the canonical
> [HUD layouts](10-hud-layouts.md). The canonical state machine, Runtime
> contract, Project model, permissions, and phase boundaries remain
> authoritative. This is a Chrome-HUD-only comparison: it does not choose the
> Browser's central-workbench geometry. Choosing a visual default does not
> change those contracts.

## Purpose

Make Dunton's first-open HUD feel materially more capable than a compact control
card by putting the **current Project, its objective, bounded resource context,
and safe next actions** visibly together. It is a temporary Project workbench,
not an unrestricted chatbot, provider picker, browser chrome replacement, or
ambient agent.

The workbench should make a person immediately answer: *Which Project is this?*
*What is safely in context?* and *What can I do here without granting a Run?*
It preserves the canonical promise: explicitly bind a window, explicitly keep
pages that matter, and return later without reconstructing context.

## Baseline and decision framing

Canonical `10-hud-layouts.md` defines the shared Project-workbench state
machine: a durable Project snapshot surrounds one pending local operation, and
the side panel/New Tab retain durable selection, history, and recovery. This
variant keeps those authorities and typed Runtime operations, but makes the
**presentation hierarchy** a larger, project-forward workbench instead of a
compact control card.

The decision is visual and interaction-level only:

- **Keep:** the Project/Runtime authority split, explicit invocation, capture
  contract, no ambient data access, current delivery scope, and side panel/New
  Tab as durable review surfaces.
- **Propose:** always-visible Project identity and objective in bound states,
  a bounded context strip, a small action deck, and more reading room for
  re-entry/receipt facts.
- **Adopt:** the lower composition zone hosts the Thread composer at Tiers
  0–1 per [ADR-0024](../../decisions/ADR-0024-central-project-threads.md) and
  [06 — Project Threads](06-project-threads.md); a Tier-2 question routes
  through Run Grant review, and no control implies an unavailable capability.
- **Do not imply:** that opening the workbench invokes an AI, sees all browser
  or account context, changes a Project, or sends content anywhere.

## Visual information architecture

```text
┌ Dunton · Connected to local Runtime ──────────────────────────────── [×] ┐
│ Project                                                               │
│ Kitchen renovation                                      [Open Project]│
│ “Choose a durable kitchen plan and next contractor decision.”          │
│ Window binding: this window · 4 saved resources · Working Set: 2      │
├ Context ─────────────────────────────────────────────────────────────┤
│ Current-page capture is ready                     [Review & capture]│
│ Saved context: 4 resources · 2 in Working Set             [Restore…] │
│ Only selected, captured Project material is durable context.          │
├ Safe next step ──────────────────────────────────────────────────────┤
│ [[ Capture current page ]]  [ Select tabs… ]                          │
│ [ Restore Working Set ] [ Resume Project ] [ Change Project ]         │
└ Escape closes · focus returns to toolbar/hotkey invoker ──────────────┘
```

The header is a truthful health and binding summary, never a claim of broad
browser control. The Context section contains safe durable summaries only. The
current page's browser-provided title/origin appears only in **Review &
capture**, never as resting page context. The action deck varies by state and
always marks exactly one primary action — `[[ … ]]` in these wireframes —
so the deck reads as one decision plus alternatives, not co-equal choices.
"Open Project" appears once, in the header; the deck holds only actions the
header does not.

The Tier-2 extension is shown separately in
[One composition zone, later a Run Grant](#one-composition-zone-later-a-run-grant);
Tier-0/1 composer placement follows [06 — Project Threads](06-project-threads.md).

## Precise state contract for this variant

Every state renders the canonical fields: availability, Project, window binding,
resource/set summary, operation, policy, durability, recovery, and accessibility.
`confirmed` is shown only after a Runtime receipt.

| State | Visible workbench | Exact permitted action / transition | Authority, durability, and accessibility |
| --- | --- | --- | --- |
| **Closed** | No HUD or injected listener/UI exists. | Toolbar or hotkey explicitly opens HUD. | Read/inject nothing before invocation. Hotkey is announced; no hidden focus target. |
| **Connecting** | Header says “Checking Dunton Desktop”; skeleton never fabricates Project data; Close stays visible. | Wait, open connection help, or close. No invisible retry. | Runtime health is rechecked, not inferred from cache. `status` announces once; closing restores invoker focus when possible. |
| **Unbound** | “This window is not assigned to a Project”; action deck shows **Choose Project** and Close. Capture and later Run entry are unavailable with an explanation. | Choose Project routes to canonical Project Home/side-panel picker; bind must succeed before capture. | Page untouched; an unfinished draft elsewhere remains there. Keyboard-first route; visible reason for unavailable controls. |
| **Bound workbench** | Project name, objective, binding, saved-resource/Working-Set counts, current-page capture affordance, safe action deck, and—only after its Knowledge gate—a compact Project Knowledge/review count. | Capture current page; open selected-tab chooser; restore chosen Working Set; Resume/Open/change Project; open Project Knowledge after its gate; close. | Runtime Project record is canonical; binding is device/window-local, never Project identity. Titles/counts are labelled text, not color. |
| **Capture selection / receipt** | On request: exact current-page target, minimum browser permission if required, “Saving” pending state. On success: a receipt with resource title/count, timestamp, and “Saved to [Project]”. | Explicit Capture only; selected-tab capture remains a separate visible permission flow. Retry only the same bounded request after failure; cancel only if Runtime supports it. | Browser permission and Runtime validation are distinct. `pending` is not “Saved”; receipt makes `confirmed`. Page text is bounded, untrusted data; reject sensitive/internal/token-like contexts. Progress and result announce without stealing focus. |
| **Re-entry** | Objective, what changed/saved count, and chosen Working Set summary; no automatic tab reopening. | Inspect the re-entry summary; select and restore Working Set; Open Project; close. | Runtime-backed Project/resources survive restart; closed tabs do not delete them. Keyboard multi-select reports selection count. |
| **Runtime unavailable** | Clear unavailable/reconnect panel plus preserved Project summary if known; no misleading success. | Retry, open Desktop connection/repair help, return to Project Home, or close. | No capture/write claimed. Preserve visible user choices until close; assertive, non-color-only error and a precise recovery path. |
| **Tier-2 gated Run entry** | Adds a question and **Review Run** only when policy-and-consent and Sweep are enabled and the [Source tray](20-source-tray.md) has selected exact captured Resources. Shows its selection/count and proposed bounded outcome. | Source tray owns selection; HUD may display its exact ids/count and open Run Grant review. The grant may request only the narrow capability/origin/egress needed. No Run begins from typing. | Requires Run ID, selected Resources, time-bounded grant, executor, egress scope, audit receipt, and review state. Provider/credential/execution/cloud authority never inherits from binding or capture. |
| **Close / navigation** | Close button and Escape are always available; navigation tears down HUD. | Close, Escape, navigation, or document teardown removes UI/listeners; re-invoke on next page. | Durable Runtime work/records survive; transient overlay progress/layout do not. No cross-navigation persistence, background script, or retained page listener. |

## Bound-state action choices

The bound workbench may show only the following existing or approved-scope
choices. Their labels must make the consequence clear.

| Choice | Result |
| --- | --- |
| Choose Project / Open Project | Routes to canonical picker or Project Home; selection/binding remains a typed Runtime operation. |
| Capture current page | Explicit, exact-current-page capture through approved browser permission and Runtime validation. |
| Capture selected tabs | Opens the separate, visible chooser and its optional permissions; never sweeps a window. |
| Restore Working Set | Lets the person choose saved Resources to reopen on request. |
| Resume Project | Opens the re-entry summary/recovery surface; it does not generate a summary in the HUD. |
| Connection help / Retry / Close | Recovery or teardown only. |

Beyond the Thread composer's tiered contract
([06 — Project Threads](06-project-threads.md)), no control offers ambient
chat, provider/model administration, credentials, external destinations,
browser automation, or a Run preview that could be mistaken for authority.

## Later Project Knowledge entry

After the shared Knowledge contract is available, the workbench may expose a
compact **Knowledge** count and an **Open Knowledge** action. It opens the
Project-scoped Knowledge view, not a provider chat or ambient page reader. Direct
source capture stays explicit; local indexing and duplicate candidates may
follow the Runtime receipt, while agent-generated findings remain reviewable
proposals. See [12 — Project Knowledge](12-project-knowledge.md).

The same later surface may offer a compact command-style **Find / Change**
input. It names the bound Project, scope, source candidates, and exact durable
effect before any Runtime write. It is not an extension-owned omnibox or a
second chat field: local retrieval stays local, semantic changes enter Review,
and Tier-0/1 conversation belongs to the Thread composer, while a Tier-2
**Ask** remains a Source Tray → Run Grant handoff.

**The box, disambiguated (board 28f).** This one typed-input box is a staging
area: nothing is written or sent while a draft sits in it. It resolves to
exactly one of four receivers, never a fifth open-chat surface — a quick
**Project note** (B1, unstructured, attributed to the person who wrote it);
the **Change** parser (B2, a typed durable-effect proposal for Review);
**Find** against Resources/Knowledge (B3, local recall only); or the
**Thread** composer plus its tape (B4, ordinary Tier-0/1 conversation). An
open, freeform chat living in this box was drawn and refused. Hard rule: a
note saved through B1 is attributed to the person and is never editable or
supersedable by a Run.

## One composition zone, later a Run Grant

The composition zone is the Thread composer per
[ADR-0024](../../decisions/ADR-0024-central-project-threads.md): Tier-0/1
conversation with visible source chips and the remembered-consent indicator.
A Tier-2 intent typed in the same zone becomes an input to **Review Run**,
not direct execution:

```text
intent + explicitly selected Project Resources
  → Run Grant review (capability, target/origin, egress, budget, expiry)
  → person grants → isolated Run → inspectable output/change review + receipt
```

The grant review makes the executor/provider (if any), selected Resources,
time-bounded authority, egress scope, and audit outcome explicit. A Connection
or Profile identity never becomes ambient Run authority, and untrusted webpage
text cannot request capabilities or modify Project state.

## Permission, durability, and accessibility constraints

- HUD injection occurs only after toolbar/hotkey invocation, and it is removed
  on Close, Escape, and navigation. No persistent `<all_urls>` grant, background
  content script, cross-navigation HUD, fake tab strip, or ambient scanning.
- Resting UI reads no page text, cookies, history, form values, credentials,
  bookmarks, downloads, or browser Profile state. `activeTab`/scripting is used
  only for the user-invoked current-page action; selected tabs/origins need their
  own visible, revocable permission.
- Capture stores only the approved bounded resource data and provenance. It is
  durable only after a Runtime receipt; a live tab and a window binding are not
  durable Project state. Never persist raw page text outside bounded
  excerpt/content hash, cookies, credentials, form values, history, or
  unreviewed external data.
- Local Project/Runtime authority is preserved: HUD and side panel invoke the
  same typed operations; the native Runtime alone confirms writes and health.
  Provider egress occurs only at Tier 1+ behind named, visibly indicated
  consent; local read, Project write, execution, credentials, and cloud
  egress remain separate approvals.
- Use semantic, visibly labelled controls; status must not rely on color. On
  opening, move focus into the workbench; support a predictable keyboard order,
  Escape/Close, and focus restoration. Announce meaningful completion/failure
  once, preserve usability at zoom/narrow viewports/reduced motion, and tolerate
  hostile page CSS/CSP. Trap focus only for modal permission or recovery choices.

## Comparison: compact control card vs. Project workbench

| Dimension | Compact-control-card layout | Proposed full Project-workbench |
| --- | --- | --- |
| First impression | Fast, task-specific control surface. | Project identity, objective, and bounded context are visibly present from first open. |
| Primary body | One current task: bind, capture, re-entry, or recovery. | Persistent Project header/context plus a state-specific action deck; only one operation may still be pending. |
| Project awareness | Project name/count appears in Bound ready state. | Objective, binding, selected/saved context and Working Set are deliberately foregrounded. |
| Safe capability | Capture, bind, restore, re-entry/recovery. | Same capabilities, with Project objective and durable context visibly framing the next action. |
| Composer | No composer required. | Hosts the Thread composer per ADR-0024: Tier-0/1 conversation with visible source chips; a Tier-2 question routes through Grant review. |
| Risk | Lowest visual complexity and least chance of implying an agent. | Stronger “Dunton understands my work” feel, but demands disciplined labels and clearly gated Run semantics. |
| Durable authority | Side panel/New Tab and Runtime own history, selection, recovery, and records. | Unchanged; HUD remains temporary and only visualizes Runtime-confirmed state. |

## Recommendation and decision needed

**Recommendation:** validate the full Project-workbench variant as the
HUD visual direction, provided implementation preserves the canonical state
machine and renders no capability before it exists. It better
expresses Dunton's Project-native advantage over a generic assistant while
retaining the smallest trustworthy Chrome loop.

**Decision (settled).** The Project workbench is the Phase-1 default for
every bound state (board 26f). Two conditions carry over from the boards:
the lower composition zone stays empty until a Run Grant exists (board 26e),
and the unbound/error states fabricate no Project (board 26c) — both already
match the precise state contract above; this decision changes the default
geometry, not those rows.

The composition verdict: one card, with the sentence, tape, palette, and box
as **surfaces of that one card**, not four separate designs (board 27f).
Assembly follows A2 by layout, A3 by surface, A1 by geometry (board 29e).
This settles [C10 — context-rich HUD density](_challenges.md) in favor of the
expandable workbench; the state and authority contract stays unchanged
either way, and this remains a Chrome-HUD-only choice.

## Sources

- [Canonical HUD layouts](10-hud-layouts.md)
- [Shared UI state contract](state-contract.md)
- [Project workbench copilot](../../product/11-project-workbench.md)
- [Outcome-led Project Home](../../product/10-outcome-led-project-home.md)
- [Dunton for Chrome MVP](../../product/08-dunton-for-chrome-mvp.md)
- [Extension HUD charter](../../features/extension-hud/README.md)
- [Dunton Project Constitution](../../DUNTON.md)
