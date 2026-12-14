---
title: Dunton — Project continuity loop — PRD
type: prd
app: dunton
feature: project-continuity-loop
status: draft
date: 2026-08-20
surface: extension
---

# PRD — project continuity loop

Delta-only PRD against the implemented scaffold. Per the
[status ledger](../../STATUS.md), the extension MVP, the Native Messaging
Runtime host, `packages/protocol`, and `packages/project-store` already exist
(implemented, protocol/store/runtime-core tested). This PRD covers only what
the [charter](README.md) requires beyond that scaffold, as resolved by the
approved [architecture](architecture.md) — its §8 deltas are the implementation
scope; its §9 verification map is the evidence contract.

**Authority boundary (invariant, restated for every story below):** Dunton for
Chrome (host) → local Runtime (validation + durable writes) → portable Project
(canonical). The extension gains no storage and no listeners. No new Chrome
permission is requested anywhere; one unused permission (`tabGroups`) is
removed.

## Problem Statement

A person doing real work in Chrome loses their working state constantly: tabs
are transient, browser restarts scatter context, and nothing durable marks
"this page is part of this Project." The current Dunton scaffold demonstrates
capture and restore, but it cannot yet be trusted as a continuity loop — the
Runtime does not independently enforce the capture URL policy, re-capturing a
page duplicates it, a mid-write crash can leave partial Project state, a stale
window binding can preselect the wrong Project after restart, and restore
opens the whole Working Set rather than the subset the person wants.

## Solution

Close the loop so it is trustworthy end-to-end: the Runtime becomes the
independent authority for every URL-derivable capture rule; captured Resources
get deterministic Project-scoped identity so re-capture refreshes instead of
duplicating; every durable write is all-or-nothing; window bindings reset per
browser session so re-entry is always explicit; and restore becomes a
selection — the person confirms exactly which Working Set members reopen. A
person can then create or select a Project, bind the current window, capture
explicitly, restart everything, re-enter, and restore a chosen Working Set —
with no cookies, form values, history, or ambient tab state ever collected.

## User Stories

Stories are the canonical `US-NN` registry for this feature (consumed by
`user-story-acceptance` via the literal `## US-NN — <title>` heading form).
Verification modes come from architecture.md §9: `unit` (`npm run check` +
`npm test` from `apps/dunton/`), `runtime-boundary`
(`npm run selftest:runtime`), and `qa-manual` (real unpacked-Chrome QA
recorded in `qa/`). `npm run validate:dpps` is not required anywhere — the
resource schema is unchanged; identity metadata lives in the
`x-dunton.capture` extensions block. Coverage: charter acceptance criteria
AC1→US-09, AC2→US-10, AC3→US-12, AC4→US-01/02/03, AC5→US-08/13; architecture
§8 deltas D1→US-01/02, D2→US-04/05/06, D3→US-08, D4→US-11, D5→US-14,
D6→US-12, D7→the verification fields below plus § Testing Decisions.

## US-01 — Runtime independently rejects sensitive capture targets

As a person capturing pages, I want the Runtime itself to reject internal,
authentication, payment, administrative, and token-query capture targets, so
that a compromised or buggy extension can never make the Runtime store a
sensitive URL.

- verification: unit
- command: `npm test` + `npm run check`; `npm run sync:extension` after the
  protocol change (commit the vendored copy before checks)
- Acceptance: with the extension's pre-flight bypassed, a `resources.capture`
  request whose source URL hits the shared policy (non-http/https scheme,
  sensitive host, prohibited path pattern
  `login|signin|signup|account|billing|checkout|payment|admin`, token-like
  query key, or length bound) is rejected by Runtime normalization with a
  per-source reason, and nothing is written. The policy lives once in the
  shared protocol module and is applied to every source.

## US-02 — Extension pre-flight gives immediate per-tab skip reasons

As a person capturing selected tabs, I want ineligible tabs marked `skipped`
with a reason before anything is sent, so that I get instant feedback instead
of a round-trip rejection.

- verification: qa-manual
- command: `npm run sync:extension` + `npm run check`; result recorded in
  `qa/`
- Acceptance: in the unpacked extension, selecting a mix of eligible and
  ineligible tabs (e.g. a `chrome://` page, a login page) shows per-tab
  `skipped` reasons from the same vendored URL-policy module the Runtime
  enforces, and only eligible sources are sent.

## US-03 — Form-heavy and password pages are refused at the extractor; cookies and form values are structurally excluded

As a person capturing a page, I want password-bearing or form-heavy pages
refused where the DOM is visible, and cookies/form values to have no protocol
field at all, so that sensitive in-page state can never become Project state.

- verification: qa-manual
- command: manual result in `qa/`; `npm test` covers the structural
  no-field assertion
- Acceptance: capturing a page with a password control or more than eight
  form controls is refused by the extractor (injected only on explicit user
  action under `activeTab`); the capture protocol carries no field that could
  hold cookies or form values, so their exclusion is structural, not a
  filter.

## US-04 — Re-capturing a page refreshes the existing Resource in place

As a person who re-captures a page already in the Project, I want the
existing Resource refreshed rather than duplicated, so that my working/
reference triage survives and the list never fills with copies.

- verification: unit
- command: `npm test` (project-store dedupe/refresh tests)
- Acceptance: capturing an existing identity key preserves `resource_id`,
  `created_at`, and stored `state`; replaces `title`, excerpt, `content_hash`,
  `locator.captured_at`, and `updated_at`; appends a `resource.recaptured`
  event; reports the source outcome as `refreshed` (first capture reports
  `created`); records `identity_url` and `url_norm: 1` under
  `extensions["x-dunton.capture"]`. Retrying a possibly-committed capture
  yields `refreshed`, never a duplicate.

## US-05 — Resource identity is Project-scoped

As a person working in several Projects, I want the same page captured into
two Projects to remain two independent Resources, so that each Project stays
a self-contained work boundary.

- verification: unit
- command: `npm test`
- Acceptance: two captures with equal identity keys but different
  `project_id` create two Resources; sameness holds only for same
  `project_id` **and** equal identity keys (normalization v1: lowercase
  scheme/host, default port stripped, tracking params dropped, remaining
  query sorted for identity only, path untouched).

## US-06 — Duplicate tabs in one capture collapse to a single Resource

As a person capturing selected tabs, I want duplicate URLs inside one batch
collapsed before writing, so that one action never creates same-page copies.

- verification: unit
- command: `npm test`
- Acceptance: a capture batch containing two sources with equal identity
  keys writes one Resource (last occurrence wins) and the response still
  reports each source's outcome.

## US-07 — A page's declared canonical tag never merges Resources or changes restore

As a person capturing untrusted web pages, I want a page's
`<link rel="canonical">` treated as provenance only, so that an
attacker-controlled tag can never merge two of my Resources or redirect what
restore opens.

- verification: unit
- command: `npm test`
- Acceptance: two pages with different navigable URLs but identical declared
  canonical URLs remain distinct Resources; restoration opens `locator.url`,
  never `locator.canonical_url`; the canonical URL is kept only when
  same-origin and sanitized.

## US-08 — A rejected or failed capture writes nothing

As a person whose capture fails, I want the Project left exactly as it was,
so that an error message always means no partial Project write happened.

- verification: unit
- command: `npm test` (store crash-injection atomicity tests)
- Acceptance: the store follows the §6 commit order — validate fully before
  any I/O; compute the complete post-state in memory; replace the resources
  file via write-temp-then-rename (replacing append); then manifest, then
  events. Injected failure at any step before the rename leaves the resources
  file byte-identical; a crash after the rename leaves complete valid
  resource state (stale manifest/missing events are an audit gap, never
  corruption); any error returned to the extension implies the rename did not
  complete. If any source in a request fails Runtime validation, the whole
  request is rejected with per-source reasons.

## US-09 — Closing a tab never removes or changes a captured Resource

As a person managing tabs freely, I want tab lifecycle fully decoupled from
Project state, so that closing tabs never loses captured work.

- verification: qa-manual
- command: manual result in `qa/` (part of the restart/re-entry QA script)
- Acceptance: after capturing a page, closing its tab (and its window) leaves
  the Resource listed unchanged on next panel open. The guarantee is
  structural — the extension registers no tabs/windows lifecycle listeners,
  so no code path exists from a tab event to a Runtime request.

## US-10 — A fresh session re-enters the same Project with bounded Resume state

As a returning person, I want to restart Chrome and the Runtime and re-enter
my Project with its Resume state intact, so that my work survives any
restart.

- verification: qa-manual
- command: manual result in `qa/`: bind → capture (current page and selected
  tabs) → restart Chrome and the Runtime → re-enter → selective restore
- Acceptance: after fully restarting Chrome and the Runtime host, selecting
  the same Project shows the same captured Resources and a bounded Resume
  list (at most 30 `working`/`reference` web Resources, working-first then
  newest-first). The host is stateless over the durable store; re-entry needs
  only `health.check`.

## US-11 — Window bindings reset each browser session

As a person reopening Chrome, I want window bindings cleared at browser
startup, so that a reused Chrome window id can never silently preselect the
wrong Project.

- verification: runtime-boundary
- command: `npm run selftest:runtime` (new Native Messaging request);
  `npm run sync:extension` + commit the vendored copy; `npm test`
- Acceptance: on `chrome.runtime.onStartup` the extension sends
  `views.reset_bindings` and the Runtime atomically clears `windowBindings`
  in device state (temp-then-rename); a fresh browser session starts unbound
  and the person re-enters by explicit Project selection. Bindings remain
  advisory device-local pointers stored beside — never inside — Project
  folders; a stale binding (missed `onStartup`) is a visible UX defect only,
  because the panel always shows the bound Project's name and every capture
  writes only to the explicitly named, Runtime-validated Project.

## US-12 — Restore opens only the Working Set subset the person selected

As a returning person, I want restore to present the Working Set as a
preselected checklist and open only what I confirm, so that re-entry never
floods me with tabs I did not ask for.

- verification: qa-manual
- command: manual result in `qa/`
- Acceptance: the panel shows the returned Working Set (≤30) as a preselected
  checklist; deselecting entries and confirming opens exactly the confirmed
  subset, as background tabs, on explicit action. Selection is View-local:
  `projects.restore_working_set` stays a pure read and restore writes
  nothing.

## US-13 — Runtime failure gives an actionable recovery path, never a queued capture

As a person whose Runtime is unpaired or fails mid-request, I want a loud,
actionable error and no hidden retry buffer, so that recovery is explicit and
nothing is captured without a fresh action from me.

- verification: qa-manual
- command: manual result in `qa/` (run with the Runtime host stopped)
- Acceptance: with the Runtime unpaired, the panel shows the paired state via
  `health.check` and every mutating action fails fast with
  `runtime_unavailable` plus installer guidance; there is no capture queue or
  retry buffer (a deferred flush would be background collection, a charter
  non-goal); a mid-request failure surfaces an actionable message and — per
  US-08 — implies nothing partial was written, so an explicit retry is safe
  and idempotent.

## US-14 — No new permissions; unused `tabGroups` is removed

As a person auditing what Dunton can touch, I want this feature to request no
new Chrome permission and to drop the declared-but-unused `tabGroups`
optional permission, so that the permission posture only shrinks.

- verification: unit
- command: `npm run check` (extension invariants) + `npm test`
- Acceptance: `tabGroups` is absent from the extension manifest's
  `optional_permissions`; the manifest requests no permission beyond the
  Chrome MVP posture table; re-adding `tabGroups` later is an explicit
  permission-posture change with its own review. This loop is window-only.

## Implementation Decisions

All decisions below are approved in [architecture.md](architecture.md); this
section indexes them — the architecture text is authoritative.

- **Authority boundary preserved (§10).** All authoritative validation and
  every durable write are Runtime-side; the extension is a host that gains no
  storage and no listeners. Every mutating request names `projectId`
  explicitly and the Runtime validates it against an existing manifest.
- **Shared URL policy, two enforcement layers (§5, delta 1).** One
  deterministic URL policy moves into the shared protocol module and is
  applied authoritatively to every `resources.capture` source during Runtime
  normalization; the extension consumes the identical module through its
  synced vendor copy as a pre-flight courtesy. DOM-derived rules (password
  control, >8 form controls, bounded excerpt) stay extension-side because
  only the extractor sees the DOM.
- **Resource identity (§2, delta 2).** Identity key = deterministic
  normalization (v1) of the navigable URL, computed by the Runtime at capture
  time; sameness = same `project_id` + equal identity keys. Re-capture
  refreshes in place; snapshot-per-capture was rejected (history lives in the
  append-only event log). Identity metadata is recorded under
  `extensions["x-dunton.capture"]` (`identity_url`, `url_norm: 1`) — the DPPS
  resource schema is unchanged. Changing normalization requires bumping
  `url_norm` and one migration pass.
- **Declared canonical URL is provenance, never identity (§2).**
  Origin-tainted page metadata cannot merge Resources or redirect
  restoration.
- **Durable write contract (§6, delta 3).** Six-step commit order with the
  resources-file temp-then-rename replace as the single canonical mutation
  (drops append); manifest and events are derived/advisory layers. An error
  to the extension always means the canonical mutation did not complete.
- **Session-scoped advisory bindings (§3, delta 4).** New protocol request
  `views.reset_bindings`, sent on `chrome.runtime.onStartup`; bindings are
  device-local, carry no authority, one Project per window, many windows per
  Project.
- **Working Set selection is View-local (§4, delta 6).** The restore request
  is unchanged and remains a pure read; the panel adds the preselected
  checklist and opens only the confirmed subset as background tabs.
- **No queue, no retry buffer (§7).** Explicit capture fails loudly and is
  redone explicitly; refresh semantics make retries idempotent.
- **Caps (§5).** 10 sources per capture request, 12,000-char excerpt per
  source, 2,000-char title, 8,192-char URL, 10-tab selection chooser, 30-item
  Working Set restore — single source of truth in the protocol where
  possible.
- **Permission posture (§3, §10, delta 5).** `tabGroups` removed; nothing
  added; the Chrome MVP posture table otherwise unchanged.

## Testing Decisions

Tests assert external behavior at module seams — request in, durable state +
response out — never internal call sequences. Prior art: the existing
protocol, project-store, and runtime-core suites (all implemented+tested per
the status ledger); new tests extend those suites.

- **Protocol**: URL-policy table tests (scheme, host, path, token-query,
  bounds — accept and reject rows) and cap constants (delta 7).
- **Project store**: dedupe/refresh semantics (created vs refreshed,
  preserved vs replaced fields, in-batch collapse, Project-scoped identity)
  and crash-injection atomicity tests for the §6 commit order.
- **Runtime boundary**: `npm run selftest:runtime` extended to cover
  `views.reset_bindings` end-to-end over Native Messaging.
- **Extension**: no unit harness exists (build-free, `npm run check`
  invariants only); extension-visible behavior is proven by the recorded
  manual QA in `qa/` (US-02, US-03, US-09, US-10, US-12, US-13).
- Unit tests carrying story evidence use the marker
  `// @story dunton/project-continuity-loop/US-NN` per the workspace
  user-stories contract.
- After any shared-protocol change: `npm run sync:extension`, commit the
  vendored copy, then run checks. `npm run validate:dpps` is not required for
  this feature.

## Out of Scope

- **Charter non-goals**: HUD, model or cloud calls, provider mirroring,
  automatic grouping/inference, background collection, browser automation,
  and a browser shell.
- **Single-writer-per-data-directory (§6, carried open).** The store assumes
  one Runtime writer per data directory; concurrent hosts are
  last-writer-wins per file (rename atomicity prevents torn files). The
  durable fix is explicitly deferred to the events/sync architecture
  (`architecture/06-events-sync-and-branching.md`), not resolved here.
- **Window-versus-tab-group mapping (carried open).** Whether a Project maps
  to a window, a tab group, or a hybrid is an open **platform** decision
  (STATUS.md open decisions) that this Phase-1 feature must not preempt.
  This loop is window-only; `tabGroups` removal keeps the decision open, and
  re-adding it later is its own reviewed permission-posture change.

## Further Notes

- This PRD is delta-only; §1 of the architecture lists what already exists
  and is deliberately not re-specified or re-storied here.
- One charter correction was already made in the approved architecture (§10):
  the form-heavy rejection criterion names both enforcement layers because
  the Runtime cannot observe the DOM. US-01 and US-03 encode that split.
- L2.backlog (`to-issues`) derives implementation issues from this registry;
  no issue files are created in this phase. Architecture §8's deltas 1–7 are
  the natural issue seeds, with US coverage as mapped in § User Stories.
