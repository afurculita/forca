---
title: Dunton — Project continuity loop — decisions
type: decisions
app: dunton
feature: project-continuity-loop
---

# Decisions — project continuity loop

Append-only. One entry per founder decision, with the evidence it was made on
and a worklog cross-reference.

## 2026-08-15 — Start this item ahead of the rest of the Phase 1 queue

**Decision**: Make `project-continuity-loop` the active dunton work item.

**Reason**: `/work dunton` found the only enrolled active item (`sweep-wedge`)
`status: blocked` behind three unenrolled Phase 1 charters. The feature index
states the tie-break rule directly — "Start from the first unmet dependency" —
and orders this item 1.

**Evidence basis**: `apps/dunton/docs/features/README.md` (delivery queue,
orders 1–7); `apps/dunton/.agents/harness.md` ("Do not resume `sweep-wedge`
until its named prerequisites are complete"); this charter's
`depends_on: []`.

**Worklog**: `.work/worklog.md` → `2026-08-15T06:36:32Z — Started`

## 2026-08-15 — Enter at L1.specify, not L2.to-prd

**Decision**: Enter the phase machine at `L1.specify` and produce
`architecture.md` before any PRD or issue derivation.

**Reason**: The harness `done_artifact` for `L1.specify` is
`README.md` + `architecture.md`; only the README exists. Independently, the
charter's "Verification and handoff" section requires two rules to be settled
in an architecture or decisions artifact **before implementation** — the
canonical URL / deduplication rule, and the precise window-versus-tab-group
binding behavior. Deferring those to L2 would decide them implicitly inside
issue derivation rather than in a reviewable artifact.

**Evidence basis**: `.agents/harness.md` `## Phases` → `L1.specify` row;
`README.md` lines 61–68.

**Worklog**: `.work/worklog.md` → `2026-08-15T06:36:32Z — Started`

## 2026-08-15 — The feature architecture conforms to the platform architecture

**Decision**: `architecture.md` is derived against the existing platform
architecture set in `apps/dunton/docs/architecture/` (00–11), not authored in
isolation from the charter alone. Any place the feature appears to require a
departure from a platform contract is surfaced as a founder question, never
silently forked.

**Reason**: Founder direction given mid-dispatch. Dunton's authority boundary
(Dunton for Chrome → local Runtime → portable Project) is defined at the
platform layer; a feature-local architecture that restates it risks drift
between the two.

**Evidence basis**: Founder instruction, 2026-08-15; `apps/dunton/.agents/harness.md`
("Preserve the Dunton for Chrome → local Runtime → portable Project authority
boundary").

**Worklog**: `.work/worklog.md` → `2026-08-15T06:36:32Z — Started`

## 2026-08-20 — Q7: add `fsync` to both store atomic-write helpers

**Decision**: `writeNdjsonAtomic` **and** `writeJsonAtomic` both gain `fsync` —
the temp file descriptor before `rename`, and the containing directory after.
Deferral (the plan's original position) was rejected.

**Reason**: without it, temp+rename is process-crash atomic but not power-loss
durable — the rename can persist before the data blocks, leaving an **empty**
canonical `resources.ndjson`. The `plan-review` gate established that this is a
*larger* blast radius than the torn-tail append it replaces: a torn tail leaves
recoverable data, an empty file loses the Project's whole captured resource
list. Both helpers change together so two interchangeable-looking siblings do
not diverge in durability guarantees.

**Cost accepted**: a real write-latency hit per capture (fsync waits on physical
media), and issue 02's claim widens to `writeJsonAtomic` and its existing
callers — which requires a fresh `plan-review` pass over the new scope.

**Evidence basis**: `plan-review` gate finding 2 (2026-08-20, adversarial
challenge mode, inline repo-verified — external Codex pass timed out);
architecture.md §6 durable write contract and §8.3 threat model, which name a
mid-write process crash rather than power loss; existing prior art in
`packages/project-store/src/portable-project-store.js` (`writeJsonAtomic`,
`writeNdjsonAtomic` at :453).

**Worklog**: `.work/worklog.md` → `2026-08-20T21:20:00Z` (gate) and the
Q7-relay entry that follows it.

## 2026-08-21 — Credentials in a captured URL: strip, do not reject

**Decision**: a URL carrying a userinfo component (`https://user:pass@host/path`)
is captured normally, with the userinfo removed. It rejects neither the source
nor the batch. The plan's proposed `url_credentials` rejection reason is dropped.

**Reason**: the founder chose keeping the user's work over the strictest secrets
posture. Rejecting the whole batch — which the all-or-nothing step-1 rule from
issue 02 would have forced — means one stale credentialed tab among eight
silently costs the person all eight, with no dedupe or retry path until issue 04.
Stripping keeps the secret off disk while preserving the capture.

**Cost accepted, raised before the decision and reaffirmed**: this is a *lossy
rewrite of the identity field*. Architecture §2 makes the URL the identity rule
and issue 04 builds dedupe on it, so the same page captured with and without
credentials must converge on one identity — the rework therefore pins stripping
**before** any identity or hash computation, and adds a test asserting the two
identities match. It also sits against this plan's own §2-cited rule that query
strings are kept byte-for-byte: userinfo removal is now the **single** permitted
URL mutation in issue 03, explicitly not a general licence to normalize URLs.

**Follow-up required (not this feature's to make)**: architecture §2/§5 are
silent on credentials, so the plan is now ahead of the architecture. §2/§5 need
an amendment documenting userinfo stripping as a capture-time normalization.
Recorded in `open-questions.md`; a plan may not edit `architecture.md`.

**Evidence basis**: `plan-review` gate round 1 (2026-08-21), the single blocking
finding, coverage `codex` — the external pass landed this time and independently
concurred that the rule "needs human product decision". The gate established
that no code checks credentials today, that architecture §5 never mentions them,
and that the plan's own cited precedent (`service-worker.js:155`) describes
silently dropping only the `canonicalUrl` field — i.e. the plan's P4 was
*stronger* than the behaviour it claimed to extend.

**Worklog**: `.work/worklog.md` → `2026-08-21T08:20:00Z`
