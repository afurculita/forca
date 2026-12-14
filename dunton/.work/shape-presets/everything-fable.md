# Everything place — Fable review (2026-11-04)

## Recommendation, ranked

1. **Grow the Profile Library into the everything place.** One Profile at a time. It lists what you
   kept for yourself (bookmarks, Collections) and what you kept or made in your spaces (pages, notes,
   files, Artifacts, Run results, Threads), with the space as a column. **Confidence 65%.**
   Why: page 62 (lines 91-95) lets the Profile side look toward Projects, never the reverse. So an
   "all my things" view can only live on the Profile side. The Library is already there.
2. **"All spaces" view on Project Home.** Rejected: Project side, so it can never show bookmarks or
   downloads. Not "everything".
3. **A new surface beside Library, History, Downloads.** Rejected: five places. Muddle.

Assumption for the ADR: a Project appears in a Profile's Library when it has a space backed by that
Profile (page 10). Project items are not Profile data, so listing them here breaks nothing.

## What lives here (one sentence)

**Everything you kept or made in this Profile, across all your spaces — never what you only looked at.**

In: kept pages, notes, files (finished downloads too), Artifacts, Run results, Threads, bookmarks,
Collections. Each is a Resource (`GLOSSARY.md:743`) or a bookmark record (`:609`).
Out: history (a trail, not a thing; page 60), Glance archive (page 34: "not a bookmark system"),
Skills and Crafts (capabilities, in the Project's Skills part), Memories and Decisions (Knowledge,
page 16: what the model knows, not what you have), proposals not yet adopted.

## Scope

One Profile. No "All Profiles" view, ever (ADR-0012; page 60 line 17 for history). Switching
Profile switches the Library. Inside it: all spaces; space is a filter and a column, like ChatGPT's
"Source". A bookmark or download shows "—" there.

## Merge or replace

- **Bookmarks:** merged. The Library *is* the bookmarks page, as ADR-0025 already intends.
- **Downloads:** finished files appear under Files. The tray stays for progress, retry, cancel.
- **History** and **Glance archive:** stay separate. Different questions, own rules (pages 60, 34).
- **Project Knowledge:** stays separate. One Project, for the model. The Library is many spaces, for
  the person, never model context (`GLOSSARY.md:602`). Fix: Knowledge calls itself "a library"
  (`GLOSSARY.md:661`, page 16 line 15). Say "search surface" so only one thing is the Library.

## Name

| Name | Collision | Verdict |
| --- | --- | --- |
| **Library** | `Profile Library` already (`GLOSSARY.md:602`); Knowledge wording (`:661`) | **Pick.** No new word; it is the same object, bigger. Fix the Knowledge wording. |
| Shelf | none | Runner-up. Warm, short. Weak for Runs and Threads ("a shelf of Runs?"). |
| Your things | none | Plain, but ugly in menus: "Open Your things". |
| Everything | none in glossary | Reads as a search app (a Windows tool has this name). Over-promises: history is not in it. |
| Collection | `Collection` (`:616`) | No. Already a sub-object inside the Library. |
| Archive | Glance archive (page 34; `:317`) | No. Also says "old". |
| Kept | "Kept" section in Knowledge (synthesis) | No. Would mean two things. |
| Stash, Vault | Vault = Open Project Vault (`:441`) | No. Stash sounds like hiding. |

Banned list (`vocabulary.json`): none of these hit. "Library" passes.

## Shape

Table first. Page thumbnails look alike and cost height. Grid toggle for Artifacts and images only.

```
┌ Library · Studio ─────────────────────────────────────────── [search ⌘F] ┐
│ All            │ Name                     Kind     Space      From      Kept │
│ Pages          │ Onboarding copy v3       Artifact Halden     Run r-412 2 Nov │
│ Notes          │ Pricing page (stripe)    Page     Halden     you       1 Nov │
│ Files          │ contract.pdf             File     —          download  31 Oct│
│ Artifacts      │ Q4 plan thread           Thread   Lindqvist  you       30 Oct│
│ Threads        │ Fonts I like             Bookmark —          you       28 Oct│
│ Bookmarks      │                                                              │
│ ── Collections │ 1 proposal waiting in Halden → review                       │
│ ── Spaces      │                                                              │
│   Halden       │ [row click: opens] [right: Where from · Open in Glance ·    │
│   Lindqvist    │  Copy to space · Use in a new Run · Remove]                  │
└────────────────┴─────────────────────────────────────────────────────────────┘
```

No "Make something new". Things enter by **Keep**, by saving, by a Run. One exception: "New note",
because a note has no source page.

Reach: a quiet icon on the Profile side of the rail (by the Profile identity, not the space label),
and `⌘K` "Library". Progressive discovery: no icon until the first keep or bookmark. The first keep
shows one line: "Kept to Halden. It is in your Library." Then the icon stays.

Versus Project Home (page 03): Home is one Project for *working* (objective, Working Set, Resume).
Library is all spaces for *finding and moving*.

Two visual worlds (page 62 lines 106-112): bookmark rows wear neutral Profile dress; space rows wear
the space colour. Same table, two looks. That keeps "bookmarks are not knowledge" true in one list.

## Power (what Claude and ChatGPT cannot do)

- **Where from.** Source page, date, space, Run, Sign-in. DPPS provenance has it (page 61).
- **Across sites.** "You kept this from three sites" — one record, three sources.
- **Local files as peers** (page 61).
- **Copy to space.** Project item → Project Share (`GLOSSARY.md:587`, reviewed, one-way). Bookmark
  → capture (`DUNTON.md:95`). Never a silent move.
- **Open in a Glance**, right space, right Profile.
- **Use in a new Run.** Select rows → "New Run" with them as the Working Set.

## Privacy rules

1. One Profile per Library. No cross-Profile list, search, count or hint.
2. The Project side never sees Library rows (page 62). No "related bookmarks", no Library rows in
   Knowledge search, no model context.
3. Only adopted things are rows. Proposals show as one count with a route, never as items.
4. A protected space (Banking) is one locked row in All. Items and search matches appear only after
   the person opens it.
5. A Run never writes to the Library. It writes to its Project; the Library shows it, labelled
   "Run r-412".
6. The Library is never shared or exported whole. Project Share and `bookmarks.html` stay the only
   exits.
7. "Where from" shows source facts only; never cookies, form values or page bodies (page 34 rule).

## Three bold ideas

1. **A dim "Seen a lot" lane.** Pages opened five times, never kept, offered with "Keep?". Risk:
   history leaks into the Library; must stay Profile-side, invisible to any Run.
2. **The Library is a folder on disk**, like page 26 but for the Profile: Finder and Obsidian see
   kept pages and notes. Risk: outside edits to bookmark records; needs page 26's review loop.
3. **A thing's timeline.** First saw · kept · Run used · cited · shared. Risk: joins history to
   Project records; Profile side only, one Profile only.

## Three biggest risks

1. **Four places.** Home, Knowledge, Library, History. Test: ask ten people "where is the PDF you
   downloaded for Halden?". If they hesitate, we lost.
2. **The ADR-0025 falsifier.** Bookmarks and kept pages in one list invites "my bookmarks are in the
   Project". Two visual worlds must win at a glance, or we split the lists.
3. **Weight.** Thousands of rows. Open on search, grouped by space, never an endless list.

UX impact: +1 rail icon (hidden until needed); table beats grid for finding; first run shows nothing.
