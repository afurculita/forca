# Round 1: Opus

## Position (I am switching on both parts)

1. **The rail is Library's home.** Add a larger **manage view**, opened on purpose from the rail, for
   bulk work. Close to Astra. It amends ADR-0025 rather than overturning it.
2. **Downloads keeps its own page.** Library shows a download only once you keep or attach it. New: when
   a Library search finds nothing, it shows one line pointing into Downloads.

## Why I moved off "one full page"

**ADR-0025's reason still holds for the main moment.** Full pages put "a sheet of reading in front of a
person"; the rail keeps Library "beside the work" (`ADR-0025:178-182`, `62:47-52`). I argued that
cross-space finding happens outside the work. Mostly wrong. The usual moment is mid-task: "I need that
PDF *for this form*." In a rail you drag the file into the page's upload field. A full page in a tab
hides the page you need it for.

**Browsers already split it this way.** Chrome has a bookmarks side panel for use and
`chrome://bookmarks` for managing. Safari has a bookmarks sidebar and a separate Edit Bookmarks view.
Claude Artifacts and ChatGPT use full pages because the app *is* the work. In a browser the web page is
the work. A chat app's mental model is the wrong target.

## Strongest point for a full page, stated fairly

A rail is narrow. A table with Name, Kind, Space, Made by and Date, plus filters, over 500 items, does
not fit in about 300 px. Page 62's Hygiene state (dead links, duplicates, long unread, `62:77-78`) is
bulk work, and bulk work needs width.

**My answer:** that is a *manage* job, not a *find* job. Finding 1 of 500 is search, not scrolling. A
rail row fits a title plus one quiet line ("Halden · kept Oct 31"). The Space filter is one menu. Only
tidying needs columns. So the wide view opens from the rail's "Manage" link, covers the tab, and Esc
returns to the rail. Nothing new sits on screen at rest. Reach: rail = 1 shortcut or 2 clicks
(space-label menu, Library); manage view = one more.

## Downloads: strongest point for absorbing it (Fable, and my old view)

"The PDF I got yesterday" is a thing you have, not a trip you took. Leaving it out makes Library look
incomplete, which is Astra's own risk.

**My answer:** the Downloads list is mostly activity: in progress, failed, retry, cancel, installers,
files already gone from disk (`61:27-32`). That is History's shape, not Library's. Folding it in breaks
⌘⇧J and Chrome habits, and floods "things you chose to keep" with `setup-1.4.dmg`.

A correction to Astra: `61:39` says a download is not *Project* data. But Library already holds
non-Project Profile data (bookmarks). So that line does not keep downloads out. The real reason is the
"you chose to keep it" rule from round 6.

**Third option: separate stores, one search escape.** If a Library search finds nothing, show one line:
"Not in your Library. In Downloads: contract.pdf, yesterday." It opens Downloads, filtered. This
answers the false-completeness risk without moving data.

## What would change my mind

- Mid-task, people open Library in a new tab rather than the rail. Then the full page is home.
- A title plus space label cannot fit a rail row at the 960 px window. Then the rail fails its main job.
- People search Library for "yesterday's PDF" and quit before the Downloads line. Then finished
  downloads go in as Files (Fable).
- Nobody opens the manage view. Then drop it.

Confidence: 70%.
