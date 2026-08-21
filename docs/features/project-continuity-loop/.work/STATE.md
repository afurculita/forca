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
  - 593d805786  # 04-project-scoped-identity-dedupe (US-04/05/06/07)
created: 2026-08-15T06:36:32Z
updated: 2026-08-21T17:35:00Z
---

# project-continuity-loop — STATE

## Lifecycle status

L1.specify approved by the founder 2026-08-20 (re-invoking `/work` is the
approval signal). L2.to-prd complete the same day: `PRD.md` derives 14 user
stories from the charter's 5 acceptance criteria and architecture.md §8's 7
implementation deltas. L2.backlog derived 7 issues in 6 waves.

## Selected wave (L3.pick-issue, 2026-08-21)

**Waves 1-3 CLOSED.** Issues 01 (`1ac0855f91`), 02 (`17e6a1fd6e`), 03
(`f4c312d74d`), and 04 (`593d805786`) are committed with their records in
`issues/closed/`. Every wave found a real blocking defect that both the plan and
the static gate had passed: a post-commit fsync failure reported as a capture
failure; an OAuth token leaked into the capture notice plus the layout overflow
that fix introduced; and pre-existing duplicate Resources never collapsing.

**Wave 4 - `05-session-scoped-bindings-reset`, solo.** `ready-for-agent`,
`depends-on: []`. Solo per `execution-order.md` (shares protocol, the vendored
copy, and `service-worker.js` with issues 03 and 04).

Remaining after this: 06, then 07's `ready-for-human` whole-loop QA.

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

L3.commit for wave 4. Two commits by pathspec: the nine issue-05 source files
plus `sidepanel.css` from the widened claim and the issue record moved to
`issues/closed/`, then the harness records. Leases `pcl-05-bindings-reset` and
`pcl-05-css-extension` release afterwards.

Then wave 5 - `06-working-set-selective-restore`, the last agent-selectable
issue before 07's `ready-for-human` QA.

Open questions carried forward, none blocking: **Q9** (failed startup reset is
silent; the extension has zero `console.*` anywhere and no reachable logger, so
this is its universal convention rather than a local oversight), **Q10**
(`selftest.mjs` leaks timed-out waiters, unreachable today), **Q11**
(`writeJsonAtomic` orphans its `.tmp` on a pre-rename throw, pre-existing).
