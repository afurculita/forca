---
surface: browser
status: proposed
---

# Dunton Browser sitemap

The interaction-state map for **Dunton Browser**, the first-party Chromium
host. It describes a browser that makes the correct Project context the
ordinary way to browse without confusing that context with an identity: the
browser owns navigation, Profiles, and permissions; the Runtime owns durable
Project writes; and every navigation resolves a visible route before it
happens. It also carries the shared Project UI forward natively: Dunton Browser
does not become a browser-core-only product once a person leaves Chrome.

A named browsing space makes the local Browser Context navigable without
becoming a fifth Project primitive. Profiles isolate browser state; spaces only
organize identity-stable Windows and routing. A space inherits its backing
Profile's storage, sessions, history, passwords, extensions, permissions, and
policy. It never partitions them.

The platform contract is [ADR-0002](../../decisions/ADR-0002-one-brand-two-surfaces.md)
and [architecture/07](../../architecture/07-browser-first-platform.md). The
identity and routing model is
[product/09](../../product/09-browser-contexts-and-routing.md) and
[ADR-0012](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md).
The host-neutral contract for its central Project surface is
[Project workbench copilot](../../product/11-project-workbench.md).
The canonical Project-attention vocabulary, evidence floor, provenance
precedence, staleness, and Run-retry rule live in
[Re-entry Brief and Attention Inbox](../../product/04-reentry-brief-and-attention-inbox.md).
Its Project-scoped library and reviewable intake contract is
[Project Knowledge](../../product/12-project-knowledge.md).
Its later Organization/Team collaboration contract is
[Scoped Knowledge Domains](../../product/13-scoped-knowledge-domains.md).
The provisional-link model is the
[Glance charter](../../features/glance/README.md).

## Status — read this first

**Nothing in this folder authorizes implementation.** Dunton Browser sits
behind proof gates A–D in the
[implementation sequence](../../roadmap/00-implementation-sequence.md), and the
[STATUS ledger](../../STATUS.md) records the browser core as spec-only.

**VS Code/AHP is deliberately absent.** The typed native Project-file and
Run-review contracts below do not expose or depend on an external editor or
agent host. [ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md)
keeps a VS Code/Agent Host Protocol adapter parked behind its threat-model and
stability gate: it supplies no Browser page, adapter, live session/terminal
view, Agent Desk, or shortcut around Project-file, Run, or browser authority.
The existing Code Environment/Coding-Run boundary is
[ADR-0023](../../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md).

**Herdr is also deliberately absent.**
[RFC-0002](../../rfcs/RFC-0002-project-attention-and-external-agent-sessions.md)
permits only a five-working-day (40 person-hour) D5-B compatibility and
threat-model spike today. It creates no Browser page, connection, session
screen, or adapter. Only a later charter may add a user-selected, local,
read-only observation of one Herdr session for one Project; it cannot become a
Dunton Run, an Agent Desk, a terminal, a portable Binding, or a control surface.

These pages have three present-tense jobs:

1. **Turn the drafted `BrowserHost` seam into a host proof.** ADR-0012's
   corrected Browser Context shape, immutable Window containment, and
   RoutePlan-first contract are now expressed as a required target shape.
   [13](13-project-activation-and-browser-context.md) and
   [state-contract.md](state-contract.md) enumerate the states a real browser
   host must prove before implementation may proceed.
2. **Feed design exploration.** Each page carries a Claude Design prompt and
   names the cross-cutting challenges it materializes, so the canvas can
   produce several genuinely different answers per surface rather than one.
3. **Protect shared-UI parity.** Page 17 specifies the browser-native Project
   workbench; its supporting Run/review and health/activity contracts make
   extension workflows first-class browser surfaces without authorizing a
   browser implementation before the relevant platform and browser gates pass.

## Reading and implementation rule

Every page declares [state-contract.md](state-contract.md) and covers trigger,
visible content, allowed actions, identity and route, preserved data, durable
owner, recovery, and focus/accessibility. A design exploration may vary layout
and interaction mechanics; it may not vary the authority, identity,
storage-tier, or recovery behavior a page states.

Two invariants govern the whole folder:

- **A Project is never a Profile.** Not a storage partition, not a cookie
  container, not an identity. A Profile serves many Projects.
- **A Profile isolates; a space organizes.** Every human Window has one named
  space and therefore one backing Profile. Spaces on the same Profile share its
  browser state completely; a Window or tab strip never mixes spaces.
- **Browser core and the Runtime validate independently.** A screen showing one
  verdict where two checks occurred is incomplete.

## Page catalog

| Block | Pages | Phase | Purpose |
| --- | --- | --- | --- |
| Shell foundation | [00 — First run and import](00-first-run-and-import.md), [01 — Default browser handoff](01-default-browser-handoff.md), [02 — Browser chrome anatomy](02-browser-chrome-anatomy.md), [03 — New Tab Project Home](03-new-tab-project-home.md), [04 — Ordinary browsing quality](04-ordinary-browsing-quality.md), [05 — Extension compatibility](05-extension-compatibility.md), [06 — LLM conversation tabs](06-llm-conversation-tabs.md), [07 — Knowledge-aware command box](07-knowledge-aware-command-box.md), [08 — Browser Shape](08-browser-shape.md) | 5 | The frame, ordinary browsing, and a Project-bound command route for local knowledge recall, reviewed changes, and scoped conversation. |
| Project and Profile context | [10 — Project switcher](10-project-switcher.md), [11 — Browsing spaces and Profile management](11-browsing-spaces-and-profile-management.md), [12 — Create a Profile](12-create-profile.md), [13 — Project activation and Browser Context](13-project-activation-and-browser-context.md), [14 — Working Set restore](14-working-set-restore.md), [15 — Splits and layout](15-splits-and-layout.md), [16 — Project Knowledge](16-project-knowledge.md), [17 — Central Project workbench](17-project-workbench-copilot.md), [18 — Scoped Knowledge Domains](18-scoped-knowledge-domains.md), [19 — Provider Project binding](19-provider-project-binding.md) | 5 · seq 1; 18 is Phase 7 | Activate a Project into a named, Profile-labelled browsing space; keep human Windows identity-stable; make its Knowledge easy to keep and review; and later make Organization/Team knowledge available through governed Links and publications. |
| Interoperability and destinations | [25 — Project export and sync destinations](25-project-export-and-sync-destinations.md) | 4 | Export the portable Project, mirror a selected scope through a replaceable destination adapter, import external material for review, and recover safely from drift without making a destination canonical. |
| Open Project Vault and native Project files | [26 — Open Project Vault and native Project files](26-open-project-vault.md) | 2 · specified future | Browse one named Project location through typed tree/listing, literal/glob search, bounded preview, comparison, and explicit unsupported/recovery state; separately open the canonical local folder and reconcile external edits. It is not export, mirror, import, sync, a machine-wide file manager, or implicit Run/model context. |
| Routing | [20 — RoutePlan resolution](20-routeplan-resolution.md), [21 — Route conflict prompt](21-route-conflict-prompt.md), [22 — External link handoff](22-external-link-handoff.md), [23 — Cross-Profile announcement and undo](23-cross-profile-announcement-and-undo.md), [24 — Saved route rules](24-saved-route-rules.md) | 5 · seq 2 | Resolve every navigation before it happens, visibly. |
| Glance | [30 — Window Glance](30-window-glance.md), [31 — Inline Glance](31-inline-glance.md), [32 — Promotion](32-glance-promotion.md), [33 — Close safeguards](33-glance-close-safeguards.md), [34 — Archive](34-glance-archive.md), [35 — Duplicates and overflow](35-glance-duplicates-and-overflow.md) | 5 · seq 2 | Inspect a provisional link without losing work or creating durable state. |
| Space routing and Profile management | [40 — Space routing and Profile management](40-profile-binding-manager.md), [41 — Profile groups and resume](41-profile-groups-and-resume.md), [42 — Profile import assistant](42-profile-import-assistant.md), [43 — Per-Profile isolation](43-per-profile-isolation.md) | 5 · seq 3 | Make named spaces, origin-to-space rules, and Profile isolation inspectable and correctable. |
| Runs and leases | [50 — Run Browser Context](50-run-browser-context.md), [51 — Browser lease grant](51-browser-lease-grant.md), [52 — Lease audit and revocation](52-lease-audit-and-revocation.md), [53 — Brokered browser actions](53-brokered-browser-actions.md) | 6 · seq 4 | Bound automation with a revocable, time-limited, auditable lease. |
| Project-aware data | [60 — Project-aware history](60-project-aware-history.md), [61 — Project-aware downloads](61-project-aware-downloads.md) | 6 | Attribution without surveillance. |
| Site Lenses | [70 — Native Lens Views](70-native-lens-views.md) | 3A, rendered after 5 | The same Lens contract with the browser's layout capability. |

Supporting, non-canonical: [design context](_design-context.md),
[cross-cutting challenges](_challenges.md),
[pre-charter Profile Library notes](62-profile-library-and-bookmarks.md)
(ADR-0025 boundary-legibility design direction; excluded from the catalog,
coverage matrix, and unified prototype until a charter enrolls it),
[pre-charter direct-search bang notes](63-direct-search-bangs.md)
(ADR-0026 boundary-legibility design direction; excluded on the same terms),
[Project workbench layout variants](_project-workbench-layout-variants.md),
[unified prototype](_unified-prototype.md),
[design priority](_claude-design-priority.md),
[canvas run guide](_canvas-run-guide.md),
[extension-parity Run/review](17d-native-run-workspace-and-review.md), and
[extension-parity health/activity](17e-project-health-activity-and-recovery.md).

## One unified prototype

All 42 pages go into **one** Claude Design prototype, pinned at the top of the
canvas, with every variant from `_challenges.md` exposed as a live **tweak axis**
rather than a separate frame. Rounds fold into that build; they never fork a
second one. [_unified-prototype.md](_unified-prototype.md) is the assembly
contract — axis registry with scopes and defaults, page coverage table, fold-in
rule, and the combination checks that catch options which are individually fine
but jointly incoherent.

The October 2026 redesign round built a static prototype of every view and
picked one design per view: [_redesign-picks.md](_redesign-picks.md).

## State coverage matrix

| State family | States covered | Pages |
| --- | --- | --- |
| Shell and ordinary browsing | first paint; navigation; pop-up; download; permission prompt; error page; session restore; narrow reflow; Runtime degraded; mixed web and Thread tabs; command local-search/change/Run handoff | 00, 02, 04, 05, 06, 07 |
| Identity | active named space and backing Profile; resolver-selected cross-Profile route announced; Profile created; groups; resume; deletion; broken Profile or provider Binding | 02, 11, 12, 23, 40, 41, 19 |
| Project context | no Project; list; selected; activated; first-space creation; restored View; created View; missing/archived; native workbench; five-state derived attention (`quiet`, `monitoring`, `working`, `decision required`, `result ready`); Project Knowledge; Organization/Team Knowledge Link; local Project Vault; explicit provider Project mapping | 03, 10, 13, 14, 16, 17, 18, 19, 26 |
| Project Knowledge | empty; browse/search; command local recall; direct change preview; proposal/review; accepted/rejected/superseded/expired; duplicate/related/stale/conflict; selected Run context; automation receipt/recovery; shared-domain availability/pin/publication/withdrawal | 07, 16, 17, 18, 17d, 17e |
| Shared Project workbench | explicit capture confirmation and View picker; knowledge-command handoff; scoped composer; Source Tray/Run Grant/review; Runtime health, receipt, activity, and recovery | 07, 17, 17d, 17e |
| Provider conversations | unbound; source selected; previewed; bound/reference-only; imported; open; focused; unavailable; externally missing; restored | 06, 19 |
| Export and destinations | unconfigured; scope chosen; capability/fidelity preview; approval; active; receipt; drift/conflict; partial; paused; disconnected; target moved/deleted; retired | 25, 17, 17e |
| Open Project Vault and native Project files | future gate/unavailable; named location; typed tree/listing; literal/glob search; capped text/bounded-image preview; text comparison; unsupported preview; canonical folder handoff; attached-root watch/scan; direct known-file revision receipt; new-file adoption candidate; semantic/protected review; concurrent conflict; move/delete/invalid recovery; moved editor/workspace; accepted/rejected/deferred receipt | 03, 07, 16, 17, 17d, 17e, 25, 26 |
| Browser Context | persistent Profile-backed named space; off-the-record; disposable; restricted; created; retired; unavailable; deleted | 13, 40, 50 |
| Route | resolving; resolved silent; resolved explained; suggested; conflict; asked; remembered; undone; deferred to Glance/Scratch | 20, 21, 22, 23, 24 |
| Provisional | window glance; inline glance; promoted; state-loss warning; close safeguards; archived; restored; duplicate; overflow eviction | 30–35 |
| Isolation | per-Profile storage, permissions, extensions, downloads, history, cache, service workers, session restore | 05, 43, 60, 61 |
| Lease | requested; granted; narrowed; denied; active; expired; revoked; action log; refused action | 50, 51, 52, 53 |
| Lens | unavailable; authorized; rendering; anchored; split; reverted; captured | 70 |
| Accessibility and responsive | initial and return focus; keyboard order; Escape and cancel; announcements; modal handling; reduced motion; narrow reflow | state contract and every page |

## Challenge coverage

Which cross-cutting design questions each page materializes. See
[_challenges.md](_challenges.md) for the options and
[_canvas-run-guide.md](_canvas-run-guide.md) for the round order.

| Challenge | Primary pages |
| --- | --- |
| B1 shell geometry | 02, 04 |
| B2 identity indicator | 02, 10, 11 |
| B3 command surface | 02, 07, 10 |
| B4 switcher form | 10, 03 |
| B5 route rationale | 20, 23 |
| B6 conflict ergonomics | 21 |
| B7 window glance geometry | 30, 22 |
| B8 inline glance | 31 |
| B9 promotion affordance | 32 |
| B10 lease visibility | 51, 52, 02 |
| B11 split controls | 15, 70 |
| B12 lens register | 70 |
| B13 settings density | 43, 41, 05 |
| B14 onboarding register | 00, 42, 01 |
| B15 theme and Profile expression | every round, via the Tweaks panel |
| B16 conversation tab identity | 02, 06, 19 |
| B17 central workbench presence | 02, 17 |
| B18 Knowledge intake and review | 07, 16, 17, 06 |
| B19 Knowledge scope and release | 16, 17, 18 |
| B20 Export and destination-sync clarity | 25, 17, 16, 18 |
| B21 Open Vault and reconciliation clarity | 03, 07, 16, 17, 17e, 25, 26 |

## Boundary with the extension sitemap

[extension/](../extension/) is Dunton for Chrome. Its design context forbids
drawing browser chrome; this one owns it. Its state contract begins at an
explicit user action; this one begins before navigation. Do not use a page brief
from one folder as a visual/chrome design source for the other.

Do not port **browser-only** capabilities to Chrome: native pre-navigation
routing, Profile isolation, Profile import, default-browser handling, and
native Window Glance remain Browser-only. Conversely, do not drop shared
Project workflows from the Browser: Project Home/re-entry, explicit capture,
Working Set restore, the Project Knowledge Library, the Project workbench, the
specified-future Open Project Vault/reconciliation workflow, the feature-gated scoped Run
workflow, and health/activity are rendered natively through page 17 and its
supporting contracts. Reuse the shared semantics and host-neutral UI; never
embed the MV3 extension or turn a browser-only primitive into the authoritative
Project store.
