---
work_item: project-continuity-loop
app: dunton
lane: full
status: in-progress
phase: L4.authorize
next: L4.ship
blocked-by: issue 07 (ready-for-human) — pre-ship acceptance HOLD + founder-uat both require manual QA evidence under qa/, which does not exist
pending_source_commits:
  - 1ac0855f91  # 01-remove-tabgroups-permission (US-14)
  - 17e6a1fd6e  # 02-atomic-resource-writes (US-08)
  - f4c312d74d  # 03-shared-url-policy (US-01/02/03)
  - 593d805786  # 04-project-scoped-identity-dedupe (US-04/05/06/07)
  - 02662e5071  # 05-session-scoped-bindings-reset (US-11)
  - c088235cae  # 06-working-set-selective-restore (US-12)
  - 96edc64dfe  # 08-durability-invariant-repairs (Q15/Q16/Q17)
created: 2026-08-15T06:36:32Z
updated: 2026-08-24T10:35:00Z
---

# project-continuity-loop — STATE

## Lifecycle status

L1.specify approved by the founder 2026-08-20 (re-invoking `/work` is the
approval signal). L2.to-prd complete the same day: `PRD.md` derives 14 user
stories from the charter's 5 acceptance criteria and architecture.md §8's 7
implementation deltas. L2.backlog derived 7 issues in 6 waves.

## Selected wave (L3.pick-issue, 2026-08-21)

**Waves 1-4 CLOSED — five of seven issues committed.** 01 (`1ac0855f91`),
02 (`17e6a1fd6e`), 03 (`f4c312d74d`), 04 (`593d805786`), 05 (`02662e5071`), each
with its record in `issues/closed/`. Every wave found a real blocking defect that
its plan and the static gate had both passed.

**Wave 5 - `06-working-set-selective-restore`, solo.** `ready-for-agent`,
`depends-on: []`. Solo per `execution-order.md` (shares `sidepanel.js` with
issues 03 and 04, and the `apps/extension` scope with 05).

**This is the last agent-selectable issue.** Issue 07 is `ready-for-human`
whole-loop QA, so wave 5's commit takes the backlog to agent-complete.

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

L3.plan for `06-working-set-selective-restore` (fable, `writing-plans`), then the
blocking `plan-review` gate, then L3.execute.

**`open-questions.md` Q4 bears directly on this issue** and is still open: the
charter's criterion is that restore opens *only* the Working Set the person
selected, but tab reuse makes that hard to assert, because the resulting window
contains tabs the restore did not open. The plan must either resolve Q4 from the
architecture or escalate it - it cannot be left implicit, since it determines
what the acceptance test can even claim.

Four waves of lessons, each having produced a blocking defect that a plan and a
static gate both passed: declare every file a verification-driven fix could need
(waves 2 and 4 both widened claims mid-verification, `sidepanel.css` twice);
force a failing-then-passing test for every error path (waves 1, 3, and 4 - wave
4's listener could have been deleted with the suite still green); and reason
about what pre-existing state the change meets, not just whether the new code is
right.

Q9, Q10, and Q11 remain open and non-blocking.
