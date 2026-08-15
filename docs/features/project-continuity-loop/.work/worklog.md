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
