# Round 6 synthesis: one place to see everything you have (2026-11-04)

Sources: `everything-opus.md`, `everything-fable.md`, `everything-astra.md`.

## Agreed by all three

- **Grow the existing Profile Library into it.** No new object: it is a view over records that already
  exist (bookmarks, Project Resources, Artifacts). Name: **Library** (Astra: "Your Library").
- **Scope: one Profile at a time, every space in it.** The space (or Project) is a column and a filter,
  like ChatGPT's "Source". Never another Profile's items, counts or thumbnails. Same-Profile spaces
  organise; they do not isolate (ADR-0012).
- **What lives there: things you chose to keep, make or add.** Bookmarks, kept pages, notes, decisions,
  attached files, saved Threads, adopted Run outputs. Astra adds Skills and Workshop apps behind a filter,
  and accepted Instructions in search (editing opens them in that Project's Knowledge).
- **Stays out:** browsing history, open tabs, Working Sets, raw Run logs, pending proposals, expired
  Glances. History and the Glance archive stay their own pages.
- **Shape:** a quiet table/list first, not a thumbnail grid. No "Make something new" banner (Dunton is a
  browser). No permanent sidebar icon: reach it from the space-label menu and ⌘K; a quiet link appears
  after the first keep.
- **Never model context** on its own. Listing a bookmark next to a Project capture gives the Project no
  access to it (ADR-0025:46). Banking items never in shared previews or suggestions.
- **Browser advantage:** the return trip. Open the source site, reveal the local file, open in the right
  space with the right sign-in, open in a Glance, "where and when did this come from".

## Where they differ

| Topic | Opus | Fable | Astra |
|---|---|---|---|
| Downloads | Library takes over the Downloads page | Finished downloads show as Files | Only after you keep or attach one; Downloads page stays |
| Rail or full page | Full page (conflicts with sitemap 62:47-52 and ADR-0025) | Grow the rail Library | Keep the rail, test a larger view opened on purpose (ADR-0025:178) |
| Confidence | 65% | 65% | 85% scope, 70% combined surface |

## Risks

- Bookmarks next to Project things may read as Project knowledge (Opus, ADR-0025's own warning).
- Four similar places: Home, Knowledge, Library, History (Fable). One sentence each: Home resumes work;
  Knowledge understands one Project; Library finds a thing when you forgot its home; History shows
  where you went (Astra).
- A false promise of completeness: people think a missing item is lost (Astra).
- Knowledge calls itself "a library" (GLOSSARY.md:661, sitemap 16 line 15): reword (Fable).

## Fallback

If people mistake bookmarks for Project knowledge in a test: a "Shelf" of Project things only (Opus).

## Debate result: rail or page, and Downloads (2026-11-04, `debate-lib-*.md`)

Agreed 3/3:
- **One Library panel beside the work.** Opened from the space-label menu or ⌘K (no icon at rest).
  An **Expand** action widens the same panel in place, keeping query, filters, selection and scroll.
  No tab, no separate "manage" view. Results grouped by scope first (sitemap 62:138-141). Amends
  ADR-0025 lightly; a full page stays the fallback only if testing shows it finds things better.
- **The Downloads page stays** (sitemap 61:28-33 promises a conventional downloads surface).
  A download joins Library when you keep or attach it.
- **"Search Downloads" sits beside Library results** and carries the query over (Astra: always shown,
  not only on zero results).

Still split: should finished, unkept downloads also show in Library › Files as a labelled "Downloads"
group? Fable yes (55%); Opus and Astra no.

Test: 500 mixed items at 960 and 1440 px wide. Find yesterday's PDF, compare similar files, return to
the page you were working on. Confidence: rail first 75-80% (all three).
