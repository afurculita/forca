# Site themes

Status: built (2026-12-17). Decided in chat ("Ask HN reading view is wrong").
Tracked in Forca Tasks: goal "Site themes: restyle discussion sites" (g-05aec77d). Built: LOCAL-350.

## Goal

Readability is made for articles. On discussion sites and web apps it throws away what makes the
site useful: voting, replying, folding comments, signing in, "More" pages. For those sites Forca
restyles the live page instead of replacing it: an easier-to-read font, text size, column width
and colors, plus small site touches. The person decides, per site, how the site shows.

## Rules

1. **Three modes per site.** Original (as served), Theme (the live page restyled), Reading view
   (the existing reading view, fleet/plans/reading-mode.md).
2. **The person's choice wins.** With none, a site with a recipe gets its theme by itself; a page
   that reads as an article gets the 📖 as before; anything else stays as served.
3. **One place for the choice.** It lives with the reading view's per-site memory
   (`forca.reading.sites.v1`): `theme: true | false` and the site's `look`. Picking Theme turns the
   reading view's opening-by-itself off; picking Reading view turns the theme off.
4. **A themed site does not also open in the reading view by itself.** The 📖 still works on it.
5. **Nothing leaves the machine.** Themes are CSS and a small page script; no model call.

## How it works

- **Recipes** (`src/renderer/src/fleet/reading/site-themes/site-theme-recipes.ts`): Hacker News,
  Reddit (new and old), GitHub, and a general recipe for any site. Each says which look settings it
  honors and builds its CSS from the look. Reddit and GitHub keep their own colors and width (they
  have their own dark modes and app layouts); the general recipe sets text font and size, and on
  request one calm palette over the whole page.
- **Hacker News extras** (`site-theme-guest.ts`): replies deeper than a level fold behind
  "N more replies" (default 4), and the poster's name is marked in the comments. The script undoes
  its last run first, so new options or "off" leave the page clean.
- **Applying** (`use-site-theme-page.ts`): `webview.insertCSS` after each load (a new document
  drops inserted styles), removed when the theme changes or turns off. The webview is looked up
  inside the effect, not while rendering, because React Compiler keeps the first answer of a render
  read. `site-theme-binding.ts` attaches again when the browser page list changes, so a webview made
  late or again after a discard still gets the theme.
- **Controls**: "Aa" in the address bar (`SiteThemeButton.tsx`) shows where a theme is on or a
  recipe exists. It picks Original, Theme or Reading view, and sets size, font, width, colors and
  the recipe's own switches for that site, with "Reset this site's look". The browser ⋯ menu has a
  "Site theme" check item for any site (`SiteThemeMenuItem.tsx`), the way to theme a site with no
  recipe. Settings › Browser › Reading view has a "Site themes" switch (off: no page is restyled)
  and the remembered sites list says "Site theme on/off" and "Own look".

## Checks

Unit: `site-themes.test.ts` (recipe matching, choice rules, memory, CSS),
`site-theme-guest.test.ts` (fold, poster, undo, runs as source text). e2e:
`tests/e2e/fleet/site-themes.spec.ts` (general theme from the ⋯ menu, Aa size and colors, kept
after a reload, Original takes it off). Recipe sites match by host, so e2e cannot reach them; the
Hacker News theme was checked by hand on a real thread.

## Later

Tracked as tasks under the goal:

- LOCAL-340: insert the CSS at document start (session preload, like the ad blocker) so a load
  never shows the unthemed page for a moment.
- LOCAL-341: more recipes: Lobsters, Discourse forums, Stack Exchange, Hacker News lists (front page).
- LOCAL-342: a mode picker per site in Settings, not only in "Aa".
