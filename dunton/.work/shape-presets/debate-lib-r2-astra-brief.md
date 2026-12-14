# Debate: Library — full page or side rail, and what happens to Downloads

You are one of three debaters: Opus, Fable, Astra. Plain English, short sentences, one idea each. Name
real files and line numbers when you rely on them. Do not edit anything under `docs/`.

## Agreed already (round 6, `everything-synthesis.md`)

Library is the existing Profile Library, grown: one Profile, every space, space as a column/filter,
things you chose to keep, make or add. History and the Glance archive stay separate. No "Make something
new". No permanent sidebar icon. Never model context on its own.

## The open question

- **Opus:** one full page that also takes over the Downloads page. Conflicts with
  `docs/sitemap/browser/62-profile-library-and-bookmarks.md:47-52` (Library lives in the Project rail,
  not a full page) and ADR-0025 (`docs/decisions/ADR-0025-profile-bookmarks-and-library.md:178`:
  full-page versions were retired).
- **Fable:** grow the rail Library; every finished download shows under Files.
- **Astra:** keep the rail for quick access; add a larger view opened on purpose (to test). A download
  enters only when you keep or attach it (`docs/sitemap/browser/61-project-aware-downloads.md:39`); the
  Downloads page stays.

## Read first

`everything-opus.md`, `everything-fable.md`, `everything-astra.md`, `everything-synthesis.md` in
`.work/shape-presets/`; then whatever docs settle it (ADR-0025, sitemap 61 and 62, sitemap 03 Home,
16 Knowledge, `docs/product/16-heft-and-reach.md`).

## Things worth testing

- Why ADR-0025 retired full-page Library. Does that reason still hold now that Library holds far more
  than bookmarks?
- A rail is narrow. Can a rail show a table with a Space column, filters and 500 items?
- The Claude Artifacts / ChatGPT Space pages are full pages. Does Dunton need to match that mental model?
- Downloads: is "everything I downloaded" a thing you have, or an activity log like History?
  What does a person expect when they look for "the PDF I got yesterday"?
- Screen weight and Reach: how many clicks to reach Library each way; what sits on screen at rest.
- A third option nobody named.

## Round 1 — rebuttal

Write `.work/shape-presets/debate-lib-r1-<you>.md` (under 600 words): your position, the strongest
point on the other sides stated fairly, your answer, and what would change your mind. Switching sides is
allowed.

## Round 2 — final word

Only when told round 2 has started: read all three `debate-lib-r1-*.md`, verify any new factual claim in
the docs, then write `.work/shape-presets/debate-lib-r2-<you>.md` (under 400 words): final position,
what moved you, confidence.

You are Astra. ROUND 2 has started. Read .work/shape-presets/debate-lib-r1-opus.md, debate-lib-r1-fable.md and debate-lib-r1-astra.md, verify new factual claims in the docs, then write your final word. Your output file is .work/shape-presets/debate-lib-r2-astra.md; put your whole answer in your final message (it is captured to that file).
