# Debate Library — Round 1 — Fable

## Position

Library stays beside the work. It opens from the rail as a side panel. The panel can be pulled wide. It never becomes a tab. Finished downloads that still exist on disk show under Files. The Downloads *page* goes; the Downloads *tray* stays for in-flight, failed and cancelled. Confidence: 60% on the panel, 70% on downloads.

## Why ADR-0025's reason still holds

ADR-0025:178-181 retired the full page because it put "a sheet of reading in front of a person" instead of "beside the work". The synthesis gives Library one job: find a thing when you forgot its home (`everything-synthesis.md:36-37`). Finding ends in using. You find the PDF to drop it into the page you are on, or to Capture it into the Project you are in. A panel keeps that page or Project visible. A tab covers it. So the reason got stronger, not weaker, when Library grew past bookmarks.

Browsers already teach this shape. Chrome bookmarks, Edge Collections and the reading list are side panels. Claude Artifacts and ChatGPT Spaces are full pages because a web app has no "beside". Dunton has one. We should match the browser model, not the chat-app model.

## Strongest point against me

**Opus:** a rail is narrow. A cross-space table with a Space column, filters and 500 rows does not fit. And an unresolved rail-versus-page question produces two drifting designs (`everything-opus.md:133`).

**Astra:** keep the rail for quick access, add a larger view opened on purpose, test it. Downloads enter only when kept or attached (`61:39`).

## My answer

Opus is right about width. The rail strip is 48px; nobody can read a table there. So the Library is not the strip. It is a side panel that opens from the strip. Narrow, it is a list: kind icon, title, space chip. Pulled wide, it is the table with filters. One design, one width setting, not two views. That answers Opus's drift point better than Astra's "rail plus bigger view", which is exactly two renderings of one list.

Heft does not favour a page. Side panel green is 22, page green is 25 (`16-heft-and-reach.md:60-67`), and "a surface is budgeted by what it does, not where it sits" (`:75`). A page adds a tab you must close later. A panel closes clean. Reach: one click on the rail icon, or `⌘K` "Library". Nothing sits on screen at rest until the first keep.

On downloads, Astra reads `61:39` as "not in Library". It says "not Project data". Library is Profile-scoped (`62:40`), and downloads are Profile-scoped storage (`61:29`). A completed file sits under Files with "—" for space and nothing crosses into any Project. Attach stays the only crossing, as `61:32` already says.

Is "everything I downloaded" a thing or a log? Split it. A file that finished and is still on disk is a thing you have. A failed, cancelled or in-flight download is activity. Things go to Library › Files. Activity stays in the tray. The person who wants "the PDF I got yesterday" opens Library, types "pdf", sees it under Files with the origin and date. The Run-lease attribution from `61:29` is a column on that row.

## Third option

The widenable panel is my third option. At 960 it covers the tab, like Chrome's side panel does. That is honest: at narrow widths every panel is a page.

## What would change my mind

1. A test where people open Library and read or browse for minutes instead of find-and-return. Then it is a sheet of reading and ADR-0025's own logic says page.
2. A pile-up test: 500 rows in a 720px panel at 1440 that measures amber under Heft's side-panel limit. Then the page budget is the only one that fits.
3. Page 52 Run review needing the full download log, including failed and cancelled, as a Profile page. Then the Downloads page stays and Library › Files is only the files.
