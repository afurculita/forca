# ADR-0025: Profile-local bookmarks, a Profile Library sidecar, and suggest-only Library assist

- **Status:** Accepted, later-stage
- **Date:** 2026-08-19
- **Source:** [RFC-0005](../rfcs/RFC-0005-chrome-compatible-bookmarks-and-profile-library.md)
  and the [bookmark research note](../research/2026-08-18-chrome-bookmarks-and-dunton-library.md)

## Context

People expect a bookmark to be a simple durable link: saved in one action,
organized in ordinary folders, and portable to another browser. Arc replaced
bookmarks with Pinned Tabs and lost that portability; Dia kept the familiar
tree. Dunton's Chrome-first extension deliberately captures selected web
Resources into Projects without reading bookmarks, and that boundary stays
right for the extension.

Dunton Browser has a broader browser-native job. Without a bookmark contract
it would blur three things: a tab (a temporary View), a Project capture
(durable, provenance-bearing work), and a personal saved link (Profile-local
browser data). The failure modes are a familiar workflow that does not exist,
Profile links leaking into Project context, and a future Chrome companion
treating broad bookmark access as ambient authority.

Where bookmarks fail today is not saving. It is finding again: people remember
content, not titles; they forget why they saved a page; organizing at save
time costs effort, so nothing gets organized; dead links and duplicates
accumulate; Reading List, bookmarks, and open-tabs-as-bookmarks are three
half-systems.

Founder direction (2026-08-19): a bookmarking experience that looks familiar,
is markedly more powerful than existing tools on retrieval, and uses
assistance thinly — suggesting, never owning.

## Decision

### Bookmark, Folder, Collection, Project capture, and View remain distinct

| Concept | Scope and job | Chrome-portable |
| --- | --- | --- |
| **Bookmark** | Profile-local normal browser link in one folder. | Yes |
| **Folder** | One location in the native ordered bookmark tree. | Yes |
| **Collection** | Profile-local many-to-many topic/effort view over bookmark records. | No |
| **Project capture** | An explicitly selected, provenance-bearing Project Resource or link. | Through the Project's normal export, never implicit bookmark export. |
| **Pin, tab group, Working Set** | Temporary View-level access and active work. | No |

A normal bookmark is **Profile-local** browser data. It can be enriched in a
Profile-scoped **Library** and explicitly captured into a Project; it never
becomes an invisible global Project record or a substitute for a Project
Resource. No Project switch, agent, Project re-entry surface, or default model
context may enumerate or inherit the Profile Library. Project association is an
explicit person action with visible provenance. Browser Core owns the native
tree and the sidecar; shared UI receives typed read models and narrow
commands, never raw Profile or Chromium objects.

### A BookmarkRecord is a sidecar, not a second bookmark tree

Every deliberate Dunton Browser bookmark creates the native Chromium bookmark
(URL, user title, one folder, order) and a minimal linked Profile
`BookmarkRecord` sidecar (why saved, Collections, reading state, safe
annotations, capture/indexing/retention/recovery state). Native creation is the
durable base action; the sidecar write is an idempotent follow-up with a
visible repair state if it cannot complete.

| Field class | Authority / rule |
| --- | --- |
| URL, user title, primary folder, order | Native bookmark projection. Preserve the raw user URL. |
| Canonical URL, fingerprint, note, Collections, status, annotations | Dunton sidecar. Canonicalization helps matching but never rewrites the link. |
| Native node ID or GUID | Host/Profile-local mapping only, never portable identity. |

The same URL in several folders is not silently deduplicated; each intentional
bookmark is its own instance. Collections are never projected as folders.
Tags, notes, summaries, and internal IDs are never encoded into a native title
or URL, and the Library never creates a folder per tag or generated topic.

### Saving stays Chrome-identical; retrieval is where the power lives

The star or `⌘D` creates the native bookmark synchronously in the last-used
folder, confirms the destination (“Bookmarked in Research › Competitors”), and
offers optional, non-blocking follow-ups: **Add note**, **Add to Collection**,
**Read later**, **Capture to Project**. On first use a person keeps existing
folders or chooses a visible `Dunton` / `Inbox` folder; nothing is hidden
under a proprietary root. An already-bookmarked page shows its locations and
offers **Add to Collection** without a duplicate; **Save another copy to
folder…** is explicit.

The Library is designed in three layers:

| Layer | Promise | Added power |
| --- | --- | --- |
| **Save** | Star → folder → done. No new concept. | Optional one-line “why” with drafted ghost text; one action to accept, none to ignore. |
| **Organize** | Folders (portable) and Collections (Dunton). Mostly unnecessary. | Suggested *existing* folder or Collection at save. No generated taxonomy, no automatic moves. |
| **Find** | Search that matches how people remember. | Title, URL, folder, note, Collection, Project capture, time saved, and — under the indexing opt-in — locally indexed page content and semantic recall. Every result states why it matched. |

Hygiene is a background service with visible, non-destructive output:
dead-link flags (with an archive hint where available), duplicate and
near-duplicate suggestions, and long-unread indicators. It never deletes,
moves, or rewrites a bookmark. Keyword search over native fields works with
assistance and indexing disabled.

### Library assist suggests, never decides — and is not the Steward

1. Assistance proposes; a person commits. Every proposal is one action to
   accept and zero to ignore.
2. Assistance writes only to the sidecar, and only on acceptance. It never
   writes native title, URL, folder, or order.
3. Assistance that needs only native fields and sidecar metadata (folder
   suggestion, URL-level duplicate) is always available. Assistance that reads
   page content (drafted note, content duplicates, semantic recall) requires
   the Profile-level content-indexing opt-in and runs on-device.
4. No automatic summaries, generated tags, generated folders, or
   reorganization.
5. Contextual resurfacing is opt-in, shows its evidence, and is limited to the
   current Profile.

**Library assist is a Profile-local assistance surface with its own
Profile-scoped context contract.** The Project Steward never receives Profile
URLs, titles, history, or page content ([Constitution](../DUNTON.md), resident
agent model); bookmark suggestions, recall, and hygiene never route through
Steward or Worker Runs. Explicit Project capture is the only bridge.

### Content indexing is one Profile-level decision

Page-content indexing is a single, visible Profile-level decision offered at
first bookmark (“Index bookmarked pages on this device so you can search their
content? Stays local.”), not a per-bookmark prompt. It is off until chosen,
on-device, reviewable in settings, reversible (disabling deletes the index),
and still honours the Incognito and sensitive-URL rules below. Any cloud model
or additional page scope is a separate explicit choice. The drafted “why” note
sits under the same opt-in because it reads page content.

### Portability is native bookmarks plus an honest archive

The required exit path is a standard `bookmarks.html` hierarchy preserving
folder, title, URL, and order, generated at export time. It is a user-driven
snapshot import into another browser, not a live sync promise or a second
mutable source of truth. An optional lossless Dunton bookmark archive may later
carry the HTML plus an inspectable manifest and versioned sidecar records; it
states fidelity honestly — native fields `exact` in HTML, sidecar context
carried by the archive rather than silently lost. Chrome's private profile
`Bookmarks` storage is never written by Dunton.

### Dunton for Chrome stays out of bookmarks until separately approved

The current extension keeps `bookmarks` out of its permissions; **Capture to
Project** remains its low-permission route. A future `browser-bookmarks-v1`
capability may be proposed only after a dedicated permission, threat-model,
and lifecycle review. It must require the user-visible `bookmarks` permission
and explain its breadth; let the person choose a native destination; identify
roots through `folderType` and `syncing`, never names or fixed IDs; persist a
local outbox, mapping, idempotency, and repair state rather than relying on a
running MV3 service worker; and use Native Messaging only as the authenticated
bridge to the local Runtime, never as access to Chrome profile files. An
external Chrome mirror is a **Profile-local host mirror**, not an ADR-0020
Destination Binding; it borrows ADR-0020's explicit-target, mapping, drift,
repair, and detach discipline without becoming DPPS state or a sync peer. Its
first safe direction is Dunton → Chrome.

### Privacy, recovery, and deletion

- Bookmarking alone does not capture referrers, search queries, cookies,
  sessions, credentials, or browsing history; page text is indexed only under
  the Profile-level opt-in, on-device.
- Incognito/off-the-record activity creates no persistent Bookmark or sidecar
  by default.
- Credential-bearing, authentication, payment, administrative, and form-heavy
  pages follow the existing capture safety rules; a safe bare bookmark is
  offered only when it does not preserve a sensitive URL.
- If native creation succeeds but sidecar enrichment fails, the bookmark stays
  usable and the sidecar enters a visible repair state.
- Removing a native bookmark detaches or moves the sidecar to recoverable
  trash; “Delete everywhere” is explicit.

### Amendment (2026-08-20): Library placement, save-vocabulary question registered open, and companion/export fidelity (Claude Design boards 4a–4h)

The design boards materialized this ADR's page-anatomy questions. One question
is deliberately left open; the rest sharpen the accepted model above.

- **The Library lives in the rail, not a separate page.** Folders remain the
  portable native tree; Collections render as filters layered under a folder,
  never a second, competing tree. The two earlier full-page Library framings
  are retired: both put "a sheet of reading in front of a person" where a
  rail-anchored view keeps the Library beside the work instead.
- **Save vocabulary — registered open, not resolved.** Two verbs, **bookmark**
  and **keep** (board 4a), versus one ladder of save intensity (board 4b),
  remain a live open question. Neither wins here; this ADR and page 62 keep
  both live until a future round decides.
- **Export fidelity vocabulary (board 4f).** Export produces two artifacts —
  the required `bookmarks.html` snapshot and, where the optional lossless
  archive exists, its manifest — and every field in each must be labelled
  **exact**, **transformed**, or **omitted**. This sharpens rather than
  replaces the Portability section above; it is the same fidelity promise, in
  the boards' own words.
- **Chrome companion default (board 4g).** Until a dedicated permission review
  ships `browser-bookmarks-v1`, the companion mirror stays **off by default**;
  wherever its permission is requested, the UI quotes the Chrome `bookmarks`
  permission sentence **verbatim** rather than paraphrasing it.
- **Drift queue states (board 4h).** A companion mirror's drift queue has
  exactly three states — **drift**, **pending**, **removed** — with no fourth
  state and no silent auto-resolution between them.

This does not reopen the Bookmark/Folder/Collection/Project-capture/View table
above, and it adds no DPPS schema, Runtime API, or sitemap-catalog entry; it is
page-anatomy-adjacent detail the boards settled while page 62 stayed
pre-charter.

### Amendment 2026-11-04: Library finds everything you kept, in one panel beside the work

Founder decisions after round 6 and its debate
(`.work/shape-presets/everything-synthesis.md`). They add to the decisions
above; they do not rewrite them.

- **One place for everything you kept.** The Profile Library grows. On screen
  it is **Library**. It is the one place to find what you chose to keep, make
  or add, in one Profile, across all its spaces: bookmarks, kept pages, notes,
  accepted Decisions, attached files, saved Threads and adopted Run outputs.
  Skills and Workshop/Craft items sit behind a filter. Accepted Instructions
  show in search; editing one opens that Project's Knowledge
  ([ADR-0035](ADR-0035-instructions-are-memory-and-project-parts.md)). Library
  is a view over records that already exist, not a new object.
- **What stays out.** Browsing history, open tabs, Working Sets, raw Run logs,
  pending proposals, expired Glances, and downloads you never kept or
  attached. History and the Glance archive keep their own pages.
- **The boundary holds.** Library never shows another Profile's items, counts
  or thumbnails. It is never model context on its own. Listing a bookmark
  beside a Project capture gives that Project no access to it; the rule above
  that no Project switch, agent, re-entry surface or default model context may
  enumerate the Profile Library still binds. Items from a Banking space never
  appear in shared previews or suggestions.
- **One panel beside the work.** Library opens from the space-label menu or
  ⌘K. It has no icon at rest; a quiet link appears after the first keep. An
  **Expand** action widens the same panel in place and keeps the query,
  filters, selection and scroll. There is no Library tab and no separate
  manage view. Results are grouped by scope first: this space, other spaces,
  your bookmarks. A full page is a fallback only if testing shows it finds
  things better.
- **Downloads.** The Downloads page stays
  ([sitemap 61](../sitemap/browser/61-project-aware-downloads.md)). A download
  joins Library only when you keep it or attach it. A **Search Downloads**
  line is always shown beside Library results and carries the query over.
- **Four places, one sentence each.** Home resumes work. Knowledge understands
  one Project. Library finds a thing when you forgot its home. History shows
  where you went.
- **Why "beside the work" still holds.** The 2026-08-20 amendment retired the
  full-page Library because a page puts "a sheet of reading in front of a
  person". That reason is stronger now. Library exists to find a thing and go
  back to the page you were on. Expand gives room to compare without leaving
  that page, so the trip back stays one step.
- **Proposed test.** 500 mixed items, at 960 and 1440 px wide. Find
  yesterday's PDF, compare similar files, and return to the page you were
  working on. The falsifier under Consequences still stands.

This adds no DPPS schema and no Runtime API. Page 62 stays pre-charter.

## Consequences

- This is an accepted later-stage model. It adds no DPPS schema, Runtime API,
  feature-queue item, sitemap page, or change to the Dunton for Chrome
  permission posture.
- The RFC-0005 delivery gates — product/interaction, browser/portability,
  Chrome companion, security/policy — are the preconditions for a feature
  charter. The explicit falsifier stands: if a Profile Library makes people
  believe routine bookmarks are Project knowledge, if its privacy boundary
  cannot stay legible, or if HTML export cannot retain basic fidelity, Dunton
  keeps explicit Project capture and defers the Library.
- The Profile now explicitly owns bookmarks and the Profile Library; the
  constitution, glossary, and domain model are amended accordingly.
- Library assist needs its own Browser/Core context contract, and durable
  Profile-sidecar storage and lifecycle need an explicit Browser/Core contract,
  before implementation. Any portable format evolution needs DPPS/ADR work.
- Semantic recall moves forward from the research note's last “trusted
  intelligence” step to a v1 opt-in capability.
- Open for the feature charter: the recoverable-trash window after native
  deletion, and whether lossless Library export is an independent
  browser-profile archive contract rather than a DPPS extension.

## What this does not change

- [ADR-0004](ADR-0004-profile-project-view-run.md): four core objects; no
  fifth object and no global bookmark pool.
- [ADR-0012](ADR-0012-profile-bound-browser-contexts-and-routing.md):
  Profile-local browser storage stays distinct from Project state.
- [ADR-0020](ADR-0020-portable-interchange-and-destination-projections.md):
  an external Chrome mirror is not a Destination Binding.
- The Dunton for Chrome MVP permission posture, DPPS v0.1, the delivery
  queue, and the Steward context rules.
