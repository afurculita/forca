---
title: Dunton — Project continuity loop — architecture
type: architecture
app: dunton
feature: project-continuity-loop
status: draft
date: 2026-08-15
surface: extension
---

# Architecture — project continuity loop

This document resolves the two rules the [charter](README.md) defers here — the
canonical URL / deduplication rule (§2) and the precise window-binding behavior
(§3) — and specifies the remaining in-scope semantics as deltas against the
implemented scaffold. It is derived against the platform contracts and does not
fork them: [domain model](../../architecture/01-domain-model.md),
[Runtime](../../architecture/03-local-runtime.md),
[permissions and egress](../../architecture/05-permissions-security-and-egress.md),
[Chrome MVP](../../product/08-dunton-for-chrome-mvp.md).

**Authority boundary (unchanged).** Dunton for Chrome is a host; the local
Runtime is the authority for validation and durable writes; the portable
Project folder is canonical. The extension never writes Project state — every
durable mutation is a Native Messaging request the Runtime validates and
executes. Window bindings are device state beside Projects, never inside them
(domain model: a View "is not authoritative for Project membership").

## 1. What already exists — not re-specified here

Per the [status ledger](../../STATUS.md), the loop's components are
implemented: the build-free extension (`apps/extension/`), the protocol with
its 16 request types (`packages/protocol/`, implemented+tested), the Native
Messaging host (`apps/runtime/bin/dunton-runtime-host.mjs`), the Runtime
service (`packages/runtime-core/`, implemented+tested), and the portable
Project store (`packages/project-store/`, implemented+tested). This document
specifies only behavior the charter requires that the scaffold does not yet
provide; §8 lists the exact deltas.

## 2. Rule — canonical URL and Resource identity (deduplication)

A captured web Resource carries three URL roles with distinct jobs:

- **Navigable URL** (`locator.url`) — the sanitized captured URL: http/https
  only, fragment stripped, sensitive hosts and token-like query keys rejected.
  It is what Working Set restoration opens. (Implemented today in
  `sanitizeCaptureUrl`.)
- **Identity key** — a deterministic normalization of the navigable URL,
  computed by the Runtime at capture time. Normalization v1:
  1. lowercase the scheme and host;
  2. strip a default port (`:80` http, `:443` https);
  3. fragment is already absent;
  4. drop query parameters whose name has the `utm_` prefix or is in the fixed
     set `{gclid, fbclid, msclkid, wbraid, gbraid, mc_eid, igshid, twclid}`;
  5. sort the remaining query parameters bytewise (identity only — the
     navigable URL keeps its original parameter order);
  6. leave the path untouched — no trailing-slash or case folding; path
     semantics belong to the server.
- **Declared canonical URL** (`locator.canonical_url`) — the page's
  `<link rel="canonical">`, kept only when same-origin and sanitized
  (implemented today). It is **origin-tainted page metadata, never identity**:
  the permissions contract is explicit that web-discovered content is data,
  not authority, so an attacker-controlled canonical tag must not be able to
  merge two Resources or redirect restoration. It is provenance only.

**Sameness rule.** Two captures are the *same Resource* if and only if they
have the same `project_id` and equal identity keys. The same page captured
into two Projects is two Resources — the Project is the durable work boundary.

**Duplicate handling.** Re-capturing an existing identity key **refreshes the
Resource in place**: `resource_id`, `created_at`, and the stored `state` are
preserved (a person's working/reference triage survives re-capture); `title`,
excerpt (`provenance.source_fragment`), `content_hash`, `locator.captured_at`,
and `updated_at` are replaced; the Runtime appends a `resource.recaptured`
event. The incoming `state` applies only on first creation. Duplicate identity
keys inside one request collapse to the last occurrence before writing. The
capture response reports each source's outcome: `created` or `refreshed`.

*Rejected alternative — snapshot-per-capture.* Creating a new Resource per
re-capture would need a Resource revision concept the domain model reserves
for Artifacts, would multiply `storage_mode: "reference"` records that differ
only by timestamp, and would make "Restore opens only the Working Set the
person selected" ambiguous. History is already carried by the store's
append-only event log. Revisit only if a true snapshot `storage_mode` arrives.

The identity key is a pure function of `locator.url` plus the normalization
version, so it is rebuildable cache-class data (Runtime cache policy: all
caches rebuildable from portable state). It is recorded for audit under
`extensions["x-dunton.capture"]` as `identity_url` and `url_norm: 1` — an
extension-namespaced addition, so the DPPS resource schema is unchanged.
Changing the normalization requires bumping `url_norm` and rebuilding stored
identity metadata in one migration pass.

## 3. Rule — window binding (window versus tab group)

**Binding is an advisory, device-local pointer** `windowRef → {projectId,
boundAt}` stored in `device-state.json` beside — never inside — the portable
Project folders (implemented today). It selects which Project a window's panel
shows. It is never consulted for restoration, capture authority, or Project
membership: every mutating request names `projectId` explicitly and the
Runtime validates it against an existing manifest.

**Session scoping.** `windowRef` remains the Chrome window id as a string.
Chrome window ids are unique within one browser session but reused across
restarts, so a binding that outlives the browser session can point a new
window at the wrong Project. Therefore **bindings are browser-session-scoped**:
on `chrome.runtime.onStartup` the extension sends a new protocol request,
`views.reset_bindings`, and the Runtime atomically clears `windowBindings`.
A fresh browser session always starts unbound; the person re-enters by
selecting a Project (`projects.list`) and may rebind.

*Residual risk, accepted.* If `onStartup` is missed (extension reload, crash),
a stale binding may preselect the wrong Project. This is bounded because the
binding carries no authority: the panel always shows the bound Project's name
before any action (the MVP contract requires *visible* binding), and a capture
writes only to the explicitly named, Runtime-validated Project. A stale
binding is a visible UX defect, never a silent wrong-Project write.

**Cardinality.** One window binds at most one Project; rebinding replaces the
entry. Many windows may bind the same Project. Unbinding is rebinding or the
session reset — the extension registers no window-close listeners.

**Tab groups are out of this loop.** The `tabGroups` optional permission is
declared in the manifest but unused (status ledger). It is **removed**: it is
absent from the Chrome MVP permission-posture table, this charter's non-goals
exclude automatic grouping, and mapping Projects to tab groups is an open
platform decision ("window, tab group, or hybrid" — STATUS.md open decisions)
that a Phase-1 feature must not preempt. Re-adding it later is an explicit
permission-posture change with its own review. This loop is window-only.

## 4. Resource-versus-tab semantics

A Resource is durable Project state owned by the Runtime; a tab is transient
View state owned by Chrome. The guarantee that closing a tab never removes or
changes a captured Resource is **structural**: the extension registers no
tabs/windows lifecycle listeners, so no code path exists from a tab event to a
Runtime request. This also satisfies the no-background-collection non-goal.

**Working Set restoration is a pure read.** `projects.restore_working_set`
returns at most 30 `working`/`reference` web Resources, working-first then
newest-first (implemented). The delta this loop adds is **selection**: the
panel presents the returned set as a preselected checklist and opens only the
subset the person confirms, as background tabs, on explicit action. Selection
is View-local; the Runtime request is unchanged and restore writes nothing.

## 5. Capture pipeline — validation split and caps

One deterministic URL policy, two enforcement layers:

- **Runtime-enforced (authoritative).** The URL policy — http/https scheme
  allow-list, sensitive-host deny list, prohibited path patterns
  (`login|signin|signup|account|billing|checkout|payment|admin`), token-like
  query-key deny list, length bounds — moves from the extension into
  `packages/protocol` as a shared module applied to **every**
  `resources.capture` source during normalization. Today the Runtime checks
  only scheme and bounds; hosts, paths, and token queries are extension-only.
  Closing that gap is the charter's "Runtime-side validation of capture
  targets". The extension consumes the same module through its synced vendor
  copy (`npm run sync:extension`) as a pre-flight courtesy check.
- **Extension-enforced (DOM-derived).** Password-control presence, more than
  eight form controls, and the bounded selected-text/readable-root excerpt can
  only be evaluated where the DOM is visible: inside `extractReadablePage`,
  injected on explicit user action under `activeTab`/optional tab permission.
  The Runtime does not pretend to see the DOM; it independently enforces every
  request-derivable rule. Cookies and form values have no protocol field at
  all — their exclusion is structural, not a filter.

**Caps** (single source of truth in the protocol where possible):

| Cap | Value | Enforced in |
| --- | --- | --- |
| Sources per capture request | 10 (`MAX_CAPTURE_BATCH`) | protocol |
| Excerpt per source | 12,000 chars (`MAX_CAPTURE_EXCERPT_CHARS`) | protocol + extractor |
| Title | 2,000 chars | protocol |
| URL length | 8,192 chars | protocol |
| Tabs per selection chooser | 10 | extension |
| Working Set restore size | 30 | store + extension |

**Deterministic provenance** (implemented shape, kept): title, navigable URL,
optional same-origin declared canonical URL, `captured_at`, bounded excerpt as
`provenance.source_fragment`, `content_hash` = sha256 over the bounded excerpt
(absent when the excerpt is empty — the hash covers what was captured, never
the full page), capture method, `state` (`working`/`reference`), and trust
`untrusted_web_content` per the origin-taint contract.

**Capture result.** Extraction failures are reported per tab as `skipped`
with a reason before the request is sent (implemented). Once a request reaches
the Runtime it is **all-or-nothing**: if any source fails Runtime validation
the whole request is rejected with per-source reasons; nothing is written.

## 6. Durable write contract — no partial Project write

Commit order for `resources.capture` in the store:

1. Validate the full request (normalization + URL policy). Any failure
   rejects before any I/O.
2. Read the manifest (Project must exist) and the existing resources file.
3. Compute the complete post-state in memory (in-batch dedupe,
   created/refreshed merge).
4. Replace the resources NDJSON file via write-temp-then-rename. This
   replaces today's `appendFile` and is the single canonical mutation.
5. Write the manifest (`updated_at`, `revision`) via the existing atomic
   temp-then-rename.
6. Append `resource.captured` / `resource.recaptured` events.

Crash and failure semantics: the resources file is canonical; steps 5–6 are
derived/advisory layers. A crash after step 4 leaves complete, valid resource
state with a stale manifest revision (repaired by the next successful write)
and possibly missing audit events — an audit gap, never corruption. Any
failure before step 4 writes nothing. An error returned to the extension
always means step 4 did not complete: that is the charter's no-partial-write
guarantee. `views.bind_project` and `views.reset_bindings` are single-file
atomic writes with the same temp-then-rename pattern.

*Stated constraint.* The store assumes one Runtime writer per data directory.
Native Messaging spawns one host per connected browser, so two concurrent
hosts are last-writer-wins per file — rename atomicity prevents torn files but
a concurrent read-modify-write can drop the earlier capture. Acceptable for
this loop; the durable fix belongs to the events/sync architecture
([06](../../architecture/06-events-sync-and-branching.md)), not here.

## 7. Paired and unpaired Runtime recovery

- **Detection.** Every surface open issues `health.check` (versioned;
  implemented). The panel shows paired state and recovery instructions.
- **Unpaired.** Every mutating action fails fast with `runtime_unavailable`
  and installer guidance (implemented in `toSurfaceError`). There is **no
  capture queue or retry buffer**: a queued capture would flush later without
  a fresh user action — background collection, a charter non-goal. Explicit
  capture fails loudly and is redone explicitly.
- **Mid-request failure.** A Native Messaging error surfaces an actionable
  message; §6 guarantees nothing partial was written. Because re-capture is a
  refresh (§2), retrying a possibly-committed capture is idempotent — the
  retry yields `refreshed`, never a duplicate.
- **Runtime restart.** The host is stateless over the durable store, so
  re-entry needs only `health.check`. Bindings live in device state and
  survive within a browser session; §3's session reset covers restarts.

## 8. Deltas to implement (backlog seeds)

1. Shared URL-policy module in `packages/protocol`; authoritative enforcement
   in `resources.capture` normalization; `npm run sync:extension` + commit the
   vendor copy.
2. Identity-key computation, in-batch dedupe, and `created`/`refreshed`
   outcomes in `captureResources`.
3. Atomic resources-file replace and the §6 commit order (drop `appendFile`).
4. `views.reset_bindings` protocol request + `chrome.runtime.onStartup`
   wiring.
5. Remove `tabGroups` from `apps/extension/manifest.json`
   `optional_permissions`.
6. Working Set selection checklist in the panel; restore stays a pure read.
7. Tests: URL-policy table tests (protocol), dedupe/refresh and
   crash-injection atomicity tests (store), Runtime-boundary selftest, and the
   charter's real unpacked-Chrome restart/re-entry QA recorded in `qa/`.

## 9. Verification map

- `npm run check` and `npm test` — protocol and store invariants: caps, URL
  policy, dedupe/refresh, atomic write order.
- `npm run selftest:runtime` — after the `views.reset_bindings` protocol
  addition (Native Messaging path changes).
- `npm run sync:extension` — after any `packages/protocol` change; commit the
  generated vendor copy before checks.
- `npm run validate:dpps` — not required: the resource schema is unchanged;
  identity metadata lives in the `x-dunton.capture` extensions block.
- Manual, recorded in `qa/`: bind → capture (current page and selected tabs)
  → restart Chrome and the Runtime → re-enter → selective restore, in a real
  unpacked extension.

## 10. Platform-conformance notes

- No new Chrome permission is requested anywhere in this design; one unused
  permission (`tabGroups`) is removed. The Chrome MVP posture table is
  otherwise unchanged.
- The authority boundary is preserved: all durable writes and all
  authoritative validation are Runtime-side; the extension gains no storage
  and no listeners.
- One charter correction was made for coherence: the acceptance criterion
  assigning form-heavy rejection to the Runtime now names both enforcement
  layers, because the Runtime cannot observe the DOM (§5). Protections are
  unchanged.
