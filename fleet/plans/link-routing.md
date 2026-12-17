# Plan: link routing ("air traffic control")

Status: built, steps 1–7 (2026-12-17).

Goal: a link you click in another app lands in the right place in Forca, in the right space,
workspace or chat, signed in with the right profile, with no setup. When Forca is not sure,
it asks once and remembers the answer.

## What Forca does today

- Forca can be the Mac's default browser (`src/main/fleet/link/default-browser.ts`).
- A link from another app goes `open-url` → `routeOutsideLink` (`outside-link-route.ts`) →
  the renderer's `openOutsideLink` (`fleet/browser/sidebar-tabs/open-tabs.ts`). It always
  opens as a tab of **the workspace on screen**. With no workspace open, it goes to the
  Personal space.
- The other setting is the **link window**: a small window with a workspace picker
  (`link-window.ts`). It remembers only the last workspace you picked (`fleet-link.json`).
- There are no rules. Forca does not know which app sent the link.

So today every Slack link about project A lands in whatever you are looking at, often project B.

## What other browsers do

| Product                        | Matches on                                                 | Sends to                                    | Learns?                                                                                                        |
| ------------------------------ | ---------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Arc, Air Traffic Control       | URL "contains" or "is exactly"                             | a space, the last space, or Little Arc      | No. Rules are typed by hand in Settings.                                                                       |
| Dia, Link Rules (Nov 2026)     | URL                                                        | a profile                                   | Yes. It offers a rule when you keep dragging tabs between profiles. Imports Arc rules.                         |
| Crest, Link Routing            | URL "contains" or "is exactly", in order, first match wins | a space                                     | Yes. Moving a quick window to a space remembers that space for the site.                                       |
| Ardia, Air Traffic Control     | **source app** + site or pattern                           | profile, plus tab, window or a small pop-up | No, but has "Try a link" to preview where a link goes, and script hooks.                                       |
| Zen, Space Routing             | contains, equals, regex                                    | a space                                     | No. An add-on routes by **which Slack workspace** you were in.                                                 |
| Velja, Finicky, Choosy, OpenIn | URL, source app, modifier keys, Focus mode                 | a browser or profile, or the site's own app | Velja: ⌘-click in the picker makes a rule. Strips tracking, unwraps redirects, opens Zoom/Figma in their apps. |
| Edge                           | which kind of account the site signs in with               | a profile                                   | Automatic, but users say it is unreliable.                                                                     |

Arc stops working on 22 Dec 2026 (arc.net). Arc users are moving now, and their routes are in
`StorableLinkRouting.json`.

**What none of them has:** they only know URLs and profiles. They do not know your projects,
branches, pull requests, dev servers, tasks or agents. Forca knows all of these. That is where
the magic comes from: most links can be routed **with no rules at all**.

## The idea: one router, many clues

Every link goes through one function: `routeLink(link, clues) → { place, profile, how, why }`.

- **place**: a space, a workspace, a chat's room, the link window, the system browser, or a
  Mac app (Zoom, Figma).
- **profile**: the browser profile or container.
- **how**: show it now, or drop it quietly with a badge.
- **why**: one short line, shown to the user ("Your branch `fix/login` has this PR open").

Clues are checked in this order. The first sure answer wins.

1. **Your own rules.** Written by you, or made by Forca from your corrections (see "Learning").
2. **Already open.** The same address is open in some tab: switch to that tab. No copy.
3. **Things Forca knows for sure** (no AI, no setup):
   - `localhost:5173` or `*.local`: the workspace whose terminal runs that server.
     `dev-server-info.ts` already finds the terminal and workspace for a port, and
     `printed-urls.ts` records which workspace printed which URL.
   - A GitHub pull request, issue, branch, commit or Actions run: the workspace on that branch
     or with that PR linked (`linkedPR` in the sidebar facts). Any other URL under
     `github.com/<owner>/<repo>`: that repo's space. Same for GitLab.
   - A preview deploy (Vercel, Netlify, Coolify previews) whose name holds a branch: that
     branch's workspace.
   - A task link (Asana, Linear, Forca Tasks): the workspace or chat that works on that task
     (`src/main/fleet/trackers/`).
   - A sign-in return (OAuth callback, magic link email): back to the workspace where you
     opened that site in the last 10 minutes, next to the tab that started the sign-in.
4. **Who sent it.** The app in front when the link arrived (Slack, Mail, Linear) and its window
   title (the Slack channel, the email subject). Forca learns "#payments in Slack → Payments
   space" from your first correction.
5. **What you did before.** Where links to this site ended up last time (Crest's idea, but per
   site and per sender).
6. **Which profile is signed in.** If only the Work profile has cookies for `acme.atlassian.net`,
   open it there.
7. **Ask Haiku** (optional, off by default). Only when clues 1–6 found nothing. It gets the URL,
   the page title and your space names, and picks a space or says "not sure".
8. **Fallback.** The setting you have today: the workspace on screen, or the link window.

## Making it feel like magic

These are the moments the user notices.

1. **Zero-config day one.** You open Forca, click a PR link in Slack, and it opens next to the
   branch it belongs to. You set up nothing. Every repo you added already routes its GitHub,
   localhost and preview links.
2. **The landing chip.** A link that went somewhere other than the screen you are on shows a
   small chip for 6 seconds: "Sent to **Payments** · #payments in Slack · Undo · Move ▾".
   "Move" is the teaching moment (see "Learning").
3. **Quiet landing.** In a call or deep in a chat, links can land without switching your screen.
   The target space's dock icon gets a dot with a count, like mail. Click to go there.
4. **The link becomes an action.** Forca knows which chat made a PR or a branch. So:
   - A link to a **review comment** opens in that chat's room with a button "Ask the agent to
     fix this".
   - A link to a **failed CI run** opens in the room with "Fix the failing check".
   - A **Sentry or error** link opens in the repo's space with "Investigate in a new chat".
     No other browser can do this, because no other browser has the agent that wrote the code.
5. **Meetings.** A Meet or Zoom link opens in the Zoom app or a small window. If the calendar
   event names a project, Forca also opens that space and the meeting's notes page. No product
   we found does this.
6. **Clean links.** Remove tracking parameters, unwrap Slack, Google and Outlook "safe link"
   redirects, and expand short links before routing. Then routing sees the real URL.
7. **Hold a key to choose.** Hold ⌥ while clicking a link anywhere on the Mac: the link window
   opens with the picker, whatever the rules say.
8. **"Why here?"** Right-click a page's tab: "Why did this open here?" shows the clue that
   decided, with "Change…".

## Learning

- Moving a page that came in by a link (drag to another space, the chip's "Move", or the tab
  menu) records: site, sender app, sender window title, from where, to where.
- The **second** time the same move happens, Forca offers a rule in the chip: "Always send
  `linear.app/acme` to **Acme**? · Yes · No". One click. It never makes a rule silently.
- Rules made this way are normal rules: you can see, edit and delete them in Settings.
- A rule whose target was deleted turns off, and Settings shows it as broken.

## Settings › Links

- **Where links go when Forca is not sure:** workspace on screen (today's default), the last
  space a link went to, the link window, or a quiet "Unsorted" list in the sidebar.
- **Rules**, in order, drag to reorder. Each rule: when (site, URL pattern, sender app, sender
  window title contains), then (space, workspace, room, link window, system browser, Mac app),
  profile or container, show now or quietly.
- **Smart routes** (on/off each): dev servers, GitHub/GitLab, previews, tasks, sign-in returns,
  meetings, open tabs, learn from my moves, ask Haiku.
- **Try a link** (from Ardia): paste a URL, pick a sender, see where it would go and why.
- **Import from Arc:** read Arc's `StorableLinkRouting.json`, match Arc spaces to Forca spaces
  by name, and let the user fix the rest. Timely: Arc shuts down this month.
- **Links inside Forca** (off by default): rules also apply to links clicked in chats, pages
  and terminals. Today those already open in the chat's room; this only adds "send banking
  sites to the system browser" kinds of rules.

## How it would be built

- **Links still arrive in main**, as today. At arrival, main asks the Mac which app is in
  front and the title of its window, and sends `{ url, senderApp, senderTitle, keys }` to the
  renderer instead of a bare URL. The app name and bundle id need no permission. The window
  title and held keys need Accessibility, which the Mac helper in `native/computer-use-macos`
  already asks for. Without it, those clues are just skipped.
- **The router lives in the renderer**, in `src/renderer/src/fleet/link-routing/`, because it
  needs the store: spaces, workspaces, tabs, chats, linked PRs. `openOutsideLink` becomes a
  call to the router. Each clue is one small file with its own unit tests, so it is easy to add
  more.
- **Main-side facts** (dev server ports, tracker tasks, profile cookies) are asked over the
  existing fork IPC (`fleet-api.ts`). No new upstream RPC methods.
- **Storage:** rules and learned moves in a fork store (`forca.link-rules.v1`), like the other
  fork stores. The link window keeps working, and it calls the same router to pre-select its
  picker.
- **No new upstream seams.** All of this sits behind the existing `onOpenLink` hook and the
  `src/main/fleet/link/` folder.

## Build order (each step works alone)

Tracked in Forca Tasks: goal "Link routing", steps 1–7 are LOCAL-293 to LOCAL-299.

Step 1 lives in `src/renderer/src/fleet/link-routing/`: `forge-link.ts` (GitHub and GitLab links),
`same-address.ts` (open tabs, agent-printed links), `route-link.ts` (clue order, dev servers from
upstream's port scan), `land-link.ts` and `LinkLandingChip.tsx` (open, chip, Undo, Move). The
outside-link hook in `fleet/spaces/register-spaces.ts` calls `landOutsideLink`. With no clue the
link opens on screen as before, with no chip. E2E: `tests/e2e/fleet/link-routing.spec.ts`.

Step 2 adds `link-rules.ts` (matching, the offer), `link-routing-store.ts` (`forca.link-rules.v1`),
`settings/` (Settings › Links: unsure links, the clue switches, rules with up and down buttons,
Try a link, the Arc import) and main's `src/main/fleet/link/link-routing-ipc.ts` (link window,
system browser, reading Arc's files). The window now always takes outside links from main, and
the router opens the link window itself when that is the fallback or a rule's target. A link no
rule or clue placed shows a short "Opened here" chip with Move, so it can teach Forca. The old
"Open links from other apps in" row left Settings › Spaces; its value seeds the new fallback.
Not in step 2: rules for links clicked inside Forca (off by default when built), and learning
from drags in the sidebar (only the chip's Move teaches so far). Rules now also reorder by
dragging a row's handle (dnd-kit, in `LinkRulesList.tsx`); the keyboard works too (Space,
arrows, Space), and screen readers hear the rule and its new place, not its id.

Step 3 adds the sender. At `open-url`, main's `src/main/fleet/link/link-sender.ts` asks
`lsappinfo` for the apps front to back (no permission, a few milliseconds) and takes the first
that is not Forca. The link reaches the window with `{ name, bundleId, arrivalId }`. The window
asks for the sender's front window title by `arrivalId`; main reads it through the computer-use
helper's `listWindows`, only when that helper already has Accessibility (it never asks). A link
waits for the title (at most 800 ms) only when an enabled rule reads that app's title; otherwise
the title fills in later, for learning. Rules gain "Sent from app" and "App window has" (a
channel). Moving two links from the same channel (`payments (Channel) - Acme - Slack` gives
`payments (Channel)`) to one space offers "Always send links from payments (Channel) in Slack
to Acme?"; a site offer wins when both fit. With no title, the whole app is offered after three
moves, all to one space. "Which app sent it" can be turned off in Settings › Links; Try a link
can pick a sender and a window title. E2E sets `FORCA_LINK_SENDER` instead of the real front
app. Not in step 3: the email sender inside Mail (only the window title is read), and links
Forca sends itself through `open` (a link from a Forca terminal may name the app behind Forca).

Step 4 cleans each outside link before routing (`src/shared/fleet/link-cleaning.ts`): it takes
the address out of Slack, Google, Outlook/Teams Safe Links, Facebook, LinkedIn and YouTube
redirect wrappers, drops `utm_*`, click ids and a few site-only trackers (YouTube `si`…), and
follows bit.ly, t.co and other short links in main with header-only requests (5 hops, 2.5 s).
Then, after rules (a rule can still keep a Zoom link in Forca), `link-handoff.ts` sends Zoom
meeting links to `zoommtg://` (passcode kept), Figma files to `figma://`, and Slack messages,
channels and people to `slack://`. Slack needs the workspace id: main reads it from the Slack
app's own `root-state.json`; the App Store Slack keeps that inside its sandbox, so it is skipped
and macOS never asks. Meet has no Mac app, so Meet calls go to the browser that was the default
before Forca. A chip says "Opened in Zoom" with "Open here instead". Settings › Links gains
"Clean links", "Follow short links" and an "Open in their apps" group (one switch per app;
missing apps say so). Try a link shows the cleaned address. E2E sets `FORCA_LINK_APPS_FAKE` and
`FORCA_SLACK_TEAMS`, so nothing launches. Not in step 4: links clicked inside Forca (pages,
chats, terminals) are not cleaned or handed off; Teams, Webex and Linear app links.

Step 5 makes some links actions (`link-actions.ts`). A review comment on a pull request
(`#discussion_r…`, `#r…`, `#pullrequestreview-…`, `#issuecomment-…`, GitLab `#note_…`) lands in
the workspace with that PR, a GitHub Actions run (or a PR's Checks tab) in the workspace of its
branch or PR: main asks `gh api repos/<o>/<r>/actions/runs/<id>` (`link-ci-run.ts`, at most 2 s)
for the run's branch, PRs and result. A Sentry, Bugsnag, Rollbar, Honeybadger or Datadog error
link lands where rules and clues say. A new page from a review comment or a run goes into the
room of the chat that made the PR (`link-action-room.ts`): the tab that printed the PR link
(`linkedItems` origins), else the workspace's only agent chat. The landing chip then shows
"Ask the agent to fix this", "Fix the failing check" (not for a run that passed) or "Investigate
in a new chat". The first two send a short prompt with the link to the chat that owns the page,
or start the room's agent when none does (`sendToTabRoomAgent`); the third always starts a new
room chat that owns the page. E2E sets `FORCA_CI_RUN`. Not in step 5: GitLab pipelines are not
looked up (they land by repo), and a Sentry link is not matched to its repo's space without a
rule.

Step 6 adds quiet landing and the Unsorted list. With "Land quietly" on (Settings › Links, off
by default, per decision 1), a link placed in another workspace opens there as a background tab
(`openTabIn(..., { quiet: true })`, which passes `activate: false`); the screen stays put. The
chip says "Sent to …" with Undo, Move and Show. The space's dock square shows a violet count in
its free top-left corner (`QuietLinkDot.tsx`). A click on the square opens the newest quiet link,
and showing a workspace marks its quiet links seen. The counts are kept for this run only, and
only for tabs still open. "When Forca is not sure" gains "Unsorted list": unsure links then wait
in the sidebar (`UnsortedLinks.tsx`, saved, newest first, at most 30) instead of opening. A click
opens one on screen with the teaching chip; Move sends it to a recent workspace and teaches
Forca like a chip's Move (`link-moves.ts`); X removes it. A space the dock does not show has the
count on its card in the All sheet, and the All button adds those counts up; opening the card
goes to the newest link, as the dock square does. Not in step 6: a link for the workspace on
screen still opens in view.

Step 7 adds three clues. **Signed-in profile:** before a new tab opens, main reads each
browser profile's and container's cookies for the address (`link-profiles.ts`, analytics and
consent cookies do not count). When exactly one is signed in, the tab opens there and the chip
says "In your Work profile, the one signed in here". **Meetings:** after a Zoom or Meet link goes
to its app, main looks in the default Google account's primary calendar, three hours either side
of now, for the event that holds the call's id (`link-meeting.ts`). If its title, else its
notes, names a space (whole words, longest name first), that space opens with the event's
attached notes doc, or just switches there when there is none; quiet landing keeps it in the
background. **Ask Haiku** (off by default): an unsure link still lands at once; Haiku then gets
its address, page title (read by main with no cookies) and the space names through
`fleetLinkRouting.ask`. If it names another space, a chip offers "Move there", or the Unsorted
row shows "→ Space". Nothing moves by itself. Settings › Links has a switch for each. E2E sets
`FORCA_MEETING_EVENT` and `FORCA_LINK_HAIKU_FAKE`. Not in step 7: Try a link does not show the
profile, meeting or Haiku clues; meetings read only the default Google account.

1. **Router and sure clues:** already-open tabs, dev servers, GitHub/GitLab repo and PR links,
   the landing chip with Undo and Move. Zero setup. This is most of the magic.
2. **Rules and learning:** Settings › Links, rules from moves, Try a link, Arc import.
3. **Sender clues:** front app and window title, learned per channel or sender.
4. **Clean links and Mac apps:** tracking, redirects, Zoom/Meet/Figma/Slack handoff.
5. **Link to action:** review comments, CI runs and error links open in the right room with an
   action button.
6. **Quiet landing** and the Unsorted list.
7. **Profile by sign-in, meetings, ask Haiku.**

## Checks

- Unit tests for each clue and for clue order (the first sure answer wins).
- An e2e test in `tests/e2e/fleet/` that sends links with `open-url` while two spaces exist:
  a localhost link reaches its dev server's workspace, a PR link reaches its branch, an unknown
  link falls back, and a "Move" twice offers a rule.

## Decisions (founder, 2026-12-16)

1. A link routed to another space **switches there**. Landing quietly, with a dot on the dock
   icon, is a setting.
2. Rules apply to **links clicked inside Forca** only when a setting is on. It is off by default.
3. **Asking Haiku** about unknown links is a switch in Settings, off by default. It sends the
   URL and page title to the API.

## Open questions

1. Name in the UI: "Link rules" (plain), or a name of our own? Arc and Ardia use "Air Traffic
   Control".
