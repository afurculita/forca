# R-3 calibration inventory — 2026-10-28

**Stopped after step 2 at the user's sandbox boundary.** Source corrections and
JavaScript syntax check are complete; rendering, new Heft, felt ratings and the
R-2 verdict are not. Playwright Chromium failed to launch with
`bootstrap_check_in ... Permission denied (1100)` in macOS Mach-port registration.
See [launch log](../../../.work/r3-calibration/playwright-launch.log).
`references.json` and `references.js` are byte-identical to their pre-edit copies:
their old scores are **stale for these corrected files**, not new calibration.

This is a **source-assisted, memory-based reconstruction**, not a check against
native screenshots. No exact-version browser was installed or inspected. All
sizes and positions below are approximate CSS/logical pixels, not measurements
of the real applications. `sure` describes control presence, not pixel accuracy;
`likely` is an informed recollection; `unsure` needs a native screenshot.

Setup: one normal, non-fullscreen macOS window; 1440 × 900 or 960 × 700;
light appearance; completed onboarding; no imports, extensions, saved favourites,
downloads, media, permissions prompts, hover or focus; one ordinary HTTPS page,
`example.com`, title `Example Domain`. Safari Compact and Edge vertical tabs are
the two requested departures from default settings. OS menu bar and Dock are
outside the window. Page text is excluded from Heft. Chrome and Edge are unsigned;
Arc's required onboarding is assumed complete, with one Space and no imported tabs.
macOS release, locale, account, geography and staged toolbar rollouts were not
specified; they can change defaults. The fixture uses English labels.

Safari **26.0–26.3 have no Compact layout**: WebKit says it returned in 26.4.
The fixture therefore explicitly targets **26.4 Compact**, not 26.0. The user was
asked about this ambiguity; absent a reply, the requested Compact shape was kept.
The original six-tab fixture was not a fresh-install baseline for any browser.

## Common visible items

At both sizes: Close, Minimize and Full screen, three ~12 × 12 circles at the
upper left, ~20px centre spacing (**sure** presence, **likely** dimensions).
The icons have accessible names, not visible word labels. Disabled Back/Forward
remain visible. Toolbar icons are approximations, not copied native assets.

## Chrome 141

41px tab row + 46px navigation row (**likely**, memory). Same controls at both
widths; only address/empty tab-strip space shrinks. W denotes window width.

| Each visible item | Approximate placement and size at both widths | Confidence |
| --- | --- | --- |
| Active tab | x≈82–90, y≈7; 240 × 34 | sure |
| Tab favicon / page title / close × | Within tab: 16 × 16 / 13px text / 24–28px target | sure |
| New tab + | Immediately after active tab, ~28 × 28 | sure |
| Search tabs chevron | Upper right, x≈W−36; ~28 × 28 | sure existence; unsure position in 141 |
| Back / Forward / Reload | x≈8/40/72, second row; each 28–32px target | sure |
| Site controls (tune) | Address left edge, ~28 × 28 | sure |
| Address `example.com` | x≈110 to W−80, 34–38px high; 13–14px URL | likely geometry |
| Bookmark star | Address right edge, ~28 × 28 | sure |
| Generic Profile / three-dot menu | Right end of second row; each ~28 × 28 | sure |

Removed five tabs, empty Extensions button and invented signed-in `IR` initials.
Moved + beside the only tab. Home and bookmarks bar are absent by default on an
ordinary page. Downloads/media/permission icons have no reason to appear here.
Gemini availability depends on eligibility/account/rollout; no signed-in Gemini
button is assumed. Search-tab placement remains unverified.

## Safari 26.4 Compact (26.0 request is impossible)

One ~52–64px row (**unsure**, memory); fixture retains 52px. Same controls at both
sizes. Smart Search is a single combined active tab and address field, not six tabs.

| Each visible item | Approximate placement and size at both widths | Confidence |
| --- | --- | --- |
| Show sidebar | After traffic lights, ~28 × 28 | likely |
| Tab Groups disclosure | Beside sidebar, ~10px glyph / 16px target | likely |
| Back / Forward | Left of Smart Search, ~28 × 28 each | sure |
| Smart Search / `example.com` | Centre; ~680 × 34 at 1440, ~620 × 34 at 960 in fixture; real width uncertain | sure concept; unsure width |
| Page menu | Field left, ~16px glyph / 24px target | likely |
| Reload | Field right, ~14–16px glyph / 24px target | likely at rest |
| Share | Toolbar right, ~28 × 28 | likely; Compact-specific default unsure |
| New tab + / tab overview | Rightmost pair, ~28 × 28 each | sure |

Removed five inactive tabs and full Figma path; added missing Tab Groups
disclosure, Page menu and Reload. Domain is centred. No separate tab title,
permanent close button or favicon assumed for the single active address tab.
Privacy Report shield default is **unsure**; not added speculatively. No download
or extension icons. Page menu/Reload/Share visibility needs a 26.4 native shot.
The combined field is not an outer `role=tab` action that hides its child controls
from Heft's action walker; each actually visible field/control remains measurable.

## Arc 1.70

~260px sidebar, ~8px page inset (**unsure**, memory), fixed at both widths.
This leaves ~1172px / ~692px page width. No full-width toolbar is assumed.

| Each visible item | Approximate placement and size at both widths | Confidence |
| --- | --- | --- |
| Back / Forward / Reload | Sidebar top-right, y≈10; ~26 × 26 each | likely |
| Address / `example.com` | Below navigation, x≈10, y≈46; ~240 × 34, 13px label | likely |
| Site Control Center | Address right, ~28px target | sure presence; likely position |
| Space label + collapse caret | x≈10, y≈106; 13px label, 20px caret target | likely; name unsure |
| + New Tab | Above unpinned tab, x≈10, y≈142; ~240 × 34 | likely |
| One unpinned tab / favicon / title | x≈10, y≈184; ~240 × 34 / 16px / 13px | sure concept; likely position |
| Library | Footer left, ~28px target, y≈H−38 | sure |
| Current Space icon | Footer centre, ~28px target | sure |
| Creation menu + | Footer right, ~28px target; creates more than Spaces | sure |

Removed six favourites, five extra tabs, the two extra Space selectors and the
invented Studio/Personal/Halden context. `Space 1` is an explicitly **unsure**
initial name; Arc onboarding may choose another name/theme. Added Site Control
Center and Space caret, placed New Tab above today's tab, corrected footer + name.
The old permanent sidebar-toggle control had uncertain placement/visibility and
is omitted. Close/archive, copy link, Clear, split and extension hover tools are
not painted at rest (their precise visibility is **unsure**). No secure-site lock.

## Edge 141, vertical tabs enabled

Title bar ~32px + toolbar ~46px + expanded ~240px left tab pane (**likely**, memory;
exact default titlebar visibility **unsure**). Both widths keep the same controls;
page starts at x≈240, y≈78. No extra favourites bar or fabricated app sidebar.

| Each visible item | Approximate placement and size at both widths | Confidence |
| --- | --- | --- |
| Generic Profile | Titlebar near traffic lights, ~28 × 28 | likely; exact placement unsure |
| Window title `Example Domain` | Titlebar centre, 12–13px | likely; titlebar default unsure |
| Back / Forward / Refresh | Toolbar left x≈8/40/72, ~28–32px each | sure |
| Site information | Address left, ~28px target; secure-site lock glyph | sure control; likely glyph |
| Address / `example.com` | Flexible x≈110 to W−116, 34–36px high, 13px label | likely geometry |
| Add to favorites star | Address right, ~28px target, including vertical mode | sure |
| Favorites hub | After address, ~28 × 28 | likely default |
| Settings and more (…) | Toolbar right, ~28 × 28 | sure |
| Copilot | Far right, ~32px target / 24px coloured glyph | likely; region/rollout dependent |
| Tab actions menu | Pane header left, ~28 × 28 at x≈8, y≈84 | sure presence; position unsure |
| Collapse pane | Pane header right, ~28 × 28 at x≈204, y≈84 | sure presence; likely position |
| Active tab / favicon / title / close × | x≈8, y≈118; ~224 × 34 / 16px / 13px / 24px target | sure |
| + New tab | Beneath active tab, ~224 × 34, 13px label | sure |

Removed five tabs and `IR`; removed empty Extensions button; restored bookmark
star, added pane header/collapse, titlebar and likely default Favorites/Copilot.
Workspaces, Collections and Split-screen default pins are **unsure** and omitted;
current configurability does not prove that they were default in 141. Right app
sidebar is assumed hidden when inactive (**unsure**), while Copilot remains visible.
No fake favourites or six invented coloured app buttons.
Both `edge.html` and `edge.html?mode=vtabs` now show this fresh setup. The unchanged
`measure.cjs` still calls the former `bloated`; that is a **legacy alias**, not an
independent everything-on baseline. Its future duplicate score must not be cited
as evidence about an everything-on Edge configuration.

## Evidence and limitations

- [WebKit, Safari 26.4](https://webkit.org/blog/17862/webkit-features-for-safari-26-4/): Compact returned in 26.4 (March 24, 2026).
- [Apple Safari toolbar guide](https://support.apple.com/en-euro/guide/safari/ibrw1012/27.0/mac/27): combined active tab/Smart Search concept; current guide, not a 26.4 screenshot.
- [Chromium extension-team announcement](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/rOso__zU_sM/m/2kUkcjFxAgAJ): empty Extensions button hidden; historical evidence, not a 141 capture.
- [Chromium toolbar specification](https://www.chromium.org/user-experience/toolbar/): navigation, bookmark, Home absent by default; historical evidence.
- [Arc Spaces](https://resources.arc.net/hc/en-us/articles/19228064149143-Spaces-Distinct-Browsing-Areas) and [Library](https://resources.arc.net/hc/en-us/articles/19230634389911-Library-A-home-for-your-downloads-archived-tabs-easels-and-more): Space selectors, footer + and Library.
- [Arc release notes](https://start.arc.net/release-notes): v1.0.1 toolbar opt-in; v0.108 Site Control Center/secure lock removal; v0.111 copy link and extension placement. Not a fresh 1.70 screenshot.
- [Edge archived release notes](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-relnote-archive-stable-channel): 140.0.3485.81 extension button persists with an enabled extension; 141.0.3537.57 Copilot toolbar visibility independent of HubsSidebarEnabled. Neither establishes every default.
- [Edge vertical tabs](https://www.microsoft.com/en-us/edge/features/vertical-tabs), [toolbar settings](https://www.microsoft.com/en-us/edge/learning-center/toolbar-missing), [toolbar customization](https://www.microsoft.com/en-us/edge/learning-center/how-to-customize-toolbar): control existence/configurability, not exact-version pixels.

The requested R-2 context exposed historical Dunton scores during reading. The
independent browser investigators did not read those scores or the references.
Corrections above follow their browser inventories, not a target Heft. No current
Dunton measurements have been inspected before fixing these replicas.

Heft's code and weights are unchanged. Native controls and favicons retain the
same documented `.dn-traffic` / `.dn-fav` exclusions. The page title and Space name
are declared content; no app-authored label is reclassified as content.

## Rescore, 2026-10-30 (Heft v3)

Founder decision: a frame tab title is the person's own content and counts at a quarter, in Dunton and in the replicas.
Both sides already did this: `DuntonKit.tab` and `replica.js` tag the title `data-heft="content"`, and each title is proven
against its own data (`DuntonData`, and `window.DN.calibrationPage` here). So no weight or replica changed and `heftVersion`
stays 3. `measure.cjs --calib` was run again on the v3 core to confirm it.

| Shape | Replica | Heft | Rest limit (+ 5) | Territory 1440 / 960 |
| --- | --- | --- | --- | --- |
| One row | Safari 26.4 Compact | 3.6 | 8.6 | 0.058 / 0.074 |
| Sidebar | Arc | 4.9 | 9.9 | 0.181 / 0.271 |
| Tab strip | Chrome | 5.9 | 10.9 | 0.098 / 0.126 |
| Vertical tabs | Edge, vertical tabs | 11.7 | 16.7 | 0.241 / 0.336 |

The order is unchanged. Scores are the same at both widths.
