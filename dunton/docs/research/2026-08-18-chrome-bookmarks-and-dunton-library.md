---
title: Chrome-compatible bookmarks and a Dunton Library
type: strategic-research-note
app: dunton
status: graduated-to-adr-0025
completed: 2026-08-18
tags: [research, browser, bookmarks, portability, library, chrome]
---

# Chrome-compatible bookmarks and a Dunton Library

## Executive call

Dunton should retain **Bookmark** as a familiar, portable browser action, then
make the surrounding **Library** useful in a way a conventional folder tree
cannot be.

> A bookmark answers *where is this page?* Dunton should also preserve *why
> did I save it, what does it relate to, and how will I find it again?*

Every deliberate Dunton Browser bookmark should therefore create two linked
records:

1. a normal native Chromium bookmark with the URL, user title, folder, and
   order a person can take to another browser; and
2. a small, Profile-scoped Dunton `BookmarkRecord` sidecar that can hold
   context and a stable mapping without changing the browser bookmark into a
   proprietary object.

The portable exit path is a standard `bookmarks.html` export, plus an optional
lossless Dunton bookmark archive for the sidecar. Chrome documents HTML as the
bookmark import/export path; Chrome's on-disk `Bookmarks` profile file is an
internal implementation detail, not an interchange contract. Do **not** write
that profile file directly. [Chrome import/export help](https://support.google.com/chrome/answer/96816?hl=en),
[Chromium bookmark storage](https://chromium.googlesource.com/chromium/src/+/HEAD/components/bookmarks/browser/bookmark_storage.cc).

This is a research and product-input note. It does not change the Product
Constitution, accepted ADRs, DPPS, the Chrome MVP permission posture, or an
implementation queue.

## Why this is a better synthesis

Arc's desktop model historically replaced bookmarks with Pinned Tabs, and its
help center still says desktop Pinned/Favorite tabs have no export option. Dia
has kept familiar bookmarks, folders, bulk save, and bookmark search. Dunton
should match the confidence of the latter without merely recreating a static
folder manager. [Arc on bookmarks](https://resources.arc.net/hc/en-us/articles/19400407903767-Where-are-Bookmarks),
[Arc export limitation](https://resources.arc.net/hc/en-us/articles/25583851606039-How-Do-I-Export-my-Pinned-and-Favorite-Tabs-in-Arc-to-Another-Browser),
[Dia bookmark actions](https://www.diabrowser.com/changelog/1-1-0),
[Dia bookmark search](https://www.diabrowser.com/changelog/1-7-0).

The distinctive Dunton version is not “AI bookmarks.” It is a durable,
inspectable bookmark plus selective, project-aware context:

| Need | Dunton object / behavior | Portable to Chrome |
| --- | --- | --- |
| Return to a URL | **Bookmark** in a normal browser folder | Yes |
| Organize one bookmark in a conventional tree | **Folder**; one primary location | Yes |
| Connect a source to several topics or efforts | **Collection**; Profile-local, many-to-many view | No |
| Preserve why it mattered | note, status, selected-text annotation, and provenance in the sidecar | No |
| Make it durable Project work | explicit **Capture to Project** Resource / link | Through the Project's existing export, not implicit bookmark sync |
| Keep work open now | Working Set, tab group, or Pin | No; these remain View-level conveniences |

This deliberately preserves the existing distinction between **Profile**,
**Project**, **View**, and **Run**. A general bookmark belongs to the browser
Profile that owns its normal identity and bookmark tree. A page becomes
portable Project knowledge only when a person explicitly captures or links it
to a Project. A tab, Pin, and session remain temporary Views rather than
surrogate bookmarks.

## Product model

```text
Profile Bookmark Library
  Native Chromium bookmark
    URL · title · folder · order · native node identity
  ↕ mapped by a stable Dunton BookmarkRecord ID
  Dunton BookmarkRecord sidecar
    note / “why” · tags · Collections · reading state
    optional annotation · safe capture metadata · privacy state

Project Library
  explicit Resource capture or provenance-bearing link to a BookmarkRecord
```

The sidecar should not be a hidden global Project database. It is visibly
Profile-scoped: for example, “Personal Bookmarks” and “Work Bookmarks” stay
separate because their browser Profiles are separate. An explicit capture into
a Project creates the ordinary Project Resource/provenance relationship; it
does not move browser identity, sessions, or raw Profile state into DPPS.

### Field ownership and mapping

One logical save must not become two independent masters. Use a durable Dunton
ID and clear field responsibility:

| Field | Owner / behavior |
| --- | --- |
| URL, user title, primary folder, order | normal native bookmark projection; preserve the raw user URL |
| canonical URL or content fingerprint | Dunton-only aid for matching and duplicate suggestions; never destructively replace the raw URL |
| note, tags, Collections, status, annotations, selected Project context | Dunton sidecar only |
| native bookmark ID / GUID | Profile-local mapping detail; never portable identity |

The same URL may be saved more than once with different titles or folders, so
URL cannot be identity. Dunton may show a duplicate suggestion, but it must
not silently collapse separate bookmarks. Collections are intentionally not
projected as folders: a Chrome bookmark can have one parent, while a Dunton
Collection can have several. Never encode tags, summary text, or Dunton IDs in
the native title or URL, and never create a folder per tag or AI topic.

Chrome's public bookmark model is an ordered folder tree. Its extension API
supports bookmark creation, lookup, moving, removal, and event observation,
but `update()` supports only title and URL. Richer context therefore belongs in
a sidecar. [Chrome Bookmarks API](https://developer.chrome.com/docs/extensions/reference/api/bookmarks).

## Interaction: ordinary first, richer only when wanted

In Dunton Browser, the star and `⌘D` should remain a fast **Bookmark** action:

1. Save the native bookmark immediately in the last-used folder.
2. Confirm the familiar result: “Bookmarked in Research › Competitors.”
3. Offer optional additions without blocking the save: **Add note**, **Add to
   Collection**, **Read later**, or **Capture to Project**.

On first use, let a person choose to use existing folders or create a visible
`Dunton` / `Inbox` folder. Do not silently place all bookmarks in a proprietary
root. For an existing bookmark, show where it lives; offer “Add to Collection”
without making a duplicate, and “Save another copy to folder…” only when that
is the person's explicit intent.

The Library should show the two organizational systems plainly:

- **Folders — portable:** the native browser tree.
- **Collections — Dunton:** Profile-local project/topic views with
  many-to-many membership and smart filters.
- **Project captures:** Resources intentionally made part of a Project.
- **All saved:** a searchable view where results say why they matched (title,
  URL, note, Collection, Project, or locally indexed content).

The small optional “Why save this?” note is likely the highest-value first
enrichment. AI summaries, semantic recall, and resurfacing are later opt-in
assistance; they must never be required to find a link or silently receive
page content.

## Chrome compatibility and the two host paths

### Dunton Browser

Because Dunton Browser is Chromium-based, it should create and observe normal
bookmarks through the browser's own bookmark model. This gives expected folder
behavior and makes standard export straightforward. It should still provide a
tested `bookmarks.html` export; Chromium's private profile storage is neither a
safe migration promise nor a replacement for it.

### Dunton for Chrome

The current Chrome MVP explicitly does **not** request `bookmarks` permission
or collect browser bookmarks. Preserve that boundary. Its existing **Capture
to Project** flow remains the correct low-permission first loop.

A later, separately approved `browser-bookmarks-v1` capability could mirror
into a person's selected Chrome Profile. It would require Chrome's conspicuous
“Read and change your bookmarks” permission, so it must be optional, explain
the scope, and remain disabled by default. The extension should call the
supported `chrome.bookmarks` API, persist a retryable outbox/mapping in the
local Runtime, and use Native Messaging only as the bridge to Dunton—not as a
way to read or modify Chrome profile files. [Chrome permission list](https://developer.chrome.com/docs/extensions/reference/permissions-list),
[Native Messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging).

Recent Chrome versions can expose separate local and account-synced
Bookmarks Bar / Other Bookmarks roots. A companion must let the person choose
the destination, identify roots through `folderType` and `syncing` rather than
names or hard-coded IDs, and handle roots appearing or disappearing. Chrome
Sync remains the person's choice; Dunton cannot force an item into their Google
account. [Chrome bookmark-sync guidance](https://developer.chrome.com/blog/bookmarks-sync-changes),
[Chrome Sync help](https://support.google.com/chrome/answer/165139?hl=en).

The externally mirrored bookmark is a **Profile-local host mirror**, not a
literal Destination Binding under ADR-0020: Destination Bindings are
Project/Domain-owned and portable, while browser bookmarks remain
Profile-local. It should borrow the same useful discipline—explicit selected
target, named mapping/baseline, visible drift, repair, detach, and no hidden
last-write-wins behavior—without becoming DPPS state or a sync peer. Its safe
default is one-way Dunton → Chrome; a future two-way experience requires a
separately specified conflict, deletion, and review contract.

## Exit, recovery, and privacy promises

The feature should make two precise promises:

1. **Every normal Dunton bookmark can leave as a Chrome-compatible HTML
   bookmark hierarchy.** It preserves the portable fields: folder, title, URL,
   and order.
2. **Richer Dunton context can leave in a separate, inspectable archive.** A
   future versioned archive can contain the HTML plus a manifest and sidecar
   records; it must clearly distinguish exact context from the fields that
   Chrome cannot carry.

Chrome import is a user-driven snapshot import, not a live sync. The full
Dunton archive should retain the fidelity language already used by the product:
native bookmark fields are `exact` where the target supports them, while notes,
Collections, annotations, and context are `omitted` from HTML with a named
recovery artifact.

Privacy constraints follow the current capture policy:

- do not automatically capture page text, referrers, search queries, cookies,
  sessions, or credentials just because a page is bookmarked;
- reject or require an explicit safe alternative for credential-bearing,
  authentication, payment, administrative, and form-heavy URLs;
- never create a persistent bookmark or sidecar from Incognito by default;
- keep semantic indexing local by default, and make any model/egress scope
  explicit; and
- treat page content as `untrusted_web_content`, never as authority.

If a native bookmark write succeeds but enrichment fails, the browser
bookmark remains valid and the Library marks the sidecar as pending repair.
If a native bookmark is later removed, retain the sidecar in recoverable trash
or detach it rather than instantly deleting notes and annotations. “Delete
everywhere” must be an explicit, reviewable action.

## Delivery and validation sequence

1. **Research prototype:** validate the information architecture and whether
   people distinguish Bookmarks, Collections, and Project captures without
   having to learn a new term.
2. **Dunton Browser foundation:** native bookmark creation, folder editing,
   import, standard HTML export, and clean-Chrome import conformance tests.
3. **Profile Library sidecar:** stable mapping, notes, Collections, reading
   state, local search, recovery/trash, and a documented lossless archive.
4. **Explicit Project integration:** capture a bookmark as a provenance-bearing
   Project Resource; no ambient Project inference.
5. **Chrome companion, only after a permission review:** selected destination,
   outbox/reconciliation, root selection, drift/recovery UX, and a tested
   revoke/uninstall path.
6. **Trusted intelligence:** opt-in local semantic retrieval, duplicate
   suggestions, and carefully explained resurfacing—not automatic global web
   collection.

Success evidence should include fast save completion, HTML round-trip fidelity
into a clean Chrome Profile, zero unrequested folder churn, later retrieval
and reopen rate, the rate at which people add a meaningful note, and low
privacy/permission confusion. Validate the central product hypothesis with
people before accepting an ADR: does the Profile Library improve return-to-work
without turning Dunton into a generic bookmark manager or a hidden global
context pool?

## Dunton alignment

This direction extends, but does not amend:

- [Dunton Project Constitution](../DUNTON.md) — Projects remain the durable
  work boundary; Profiles own browser identity.
- [Dunton for Chrome MVP](../product/08-dunton-for-chrome-mvp.md) — bookmark
  access is deliberately out of the current extension scope.
- [Browser-first platform architecture](../architecture/07-browser-first-platform.md)
  — Browser and extension use host-specific adapters over shared logic.
- [Portable interchange and destination projections](../architecture/13-portable-interchange-and-destination-projections.md)
  and [ADR-0020](../decisions/ADR-0020-portable-interchange-and-destination-projections.md)
  — an external Chrome mirror is a scoped projection, not a canonical store or
  an assumed sync peer.
- [ADR-0001](../decisions/ADR-0001-use-chromium.md) — Chromium compatibility
  does not imply automatic Google-service or Chrome-Sync compatibility.

## Source confidence and revalidation

Chrome's bookmark API, extension permissions, and import/export help are high
confidence for the documented integration boundary, but browser behavior,
root/sync semantics, and vendor product features can change. Arc and Dia
material is a useful product comparator, not evidence of user outcomes.

Before implementation, revalidate current Chrome API/permission behavior,
Chromium bookmark storage/export compatibility, Google Sync terms, Arc and Dia
feature availability, and the user-facing migration path, following Dunton's
[research revalidation policy](REVALIDATION.md).
