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
Reddit, Stack Overflow, GitHub.

**Tier 2:** LinkedIn, Amazon, Google Maps, Google Docs and Drive, WhatsApp Web, ChatGPT and
claude.ai. News sites are covered by reading mode.

**Streaming sites (WebKit):** Netflix, Spotify, Disney+, Prime Video, Apple Music. They need DRM.
Forca runs stock Electron 45.6.1, which has no Widevine. Following Crest (github.com/pauljoda/Crest),
these sites open in Apple's WebKit view inside the tab, which has FairPlay DRM on every Mac. See
"Streaming sites in WebKit" below.

## Decisions (user, 2026-12-18)

- Tier 1 is all ten sites above.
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
4. **Instant back.** Check whether the back-forward cache is on in Electron's webviews. If not,
   turn it on for the browser partition (`--enable-features=BackForwardCache`), so Back shows the
   last page at once, scroll kept.
5. **Bigger disk cache.** Site scripts and images (YouTube's player is about 2 MB of script) stay in
   Chromium's disk cache, which also keeps compiled script. Check the cache size of
   `persist:orca-browser` and raise it if it is the small default.
6. **Themes without a flash.** Insert site CSS at document start (LOCAL-340), so a page never
   shows unstyled for a moment.
7. **Forca's own data cached.** Video summaries and transcripts are already cached. Add: Wikipedia
   link peeks cached on disk, and Google result previews cached for the session.

## Site tools

What people install extensions for today, and what Forca builds instead.

| Site           | Extensions people use                                    | Forca tools                                                                                                                                                                                                                                                                  |
| -------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Google Search  | uBlacklist, Vimium, Tampermonkey cleaners, preview tools | Keyboard: j/k between results, Enter opens, ⌘Enter opens in the background. Hide sites you never want (per person list). Peek a result in a side card without leaving. "Search on" Wikipedia, YouTube, GitHub, Reddit from the same box. Sponsored results marked or folded. |
| YouTube        | SponsorBlock, Unhook, DeArrow, Enhancer                  | Built. Add: hide Shorts and home feed (Unhook), honest titles from the summary in place of clickbait (DeArrow-like, local only), playback speed and quality per channel, picture-in-picture into the mini player (`media-player.md`).                                        |
| Wikipedia      | Wikiwand, page previews                                  | Built. Add: preload hovered links, keep read articles for offline reading.                                                                                                                                                                                                   |
| Facebook       | News Feed Eradicator, FB Purity, Social Fixer            | Reels, Suggested and Sponsored posts hidden. "Calm" (feed hidden) one click away in "Aa"; Focus mode turns it on. Counts hidden on request.                                                                                                                                  |
| Instagram      | Unhook-style feed blockers                               | Hide Reels and Explore, Following feed by default, Focus hides the home feed.                                                                                                                                                                                                |
| X              | Control Panel for Twitter, Thread readers                | Following feed by default, Promoted and "Who to follow" hidden, counts hidden on request, a long thread opens in reading view as one article.                                                                                                                                |
| Reddit         | Reddit Enhancement Suite, Old Reddit Redirect            | Recipe exists. Add: j/k between top-level comments, fold a comment tree, open media inline, Promoted hidden, old/new switch remembered per person.                                                                                                                           |
| Gmail          | Simplify Gmail, Mailtrack blockers                       | Calm layout (one column, no side noise), unread count on the tab and the space, tracking pixels blocked (the ad blocker can do it), ✦ Ask on a thread already works.                                                                                                         |
| GitHub         | Refined GitHub, Octotree                                 | Recipe exists. Add: file tree beside code, "Open in Forca" (clone or open the repo as a workspace, open a PR in a worktree). This is a tool only Forca can give.                                                                                                             |
| Stack Overflow | Stack Exchange recipes (LOCAL-341)                       | Jump to the accepted or top answer, copy code button, hide side noise.                                                                                                                                                                                                       |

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
3. **Google Search pack.**
4. **Calm social packs:** Facebook, Instagram, X, with Focus hooks.
5. **Reddit and Stack Overflow packs.**
6. **Gmail pack.**
7. **GitHub pack** with "Open in Forca".
8. **YouTube and Wikipedia speed extras.**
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

**Steps.** 9a proof above; 9b the addon and tab chrome; 9c the fixed list and per-site rules;
9d automatic switch; 9e Settings list and "Open in Chromium".

## Risks for WebKit

- Sign in twice (once per engine). Said once, plainly, on first move.
- Agents drive tabs through Chromium's debugger; a WebKit tab is not drivable by agents. The tab says
  so if an agent tries.
- Reading mode, site themes and ✦ Ask do not run in WebKit tabs in v1.
