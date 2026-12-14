---
title: Dunton — Bookmarks and the Profile Library
type: charter
app: dunton
feature: profile-bookmark-library
delivery_status: proposed
date: 2026-08-20
surface: browser
roadmap_phase: 5
depends_on: [helium-browser-foundation]
owns_adr: [ADR-0025]
requires_adr: [ADR-0012, ADR-0020]
tags: [charter, browser, bookmarks, library, profile, retrieval, assist]
---

<!-- markdownlint-disable MD025 -->
# Bookmarks and the Profile Library
<!-- markdownlint-enable MD025 -->

## Outcome

Dunton Browser keeps the bookmark familiar and makes finding it again
markedly better. The star and `⌘D` save a normal native Chromium bookmark in
one action; a Profile-scoped Library adds a `BookmarkRecord` sidecar (why
saved, Collections, reading state, safe annotations), explained search over
everything a person actually remembers, background hygiene, and suggest-only
Library assist under a single Profile-level content-indexing opt-in.

One sentence must stay perceptibly true on every surface: **a bookmark is
Profile-local browser data, never Project knowledge.** Explicit **Capture to
Project** is the only crossing, and every normal bookmark can leave as a
standard `bookmarks.html` hierarchy that clean Chrome imports faithfully.

The normative contract is
[ADR-0025](../../decisions/ADR-0025-profile-bookmarks-and-library.md);
[RFC-0005](../../rfcs/RFC-0005-chrome-compatible-bookmarks-and-profile-library.md)
is the review history and gate record.

## Why and constraints

Where bookmarks fail today is retrieval, not saving: people remember content
and intent, not titles; organizing at save time costs effort nobody spends;
dead links and duplicates accumulate. Dunton answers with power on the find
side while the save stays Chrome-identical.

Boundaries that bind every part of this charter (ADR-0025):

- The sidecar is not a second bookmark tree. Native fields (URL, user title,
  one folder, order) are the portable projection; sidecar context never
  rewrites them, and native node IDs are never portable identity. Duplicate
  URLs are never silently collapsed; Collections are never projected as
  folders; no tag, summary, or internal ID is ever encoded into a native
  title or URL.
- Library assist suggests, never decides: one action to accept, zero to
  ignore; writes only to the sidecar, only on acceptance. No automatic
  summaries, generated taxonomy, or reorganization.
- Assist needing only native fields and sidecar metadata is always
  available; anything reading page content (drafted why-note, content
  duplicates, semantic recall) requires the Profile-level indexing opt-in
  and runs on-device.
- **Library assist is not the Steward.** It is a Profile-local assistance
  surface with its own Browser/Core context contract; bookmark suggestions,
  recall, and hygiene never route through Steward or Worker Runs.
- No Project switch, agent, re-entry surface, or default model context may
  enumerate or inherit the Profile Library.
- Off-the-record and ephemeral activity creates no persistent bookmark or
  sidecar by default; credential-bearing and sensitive URLs follow the
  existing capture safety rules.
- The ADR-0025 falsifier governs: if testing shows the Library makes people
  believe routine bookmarks are Project knowledge, Dunton defers the
  Library, never the boundary.

## In scope

- The RFC-0005 product, portability, and security gates, as the charter's
  first work: comprehension proof (Bookmark vs Collection vs Project capture
  vs tabs), save-speed parity with a stock Chromium save, HTML round-trip
  fidelity into clean Chrome plus a second Chromium target, recovery proofs
  (failed sidecar writes, native and recursive deletion, malformed URLs,
  partial export, Profile deletion), and the boundary proofs that Library
  data never reaches DPPS, Project search, Steward context, or Runs absent
  explicit capture.
- Native bookmark foundation in the browser model: create, edit, move,
  remove, import, and export — no direct profile-file writes.
- The `BookmarkRecord` sidecar: durable local ID, native-node mapping with
  revision, idempotent follow-up write, visible repair state, recoverable
  trash, and explicit **Delete everywhere**.
- The save flow: synchronous save to the last-used folder, named
  destination confirmation, optional non-blocking follow-ups (**Add note**,
  **Add to Collection**, **Read later**, **Capture to Project**), first-use
  folder choice (existing folders or a visible `Dunton` / `Inbox`), and the
  already-bookmarked case (show locations; duplicate only on explicit
  request).
- The Library surface: **Folders — portable**, **Collections — Dunton**,
  **Project captures**, and **All saved**, with search across title, URL,
  folder, note, Collection, capture status, and time saved — every result
  stating why it matched; keyword search works with assist and indexing
  disabled.
- The Profile-level content-indexing opt-in offered at first bookmark: off
  until chosen, on-device, reviewable, reversible (disabling deletes the
  index) — unlocking the drafted why-note ghost text, content-level
  duplicate detection, and semantic recall.
- Background hygiene with visible, non-destructive output: dead-link flags
  with an archive hint where available, duplicate and near-duplicate
  suggestions, long-unread indicators.
- Explicit **Capture to Project** from any Library view, producing an
  ordinary provenance-bearing Project Resource.
- Export: `bookmarks.html` generated at export time, plus groundwork for
  the honest lossless archive (native fields `exact`, sidecar context
  carried separately).

## Explicit non-goals

- The `browser-bookmarks-v1` Chrome companion. It stays separately gated by
  ADR-0025's permission, threat-model, and lifecycle review and has no
  charter; this charter changes nothing about the Dunton for Chrome MVP's
  permission posture.
- Automatic summaries, generated tags or folder taxonomy, automatic
  reorganization, or sending page content to any model outside the indexing
  opt-in.
- A cross-Profile or global bookmark pool, a fifth core object, a new
  portable Project primitive, or any DPPS change.
- Browser-history import or ambient harvesting of visited pages.
- Ingesting ephemeral or off-the-record activity into the Library
  ([ephemeral-browsing](../ephemeral-browsing/README.md)).
- Treating `bookmarks.html` as live sync, or any bidirectional Chrome sync
  promise.

## Interaction contract

| Situation | Default | Safe result |
| --- | --- | --- |
| Person stars a page | Native bookmark saved synchronously in the last-used folder; destination named | Sidecar write follows idempotently; on failure the bookmark stays ordinary and the sidecar shows repair. |
| Page already bookmarked | Locations shown; **Add to Collection** without duplicating | **Save another copy to folder…** only on explicit intent. |
| Assist suggests (why-note, folder, Collection, duplicate) | One action accepts, ignoring costs nothing | Acceptance writes the sidecar only; native fields never change. |
| Person searches | Results across native fields and sidecar — plus indexed content when opted in — each stating why it matched | Native-field keyword search works with everything disabled. |
| First bookmark on a Profile | One-time on-device indexing question, off until chosen | Disabling later deletes the local index; Incognito and sensitive-URL rules hold. |
| **Capture to Project** | Explicit Project chooser; provenance-bearing Resource | The only Profile→Project crossing; no Project surface enumerates the Library. |
| Native bookmark deleted | Sidecar detaches to recoverable trash | Notes and annotations survive until **Delete everywhere**. |
| Export | `bookmarks.html` snapshot at export time | Round-trips into clean Chrome; sidecar context travels only in the separate archive. |

## Acceptance criteria

- Comprehension research shows people distinguish Bookmark, Collection,
  Project capture, and open tabs without training — the ADR-0025 falsifier
  test passes.
- The base save is as fast and unsurprising as a stock Chromium save,
  including the already-bookmarked case.
- HTML export imports into clean Chrome and a second Chromium target with
  URLs, user titles, hierarchy, order, special characters, and duplicate
  instances intact.
- Assist can never write a native field: enforced in Browser Core, proven
  by test, not by UI convention.
- The indexing opt-in is a single Profile-level decision; disabling it
  verifiably deletes the local index.
- No Library data appears in DPPS, Project search, Steward context, or agent
  Runs absent an explicit capture; repair, trash, and Profile deletion leave
  no orphaned sidecar state.
- Every search result states why it matched.

## Verification and handoff

Run the RFC-0005 product, portability, and security gates as automated
tests plus manual checks before any queue entry; the Chrome-companion gate
belongs to its own later review. Measure: save completion time, HTML
round-trip fidelity, later retrieval and reopen rate, why-note accept/edit
rate versus ignore, and privacy/permission confusion. Collect no page
bodies, URLs, or search queries in research telemetry.

## Contract links

- [ADR-0025: Profile-local bookmarks, a Profile Library sidecar, and suggest-only Library assist](../../decisions/ADR-0025-profile-bookmarks-and-library.md)
- [RFC-0005: Chrome-compatible Bookmarks and a Profile Library](../../rfcs/RFC-0005-chrome-compatible-bookmarks-and-profile-library.md) — review history and delivery gates
- [Bookmark research note](../../research/2026-08-18-chrome-bookmarks-and-dunton-library.md)
- [Sitemap 62 — Profile Library and bookmarks](../../sitemap/browser/62-profile-library-and-bookmarks.md) — pre-charter boundary-legibility design direction; stays out of the page catalog until this charter enters the queue
- [ADR-0012: Profile-bound Browser Contexts](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [ADR-0020: Portable interchange and destination projections](../../decisions/ADR-0020-portable-interchange-and-destination-projections.md)
- [Dunton for Chrome MVP](../../product/08-dunton-for-chrome-mvp.md) — unchanged permission posture
- [Dunton Project Constitution](../../DUNTON.md)
