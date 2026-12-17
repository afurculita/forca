# Reading Hacker News

Status: built (2026-12-17), all seven steps. Goal "Reading Hacker News" (g-f70a2c6a), LOCAL-355 to
LOCAL-361. Asked in chat: "Think of the best way to read HN … we need to do
everything these extensions do." Builds on fleet/plans/site-themes.md.

## Goal

Long Hacker News threads should be easy to read, skim and come back to. Forca does everything the
popular HN extensions and apps do, on the live page, so voting, replying and signing in keep
working.

## What people use, and why

| Tool                                                  | Kind             | Why people like it                                                                                                               |
| ----------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Refined Hacker News (835★ GitHub)                     | extension        | indent lines you click to collapse, OP tag, unread highlight, keys, user and item info on hover, inline reply, backticks as code |
| HN Enhancement Suite (~1,400 users)                   | extension        | all pages of a thread at once, OP mark, new-since-last-visit, user tags and vote tally                                           |
| Comments Owl for HN                                   | extension        | new-comment counts on the front page, new comments marked, threads with nothing new folded                                       |
| Collapse / Keyboard Nav / Thread Jumper / Show Parent | small extensions | one feature each: collapse, j/k, jump to parent, parent shown inline                                                             |
| Octal (4.8★, 2.8K ratings), HACK (4.7★, 1.6K)         | iOS apps         | fast collapse, one tap to the next top thread, true dark, size and density settings                                              |
| Hacki, Harmonic                                       | mobile apps      | new-since-last-visit, show a comment's parents, search inside a thread, article beside the comments                              |
| Haxplore (Show HN, 603 points)                        | web              | keyboard only, one comment at a time with its parent above                                                                       |

The same few things come up everywhere, in this order: collapse a subtree; mark what is new since
the last visit; keys to move; dark mode and type settings; clear depth lines; OP mark; parent
shown inline; user info on hover; size of a folded part; search in the thread; all pages at once;
the article beside the comments.

## Decision

All of it runs on the live page, as the Hacker News site theme's script (not the reading view).
Nothing needs a server. User info comes from HN's public read-only API. Voting and replying stay
HN's own, with your HN sign-in.

## Steps

1. **Readable structure.** Each top-level thread is a card with space between threads. Depth
   lines are colored by level, and you click a line to fold that subtree. A folded comment says
   "N replies, M new". There are "Fold all", "Unfold all" and "Top level only" buttons, and the
   layout does not jump when you fold. Comments mark OP and you, and backticks show as code.
   Folds are remembered per thread. Also fix the reading view's "someone" names.
2. **New since last visit.** The ids of seen comments are kept per thread, in the page's own
   storage. New comments get a mark, the top of the page shows "12 new", and a button jumps to
   the next new one. An option folds threads that have nothing new.
3. **Keys.** j/k for the next and previous comment; Shift+J/K for the next and previous top-level
   thread; p for the parent; Space or Enter folds; n for the next new; o opens the story link;
   ? lists the keys. The keys stay off while you type in a box.
4. **Context.** Hover over "parent" or a reply line to see the parent inline. Hover over a name to
   see karma, account age and the about text (HN's public API), and add your own tag to a user.
5. **Big threads.** A thread map on the side shows each top thread's size and new count, and you
   click to go there. Search inside the thread highlights matches and steps through them. The
   "More" pages load into the one page.
6. **Front page and lists.** Each story shows its new comment count since your visit, visited
   stories are dimmed, and "Open the article beside the comments" uses a Forca split view.
7. **Inline reply and edit.** The reply box opens under the comment, without loading a new page.

Every feature has a switch in "Aa" for Hacker News. The Aa look settings (size, font, width,
colors) stay as they are.

## How it works

- Code: `src/renderer/src/fleet/reading/site-themes/hn/`. The page script is plain functions sent as
  source text (`hn-script.ts` puts them together), so each stays self-contained.
- `hn-guest-read.ts` reads the comment tree (depth, parent, size, new replies) and keeps memory in
  the page's own storage under `forca-hn:`: `seen:<id>` (ids seen, comment count), `fold:<id>`,
  `tags`, and an `index` that keeps the last 400 threads.
- `hn-guest-core.ts` owns folding, the current comment and the toolbar, and runs the tools:
  `hn-guest-tools.ts` (fold by line, [–] and buttons; marks), `hn-guest-keys.ts`,
  `hn-guest-hover.ts` (parent and user cards, tags), `hn-guest-big.ts` (map, search with the CSS
  Custom Highlight API), `hn-guest-more.ts` (load all pages, lists, article beside, inline reply).
- Hacker News's own [–] folds the Forca way: no request to HN per fold, remembered locally.
- Each run undoes the one before; the undo script takes everything out, loaded pages included. A
  run carries a token, so a run finishing late (pages loading) never undoes a newer choice.
- "Article beside" reaches Forca as a console line `forca-hn:{...}`; `use-site-theme-page.ts` opens
  the article in a split with `openUrlInSplit`.
- Switches: `look.extras` per site (`HnToolRows.tsx` in "Aa"), defaults in `HN_TOOL_DEFAULTS`.

## Checks

Unit: `hn-guest.test.ts` runs the built script on small HN-like pages with happy-dom: reading,
marks, `code`, [–] folding and its memory, depth folds, new since last visit, keys, lists, undo.
e2e: `tests/e2e/fleet/hacker-news.spec.ts` answers https://news.ycombinator.com/ from the browser
session with local pages, so the recipe runs as on the real site: theme, all pages loaded, map,
keys, user card, a tool turned off in "Aa", article beside, new since last visit, list counts.
