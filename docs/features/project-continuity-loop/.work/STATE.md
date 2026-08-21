---
work_item: project-continuity-loop
app: dunton
lane: full
status: in-progress
phase: L3.commit
next: auto:L3.pick-issue
blocked-by: ~
pending_source_commits:
  - 1ac0855f91  # 01-remove-tabgroups-permission (US-14)
  - 17e6a1fd6e  # 02-atomic-resource-writes (US-08)
created: 2026-08-15T06:36:32Z
updated: 2026-08-21T11:05:00Z
---

# project-continuity-loop — STATE

## Lifecycle status

L1.specify approved by the founder 2026-08-20 (re-invoking `/work` is the
approval signal). L2.to-prd complete the same day: `PRD.md` derives 14 user
stories from the charter's 5 acceptance criteria and architecture.md §8's 7
implementation deltas. L2.backlog derived 7 issues in 6 waves.

## Selected wave (L3.pick-issue, 2026-08-21)

**Wave 1 CLOSED** — `01-remove-tabgroups-permission` (`1ac0855f91`) and
`02-atomic-resource-writes` (`17e6a1fd6e`) are committed, their records moved to
`issues/closed/`, and their leases released. Review found and closed one blocking
defect (post-commit fsync failure surfacing as a capture failure); all three
L3.verify legs are green.

**Wave 2 — `03-shared-url-policy`, solo.** Selected deterministically:
`ready-for-agent`, `depends-on: []`. Solo by construction per
`execution-order.md` — it shares `packages/project-store` with issue 02 and
`apps/extension` with issue 01, and additionally touches `packages/protocol` and
its vendored extension copy, so no other open issue can run beside it.

Remaining after this: 04 (`depends-on: [02, 03]`), then 05, then 06 — each a
solo wave for claim overlap — then 07, `ready-for-human` whole-loop QA.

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

L3.commit for wave 2. Two commits by pathspec only (the tree is shared with the
concurrent `helium-upstream-baseline` runner): the eight issue-03 source files
plus the issue record moved to `issues/closed/`, then the harness records.
Leases `pcl-03-url-policy` and `pcl-03-css-extension` release afterwards.

Then `auto:` resolves to L3.pick-issue — issues 04, 05, 06 remain
`ready-for-agent`. Wave 3 is issue 04 (`depends-on: [02, 03]`, both now closed).

**Before issue 04 plans**: `open-questions.md` Q8 should close. Issue 03 strips
URL userinfo before identity computation, but architecture §2/§5 never document
it, so the implementation is ahead of the written contract — and issue 04's
dedupe is exactly what builds on that identity rule.

Two follow-ups recorded in wave 2, deliberately not fixed there: title/excerpt
caps are enforced only by the protocol's `normalizeCapturedSource`, not the
store's `normalizeCaptureSource` (defense-in-depth gap, unreachable today
because `captureResources` has one caller that always runs
`assertRuntimeRequest` first); and those two near-identical function names have
now confused two separate reviewers.
