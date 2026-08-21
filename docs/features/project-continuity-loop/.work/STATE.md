---
work_item: project-continuity-loop
app: dunton
lane: full
status: in-progress
phase: L3.commit
next: auto:L3.pick-issue
blocked-by: ~
created: 2026-08-15T06:36:32Z
updated: 2026-08-21T07:45:00Z
---

# project-continuity-loop — STATE

## Lifecycle status

L1.specify approved by the founder 2026-08-20 (re-invoking `/work` is the
approval signal). L2.to-prd complete the same day: `PRD.md` derives 14 user
stories from the charter's 5 acceptance criteria and architecture.md §8's 7
implementation deltas. L2.backlog derived 7 issues in 6 waves.

## Selected wave (L3.pick-issue, 2026-08-20)

**Wave 1 — SERIALIZED 01 → 02** (was parallel; changed by the `plan-review`
gate). `01-remove-tabgroups-permission` then `02-atomic-resource-writes`. Both
open, `status: ready-for-agent`, `depends-on: []`. Their `write_paths` are
disjoint (extension manifest + `scripts/check.mjs` vs project-store), but both
plans declare `exclusive_resources: [dunton-static-checks-gate]` because each
deliberately holds the shared `npm run check` / `npm test` gate red during its
own red-green steps. Maintenance route not taken — two issues, all seven declare
`delivery: feature`.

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
- `.work/plans/2026-08-20-01-remove-tabgroups-permission.md` and
  `.work/plans/2026-08-20-02-atomic-resource-writes.md` — L3.plan deliverables,
  `plan-review` PASS. Plan 02 additionally reworked for the Q7 fsync decision
  and re-gated: PASS, coverage `inline-fallback` (Codex timed out twice).
- `issues/` — 7 records + `execution-order.md` (6 waves). 01 (US-14) · 02
  (US-08) · 03 (US-01/02/03) · 04 (US-04/05/06/07) · 05 (US-11) · 06 (US-12) ·
  07 QA evidence, `ready-for-human`.
- `PRD.md` — L2.to-prd deliverable, 14 `## US-NN —` stories with per-story
  acceptance and `verification:` mode (unit · runtime-boundary · qa-manual).
  US-08 (atomic write / no partial Project write) and US-14 (remove unused
  `tabGroups`) are standalone strictly-better changes.
- `decisions.md` — 3 founder decisions recorded (queue order, entry phase,
  conform-to-platform-architecture)
- Platform contracts conformed to: `apps/dunton/docs/architecture/`
  01-domain-model, 03-local-runtime, 05-permissions-security-and-egress;
  `apps/dunton/docs/product/08-dunton-for-chrome-mvp.md`
- Both feature artifacts staged by pathspec; nothing committed.

## Next action

L3.commit for wave 1. Two focused commits, one per issue, each by pathspec only
(the tree is shared with sibling agents — never `git add -A`), each moving its
issue record from `issues/` to `issues/closed/` in the same commit, each with
`git -c commit.gpgsign=false`. Leases `pcl-01-paths-hold` and
`pcl-02-atomic-writes` release after their focused commits; the `git-index`
mutex is held only for the duration.

Then `auto:` resolves to L3.pick-issue — issues 03, 04, 05, 06 remain
`ready-for-agent`, so the L3 loop continues into wave 2 without stopping.
Issue 07 is `ready-for-human` (whole-loop manual QA) and is not agent-selectable.

Wave 1 verification is complete and green: static-checks PASS, review PASS
(round 2, after one blocking finding was found and reworked), and all three
L3.verify legs pass.
