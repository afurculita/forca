---
work_item: project-continuity-loop
app: dunton
lane: full
status: in-progress
phase: L2.to-prd
next: L2.backlog
blocked-by: ~
created: 2026-08-15T06:36:32Z
updated: 2026-08-15T06:46:12Z
---

# project-continuity-loop — STATE

## Lifecycle status

L1.specify complete 2026-08-15 — **awaiting founder spec approval** (the harness
stops here: the spec is the contract every downstream phase inherits).

Started as delivery-queue order 2, after the independently promoted Helium
upstream baseline in
[the Dunton feature index](../../README.md). `architecture.md` now resolves both
rules the charter deferred to it, derived against the platform contracts in
`apps/dunton/docs/architecture/` rather than in isolation (founder direction).
No founder questions were raised — both rules were determinable from the
platform contracts plus the existing scaffold, with citations inline.

This is not greenfield. Per `apps/dunton/docs/STATUS.md`, the underlying
components are already implemented and tested — extension MVP (`apps/extension/`),
Native Messaging Runtime host (`apps/runtime/`), Runtime protocol
(`packages/protocol/`), portable Project store (`packages/project-store/`).
`architecture.md` is written delta-only against that scaffold; § 8 lists 7
implementation deltas that seed the backlog.

Unblocks `sweep-wedge` (queue order 6) once this item's exit gate passes.

## Artifacts (latest)

- `architecture.md` — L1.specify deliverable, 281 lines / 10 sections.
  § 2 canonical-URL identity rule · § 3 window binding · § 4 Resource-vs-tab ·
  § 5 capture validation split + caps · § 6 durable write contract ·
  § 7 Runtime recovery · § 8 backlog seeds · § 9 verification map ·
  § 10 platform conformance
- `README.md` — charter; surgically edited (acceptance-criterion enforcement
  layers + resolution pointer). Protections unchanged.
- `decisions.md` — 3 founder decisions recorded (queue order, entry phase,
  conform-to-platform-architecture)
- Platform contracts conformed to: `apps/dunton/docs/architecture/`
  01-domain-model, 03-local-runtime, 05-permissions-security-and-egress;
  `apps/dunton/docs/product/08-dunton-for-chrome-mvp.md`
- Both feature artifacts staged by pathspec; nothing committed.

## Next action

Founder reads `architecture.md` (and the README delta). Re-invoke `/work` to
approve and run L2.to-prd → L2.backlog, which will derive the PRD and issue
tree from the charter's 5 acceptance criteria and § 8's 7 deltas.

Open item carried forward, not blocking: single-writer-per-data-directory
(§ 6) is deferred to `architecture/06-events-sync-and-branching.md`;
window-versus-tab-group remains an open **platform** decision beyond this
feature's scope.
