# Reading mode for web pages

Status: proposed (2026-12-16). Mockup: shown in chat ("Reading mode flow").

## Goal

A page you open in Forca can switch to a clean reading view. An agent decides the best way to read
that page (article, docs, thread, how-to, pricing, paper, news) and arranges it. It must never get
in the way: one quiet control, an instant view, no popups, no "thinking…", no setup.

## Rules (the UX contract)

1. **One control.** A small 📖 inside the URL field, next to ✦ Ask, only on pages with something to
   read. ⌥R does the same. Esc or ⌥R again goes back to the page at the same spot.
2. **Instant.** The text is pulled out on this machine and shown at once. The agent's layout comes
   after and fades in without moving the line being read.
3. **The agent arranges, never rewrites.** It returns a layout plan that points at blocks of the
   original text. Only the short summary is model text, marked "AI summary", and each bullet
   links to the block it came from.
4. **Silent failure.** If the agent is slow or fails, the clean local view stays. No error, no
   retry button.
5. **Quiet memory.** Reading a site in reading mode makes it open that way next time; leaving
   reading mode on that site forgets it. Shaped pages are cached, so reopening is instant and free.
6. **Privacy.** Page text goes to the model only when reading mode opens (by hand, or for a site
   the person chose before). A setting turns agent shaping off and keeps the local view.
7. **Look settings** (size, font, width, light/sepia/dark, and "Show as" to change the shape) live
   behind "Aa" and apply to every page.
8. ✦ Ask works on the reading view: select text and ask, or open the floating chat for the page.

## How it works

- **Readable check.** After a page settles, the guest runs Readability's `isProbablyReaderable`
  (cheap, no parse) through `webviewRegistry` / `executeJavaScript`. The result is kept per page;
  the 📖 shows only when true. Single-page apps are checked again when their URL changes.
- **Extraction.** On open, the guest runs Readability's parse and turns the result into blocks:
  `{ id, kind: heading|para|list|code|table|figure|quote, text, level?, href list, top }`. The
  `top` of each block in the original page maps scroll positions both ways. Page HTML is never
  injected into Forca: the view is drawn from these plain blocks (links kept only for http/https).
- **The view.** A React overlay drawn over the browser pane with the same CSS anchor as the floating
  chat. The webview stays loaded underneath, so going back is instant and keeps the page's state.
- **The agent plan.** Main RPC `fleetReading.plan` runs Haiku through `runGenerationRequest`, like
  `fleetTabChat.ask`. Input: url, title and the block list (id, kind, the first 200 characters,
  length), capped at about 30k characters. Output, JSON only:
  `{ shape, summary: [{ text, from: [ids] }] (≤3), outline: [{ id, label }], lift: [ids],
  fold: [{ ids, label }], hide: [ids], checklist?: [ids], table?: id }`.
  Unknown ids are dropped; a plan that fails the check is ignored.
- **Shapes.** article (summary + outline), docs (outline always on, code first, copy buttons),
  thread (the solving answer first, "+1"s and bots folded), howto (needs, then a step checklist),
  product (one comparison table, price footnotes lifted), paper (abstract, result, figures,
  glossary), news (key facts, timeline), plain (local view only).
- **Fade-in without jumps.** Before applying the plan, keep the block at the top of the screen and
  its offset; after, scroll so it sits at the same offset.
- **Cache.** Keyed by url + a hash of the extracted text; in memory plus a capped local store
  (last 200 pages).

New dependency: `@mozilla/readability` (Apache-2.0), bundled as a string and injected into the guest.

## Steps

1. **Local reading view.** Readable check, 📖 in the URL field, ⌥R, extraction, the view with
   typography, "Aa", themes, progress and time left, scroll mapping both ways, Esc. e2e on a local
   test page.
2. **Agent layout.** `fleetReading.plan` (prompt, parser, id checks), the article, docs, thread and
   how-to shapes, the jump-free fade-in, the thin line under 📖 while shaping, the cache. e2e with
   a fake `claude`.
3. **More shapes and memory.** product, paper and news shapes, per-site memory, ✦ Ask on a
   selection and the reading view as the chat's page context.
4. **Settings and checks.** Settings: reading mode on/off, agent shaping on/off, the remembered
   sites list. e2e for each shape, screenshots.

**Step 2 built (2026-12-16).** `fleetReading.plan` runs Haiku on the block list (id, kind, first 200
characters, length; about 30k characters at most). Prompt and checker live in
`src/shared/fleet/reading/` (unknown ids dropped, one role per block, a bad reply gives no plan).
Shapes article, docs, thread, howto and plain; "Show as" in "Aa" (not kept per site yet). The view
keeps the block at the top of the screen still when the plan lands, and new parts fade in (no
motion with reduced motion). A thin line under the book shows while the plan is made. Plans are
cached by address + text hash, in memory and in localStorage (last 200 pages). Small choices: a
plan's `lift` is used only by thread and howto; article and docs fall back to the page's own
headings when the plan gives no outline; later shapes (product, paper, news) read as article.
e2e: `tests/e2e/fleet/reading-agent.spec.ts` with a fake `claude` (`reading-plan-stub.cjs`).

**Threads built (2026-12-16).** Readability flattened comment pages into one paragraph, so
discussion pages are now read before it by small data-only site adapters
(`reading-guest-threads.ts`, `reading-guest-threads-more.ts`): Hacker News, Reddit (new and old),
GitHub issues/PRs/discussions, Stack Overflow and Stack Exchange (accepted answer first), Discourse
and Lobsters. They match by markup, not by host; when nothing matches, Readability runs as before.
Each comment is one block (`kind: comment`, with author, age, depth, OP, score, accepted, and its
paragraphs, quotes, code and lists as plain data). The plain article path now keeps paragraph and
`<br>` breaks too (`reading-guest-kit.ts`), so words are never glued. The view: a post card (title,
author · age · points · comments, post text, a quiet "Read the article" for link posts), then the
tree, indented with a thin line per level up to 5 levels; the line or "N replies" folds a branch and
keeps the clicked comment still; replies deeper than two levels start folded (the branch the page
was showing opens); "More comments on the site" when the site has another page. Thread pages show
as a thread at once; the plan then adds the summary (main viewpoints, linked to comments), "Best
answer" (lift), "Top threads" (outline) and folds for low-value replies. The plan input lists
comments as `id | comment | depth | author | length | head`; a long thread keeps the post,
top-level comments and direct replies first (sent in page order). Small choices: a hidden comment
is folded instead (its replies keep their parent); comments are lifted, post blocks are not. e2e:
`tests/e2e/fleet/reading-thread.spec.ts` with local Hacker News and Reddit pages.

**Product, paper and news built (2026-12-16).** The three shapes now draw their own top parts
instead of reading as an article. The plan gained optional fields, each kept only for its own shape
and only when not empty (`src/shared/fleet/reading/reading-plan-shapes.ts`): product `table`,
`prices: [{ id, notes }]`, `glance`, `pros`; paper `abstract`, `keyResult`, `figures`,
`glossary: [{ term, text, from }]`; news `facts: [{ text, from }]`, `timeline: [{ date, text?, from }]`,
`pullQuotes`. Counts and lengths are capped. The checker now takes the blocks with their kinds, so
a `table` must be a table, `figures` must be figures and pull quotes must be quotes or paragraphs;
moved blocks are a role (lifted, then moved by the shape, then folded, then hidden). Product: an
"At a glance" card (each price with its own fine print, then the key specs), pros and cons side by
side, and one comparison table across the pane with a sticky first column; other tables fold under
their caption. Paper: the abstract in a quiet box, "Key result" shown again with "Read in context"
(the block stays in the text), a strip of figures that go to each figure, a folded glossary marked
AI, references and appendices folded, the outline pinned like docs. News: "Key facts · AI" (the
summary is dropped when there are facts), a "Timeline · AI" in the model's time order (an event
with a date only shows the start of its block), and pull quotes drawn larger where they are in the
story. (2026-12-17: these labels no longer say "AI" or show a sparkle icon: "Summary", "Key facts",
"Timeline", "Glossary", "Top questions", "In simpler words", "Fact check".) Without a plan ("Show as", or a failed agent) small local rules fill in: the table with the
most cells, short blocks with a price and the notes that carry its footnote mark, "Pros"/"Cons"
headings, an "Abstract" heading, figures, "References"/"Appendix" sections, and quote blocks as
pull quotes. Extraction: a table keeps its caption and says whether its first row names the
columns; nested table rows stay out; a `<dl>` of term and value pairs becomes a two-column table; a
captioned `<figure>` holding a table is a table; images use the live page's loaded source, so lazy
images show. The anchor logic skips blocks moved into the top parts. Small choices: pull quotes stay
in place instead of moving (the story keeps its order); the key result is shown twice on purpose.
e2e: `tests/e2e/fleet/reading-product.spec.ts` and `reading-paper-news.spec.ts` with a fake `claude`
that answers by page title (`reading-shapes-stub.cjs`).

**Per-site memory built (2026-12-16).** A site (its host, lowercased, without `www.`) is
remembered when a page is left while still in the reading view: a link followed from the view, the
page going to another address, or its tab closing. Leaving the view on purpose (Esc, ⌥R, the book)
stops the site opening by itself; its "Show as" pick stays, since only "Auto" clears it. On a remembered site, a page whose readable check says yes
(or a thread page) opens in the view by itself, through the same open as the book (same plan call,
cache and no-jump rules); pages that are not readable stay normal. It opens by itself once per
address: a page left on purpose is not reopened by its later checks (an SPA address change counts
as a new page). A "Show as" pick is kept for the site and wins over the plan's shape on its later
pages; "Auto" (first in "Show as") clears it, and while Auto is on the shape on screen has a dotted
underline. "Always for <site>" at the bottom of "Aa" shows and changes the memory (off stops the
view opening by itself on the site; the pick stays). Storage: localStorage
`forca.reading.sites.v1` -> `{ [host]: { auto, shape?, at } }`, the 500 most recent sites, broken
data reads as empty; nothing about it leaves the machine. Rules in `reading-sites.ts` (unit tests),
the store and the leave/auto-open glue in `reading-site-memory.ts`. Small choices: "Show as" now has
three choices per row (nine with Auto); a pick on a page with no site (not http/https) stays with that
page only. e2e: `tests/e2e/fleet/reading-sites.spec.ts`.

**✦ Ask on a selection built (2026-12-16).** Selecting text in the reading view shows a small
✦ Ask above it (under it near the view's top). It hides while the mouse drags, when the selection
goes, and when the tab chat is off in Settings. A press keeps the selection; the chat over the page
opens with the page and selection chips, the cursor in its box. An earlier × on either chip is
undone, since this ask is on purpose. In a room whose chat floats over the tab, that window turns
to Quick. The page text the chat sends is the reading view's clean article
(`reading-context-text.ts`, landed with the Wikipedia work). Code: `ReadingAskSelection.tsx`,
`tab-chat/tab-chat-selection.ts`. e2e: `tests/e2e/fleet/reading-ask.spec.ts`.

**Step 4 built (2026-12-16).** Settings › Browser › Reading view has three rows. "Reading view" off
hides the 📖, lets ⌥R reach the page, stops the readable check (so nothing opens by itself) and
closes open views. "Arrange pages with AI" off means no `fleetReading.plan` call and no kept plan:
the view uses only the page's own text, and "Show as" still works. "Simpler" and ✦ Ask stay, since
they run only when asked. "Remembered sites" lists each kept site, newest first, with what is kept
("Opens in the reading view", "Shown as Paper"), a Forget per row and Forget all. The switches live
in localStorage `forca.reading.prefs.v1` (`reading-prefs.ts`, unit tests); the group is
`reading/settings/`, mounted after the Browser page (`BrowserPane.tsx` is at its line limit). Every
shape now has an e2e: article and docs (`reading-agent`), thread, product, paper and news, wiki,
how-to (`reading-howto`, new) and plain; the settings in `reading-settings.spec.ts`.

**Site themes (2026-12-17).** Sites where Readability is the wrong tool (discussions, web apps)
can be restyled live instead, with a per-site pick of Original, Theme or Reading view: see
`fleet/plans/site-themes.md`. A themed site does not open in the reading view by itself.

## Risks

- Pages that build their text late (apps, infinite feeds): the readable check runs after the page
  settles and on URL changes; feeds are mostly not readable, which is right.
- Paywalled pages give partial text; the view shows what the page shows, nothing more.
- A wrong shape: "Show as" behind "Aa" fixes it, and that choice is kept for the site.
