---
title: Chrome-Compatible Bookmarks and a Profile Library
type: rfc
surface: browser
status: accepted-as-adr-0025
date: 2026-08-19
review: claude-accepted-model-direction
series: RFC-0005
---

# RFC-0005: Chrome-compatible Bookmarks and a Profile Library

> **Disposition:** Accepted as
> [ADR-0025: Profile-local bookmarks, a Profile Library sidecar, and suggest-only Library assist](../decisions/ADR-0025-profile-bookmarks-and-library.md)
> (accepted, later-stage). This RFC is retained as the reviewed proposal;
> ADR-0025 is the normative decision. The delivery gates below are now the
> preconditions for a feature charter. Acceptance does not by itself add a
> DPPS schema, Runtime API, feature-queue item, or any change to the current
> Dunton for Chrome permission posture; durable Profile-sidecar storage and
> the Library-assist context contract still need explicit Browser/Core work.

> **Boundary:** A normal browser bookmark is **Profile-local** browser data.
> It can be enriched in a Profile-scoped Library and explicitly captured into a
> Project, but it must never become an invisible global Project record or a
> substitute for a Project Resource.

## Executive proposal

Dunton Browser should treat **Bookmark** as a familiar, portable browser
primitive and add a Profile-scoped **Library** around it:

```text
normal native Chromium bookmark
  URL · user title · one folder · order
          ↕ stable local mapping
Profile BookmarkRecord sidecar
  why saved · Collection(s) · reading state · safe annotations
          ↕ explicit human action only
Project Resource / provenance-bearing capture
```

Every deliberate Dunton Browser bookmark creates both the native bookmark and
a minimal linked `BookmarkRecord`. The native bookmark remains an ordinary
bookmark that can leave through standard `bookmarks.html`; the sidecar makes it
easier to recall and use in Dunton without forcing Chrome-specific limits into
the Project model. `bookmarks.html` is generated at export time, not maintained
as a second mutable bookmark file on every save.

The familiar action stays familiar: the star and `⌘D` say **Bookmark**, save
immediately, and confirm the normal folder. Dunton then offers optional,
non-blocking context: **Add note**, **Add to Collection**, **Read later**, or
**Capture to Project**.

The power is on the find side, not the save side. Search matches how people
remember a page—note, Collection, time saved, and, under a single
Profile-level opt-in, locally indexed page content—and every result says why
it matched. Assistance only ever suggests; it never owns the data (§ 4).

For an existing external Chrome installation, this is later, opt-in companion
work—not part of the current extension MVP. It requires Chrome's broad
`bookmarks` permission and must use the supported `chrome.bookmarks` API. It
must never write a Chrome profile's private `Bookmarks` file.

## Context

Dunton's Chrome-first wedge deliberately captures selected web Resources into
Projects without reading browser history or bookmarks. That boundary remains
right for an adoption-first extension: a captured Resource is durable Project
work, while a tab is a temporary View.

The future Dunton Browser has a broader browser-native job. People expect a
bookmark to be a simple durable link, easy to organize in normal folders and
easy to take to another browser. Arc's desktop substitution of Pinned Tabs
made bookmarking less conventional and less portable; Dia has retained the
familiar bookmark tree, folders, bulk actions, and search. Dunton can preserve
that trust while adding selected context rather than another static folder
manager. The relevant external evidence and source limits are collected in
the [bookmark research note](../research/2026-08-18-chrome-bookmarks-and-dunton-library.md).

The design has to hold several existing truths at once:

- A **Profile** owns browser identity, normal browser storage, and bookmarks.
- A **Project** owns durable selected work, including explicitly captured web
  Resources, but never raw Profile data or a hidden browser-wide pool.
- A **View** owns tabs, pins, groups, and current working state, not a
  permanent bookmark substitute.
- A generic external destination is a bounded **projection**, not a
  bidirectional sync peer just because both systems have a bookmark tree.

## Problem

Without a native bookmark contract, Dunton risks treating a tab, a Project
capture, and a personal saved link as the same thing. That creates three bad
outcomes:

1. A person cannot use a familiar bookmark workflow or reliably leave with
   links that other Chromium browsers understand.
2. Ordinary personal or Profile-level saved links leak into a Project's
   portable context without an intentional capture.
3. A future Chrome companion is tempted to treat a private profile file or
   broad bookmark access as ambient authority.

The goal is not to build a global project-management library. It is to make a
saved link trustworthy, easy to revisit, and obviously scoped.

## Scope and invariants

### 1. Bookmark, Collection, Project capture, and View remain distinct

| Concept | Scope and job | Chrome-portable |
| --- | --- | --- |
| **Bookmark** | Profile-local normal browser link in one folder. | Yes |
| **Folder** | One location in the native ordered bookmark tree. | Yes |
| **Collection** | Profile-local many-to-many topic/project view over bookmark records. | No |
| **Project capture** | An explicitly selected, provenance-bearing Project Resource or link. | Through the Project's normal export, never implicit bookmark export. |
| **Pin, tab group, Working Set** | Temporary View-level access and active work. | No |

No action may silently turn every Profile bookmark into Project knowledge. No
Project switch, agent, Project re-entry surface, or default model context may
enumerate or inherit the Profile Library. Project association is an explicit
person action with visible provenance. Browser Core owns both the native tree
and the Profile-sidecar; shared UI receives typed read models and narrow
commands, never raw Profile or Chromium objects.

Any assistance over the Library is a **Profile-local Library assist**, not the
Project Steward. The Steward never receives Profile URLs, titles, history, or
page content ([Constitution](../DUNTON.md), resident agent model), so bookmark
suggestions, recall, and hygiene run under their own Profile-scoped context
contract and never route through Steward or Worker Runs. Explicit Project
capture remains the only bridge.

### 2. A BookmarkRecord is a sidecar, not a second bookmark tree

The implementation may eventually use a local typed record similar to the
following, but this RFC does **not** adopt a schema. Native bookmark creation
is the durable base action; a sidecar write is an idempotent follow-up with a
visible repair state if it cannot complete:

```text
BookmarkRecord
  id: durable local Dunton ID
  profile_ref: opaque Browser Core reference
  native_ref: host-local bookmark node reference + mapping revision
  original_url: exact user-saved URL
  canonical_url / content fingerprint: optional matching aid
  context: note, Collections, reading state, annotation references
  policy: capture / indexing / retention / recovery state
```

Field responsibility is deliberate:

| Field class | Authority / rule |
| --- | --- |
| URL, user title, primary folder, order | Native bookmark projection. Preserve the raw user URL. |
| Canonical URL, fingerprint, note, Collections, status, annotations | Dunton sidecar. Canonicalization helps matching but never rewrites the link. |
| Native node ID or GUID | Host/Profile-local mapping only, never portable identity. |

The same URL can appear in several native folders with different titles. It
must not be silently deduplicated. Dunton may offer a duplicate suggestion and
can share extracted page metadata internally, but each intentional bookmark is
retained as its own instance.

Collections must not be projected as folders: a bookmark has one native parent
and a Collection may have many members. Tags, notes, summaries, and internal
IDs must never be encoded into a bookmark title or URL, and the Library must
not create a native folder for each tag or generated topic.

### 3. Browser interactions stay calm and immediate

In Dunton Browser:

1. The star or `⌘D` creates the normal bookmark synchronously in the
   last-used native folder.
2. The confirmation identifies the destination, for example: “Bookmarked in
   Research › Competitors.”
3. The compact follow-up optionally offers a note, Collection, reading state,
   or Project capture. Nothing blocks the base save.

On first use, a person may keep their existing folders or choose a visible
`Dunton` / `Inbox` folder. Dunton must not silently hide all bookmarks under a
proprietary root. When a page is already bookmarked, the interface shows its
locations and offers **Add to Collection** without creating a duplicate;
**Save another copy to folder…** is explicit.

The Library presents **Folders — portable**, **Collections — Dunton**, and
**Project captures** as visibly different views. Search ranks direct title,
URL, folder, note, Collection, and Project matches first, and explains why a
result appeared. Semantic recall (§ 4) is opt-in assistance, not the only way
to retrieve a link.

### 4. Retrieval is where the power lives; assistance suggests, never decides

Saving stays Chrome-identical. The differentiated value is finding a bookmark
again, so the Library is designed in three layers:

| Layer | Promise | Added power |
| --- | --- | --- |
| **Save** | Star or `⌘D` → folder → done. No new concept. | Optional one-line "why" with drafted ghost text; accept with one action, ignore at no cost, never blocks. |
| **Organize** | Folders (portable) and Collections (Dunton). Mostly unnecessary. | Suggested *existing* folder or Collection at save. No generated taxonomy, no automatic moves. |
| **Find** | Search that matches how people remember. | Title, URL, folder, note, Collection, Project capture, time saved, and—when content indexing is enabled—locally indexed page content and semantic recall. Every result states why it matched. |

Hygiene is a background service with visible, non-destructive output:
dead-link flags (with an archive hint where available), duplicate and
near-duplicate suggestions, and long-unread indicators. None of it deletes,
moves, or rewrites a bookmark.

Assistance rules:

1. Assistance proposes; a person commits. Every proposal is one action to
   accept and zero actions to ignore.
2. Assistance writes only to the sidecar, and only on acceptance. It never
   writes native title, URL, folder, or order.
3. Assistance that needs only native fields and sidecar metadata (folder
   suggestion, URL-level duplicate) is always available. Assistance that reads
   page content (drafted note, content duplicates, semantic recall) requires
   the Profile-level content-indexing opt-in in § 7 and runs on-device.
4. No automatic summaries, generated tags, generated folders, or
   reorganization. A tree that moves by itself is worse than a dumb tree.
5. Contextual resurfacing ("you saved three pages about this site") is
   opt-in, shows its evidence, and is limited to the current Profile.

This deliberately pulls semantic recall forward from the research note's later
"trusted intelligence" step: without it the Library is a tidier Chrome; with
it there is a reason to switch. Keyword search over native fields must still
work with assistance and indexing disabled.

### 5. Portability is native bookmarks plus a clear archive

The required exit path is a standard `bookmarks.html` hierarchy that preserves
the portable bookmark fields: folder, title, URL, and order. Chrome documents
HTML import/export as its bookmark handoff route. It is a user-driven snapshot
import, not a live Chrome Sync promise or a second mutable local source of
truth. [Chrome import/export help](https://support.google.com/chrome/answer/96816?hl=en).

The optional lossless Dunton bookmark archive is separate. It may later contain
the HTML, an inspectable manifest, and versioned sidecar records. It must state
the fidelity honestly: native bookmark fields are `exact` in HTML where the
destination supports them; notes, Collections, annotations, and other sidecar
context are carried by the Dunton archive rather than silently lost.

Chrome's private profile `Bookmarks` storage is not an interchange format. It
contains internal integrity and sync behavior and must not be modified by an
external Dunton process. Dunton Browser uses its own native bookmark model;
the extension uses supported APIs only. [Chromium bookmark storage](https://chromium.googlesource.com/chromium/src/+/HEAD/components/bookmarks/browser/bookmark_storage.cc),
[Chrome Bookmarks API](https://developer.chrome.com/docs/extensions/reference/api/bookmarks).

### 6. Dunton for Chrome remains a later, separately approved capability

The current extension keeps `bookmarks` out of its permissions and must
continue to do so. **Capture to Project** is the correct low-permission route
in the shipped Chrome MVP.

A future `browser-bookmarks-v1` capability may be proposed only after a
dedicated permission, threat-model, and lifecycle review. It must:

- require the user-visible `bookmarks` permission; Chrome labels it “Read and
  change your bookmarks”; [Chrome permission list](https://developer.chrome.com/docs/extensions/reference/permissions-list)
- explain that Chrome grants broad tree access even if Dunton restricts the
  product behavior to a chosen destination folder;
- let the person choose a native destination rather than hard-code a folder;
- use `folderType` and `syncing`, not root display names or fixed IDs, because
  current Chrome can expose distinct local and account-synced roots;
- persist a local outbox, mapping, idempotency state, and repair status rather
  than relying on a running MV3 service worker; and
- use Native Messaging only as the narrowly authenticated bridge to the local
  Runtime, never as access to Chrome profile files.

Chrome Sync remains user-controlled. Dunton cannot force a mirrored bookmark
into a person's Google account. [Chrome bookmark-sync guidance](https://developer.chrome.com/blog/bookmarks-sync-changes),
[Chrome Sync help](https://support.google.com/chrome/answer/165139?hl=en).

An external Chrome mirror is a **Profile-local host mirror**, not a
Destination Binding under ADR-0020: Destination Bindings are Project/Domain
owned and portable, whereas browser bookmarks must remain Profile-local. It
borrows ADR-0020's useful discipline—an explicit selected target, named mapping
and baseline, visible drift, repair, detach, and no hidden last-write-wins
rule—without becoming DPPS state or a sync peer. Its first safe direction is
Dunton → Chrome.

### 7. Privacy, recovery, and deletion are product requirements

- Bookmarking alone does not capture referrers, search queries, cookies,
  sessions, credentials, or browsing history. Page text is indexed only under
  the Profile-level opt-in below, and only on-device.
- Incognito/off-the-record activity does not create persistent Bookmarks or
  sidecar records by default.
- Credential-bearing, authentication, payment, administrative, and form-heavy
  pages remain subject to the existing capture safety rules; a safe bare
  bookmark can be offered only when it does not preserve a sensitive URL.
- Page-content indexing is one visible Profile-level decision offered at
  first bookmark (“Index bookmarked pages on this device so you can search
  their content? Stays local.”), not a per-bookmark prompt. It is off until
  chosen, on-device, reviewable in settings, reversible (disabling deletes the
  index), and still honours the Incognito and sensitive-URL rules above. Any
  cloud model or additional page scope is a separate explicit choice.
- If native bookmark creation succeeds but sidecar enrichment fails, the
  normal bookmark remains usable and the sidecar enters a visible repair
  state.
- Removing a native bookmark detaches or moves the sidecar to recoverable
  trash. It does not instantly erase notes and annotations. “Delete
  everywhere” is explicit.

## Options considered

| Option | Assessment |
| --- | --- |
| **A — Native Profile bookmark + Profile sidecar + explicit Project capture** | **Recommended.** Preserves browser expectations, portability, context boundaries, and a useful richer layer. |
| B — Keep only Project Resource capture | Correct for the extension MVP, but insufficient for a first-party browser's normal bookmark promise. |
| C — Replace bookmarks with Pins, tab groups, or sessions | Reject. These are Views and become a poor portability contract. |
| D — Make every bookmark a Project Resource | Reject. It leaks Profile scope into Projects and turns a low-friction action into a Project assignment. |
| E — Use raw Chrome profile-file writes for migration/mirroring | Reject. Unsafe, unsupported, and vulnerable to sync/storage changes. |
| F — Call a selected external Chrome tree a bidirectional sync peer | Reject. It cannot preserve IDs, revisions, tombstones, conflict semantics, or full sidecar data. |

## Delivery gates and acceptance criteria

This RFC schedules no implementation. Before a feature charter is created,
the work must meet all of the following (carried into ADR-0025).

### Product and interaction proof

1. Test that people distinguish Bookmark, Collection, Project capture, and
   active tabs without added training.
2. Demonstrate that the base bookmark action is as fast and unsurprising as a
   normal Chromium save, including the already-bookmarked case.
3. Validate that the optional “Why save this?” note and later retrieval are
   more useful than generic automatic summaries, without turning the surface
   into a noisy global library.
4. Show that explained results and opt-in semantic recall raise later
   retrieval and reopen rate over native-field search alone, and that the
   drafted “why” ghost text is accepted or edited rather than ignored.

### Browser and portability proof

1. In a Dunton Browser host proof, create, edit, move, remove, import, and
   export native bookmarks through the browser model; do not use direct profile
   file writes.
2. Import the generated HTML into clean Chrome and a second Chromium target;
   verify URLs, user titles, hierarchy, order, special-character handling, and
   duplicate instances.
3. Define a versioned, inspectable sidecar/archive format before promising
   lossless rich-context export. If any part becomes portable Project state,
   evolve DPPS schemas, examples, changelog, migration, and conformance
   together.
4. Prove recovery for failed sidecar writes, native deletion, recursive folder
   deletion, malformed/unsupported URLs, partial export, and Profile deletion
   without leaving orphaned Profile-sidecar state.

### Chrome companion proof

1. Keep this separate from the existing MVP and test informed consent for the
   broad `bookmarks` permission.
2. Verify destination selection against local/account roots, root lifecycle
   events, extension restart, offline retry, revoke/uninstall, and Chrome Sync
   disabled/enabled states.
3. Produce a visible drift, detach, repair, and deletion policy before any
   recurring mirror can be enabled.

### Security and policy proof

1. Verify that a bookmark does not grant page-content, history, cookie,
   credential, model, or external-write authority.
2. Test blocked/unsafe URL handling, Incognito behavior, and safe recovery
   without exposing sensitive bookmarks in browser or Project surfaces.
3. Confirm that Profile-level Library data never appears in DPPS, Project
   search, Steward context, or agent Runs absent an explicit selected capture
   and ordinary Run/egress grants.
4. Confirm that Library assist runs under its own Profile-scoped context
   contract, that assistance never writes native fields, and that disabling
   content indexing removes the local index.

**Explicit falsifier:** if testing shows that a Profile-scoped Library makes
people believe routine bookmarks are Project knowledge, if its privacy boundary
cannot remain legible, or if standard HTML export cannot reliably retain basic
bookmark fidelity, Dunton should retain explicit Project capture and defer the
Library rather than ship a misleading replacement.

## Non-goals

- Changing the current Dunton for Chrome MVP's permission posture or adding
  `bookmarks` to it.
- Browser-history import, background harvesting, silent Project inference, or
  automatic capture of every page a person visits.
- A generic cross-Profile/global bookmark pool, a fifth core object, or a new
  portable Project primitive.
- AI-generated folder taxonomy, automatic page summarization, automatic
  reorganization, or sending a bookmarked page to any model—local or
  cloud—absent the Profile-level indexing opt-in.
- Direct editing of Chrome profile files, automatic Chrome Sync enrollment, or
  a claim that browser HTML import is a live synchronization mechanism.
- A bidirectional Chrome sync promise before a separately accepted conflict,
  deletion, mapping, receipt, and security model exists.
- Changing DPPS v0.1 or the delivery queue through this RFC.

## Review questions

1. Is the Profile-scoped Library the right scope for a rich bookmark sidecar,
   or should Dunton Browser initially offer only conventional bookmarks plus
   explicit Project capture?
2. Is a visibly selected `Dunton` / `Inbox` folder helpful enough to offer at
   first use, or should the first version always use existing native folders?
3. What is the smallest sidecar feature set that makes later recall meaningfully
   better: note only, or note plus Collections and reading state?
4. Is recoverable detachment the correct default after native deletion, and how
   long should the trash/recovery window last?
5. Is an external Chrome companion worthwhile given the permission warning, or
   is a polished HTML export sufficient until Dunton Browser is established?
6. Does lossless export of Profile Library records deserve an independent
   browser-profile archive contract rather than a DPPS extension?
7. Is local page-content indexing a first-run Profile-level decision
   (recommended) or a per-bookmark choice, and does the drafted “why” note
   belong under the same opt-in?

## Related contracts and evidence

- [Bookmark research note](../research/2026-08-18-chrome-bookmarks-and-dunton-library.md)
  — source-backed product and technical analysis.
- [Dunton Project Constitution](../DUNTON.md) — Profile / Project / View / Run
  boundaries, portability, and context constraints.
- [Dunton for Chrome MVP](../product/08-dunton-for-chrome-mvp.md) — current
  permission and explicit-capture boundary.
- [Browser-first platform architecture](../architecture/07-browser-first-platform.md)
  — host-specific browser adapters over shared Project logic.
- [ADR-0001: Use Chromium as the browser base](../decisions/ADR-0001-use-chromium.md)
  — Chromium compatibility does not imply automatic Google-service/Sync
  compatibility.
- [ADR-0012: Profile-bound Browser Contexts and safe link handoff](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
  — Profile-local browser storage is distinct from Project state.
- [First run and import](../sitemap/browser/00-first-run-and-import.md) and
  [Profile import assistant](../sitemap/browser/42-profile-import-assistant.md)
  — bookmark import is explicit Profile-local browser onboarding.
- [Portable interchange and destination projections](../architecture/13-portable-interchange-and-destination-projections.md)
  and [ADR-0020](../decisions/ADR-0020-portable-interchange-and-destination-projections.md)
  — exit-artifact and drift/recovery principles, while this RFC deliberately
  avoids turning a Profile-local mirror into a Destination Binding or assumed
  sync peer.
