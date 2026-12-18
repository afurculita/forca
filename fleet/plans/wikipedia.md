# Wikipedia tools

Status: built, steps 1 to 5 (2026-12-16) and "Test me" (2026-12-18). Builds on reading mode (`fleet/plans/reading-mode.md`) and tab chat
(`fleet/plans/tab-chat.md`).

## Goal

Reading Wikipedia in Forca should be better than any extension stack. The popular extensions each
add one trick, each with its own panel, button and look. Forca does the same jobs inside the two
controls it already has: 📖 reading mode and ✦ Ask. No new toolbar buttons.

## What the extensions do

| Extension (Chrome / Firefox)                                                 | What it adds                                                                                                          | Forca                                                                                                 |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Wikiwand (the most used Wikipedia reader)                                    | Clean layout, contents rail, AI summary, "Top questions", timelines, Ask chat grounded in the article, read aloud     | 📖 wiki view; AI summary, top questions and timeline in the plan; ✦ Ask with section links            |
| Hoverpedia, Wikipedia Peek, Wiki Preview (and Wikipedia's own Page Previews) | Hover a link to see the article's first lines                                                                         | Link peek in the wiki view; footnote peek for `[3]` markers                                           |
| WikiWarp, ELI5, ExplainThis                                                  | Explain an article or a selection at a simpler level                                                                  | "Simpler": the Simple English article when there is one, else an ✦ simple version beside the original |
| Wikimedia's Citation Needed                                                  | Select a claim on any site, check it against Wikipedia                                                                | "Check on Wikipedia" for a selection on any page; "Does the source say this?" on a footnote           |
| Wikipedia AI Helper, Spider                                                  | Summary plus Q&A chat about the article                                                                               | Tab chat with the wiki view as its page context                                                       |
| SmartRefer                                                                   | Related articles                                                                                                      | "Read next" at the end of the view                                                                    |
| Wikiwand's cover and media viewer, Wikipedia's Media Viewer                  | A cover banner of the lead pictures; pictures beside the text; gallery tiles; a full-screen viewer with every picture | Cover, floating sharp figures, gallery tiles and a full-screen viewer in the 📖 wiki view             |
| wiki-learn (research project)                                                | Questions to test what you read                                                                                       | "Test me" (last step, optional)                                                                       |

## Rules (the UX contract)

1. **Same controls as every page.** 📖 opens the wiki view, ✦ Ask opens the chat. Wikipedia gets
   richer parts, not new buttons.
2. **Free first.** Everything in step 1 runs on this Mac with no model: clean text, the infobox as
   a card, footnotes, link peeks.
3. **AI text is marked and linked.** Every model-written line has the ✦ mark and points at the
   blocks it came from. Wikipedia's own text is never changed in place.
4. **"Simpler" is asked for, never automatic.** It shows beside the original, marked ✦, and the
   original stays one click away. (This is the one place a model writes prose about the article;
   reading mode's "arranges, never rewrites" rule still holds for the layout plan.)
5. **Privacy.** Link and footnote peeks ask the wiki the page came from, from inside that page.
   "Check on Wikipedia" sends the selected text to Wikipedia search only when clicked.
6. **Any MediaWiki.** Detection is by markup (`#mw-content-text .mw-parser-output`), so Wikipedia
   in every language, Wiktionary, Fandom and company wikis all work.

## How it works

- **Extraction.** `readWikiExtras` runs in the page next to Readability. It reads the live page for
  the short description, hatnotes ("For other uses, see …"), the infobox (image, caption, label and
  value rows, section heads) and the footnote texts by label. On Readability's copy it removes edit
  links, navboxes, sidebars, maintenance boxes, the contents box, hatnotes, the infobox, and the
  References / Notes / Sources / Bibliography / Further reading / External links sections.
  Footnote markers stay in the text as `[3]` links; `[citation needed]` stays too.
- **The view.** The article view, with a wiki top: short description under the title, hatnotes as
  one quiet line, the infobox as an "At a glance" card (image on top, rows as a two-column list).
  The outline stays pinned, like docs. Footnote markers draw as small superscripts.
  `[citation needed]` draws as a quiet amber tag.
- **Peeks.** Hovering an article link for 350 ms, or focusing it, shows a card: image, title,
  description and first lines. The page fetches `/api/rest_v1/page/summary/<title>` from its own
  site; if that fails (non-Wikipedia wikis), the Action API `extracts|pageimages`. Results are
  cached per title. Footnote markers show the citation text in the same card.
- **Step 2 plan.** A `wiki` shape in `READING_SHAPES`, picked locally when the page is MediaWiki,
  so no model is needed to choose it. The plan adds `summary` (3 points), `questions` (up to 5,
  each a question and a short answer linked to blocks) and, for people, places' histories and
  events, the news `timeline`. Same parser rules: unknown ids are dropped.

## Steps

1. **Wiki view, local.** Extraction extras, the wiki top, pinned outline, footnote and citation
   tags, link and footnote peeks. Unit tests on a MediaWiki-like page; e2e on a local page with a
   fake summary API.
2. **AI layer.** `wiki` shape; summary, top questions, timeline; ✦ Ask uses the wiki view as page
   context and its answers link to sections.
3. **Simpler.** "Simpler" on each long section's heading and above the intro: an ✦ simple version
   per section (Haiku, cached by text hash), plus a link to the Simple English article when the
   page has one. Decided 2026-12-16: AI text is allowed here, only when asked, marked AI, with the
   original kept. Changed 2026-12-17: no AI mark or sparkle icon any more; the box says
   "In simpler words" and that the text below is unchanged.
4. **Check claims.** "Check on Wikipedia" in the page right-click menu and on a reading view
   selection: Wikipedia search, top 3 articles, Haiku verdict (supported / contradicted / not
   found) with the quote and link. On a footnote peek: "Does the source say this?" reads the cited
   page and gives the same verdict.
5. **Read next and settings.** "Read next" (3 related articles via `morelike:` search), "Also in"
   languages, a Settings switch for peeks, screenshots, and optionally "Test me".

**Step 1 built (2026-12-16).** `readWikiExtras` (`reading-guest-wiki.ts`) runs inside the page's
extract script; `reading-wiki-data.ts` checks its reply and tells article links, footnote marks
and "citation needed" tags apart; `ReadingWiki.tsx` draws the top (description, hatnote, "At a
glance" card with the first 8 rows and "Show all") and the peek card; `reading-wiki-peek.ts` runs
the summary request in the page and caches it (200 entries; failed reads are retried). The outline
is pinned and drawn from the page's headings before any plan. Small choices: file, category and
talk links stay plain links with no peek; the peek closes on any scroll; the Simple English link is
already read for step 3. e2e: `tests/e2e/fleet/reading-wiki.spec.ts` on a local wiki page with a
local summary API.

**Step 2 built (2026-12-16).** `wiki` is a shape in `READING_SHAPES`. A wiki page is a wiki at once,
before the plan, and the plan request carries `wiki: true`: the prompt adds the wiki rules and the
checker forces the wiki shape whatever the reply names. The plan gives the AI summary, "Top
questions" (up to 5; each answer must point at shown blocks; drawn as folded rows that open to the
answer and its ↗) and, for people, events and histories, the news timeline (shared timeline parser
and component). Wiki plans are cached under their own key (`#wiki`), so older plans do not show.
"Show as" lists Wiki only on wiki pages. ✦ Ask: when a reading view is open, the tab chat reads
its clean article (title, description, infobox facts, then the text in order) instead of the
page's raw text, and text selected in the view is the selection; this helps every page shape, not
just wikis. The infobox image sits beside the rows on wide columns. Not done: chat answers do not
link to sections yet (needs the chat's reply format to carry block ids); left for step 4, where
claim checks need the same links. e2e: `reading-wiki.spec.ts` now also checks the plan with a fake
`claude` that names the wrong shape.

**Step 3 built (2026-12-16).** `wikiSections` cuts the article into sections (heading to the next
heading at its level or above; level 4 and deeper stay inside their parent; "lead" is the text
before the first heading; sections under 280 characters get no button). The "✦ Simpler" button
sits on the heading and shows on hover or focus; the intro's button sits above the infobox, next
to "Simple English article" when the page links one. A click calls `fleetReading.simpler` (Haiku,
one lane per section; prompt in `src/shared/fleet/reading/reading-simpler.ts`: keep every fact,
add none, same language, plain paragraphs; the reply is cleaned of fences, markdown and a
"Here is" line). The answer shows in a tinted box under the heading: "In simpler words · AI",
"Hide", and "Written by AI from the text below, which is unchanged." Answers are kept by address +
section text hash (memory and localStorage, last 100), so asking again costs nothing. Small
choices: the button is not in "Aa" (one place per section reads better); a failed call shows "Try
again". The AI label moved to `ReadingAiLabel.tsx` to avoid an import cycle. e2e:
`reading-wiki.spec.ts` asks, hides and asks again with one model call.

**Step 4 built (2026-12-16).** "Check on Wikipedia" is in a web page's right-click menu when text
is selected, and next to ✦ Ask in the small bar over text selected in a reading view. "Does the source say
this?" sits in a footnote's peek when its citation links a page; the claim is the sentence just
before the mark. Both open one card below where they started: the claim, "Searching Wikipedia…"
or "Reading the source…", then a verdict marked "Checked by AI" (supports / says otherwise / not
found), one line why, the quote and "From <source> ↗". `fleetReading.checkClaim` (main,
`src/main/fleet/reading/reading-claim.ts`) searches Wikipedia with the claim's names, numbers and
main words (fewer words if nothing matches), reads the top 3 articles' plain text through the
API, or reads the cited page (the page first, then its archive copy; http and https only, no
hosts on this Mac or its network, 4 MB at most, HTML turned into its visible text). Only the
passages that share the claim's words go to Haiku (2,600 characters per source). The model must
copy its quote word for word; a quote that is not in the source turns the verdict into "Not
found", so a made-up quote never shows as proof (`src/shared/fleet/reading/reading-claim.ts`).
Checks are kept while the app runs. Wikipedia's language is the page's own wiki on Wikipedia, else
the page language, else English. ✦ Ask: the reading view's text marks each heading `[§n]`, the
prompt asks the model to cite sections by mark, and the chat turns a mark into a "§ <heading>"
link that scrolls the view there; unknown marks are dropped. Small choices: the card over a web
page closes with × or a click elsewhere in Forca (clicks inside the page do not reach Forca);
PDFs and pages behind a sign-in say "could not be read here" with "Open the source". e2e:
`reading-wiki.spec.ts` checks a selection, a footnote source and a section link, with a local
Wikipedia API and source page.

**Step 5 built (2026-12-16).** "Read next" ends a wiki article with three related articles as
cards (image, title, description, first lines). Like link peeks, the page asks its own wiki: a
`morelike:` search through the Action API, then each result's summary from the peek cache, so a
card and a later peek cost one request. It is asked only when the reader comes within about a
screen of the end, and once per article while the app runs (`reading-wiki-next.ts`,
`ReadingWikiNext.tsx`). "Other languages (n)" sits in the tools row next to "Simple English
article": a list of the page's own interlanguage links, the reader's languages first (the app's
and system's language list), Simple English left out; a pick opens that article in the tab
(`ReadingWikiLanguages.tsx`). Settings › Browser › Reading view gets two switches, both on by
default: "Wiki link previews" (off: hovering shows nothing; clicking a footnote number still shows
its citation and the source check) and "Read next" (off: nothing is asked). e2e:
`reading-wiki.spec.ts` checks the languages list, the three cards, both switches and opening a card.

Step 6, "Test me" (built 2026-12-18), like wiki-learn: a quiet card at the article's end, before
"Read next". Only a click asks Haiku (`fleetReading.quiz`) for four multiple-choice questions on
the main ideas, spread over the sections; the article goes in its top-level sections, each cut to a
fair share of 12,000 characters. Each reply is checked: 3 or 4 distinct options, one right answer
(turned round so it is not always first), one line on why, and the section it comes from. An answer
shows right or not, the right option, why, and "Read again: <section>", which scrolls there. The
score shows at the end with "New questions". No AI label, as in the rest of reading mode
(`reading-quiz.ts`, `reading-quiz-client.ts`, `ReadingWikiQuiz.tsx`; e2e in `reading-wiki.spec.ts`).

**Images (done after step 5, not a numbered step; Wikiwand is the target).** Figures were drawn
at the page's own small thumbnail size (often 250px). Now each asks for a sharp copy: on Wikimedia
a standard thumbnail width (1280px for the page, 500px for a tile, 1920px for the viewer), else the
page's largest `srcset` copy; when a copy fails the view tries the original file, then the page's
own copy. The extractor keeps the file's real size (`data-file-width`, the infobox's too), the
largest srcset copy, the file page link, and each `ul.gallery` picture as a gallery figure. The
wiki view lays pictures out as Wikiwand does (its stylesheet, December 2025): a cover banner
under the title (16:7, the lead picture with up to two more as tiles; portraits cropped toward the
top; left out when the lead is under 400px), the infobox card then without its copy of the lead;
pictures in the text floating right at 40% of the column (220px to 22em) with the text around
them, full width when the column is under 560px; galleries as tiles three to a row. Other sites'
views keep wide pictures across the column and tall ones whole. A click on any picture opens a
full-screen viewer on black: the article's pictures in order with a count, arrows and ←/→, a
thumbnail strip, the caption, Z or a click for full size, "Image page", and Escape that closes
only the viewer. "Images (n)" next to "Aa" opens it at the first picture (`reading-images.ts`,
`ReadingFigure.tsx`, `ReadingWikiCover.tsx`, `ReadingLightbox.tsx`). The viewer names each
picture's author and license from the wiki's file data (`reading-image-credit.ts`), and the wheel
or a trackpad pinch zooms toward the pointer (`reading-lightbox-zoom.ts`). A place article (it has
coordinates by its title) gets a map as the cover's last tile, or as the whole banner when no
picture is big enough, zoomed by the kind of place; a click opens it on OpenStreetMap. The map
comes from Wikimedia's map server, which only draws for Wikimedia sites, so the page fetches it
and hands it over as a data: address (`reading-wiki-map.ts`); other wikis get a map only when
their page names a map server. The paper shape's figure strip uses the same sharp copies: a
tile's picture opens the viewer, its caption goes to the figure in the text. e2e:
`reading-wiki-images.spec.ts`, `reading-paper-news.spec.ts`.

## Risks

- Wikipedia markup changes (the 2024 heading wrappers already differ from older skins): selectors
  cover both, and every part fails quietly to the plain article view.
- The REST summary API is Wikipedia-only; other wikis fall back to the Action API or no peek.
- Peeks must not fire while scrolling past links: a hover delay and one request at a time.
