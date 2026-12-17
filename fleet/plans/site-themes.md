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

- **Recipes** (`src/renderer/src/fleet/reading/site-themes/site-theme-recipes.ts`): Hacker News
  (story pages, and lists such as the front page with smaller titles and roomier rows), Reddit (new
  and old), GitHub, Lobsters, Stack Exchange (Stack Overflow, Super User, *.stackexchange.com and
  the rest) and Discourse forums (`site-recipes-more.ts`, LOCAL-341), and a general recipe for any
  site. Hosts are matched in `src/shared/fleet/site-themes/site-theme-table.ts`. Each recipe says
  which look settings it honors and builds its CSS from the look. All but Hacker News and the
  general recipe restyle only the text people write and keep the site's own colors and width (they
  have their own dark modes and layouts); the general recipe sets text font and size, and on
  request one calm palette over the whole page. Discourse runs on many hosts, so its recipe is
  offered on common forum hosts (forum., community., discuss., meta. and the like) but its CSS
  only applies to pages whose head names Discourse as their generator; a non-Discourse forum on
  such a host shows "Aa" but is left as it is.
- **Hacker News extras** (`site-theme-guest.ts`): replies deeper than a level fold behind
  "N more replies" (default 4), and the poster's name is marked in the comments. The script undoes
  its last run first, so new options or "off" leave the page clean.
- **Applying**: the CSS goes in at document start, before the page first draws (LOCAL-340).
  The window works out the theme CSS for every site from the person's choices
  (`site-theme-sync.ts`) and sends the table to main (`src/main/fleet/site-themes/site-theme-ipc.ts`)
  again after each change. The browser pages' preload (`adblock-page.ts` calls
  `site-theme-page.ts`, top frame only) asks main for its address's CSS at document start, puts it
  in with `webFrame.insertCSS`, and swaps it in place when main says the table changed. The table
  rules live in `src/shared/fleet/site-themes/site-theme-table.ts`: a site the person chose for uses
  its own entry ('' is off), any other recipe site the recipe's default CSS.
  `use-site-theme-page.ts` still runs the Hacker News script after each load through
  `site-theme-binding.ts` (which also carries the calm pages' CSS); the webview is looked up inside
  the effect, not while rendering, because React Compiler keeps the first answer of a render read.
- **Controls**: "Aa" in the address bar (`SiteThemeButton.tsx`) shows where a theme is on or a
  recipe exists. It picks Original, Theme or Reading view, and sets size, font, width, colors and
  the recipe's own switches for that site, with "Reset this site's look". The browser ⋯ menu has a
  "Site theme" check item for any site (`SiteThemeMenuItem.tsx`), the way to theme a site with no
  recipe. Settings › Browser › Reading view has a "Site themes" switch (off: no page is restyled)
  and the remembered sites list, where each site has the same Original, Theme or Reading view
  picker as "Aa" (`siteModeOf` reads it from the site's record, LOCAL-342) and says "Own look".

## Checks

Unit: `site-themes.test.ts` (recipe matching, choice rules, memory, CSS), `site-theme-sync.test.ts`
(the table sent to main and the CSS each address gets),
`site-theme-guest.test.ts` (fold, poster, undo, runs as source text). e2e:
`tests/e2e/fleet/site-themes.spec.ts` (general theme from the ⋯ menu, Aa size and colors, kept
after a reload, Original takes it off, the theme is on while a page is still loading) and
`site-recipes.spec.ts` (a faked Discourse host is restyled, a faked non-Discourse forum host is not).
The Hacker News theme was checked by hand on a real thread; the Lobsters, Stack Exchange and
Discourse selectors were read off the live sites in December 2026.

## Later

Nothing open: LOCAL-340, LOCAL-341 and LOCAL-342 are built.
