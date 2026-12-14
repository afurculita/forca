---
surface: extension
status: current
---

# Dunton for Chrome sitemap

This is the interaction-state map for **Dunton for Chrome**, the current MV3
extension. It describes a local-first Project layer in Chrome: create or
select a Project, bind a window, explicitly capture Resources, and return to
the chosen Working Set. The extension is a host; the local Runtime validates
requests and owns durable Project writes. It is not a browser shell, cloud
workspace, Notion client, or agent control surface.

A later provider conversation Resource may be visible here and opened by an
explicit user action, but Chrome still owns the tab strip. The native
thread-as-tab contract belongs exclusively to the
[Dunton Browser sitemap](../browser/06-llm-conversation-tabs.md); this surface
must not imitate it or control a provider conversation directly.

The MVP contract is [Dunton for Chrome](../../product/08-dunton-for-chrome-mvp.md).
The shared host-neutral contract is
[Project workbench copilot](../../product/11-project-workbench.md): Chrome is
its temporary, user-summoned expression; Dunton Browser is its persistent,
central expression.
The canonical Project-attention vocabulary, evidence floor, provenance
precedence, staleness, and Run-retry rule live in
[Re-entry Brief and Attention Inbox](../../product/04-reentry-brief-and-attention-inbox.md).
Later, a command-like Project input may offer the same local
find/change/Ask intent contract in Project Home, side panel, or HUD. It is not
Chrome's omnibox: it never fakes browser chrome or owns the Browser's
Thread-as-tab presentation. Model conversation follows the tiered
[06 — Project Threads](06-project-threads.md) contract
([ADR-0024](../../decisions/ADR-0024-central-project-threads.md)), the central
surface of both hosts.
The durable model and authority boundaries are [domain model](../../architecture/01-domain-model.md),
[Runtime](../../architecture/03-local-runtime.md), and
[permissions and egress](../../architecture/05-permissions-security-and-egress.md).
Later Organization/Team knowledge follows the separate
[Scoped Knowledge Domains](../../product/13-scoped-knowledge-domains.md)
contract; it does not change the extension's MVP storage or account boundary.
For consumer installation and pairing, use [ADR-0011](../../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md).

## Reading and implementation rule

Every implemented extension state must declare the state contract below and
cover: trigger, visible facts, permitted actions, preserved data, durable
owner, recovery/next state, and keyboard/accessibility behavior. A UI may
display a Runtime result; it may not treat an extension-local optimistic state
as a completed Project write.

Use [state contract](state-contract.md) with every page. The
[Project continuity charter](../../features/project-continuity-loop/README.md)
defines the first delivery gate; the [implementation sequence](../../roadmap/00-implementation-sequence.md)
defines what is allowed next.

**VS Code/AHP is deliberately absent.** The specified-future Project-file
surface is a typed Runtime result in the existing Side Panel, not an editor or
agent-host bridge. [ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md)
keeps a VS Code/Agent Host Protocol adapter parked behind its threat-model and
stability gate. It authorizes no extension connection, agent-session/terminal
UI, Agent Desk, or alternate path to Project files, Changes, review, or Run
authority; [ADR-0023](../../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md)
continues to govern the named code target and bounded Coding-Run boundary.

**Herdr is also deliberately absent today.**
[RFC-0002](../../rfcs/RFC-0002-project-attention-and-external-agent-sessions.md)
authorizes only its five-working-day (40 person-hour) D5-B compatibility and
threat-model spike, not an extension connection, session screen, or adapter.
Only a later charter may add a user-selected, local, read-only observation of
one Herdr session for one Project. It is not a portable Binding or Dunton Run,
and it cannot discover, launch, control, or import raw output from a session.

## Canonical page catalog

**Current design** means the page is the implementation contract for its named
roadmap phase; it does not mean that the phase has shipped. Every canonical
page uses the shared state contract and names its durable owner, recovery, and
accessibility behavior.

| Capability | Canonical pages | Roadmap phase | Purpose |
| --- | --- | --- | --- |
| Shared state vocabulary | [state contract](state-contract.md) | all | Required fields, authority boundary, durability, recovery, and accessibility rules for every state. |
| Consumer connection | [02 — Desktop install and pairing](02-desktop-install-and-pairing.md) | 2 | Desktop-owned install/update, browser-approved extension installation, pair/health/repair. |
| Project continuity | [03 — Project Home and window binding](03-project-home-and-window-binding.md), [04 — capture and re-entry](04-capture-resource-and-reentry.md), [05 — Working Set restore](05-working-set-restore.md) | 1 | Create/select/bind a local Project, capture explicitly, survive restart, and restore only the chosen Resources. |
| Project Threads | [06 — Project Threads](06-project-threads.md), [06a — the Thread flow](06a-thread-flow.md), [06b — page chat and promotion](06b-page-chat-and-promotion.md) | 2 | The central Project Thread surface and its tiered composer, the unified Thread interaction flow and sigil grammar, and the page-local provisional Thread with its mount choice, deferred capture, and promotion receipt. Capture stays explicit and Runtime-validated; a provisional page Thread holds nothing durable until promoted, and the extension never controls a provider conversation directly. |
| User-summoned extension control | [10 — HUD layouts](10-hud-layouts.md), [11 — context pickers](11-context-pickers.md) | 1; capture/policy gate before ship | The temporary Chrome expression of the shared [Project workbench](../../product/11-project-workbench.md), using the same Runtime operations as Home and side panel. Its rich context is local Project/Runtime state only; it centers the [Project Thread](06-project-threads.md), and provider administration stays out of the HUD. |
| Project Knowledge | [12 — Project Knowledge](12-project-knowledge.md) | 2 | Shared Project library/search and low-friction intake from Project Home, side panel, or an invoked HUD; a later command-style input can find locally or prepare a typed change, while semantic proposals remain reviewed. |
| Scoped Knowledge Domains | [13 — Scoped Knowledge Domains](13-scoped-knowledge-domains.md) | 7 | Later Organization/Team reference search, exact-version selection, and reviewable Project-release publication through governed Knowledge Links; no extension-owned collaboration store. |
| Export and destinations | [14 — Project export and sync destinations](14-project-export-and-sync-destinations.md) | 4 | Start a portable export, approved destination mirror, or reviewed import through the Runtime; Notion and later services remain replaceable projections, not extension-owned sync stores. |
| Open Project Vault and native Project files | [15 — Open Project Vault and native Project files](15-open-project-vault.md) | 2 · specified future | Browse one named Project location through typed tree/listing, literal/glob search, bounded preview, comparison, and explicit unsupported/recovery state; separately open the canonical local folder in an editor and reconcile external edits. It is not Chrome sync, export, mirror, import, a machine-wide file manager, or a peer flow. |
| Capture-to-Run review | [20 — source tray](20-source-tray.md), [21 — capture preview and guards](21-payload-inspector-guards.md), [22 — Run Grant and egress review](22-run-grant-and-egress-review.md) | 3 | Select already-captured Resources, see guard outcomes, and grant one exact bounded Run. |
| Reviewed Sweep | [30 — Run progress](30-sweep-flow.md), [31 — cited draft review](31-draft-review.md), [32 — confirm and save](32-confirm-save.md), [36 — Project review page](36-project-review-page.md) | 3 | Durable Run lifecycle, citation review, separate human confirmation, and local Project write receipt. |
| Recovery, health, and receipts | [40 — errors and recovery](40-errors-resilience.md), [41 — global status](41-global-status-family.md), [50 — activity and audit history](50-activity-history.md), [51 — settings and health](51-settings-health.md) | 1 onward | One truthful failure/status vocabulary, local receipts, diagnosis, and repair routes. |

Supporting design notes ([design context](_design-context.md), [UX laws](_ux-laws-applied.md),
[challenges](_challenges.md), [unified prototype](_unified-prototype.md), and
[design priority](_claude-design-priority.md)) are non-canonical prompts. They
cannot override the Product, Runtime, ADR, or state-contract sources above.

All canonical pages go into **one** Claude Design prototype at the top of the
canvas, with every C-option exposed as a live tweak axis rather than a separate
frame; [_unified-prototype.md](_unified-prototype.md) is its assembly contract.

## Proposed layout variants

[10b — Project workbench](10b-hud-project-workbench.md) is a non-canonical
visual-density comparison: compact control card/dock versus a larger full
Project workbench. It inherits the canonical HUD state and authority contract;
choosing it changes Chrome-HUD presentation, not permissions, data sources, or
scope. It does not choose or constrain the Browser's central-workbench
geometry; compare [Browser layout variants](../browser/_project-workbench-layout-variants.md)
there.

## State coverage matrix

| State family | States covered | Canonical pages |
| --- | --- | --- |
| Availability and pairing | Desktop absent/installing/updating; extension confirmation needed; checking; paired; rejected; unpaired; Runtime unavailable; incompatible; repair needed | 02, 40, 41, 51 |
| Project and window binding | loading; no Projects; create validation/pending; list; selected; unbound; binding/rebinding pending; bound; stale/missing/migrated; Runtime write failure | 03, 10, 11, 40, 41 |
| Capture and re-entry | unbound; current-page/selected-tab ready; browser permission needed/denied; sensitive or capped; previewing/validating; pending; saved; duplicate; partial; rejected; failed; reopened | 04, 10, 20, 21, 40 |
| Working Set restore | re-entry ready; no set; selection; target choice; restoring; complete; partial; blocked; canceled; failed | 05, 40, 50 |
| HUD shell | closed; invocation; connecting; unbound; bound Project snapshot; empty Project context; capture confirmation/pending/receipt; re-entry; narrow layout; Runtime degraded; Tier-2-gated Run entry; Escape/close/navigation teardown | 10, 11, 40, 41 |
| Project Thread | no binding; provisional; promoting; held; promotion failed; bound empty Thread; Tier-0 composing; Tier-1 confirmation; Tier-1 remembered-consent indicator; Tier-2 handoff; answer pending; receipt in Thread; Runtime unavailable; re-entry | 06, 06b, 10, 20, 22, 40 |
| Project Knowledge | empty; browse/search; local command-style recall; direct source/note/finding intake; typed change draft/proposal review; accepted/rejected/superseded; duplicate/stale candidates; selected Run context; index/automation receipt/recovery | 12, 20, 31, 36, 50 |
| Knowledge Domains | Project-only; Organization/Team entitlement unavailable/available; labelled shared result; pin/capture; exact-version Run selection; publication candidate/review; published/update/withdrawn; access change/conflict | 13, 12, 20, 22, 36, 50 |
| Export and destinations | unconfigured; scope selected; capability/fidelity plan; approval; active; receipt; drift/conflict; partial; paused; disconnected; target moved/deleted; retired | 14, 03, 12, 13, 40, 50, 51 |
| Open Project Vault and native Project files | future gate/unavailable; named location; typed tree/listing; literal/glob search; capped text/bounded-image preview; text comparison; unsupported preview; canonical folder handoff; attached-root watch/scan; direct known-file revision receipt; new-file adoption candidate; semantic/protected review; concurrent conflict; move/delete/invalid recovery; moved editor/workspace; accepted/rejected/deferred receipt | 15, 03, 12, 14, 40, 50, 51 |
| Policy and Run Grant | local-only/external review; exact Resources/payload; executor/model/budget; approve; deny; expired; revoked; receipt; no direct external write | 21, 22, 40, 41, 50, 51 |
| Run execution and review | queued; capturing; executing; reconnecting to an exact live Run; needs attention; reviewable draft (not Project-attention `result ready` until its evidence floor); canceled/revoked; malformed; cited/uncited; discarded; new-Run retry lineage | 30, 31, 36, 40, 50 |
| Local change review | awaiting confirmation; saving; saved; already resolved; conflict/write failed; discarded | 32, 36, 40, 50 |
| Global recovery and audit | healthy; notice; degraded; action required; blocked; recovering; local event/receipt views; health rows and multi-fault state | 40, 41, 50, 51 |
| Accessibility and responsive behavior | initial/return focus; keyboard order; Escape/cancel; status announcements; modal handling; reduced motion; narrow/reflow; hostile-page containment | state contract and every canonical page |

## Historical and future boundary

The following pages are preserved as research or future design, not
implementation contracts: [00 — first-run connection](00-first-run-connection.md),
[01 — guided hub setup](01-guided-hub-setup.md), [33 — Ask this page](33-ask-this-page.md),
[34 — compare tabs](34-compare-tabs.md), [35 — Add to Brief](35-add-to-brief.md),
and [60–70 — later research views](60-brief-delta.md). Each has visible
status/lifecycle metadata and a successor or phase boundary.
[33 — Ask this page](33-ask-this-page.md) is deferred; its successor is
[06b — page chat and promotion](06b-page-chat-and-promotion.md). The research
copilot wedge and its Notion/Brief/provider flows remain historical provenance
under `../archive/research-copilot/`; do not restore them through a sitemap
page. [70 — Markdown AI-Brief Export](70-markdown-export.md) is historical
one-way research; its future successor is [14 — Project export and sync
destinations](14-project-export-and-sync-destinations.md). Dunton Browser has a separate future host design and does not appear in
this extension sitemap.
