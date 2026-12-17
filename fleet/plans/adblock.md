# Plan: block ads and trackers with Brave's engine

Status: done 2026-12-17 (goal g-a8107ce1, LOCAL-330 to 339). Approved 2026-12-16. Steps 1 to 4 (engine, lists, shield, Settings) f977a715e; step 5 (Block an element) 4bb379815; step 6 (Remove tracking from links: AdGuard's URL tracking list from Brave's catalog, on page open and Copy Link) ede4fdd22; uBlock's procedural rules in the page preload (LOCAL-338) 2d4f26e9f; each build ships only its own platform's engine, in Resources/fleet/adblock (LOCAL-339) 502ec4dfa. Checked on real sites and on the Linux server (LOCAL-336, 337).

Goal: pages in Forca's browser load without ads, trackers or cookie notices, the way they do in
Brave. It works from the first launch, with no extension to install. If a site breaks, one click in
the address bar turns blocking off for that site.

## What Forca does today

- No ad blocker. Extensions work, and the Chrome Web Store install path exists, but nobody has
  checked whether uBlock Origin Lite runs end to end.
- Every request of a browser tab already goes through one place in the main process. Electron allows
  only one `webRequest` listener per event per session, so Forca has one owner
  (`src/main/browser/sessions/requests/browser-session-web-request-owner.ts`) and one "request
  decider" hook (`browser-session-request-decisions.ts:13`). Extension rules (DNR) use that hook
  today, and there is room for only one decider.
- The request gate's `onBeforeRequest` is installed only while something needs it
  (`browser-session-request-gate.ts:88-107`). A blocker must hold it on.
- Every browser session kind (default profile, isolated and imported profiles, containers, SSH and
  This-device routes) passes through `installBrowserSessionPartitionPoliciesSync()`
  (`browser-session-partition-policies.ts:81`). That is where per-session setup goes.
- Sessions can take a frame preload (`browser-session-frame-preloads.ts`). That is how we get code
  into a page before its own scripts run.
- Per-site settings have a store per profile (`site-settings/browser-profile-site-store.ts`).

## What other browsers do (checked 2026-12-16)

| Browser | Engine                                                                                                      | Levels                                                                   | Per site                                                  | Settings                                                                                                                                                                      |
| ------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Brave   | adblock-rust (Rust, MPL-2.0), about 6 µs per request                                                        | Standard (third-party only), Aggressive (first-party too)                | Shields panel: on/off, level, count of blocked items      | Default lists, cookie notices, regional list by language, custom lists and filters                                                                                            |
| Crest   | **the same adblock-rust** (`adblock` 0.13.5 is inside the app), compiled list saved to disk                 | Off, Balanced, Strict ("also hides cookie notices and other annoyances") | "Shows ads and trackers on this site" in the actions menu | Lists by group (Ads and trackers, Regional, Annoyances), Update now, up to 30 list URLs, My filters, sites without blocking, Block Element                                    |
| Ardia   | the full uBlock Origin extension, bundled (seen in `/Applications/Ardia.app/Contents/Resources/Extensions`) | three switches: Block ads, Block trackers, Block cookie banners          | Site Controls: "Block Ads & Trackers", covers subdomains  | Lists by group (Ads, Trackers, Malware and scams, Cookie banners, Annoyances, Regional), your lists, sites without blocking with Block Again, hidden elements with Show Again |

Ideas worth taking:

- **Brave:** its exact default lists and its Standard / Aggressive split. A count on the button.
- **Crest:** the same engine in a desktop browser, so the design is proven. Compile the lists once
  and load the saved engine at start. Download uBlock Origin's scriptlet files as data and check
  them against a pinned hash. Block Element writes its rules into My filters. "Super Copy" removes
  trackers from a copied link with AdGuard's URL tracking list.
- **Ardia:** plain words in Settings. Annoyance groups the user can switch one by one (cookies,
  overlays, social widgets, notification asks, AI nags). "Show Again" for hidden elements.

## Engine choice

**Brave's adblock-rust, through its npm package `adblock-rs`** (0.13.7, MPL-2.0, updated this week).

- It is what the user asked for, it reads Brave's lists exactly, and it is fast (about 6 µs per
  request). Crest shows it works in a desktop browser.
- It is an N-API module, so it loads in Electron without `@electron/rebuild`.
- Cost: it has no prebuilt binaries. `pnpm install` runs `cargo build`. Rust is on this Mac
  (cargo 1.100). The Linux build server needs Rust too, or we build the `.node` file once per
  platform and keep it (Crest does this). The `.node` file must be unpacked from the asar.

Not chosen: Ghostery's `@ghostery/adblocker-electron`. It is a drop-in package, but it puts its own
`webRequest` listeners on the session (that would fight Forca's owner), and YouTube ads still play
with it today because its scripts arrive too late (ghostery/adblocker#5862).

Not chosen: bundling uBlock Origin like Ardia. Electron runs extensions in a limited way, full uBlock
Origin is Manifest V2, and its own UI would not look like Forca.

## How it works

1. **Lists.** At first start, Forca downloads Brave's default lists from Brave's list catalog
   (`brave/adblock-resources`, `filter_lists/list_catalog.json`):
   - Brave Default Adblock Filters (uBlock Origin filters, EasyList, Brave's unbreak lists),
   - Brave Default Privacy Filters (EasyPrivacy, uBlock Origin privacy),
   - Brave First Party Adblock Filters,
   - cookie notices (Fanboy cookie list and uBlock Origin cookie annoyances), when that switch is on,
   - the regional list for the system language.

   It builds the engine and saves it with `engine.serialize()` in
   `<userData>/forca-adblock/` (two engines, see 2). Next starts load those files in about 20 ms.
   The build takes about 2 seconds, so it runs in a worker thread. Lists update once a day in the
   background and swap the engines when the new ones are ready. On the very first start blocking
   begins once the first download finishes (a few seconds).

2. **Network blocking.** Two engines, following Brave's catalog: lists Brave marks
   `first_party_protections` go in one, the rest (Brave's first-party list, cookie notices,
   regional, your lists and My filters) in the other. At Standard a site's own requests are checked
   only against the second; at Aggressive against both. A Forca decider runs before the extension decider (one small seam in
   `browser-session-request-decisions.ts`: a chain instead of one slot). For each request it calls
   `engine.check(url, pageUrl, type)`. A blocked request is cancelled; a redirect rule returns
   Brave's small stand-in file (for example an empty script) so pages do not break. The blocker holds
   the request gate on for every browser session.
3. **Hiding and page scripts.** A session frame preload asks main, at document start and in one
   quick async request (`ipcRenderer.invoke`), for this page's cosmetic rules
   (`urlCosmeticResources`). When the reply comes it adds the CSS and runs the scriptlets in the
   page's own JavaScript world. The reply normally lands before the page's first script, which is
   the timing YouTube needs; it is no longer guaranteed, since a synchronous call would block the
   page's process. A light watcher hides ad elements by class and id as the page
   adds them (`hiddenClassIdSelectors`).
4. **Per site.** A site where blocking is off is kept per profile in the site store. The decider and
   the preload both skip it.

Agent-driven tabs use the same sessions, so agents also browse without ads.

## What the user sees

- **Address bar: a shield button** with the number of items blocked on this page. Click it to see
  "Ads and trackers blocked: 23" and a switch "Block on this site". Changing it reloads the page.
- **Settings › Browser › Ad blocking:**
  - Blocking: Off, Standard, Aggressive (plain help under each, as Brave and Crest say it).
  - Hide cookie notices (on by default), and the annoyance groups from Ardia (off by default).
  - Lists: grouped, each with a switch, "Updated 2 hours ago" and Update now.
  - Your lists (add by URL) and My filters (one rule per line).
  - Sites without blocking, each with Block Again.
- **Cmd+K:** "Turn off ad blocking for this site", "Block an element".

## Build order (each step works alone)

| Step | What                                                                                                                                                               | Size |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- |
| 1    | Engine in main: `adblock-rs` dependency and packaging, lists download, saved engine, daily update, network blocking in the decider chain, on by default (Standard) | M    |
| 2    | Hiding and page scripts: frame preload, CSS, scriptlets at document start, YouTube checked                                                                         | M    |
| 3    | Shield button with count and per-site switch, Cmd+K command                                                                                                        | S    |
| 4    | Settings › Browser › Ad blocking: levels, cookie notices, annoyances, lists, your lists, My filters, sites without blocking                                        | M    |
| 5    | Block an element: pick on the page, rule saved to My filters, Show Again list                                                                                      | M    |
| 6    | Clean links on copy (Crest's Super Copy) and strip tracking parameters while loading (`$removeparam`)                                                              | S    |

## Checks

- Unit: request type mapping, first-party vs third-party, per-site off, the decider chain keeps
  extension rules working, engine save and load.
- E2E with no network: a local fixture page that loads `ads.example`-style resources, a test list
  file, and a custom filter. Check the blocked count, the per-site switch, and that a hidden element
  stays hidden.
- By hand: YouTube pre-roll, a news site with heavy ads, a site with a cookie notice, and a page that
  needs Brave's unbreak rules.
- Watch: start time with the saved engine, and memory in the main process.

## Decisions (user, 2026-12-16)

1. On by default at Standard, with cookie notices hidden. The shield in the address bar turns it off
   for a site.
2. The engine comes prebuilt per platform (Mac arm64, Linux x64), kept with the app. Build machines
   need no Rust. Updating the engine means rebuilding that file (`fleet/adblock/build-engine.sh`).
3. Steps 1 to 4 are built first.
4. Agent-driven tabs block ads too.
