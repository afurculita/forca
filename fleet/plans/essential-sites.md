# Essential sites: fast, with their own tools

Status: approved 2026-12-18 (decisions below), nothing built. Goal "Essential sites: fast, with their own tools" (g-8e5470ee), steps 1 to 9 = LOCAL-395 to LOCAL-403. Asked in chat: "some websites need to be considered
essential for the web exploration like youtube, google, wikipedia, facebook, and find others. These
need to be highly optimized to work in Forca. Highly customized tools for these websites … make
them very fast. Precache things if needed."

## Goal

The handful of sites people open every day open faster in Forca than in Chrome, and each one has
the tools people now get from extensions, built in and calm. All of this sits on the live page:
signing in, posting, voting and paying keep working.

## What Forca already has

| Site           | Built                                                                                         | Plan                               |
| -------------- | --------------------------------------------------------------------------------------------- | ---------------------------------- |
| YouTube        | Video panel: summary, transcript, ask, notes, sponsor skip, two languages, comments           | `youtube.md`                       |
| Wikipedia      | Reading view: cover, map, link peeks, languages, "Simpler", next articles                     | `wikipedia.md`                     |
| Hacker News    | Site theme: folded replies, poster marks, new-comment marks                                   | `hacker-news.md`                   |
| Reddit, GitHub | Site theme recipe only (font, size, width)                                                    | `site-themes.md`                   |
| Every site     | Ad and tracker blocker, tracking removed from links, reading view, ✦ Ask, Focus site blocking | `adblock.md`, `reading-mode.md`    |
| Google sign-in | Upstream sends a Chrome user agent to Google sign-in pages, so Google lets you sign in        | `browser-session-ua.ts` (upstream) |
| Speed          | Nothing yet: no preconnect, no prefetch, no warm tabs, no load-time numbers                   |                                    |

## The essential sites

Picked by how often people open them and how much an extension stack changes them today.

**Tier 1 (build first):** Google Search, YouTube, Wikipedia, Gmail, Facebook, Instagram, X,
Reddit, GitHub.

**Tier 2:** LinkedIn, Amazon, Google Maps, Google Docs and Drive, WhatsApp Web, ChatGPT and
claude.ai. News sites are covered by reading mode.

**Streaming sites (WebKit):** Netflix, Spotify, Disney+, Prime Video, Apple Music. They need DRM.
Forca runs stock Electron 45.6.1, which has no Widevine. Following Crest (github.com/pauljoda/Crest),
these sites open in Apple's WebKit view inside the tab, which has FairPlay DRM on every Mac. See
"Streaming sites in WebKit" below.

## Decisions (user, 2026-12-18)

- Tier 1 is the nine sites above. Stack Overflow was dropped: few people use it now (user, 2026-12-18).
- Social feeds (Facebook, Instagram, X) show as the site serves them, with ads, Reels and Promoted
  posts hidden. "Calm" (feed hidden) is one click away, and Focus mode turns it on.
- No warm tabs. Only the cheap speed-ups: warm connections, start on press, prefetch, instant back.
- DRM sites: copy Crest's solution and run them in WebKit.

## Rules (the UX contract)

1. **Live page, never a copy.** Tools restyle or add to the site. Nothing the site does stops working.
2. **No new toolbar buttons.** Site tools live in the controls Forca already has: "Aa" (site
   look), 📖 / ▶︎ (reading and video panel), ✦ Ask, and the site's row in Settings.
3. **One file knows each site.** All markup knowledge for a site sits in its site pack. When the
   site changes its markup, one file breaks, and the tool hides itself instead of breaking the page.
4. **Off in one click.** Each site's tools turn off for that site from "Aa". Hidden things (a feed,
   Shorts) always have a "show anyway" link in their place.
5. **Speed never costs privacy.** Preloading only goes to sites the person already uses, or to the
   link under the pointer. Nothing is sent to Forca's servers.
6. **No AI labels or sparkle icons** in site tools (decided 2026-12-17 for reading and video).

## Speed: what makes a site feel instant

### Measured (step 1, 2026-12-18)

`fleet/research/site-speed/run.mjs` loads each site in Forca's engine (Electron 45.6.1 = Chromium
156, a `<webview>` with Forca's switches and user agent) and in Google Chrome 159, taking turns, 3
runs each, signed out. Medians in ms from the start of the page load. "Largest paint" is when the
main content shows. Raw data: `fleet/research/site-speed/results/2026-12-17T22-28-48-889Z.json`.

| Site          | First byte, Forca / Chrome / Forca after preconnect | Largest paint, first visit: Forca / Chrome / Forca after preconnect | Largest paint, second visit: Forca / Chrome |
| ------------- | --------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------- |
| Google        | 99 / – / 120                                        | 1596 / – / 1308                                                     | 1244 / 1420                                 |
| YouTube home  | 160 / 235 / 159                                     | 944 / 1148 / 924                                                    | 576 / 764                                   |
| YouTube video | 114 / 233 / 138                                     | 704 / 972 / 868                                                     | 788 / 1312                                  |
| Wikipedia     | 264 / 160 / 59                                      | 496 / 384 / 280                                                     | 132 / 136                                   |
| Gmail         | 625 / 709 / 474                                     | 1132 / 1176 / 1060                                                  | 880 / 896                                   |
| Facebook      | 223 / 174 / 124                                     | 1612 / 1636 / 1800                                                  | 1368 / 1280                                 |
| Instagram     | 328 / 337 / 282                                     | 884 / 880 / 848                                                     | 740 / 628                                   |
| X             | 278 / 244 / 213                                     | 700 / 400 / 532                                                     | 320 / 296                                   |
| Reddit        | 158 / 128 / 162                                     | 1008 / 364 / 928                                                    | 648 / 984                                   |
| GitHub        | 619 / 211 / 50                                      | 1088 / 636 / 480                                                    | 144 / 172                                   |

What this says:

- **Forca's engine is as fast as Chrome** on most sites, first and second visit. Differences of
  100–200 ms swing both ways between runs.
- **Preconnect is the big win for a first visit:** first byte drops by 100–570 ms (GitHub 619 →
  50, Wikipedia 264 → 59, Gmail 625 → 474) and the main content shows up to 600 ms sooner. Google
  and YouTube gain nothing; their connections are already fast.
- **GitHub's first connection is about 400 ms slower in Forca's engine** than in Chrome, in all
  three runs. Preconnect hides it. The cause is not known yet (to look at in step 2).
- **Reddit challenges Forca's engine.** Each first visit in Forca went through Reddit's bot check
  (`?solution=…` in the address) and 1.6 MB; Chrome got a 5-request, 0.5 MB page. Which page is the
  real one needs a look on a real Forca tab (step 5).
- **Google blocks automated Chrome** ("unusual traffic" page), so Chrome's Google numbers are
  missing. Forca's engine was not blocked.
- **Back-forward cache is on** in Forca's webviews, as in Chrome: going back shows the page from
  memory, with no new request. Lever 4 needs no work.
- **Speculation rules work in webviews** the same as in Chrome: a prerender rule made both fetch
  the page early (`Sec-Purpose: prefetch;prerender`) and reuse it on click. Lever 3 can use them.
- **Forca's engine is three Chromium versions behind Chrome** (156 vs 159). Upstream Orca picks the
  Electron version.
- The real Forca app is measured below (FOR-421).

### Measured in the real app (FOR-421, 2026-12-23)

`fleet/research/site-speed/forca-live.mjs` opens hidden tabs in the running Forca (the person's own
profile, signed in, ad blocker on at Standard), reads timings over the DevTools port, loads the
same address again in the tab (warm), and closes it. 3 rounds, 25 of 30 loads measured (5 lost to a
Forca restart and tab timeouts). Raw data: `results/forca-live-2026-12-23.json`. Medians in ms.

| Site          | First visit: first byte / page ready / full load | Again: first byte / page ready / full load | New connection needed | Ads blocked |
| ------------- | ------------------------------------------------ | ------------------------------------------ | --------------------- | ----------- |
| Google        | 153 / 711 / 2483                                 | 164 / 704 / 2888                           | 1 of 3 (+223 ms)      | 8–9         |
| YouTube home  | 212 / 1582 / 1651                                | 220 / 1091 / 1235                          | 0 of 3                | 1           |
| YouTube video | 184 / 967 / 2387                                 | 224 / 1467 / 2049                          | 0 of 2                | 2           |
| Wikipedia     | 410 / 602 / 880                                  | 98 / 127 / 234                             | 2 of 3 (+282, +705)   | 0           |
| Gmail         | 493 / 716 / 1011                                 | 714 / 808 / 1075                           | 0 of 2                | 0           |
| Facebook      | 388 / 1735 / 4499                                | 241 / 385 / 678                            | 2 of 2 (+250, +132)   | 0           |
| Instagram     | 167 / 587 / 2650                                 | 174 / 349 / 667                            | 1 of 3 (+264)         | 0           |
| X             | 86 / 242 / 3332                                  | 6 / 175 / 3628                             | 0 of 3                | 0–1         |
| Reddit        | 460 / 1237 / 3017                                | 287 / 944 / 2309                           | 2 of 3 (+242, +305)   | 1           |
| GitHub        | 868 / 1036 / 1464                                | 695 / 767 / 840                            | 3 of 3 (about +200)   | 0           |

What this says:

- **Connections go cold between visits.** In 11 of 25 first visits the tab had to open a new
  connection, costing 130–705 ms. Wikipedia's first byte was 90 ms on a live connection and
  410–794 ms on a new one. A run took about 5 minutes, so connections idle that long are gone.
  Today's preconnect fires on hover, on the address bar and for the top five sites at start; it
  does not keep them warm later. Follow-up: warm the person's top sites again when Forca comes to
  the front and every few minutes while it is used.
- **Signed in, GitHub is slow at the server:** about 650 ms after the connection is open, every
  time (signed out it was a cached page, 50 ms after preconnect). Preconnect can save only its
  ~200 ms connection.
- **The ad blocker blocks little on these sites** when signed in: 8–9 requests on a Google search,
  1–2 on YouTube and Reddit, none on the others. Their ads come from their own servers. It costs
  no visible time either.
- **Second visits are much quicker** on the social sites (Facebook full load 4.5 s → 0.7 s,
  Instagram 2.7 s → 0.7 s), from the cache. Gmail is not: it waits on its server each time.
- **Gmail went to Google's sign-in page** in this profile, so its row is that page, not the inbox.
- Not measured here: first and largest paint (a hidden tab never paints, even with a screen size
  and a screencast; step 1's engine numbers stand for those) and press prefetch (it needs a real
  pointer on a visible tab; step 2 checked it in the engine).

Step 1 measures first. These are the levers, cheapest first:

1. **Warm connections.** Electron has `session.preconnect()`. Forca opens the TLS connections to a
   site and its image and script hosts (for YouTube: `www.youtube.com`, `i.ytimg.com`,
   `yt3.ggpht.com`, `rr*.googlevideo.com`) when you start typing its name in the Start box or the
   address bar, and at launch for your five most-used sites. Saves 100–300 ms per first visit.
2. **Start on press, not on release.** Navigation starts on mouse-down on a link (the instant.page
   trick, about 80 ms gained), and links held under the pointer for 65 ms are prefetched. Only for
   same-site links and essential sites, never for sign-out or other GET links with side effects
   (skip `logout`, `signout`, `delete` in the path).
3. **Prerender the likely next page.** Chromium's speculation rules prerender a page fully in the
   background. Google Search already sends them for top results. Step 1 checks whether Electron 45
   webviews honor them. If yes, Forca adds rules for Wikipedia links on hover and the next YouTube
   video in a playlist.
4. **Instant back.** Measured: the back-forward cache is already on in Forca's webviews. Nothing
   to build; keep it on (no `unload` handlers in Forca's page scripts, they turn it off).
5. **Disk cache.** Checked 2026-12-18: nothing to change. `persist:orca-browser` holds 1.4 GB
   (about 106,000 entries, the oldest from 24 November, so nothing has been pushed out) plus
   457 MB of compiled script and WebAssembly. Chrome's own cache on the same Mac is 332 MB.
   Chromium sizes the cache from free disk space; with 140 GB free it is far from its limit.
6. **Themes without a flash.** Insert site CSS at document start (LOCAL-340), so a page never
   shows unstyled for a moment.
7. **Forca's own data cached.** Video summaries and transcripts are already cached. Wikipedia
   link peeks are kept on disk since step 8. Still open: Google result previews for the session.

## Site tools

What people install extensions for today, and what Forca builds instead.

| Site          | Extensions people use                                    | Forca tools                                                                                                                                                                                                                                                                  |
| ------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Google Search | uBlacklist, Vimium, Tampermonkey cleaners, preview tools | Keyboard: j/k between results, Enter opens, ⌘Enter opens in the background. Hide sites you never want (per person list). Peek a result in a side card without leaving. "Search on" Wikipedia, YouTube, GitHub, Reddit from the same box. Sponsored results marked or folded. |
| YouTube       | SponsorBlock, Unhook, DeArrow, Enhancer                  | Built. Add: hide Shorts and home feed (Unhook), honest titles from the summary in place of clickbait (DeArrow-like, local only), playback speed and quality per channel, picture-in-picture into the mini player (`media-player.md`).                                        |
| Wikipedia     | Wikiwand, page previews                                  | Built. Add: preload hovered links, keep read articles for offline reading.                                                                                                                                                                                                   |
| Facebook      | News Feed Eradicator, FB Purity, Social Fixer            | Reels, Suggested and Sponsored posts hidden. "Calm" (feed hidden) one click away in "Aa"; Focus mode turns it on. Counts hidden on request.                                                                                                                                  |
| Instagram     | Unhook-style feed blockers                               | Hide Reels and Explore, Following feed by default, Focus hides the home feed.                                                                                                                                                                                                |
| X             | Control Panel for Twitter, Thread readers                | Following feed by default, Promoted and "Who to follow" hidden, counts hidden on request, a long thread opens in reading view as one article.                                                                                                                                |
| Reddit        | Reddit Enhancement Suite, Old Reddit Redirect            | Recipe exists. Add: j/k between top-level comments, fold a comment tree, open media inline, Promoted hidden, old/new switch remembered per person.                                                                                                                           |
| Gmail         | Simplify Gmail, Mailtrack blockers                       | Calm layout (one column, no side noise), unread count on the tab and the space, tracking pixels blocked (the ad blocker can do it), ✦ Ask on a thread already works.                                                                                                         |
| GitHub        | Refined GitHub, Octotree                                 | Recipe exists. Add: file tree beside code, "Open in Forca" (clone or open the repo as a workspace, open a PR in a worktree). This is a tool only Forca can give.                                                                                                             |

Tier 2 tools beyond these come later, one plan line each when we get there.

## How it works

- **Site packs.** One folder per site, `src/renderer/src/fleet/sites/<site>/`: which addresses it
  matches, the hosts to warm, its theme recipe, its page script (run in the page, undoes itself on
  "off"), its tools, its settings. A small registry, `essential-sites.ts`, lists the packs.
  YouTube, Wikipedia and Hacker News stay where they are; they only add a registry entry.
- **Speed lives in main.** `src/main/fleet/browser/site-speed/`: preconnect (`session.preconnect`
  on `persist:orca-browser`), the warm-tab keeper, cache and back-forward cache switches. The page
  side (mouse-down start, hover prefetch) is one small script injected like the ad blocker's.
- **Measuring.** `fleet/scripts/site-speed.ts` loads each essential site in Forca's real browser
  partition, cold and warm, and records time to first byte, first paint, largest paint and load
  from the page's Performance API. The existing Lighthouse code (`src/main/fleet/lighthouse/`) gives
  a second view. Same sites measured in Chrome for comparison. Results go in this file.

## Steps (each one usable alone)

1. **Measure.** The speed script, numbers for tier 1 in Forca and Chrome, and the checks: do
   speculation rules work in webviews, is back-forward cache on, how big is the disk cache.
2. **Speed layer.** Site registry, warm connections, start on press, hover prefetch, back-forward
   cache, cache size, CSS at document start (LOCAL-340). Measure again.
   **Built 2026-12-18 (`1db8f289a`): site registry and warm connections.** The registry
   (`src/shared/fleet/site-speed/essential-sites.ts`) holds each essential site's asset hosts,
   measured with `fleet/research/site-speed/origins.mjs`. Main opens a site's connections
   (`session.preconnect`) when a link stays 80 ms under the pointer in any page, when the address
   bar's Enter target changes (in the tab's own session), and for the five most-used sites 4 s
   after launch. The same origin is not opened again within 10 s, and addresses on this machine,
   the local network or an IP are never opened.

   **Built 2026-12-18: start on press and hover prefetch.** Each new web page gets Chromium
   speculation rules, added from a separate script world (4741): a same-site link is fetched the
   moment the mouse is pressed on it, so the click about 80 ms later uses the fetched page. On
   Wikipedia, where every link loads a whole page, the fetch starts after a short hover instead.
   Sign-out, delete, remove, unsubscribe, vote, hide and flag links and download links are never
   fetched early (`src/shared/fleet/site-speed/speculation-rules.ts`). Checked in Electron with
   `fleet/research/site-speed/press-check.mjs` and `press-rules.mjs`. Navigating on press was
   ruled out: sites that handle clicks in their own code would break.

   Pages with a strict Content-Security-Policy (GitHub, X, Facebook) refuse the rules. Adding
   `'inline-speculation-rules'` to their policy works (tested), but needs a response-header hook,
   and that hook makes every response of the session wait on the main process. Left out; those
   sites handle clicks in their own code, where a fetched page helps little.

   **Disk cache checked 2026-12-18:** big enough, no change (lever 5). Step 2 is done. Measuring
   the real Forca app (ad blocker on, signed in) needs a test build; tracked as its own task.

3. **Google Search pack.** Mockup: `google-mockups/index.html`.
   **Built 2026-12-18.** A site recipe (`google`, any country domain) adds tools to the results
   page and leaves the page as Google serves it, AI Overview and ads included. Each tool can be
   switched off in the page's "Aa" menu, which also lists the hidden sites with "Show again".
   - Keys: j/k move between results (arrows too, once a result is picked), Enter opens, ⌘Enter
     opens in a background tab, Escape lets go. Keys are left alone while typing.
   - Hide a site: a × on the result under the pointer, or x. The result becomes one line with
     Undo; results from sites hidden before gather at the end behind "Show". The list is kept
     per person (`google-hidden-sites.ts`).
   - Peek: space or ⌥-click opens the result in a split on the right. j/k swap the page, Enter
     keeps it as a tab, Escape closes it.
   - Searching other sites stays with the search shortcuts (FOR-411); nothing is added to the page.

   Results are found by what stays stable: links holding a heading inside `#search`. In 2026
   Google wraps links as `/goto?url=<sealed token>` that only its redirect can read, so such a
   result opens through that redirect and its site is read from the address line (`cite`), the
   "more from this site" link, or a picture's "from host" text. Checked on a saved real results
   page (`fleet/research/google/real-check.mjs`): 9 of 9 results found with the right sites.
   Code: `src/renderer/src/fleet/reading/site-themes/google/`.

4. **Calm social packs:** Facebook, Instagram, X, with Focus hooks. Mockup:
   `social-mockups/index.html`. Calm itself (the feed covered by one search box, "Show feed
   once") was already built by the Focus plan (`fleet/plans/focus-tools.md`, step 3).

   **Decided (user, 2026-12-18):**
   - A hidden post is **folded**, not removed: it shrinks to its faded header ("Shoe Outlet ·
     Sponsored") with Open. Ads, Reels rows, Suggested posts, people and groups to join, X
     Promoted posts and "Who to follow" are folded.
   - Focus turns Calm on **per mood**: each mood (Deep work, Write, Review, Learn) keeps its own
     list of calm sites, used while a session of that mood runs. Your own Calm switches still
     apply outside sessions.
   - **Hide counts** (off by default): numbers become a dotted mark, and hovering one shows it.
   - A long X thread (4 or more posts in a row by the author) lights up 📖, which opens the
     author's posts joined as one article, **and** a quiet "9-post thread · Read as one article"
     line sits at the top of the thread.
   - X home opens on Following every time (For you is one click away); Instagram home opens on
     the Following feed.

   **Build:** one page script per site (`site-themes/social/`), each keeping a
   MutationObserver because these feeds load posts as you scroll. Ads are found the way current
   tools find them (research 2026-12-18): Facebook's obfuscated "Sponsored" label (visible text
   with invisible characters between letters, and `/ads/about` links), Instagram's "Sponsored"
   and "Suggested for you" text and `facebook.com/ads/` links, X's `placementTracking` (older web
   app) and the "Ad" label before the More button (newer `xweb` app). X serves two web apps, so
   each X selector has both forms. The "Aa" menu holds the switches, Calm, and "N folded on this
   page · Show them".

   **Built 2026-12-18.** Code: `src/renderer/src/fleet/reading/site-themes/social/`, one file per
   site (`social-facebook.ts`, `social-instagram.ts`, `social-x.ts`) and one shared page engine
   (`social-guest.ts`). The fold line sits inside the post, so X's list still measures its rows.
   Rows of one kind in a row ("Who to follow", its people, "Show more") share one line. The X
   reading adapter (`reading/reading-guest-x.ts`) reads only the posts the page script marked.
   Per-mood Calm lists: `src/shared/fleet/focus/calm-mood.ts`; the start card shows "Calms X,
   Facebook, Instagram · Change". Defaults: Deep work and Write calm all six sites; Review all but
   YouTube; Learn only Facebook, Instagram and X. A Deep work or Write session also turns on
   YouTube's video Focus. Checked with unit tests on made-up markup only: the live sites need a
   signed-in check.

   **Ideas from popular X extensions (research 2026-12-18), not yet decided:** keep Following
   when X itself moves you to For you, and sort it by Recent (Control Panel for Twitter, 200K
   users); hide clutter in X's nav (Grok, Premium, Jobs); reposts and quotes in their own tab;
   "Show original" in place of X's automatic translation; save a post's pictures and video from
   X's own "…" menu. X is moving accounts to a new web app ("xweb"; `x.com/i/xweb` opens it in one
   tab), and tools that only know the old one are breaking.

   **X reading tools (user, 2026-12-18: "I stay a lot on X").** Mockup:
   `x-reading-mockups/index.html`. All eight picked, each a switch in "Aa", on by default:
   1. Reading layout: text size, font, line spacing, one calm column; the side column and X's
      clutter (Grok, Premium, Jobs, Communities) hidden. 2. Always the whole post: "Show more"
      opens by itself, quoted posts in full, the original text in place of X's automatic
      translation. 3. Conversation as a thread: 📖 on any post shows the replies nested, the
      author's replies marked, noise folded. 4. Calmer pictures and video: full-size pictures,
      no autoplay, GIFs play on hover. 5. Caught-up line on Following: a dot on posts new since
      your last visit and "You're caught up · seen at 18:40". 6. Quiet replies: paid-boost and
      one-word replies fold to one line. 7. Mute words: a list kept on this computer; matching
      posts fold with the reason. 8. Links beside: a link in a post opens in a split on the right.
      Plus Following stays Following when X moves you to For you, newest first. Tasks: FOR-455 (1,
      4), FOR-456 (2, 6, 7), FOR-457 (5, Following), FOR-458 (3, 8). Each tool is its own page part
      (`site-themes/social/x-parts/`), run by the shared engine on every page change.

   **X reading tools built 2026-12-18** (main `fc5686733`, not pushed; 217 reading tests). Notes
   from the build: line spacing is fixed at 1.55 (the "Aa" rows have no line-spacing setting);
   "Show more" in the new X app, the "Show original" check and the old app's photo viewer are
   guesses from the markup; newest-first wraps `fetch` and `XMLHttpRequest` to set
   `enableRanking=false` on Following requests (Control Panel for Twitter's way), so the first
   Following page of a fresh load can still come ranked; the caught-up line keeps "seen" steady
   for a visit (`x-seen.ts`, `nextXSeen`); a link beside opens as a normal page unless that site
   is already read in reading view. All need a signed-in check on both X web apps.

5. **Reddit pack.** Mockup: `reddit-mockups/index.html`. Chosen (user, 2026-12-18): Reddit
   opens old or new as the person last chose (a switch in "Aa"; opening old.reddit.com counts);
   in a thread each top comment shows and its replies fold into one line ("6 replies · 2 new");
   pictures open in place; all four extras (dots on comments new since the last visit, Promoted
   and suggested posts folded, app and sign-in prompts hidden, Reddit's machine translation
   `?tl=` back to the original). Keys: j / k, Enter, n, o.
   **Built 2026-12-18 (FOR-399, `72d99d9c9`):** Reddit joins the social engine
   (`social/social-reddit.ts`, `social/reddit-parts/`, `social/reddit-store.ts`). Selectors
   read from the live site, signed in: `shreddit-ad-post`, posts with a Join button whose
   `recommendation-source` is not `subscribed_*`, `in-feed-community-recommendations`,
   `shreddit-comment[depth][created]` with replies under `details > div`. Checked on a real
   thread. Limits: old Reddit needs sign-in in 2026 (its `lor` sign-in wall sends Forca back to
   new Reddit); pictures in place only on old Reddit (new Reddit's card feed already shows them);
   no "Hide counts" (Reddit draws its numbers inside its own elements); new Reddit's feeds keep
   Reddit's own j / k; nag selectors are guesses; the first-visit bot check is not looked at yet.
6. **Gmail pack.** Mockup: `gmail-mockups/index.html`. Chosen (user, 2026-12-19): calm layout;
   unread count on the tab's sidebar row and a dot on its space; read receipts blocked with a note
   naming the sender; extras: Gmail's ad rows folded, links in a mail open beside it, the inbox
   waits during a Focus session's focus time. Not chosen: turning on Gmail's own keys (it changes a
   Google account setting).
   **Built 2026-12-19 (FOR-400, `0565c4a02`):** Gmail joins the social engine
   (`social/social-gmail.ts`, `social/gmail-parts/`, `social/MailUnread.tsx`). Selectors read
   from the live site, signed in: menu `div[role=navigation].aeN` (its box `.aqk` also holds the
   mail column, so only the menu narrows), side panel `div.bAw`, rows `tr.zA`, mail text `.a3s`,
   inbox count `.bsU`. Gmail's picture proxy keeps the real address after "#", and Electron's
   request hook sees it: the ad blocker stops known trackers there
   (`shared/fleet/gmail/gmail-trackers.ts`, `main/fleet/adblock/adblock-requests.ts`); the page
   only blanks one-pixel pictures, which may load first. Checked live: calm layout, mail column, a
   Mandrill pixel caught, the Focus cover. Limits: ad rows not seen live (none in the account; the
   label is matched in English); the sidebar count and space dot not seen in the live app yet; the
   network block follows the ad blocker's own switch, the "Aa" switch covers the page side.
7. **GitHub pack** with "Open in Forca". Mockup: `github-mockups/index.html`. Chosen (user,
   2026-12-19): a button in GitHub's own header that says what it does ("Open in Forca", "Review
   in Forca", "Work on it in Forca", "Open file in Forca", "Clone to Forca"); a pull request or an
   issue opens its worktree (made when there is none) and the GitHub page moves in as a tab, with
   the issue or pull request waiting unsent in the new chat's box; a file tree on a repo's home
   page; extras: pull request checks on the tab row (✓ ✗ ●) and the space dot when a check fails,
   timeline events and bot comments folded, code links of a repo you have open the local file.
   Not chosen: diffs without space-only changes, hiding Copilot upsells.
   **Built 2026-12-20 (FOR-401, `0b1e83f2a`, fix `21bf735ac`):** GitHub joins the social engine
   (`social/social-github.ts`, `social/github-parts/`, `social/github-open-action.ts`,
   `social/github-repos.ts`); the checks mark sits beside Gmail's count (`social/MailUnread.tsx`).
   Selectors read from the live site, signed in: repo header `[data-testid="repo-header-actions"]`,
   pull request and issue header `[class*="prc-PageHeader-Actions"]`, file page
   `[data-testid="raw-button"]`, checks `[data-testid="mini-status"]` with
   `checks-progress-<state>`, timeline `[data-testid="timeline-item"]` (pull requests) and
   `[data-testid^="timeline-row-border-"]` (issues), comments `[data-testid="comment-header"]`,
   bots' label "Bot". The tree reads `/<owner>/<repo>/tree/HEAD/<path>` as JSON with the person's
   sign-in. Reuses Forca's own pieces: `matchForgeLink` (repo and existing worktree),
   `launchWorkItemDirect` (new worktree, prompt as a draft), the clone window with the address
   filled in, `openLinkedFileInEditor`. Limits: code links open only from what people write on
   GitHub (not yet from other apps); the file opens in the repo's own checkout, whatever branch it
   is on; a single event does not fold (its line would take the same room); the "Bot" label is
   matched in English; the tree is only on the home page (GitHub has its own elsewhere).
8. **YouTube and Wikipedia speed extras.** Mockup: `speed-extras-mockups/index.html`. Measured
   first (2026-12-23, scripts in `fleet/research/site-speed/`): `next-page.mjs` shows a hovered
   Wikipedia link already opens in about 200 ms with today's early fetch (790 ms without), and
   prerender never activates in Electron 45, so nothing to add there. `next-video.mjs`: YouTube's
   own in-page switch (827–1078 ms) beats a full load (1002–1749 ms), so no preload of the next
   video. `panel-wait.mjs`: the one slow thing was the video panel's transcript read, 1.3–1.8 s on
   every open; a Wikipedia peek is 58 ms cold. Chosen (user, 2026-12-23): 1 A and 2 A.
   **Built 2026-12-23 (FOR-402).** Kept data lives in IndexedDB `forca-kept`
   (`src/renderer/src/fleet/kept/kept-db.ts`), each store capped, oldest out first. 1 A: a
   watched video's transcript is read 8 s and 40 s after it starts, with no panel open, and the
   last 100 are kept (`video-transcript-kept.ts`); the panel then opens with it at once. 2 A: each
   Wikipedia article opened in reading view is kept (the last 200, as the page's own reply, so it
   passes the same checks), and link peeks too (the last 2000) (`reading/wiki-kept.ts`). When a
   Wikipedia page fails to load and a copy is kept, reading view opens it by itself, marked
   "Saved copy · date". Checked live: a hidden YouTube tab kept its transcript; an article was kept
   on open; a page that failed to load opened its kept copy. Not checked: the chip's look (reading
   view draws only on the tab on screen) and a real network outage.
9. **Streaming sites in WebKit** (see below).

Each site step gets a mockup first (`essential-sites-mockups/`), like the YouTube plan did.

## Checks

- Unit: registry matching, which links may be prefetched, each pack's page script on saved
  copies of the real markup (fixtures), undo leaves the page as it was.
- e2e: fixture pages on 127.0.0.1 (as the YouTube spec does), packs turn on and off from "Aa".
- By hand on the real site for each pack, since packs match real hosts.
- Speed: step 1's script run again after each step. A change stays only if the numbers improve.

## Risks

- **Sites change their markup often**, Facebook and X most. Rule 3 keeps the damage to one tool;
  each pack checks for its anchors and stays quiet when they are missing.
- **Terms of service.** Hiding parts of a page and restyling it is what extensions do every day.
  No pack downloads media, scrapes in bulk or acts for the person on these sites.
- **Prefetch can trigger actions** on badly built sites. Only essential sites, only same-site
  links, skip risky paths.

## Streaming sites in WebKit

Copied from Crest (github.com/pauljoda/Crest, MPL-2.0), read 2026-12-18. Crest is a Chromium browser
that opens DRM sites in Apple's WebKit view (`WKWebView`). WebKit has FairPlay DRM on every Mac,
with no license and no extra entitlement.

**Which sites.** A fixed list opens in WebKit from the first load (Crest's
`ProtectedMediaService.cs`): netflix.com, disneyplus.com, max.com, hbomax.com (with `www.` and
`play.`), primevideo.com. Forca adds open.spotify.com and music.apple.com. Any other site moves by
itself when it asks for Widevine or PlayReady and Chromium says no. A person's own rule per site
always wins.

**Detection.** Crest patches Blink. Forca cannot, so a page script at document start wraps
`navigator.requestMediaKeySystemAccess` in the page's own world. When the call fails for
`com.widevine.alpha*` or `com.microsoft.playready*`, the tab is told. Like Crest: only the top frame
or a same-site frame counts (an ad's player does not), and a page moves at most once.

**The switch.** The tab drops its `<webview>`, makes a WebKit view in the same place, and loads the
same address. The site is remembered, so next time it opens in WebKit at once. The address bar's
site menu has "Open in Chromium" to move back and forget the rule. Settings lists the sites.

**Sign-ins are separate.** WebKit keeps its own cookies (one persistent store per Forca browser
profile, `WKWebsiteDataStore(forIdentifier:)`, macOS 14+). The first time a site moves, a quiet note
says you may need to sign in once more there.

**How it sits in the window.** A small native addon (Objective-C++, a few hundred lines; Forca
already ships a prebuilt `.node` for the ad blocker) adds the `WKWebView` over the tab's area in the
window's content view. The renderer reports the tab's rectangle; main sets the frame (AppKit counts
y from the bottom). A native view covers HTML drawn over it, so menus and popovers that overlap the
tab hide or move it, as Forca already does for other native views. No npm package does this today.

**Tab chrome.** The addon watches the same WebKit values Crest does: address, title, progress,
loading, can go back and forward, secure content, theme color, camera and mic use, and the load
events (start, commit, finish, fail, crash). The renderer feeds them to the address bar, back and
forward, the tab title, the loading bar and the favicon. The media player plan (`media-player.md`)
reads play state from the same events.

**Settings copied from Crest.** Safari's user agent suffix (read from the installed Safari, no app
name), AirPlay on, element fullscreen on, background pages suspended, sites upgraded to https.
Picture in picture needs a private call (`_setAllowsPictureInPictureMediaPlayback:`); left out
unless the mini player needs it.

**Ad blocking.** Crest turns the same Brave filter lists into WebKit content rule lists
(`WKContentRuleListStore`). Forca can do the same later; streaming sites carry few ads, so v1
skips it.

**What to prove first (step 9a).** A dev build plays a Netflix trailer in a WebKit view inside the
Forca window: signing and hardened runtime, keyboard focus and Forca's menu shortcuts, fullscreen
inside the Electron window. If FairPlay refuses a dev build, test a signed build before more work.

**9a result (2026-12-23).** `native/macos-webkit-view` (create, setFrame, load, evaluate, destroy)
puts a `WKWebView` in an Electron window; `fleet/research/webkit/proof.mjs` runs it. In the same
unsigned dev Electron 45, WebKit answers yes to FairPlay (`com.apple.fps`, and the old
`WebKitMediaKeys`), and no to Widevine and PlayReady; Chromium answers no to all three. No
entitlement or signing was needed for that answer. **Playback proven 2026-12-24**
(`proof.mjs --show --fairplay`, run when the person asked): EZDRM's public FairPlay stream
(SAMPLE-AES, `skd://` key) asked for a key, the license server answered 200, the key was added, and
the video played at 1280 wide, time running 11 → 26 s. Notes for 9b: WebKit starts no video in a
window that is not on screen (hidden test windows stay paused), and a covered window counts as
hidden unless the view's `_setWindowOcclusionDetectionEnabled:` is off (private, set in the
add-on). This stream decoded only through WebKit's older key API (`WebKitMediaKeys`); the newer
EME call failed with "Media failed to decode". Streaming sites pick their own API, so this matters
only for tests. Bitmovin's "DRM" demo serves plain AES-128 HLS on WebKit, not FairPlay. Choices
mockup: `webkit-mockups/index.html`.

**Steps.** 9a proof above; 9b the addon and tab chrome; 9c the fixed list and per-site rules;
9d automatic switch; 9e Settings list and "Open in Chromium".

**9b–9e built (2026-12-24).** Picks: 1 B (the first move shows a toast in the corner, not a note
in the tab), 2 A (a "Safari" pill in the address bar), 3 A (the fixed list plus automatic moves,
listed in Settings › Browser › Streaming sites).

- Main (`src/main/fleet/webkit/webkit-tabs.ts`) makes one WebKit view per tab, sends its state
  (address, title, loading, back and forward) to the window, and parks the tab's Chromium guest on
  `about:blank` while the tab is in WebKit (on start and on the guest's first commit, since a guest
  is linked to its tab only after it starts). A `window.open` from WebKit opens a Forca tab.
- The renderer (`src/renderer/src/fleet/webkit/`) moves a tab in when its address is a WebKit
  site, feeds WebKit's state to the address bar, title and back/forward, and sends address-bar
  navigations to WebKit (or back to Chromium for other sites). The view hides under Forca menus
  and popovers and shows its last picture; toasts only trim its top or bottom edge.
- `src/preload/fleet/drm-watch-page.ts` wraps `requestMediaKeySystemAccess` in the top frame; a
  refused Widevine or PlayReady call moves the site, at most once per tab. The essential sites
  and free video sites (Twitch, Vimeo and others) that probe for Widevine never move.
- One WebKit sign-in store for all tabs, not one per browser profile yet.

Checked in the live app with hidden tabs: Netflix moves to WebKit, the pill shows, the address bar
and title come from WebKit (it followed Netflix's redirect), and the Chromium guest stays blank.
Shaka Player's support page asked for Widevine, moved by itself with the toast, and "Open in
Chromium" brought it back. The add-on's snapshot works. Not checked: the view on screen (position,
the picture under a menu, playback in a real tab), keyboard shortcuts and fullscreen while the
WebKit view has the keyboard, and agents trying a WebKit tab (no notice yet).

## Risks for WebKit

- Sign in twice (once per engine). Said once, plainly, on first move.
- Agents drive tabs through Chromium's debugger; a WebKit tab is not drivable by agents. The tab says
  so if an agent tries.
- Reading mode, site themes and ✦ Ask do not run in WebKit tabs in v1.
