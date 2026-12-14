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

## 2026-08-21 — Q1: per-Project resource cap is a soft warning, never a rejection

**Decision**: no capture is ever refused for Project size. Past a threshold the
capture result carries a warning that the sidepanel surfaces. No hard cap, no
new rejection reason.

**Reason**: consistent with the founder's credentials decision earlier the same
day — never lose the person's work to a policy the product could handle more
gracefully. A hard cap would have meant picking a number with no usage data
(too low frustrates a real research session, too high never fires) and adding a
user-visible failure with no dedupe-and-retry path. A soft warning produces the
signal needed to decide whether a hard cap is ever warranted.

**Cost accepted**: it bounds nothing. The write-amplification concern stays
open — issue 02 made the resources NDJSON an atomic whole-file replace, so write
cost scales with total resource count and a very large Project makes each
capture progressively slower. The warning gives early notice of that, but does
not prevent it. It also adds a second thing the capture notice must render —
the surface that required a layout fix in wave 2 — so the plan must confirm the
notice handles the denser content.

**Counting basis (not a choice)**: distinct identity keys, never capture events.
This follows deductively from architecture §2's refresh-in-place rule and holds
regardless of cap value or behaviour — the `plan-review` gate verified that no
task branches on a cap.

**Evidence basis**: `plan-review` gate round 1 (2026-08-21, coverage `codex`),
which confirmed Q1 genuinely non-blocking; `open-questions.md:16,26-28`, which
recorded Q1 and Q2 as interacting only through the counting basis;
`architecture.md:70-84`, which settles Q2 (refresh-in-place, with snapshot
versioning as the recorded rejected alternative).

**Worklog**: `.work/worklog.md` → `2026-08-21T12:10:00Z`

## 2026-08-21 — Pre-existing duplicate Resources heal on write, with a merge event

**Decision**: when a refresh targets an identity key that already has several rows
in `resources.ndjson`, collapse them to one. The **oldest** row's `resource_id`
and `created_at` survive. A `resource.merged` event records the dropped ids.

**Reason**: waves 1 and 2 shipped with no dedupe — the committed step 3 is an
unconditional `[...existing, ...records]` — so capturing the same page in two
batches already produces two rows on an ordinary path, no hand-editing needed.
Issue 04's merge as written refreshed only the last-indexed duplicate, orphaning
the earlier ones with stale content forever, while its own inline comment claimed
older records "dedupe correctly without a migration". Leaving that would have
shipped a known violation of architecture §2's one-identity-one-Resource
invariant and trusted a later issue to repair it.

Oldest-survives is not an invention: `refreshResourceRecord`
(`portable-project-store.js:832-840`) already keeps the existing row's
`resource_id`/`created_at` on every 1:1 refresh. The new code's last-indexed-wins
was the opposite of the codebase's only convention.

**Cost accepted**: the events log is append-only with no rewriter, so
`entity_id` values in already-written events become permanently dangling.
`validate_dpps.py`'s semantic checks catch duplicate ids and unknown
`root_alias` refs but have **no dangling-reference check**, so nothing will ever
flag them. The `resource.merged` event makes the drop auditable — the log
explains its own dangling references — but does not undo it. This matters more
than it first appears because issue 06 in this same backlog implements Working
Sets, and `view.schema.json:37,46` already defines
`open_resources[].resource_id`.

**Scope held**: healing touches only identities actually being re-captured. It
is not a migration pass over the whole file.

**Evidence basis**: `L3.review` wave 3 (2026-08-21, coverage `codex`) — the
reviewer and the external Codex pass independently found the defect; a follow-up
fact-finding pass established that no currently-implemented record type
(task/view/workshop) holds a live `resource_id` foreign key, that
`writeResourcesSnapshot` is the sole writer of `resources.ndjson`, and that no
compaction or migration mechanism exists.

**Worklog**: `.work/worklog.md` → `2026-08-21T14:00:00Z`

## 2026-08-21 — Restore guards the Project identity across the fetch await (wave 5, issue 06)

**Decision.** `showRestorePicker` captures the bound `projectId` **before**
awaiting `projects.restore_working_set`, uses that captured value for both the
request and the `state.restore` stamp, and re-checks it after the await —
abandoning a stale result rather than displaying it. The confirm-time guard in
`openSelectedResources` is unchanged.

**Why this is recorded.** It is shipped behaviour with **no backing plan
checkbox**: the plan's Step 3 code block did not specify it, and it came out of
`L3.review`. Recording it here rather than leaving it as undocumented code.

**Why it is not a second owner of one hazard.** Wave 5's plan deliberately
deleted a redundant `loadBoundProject` mismatch-close so the confirm-time guard
would be the single reachable owner of the project-mismatch hazard. This guard
does not undo that: it fires only in the **pre-render** window (fetch in flight,
picker not yet shown), while the confirm guard fires only once the picker is
**already open**. They are temporally disjoint and cover different gaps.

**Honest severity.** Raised BLOCKING on a false premise — the reviewer and Codex
both believed `setBusy()` leaves the Project controls enabled during the fetch.
It does not; the exemption is overridden two lines later, so **the race is not
reachable through the UI today**. The fix was kept as defensive hardening: it is
gated on `setBusy`'s incidental disable logic never changing, and the dead
exemption beside the override reads like an abandoned attempt to allow
rebind-during-busy. If that is ever finished, this guard is the only thing
standing between it and a cross-Project restore. Pinned by scenario S9.
