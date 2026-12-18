# Video tools for YouTube

Status: approved 2026-12-16; steps 1 to 5 built. Mockup: `fleet/plans/youtube-mockups/index.html`.

User, 2026-12-16: the reading book (and ⌥R) turns into the video panel on video pages; sponsor
skipping is on by default; steps 1 and 2 are built together.

## Goal

Watching a YouTube video in Forca should be better than in Chrome with five extensions. Forca gives
the help those extensions give (summary, timestamped key points, transcript, ask the video, notes,
two languages, sponsor skip, focus) in one calm panel that looks like the rest of Forca. It never
covers the player, never shows a paywall or popup, and keeps working when YouTube changes its
markup, because all YouTube knowledge lives in one small adapter.

## What people use today (research, 2026-12-16)

Chrome Web Store counts, rounded down by the store:

| Need                                     | Extensions (users)                                                                                     | Seen as      |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------ |
| Summary and key points                   | Sider (5M), Monica (3M), Glasp (2M), Merlin (900K), NoteGPT (400K), Eightify (200K), YouTube's own Ask | core         |
| Key points with timestamps you can click | Glasp, Eightify, Merlin, HARPA, Glarity, YouTube Ask                                                   | very high    |
| Hide Shorts, feed, comments, end screens | Unhook (1M, rated 4.9), Sider, Enhancer                                                                | very high    |
| Skip sponsors and intros                 | SponsorBlock (2M)                                                                                      | very high    |
| Two-language subtitles, translation      | Immersive Translate (3M), Language Reactor (2M), Trancy, Merlin                                        | very high    |
| Full transcript, click a line to jump    | Glasp, NoteGPT, Merlin                                                                                 | high         |
| Copy or download transcript (txt/md/srt) | Glasp, NoteGPT                                                                                         | high         |
| Chat with the video                      | Glasp, NoteGPT, Glarity, Merlin, Sider; timestamps in answers are rare                                 | high         |
| Speed, loop a section, default quality   | Enhancer (1M)                                                                                          | high         |
| Notes and highlights, export             | Glasp, Recall                                                                                          | medium       |
| Honest titles                            | DeArrow (80K)                                                                                          | niche, loved |
| Comment summary                          | Eightify                                                                                               | low-medium   |
| Quizzes, flashcards, mind maps           | YouLearn, Mindgrasp, NoteGPT (all small)                                                               | low          |
| "Jump to the part about X"               | YouTube Ask, partly                                                                                    | open gap     |
| Summary on hover in the feed             | only tiny extensions                                                                                   | open gap     |
| Summarize a whole playlist               | none of the big ones                                                                                   | open gap     |

What reviews complain about, and what we do instead:

- **Paywalls, sign-ups, usage caps.** Forca uses the person's own Claude; no account, no limit.
- **Panels that break YouTube's layout or cover the player.** Ours is docked beside the page.
- **Breaks after YouTube updates.** One adapter file, a fixture page that copies YouTube's markup,
  and a quiet fallback (the panel shows what it could read, never an error wall).
- **Slow to open.** Transcript and chapters show at once; AI parts fade in after.
- **Privacy.** The transcript goes to the model only when the panel opens, like reading mode.

## How we get the transcript (tested in Forca, 2026-12-16)

Tried on a real video in a Forca tab:

1. **Caption download** (`captionTracks[].baseUrl` + `fmt=json3`): HTTP 200, empty body. Links now
   carry `exp=xpe` and need a proof-of-origin token made by YouTube's anti-bot code. Dead end.
2. **`youtubei/v1/get_transcript`** with the panel's params: `400 FAILED_PRECONDITION`. Dead end.
3. **YouTube's own transcript panel.** Clicking "Show transcript" makes YouTube load it with its own
   tokens. After about 2 seconds the page held 129 `transcript-segment-view-model` lines (timestamp
   `0:04` + text) and 24 `ytd-macro-markers-list-item-renderer` chapters. **This works.**

So the adapter:

- Reads title, channel, length, description and chapters from `movie_player.getPlayerResponse()` and
  the page data (no network).
- For the transcript, hides YouTube's engagement panels with an injected style, wraps `window.fetch`
  for one call to catch the panel's own reply (exact milliseconds), clicks "Show transcript", and
  falls back to reading the `transcript-segment-view-model` rows from the page. Then it closes the
  panel and removes the style. The person sees nothing move.
- Follows single-page navigation (`yt-navigate-finish`, plus the URL in `browserPagesByWorkspace`).
- Seeks with `movie_player.seekTo(t, true)`, reads time with `getCurrentTime()` (polled at 4 Hz only
  while the panel is open and the page is visible).

Videos with no captions: the panel says "No transcript for this video" and still shows chapters and
description. Speech-to-text is not in this plan.

## Rules (the UX contract)

1. **One control.** On a video page the 📖 in the URL field becomes ▶︎ and opens the video panel.
   ⌥R does the same. Same place, same key as reading mode: "read this page" means "read this video".
2. **Beside, never over.** The panel docks on the right of the page and shrinks it (the
   `--browser-side-panel-width` seam the extension side panel uses). Width can be dragged and is
   remembered. YouTube's own layout reflows.
3. **Instant, then smart.** Transcript, chapters and description show at once. Summary, key points,
   honest title and comment summary fade in when ready, marked "AI", each point linked to its moment.
4. **Every time is a link.** Any `m:ss` in the panel or in ✦ Ask answers jumps the video there.
5. **Silent failure.** If the model is slow or fails, the local parts stay. No retry buttons.
6. **Privacy.** Transcript text goes to the model only when the panel is open (by hand, or because
   the person chose "Open on every video"). A setting turns the AI parts off.
7. **Cached.** By video id + language. Reopening a video is instant and free.
8. **Same look as Forca.** Theme tokens, our buttons, our chips; nothing injected into YouTube's
   page except the focus styles and the hidden-panel style.

## The panel

Header: title, the AI "honest title" under it (one line, what the video actually covers).
Tabs: **Summary · Transcript · Notes**. Footer chips: Copy transcript, Markdown, language.

- **Summary.** "In short" (2–3 sentences) with a Short / Detailed switch; key points with time
  chips; chapters (YouTube's own, else AI chapters marked AI), the current one highlighted while it
  plays; "What viewers say" (comment summary, only when comments are loaded on the page).
- **Transcript.** Read like an article (built 2026-12-18): caption pieces are joined into
  sentences (a sentence starting inside a caption line gets its time from how far in it starts) and
  the sentences into paragraphs under the chapter headings, a new paragraph at a new speaker (">>")
  or after a few sentences once long or slow. A time sits only where a paragraph starts. What was
  said is grey, the sentence being said is tinted and kept in view unless the person scrolls away
  (a "Back to now" pill brings it back). The summary's key points get a marker highlight (each on
  the sentence sharing most words with it, within a run after its time), sentences with a note are
  underlined, numbers are bold. A thin map beside the text shows the whole video: played part,
  key points, notes, search matches. Chips (All · Key moments · My notes) narrow the list to those.
  A **Follow** switch shows the sentence being said big, like song lyrics, its words underlined as
  they are said. Select words to save them as a note at their moment (with the frame when notes take
  frames), copy them as a quote with a link to the moment, or ask about them (the tab chat opens
  with the quote in its box). Click a sentence to jump. Search with match count and next/previous;
  "Find a moment" turns the search into a question answered with moments. No new model calls:
  the key points come from the kept summary. Later: chapter cards for long videos, speaker turns
  when the transcript marks speakers, short definitions for terms.
- **Notes.** N adds a note at the current time, ⇧N adds the current frame as a picture too.
  Saved per video in local storage. Export the notes, or the whole transcript, as Markdown with
  timestamp links (`[3:34](https://youtu.be/ID?t=214)`), or copy as text / SRT.
- **Language.** "+ Română" (any language) adds a translated line under each transcript line, made
  by the model in batches around the current time. Summary language follows the app language.

## Ask about the video

✦ Ask (⌥Space) is the floating chat that already exists for pages (`fleet/plans/tab-chat.md`). On a
video, the tab context is the transcript with times, chapters, title, description, and the current
time, instead of the page's `innerText`. The prompt asks for `[m:ss]` marks; the chat draws them as
time chips that jump the video. The context chip reads `▶︎ Channel · transcript · at 3:34`.
"Let it act" works as on any page.

## Watching tools (no AI)

- **Skip sponsors.** SponsorBlock's public list, asked with the first 4 characters of the video id's
  SHA-256 hash, so the server never learns which video. Segments show on the panel's timeline; sponsor
  segments are skipped with a small "Skipped a sponsor · Undo" note. Intros, self-promo and others
  are shown, not skipped, unless the person turns them on.
- **Focus.** One switch hides Shorts, home feed suggestions, end screens and autoplay (and comments, a
  second switch), by injected CSS kept in the adapter.
- **Speed per channel.** Changing speed on a channel remembers it for that channel.

## Steps

1. **Local video panel.** The adapter (player data, chapters, hidden transcript read, seek, time),
   the docked panel with Summary (chapters only), Transcript (follow, jump, search) and Notes, ▶︎ in
   the URL field, ⌥R, copy and Markdown export. e2e on a fixture page that copies YouTube's markup
   (`#movie_player` with `getPlayerResponse`, "Show transcript", `transcript-segment-view-model`).
2. **AI summary.** `fleetVideo.summarize` (Haiku through `runHaiku`, like `fleetReading.plan`):
   in short, key points with times, honest title, AI chapters when the video has none; Short /
   Detailed; cache; fade-in. Long videos are cut into parts and summarized in two passes. e2e with a
   fake `claude`.
3. **Ask the video.** Video context for ✦ Ask, `[m:ss]` time chips in answers, "✦ find a moment"
   in transcript search.
4. **Watching tools.** Sponsor skip with Undo, Focus switch, speed per channel. Settings page section.
5. **Two languages and comments.** Translated line under each transcript line; "What viewers say".
6. **Later, behind a setting.** ⌥-hover card in search and home (needs a hidden page load per video,
   so only on demand); summarize a playlist; frame grabs into notes if step 1 leaves them out.

**Steps 1 and 2 built (2026-12-16).** Code in `src/renderer/src/fleet/video/`,
`src/shared/fleet/video/` and `src/main/fleet/video/`; RPC `fleetVideo.summarize`. A page counts as a
video when its address is `/watch?v=…` and the page check finds YouTube's player, so the e2e fixture
on 127.0.0.1 counts too. `PageReadButton` in the URL field shows ▶︎ on videos and the book
elsewhere, and draws the panel inside the page's viewport shell. One Haiku call gives the honest
title, "In short", key points, part-by-part sections and AI chapters; the Short / Detailed switch
picks between points and sections, so it needs no second call. Summaries are kept per video
(localStorage, last 100) and notes per video (last 300 videos). Left for later: "✦ find a moment"
(step 3), frame grabs in notes, Markdown as a file (copy only for now), the "Open on every video"
setting. Checked on real youtube.com inside Forca: 129 lines and 12 chapters read with the YouTube
panel kept off screen; real Haiku summarized the 23k-character transcript in 14 s. e2e:
`tests/e2e/fleet/youtube-video.spec.ts` with a fixture page (`youtube-pages.ts`) and a fake `claude`.

**Step 3, "✦ Find a moment", built (2026-12-16).** In the transcript search, a ✦ button (and
⌘Enter) sends the question and transcript to Haiku through `fleetVideo.findMoments`. When no word
matches, the button reads "Find a moment". The reply is a short answer marked AI and up to five
moments, best first; clicking one jumps the video. Long transcripts are asked in parts side by side
and the best-scored moments win (`src/shared/fleet/video/video-moments.ts`). Answers are kept for
the run per video and question. A question the video does not cover says so; a failed call shows
"No answer this time." Real Haiku on the 3Blue1Brown transcript found the bias at 11:20 (the exact
line) in about 13 s, and gave no moments for "how do I bake bread?".

**Step 3, ✦ Ask on a video, built (2026-12-16).** On a video page, the tab chat reads the video
instead of the page: the transcript with `[m:ss]` times (cut to a window around the playing time
when it is too long), the chapters, the channel and where the video is playing
(`video-ask-context.ts`, `video-ask-read.ts`, hooked into `tab-chat/tab-context-read.ts`). The chip
reads "▶︎ Channel · transcript · at m:ss". The model is told to write moments as `[m:ss]`; those
become small time chips in the answer, and a click jumps the video (`video-answer-times.ts`,
`VideoAwareAnswer.tsx`). The panel footer has "✦ Ask about this video", which opens the page's
chat. Step 3 is done.

**Step 4, watching tools, built (2026-12-16).** They run on every YouTube page (and any page the
check finds a player on), with or without the panel. A small helper in the page
(`video-watch-script.ts`) uses the player's own API every 250 ms; Forca sends it the settings and
collects what happened every second (`video-watch.ts`, driven from `PageReadButton`).

- **Skip sponsors.** `fleetVideo.segments` (main, `src/main/fleet/video/video-segments.ts`) asks
  SponsorBlock with the first 4 characters of the SHA-256 of the video id; answers are kept for the
  run. Only kinds turned on are skipped, only while playing; a toast says "Skipped: Sponsor · 0:30"
  with Undo, which plays it from its start and never skips it again. All kinds show on a thin
  timeline under the panel header; a click plays that segment.
- **Focus.** One chip in the panel footer (and in Settings) hides Shorts, the home feed, the
  up-next list and end screens by CSS, and turns autoplay off. Hide comments is its own switch.
- **Speed per channel.** A speed change the person makes is remembered for the channel; the
  channel's next video starts at it, and a channel with none goes back to normal speed.
- **Settings › Video** has all of it, plus which kinds skip and "Forget N channels".
  The e2e test `tests/e2e/fleet/youtube-watch.spec.ts` uses a fake SponsorBlock
  (`FORCA_SPONSORBLOCK_URL`).

**Rule 6 switch built (2026-12-16).** Settings › Video › "Summary and Find a moment" (on by
default). Off: no summary is made or shown (kept ones stay saved), the Summary tab says the AI
summary is off, and transcript search is words only. Turning it back on fills open panels. ✦ Ask
about this video stays, since the person starts it by hand.

**Step 5, two languages and comments, built (2026-12-16).**

- **Translate.** A footer chip ("Translate", then the language's own name) picks one of 17
  languages (`video-languages.ts`); the choice is kept in Settings › Video's store. Haiku
  (`fleetVideo.translate`) translates 40 lines at a time, from 5 lines before the one playing to
  60 after, one batch at a time per video and language, and the panel shows each translation in
  grey under its line, with "Translated into Română · AI" on top. A failed batch is not asked
  again. Kept for the run only.
- **What viewers say.** At the end of the Summary tab. If 5 or more comments are already loaded
  on the page, Haiku (`fleetVideo.comments`) sums them up by itself; otherwise "Read the comments"
  scrolls the page to the comments until YouTube loads them, scrolls back, and sums them up (an
  overview and up to 5 points; `[m:ss]` in a point is a time chip). Up to 100 comments with their
  likes. Hidden when comments are hidden or the AI parts are off. Kept for the run.
- Both follow the "Summary and Find a moment" switch: off hides them and sends nothing.
- **Summary language (2026-12-17).** The summary and "What viewers say" are written in the app's
  language (`appLanguageName()`, the English name of the app locale, like "Romanian"), even when
  the video is in another one. Notes on parts of a long video stay in the video's language, so
  facts stay exact. Saved summaries are kept by video and language. Real Haiku wrote a Romanian
  summary of an English transcript correctly.
- e2e: `tests/e2e/fleet/youtube-languages.spec.ts` (the fixture's comments load only when they
  scroll into view, like YouTube's).

**Step 6, the later tools, built (2026-12-17).** Two of them sit behind Settings › Video ›
"Extra tools", off by default and shown only while the AI parts are on.

- **Frame grabs in notes.** Not behind a setting. "With frame" in the Notes tab saves the note with
  a picture of the video at that moment (`video-frames.ts`: the player's box is captured with
  `capturePage`, then shrunk to a 480 px JPEG). A note may be only a frame. Frames are kept for the
  last 60 notes that have one; deleting a note drops its frame. Markdown export puts the frame under
  its note as an image.
- **Summary card on ⌥-hover.** Holding ⌥ over a video in YouTube's lists (home, search, up next,
  playlists) for 300 ms shows a card beside it: the honest title, "In short" and three points
  with times; a time opens the video there. Esc, a click or a scroll closes it. A kept summary
  shows at once. Otherwise main reads the video in a hidden, muted window that uses the page's
  own browser session, without playing it (`src/main/fleet/video/video-hidden-reader.ts`,
  `fleetVideo.readHidden`: at most 2 at a time, 12 s each, results kept for the run; the runtime
  method reaches it through `video-hidden-port.ts`, since the plain-Node backend has no Electron), then the
  normal summary is made and kept. The page scripts moved to `src/shared/fleet/video/` so main can
  run them too.
- **Sum up a playlist.** On a video opened from a playlist, the Summary tab gets "This playlist"
  with "Sum up the playlist (N videos)". Each video (up to 25) gets its own short summary, kept
  ones first and the rest read hidden, two at a time, with progress shown. Then Haiku
  (`fleetVideo.playlist`) writes an overview and one line per video, in the app's language.
  Videos with no captions are listed as "(no summary)". Clicking a line opens that video in the
  playlist.
- e2e: `tests/e2e/fleet/youtube-extras.spec.ts` (a local server stands in for YouTube through
  `FORCA_YOUTUBE_URL`, so hidden reads stay on the machine).
- **Checked on real youtube.com (2026-12-17)**, in a fresh profile, on the 3Blue1Brown deep
  learning playlist. The card read 145 transcript lines in about 4 s. "Sum up the playlist" read
  all 10 videos in 26 s, each hidden window open about 3 s. The player is ready before YouTube
  builds "Show transcript", so an empty transcript read is tried again for up to 10 s; a captioned
  video that came back empty is not kept. The hidden windows sent only YouTube's quality ping
  (`/api/stats/qoe`): no `playback` or `watchtime` ping, which is what puts a video in watch
  history, and no video started playing. No consent page showed from here; if one shows elsewhere,
  the read finds nothing until the person accepts it in a tab, since the hidden window shares the
  tab's session. Not checked while signed in.

**Panel redesign (2026-12-17).** The panel is laid out along the video's own timeline. The header
shows the title, the channel and length, and one timeline: what has played, a tick per chapter,
the sponsor and other segments, and the playhead (a click or the arrow keys jump;
`VideoTimeline.tsx` replaced the separate segments bar). The Summary tab leads with the honest
title and "In short", then one outline: chapters with the key points
under them on a single time column, the playing chapter marked (Parts shows the detailed parts
instead). "What viewers say" and "This playlist" start from one clear row each. The footer is
"Ask about this video" plus three icon tools: Focus, Translate and a Copy menu
(`VideoFooterTools.tsx`). Notes start with the time, and "With the frame" is a checkbox that is
remembered. The hover card shows the channel and length, points as rows, and "Open video". Times
everywhere are quiet numbers in a time column instead of grey boxes.

**Fewer tokens, no AI labels (2026-12-17).** Every model answer is kept between runs in
localStorage (`video-saved.ts`): summaries as before, and now translated lines, "What viewers say",
playlist summaries and "Find a moment" answers, so nothing is asked twice. "What viewers say" only
asks the model on a click; a kept answer shows by itself. The transcript goes to the model as runs
of about 10 seconds (`compactLines`: fewer [m:ss] marks), in parts of up to 80k characters, so most
videos take one call; part notes skip the description. The panel, hover card and transcript no
longer show sparkle icons or "AI" labels. Settings › Video still says what is sent to Claude Haiku.

**Where the tools show (2026-12-18).** The tools can sit in the page beside the video (the
default) or in the right sidebar as a "Video" tab (`video-place.ts`, `VideoSidebarPanel.tsx`). The
tab follows the video in the focused pane and keeps the last video while another tab is in front;
the page then keeps its whole width. "Move to" in the panel header and Settings › Video › Where the
tools show switch it, and the choice is remembered. In the sidebar, ▶︎ and ⌥R show or hide the Video
tab. Since 2026-12-18 "Move to" also offers "Below the video" (the panel sits under the page,
which leaves room through `--forca-browser-bottom-panel-height`; its top edge drags to resize) and
"Floating" (a card over the page with a drag strip on top, `VideoFloatingCard.tsx`; it folds to a
pill showing the chapter playing). Sizes and the card's spot are kept (`video-layout.ts`).

"YouTube's sidebar" (2026-12-18) puts the tools where YouTube's own right column is (up next,
playlist): that column stays in the page but unseen (`html[data-forca-tools-side] #secondary`), and
the tools are drawn over its room, from under YouTube's header to the bottom (`video-youtube-side.ts`,
`VideoSideOverlay.tsx`). A switch on top shows YouTube's column again, with a small "Video tools"
button left in its corner. When YouTube shows one column (narrow window, theater mode) the tools
dock beside the page; in full screen they hide. Forca's own right sidebar is now called "Forca
sidebar" in the menu.

## Review with Fable (2026-12-18)

An independent review (Fable) and one round of debate found real gaps; the person chose to build
all five fixes, with YouTube's sidebar as the default place:

1. **No pull-back.** After the person scrolls the transcript it stays there until they jump
   (click a sentence, a time or a marked moment) or press "Back to now". The map strip's tooltip
   says it scrolls the text and the video keeps playing. Follow highlights the sentence only (the
   word underline was a guess) and shows more sentences when the panel is tall.
2. **Points grow with length.** About one key point per 5 minutes and one part per 8, from the
   old 4 to 8 and 3 to 10 up to 12 to 24 and 10 to 20 (`summaryShape`). Same single call.
3. **Honest failure, translate on a click.** A failed summary says "Could not sum this up." with
   "Try again" (one call, on the click). Picking a language translates this video; another video
   shows "Translate into …" and makes no call until clicked. Lines kept from before show free.
4. **Notes.** N anywhere in the panel starts a note; a click on a note's words edits it. Notes go
   to one JSON file per video in the app data folder (`forca-video-notes/<videoId>.json`, through
   `fleetVideo.notesRead` / `notesWrite`); the file wins when a panel opens, so the localStorage
   cap never loses a note. Frames stay in localStorage for now.
5. **Places and finding it.** YouTube's sidebar is the default place (it falls back to the page
   dock when YouTube shows no column); its second tab row is gone, a header button shows
   YouTube's list again. The URL-field button says "Summary" on the first 5 videos and "Summary
   ready" when one is kept, with no call. Below the video is two columns: Summary or Notes on the
   left, the transcript on the right, each at a readable width.

Not taken: one list instead of tabs (the right direction, but a big change; first fold chapters
in the transcript on long videos), "Save notes to knowledge", right-click "What is this video
about?" instead of the ⌥-hover card.

## Not in this plan

Speech-to-text for videos with no captions, dual subtitles drawn on the video itself, word lookup and
vocabulary lists, flashcards and quizzes, dislike counts, a saved library across videos. Each can be
its own plan later if wanted.

## Risks

- **YouTube changes its markup.** All selectors live in one adapter with a fixture test; a failing
  read leaves the panel with whatever parts still work.
- **Opening the transcript panel could flash.** The hidden-panel style goes in before the click and
  stays until the panel is closed again. Checked by e2e and by hand on real videos.
- **Long videos** (3 h+) make big prompts. Two-pass summary over parts, capped at about 80k
  characters per call (since 2026-12-17; most videos under an hour and a half are one call).
- **SponsorBlock is a third party.** Only a 4-character hash prefix leaves the machine; the feature
  can be turned off.
