# Now playing and the mini player

Status: design picked (2026-12-17), not built yet. Mockups: `fleet/plans/media-player-mockups/index.html`
(open it in a browser).

## Goal

When a page in any space plays video or sound, you always see it and can control it without
going there. A small mini player can float over everything, even other apps. Clicking the card or
the mini player brings Forca forward, switches to the space, and opens the page that plays.

## What the prototypes cover

1. **Sidebar card** above the space dock (A = the screenshot the user sent; B slim strip; C live
   picture; D only a glowing space icon with a hover card).
   1b. **Left rail** (always visible, also with the sidebar closed): A sound icon in the bottom group
   with a hover card; B the video's picture with a progress ring; C a thin upright player in the
   rail's empty middle; D a "Playing" rail page listing all media in all spaces; E the card above
   the Build button; F rail only, sidebar closed.
2. **Audio**: music card, podcast card (back 15 / forward 30, speed), and Focus sounds use the
   same card.
3. **More places**: title bar pill next to Focus, sound bars and mute on the tab's sidebar row,
   red dot on the space in the dock, ⌘K "Now playing" commands, macOS Control Center and the media
   keys, Mac dock icon menu, New Tab "Continue", the spaces overview, and attaching the video at
   the current time to a chat.
4. **Two things at once**: stacked cards or a short list; the newest sound is on top.
5. **Mini player**: video window over all apps, sound pill, in-window corner player, fold to the
   screen edge.
6. **Mini player controls**: play, seek with chapter marks, ±10 s, previous and next, speed,
   subtitles, quality, volume, loop, skip sponsors, ✦ Ask, keyboard keys, three sizes.
7. **Click to go there**: space, room or folder, tab, then scroll to the video.

## What Forca already has

- Main tells the renderer when a page starts or stops making sound
  (`browser-state-ipc-bridge.ts`). The store keeps it in `browserAudiblePageIds`. Tab mute
  already works (`setBrowserTabAudioMuted`).
- The YouTube panel (`fleet/plans/youtube.md`) already reads the video's title, chapters,
  transcript and current time.
- Focus sounds (`fleet/plans/focus-tools.md`) are made by Forca, not by a page.

## How it could be built (to check in step 1)

- **What plays**: a small script in each page reads `navigator.mediaSession.metadata` (title,
  artist, cover) and the playing `<video>`/`<audio>` element (time, length, paused). Sites that
  do not set metadata fall back to the tab title and favicon.
- **Control**: send play, pause, seek, speed and volume to that element. Previous and next use the
  page's own media session actions when the site has them.
- **Mini player over all apps**: Chromium's own picture-in-picture shows the real video in a
  window that stays on top of every app. Its built-in controls are few. Check whether Electron
  supports Document picture-in-picture (our own controls in that window). If not, show our own
  small always-on-top window for the controls, next to the native video window.
- **macOS Now Playing and media keys**: Chromium reports the page's media session to macOS. Check
  that this works in Forca's `<webview>` tabs, and that clicking it focuses the right tab.
- **Pages that sleep**: a tab that plays sound is already kept awake (`browser-guest-idle-protection.ts`).

## Spike results (LOCAL-386, 2026-12-18)

Tested with Forca's Electron (45.6.1) and Forca's Chromium flags: a window with a `<webview>` tab
playing a real mp4 file. Scripts and logs: `/tmp/np-spike` (not kept).

| Question                                                                       | Result                                                                                                                                                                              |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Video picture-in-picture from a `<webview>` tab                                | **Works.** `video.requestPictureInPicture()` opened a 476×268 window at the floating window level (layer 3), so it stays over other apps.                                           |
| Keeps playing when the tab is hidden (another space)                           | **Yes.** With the webview set to `display: none`, the video kept playing in the window.                                                                                             |
| Document picture-in-picture (our own HTML and controls in the floating window) | **No.** The API exists, but `requestWindow()` fails: "Internal error: no window". Electron does not support it.                                                                     |
| Mac Now Playing (Control Center) and media keys, Forca as it is today          | **No.** Forca never shows in Now Playing; the Mac kept showing the last app (Crest).                                                                                                |
| Same, with Chromium feature `HardwareMediaKeyHandling` turned on               | **Works.** Now Playing showed the page's own title and "playing". A pause sent by macOS reached the page's media session `pause` handler. `MediaSessionService` alone does nothing. |

What this means for the build:

- **Step 1 (LOCAL-387)** turns on `HardwareMediaKeyHandling` in `configure-process.ts`
  (`enable-features`). Then the keyboard and AirPods play/pause keys and Control Center control
  the page that plays in Forca. Side effect: Forca takes those keys from other apps while it plays.
- **Mini player (LOCAL-390)**: the video window is Chromium's own picture-in-picture. Its buttons
  come from the page's media session actions (play, pause, previous, next, seek). Forca adds the
  missing actions to each page (for example ±10 s on YouTube), so those buttons work everywhere.
  Our richer controls (speed, subtitles, chapters, ⋯ menu) live in a small Forca window of our
  own, always on top, that sits next to the video window. The sound pill is the same kind of
  Forca window.
- **Not tested yet**: what happens when you click Now Playing in Control Center (likely only
  brings Forca forward; Forca must then open the playing tab itself), Chromium's "back to tab"
  button in the video window, and the video window over full-screen apps and on all Mac desktops.

## Decisions (2026-12-17)

- **Rail: B + A.** The rail shows the video's picture (or album cover) with a red ring that fills
  as it plays. Hovering it opens the card with controls (A's card). Clicking it opens the space and
  the page. It shows only while something plays or is paused.
- **More places: 2 + 3.** The playing tab's sidebar row gets sound bars and a mute button. The
  space that plays gets a red dot in the workspace dock.
- **Mini player: A and B.** Video gets a window over all apps; sound only gets a small pill near
  the top of the screen.
- **Mini player controls: A.** Controls on hover plus a ⋯ menu (speed, quality, subtitles, loop,
  skip sponsors, always on top, open the YouTube panel). Chapter marks on the time line. Keys:
  space, ← →, ↑ ↓, < >, C, M, N.
- No sidebar card (section 1): the rail covers it.
- Not picked yet, using the marked defaults until told otherwise: audio cards (2A music, 2B
  podcast, 2C Focus sounds share the card), two at once (4A stacked cards), click to go there (7).

## Build steps

1. **What plays, everywhere.** Main keeps a "now playing" list per page: title, artist, cover,
   time, length, paused, and which space and tab. A small script in each page reads the media
   session and the playing element. Controls: play, pause, seek, speed, volume, previous, next.
   Spike first: Document picture-in-picture in Electron, and macOS Now Playing from `<webview>`.
2. **Rail button + hover card.** Picture with progress ring; card with controls; click goes to the
   space, tab and video.
3. **Sidebar row and dock dot.** Sound bars and mute on the tab's row; red dot on the space.
4. **Mini player.** Video window over all apps with hover controls and the ⋯ menu; sound pill for
   audio. Click the title goes to the page and closes the mini player.
   **Built (LOCAL-390, 2026-12-18).** The video goes into Chromium's own picture-in-picture
   window. A small Forca window sits right under it with the controls: title (click opens the
   space and page and closes the mini player), previous, −10 s, play, +10 s, next, time line with
   chapter marks, mute, subtitles, loop, speed, close. The ⋯ menu takes the bar's place (the window
   is only as big as the bar): speed, subtitles, loop, skip sponsors, always on top, YouTube panel,
   quality. Keys when the bar has focus: space, ← → (5 s), ↑ ↓ (volume), < > (speed), C, M, N.
   Sound only gets the pill at the top of the screen. Opens from the rail card's pop-out button and
   ⌥⇧⌘P (⌥⌘P is upstream's "collapse all projects"). Forca finds the video window through the
   Mac's window list (one small osascript while the bar shows video). Closing the video window
   closes the bar; closing the bar puts the video back in its page. Not done: the bar shows all
   the time, not only on hover (it is a separate window, so it cannot see the mouse over the
   video). Dragging, snapping and pinning came later (FOR-466, see the decisions below).
5. **Audio cards and two at once.** Music, podcast and Focus sound shapes; stacked cards.
   **Built (LOCAL-391, 2026-12-18), with the marked defaults.** Music (2A): square cover, and
   previous / next when the site has them (else back and forward 10 s). Podcasts (2B): back 15 s,
   forward 30 s, a speed chip (1× to 2×) and "N min left". A page counts as a podcast on podcast
   sites, on episode pages, when it sets skip actions but no tracks, or when it runs 20 min or more
   with no tracks. Focus sounds (2C): their own card in the same place, with play or pause (for this
   session only; the mood keeps its sound), volume and the time left; the rail shows the Focus
   sound when nothing else plays. While a page plays, the Focus sound goes down to a quarter and
   comes back after. Two at once (4A): newest sound on top, paused ones after, the Focus sound
   last; the next card peeks out above, and a click on it or a scroll flips between them.

## Decisions (LOCAL-392)

- Leaving something that plays opens the mini player by itself (changed 2026-12-19; it was off before). This counts for video, music and podcasts. Leaving means another page, chat, workspace or space comes to the front, or another app does. Coming back to the page closes a mini player that opened by itself; one the user opened with ⌥⇧⌘P or the card's button stays. A switch in Settings › Video › Now playing, "Open the mini player when I leave something playing", is on by default. Built in `mini-player-auto.ts` (signals) and `mini-player-auto-model.ts` (rules).
- The video and its controls read as one player (2026-12-19, FOR-466). The bar sits flush on top of Chromium's video window (under it at the top of the screen), and its touching corners are square. The bar is the video window's child window, so dragging the video moves the bar with it. Dragging the bar, by any part that is not a slider, moves both; a press that moves less than 4 points stays a click. The video window resizes from its own edges; the bar follows its width (320 points at least; the ±10 s buttons hide below 370).
- Dropping the player snaps it (FOR-466). Let go over Forca's left or right sidebar: it pins to the bottom of that sidebar, as wide as it, and then moves with the Forca window and the sidebar's size. When you switch to another app it stays floating in the same spot. Let go near a screen corner (within 140 points): it snaps 16 points in from that corner. Anywhere else it stays where it was dropped. The sound pill drags and snaps the same way. The next mini player opens in the same place while Forca runs. Moving or resizing the video window itself un-pins it, and a let-go after that snaps the same way. Built in `src/main/fleet/mini-player/mini-player-place.ts` and the Mac add-on `native/macos-floating-window` (Electron has no handle to Chromium's video window; the add-on moves it by its window number).
- Starting a video pauses any other video that is playing, in any space. Music and podcasts play on. It is a switch in Settings › Video › Now playing, "Starting a video pauses the other one", on by default.
