---
surface: platform
---

# Implementation sequence

> **Ordering authority.** Exact delivery membership and order live in
> [the feature index](../features/README.md). This document is non-authoritative
> narrative, constraints, and rationale; /work:next never uses it for selection.

## Delivery rule

> Membership and order are owned by the
> [feature index](../features/README.md#current-delivery-queue). Which decision
> each charter implements is owned by the
> [decision coverage map](03-decision-coverage.md). This document is
> non-authoritative narrative and rationale.


Dunton advances through small, user-verifiable vertical slices. Each slice
must preserve one authority path:

```text
host UI → versioned Runtime request → local portable Project → reviewable result
```

The extension and later Browser are hosts, not separate products or stores.
The Runtime owns durable Project writes and authority checks. A slice is not
done because a screen exists: it must leave a person able to re-enter a
Project, understand what happened, recover from failure, and verify the
relevant safety boundary.

## Current baseline — 2026-08-14

The first half of the Chrome adoption loop is scaffolded and tested: MV3 side
panel and New Tab, explicit capture, local portable Project storage,
window-to-Project binding, Working Set restoration, Native Messaging, Runtime
service, and a development installer with exact extension origins. The
extension is deliberately build-free. Per
[ADR-0032](../decisions/ADR-0032-build-free-protocol-and-compiled-shared-ui.md)
that stays true of `apps/extension/` and of `packages/protocol` permanently;
only `packages/ui` acquires a `tsc`-only build, and not before work item 3.

The following are not implemented yet: the user-summoned HUD, Runtime consent
and egress enforcement, durable reviewed Runs, provider/cloud writes, Dunton
Desktop onboarding, BrowserHost behavior, and the Dunton Browser core. The
[status ledger](../STATUS.md) is the authoritative docs-versus-code record.

## Standing constraints — always in force

- Keep the Profile / Project / View / Run model and the DPPS v0.1 draft
  coherent; do not make a compatibility promise yet.
- Keep “Dunton” a working brand until trademark, domain, and store-name
  clearance is complete; resolve it before release work.
- Maintain schemas, examples, validation, import/export, and migrations
  together whenever the portable format changes.
- Keep the existing typed Native Messaging protocol as the extension-to-Runtime
  seam; synchronize its generated extension copy whenever the shared protocol
  changes.
- Never compile `packages/protocol`. Per
  [ADR-0032](../decisions/ADR-0032-build-free-protocol-and-compiled-shared-ui.md)
  it stays plain ESM typed by JSDoc, so its vendored extension copy remains
  byte-identical to source and `scripts/check.mjs` keeps enforcing that. The
  shared-UI build lands in `packages/ui` at the work item 2 → 3 boundary and is
  `tsc`-only — never a bundler, and never inside `apps/extension/`.

## Root cluster — trusted, conversational Dunton for Chrome

Deliver the following slices in order. Per
[ADR-0024](../decisions/ADR-0024-central-project-threads.md), ordering is a
dependency graph with the Thread cluster at its root, not a timeline. Thread
and HUD implementation work may overlap with policy design, but neither may
ship before the policy-and-consent gate is green.

### 1. Project continuity loop

[Feature charter](../features/project-continuity-loop/README.md)

- Create or select a Project, bind the current window, explicitly capture the
  current page or selected tabs, then close/restart and re-enter the same
  Project.
- Restore only the Working Set the person chooses; a captured Resource is not
  a live browser tab.
- Store provenance and bounded capture data, reject sensitive or unsafe capture
  targets at the Runtime boundary, and make partial failures recoverable.
- Prove the loop with unit, Runtime-boundary, and real Chromium extension tests
  including restart/re-entry.

### 2. Runtime policy and consent

[Feature charter](../features/runtime-policy-and-consent/README.md)

- Make the Runtime, rather than the extension UI, decide whether an exact
  request may capture, read context, send data, or propose memory.
- Record scoped, expiring consent and audit receipts for both allow and deny
  decisions. Web content remains untrusted data, never authority.
- Separate local read, local write, execution, credential use, and cloud egress
  so one approval cannot silently broaden into another.

### 3. Project Threads

[Feature charter](../features/project-threads/README.md)

- Make the durable, Runtime-owned Project Thread the central surface:
  composer and history in the side panel first, over explicitly selected
  context shown as source chips.
- Enforce ADR-0024's tiers in the Runtime: Tier-0 local answers by typing,
  Tier-1 provider egress behind a named, rememberable scoped consent, Tier-2
  tool/connector actions behind an inline Run Grant with a receipt in the
  Thread.
- Connect providers local-model-first; retrieve Project Knowledge into
  Threads through the accepted-memory review path; expose MCP connectors as
  governed connections whose tools are Tier-2 capabilities.
- Page text remains untrusted and enters a Thread only through explicit
  capture or selection; no permission-posture change.

### 4. User-summoned HUD

[Feature charter](../features/extension-hud/README.md)

- Make the temporary HUD the primary Project control surface, centered on the
  active Project Thread and using the same typed operations as the side panel
  and New Tab.
- Inject only after a toolbar or hotkey invocation; tear down on close,
  Escape, or navigation. Do not add persistent host permission or ambient tab
  access.
- Validate usable keyboard, narrow-viewport, hostile-page/CSP, and manual
  unpacked-Chrome behavior.

## Gate — Runtime and Desktop maturity

After the trusted Chrome loop is useful, move the development Runtime into
consumer-grade Dunton Desktop onboarding and visible pairing/health state.

- Root attachment, containment, revisions, hashes, local search/previews,
  Project Knowledge Library/intake, Project-aware downloads, keychain
  references, and rebuildable caches.
- Establish the first limited Open Project Vault slice only after those root
  boundaries are trusted: declared managed Markdown/file Resources, local
  change detection, hashes/base revisions, direct low-risk file receipts, and
  explicit conflict/missing-file recovery. Do not call it full external typed
  editing or generic sync before the versioned DPPS Vault profile exists.
- A typed knowledge-command seam for local query, change-draft preparation,
  exact Runtime-receipted direct saves, and Review handoff. It remains
  Project-scoped and must not make the current page, Profile, or all shared
  knowledge ambient context.
- Durable recovery, capability policies, schema migration, and policy/audit
  records that work across both hosts.
- Explicit support for local models and later provider connections; no provider
  becomes a canonical Project store.

## Gate — Sweep, the first structured Run kind

The first structured Run kind is
[Sweep — cited research synthesis](../features/sweep-wedge/README.md), invoked
from a Project Thread, as defined by the
[approved v2 design](../specs/2026-08-13-sweep-wedge-v2-design.md).
It includes only the minimal general Run lifecycle that Sweep needs; do not
build a generic Codex/Git-worktree platform first.

- A person selects already-captured Resources, sees the exact provider/model,
  payload, budget, and egress scope, then grants a time-bounded Run.
- The Runtime owns the durable lifecycle, cancellation, recovery, and audit.
- The Run returns a cited draft and a reviewable local Change Set. A person,
  never a provider, confirms the local Project write.
- A model-backed **Ask** creates or resumes a visible Project Thread under
  ADR-0024's tiers: typing alone may start a Tier-0 local answer over the
  selected context, while Sweep and every other action follow this same
  selected-context, Grant, citation, and Change Set lifecycle.
- Start with the v2 local-model-first policy; stronger providers are explicit
  re-runs, not ambient access. Notion, cloud mirroring, autonomous web fetch,
  and provider-project synchronization remain out of scope.

## Gate — Read-only Site Lenses

Only after Sweep proves the selected-source, citation, egress, and review
loop, add a first-party-only visual and navigational layer for supported public
pages. A Lens is a host-local View capability—not a Project, named browsing
space, origin-to-space rule, Run, or Craft—and it never becomes ambient page
understanding.

- Add a Runtime-authorized `browser.read_visible` operation for one exact,
  active document, with origin, route sensitivity, duration, and audit receipt.
- Produce an ephemeral, source-anchored `LensPageProjection` tagged as
  untrusted web content. It is discarded on navigation or close unless a
  person explicitly captures material into a Project.
- Start with a reversible, local **Read with Dunton** / **Return to original**
  flow. No background scanning, persistent site adaptation, page-to-model
  transfer, adapter network access, account action, or Project write occurs
  merely because a Lens opens.
- Establish the [Site Lens foundation](../features/site-lens-foundation/README.md):
  a first-party Lens registry, sensitive-route classifier, approved
  renderer-module allow-list, extractor/fixture versions, and visual-regression
  coverage. The registry never loads remote executable code or arbitrary CSS.
- Ship the [Wikipedia Reading Lens](../features/wikipedia-reading-lens/README.md)
  first for public article routes, then the
  [Hacker News Discussion Lens](../features/hacker-news-discussion-lens/README.md)
  for public story and comment routes.
  Both prove visual and navigational quality before any AI summary feature.
- Treat **YouTube** as a later temporal/media Lens after BrowserHost layout
  proof and caption/licensing review. Treat **X** as later still, beginning on
  public read-only routes only after sensitive-surface, reliability, and legal
  review; DMs, drafts, composer, settings, and account/admin routes remain out
  of scope.

An optional CSS-only visual experiment may be explored after the root cluster
as design research, but it does not change the delivery queue, establish the Lens
contract, or widen the Chrome MVP's permissions.

## Gate — Interoperability and additional executors

- Add one adapter or binding at a time behind the established Run Grant,
  context-picker, review, receipt, and egress contracts.
- Herdr is not yet an adapter delivery item. RFC-0002 permits only its
  non-product D5-B compatibility/threat-model spike: at most five working days
  / 40 person-hours, with no product code, persistent adapter state,
  user-facing surface, or queue entry. It must end with written evidence to
  proceed to a later charter, remain parked, or abandon; even positive evidence
  does not authorize an attachment. Any later attachment is person-selected,
  device-local, and read-only—not a terminal controller, raw-output import, or
  external-session-to-Run path.
- Build optional per-Project Destination Bindings only after local ownership
  and review are routine: lossless DPPS export first, then explicit import or
  outbound projection with an adapter capability/fidelity plan, deterministic
  mapping, per-item receipt, drift/recovery, and separate external-write
  approval. Do not claim Notion or another generic document destination is a
  bidirectional sync peer.
- Define and validate the later DPPS Open Vault profile before promising
  Obsidian-style round trip for typed Memory/Decision/Task documents: formal
  layout/frontmatter and field ownership, file/record mapping, receipts and
  conflict semantics, migration, examples, validator, and conformance.
- Consider Codex, Claude, OpenCode, MCP, ACP, and provider-specific projections
  as replaceable adapters rather than new sources of truth.
- Do not add VS Code or Agent Host Protocol work as an unreviewed exception to
  that adapter rule. It is not in the feature queue; it remains parked until
  the bounded research and objective protocol-stability gate in
  [ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md) is met.

## Gate — Prove the BrowserHost before Chromium investment

- Prove a typed `BrowserHost` contract with a limited, disposable browser-first
  shell before a large Chromium fork or distribution pipeline.
- Exercise ordinary browser quality: tabs, omnibox, navigation/pop-ups,
  downloads, history, permissions, multiple Profiles, and extension
  compatibility assumptions.
- Then add named browsing spaces, origin-to-space rules, identity-stable
  Windows/splits, safe route planning, Project-aware history, and Working
  Sets. Prove that Profiles isolate storage while spaces organize routing; a
  Project must never silently become a browser Profile or storage partition.

## Gate — Browser Runs and bounded automation

- Add isolated browser contexts before any agent action in a human Profile.
- Broker navigation, form fill, submit, download, and upload through explicit,
  revocable, time-bounded tab or group leases; never expose cookies, profile
  storage, raw credentials, or DevTools.
- Add synthesis delta, countercase, source-health, decision revisit, Project
  Brief/Report/Deck flows, Shares, and Outposts only after Change Sets and
  receipts are stable.

## Gate — Collaboration and remote execution

- Encrypted multi-device sync, shared Project entities, team policy, remote
  executors, mobile review, and enterprise audit/retention.
- Governed Organization and Team Knowledge Domains: identity/membership
  entitlement outside Project packages; explicit read-only Knowledge Links from
  Projects; immutable, source-backed Knowledge Publications; pin/follow,
  withdrawal, provenance, audience/classification, and review receipts.
- A Project release may automatically prepare a publication candidate and
  distribute an already approved version, but semantic promotion, audience
  expansion, policy changes, and model egress remain visible decisions.
- Add Domain-level export/projection only after publication, entitlement, and
  audit rules exist. A curator may deliver eligible immutable publication
  versions through a Destination Binding; a person's read entitlement never
  grants the right to mirror an Organization/Team library externally.
- Treat sync and collaboration as a format-and-conflict problem, not a cloud
  backup shortcut.

## Long horizon — Forgehouse and Crafts

Only after portable ownership, grants, audit/review, migrations, and
Project-composition semantics are routine:

- Forgehouse catalog and declarative Craft authoring;
- direct Project Craft use and conditional Profile adapter grants;
- Craft revision rollout, rollback, import review, and data disposal;
- bounded Author Runs that can propose but never self-install Crafts.

## Proof gates before browser investment

These gates govern branded Browser product integration and distribution. They
do not block queue-order 1's
[upstream baseline](../features/helium-upstream-baseline/README.md), which is a
bounded feasibility and release-engineering proof with no Dunton product patch
or user-facing binary.

### A. Extension product proof

- Repeated Project creation, capture, re-entry, and Working Set restoration.
- An observed reduction in manual organization.
- Clear demand for routing, identity, tab-lifecycle, or native-split behavior
  Chrome cannot safely provide.
- Trust in the Runtime’s local-file integration and pairing experience.

### B. Privileged capability proof

- Reviewed Runs are useful and people understand their context, proposed
  changes, grants, and audit trail.
- Egress policy proves that a readable local file cannot become provider/model
  context without separate consent.
- External writes use prepare → review → execute → receipt.
- Browser lease UX makes Profile, target, duration, and revocation unmistakable.

### C. BrowserHost contract proof

- Host state, commands, and events are typed without leaking browser-core
  objects.
- Browser core and Runtime independently validate policy.
- Ambiguous multi-Profile routing asks or uses Glance/Scratch; it never silently
  switches identity.
- A prototype demonstrates normal browsing quality before a fork is funded.

### D. Business and operational proof

- People will set a beta as their default browser.
- Dunton can fund and operate Chromium security updates, release engineering,
  code signing, updater reliability, and support.
- Chrome-extension migration/import does not create an unacceptable adoption
  reset.

## Deliberate non-sequence

Do not start a branded Chromium distribution, generic agent platform, persistent
browser automation, consumer two-way provider sync, or a new canonical cloud
store before the earlier slices and proof gates have earned them. The upstream
baseline is the deliberate exception: it tests whether that future investment
is viable without beginning it.
