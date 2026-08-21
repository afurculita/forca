---
work_item: project-continuity-loop
app: dunton
---

# project-continuity-loop — Worklog

Append-only log of phase transitions, decisions, blockers. Newest at the bottom.

## 2026-08-15T06:36:32Z — Started

- Enrolled into the `/work` harness at lane `full`, entry phase `L1.specify`.
- **Why now**: `/work dunton` resolved `sweep-wedge` as the only active item and
  found it `status: blocked` behind three named Phase 1 prerequisites. The
  feature index rule ("start from the first unmet dependency") resolves that
  deterministically to queue order 1 — this item.
- **Founder decisions** (relayed via `AskUserQuestion`, recorded in
  `decisions.md`): start `project-continuity-loop`; enter at `L1.specify`.
- **Entry-phase evidence**: `L1.specify` `done_artifact` is
  `README.md` + `architecture.md`. README exists (charter, 2026-08-14);
  `architecture.md` does not. The charter's "Verification and handoff" section
  independently requires the canonical-URL/dedup rule and the
  window-vs-tab-group binding to be resolved in an architecture or decisions
  artifact before implementation.
- **Founder direction (mid-turn)**: the spec phase must read
  `apps/dunton/docs/architecture/` and conform to the existing platform
  contracts rather than deriving a feature architecture in isolation.
- Prior-art note: sibling item `wedge-rederivation` is `code-complete`
  (provenance); `sweep-wedge` stays `blocked` and is unblocked by this item's
  exit gate.

## 2026-08-15T06:46:12Z — L1.specify → L2.to-prd

- **Agent**: fable subagent, skill `deep-research-specify` (adapted — no
  research round exists for this item; inputs were the charter + the platform
  architecture set, per founder direction).
- **Artifacts**: `architecture.md` (new, 281 lines, 10 sections);
  `README.md` (2 surgical edits). Both staged by pathspec, nothing committed.
  Verified on disk before this entry.
- **Rule 1 resolved — canonical URL / Resource identity**: same Resource iff
  same `project_id` + equal deterministic identity key (normalization v1:
  lowercase scheme/host, strip default port + fragment + fixed tracking params,
  sort query). Re-capture refreshes in place — id / `created_at` / state
  preserved, emits `resource.recaptured`. The page's `<link rel=canonical>` is
  treated as origin-tainted provenance, never identity (cites architecture/05
  origin taint; Resource-vs-Artifact revision split in 01).
- **Rule 2 resolved — window binding**: advisory device-local
  `windowRef → projectId` in `device-state.json`, browser-session-scoped via a
  new `views.reset_bindings` request on `chrome.runtime.onStartup` (Chrome
  reuses window ids across restarts). Never consulted for restore or capture
  authority. Tab groups are out of this loop; the unused `tabGroups`
  permission is slated for removal. Window-versus-group stays an open
  **platform** decision.
- **Also specified**: structural Resource-vs-tab guarantee (no tab listeners);
  caps table (10 / 12,000 / 30); Runtime-side URL-policy enforcement via a
  shared protocol module (closes today's extension-only gap); all-or-nothing
  capture requests; 6-step atomic commit order replacing `appendFile`
  (resources file canonical, manifest/events derived); no offline capture
  queue (a queue is background collection — an explicit charter non-goal);
  idempotent retry via refresh semantics.
- **Platform tension found and resolved, not forked**: the charter had the
  Runtime rejecting *form-heavy* capture targets, but the Runtime cannot
  observe the DOM. Resolved by splitting enforcement — Runtime owns all
  URL-derivable rules, the extractor owns DOM-derived rules — and editing the
  acceptance criterion to name both layers. Protections unchanged.
- **Deferred, non-blocking**: single-writer-per-data-directory constraint
  surfaced in § 6, deferred to `architecture/06-events-sync-and-branching.md`.
- **Gates**: none on the L1.specify row. **Founder questions**: none raised.
- **Conformance**: no new Chrome permission requested; authority boundary
  (Chrome → Runtime → portable Project) preserved — all durable writes and
  authoritative validation stay Runtime-side.
- **Boundary**: `stops` — founder reads the spec before the machine builds a
  backlog on it.

## 2026-08-20T20:48:00Z — L2.to-prd → L2.backlog

- **Agent**: `to-prd` (fable subagent, 96k tokens, 5 tool calls).
- **Trigger**: founder re-invoked `/work project-continuity-loop`, which is the
  L1.specify approval the item had been parked on since 2026-08-15.
- **Artifact**: `PRD.md` (19,160 bytes) — 14 user stories in the literal
  `## US-NN — <title>` form the `user-story-acceptance` skill greps.
- **Coverage**: charter AC1–AC5 and architecture.md §8 deltas D1–D7, mapped
  inline in the PRD's User Stories preamble. D3 (atomic replace / commit order)
  and D5 (remove unused `tabGroups`) got standalone stories as strictly-better
  independent changes — US-08 and US-14.
- **Verification modes** drawn from architecture.md §9: unit,
  runtime-boundary, qa-manual. `npm run validate:dpps` recorded as not
  required (resource schema unchanged; identity metadata lives in the
  `x-dunton.capture` extensions block).
- **Founder questions**: none raised — charter + architecture.md + decisions.md
  answered everything.
- **Subagent assumption logged**: skipped `to-prd`'s AskUserQuestion module/test
  confirmation because architecture.md §8 already fixes the module list and test
  targets under founder approval; the skill forbids re-interviewing settled
  decisions.
- **Boundary check**: `README.md` and `architecture.md` untouched (0 changes) —
  they remain owned by the specify phase.
- **Boundary**: `none` → continuing into L2.backlog this turn.

## 2026-08-20T20:55:00Z — L2.backlog → L3.pick-issue

- **Agent**: `to-issues` → `triage` (fable subagent, 134k tokens, 18 tool calls).
- **Artifacts**: 7 issue records + `issues/execution-order.md`.
- **Issues**: 01 remove-tabgroups-permission (US-14) · 02 atomic-resource-writes
  (US-08) · 03 shared-url-policy (US-01/02/03) · 04 project-scoped-identity-dedupe
  (US-04/05/06/07, depends-on 02+03) · 05 session-scoped-bindings-reset (US-11) ·
  06 working-set-selective-restore (US-12) · 07 restart-reentry-qa
  (`ready-for-human`, depends-on 01–06).
- **Waves**: W1 = 01 ∥ 02 → W2 = 03 → W3 = 04 → W4 = 05 → W5 = 06 → W6 = 07.
- **Path-forced splits**: 03, 04, 05 each claim `packages/protocol` plus the
  vendored `apps/extension/vendor/runtime-protocol.js` (the `sync:extension`
  rule), so each is a solo wave; 06 shares `sidepanel.js` with 03. Only wave 1
  parallelizes.
- **Pre-flight findings** baked into issue bodies: the path-pattern rule is
  net-new (`service-worker.js:168` `sanitizeCaptureUrl` has no path check, and
  the store has zero URL checks — D1 gap confirmed); DOM rules already exist at
  `service-worker.js:250-252`; no `onStartup` listener exists; restore lives only
  in `sidepanel.js`; `tabGroups` has zero code references.
- **Verified on disk**: every `issues/*.md` carries `status:` + `depends-on:`;
  `execution-order.md` defines 6 waves.
- **Founder questions**: none — nothing blocked derivation.

## 2026-08-20T20:56:00Z — L3.pick-issue → L3.plan

- **Exec**: `main` (orchestrator-native deterministic routing; no agent).
- **Wave selected**: **W1 = [01-remove-tabgroups-permission,
  02-atomic-resource-writes] — parallel.** Both are open with
  `status: ready-for-agent` and `depends-on: []`, so neither waits on a record in
  `issues/closed/`.
- **Claims are disjoint**: 01 → `apps/dunton/apps/extension/manifest.json`;
  02 → `apps/dunton/packages/project-store/src/portable-project-store.js` +
  its test. No shared path prefix, so the wave may run in parallel.
- **Maintenance route not taken**: the route requires exactly one isolated issue
  declaring `delivery: maintenance`. This wave holds two, and all seven issues
  declare `delivery: feature`. Routed to the ordinary `L3.plan`.
- **Why these two first**: both are the strictly-better standalone changes
  architecture.md §8 flagged (D5 permission removal, D3 crash-safety), and they
  are the only pair whose claims do not collide with the `packages/protocol` +
  vendored-copy bundle that forces 03/04/05 into solo waves.

## 2026-08-20T21:20:00Z — L3.plan complete · plan-review FAIL → rework → PASS

- **Agents**: two `writing-plans` subagents (fable, parallel) → `plan-review`
  gate (fable, challenge mode) → one rework subagent (fable).
- **Plans**: `.work/plans/2026-08-20-01-remove-tabgroups-permission.md`,
  `.work/plans/2026-08-20-02-atomic-resource-writes.md`.
- **Gate round 1: FAIL** — 1 blocking, 4 advisory.
- **Blocking finding (shared-tree gate collision)**: plan 01 deliberately holds
  `npm run check` red from its Task 1 until Task 2; plan 02 holds `npm test` red
  inside every task and its suite list includes
  `portable-project-store.test.mjs`. Each plan's gate would have run while the
  other was intentionally red — false failures in **both** directions, spanning
  whole tasks. The orchestrator flagged the hazard into the gate; the gate
  established it was worse than framed and rejected the "transient, re-run once"
  characterisation outright.
- **Fix applied**: both plans now declare
  `exclusive_resources: [dunton-static-checks-gate]`. Under the disjoint-claims
  rule this **serializes wave 1 as 01 → 02** — it is no longer parallel. Plan 01's
  incorrect "transient, re-run once" risk note was deleted and replaced with the
  serialization fact, so an implementer treats a store-test failure as real.
  Rejected alternatives recorded: reordering 01's red/green, scoping 02's gate,
  an untracked sequencing note.
- **Advisories fixed**: fsync power-loss durability recorded as **Q7** in
  `open-questions.md` as an explicit founder call (not decided); the residual
  test gap — no test fails if `writeNdjsonAtomic` regresses to a truncate-write —
  stated in plan 02's self-review as accepted; test-count table corrected 7 → 9.
- **Gate round 2: PASS** — all four findings verified on disk (frontmatter,
  replaced risk note, Q7 row, corrected table).
- **Gate coverage caveat**: the external Codex challenge pass timed out at 7m
  (`tooling-unavailable`); coverage was inline repo-verified only. Recorded as
  `coverage: partial-fallback` — re-run Codex when available. The gate still
  verified every line-number and prior-art claim in both plans against disk.
- **Attack points that held** (no rework needed): plan 02's post-commit
  swallow-and-succeed is §6/US-08 verbatim, not a reinterpretation; plan 01's
  `scripts/check.mjs` claim is required by US-14, not scope creep; the two
  `write_paths` sets are genuinely disjoint file-wise.

## 2026-08-20T21:50:00Z — Q7 founder relay → plan 02 rework → plan-review PASS

- **Founder question relayed** (harness § Research is information; founder
  decides). Q7: should the store's atomic-write helpers add `fsync`?
- **Founder decision: add `fsync` to BOTH helpers now** — temp fd synced before
  `rename`, containing directory synced after. Deferral rejected. Recorded in
  `decisions.md`; `open-questions.md` Q7 marked RESOLVED.
- **Rationale accepted**: temp+rename is process-crash atomic but not power-loss
  durable — the rename can persist before data blocks, leaving an **empty**
  canonical `resources.ndjson`, a larger blast radius than the torn-tail append
  it replaces. Both helpers change together so sibling helpers do not diverge.
- **Rework (fable subagent)**: added Tasks 4 and 5 (fsync in `writeNdjsonAtomic`
  and `writeJsonAtomic`), renumbered the old Task 4 → 6, replaced the deferral
  note with the resolved decision, and inventoried all callers.
- **Claim did not widen**: every fsync-affected call site lives inside
  `portable-project-store.js`, so `write_paths` membership is unchanged and wave
  disjointness holds. Callers: `createProject`(62), `bindWindow`(115),
  `captureResources`(131), `saveWorkshopDraft`(190), `installWorkshopModule`(259),
  `setWorkshopModuleState`(285), `createWorkshopTask`(328),
  `setWorkshopTaskStatus`(352, 354).
- **Durability test gap CLOSED, not accepted**: tests spy
  `FileHandle.prototype.sync` reached through a real `open()` probe and assert
  from canonical-file bytes — exactly 2 fsyncs, temp-fd-sync-before-rename,
  dir-sync-after. The gate verified it fails on a truncate-write regression, on a
  dropped fsync, on both-before-rename, and on rename-first. Residual: the spy
  cannot prove sync #2 targets the directory fd; an `isDirectory()` check in the
  spy would close it (advisory, not a plausible silent regression).
- **Latency accounted**: 4 fsyncs per capture *action*, not per tab — the service
  worker batches selected tabs into one `sources[]` per `resources.capture` call,
  and events stay fsync-free `appendFile`.
- **Windows**: directory fsync is POSIX-only and fails loud; architecture §10
  claims no Windows host, so recorded as a named future fix, not a blocker.
- **Gate round 3: PASS**, coverage `inline-fallback`.
- **COST NOTE (carried from gate subagent)**: `codex exec` has now timed out
  twice consecutively on this gate (7m, then 4m) with zero output → the `review`
  skill's pre-flight should track consecutive-timeout state and auto-declare
  inline-fallback on the next round instead of paying the wall-clock probe again.

## 2026-08-21T07:15:00Z — L3.execute → L3.review

- **Wave 1 executed, serialized 01 → 02** as the `plan-review` gate required.
- **Claims**: `pcl-01-tabgroups` acquired (2 paths + `dunton-static-checks-gate`).
  After issue 01 finished, the bundled lease was **re-split**: released, then
  re-acquired as `pcl-01-paths-hold` (paths only, no resource) so issue 01's
  path protection survives to `L3.commit` while the gate resource moved to
  `pcl-02-atomic-writes`. Holding the bundled lease would have deadlocked the
  wave; releasing it outright would have dropped path protection early.
- **Issue 01 (sonnet implementer)** — `apps/extension/manifest.json`
  `optional_permissions` reduced to `["tabs"]`; `scripts/check.mjs` gained a
  negative posture assertion beside the existing `cookies`/`history`/`debugger`
  ones. Red step confirmed the assertion fires before the manifest edit.
- **Issue 02 (sonnet implementer)** — `captureResources` restructured to
  architecture §6's six-step commit order; added `CaptureRejectedError`,
  structural-only validation (no URL policy — that is issue 03), and the
  `writeResourcesSnapshot` / `writeManifest` seams; Q7 fsync landed in BOTH
  `writeJsonAtomic` and `writeNdjsonAtomic`. 11 new tests. **Claim did not
  widen** — every affected call site is inside `portable-project-store.js`.
- **Gate `static-checks`: PASS.** `npm run check` green; `npm test` 32/32;
  `npm run selftest:runtime` green; `npm run validate:dpps` PASS on both
  examples; `packages/protocol/` confirmed untouched (so `sync:extension` was
  correctly not required). Scope-integrity: exactly the 4 claimed files dirty
  under `apps/`, `packages/`, `scripts/`.
- **Conflict surfaced, not averaged** (Rule 7): plan 02's Non-goals declared
  `selftest:runtime` out of scope on the grounds that Native Messaging was
  untouched, but the per-app overlay's gate requires it for Runtime work and the
  store's atomic helpers *are* the Runtime host's durable write path. Resolved
  in favour of the overlay; the check passed, so the plan's assumption held.
- **Gate spot-check**: the two Q7 durability tests were verified to genuinely
  fail with the `handle.sync()` calls commented out, then the source was
  restored and checksum-matched. Discriminating power confirmed, not assumed.

## 2026-08-21T07:30:00Z — L3.review → L3.verify

- **Review mode**: blast radius said Codex (`packages/project-store` is shared by
  `runtime-core` and the Runtime host). Codex was probed **once** with a hard
  120s timeout per the standing cost note; it returned exit 0 but spent its whole
  turn budget re-exploring files and produced no verdict. Coverage recorded as
  `inline-fallback` — the third consecutive session in which Codex produced
  nothing usable.
- **Round 1 — BLOCKING finding.** `portable-project-store.js:149`:
  `captureResources` awaited step 4 *outside* the steps-5–6 `try`, while
  `syncDirectory()` runs *after* `rename()` has already committed. A post-commit
  fsync failure (EIO, EMFILE, exFAT/network FS without fsync support) therefore
  propagated as a capture failure — the extension would see an error, retry, and
  duplicate the resource, with dedupe not landing until issue 04. This inverts
  §6's acceptance criterion that a surfaced error always implies step 4 did not
  complete. Untested: no injection test existed for it.
- **Contract tension named in the rework brief**: §6 (error ⇒ not committed) vs
  founder decision Q7 (directory fsync must fail loud). Reconcilable because they
  govern different things — *whether the mutation committed* vs *whether a
  durability step was skipped unnoticed*. The brief explicitly forbade the two
  naive fixes (moving step 4 inside the best-effort try, which would swallow real
  step-4 failures; or making the fsync best-effort for all callers).
- **Rework (sonnet), categorized clean-and-elegant**: a module-private
  `PostCommitDurabilityError` thrown by a shared `syncDirectoryAfterRename`
  wrapper used identically by both helpers. It still rejects, so all seven other
  callers keep fail-loud behaviour unchanged; only `captureResources`'s step-4
  call site recognizes the tag, treats the capture as committed, and returns
  success carrying `durability: { synced: false, reason }` — the gap is reported,
  never discarded into a bare catch. New injection test added.
- **Round 2 — PASS, no remaining findings.** Verified by tracing, not by trusting
  the summary: the error type is module-private with exactly one construction and
  one `instanceof` check (no duck-typing, so it cannot be over-caught); genuine
  pre-rename failures still reject; the seven other callers' control flow is
  unchanged; the new test was proven to fail against a reverted line 174, then
  the source was restored and checksum-matched. `npm test` 33/33.
- **Noted, not a wave concern**: the feature-contract line moved from 32 to 33
  decisions mid-flight — a sibling agent added an ADR under `docs/decisions/`.
- **COST NOTE (carried from the reviewer)**: the Codex probe pointed at a diff
  *path* rather than embedding the diff inline, so Codex burned its budget
  re-opening files it had already been given. Inlining the diff and forbidding
  further exploration would likely make a single 120s probe actually land.

## 2026-08-21T07:45:00Z — L3.verify → L3.commit

- **Three parallel legs, all green.**
- `verification-before-completion`: **PASS**. `npm run check` exit 0; `npm test`
  33/33, 0 skipped / 0 todo / 0 `.only`. No stubs, TODOs, placeholder returns,
  dead code, or debug logging in the four files. Architecture § 9's verification
  map walked row by row: the URL-policy and dedupe/refresh rows are *documented*
  deferrals (issue 03 and issue 04, named in-code and in the issue notes), not
  silent gaps; `selftest:runtime` / `sync:extension` rows N/A this wave;
  manual-QA row deferred to issue 07. Scope-integrity clean.
- `design-review`: **`Conformance: SKIP — no UI surface`** →
  `.work/design-review/20260821/report.md`. The SKIP was earned, not assumed:
  every file under `apps/extension/` was grepped, zero references to
  `optional_permissions` or `tabGroups` exist, and all four
  `chrome.permissions.*` call sites (`sidepanel.js:163/180/196/209`) request only
  `"tabs"` and origin patterns. `portable-project-store.js` has zero consumers
  under `apps/extension/`. Not a PARTIAL — no browser needed launching.
  Recorded for later waves: if a rendered project-store consumer or real
  `tabGroups` usage appears, that wave must launch headless Playwright.
- `user-story-acceptance`: **`overall: PASS`** → `.work/acceptance.md` (new).
  US-14 3/3 criteria evidenced live; US-08 5/5 evidenced live against the 12
  `@story dunton/project-continuity-loop/US-08` tests. Neither in-scope story
  declares `qa-manual`, so nothing was deferred on a technicality. The other 12
  stories recorded `Not run — later wave` with their delivering issue, excluded
  from `overall:`.
- **Deliberate deviation from the harness model column, surfaced per Rule 12**:
  the `L3.commit` row specifies `haiku` as a mechanical phase. That
  characterization assumes a clean tree; this working tree has ~20 dirty files
  owned by concurrent sibling agents (`helium-upstream-baseline`, RFC-0014,
  several `docs/` edits), which makes a by-pathspec commit a correctness-critical
  operation rather than a mechanical one. Dispatched on `sonnet` instead. The
  cost delta is small; the blast radius of accidentally committing a sibling
  agent's work-in-progress is not.
