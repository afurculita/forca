# Status

**Date:** 2026-08-15

**Stage:** Browser/extension MVP scaffold; companion installation and pairing
architecture documented; per-browser UI validation ongoing
**DPPS:** v0.1.0-draft

## Accepted direction

- Chromium browser base.
- One platform with two surfaces: Dunton Browser and Dunton for Chrome.
- Arc-like instant workspace switching, generalized into durable Projects.
- Local files and web resources are first-class peers.
- Dunton owns canonical Project state.
- Portable folder/package format.
- Native Runtime for files, Git, local models, background work, and agent runtimes.
- Resident Project Steward plus isolated Worker Runs.
- Provider integrations through MCP, ACP, native SDKs/protocols, or explicit projections.
- Shared Project UI separated from browser-core authority through typed
  BrowserHost and Runtime contracts.
- Dunton for Chrome MVP scaffold: MV3 side panel/New Tab, explicit capture,
  Working Set restore, local portable Project store, and Native Messaging
  Runtime. The development installer discovers recognized browsers and writes
  only exact-origin registrations; consumer release will package that logic in
  Dunton Desktop and retain browser-approved extension installation.
- Later Site Lenses are first-party, explicit, source-anchored host-local
  presentation adapters. They begin after Sweep and do not create ambient page
  access, durable Project state, or model egress.

## Surface map

Every current doc in `product/`, `architecture/`, and `roadmap/` (plus
`DUNTON.md` and each `sitemap/*/README.md`) carries a `surface:` frontmatter
tag (founder decision, 2026-08-13 — tags instead of splitting the active
corpus into per-surface trees). Archived wedge material retains its tag for
provenance:

| Tag | Meaning | Docs |
| --- | --- | --- |
| `platform` | Shared by both surfaces (ADR-0002) | DUNTON.md, product/00–07 and 10, architecture/00–11, roadmap/00–02 |
| `extension` | Dunton for Chrome only | product/08, sitemap/extension/ |
| `browser` | Dunton Browser only | product/09 (Profile Bindings, Browser Contexts, safe link routing, and Glance), sitemap/browser/, features/glance/ |
| `historical-wedge` | Superseded research-copilot era; raw material, not plan | [archive/research-copilot/](archive/research-copilot/) |

`sitemap/` is the one deliberate per-surface tree (founder decision,
2026-08-15). A sitemap page *is* a screen in exactly one host, and the two
surfaces need structurally different state contracts: the extension contract
begins at an explicit user action, while the browser contract must resolve a
RoutePlan **before** navigation and record which of browser core and Runtime
validated each step. Tagging alone cannot keep two contradictory contracts
apart in one folder. The shared corpus stays tagged, not split.

Untagged folders: `decisions/` (ADRs are platform-scoped; ADR-0011 leans
extension), `specs/dpps-v0.1/` (platform), `features/` (per-work-item, each
charter states its own scope), `research/` (historical inputs). The wedge→
platform feature re-derivation is tracked as the
[`wedge-rederivation`](features/wedge-rederivation/README.md) work item.

## Docs vs code ledger

Where each documented component actually stands on disk. Statuses:
**implemented+tested** (src + passing test suite), **implemented** (src, no
tests), **drafted** (types/contracts only), **stub** (README placeholder),
**spec only** (no code).

| Component | Spec anchor | Status |
| --- | --- | --- |
| Dunton for Chrome MVP (side panel, New Tab, capture, Working Set) | [product/08](product/08-dunton-for-chrome-mvp.md) | implemented — `apps/extension/`, no build step; `tabGroups` permission declared but unused |
| Native Messaging Runtime host | [architecture/03](architecture/03-local-runtime.md) | implemented — `apps/runtime/bin/dunton-runtime-host.mjs` (JavaScript; Rust preference unresolved, see open decisions) |
| Runtime protocol (7 request types) | [architecture/03](architecture/03-local-runtime.md) | implemented+tested — `packages/protocol/` |
| Portable Project store (DPPS-compatible, `~/.dunton/`) | ADR-0005 | implemented+tested — `packages/project-store/` |
| Dev installer + browser discovery (exact origins) | ADR-0011 | implemented+tested — `packages/installer/` (CLI dev form; Dunton Desktop not started) |
| Runtime service | ADR-0007 | implemented+tested — `packages/runtime-core/`; capability broker, consent, audit, and egress policy **not started** |
| Workshop tracker (internal technical spike) | ADR-0013, [architecture/08](architecture/08-workshop.md) | implemented+tested — local deterministic tracker draft, explicit install/disable, portable Task records, and typed Runtime protocol. It is **not** an early Forgehouse product commitment; bounded Author Runs, generic module blocks, connector policy, and scheduling are **not started**. |
| Forgehouse Craft catalog + Project use | ADR-0014, [architecture/08](architecture/08-workshop.md) | specified, very late — one Craft may be added independently to multiple Projects; conditional Profile adapter grants, catalog, rollout, and rollback come only after core Project, Run, capability, audit, portable-format, and composition systems mature. |
| Typed work products and context layers | [product/10](product/10-outcome-led-project-home.md), [architecture/10](architecture/10-context-and-capability-layers.md) | specified — Project Brief/Report/Deck Artifact roles, Connections → Bindings → Run Grants, source-backed Project Memory, Quick actions, and declarative Skills are **not started**. |
| Project Shares, Outposts, and Change Sets | ADR-0015, [architecture/09](architecture/09-project-composition.md) | proposed — snapshot sharing, derived Scratch Projects, generalized review/merge receipts, and DPPS format evolution are **not started**. |
| BrowserHost / Runtime typed contracts | ADR-0010, ADR-0012, [architecture/07](architecture/07-browser-first-platform.md) | drafted — `packages/browser-contracts/src/index.ts` (types only; its Browser Context shape predates ADR-0012 and needs revision) |
| Profile-bound Browser Contexts, safe link handoff, and Glance | [product/09](product/09-browser-contexts-and-routing.md), [Glance charter](features/glance/README.md), ADR-0012 | spec only |
| Shared Project UI | [architecture/07](architecture/07-browser-first-platform.md) | stub — `packages/ui/` README only |
| Site Lenses (first-party reader and discussion adapters) | ADR-0016, [architecture/11](architecture/11-site-lenses.md) | specified, gated — no code; begins only after Sweep and uses an explicit, read-only host-local projection rather than ambient page access |
| Domain model package | [architecture/07](architecture/07-browser-first-platform.md) | stub — `packages/domain/` README only |
| Dunton Browser core | ADR-0001, [architecture/07](architecture/07-browser-first-platform.md) | spec only — `apps/browser/` is an architecture-boundary README |
| Agent Gateway + adapters (Codex, Claude SDK, OpenCode, ACP, …) | ADR-0008, [architecture/04](architecture/04-agent-gateway.md) | spec only |
| Capability verbs, consent, audit, egress control | ADR-0007, [architecture/05](architecture/05-permissions-security-and-egress.md) | spec only |
| Steward + isolated Worker Runs | ADR-0006 | spec only |
| Events, sync, and branching | [architecture/06](architecture/06-events-sync-and-branching.md) | spec only |
| DPPS v0.1 | ADR-0005, ADR-0009 | draft spec + schemas/examples/validator — `specs/dpps-v0.1/` (validator is not a secure importer; see its KNOWN_LIMITATIONS) |
| Dunton Desktop (consumer installer/pairing) | ADR-0011 | spec only |

## Open decisions

- Dunton trademark clearance and filing strategy.
- Exact Chromium integration path for the earliest browser shell.
- Local Runtime language and process topology; Rust is preferred but not finalized.
- Sync architecture and collaboration conflict semantics.
- First commercial authentication model for Codex and Claude integrations.
- Whether the first extension maps a Project primarily to a tab group, a window, or a hybrid.
- Scope of browser history captured into Projects by default.
- Default privacy and cloud-egress posture for local indexes.
- Whether DPPS should use JSON Schema alone or add a normative TypeScript/Rust model package.
- Exact browser-host prototyping path before a Chromium distribution: Electron
  is acceptable only as a replaceable host spike, not as the extension-compatible
  default-browser foundation.
