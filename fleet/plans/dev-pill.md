# Dev pill: every local-page tool in one quiet place

Design A from the compact dev-tools mockups (chosen 2026-12-18). The dev badge becomes the
**only** dev control in the address bar. At rest it is one small pill. It grows only when
something is off. Hover shows 4 pinned tools; a click (or ⌥D) opens one dev panel; ⌘K has
everything.

## Why

LOCAL-255…283 shipped about 25 tools. They now live in five places: the badge menu, the
page ⋯ menu (Network, Page toggles, Open in, Screen sizes), separate address-bar chips
(network, headers, API switch, fakes, emulation, screen sizes, public link, build light), the
tab's red count, and bars. The address bar can show four chips at once. Nobody can find the
rest.

## Rules (from the design)

1. **Quiet when normal.** At rest: `● :3010 node`. Nothing else.
2. **State, not buttons.** Color and counts carry the news; actions are one hover/click away.
3. **Changes stay loud.** Anything that changes how the page behaves (slow network, offline,
   extra headers, API switch, fake replies, dark/motion/language override, screen sizes,
   public link) shows as a token with ✕ to undo. More than 3 tokens fold into `+N`.
4. **Use decides the place.** 4 pinned tools on hover, the rest in the panel, all in ⌘K.
5. **One home.** No other dev chips in the address bar.

## What the pill shows

| Segment | When | Click |
|---|---|---|
| Server `● :3010 node` (+ `via nginx`) | a local server serves the page | opens the panel |
| Build state in the dot (green / amber pulsing / red) | LOCAL-263 knows it | panel, error at the top |
| Stopped `○ stopped · <workspace>` | stable address with no server (LOCAL-258) | panel with Start it |
| Errors `⚠ 3` | page has console errors or failed requests | panel footer: notes + Fix with agent |
| Override tokens `🐌 Slow 3G ✕` … | a per-tab override is on | ✕ undoes it; token click opens its dialog |
| Public `🌐 Public ✕` | a tunnel is up | ✕ stops sharing |

On a page that is **not** local, the pill still appears when an override is on (a throttled
external page must still say so), with only the tokens.

## The panel

Anchored under the pill, about 390px wide, `role="menu"` so keyboard and tests keep working:

- **Header:** server, uptime, proxy note; Restart, Stop, Open terminal.
- **Search:** filters tiles as you type (`⌥D` hint).
- **Quick switches:** network speed ▾, Dark, Less motion, No cache, Language ▾.
- **Tiles in groups** (`role="menuitem"`, same names as today's menu items):
  - Look & debug: Server log, Screen sizes, Routes, Requests
  - Change & test: Fake reply, Switch API, App states, Two users, Reset site, Lighthouse,
    Headers, Check after agent edits (switch)
  - Share: On phone, Public link, Open in… (other browsers), Copy address (stable / https)
- **Footer** (only with errors): request-error notes (LOCAL-266) and **Fix with agent**.

Pinned tiles have a small dot. Right-click a tile to pin or unpin it (max 4). Defaults:
Restart, Server log, Screen sizes, On phone.

## What moves

- Address bar: `TabNetworkChips`, `PublicLinkChip`, `ScreenSizesChip`, the badge's
  `BuildStatusLight` and `StableHostStoppedBadge` fold into the pill. The toolbar keeps one seam
  line (`<DevPill …/>` where `<DevServerBadge>` is now) and loses the `TabNetworkChips` line.
- Badge dropdown → the panel.
- Page ⋯ menu: the Network, Page toggles, Open in and Screen sizes items **stay** (people look
  there too); they open the same dialogs.
- The tab's red count stays on the tab; its menu stays.

## Steps (Forca Tasks goal "Dev pill")

1. **Pill and tokens.** `DevPill` with server, build dot, stopped, error and override segments,
   `+N` folding, ✕ undo. Replace the separate chips. Keep `data-forca-dev-badge` on the server
   segment so existing tests keep finding it.
2. **Dev panel.** Header, search, quick switches, grouped tiles that call the existing actions
   and dialogs, errors footer. Replaces the badge dropdown. Existing e2e tests that click badge
   menu items must pass unchanged or with small selector updates.
3. **Hover row and pins.** 4 pinned tools on hover (no layout shift: the row slides in inside
   the pill), right-click to pin/unpin, stored per user.
4. **Keys and ⌘K.** ⌥D opens the panel for the active tab (check for conflicts first); every
   tool is a ⌘K command named "Dev: …", only offered where it works.
5. **Polish and checks.** Narrow address bars (pill shrinks to the dot + counts), keyboard
   path, theme tokens, screenshots in light and dark, full fleet e2e for the dev tools.
