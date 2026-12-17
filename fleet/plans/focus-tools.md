# Focus tools

Status: approved (2026-12-16), step 1 built. Mockups: `fleet/plans/focus-tools-mockups/index.html` (first pass)
and `variants.html` (three colourful variants for each of six surfaces, with mood colours).

## Goal

People install five or six Chrome extensions to stay focused. Each has its own popup, its own
settings and its own look, and none of them knows about agents. Forca builds the useful parts in
as one feature: one **Focus** control, one rules list, one card style for every interruption, and
it also quiets agents while you focus.

## What people use today (and what we take)

| Extension (Chrome users)                                       | What it does                                                                       | What Forca takes                                                                                        |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| BlockSite (~0.3–1M), StayFocusd (~700k), LeechBlock NG (~100k) | Block sites, schedules, daily time budgets, a "nuclear" lock, a wait before unlock | Site rules: block during focus, or a daily budget; a short pause before "open anyway"; an optional lock |
| Intention, one sec (mobile)                                    | Ask "why are you opening this?" before a site                                      | The pause card asks for a reason; reasons show in the day's log                                         |
| Marinara, Forest, FocusBlock                                   | Pomodoro timer, breaks, streaks                                                    | Focus sessions: 25/50/custom with breaks, tied to a task                                                |
| News Feed Eradicator, Unhook, DF Tube                          | Hide feeds, Shorts, recommendations, comments                                      | Calm pages: per-site switches that hide feeds and suggestions                                           |
| Just Read, Mercury Reader                                      | Clean reading view                                                                 | Already built (reading mode). Focus can open readable pages in it                                       |
| Momentum                                                       | New tab shows today's one focus                                                    | The new tab shows the current session and its task                                                      |
| Noisli, Rofocus                                                | Background sounds                                                                  | Built-in rain, brown and white noise, made in the app (no files)                                        |
| OneTab, Tab Wrangler, The Great Suspender                      | Park or sleep idle tabs                                                            | "Park other tabs" at session start; idle tabs already sleep (keep-loaded)                               |
| StayFree, Webtime Tracker                                      | Time spent per site                                                                | Time on sites, kept on this Mac only                                                                    |

Sources: chrome-stats.com listings for StayFocusd, BlockSite and LeechBlock NG (Dec 2026); the rest
are named in 2026 productivity roundups (Zapier, Superhuman, ClickUp) without user counts.

## Rules (the UX contract)

1. **One control.** A Focus pill in the title bar. Idle it shows a small target icon. Running it
   shows the time left and the task. ⌥⇧⌘F opens its popover (⌘⇧F is upstream's Search).
   Everything else is in the pill's popover and the Focus page.
2. **One card style.** A blocked site, a pause before "open anyway", a break, and the agent digest
   all use the same calm card drawn over the pane (the reading view and popup overlay use the same
   anchor). No browser error pages, no system dialogs.
3. **Kind, not preachy.** No guilt text, no scores, no trees. Plain facts: "Blocked until 12:30".
4. **Agents keep working, quietly.** During a session, agent notifications, sounds and dock bounces
   are held. An agent that is blocked on a question is held too, but the focus pill shows how many
   are asking, so you can choose to look. Everything arrives as one short digest at the break.
5. **Local only.** Rules, sessions, reasons and site times stay on this Mac. Nothing goes to a model.
6. **Off by default.** No site is blocked until you add it. Calm pages ship with suggested sites,
   each off until switched on.

## Parts

### Focus sessions

- Start from the pill: length (25, 50, 90, custom), an optional task (from Forca Tasks or typed),
  and switches for "park other tabs", "sound", "quiet agents".
- Breaks: 5 min after 25, 10 after 50. The break card shows the agent digest and "Start next".
- Ending early asks nothing; the log keeps the real length.
- State lives in one renderer store (`fleet/focus/focus-store.ts`), saved in local storage so a
  restart keeps the session running.

### Site rules

- A rule is `{ pattern, mode: block | budget, minutes?, when: focus | always | schedule }`.
  Patterns are host names with an optional path (`youtube.com/shorts`).
- **Block**: the tab shows the blocked card over the page. The page does not load: the renderer
  watches the guest's main-frame navigations and stops them, so no upstream code changes.
- **Open anyway**: a 15 second pause with a reason field, then the page opens for 5 minutes. The
  reason goes in the day's log.
- **Budget**: active time on matching sites counts down (only while the tab is visible and the
  window has focus). At zero the site is blocked until midnight.
- **Lock** (optional, per session): while on, rules cannot be edited and "open anyway" is gone.

### Calm pages

- A built-in list of CSS hide rules per site: YouTube (home feed, Shorts, suggestions, comments),
  X (For you feed, trends), Reddit (home feed, sidebar), LinkedIn (feed), Facebook (feed),
  Instagram (feed, Reels).
- Injected into the guest with `insertCSS` on load. Rules are data in
  `src/shared/fleet/focus/calm-rules.ts`, so a broken selector is a one-line fix.
- Switches live in the site's ✦ menu ("Calm this site") and on the Focus page.

### Time on sites

- Counts active seconds per host from the visible browser tab. Kept per day for 30 days.
- The Focus page shows today and the last 7 days: top sites, focus sessions, reasons given.

### Sounds

- Rain, brown noise and white noise made with Web Audio in the renderer. Volume in the popover.
  Plays only during a session.

### Agent quiet

- While a session runs, the fleet notification path holds agent notices instead of showing them.
  Notices of type "waiting for your answer" are held too; the pill shows their count (`?2`), and
  the break card lists them first (decided 2026-12-17, built 2026-12-18).
- The break card lists the held notices in one line each, with a link to the chat.

## Design choices (2026-12-16, from `variants.html`)

Each session has a **mood** with its own colours, used on every surface: Deep work (violet,
50 min), Write (green, 25), Review (amber to coral, 25, agents not held), Learn (pink to violet, 45).
A mood is a saved setup: length, agent quiet, and later its blocks and sound.

1. Where focus lives: **A**, the title bar pill with a ring that fills.
2. Starting: **A**, a popover with four mood cards, a task field and lengths.
3. A blocked site: **A**, the breathing card; "Open for 5 min…" leads to the reason step.
4. The break: **A**, one digest card, one line per agent, coloured by result.
5. Calm pages: **A**, the feed replaced by one search box.
6. Stats: **A**, the day as one coloured strip by mood, then sites.

## Steps

1. **Sessions and agent quiet.** The pill, the popover, timer and breaks, the store, ⌘⇧F, holding
   agent notices and the digest on the break card. e2e with a fake `claude`.
2. **Site rules.** Rules store, navigation watch, blocked card, open-anyway pause with a reason,
   budgets, lock. e2e on local test pages.
3. **Calm pages.** The hide rules, the ✦ menu switch, Focus page switches. Screenshots per site.
4. **Focus page, time on sites, new tab.** The Focus page (Now, Rules, Time), time counting, the
   session line on the new tab, "park other tabs".
5. **Sounds.**

**Step 1 built (2026-12-16).** The pill sits in the left title bar after the sidebar button
(`ForcaFocusPill`); its popover holds the start panel (moods, task, 25/50/90, agent quiet) or the
running panel (time, task, the switch, End). The session lives in `forca.focus.v1` through
`createSharedLocalJson`, so every window shows it and held notices from several windows merge.
Phases are worked out from the start time (`src/shared/fleet/focus/focus-session.ts`): focus,
then a break of 5 min (10 after 50 or more), then over. The break card (`ForcaFocusHost`) shows
from the break until Next or Done; × hides it in that window. Agent quiet holds inside
`deliverAgentAttentionNotification`, so terminal and chat agents both go through it; it holds only
notices Settings would show, keeps one line per agent (newest wins), and lets an agent that waits
on you through. Small choices: Review starts with agents not held; the card's rows open their chat
with `activateWorktreeAgentPane`. When the focus time ends while no Forca window
is in front, a system notice says so (task, break length, how many updates wait); every window
asks at that moment and main shows it once per session (`src/main/fleet/focus/focus-notice-ipc.ts`).
Clicking it brings the window forward. It follows the Settings master switch for notices.

**Step 2 built (2026-12-17).** The site list lives in `forca.focusSites.v1` (shared across
windows): rules, minutes used per day (30 days kept), open-anyway passes and the last 100 reasons.
A rule is a site (host, optional path) with a mode: during focus, always, or minutes a day. The
renderer works out what is blocked now (`activeFocusBlocks` in
`src/shared/fleet/focus/focus-sites.ts`) and sends the list to main, which cancels those pages
through the ad blocker's request check (`src/main/fleet/focus/focus-blocks.ts`). This differs from
the plan's "watch navigations in the renderer": a cancelled request never loads at all. The
renderer only wakes at the next change (focus end, a pass running out, midnight), not on a timer.
`FocusSiteLayer` covers the tab with the breathing card. "Back to work" goes to the page the tab
showed before, or closes a tab that opened straight onto the site. "Open for 5 min…" asks why
(three quick reasons or your own words) and unlocks after a 15 second pause. Budgets count 10
second steps while the window has focus and a matching page is shown. The start panel has
"Block distracting sites" (on for Deep work, Write and Learn) and "Lock until the focus time
ends", which hides Open for 5 min, End, and removing rules. Sites are added in the popover's
"Distracting sites" page or with "Block during focus" in a page's ⋯ menu.

**Step 3 built (2026-12-17).** Calm rules are data in `src/shared/fleet/focus/calm-rules.ts` for
YouTube, X, Reddit, LinkedIn, Facebook and Instagram: each site's feed pages, what to hide on its
other pages, and its search address. On a feed page with calm on, `FocusSiteLayer` covers the page
with one search box in the mood colour (variant A); a search goes to the site's own search. "Show
feed once" shows that page's feed until the tab leaves it; "Settings" opens the calm list in the
Focus popover. Other pages get the hide CSS through the site theme binding
(`calm-pages-css.ts`), so it comes back after each load and leaves when calm goes off. Calm works
all day, not only in a session. Switches: "Calm this site" in a page's ⋯ menu and "Calm pages" in
the Focus popover (`forca.calm.v1`). Overlap with YouTube: there is one switch. YouTube's calm
switch is Settings › Video › Focus (fleet/plans/youtube.md), which already hides Shorts, the home
feed and suggestions; calm adds only the search box on its home and Shorts pages. No new upstream
lines: the card uses the step 2 layer and the menu item uses the step 2 menu slot.

**Step 4 built (2026-12-17).** The Focus page opens from the popover ("Focus page: your day and
all rules") as a large window over the app, not a top-level view like Memory: that would need three
more upstream files, and a window is enough for a page you visit for a minute. Tabs:

- **Now**: the start or running panel, today's focused time (a click opens Time), and parked tabs.
- **Rules**: the distracting sites list and the calm pages list, the same components as the popover.
- **Time** (variant A): focused time, sessions and "opened anyway" for the day; the day as a ribbon
  by mood with amber ticks where a blocked site was opened; the last 7 days as small bars (a click
  picks the day); time per site, with budgets in amber as "14 of 20 min" and "calm on" marks; the
  day's reasons. "Count time on sites" turns the counting off.

Sessions are logged in `forca.focusLog.v1` when they end or the next one starts, with the real
focus length (`src/shared/fleet/focus/focus-log.ts`); under a minute is not kept. Time per site is
counted by the same 10 second meter as budgets: the window in front, pages shown, blocked pages not.
Both are kept 30 days. "Park tabs not on screen (N)" in the start panel closes the open workspace's
browser tabs that are not on screen, kept loaded, pinned or opened by a chat (the tab tidy list),
and keeps them in a list like OneTab; "Reopen all" on the break card and the Now tab brings them
back. The new tab page shows the running session as one mood-coloured line with the time left.

**Step 5 built (2026-12-17).** The start and running panels have a "Sound" row: Off, Rain, Brown
noise, White noise, and a volume slider once a sound is on. The sound is part of the session
(`sound` in `forca.focus.v1`), "Next" keeps it, and each mood remembers its last sound; the volume
is one setting for all. The noise is made in the renderer (`focus-noise.ts`): 12 seconds of white,
brown or rain (pink noise plus soft drops), made to loop without a click, played through Web Audio
with a short fade in and out (`focus-sound-player.ts`). It plays only in the focus time, not in the
break. Every window runs the player, but a Web Lock lets only one play at a time.

## Decided questions (2026-12-17)

- Where the control lives: **both**. The title bar pill stays, and a sidebar rail button opens the
  Focus page.
- How strict "open anyway" is: **as built**. A reason and a 15 second pause, then 5 minutes; the
  session's Lock switch removes it.
- Agent quiet: **questions as a quiet badge**. During a session an agent's question shows no notice;
  it shows as a small count on the focus pill until the break, and the break card lists it first.
