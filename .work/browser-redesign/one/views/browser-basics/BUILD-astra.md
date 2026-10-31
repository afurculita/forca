# Browser basics · Astra g · build handoff · 2026-10-28

API 1.1; 7 variants, 137 states, 9 settings moments. All declare/support all four frames; CSS targets 960×700.
Files: `04-browsing.g.{js,css,paths.js}`, `05-extensions.g.{js,css,paths.js}`, `60-history.g.{js,css,paths.js}`, `61-downloads.g.{js,css,paths.js}`, `62-library.g.{js,css,paths.js}`, `63-bangs.g.{js,css,paths.js}`, `70-lens.g.{js,css,paths.js}`. No shared files.
Browser checks were prohibited: verify/measure/reach/gone were not run. Heft below is hand-estimated, not evidence of passing. Reach/Cold remains pending for every moment.
Fresh verification: all 14 JS files passed `node --check`; a Node-only load of the real API/settings registry accepted all 7 variants, 137 states and 9 moments with zero refusals. This does not exercise DOM layout or interactions.

## Registered views and states
`04-browsing/g` (quiet rest; task site-controls): rest, navigation, loading, redirect, back-forward, pop-up, pop-up-route, popup-settings, download, download-complete, permission, site-controls, history, network-error, dns-error, certificate-error, crashed, session-restore, restore-missing, runtime-down, difficult.
`05-extensions/g` (quiet installed-list; task restricted): none-installed, installed-list, several-spaces, another-profile, install-review, install-pending, installed, install-rejected, restricted, compatibility-disabled, migration-review, migrated, first-party, removal, managed, failure, difficult.
`60-history/g` (quiet unattributed; task capture): unattributed, attributed, space-filter, project-filter, capture, captured, capture-failed, glance-history, profile-unavailable, retention, retention-review, delete, profile-deletion, capture-default, empty, search-empty, read-failed, difficult.
`61-downloads/g` (quiet complete; task attach): complete, in-progress, profile-list, attach, attached, capture-hint, reopen, reopen-no-hint, capture-space-unavailable, profile-deletion, run-initiated, failed, cancelled, cleanup-failed, dangerous, attach-failed, missing-file, delete-file, empty, settings, difficult.
`62-library/g` (quiet browse; task export): closed, placement, browse, empty, first-bookmark, save-confirmed, already-bookmarked, search, capture, captured, capture-failed, resurfaced, hygiene, repair, trash, delete-everywhere, export, index-off, private, sensitive, difficult, collection, note, read-later.
`63-bangs/g` (quiet quiet; task known): quiet, known, custom-first, unknown, ambiguous, malformed, literal, url-wins, shelf-empty, shelf, create, rejected, broken, sign-in, unknown-sign-in, explanation, catalogue-failed, difficult.
`70-lens/g` (quiet quiet; task rendered): quiet, unavailable, sensitive, blocked, rendering, rendered, discussion, split, anchored, appearance, navigated-away, capture, captured, mismatch, lost-anchor, denied, runtime-unavailable, difficult.

## Settings moments (pointer, keys and Undo declared)
`04-browsing.g.paths.js`: site.blocking / broken-page; site.permissions / microphone-needed; site.popups / blocked-popup.
`05-extensions.g.paths.js`: ext.siteAccess / extension-reading-site.
`60-history.g.paths.js`: history.keep / history-retention (three pointer actions, including deletion preview).
`61-downloads.g.paths.js`: downloads.folder / download-destination.
`62-library.g.paths.js`: bookmarks.search / address-suggestions.
`63-bangs.g.paths.js`: search.engine / fallback-engine.
`70-lens.g.paths.js`: reading.appearance / bright-article.

## Heft forecasts, roughly ±5 ht; never sum surface and frame scores
| View | Quiet surface, Tab strip | Quiet range, four frames | Busiest surface | Worst assembled window | Band / reason |
| --- | ---: | ---: | --- | ---: | --- |
| 04 | 0 extra | 0 | site-controls ≈24 (22–26) | ≈31 | Green quiet; amber overlay retains origin and permission words. |
| 05 | ≈22 | 20–24 | difficult ≈31 (29–33) | ≈39 | Amber details retain access and unavailable-permission facts. |
| 60 | ≈17 | 15–20 | capture ≈28 (27–31) | ≈36–39 | Amber review names scope and explicit destination. |
| 61 | ≈18 | 16–21 | difficult ≈30 (28–33) | ≈39–42 | Amber retains blocked-file and access facts. |
| 62 | ≈18 | 16–21 | export ≈32 | ≈38–43 | Amber complete field-loss report; 480px scrollable panel. |
| 63 | 0 extra | 0 | rejected/custom editor ≈25–28 | ≈34–39 | Amber exact template and final-host disclosure. |
| 70 | 0 extra | 0 | split + colours ≈27–31 | ≈37–42 | Amber two source captions; rendered alone ≈14–18. |

## Departures and limits
Founder correction: Reader mode everywhere; its body is `ctx.contentRegion('article', …)`, lowering its surface forecast from the notes. Sign-in names come from core job-style fixtures.
API rows added since notes: pop-ups, extension access, history retention, download folder, bookmark address suggestions, Reader colours. Reader text/spacing/default-layout and Library indexing/resurfacing cannot persist until registered.
Slots follow behavior: installation/removal/deletion are dialogs; editors are nonmodal. Library uses core's 300px narrow panel, 340px tall at browse / 480px at export; never a full page. Downloads has no permanent toolbar hook.
Fixtures: use real available lists rather than invent eight extensions, 40 bookmarks or long file/folder names. Unscoped history visits are withheld; Glance history is empty without Profile ownership. Downloads model a current-Profile initiation, never infer ownership from `project`.
Missing permission manifests keep extension installation disabled. Managed extension access stays policy-only. Missing pop-up destination stays blocked. Full native navigation/restore/install/file-open APIs are not implemented by these prototype views; file-open/reveal actions indicate selection only.
Reader source anchors/comment ancestry are not supplied by core: discussion, anchored and lost-anchor states show the original. Appearance implements registered colours only. Custom-first models a Profile-local copy of a core template; unowned seeded custom bangs are not shown.
Captures/receipts, bookmark edits and download transactions are view-local interaction models, not production Runtime writes. Open Resource targets the captured Project's same-Profile space; no exact Resource handle API exists. Download hints remain separate from portable receipt data; unverifiable Run downloads are refused.
Library HTML export is real and reports all actual fields. A lossless archive, page-text indexing/search, dates, semantic matches and opt-in resurfacing persistence remain unavailable; their states disclose the limitation.
Requests appended: R-browser-basics-g-1 (history/download authority), -2 (extension manifests), -3 (Library indexing/archive fixtures), -4 (Reader anchors/custom bang ownership), -5 (browser events/extension-scoped access), -6 (Reader settings).
Write boundary respected: only own `.g.*`, this report and new REQUESTS blocks; TRACKER and notes were not edited. No git operations or browser launches.
