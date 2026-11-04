# Round 2: Opus (final word)

## Final position

1. **Library is one panel that opens from the rail and widens in place.** Narrow, it is a list: kind
   icon, title, space label. Pulled wide, the same panel shows the table with filters. Query, filters,
   selection and scroll position survive the resize. No tab, no second view.
2. **The Downloads page stays.** Library shows a download only once you keep or attach it.
3. **One search bridge.** When a Library search finds little or nothing, show a "Search Downloads" line
   that carries the query into Downloads, filtered.
4. **Scope-first grouping, not only a Space column.** If Library ever lists Project things next to
   Profile things, results go under labelled groups ("From your profile" / "In Atlas"). Sitemap 62
   requires this for any cross-scope search (`62:138-141`).

## What moved me

- **Fable's drift point beats my round-1 plan.** A rail plus a separate "manage view" is two renderings
  of one list, and they will drift. Widening one panel gives width and keeps one design. Astra named the
  same shape.
- **Heft does not favour a page.** Checked: side panel green is 22 or less, page is 25 or less
  (`16-heft-and-reach.md:62-65`). Budget settles nothing. ADR-0025's "beside the work" (`62:47-52`)
  decides it.
- **Astra's scope-first point is real.** I checked `62:138-141`. A Space column alone does not meet it.

## Where I still disagree with Fable

- **Downloads page.** Sitemap 61 promises a "conventional downloads surface" (`61:32`). Fable keeps a
  Downloads "tray" for live and failed items. No tray exists in 61 or 62; I found none. So Fable's plan
  removes a documented surface and adds an undocumented one. The tray is new design work, not a saving.
- **Run review.** Fable's third mind-changer is already answered. Run downloads are reviewed in page 52
  (`61:31`, `61:77`). They do not need the Downloads page, and they do not need Library either.
- **The 48 px rail strip** is not in the docs I searched. Do not cite it as fact.

## Open, for the test Astra described

500 mixed items at 960 and 1440. Tasks: find yesterday's unattached PDF, compare similar files across
spaces, return to work. If people miss the PDF even with the Search Downloads line, finished downloads
go into Library under Files, and Fable wins that half.

Confidence: 75% on the widening panel; 70% on keeping Downloads separate.
