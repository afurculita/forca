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
  - f4c312d74d  # 03-shared-url-policy (US-01/02/03)
created: 2026-08-15T06:36:32Z
updated: 2026-08-21T15:00:00Z
---

# project-continuity-loop — STATE

## Lifecycle status

L1.specify approved by the founder 2026-08-20 (re-invoking `/work` is the
approval signal). L2.to-prd complete the same day: `PRD.md` derives 14 user
stories from the charter's 5 acceptance criteria and architecture.md §8's 7
implementation deltas. L2.backlog derived 7 issues in 6 waves.

## Selected wave (L3.pick-issue, 2026-08-21)

**Waves 1 and 2 CLOSED.** Issues 01 (`1ac0855f91`), 02 (`17e6a1fd6e`), and 03
(`f4c312d74d`) are committed with their records in `issues/closed/`. Each wave
found and fixed a blocking defect before commit: wave 1 a post-commit fsync
failure surfacing as a capture failure, wave 2 a credential leak into the
capture notice plus a rendered layout overflow it introduced.

**Wave 3 — `04-project-scoped-identity-dedupe`, solo.** `ready-for-agent`;
`depends-on: [02, 03]` satisfied — both records are in `issues/closed/`.
Solo per `execution-order.md` (shares protocol + project-store with issue 03).

Remaining after this: 05, then 06 — each solo for claim overlap — then 07,
`ready-for-human` whole-loop QA.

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

L3.commit for wave 3. Two commits by pathspec only (the tree is shared — a
sibling runner landed `7bb008fd65` on top of wave 2): the seven issue-04 source
files plus the issue record moved to `issues/closed/`, then the harness records.
Lease `pcl-04-identity-dedupe` releases afterwards.

Then `auto:` resolves to L3.pick-issue — issues 05 and 06 remain
`ready-for-agent`, each a solo wave for claim overlap. Wave 4 is issue 05
(`session-scoped-bindings-reset`), which is the first to touch
`views.reset_bindings` — architecture §9 row 2 makes `npm run selftest:runtime`
a required gate for it, unlike waves 1–3 where it was run defensively.

Carried to issue 07 (`ready-for-human` QA): US-02 and part of US-03 are
`qa-manual` and still unevidenced by design; and `projectSize`/`threshold` need
an end-to-end confirmation, since they are computed store-side and reach the
extension only through an unnamed spread.
