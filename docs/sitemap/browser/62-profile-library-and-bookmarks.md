---
page: 62-profile-library-and-bookmarks
section: profile-library
status: pre-charter
phase: ungated
delivery-sequence: none
---

# 62 — Profile Library and bookmarks (pre-charter design notes)

## Status — read this first

**This page authorizes nothing.**
[ADR-0025](../../decisions/ADR-0025-profile-bookmarks-and-library.md) accepts
the bookmark/Library model as later-stage and deliberately adds no sitemap
page; the four [RFC-0005](../../rfcs/RFC-0005-chrome-compatible-bookmarks-and-profile-library.md)
delivery gates precede any feature charter. This file exists so the
boundary-legibility design direction is not rediscovered later. It is
**excluded from the page catalog, the state coverage matrix, and the unified
prototype** until a charter enrolls it.

## Purpose

Keep saving Chrome-identical and make retrieval markedly better, while making
one sentence perceptibly true on every surface: **a bookmark is Profile-local
browser data, never Project knowledge.** The design's entire job is defeating
the ADR-0025 falsifier — if the Library makes people believe routine bookmarks
are Project knowledge, Dunton defers the Library, never the boundary. The
architecture already enforces the boundary mechanically; everything left to
lose lives in what people see and read.

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | Star/`⌘D`; opening the Library; Library search; an optional save follow-up (**Add note**, **Add to Collection**, **Read later**, **Capture to Project**); opt-in contextual resurfacing; hygiene review. |
| Visible content | The native tree (folders, titles, order) plus sidecar enrichment (why-note, Collections, reading state, capture status, repair state); search results that state why they matched. Never another Profile's bookmarks; never any bookmark on a Project surface. |
| Allowed actions | Save to a folder; accept or ignore one-action suggestions; search; organize; **Capture to Project** (the only crossing); export `bookmarks.html`; delete to recoverable trash. |
| Identity and route | The Library is Profile-scoped: visible from every named space of its backing Profile, never across Profiles ([43](43-per-profile-isolation.md)). No Project switch, surface, agent, or default model context routes into or enumerates it. Capture routes one item into an explicitly chosen Project, with provenance. |
| Preserved data | The native bookmark is ordinary Chromium data; the `BookmarkRecord` sidecar is Profile-local Dunton data; a capture is a **separate** Project record. Nothing crosses implicitly. Off-the-record activity creates no persistent bookmark by default; sensitive URLs follow capture safety rules. |
| Durable owner | Browser core owns the native tree and the sidecar. The Project owns captures. Library assist is a Profile-local surface with its own context contract — it is not the Steward. |
| Recovery / next state | `sidecar write fails → bookmark stays usable, visible repair state`; `native delete → sidecar to recoverable trash, "Delete everywhere" explicit`; `capture fails → bookmark unaffected, retry offered`; `indexing disabled → local index deleted`. |
| Focus / accessibility | Scope is never conveyed by color alone; scope groups carry text labels; announcements name the scope ("Saved to your profile"); keyboard-operable list and search. |

## Required states

- **Library placement** — the Library renders in the Project rail, not as a
  standalone full-page destination. Folders are the portable native tree;
  Collections are filters layered under a folder, never a parallel tree. The
  two full-page Library framings explored on the boards are retired: both put
  "a sheet of reading in front of a person" where a rail-anchored view keeps
  it beside the work instead.
- **First bookmark** — keep existing folders or choose a visible `Dunton` /
  `Inbox` folder; the single Profile-level content-indexing opt-in is offered
  here, once, with its scope stated plainly.
- **Save confirmed** — native creation is synchronous; the toast names the
  destination and the scope: "★ Bookmarked in Research › Competitors — *saved
  to your profile*."
- **Already bookmarked** — show existing locations; **Add to Collection**
  without a duplicate; **Save another copy to folder…** explicit.
- **Library browse and empty state** — the empty state teaches the Profile
  half of the model: bookmarks are yours, part of no Project.
- **Search** — results over title, URL, folder, note, Collection, capture
  status, and time saved; content and semantic results only under the indexing
  opt-in; every result states why it matched.
- **Capture crossing** — choose the target Project; the item visibly travels
  from the Profile region into the Project region; the receipt states the
  consequence: "Captured to Atlas — *visible to this Project and its
  assistant*."
- **Captured badge** — a captured bookmark shows "Also captured in Atlas ✓"
  in the Library. The mirror is one-way: the Library may reference captures;
  no Project surface references the Library.
- **Contextual resurfacing (opt-in)** — a resurfaced bookmark renders in
  Profile dress, anchored to the profile region of the chrome, with its
  evidence line and a **Capture** button. It never appears inside a Project
  panel.
- **Hygiene** — dead-link flags, duplicate and near-duplicate suggestions,
  long-unread indicators; visible, non-destructive, one action to accept and
  zero to ignore.
- **Sidecar repair** — enrichment failure is visible and repairable; the
  native bookmark never degrades.
- **Trash and deletion** — native removal detaches or moves the sidecar to
  recoverable trash; "Delete everywhere" is a separate explicit act.
- **Export** — produces two artifacts: the standard `bookmarks.html` snapshot
  (folder, title, URL, order) and, where the optional lossless archive exists,
  its manifest. Every field in each artifact is labelled **exact**,
  **transformed**, or **omitted** — never silently dropped.

## Boundaries

The privacy boundary is a **one-way mirror**. The Profile side may see toward
Projects (capture status on a bookmark card); the Project side never sees the
Profile (no "related bookmarks" hints, no Library rows in Project search, no
enumeration by any re-entry surface or model context). The Steward never
receives Profile URLs, titles, history, or page content; when asked about
material that was only bookmarked, it answers with a standing contract
statement — "I can only see what's been captured into this Project; bookmarks
stay in your profile" — which converts each disappointment into a lesson
without reading any Profile data.

Library assist proposes and never decides: it writes only the sidecar, only on
acceptance, never native title, URL, folder, or order. Collections are never
projected as folders; no generated taxonomy; hygiene never deletes, moves, or
rewrites.

## Boundary legibility rules

The falsifier is defeated pre-attentively or not at all; labels are the
weakest defense. In priority order:

1. **Two visual worlds.** Profile surfaces (save flow, Library, bookmark bar)
   wear neutral, personal dress anchored to the profile identity; Project
   surfaces wear the Project's identity. A bookmark card keeps Profile dress
   even when a Project is on screen. The precedent is Incognito: the frame is
   the message, not a badge.
2. **Disjoint glyphs.** The star belongs to bookmarks, everywhere, forever;
   captures carry their own glyph. The star never appears on a Project
   surface ([02](02-browser-chrome-anatomy.md) owns chrome placement).
3. **Disjoint vocabulary.** Profile side: *save, bookmark, folder,
   Collection, your profile*. Project side: *capture, Resource, Project
   knowledge, the Project's assistant*. "Capture" is exclusive to Projects;
   "save" never appears there.
4. **Label the consequence, not the mechanism.** The assistant-visibility
   fact is stated only where it is true. Save toast: "*saved to your
   profile*." Capture receipt: "*visible to this Project and its
   assistant*." Indexing opt-in: "Stays local — *never shared with Projects
   or assistants*." The repeated contrast between these lines **is** the
   mental model. Explicit negation is reserved for the two highest-risk
   moments (indexing opt-in, resurfacing); everywhere else scope is stated
   positively.
5. **Never bare "Library."** Always possessive in UI ("Your Library", or
   simply "Your bookmarks"); the bare institutional noun invites exactly the
   belief the falsifier names. The noun is the cheapest mitigation and the
   first thing to change if testing shows confusion.
6. **Things travel, visibly.** Capture animates the crossing from Profile
   region to Project region and results in two distinct rows — a bookmark in
   your profile, a capture in the Project — never one merged record.
7. **Scope-first search.** Any surface that searches across both scopes
   groups results under labelled regions ("From your profile" / "In Atlas")
   — scope first, relevance second, never interleaved
   ([07](07-knowledge-aware-command-box.md) is the risk surface).
8. **Empty states and first-run teach.** The Project Knowledge empty state
   says captures are the only way pages enter a Project; the first-bookmark
   confirmation says the profile half. Mental models are built here, not in
   settings.

## UX laws

- **Jakob's Law, both directions** — saving stays Chrome-identical because
  familiarity there is the promise; the Profile/Project frame deliberately
  breaks visual continuity because at the boundary, difference is the
  message. Uniform polish across the boundary would be a design failure.
- **Law of Common Region** — scope is communicated by containment (which
  region a card sits in), the strongest grouping cue available; a Profile
  card inside a Project frame reads as Project knowledge no matter what its
  label says.
- **Law of Similarity** — deliberately violated across the boundary: cards,
  glyphs, and verbs on the two sides must *not* look alike, or the concepts
  merge.

## Open challenges

- **B2 — identity indicator**: the Profile-dress vocabulary here must be the
  same one the identity indicator establishes.
- **B3 — command surface**: whether the command box searches the Library at
  all, and how scope-first grouping renders there.
- **B13 — settings density**: where the indexing opt-in is reviewed and
  reversed.
- **B15 — theme and Profile expression**: Profile dress must stay legible
  under user theming.
- **Unassigned (candidate challenge)**: the Library noun itself, and
  resurfacing geometry — the thinnest defense in this page. Neither has a
  challenge ID because the page is pre-charter.
- **Save vocabulary (registered open, unassigned)**: two verbs — **bookmark**
  / **keep** (board 4a) — versus one ladder of save intensity (board 4b)
  remain live candidates from the boards; this page's copy uses
  "bookmark"/"save" provisionally and does not resolve which model wins. See
  [ADR-0025](../../decisions/ADR-0025-profile-bookmarks-and-library.md)'s
  2026-08-20 amendment.

See [_challenges.md](_challenges.md).

## Claude Design prompt

> **Goal.** Make one sentence perceptibly true on every frame: a bookmark is
> personal Profile data; only explicit capture makes something Project
> knowledge. Saving must feel exactly like Chrome; the Profile/Project
> boundary must be visible before any label is read.
>
> **Layout.** Five surfaces: the save toast with its optional follow-up chips;
> the Library (browse + search with match reasons); the capture crossing and
> its receipt; a resurfaced bookmark while a Project is active; the Project
> Knowledge empty state. Profile surfaces wear neutral personal dress anchored
> to the profile identity; Project surfaces wear the Project's identity. The
> two dresses must be distinguishable in greyscale.
>
> **Content.** A realistic Profile ("Personal", folders like Research ›
> Competitors) and a Project ("Atlas"). Show the microcopy pairs verbatim:
> "Bookmarked in Research › Competitors — saved to your profile" versus
> "Captured to Atlas — visible to this Project and its assistant." Show a
> captured bookmark's "Also captured in Atlas ✓" badge in the Library, and a
> search result stating why it matched. Never render a bookmark row inside a
> Project panel.
>
> **Audience.** A heavy Chrome bookmarker who has never used Dunton Projects
> and will assume anything saved is available to "the AI."
>
> **Variations.** At least three Profile-dress treatments (frame tint, region
> anchoring, card identity); two capture-crossing motions (travel animation
> vs. split-receipt); two scope-first search groupings. Each rendered in
> greyscale as well as colour.
>
> **Must hold.** The star never appears on a Project surface; captures carry
> a distinct glyph. No Project surface lists, hints at, or counts bookmarks —
> the mirror is one-way. Capture is explicit, names its target, and shows
> provenance. Scope is never conveyed by colour alone. Bare "Library" never
> appears in UI copy. The pass/fail test: after five minutes of saving and
> capturing, a viewer must be able to answer "what does the assistant know
> about?" correctly and point at what told them.

## Contract links

- [state contract](state-contract.md)
- [ADR-0025 — Profile-local bookmarks and Library](../../decisions/ADR-0025-profile-bookmarks-and-library.md)
- [RFC-0005 — Chrome-compatible bookmarks and Profile Library](../../rfcs/RFC-0005-chrome-compatible-bookmarks-and-profile-library.md)
- [Research note — Chrome bookmarks and the Dunton Library](../../research/2026-08-18-chrome-bookmarks-and-dunton-library.md)
- [ADR-0012 — Profile-bound Browser Contexts](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [02 — Browser chrome anatomy](02-browser-chrome-anatomy.md)
- [07 — Knowledge-aware command box](07-knowledge-aware-command-box.md)
- [16 — Project Knowledge](16-project-knowledge.md)
- [43 — Per-Profile isolation](43-per-profile-isolation.md)
- [60 — Project-aware history](60-project-aware-history.md)
