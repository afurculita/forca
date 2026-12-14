# Decision and learning log

Every founder decision and every lesson learned, newest first, one line each
where possible. Each entry says where the full text lives (an ADR, a sitemap
page, the canvas). Append here in the same turn a decision is made. ADRs stay
the record for architecture; this log is the index that misses nothing.

Canvas: [Dunton — Projects as a place](https://claude.ai/artifact/EzB54n2ZZvGumV573VG52z)

## Decisions

### 2026-11-11
- **The Dunton pages are published once more (the 11-09 links return "not
  found" under this account).** Place prototype, with window styles and
  every moment: https://claude.ai/artifact/H5ZinHpCMKVEqadsw2hBCb . Window
  styles: https://claude.ai/artifact/M3vwBra5LgLskcHc34wWkc . Moments:
  https://claude.ai/artifact/KhY7mUD4qKuAgEvicTgGPB . Where you type:
  https://claude.ai/artifact/9LgD5AKzGxwyrXzQ6AXLy8 . Moving between spaces:
  https://claude.ai/artifact/Kxb8j1NAeb7URivuPQkhdr .

### 2026-11-09
- **The Dunton pages are published again (the old links died with the
  artifact service).** Place prototype, with window styles and every
  moment: https://claude.ai/artifact/DJ9AgAyDQj9Q77W6ZzcU6u . Window
  styles: https://claude.ai/artifact/QR3ueNfMYXUyLK5Uxj6EmZ . Moments:
  https://claude.ai/artifact/CCYkCPor3hMmeuwAwQnC74 . Where you type:
  https://claude.ai/artifact/SGSJSkkcN194WX5Gic7Z63 . Moving between spaces:
  https://claude.ai/artifact/9Aznfcva2ne6FJxniAJbZS .
- **Learning: our Helium 0.21.1.1 release build (official, ThinLTO, PGO)
  takes about 4 h 45 min on the founder's Mac** at 8 to 12 cores, and at
  rest uses 864 MB across 9 processes and 0.21% of a core, with zero frames
  and zero display wakeups. It plays H.264, AAC and HEVC, which prebuilt CEF
  does not. A `.metadata_never_index` marker does not keep a folder out of
  Spotlight; only System Settings' Search Privacy list does.
  [Open-items report](../../.work/ui-spike/REPORT-open-items.md).

### 2026-11-07
- **Learning: on a prebuilt engine, a shell UI change rebuilds in 2 to 4 s**
  (CEF 156's sample app, one AppKit file), against 41 to 60 s for a Chromium
  Views code file and 130 s for a Views header. A fresh Mac goes from nothing
  to a running embedded Chromium in about 2 min with prebuilt CEF.
  [Open-items report](../../.work/ui-spike/REPORT-open-items.md).
- **Learning: Spotify's prebuilt CEF plays no H.264, AAC or HEVC**; VP9, AV1
  and Opus work. Helium plays all six. At rest CEF's Alloy style draws zero
  frames with 449 MB across 6 processes; its Chrome style keeps a hidden page
  ticking (764 display wakeups a minute). CEF's browser process uses 5 to 7
  times Helium's CPU at rest, cause not found.
  [Open-items report](../../.work/ui-spike/REPORT-open-items.md).
- **Learning: a Linux build server cannot compile Dunton's Mac engine.**
  Chromium's docs say remote compiling for Mac targets is Google-only; Mac
  build options are a Mac (owned or rented) or chained GitHub Mac runners.
- **Learning: a Chromium Views change takes about 40 to 60 s for one code
  file and about 130 s for a shared header**, measured on a quiet M2 Max
  (dev component build). A fresh one-line edit: 8 s build-tool start, 36 s
  to compile the file, 15 s to relink `libchrome_dll.dylib`. A header edit in
  `toolbar_view.h` recompiled 43 files. No live reload; the browser
  restarts. Right after a full build the same edits took 94 to 178 s: the
  disk was busy with Spotlight indexing the fresh output (an empty rebuild
  took 207 s, later 10 s). [Spike status](../../.work/ui-spike/STATUS.md).
- **Founder: the spike measures how long a UI change takes to build, in A
  and in B** (founder chose "add the gate" after "the builds are extremely
  slow... I can't do any development this way"). Open, proposed by Claude,
  not decided: a hard limit of 60 s median edit-to-running, and where full
  Chromium builds run.
  [Research 07 § 6](../research/07-ui-stack/README.md).
- **Learning: the build loop decides how fast Dunton can be developed.** The
  spike's agent-loop gate was set for week 3 and had no absolute limit. Ardia's own numbers: a full Chromium build
  takes 2 to 2.5 h, and an incremental engine change is about 7 min (compile,
  then a link-time-optimized relink). Ardia, Dia and Crest build Chromium
  once as a framework and write the UI in Swift, so a UI change builds in
  seconds and a new checkout downloads the prebuilt engine. Under candidate A
  (Chromium Views) every UI change is a Chromium build. Our release build
  (12 jobs, siso's cap) plus Spotlight indexing its output plus the
  founder's other work drove the load average to 929 and stopped the
  founder's work. [Spike status](../../.work/ui-spike/STATUS.md),
  `inspiration/ardia/docs/engine-build.md`.
- **Learning: on Mac, a covered Chromium window fakes a perfect idle score.**
  Chromium marks a page hidden when other apps cover its window, then draws
  nothing: an animation control showed 3 frames instead of 1,800. Every
  performance run keeps the window counted as visible
  (`--disable-backgrounding-occluded-windows`,
  `--disable-features=MacWebContentsOcclusion`) and starts with a positive
  control. Chromium's own startup tracing counts frames with no code hooks.
  [Spike status](../../.work/ui-spike/STATUS.md).
- **Learning: stock Helium 0.21.1.1 (Chromium 157) draws zero frames at rest**
  on a blank page with a visible window, and its display link stops too. The
  zero-frames budget in ADR-0038 is reachable from Chromium's baseline; the
  spike measures what each UI candidate adds. Dev build only; the release
  build confirms. [Spike status](../../.work/ui-spike/STATUS.md).
- **Ad blocking is native, like Brave's** (founder: "we want to use a native
  ad blocking, like the one for brave"). Brave's adblock-rust engine runs in
  the browser process, in uBlock Origin syntax, with no extension. Its iOS
  content-blocking conversion carries the same lists to the WebKit DRM pane
  and the iOS app. Open: whether Helium's uBlock Origin fork bridges until
  native lands. [RFC-0016](../rfcs/RFC-0016-profile-owned-content-blocking.md)
  status note.
- **Native feel ranks second, right after performance** (founder: "performance
  is extremely important. and native feel is also important"). It weighs
  every UI stack choice in research round 07
  ([brief](../research/07-ui-stack/briefs/shared-context.md)).
- **Learning: research round 07 (Opus, Fable, Astra) rules out every custom
  GPU toolkit and web UI for Dunton's surfaces.** No shipped browser uses
  Rune, GPUI or Slint. The Mac is a close call: Chromium Views with an AppKit
  bridge scores 4.45, a full AppKit shell 4.31, and a spike decides. Founder
  decisions D1–D10 wait in the
  [decision document](../research/07-ui-stack/README.md).
- **Fast and light is the golden rule, and Dunton Browser's UI is drawn on
  the GPU** (founder: "the dunton ui should be extremely fast and resource
  low. this is gold principle. i would like a gpu ui"). It outranks every
  product principle, never security. No Dunton surface runs as a web page in
  the Browser. Rune, GPUI and Chromium's own Views and Skia go through one
  spike against budgets; the founder picks among those that pass.
  [ADR-0038](ADR-0038-fast-light-gpu-ui-and-native-computer-use.md),
  [DUNTON.md](../DUNTON.md#product-principles).
- **Computer use is native and fast** (founder: "computer use should be
  native and fast"). It runs inside Browser Core with no extension and no
  relay. Agents read the accessibility tree and take screenshots only when
  needed. Run Grant and Browser Lease still gate every action. Browse's
  handoff ideas are borrowed, not its extension.
  [ADR-0038](ADR-0038-fast-light-gpu-ui-and-native-computer-use.md) § 5.
- **Learning: OpenCode Browse is Chromium-only and its own docs say its
  sandbox is not a security boundary.** Its allowlist does not block page
  subresources, and opencode issue 53294 exposes browser tools to agents told
  to deny them. Use it as a design source, not a dependency.
- **Learning: GPUI passes the screen reader gate today and Rune does not.**
  Upstream GPUI depends on AccessKit; Rune has only a planned hook. Rune is
  stronger at idle discipline and headless agent testing. ADR-0038's option
  table now carries the comparison.
- **Learning: The Browser Company moved Dia's Mac UI to AppKit only, for
  speed.** Their letter: "any use of SwiftUI (on Mac specifically)
  consistently regressed performance." For a Chromium browser on the Mac,
  AppKit and Chromium's own Views toolkit are the strongest GPU-composited
  options. Among Rust toolkits, only GPUI, Slint and Xilem pass the screen
  reader check; Iced, Floem and Makepad fail it.
- **Learning: Ardia and Crest both pair Chromium with WebKit for streaming,
  and neither uses a custom GPU framework.** Crest (MPL-2.0) runs a patched
  Chromium in-process with a SwiftUI shell and a C# core; Chromium keeps the
  process and run loop, and Swift hosts the page view through a C interface.
  A page that needs protected video Chromium can't play switches to WebKit
  automatically, with per-site rules. Ardia (GPL-3.0) runs a patched
  Chromium 156 with a React Native macOS shell and Metal shaders, opens
  streaming sites in WebKit, and claims under 0.5% idle CPU with a tab open.
  This weakens research 05's "hand off to Safari" answer: an in-app WebKit
  view for DRM sites ships in two indie browsers.
- **Learning: The Browser Company goes cross-platform with one native shell
  per OS, sharing Swift.** Arc for Windows is Swift on WinUI 3 through their
  own open-source swift-winrt bindings, sharing about 80% of code with the
  Mac. They also ported SwiftUI to Windows and hire compiler engineers to
  keep Swift on Windows working. Dia for Windows shipped in October 2026; its
  UI stack is not public, but job posts list Swift, C++ and WinUI. They have
  never shipped Linux. The cost of this path is a toolchain team, not just
  a second UI.
- **Learning: a Dunton iOS app is a separate WebKit shell whatever the
  desktop toolkit.** iOS browsers must use WebKit, except in the EU and Japan
  under Apple's entitlement, where embedded engines still get no extensions
  and no JIT. Chromium Views does not run on iOS; GPUI has only a community
  0.1 crate; React Native is first-class on iOS and runs on Mac and Windows
  through Microsoft's forks, but not Linux. What every shell can share is the
  plain-JS protocol, domain and Runtime packages.
- **Every effect idea from every agent is built into the prototype**
  (founder: "Build ALL the ideas from all agents"). The judges' top pick of
  each designed moment: Keep (paper boat), citation (lamp, then the nib mark
  stays), Profile crossing (tide on the first crossing each session, then
  only the colour bleed), Run finished (lantern and "Ready"), Undo close tab
  (back at once, inked round), last tab (Low tide). Six new ones: no history
  (tide at the button), dragging a tab (tilt), tab dropped (rope marker),
  page joins a chat (folded corner), space opened again (a rope round its
  dot; redesigned after Astra would have dropped the underline version),
  import finished (waterline). The other variants stay on the Moments page.
  Two smallest real features came with them: reordering tabs by dragging,
  and ⌘W / ⌘⇧T with Undo.

### 2026-11-06
- **The feel is being redone (founder: "too AI generated… more Liquid Glass…
  keep it simple… be impressive… give me more variants").** Two studies
  (`.work/feel/fable/answer.md`, `astra/answer.md`) agree: glass only on
  floating controls, paper for content, never glass on glass, one focus ring
  instead of pink halos, one shadow per floating thing, magenta only on Send
  and the active space, the brand's ink/wash/paper/boats/lamp as the effect
  language, no effects on typing, reading, errors, consent or Banking.
  Variants are being built on two pages (Looks, Moments) and judged by other
  agents before the founder picks.

- **All nine window styles go into the prototype as a choice.** The founder
  read the Looks page (`.work/feel/look/`) and said "add them all to the one
  prototype for the user to choose between them". Settings › Appearance gets
  "Window style" ("Look" is already the Reading view text row). Default is 7
  Harbour glass, which all three judges picked; look 0 is called "Classic".
  The name "Window style" still needs the founder's yes.
- **Chat answers stay sans in every style.** Serif is only for page titles
  and the one suggested line. Astra's serif answers were declined.
- **End of the line: drop the buoy; the rope idea needs to read at a
  glance.** Founder likes that the page moves and the taut rope, but C was
  "not that easy to understand". The next round has new rope variants, and
  tide variants A and B with the same 8px page move.
- **New Tab: the lamp must stay pleasant on the 50th use; the brushstroke
  must look like real paint.** The next round shows each lamp variant as the
  1st, 10th and 50th time it plays, and the brush variants try bristle, dry
  brush, pooling and paper grain.
- **Moments picked (after Astra's round 3).** End of the line: **B2 on the
  right, C3 on the left**. Past the last space the narrow tide meets you;
  before the first space one rope ties the page to the window edge. The page
  gives at most 8px on both sides. New Tab: **A2, the lamp that fades with
  use** (full, then a short beam, then a glint; the box is solid at once).
  Being ported into the prototype.
- **"Window style" is confirmed as the name; sizes stay fixed in every
  style.** Looks 1, 6 and 8 lose their floating gaps, the painted strip and
  the Mac font so that switching style never moves anything.


- **New Tab and Chat documented.** ADR-0037 records the one-line box, the three New Tab modes asked once, the same box for ⌘L and ⌘K, Enter sends, "Chat" everywhere and Chat about this page; sitemap pages 03 and 07 list every state and its words.

### 2026-11-05
- **The empty composer is one line (founder: "soooo complex… allow the user to
  do a lot of things, but not show everything").** At rest: the field and the
  placeholder "Chat, search or type an address", nothing else. Skills appear
  on `/`, pages on `@`, suggestions and one "what Enter does" line on typing;
  model, Skill and scope are clickable words in that line; at most one tip at
  a time, only at its moment. Applies to every variant, the page chat and New
  Tab.
- **"Chat" everywhere, not "Ask" (founder, 11-05, after Fable and Astra).**
  The action, the panel, the place and the setting all use one word: "Chat
  about this page", the panel "Chat", the place "Chats" (`dunton://chats`),
  "New chat", and the setting "Chat" (replaces "Answers"; the onboarding
  question follows). Fable advised "Ask + Answers", Astra "Ask + Chats";
  the founder chose one word, like Dia's button. Supersedes "Ask this space"
  and the setting name "Answers" in earlier entries; prototypes and docs get
  renamed. Answers: `.work/ask-composer/ideas/ask-or-chat-{fable,astra}.md`.
- **Asking about the page you are on is its own action (founder, like Dia).**
  "Ask about this page" opens a chat whose context is the current page, first
  in a side panel; the panel's menu moves it to Floating or into a new tab.
  Open: the panel lies over the page (keeps the no-layout-shift rule) or makes
  room (Dia's way); both are on the page to try. Also: N3 dropped as a mode;
  "the same box for ⌘L and ⌘K" is a rule in every New Tab mode; variant 1
  (grows in place) removed. Whether "Ask" should become "Chat" is being
  brainstormed.
- **⌘T keeps the name "New Tab" in every mode (founder, after Fable and
  Astra both advised it).** The name never changes with the setting; menus,
  the shortcuts list and help all say "New Tab". The friendliness lives in the
  setting's wording ("When I open a new tab: …", written as what you see) and
  in the tab's own title (a draft tab is "New question"). "New View" was
  rejected: it reads like the View menu. Answers:
  `.work/ask-composer/ideas/naming-{fable,astra}.md`.
- **Where you type: the founder's first picks** (page:
  https://claude.ai/artifact/GXBMRkN6w8wZhrrd8mRGx3). Shape: show "7 + 8
  together" (the sentence with slots on top; a Skill turns the text into its
  sentence with blanks). What ⌘T opens is the person's setting: a real New
  Tab, a palette with no tab yet, or a draft tab; Dunton **asks the first
  time** a new page is opened, then never again (Settings keeps it). N3 ("one
  centre for ⌘T/⌘L/⌘K") must be argued for; the main session's proposal is to
  drop it as a mode and keep its rule in every mode (⌘L opens the same box on
  this tab; commands show as rows when the words match). **Enter sends**; "⇧Enter
  for a new line" is taught quietly the first three times text reaches a second
  line. Whether "New Tab" keeps its name is being brainstormed.
- **Where you type: no layout shifts (founder).** The Ask composer (long
  text, `/` Skills, `@` attachments, model and mode) never moves, pushes or
  resizes anything behind it; it floats above as a layer, in every layout and
  on New Tab. Variants are compared on
  `.work/ask-composer/compare/` (brief: `.work/ask-composer/BRIEF.md`); the
  builder's own variant 6 was dropped.
- **Moving between spaces (founder, after trying the page).** Page:
  https://claude.ai/artifact/G8jJ5RAxqFDokTTuYuqJTT. All spaces shows **cards
  with pictures** (locked Banking never shows one). Three things are the
  person's own settings, not fixed rules: **sub-spaces** (default: a stop on
  the line; or only from their parent), **the Profile edge** (default: cross
  freely, like Arc and Dia; or cross on a second swipe; or stop), and
  **windows** (one window for everything; one per Profile; one per space).
  The windows choice is asked **in onboarding, with pictures that show each
  mode**. This replaces merged.md's "a swipe never crosses a Profile" and its
  one-window-per-Profile default. Banking is never on the line in any mode.

- **Chats, Runs, Skills and Files become places** (founder pick from the
  Strawberry study, shown as screens: [Dunton Places](https://claude.ai/artifact/EUokJDp8sbS8BA3mMR9VR6)).
  Each has its own page with an address (`dunton://chats`, `runs`, `skills`,
  `files`), filtered to "This Project" or the whole Profile. At rest they
  **earn their row**: in Vertical tabs and Sidebar only, a quiet block with
  counts appears only for places that hold something (an empty Profile looks
  as before); in Tab strip and One row they are a section of the space-label
  menu. And any place can be **pinned by choice** into the two slots by the
  address. Changes ADR-0034 items 19–20 (for earned rows and chosen pins
  only), ADR-0035 item 5 ("…and in one page each"), and the "no resting
  Library icon" amendment (a chosen pin is allowed). Why: Strawberry's
  companion is Dunton's Project with a face; Dunton's gap was places, not
  parts (`.work/strawberry-study/synthesis.md`).
- **Chats and Skills can live outside a Project**, at Profile level, so a
  plain space can ask and repeat steps without becoming a Project. Scheduled
  Runs stay inside Projects. Changes ADR-0035 (Skills were a Project part only).
- **A Project's page shows up to three lines in the person's own words**
  ("Summarise what Lighthouse lenses kept this week"), each a Run or Ask, with
  "Not these". Project page only; never a plain space or a new tab; never a
  face, a name or "I". Amends ADR-0034 item 20 for the Project page; settles
  the open Home line.
- **An overnight "Review today's notes" Run** proposes Memory records only
  (each needs Adopt), on this Mac, off by default, under Settings › Agent Runs.
- **Also from the study, adopted with the places:** a scope card beside every
  chat and Run (Answered from · Could reach, with Take back · Folder · Ran on ·
  Mode · Cost only with a paid service); "Waiting for you" as a state, and Run
  results land as chats; a Scheduled Run is one sentence in the person's words;
  Library gets a Made shelf. Not stolen: a companion with a face, credits in
  the chat panel, Profiles listed as files, always-listening app triggers.
- **UX review round 2 merged; defaults until the founder says otherwise.**
  Four reviewers (Opus system, Fable first-time, Fable craft, Astra) gave 18
  ranked fixes (`place-prototype/review/ux2/merged.md`). Settled defaults:
  onboarding's "Not now" is a quiet text button and "Continue" fills only once
  a choice is made; one word "Stop" for a Run (its toast says access ended);
  the Reading view bar is "Article ▾ · Aa · Back", with the site rules inside
  Aa; Ask still vanishes from the address bar when Answers is off, and ⌘K's off
  row gives the reason; the reverse of Make Project is "Make this a plain
  space…"; Settings › Sites holds everything about one site. "Keep" means
  saving only ("Keep it on" → "Go on remembering"). A Project can always be
  found again: Library › Projects, and ⌘K finds Projects by name.

### 2026-11-04

- **"Reading view" is the name on screen**, not "Reader mode" (corrects the
  10-28 rename; "Reader mode" is now banned). Prototype build 8.
- **"Chats" replaces Thread** for the saved questions and answers of a space
  (the list is Chats, one item is a chat; the action stays "Ask this space").
  Why: the word people already know (ChatGPT, Claude say Chats). Build 8.
- **Sweep is renamed "Summarise what this space kept"**: same switch; off
  removes the address-bar row. Build 8.
- **"Outside agents" keeps its name.** The ban on "Agents" covers Dunton's own
  objects only (no Agents part in a Project); outside programs that act are
  what the world calls agents. Build 8.
- **One Project page, on ⌘J** and from the Project button; Home links to it;
  the workbench drawer goes. Build 8.
- **Open:** whether Research or Build in a plain space makes it a Project, or
  any space can keep Knowledge. Being explored (Opus, Fable, Astra:
  `.work/browser-redesign/one/briefs/storm-kits/`).
- **What a page can do is shown by "B+C"** (founder pick from three options
  built as real screens: [Dunton Page Actions](https://claude.ai/artifact/5i2CHzKYawqVeruRQmrcwD)).
  At rest, the Reading view chip keeps its words ("Reading view") until it is
  used once or set to "Not on this site"; then it is the book icon. Nothing
  else at rest. The full "This page" list (Reading view · Keep this page ·
  Split with… · Ask about this page · Summarise this page · Arrange this
  page…) shows as a row when you click into the address bar, at the top of the
  page's right-click menu, and in the lock menu. One list, written once; an
  action that does not apply is left out, never greyed. Why: the founder
  missed Reading view on a blog post because a one-time offer can be missed.
  This amends ADR-0034 item 20 ("no try-this") for the Reading view chip only.
  Rejected: a labelled resting "Page" menu (A).
- **Tabs get a hover card** (founder liked Dia's): title, site, a status line
  ("In Lighthouse lenses · not kept" / "Kept in …"), and worded buttons Keep ·
  Split · Ask · More…; after ~500 ms of still hover; long-press sheet on phone.
  A Run tab shows "A Run is working here" with View Run · Stop; a Banking tab
  has no Ask. Brainstorm: `.work/shape-presets/page-actions-brainstorm/`.
- **Ask knows the same page actions.** "Make this easier to read" opens
  Reading view at once with Undo; Keep, Summarise and Arrange show a button and
  wait. An answer offers an action only when it answers the question. With
  Answers off, Ask, Summarise and Arrange vanish with no explanation; Reading
  view, Keep and Split stay.
- **The onboarding took a review round** (two Opus, two Fable, one Astra;
  merged in `.work/shape-presets/place-prototype/review/merged.md`). One house
  in the harbour is "your first space": the welcome boat delivers to it, your
  tabs dock there, the Answers lamp rests on it. The picture answers the hand
  (pointer = wind; the lamp turns by hand or arrow keys). The import is honest:
  the Mac asks about passwords, Safari can need Full Disk Access, receipts say
  only what came over, and you can go on while it runs. Every summary row has
  "Change". Skip goes to the Answers question. Declined: a practice run inside
  onboarding, a separate Profile house, naming "Project" in onboarding.
- **The onboarding Answers question never blocks.** "Not now" leaves Answers
  off (ADR-0034 item 22; it is still asked, never set silently).
- **Everything the prototype missed gets built** (founder, 11-04: "include
  them all extensively"). Gap list `review/gaps.md` (99 items). For the build,
  30 conflicts were settled with defaults in `review/build-brief.md` § 3: the
  ADR side wins where one exists (⌘K is the palette; Banking is a new Profile;
  Harbor Co. lives in Work; Research = Knowledge and Files; "+ Add" is a search
  with no Skills, Connections or Runs). Open for the founder: the Home line vs
  "no try-this" (ADR-0034 item 20), Glance-off scope, where Tasks lives, the
  reverse verb ("Stop remembering here…"), Settings section names.
- **A separate clickable prototype holds this thread's decisions.** The
  prototype session did not take in the written handoff, so the founder asked
  for a prototype built only from the 11-03..11-04 Browser Shape work, apart
  from the one prototype. File `.work/shape-presets/place-prototype/index.html`;
  artifact [Dunton Place Prototype](https://claude.ai/artifact/WLoU8vbh2sU8U25ufipNBc).
  It runs in all four layouts (Tab strip, Vertical tabs, One row, Sidebar
  only), switched from the Browser menu (···) › Layout; no layout has a
  resting Library icon, so History and Downloads sit in that menu.
  Onboarding (founder request, 11-04) is staged in the picked Harbour world
  as one day: welcome 07:30 → window 10:40 → bring over 13:30 (tabs arrive as
  paper boats) → Answers 18:10 (choosing "on" winds the lighthouse lamp) →
  dusk 20:40, then the harbour closes into the space button. Order follows
  the build-7 decision (Answers last, naming the Profile). Open: on the Project page and in Library it says "Questions you asked" where
  the canvas said "Threads", to keep the rule that Thread never appears on
  screen. Founder to confirm.
- **The Library has no resting icon in any layout.** The 11-04 Library
  decision wins over the prototype's Sidebar floor icon (and the Vertical tabs
  one build 7 added): it opens from the space-label menu or ⌘K, as a panel
  beside the page. Prototype build 8; ADR-0025 amendment.
- **All four layouts stay** (Tab strip, Vertical tabs, One row, Sidebar only)
  and get the same review and fixes the Sidebar got. Onboarding asks the layout
  that is the default for every space; a space or Profile can override it.
  Prototype build 7 (`.work/browser-redesign/one/briefs/ux-build-7.md`).
- **Onboarding keeps the Answers question and asks it last** (layout → bring
  over → Answers), naming the Profile it applies to and how to change it later.
  ADR-0034 item 22 (which replaced item 12). Prototype build 7.
- **The Run colour is a person's setting** (Lavender, Sand, Sage, Slate;
  Settings › Appearance, or right-click the Run bar). Prototype build 7.
- **The one prototype gets today's decisions.** Handed to the prototype
  session (workspace-0d) with a brief:
  `.work/shape-presets/handoff-to-one-prototype.md`. Founder request.
- **"Arrange this page" ships with the first Reading view release**, beside
  the article layout, not after the hand-built site layouts. Why: only the
  model arrangement makes Reading view universal; a built-in layout is just a
  hand-written map of the same kind. ADR-0016 amendment; architecture/11.
- **A Glance opens by holding a link (or a force click), or from the
  right-click menu.** No modifier key: ⌘, ⇧, ⌥ and ⌃ clicks all already mean
  something in browsers. Sitemap 31; glance README; product/09; canvas row 12.
- **Kits set only what a space keeps and its security.** Reading view, Glance
  and Splits left the kits (they are helpers, set per site or Profile).
  Banking turns answers off. ADR-0034 item 16; charter; sitemap 08; open
  question 9 resolved except suggested Skills.
- **Reading view is set per Profile, per space and per site.** A good default
  for the Profile; a space or a site may override it; the most specific wins.
  Why: people read different sites in different ways (founder). Changes the
  "Profile-local preference" line in [sitemap 70](../sitemap/browser/70-native-lens-views.md)
  and [architecture/11](../architecture/11-site-lenses.md). ADR-0016 amendment;
  canvas row 14.
- **Reading view is universal, not only for articles.** Product pages,
  discussion threads (with the original post shown at the top), and more.
  Why: founder, "it should be universal".
- **When no layout fits, a model arranges the page** on request. It returns a
  map of the page's parts, not new prose: the page's own words, each with a
  source anchor; what was left out is listed. A normal Run; the model on this
  Mac by default and only that in Banking; never on sensitive routes. An
  arrangement can be kept for a site by explicit choice, so later visits send
  nothing to a model. Open: when it ships. ADR-0016 amendment; canvas rows
  14–15.
- **Helpers show up where they help.** The space panel holds only what the
  space keeps (Knowledge with its Instructions, Files, and the four parts).
  Ask and Summarise are typed in the address bar; the words Thread and Sweep
  do not appear on screen. Reading view and Glance offer themselves on the
  page once, switch off in place, and are undone from the site menu (the
  lock). Why: founder could not tell what Thread, Sweep, Reader and Previews
  were, or why they were on the panel. Canvas rows 12–13. The Glance key
  was decided later the same day (see above).
- **Make may later grow to designs, slides and documents**, like Claude's
  Design. First version is Crafts only. ADR-0013/0014 amendments.
- **Crafts keep their late timing.** "Make inside the Project" decides where,
  not when. ADR-0013 amendment.
- **ADR-0034 stays Proposed.**
- **The browsing journal may offer "Teach a Skill?"** for a repeated pattern.
  Offer only; no steps taken from the journal. ADR-0036 item 13; RFC-0018
  decision 5.
- **"Make" lives inside the Project**, opened on request, offered after a
  useful Run ("Make a tracker"). A Craft holds and shows; Runs do the work.
  Forgehouse stays off screen. Verb Make, noun Craft. ADR-0013/0014
  amendments; canvas row 11.
- **Library:** one Profile, every space; only things you kept, made or added
  (unkept downloads stay out). One panel beside the work, opened from the
  space-label menu or ⌘K; Expand widens it in place. The Downloads page stays,
  with a "Search Downloads" line. ADR-0025 amendment; canvas row 9.
- **Signed-in sites can be Connections** (read only, lent to one Run at a
  time). **All three sensitive-site guards**: exact rows shown on this Mac,
  local model only in Banking, ask page by page even in Full access.
  **Skills come from both** "Save as a Skill" on a receipt and "Teach a
  Skill". ADR-0036.
- **A Project's parts are Knowledge, Skills, Connections, Runs.** No Agents
  object; a saved or scheduled Run is what people call an agent.
  Permissions are per Run (ADR-0033), Schedules are Scheduled Runs, Models
  live in Profile Settings › Answers. ADR-0035; canvas row 10.
- **Instructions are a section at the top of Knowledge**, each rule a Memory
  record; proposals need Adopt. Chosen over the reviewers' majority for a
  separate part. ADR-0035.
- **Setup is called "Set up this space…" and offers kits** (Browse, Research,
  Build, Banking, your own). Setup items are never called "tools". Panel
  shape: only what is on, opened from kit previews (canvas row 8, C from D),
  now narrowed by the helpers decision above.
- **The canvas moved to the current account.** The old one is unreachable.

## Learnings

### 2026-11-12

- **GPUI was ruled out on an overstated claim.** Research 07 and Claude's
  chat answer said GPUI "cannot" show Chromium's page with menus over it.
  The evidence says only "not shown yet": `gpui-webview` already draws GPUI
  popups above a native web view on macOS (WKWebView, `gpui-fast` mode), and
  popups in their own child windows (Chromium's own way) are a second route.
  The founder challenged it. Research 07 § Agreed is corrected; the one-day
  GPUI probe decides. Say "not shown" when nobody has tried, never "cannot".
- **GPUI probe: GPUI can host Chromium's live page.** CEF 156 (Alloy style)
  sits inside a GPUI window, with a GPUI popup above it, on both routes.
  GPUI Fast composition (popup drawn in the same window) is the better
  route. With a plain child view, a GPUI menu in the window is hidden under
  the page, so overlapping UI needs its own window. Keyboard focus fails out
  of the box: GPUI shows focus, but the keys still go to the page. Two
  fixes make it work: make GPUI's view the first responder on its own
  mouse-down, and blur GPUI when CEF reports the page took focus. At rest it
  costs the same as CEF alone (0.88% CPU, 458 MB, 0 frames, against 0.86%
  and 449 MB). Route 1 showed 22 unexplained display wakeups in 60 s. The UI
  edit loop takes 1.4 s, against AppKit's 2–4 s. Not tested: VoiceOver, real
  macOS input, Japanese or Chinese typing, scrolling, several tabs.
  `.work/ui-spike/REPORT-gpui-probe.md`.
- **GPUI accessibility and input probe: two hard-gate failures so far.**
  - GPUI Fast has AccessKit built in. Its controls show to VoiceOver only
    when the app gives them an id and a role. Moving focus to a GPUI field
    through accessibility fails.
  - The hosted Chromium page is missing from the window's accessibility
    tree, likely because AccessKit replaces the GPUI view's list of children.
    Fixing it needs a change in GPUI or AccessKit.
  - Real clicks and keys work with the two focus fixes. Japanese typing
    works on the page but fails in the GPUI text field: it gets raw letters,
    with no composing and no conversion. Cause not found.
  - The live VoiceOver run gave no data. Its first-run tutorial took the
    screen. Before any scripted VoiceOver run, finish the Quick Start once
    and keep other apps from coming to the front.
- **A GPUI probe had already run on 2026-11-07, and Claude forgot it.** It
  used WKWebView in place of Chromium and found what 11-12 found: hosting
  works, focus needs the `makeFirstResponder` fix, overlays need a child
  window without composition. A Qt Quick probe ran the same day with the
  same result (`.work/ui-spike/probes/`). The record was lost when the
  session was summarized, so Claude told the founder GPUI was never tried.
  Before saying "never tested", search `.work/` and LOG.md for the name.

### 2026-11-05

- **"Very user friendly" must never become more things on screen.** The
  composer brief listed friendly parts (starting points, key hints, Skill
  chips) and the builder showed them all at rest; the founder refused it.
  Friendly means fewer things at rest and each part at its moment. Briefs say
  what is on screen at rest, explicitly, and it is almost nothing.
- **A builder must start from the screen the founder picked, not from a
  summary of it.** The Places build was briefed from the synthesis text, so
  the prototype redrew the place pages and built pins as a sidebar button,
  while the founder had picked A + B's pins on the Dunton Places page
  (right-click → Pin, two slots by the address). Every build brief names the
  approved page and its shots as the source of truth, and checks the result
  side by side against them.
- **Builders copy real sites' looks unless told not to.** Sample pages kept
  Amazon's colours and "Prime", Hacker News's nav words and Wikipedia's greys
  and tagline, on `.example` hosts; full readers caught them before publish.
  Every build brief should say: sample sites are fictional in name, words and
  look (no brand colours, no copied nav or taglines), and dates match weekdays.
- **Reviewers trust montages, so stale montages cost a re-drive.** Round 2's
  shots predated the Chats rename and were too small to read 13 px text; two
  reviewers re-shot everything. Stamp the build number on montages, shoot
  2×2 window-only at 1960 px, and give prototypes a `?step=<id>` hook.
- **Different lenses find different faults.** Of four reviewers, only two
  faults were seen by three of them; the system lens found dead ends, the
  first-time lens found broken promises, the craft lens found two "go" colours,
  the cold read found switches that say off but leave the feature on.

### 2026-11-04

- **Strawberry's companion is Dunton's Project with a face.** It owns
  instructions, memory, files, skills, routines and apps, the same parts
  ADR-0035 gives a Project. Dunton's gap is not objects but places: its parts
  "appear where they are used" and cannot be visited, so the browser feels
  hidden. Study: `.work/strawberry-study/synthesis.md` (five analysts).
- **Space switching: three brainstormers agreed without being told to.** One
  line of spaces per Profile, a swipe that never crosses a Profile, Banking
  never on the line, one window per Profile by default, and an "All spaces"
  overview. `.work/space-switching/merged.md`.
- **Show design choices as real screens, never text drawings.** The founder
  turned down ASCII previews and picked within minutes once the three options
  were clickable in the product's own look.
- **A shared class name leaks between the frame and an overlay.** The
  onboarding's progress bars were empty because the browser toolbar's `.bar`
  rule added padding to them. Prefix overlay classes (`ob-`).
- **Settle conflicts before builders start, not during.** A brief that picks a
  default for each open conflict lets three builders run without stopping; the
  founder confirms the list once.
- **A written brief is a weak way to hand over design.** Seven surfaces
  described in prose did not reach the prototype session. A clickable
  prototype carries the behaviour (offer once, then only the icon; the most
  specific setting wins) that prose loses.
- **Internal names on screen fail the founder's bar.** Thread, Sweep,
  Previews and Reader meant nothing to a first-time person. Name the outcome
  ("Ask this space", "Summarise what this space kept", "Reading view").
- **Don't mix kinds of thing in one grid.** What a space holds (nouns), what
  you do (verbs) and how pages open (behaviours) need different homes: the
  panel, the address bar, the page itself.
- **Put the off switch where the annoyance happens.** Settings pages are for
  undo, not for first contact.
- **Separate where from when in a decision.** "Make inside the Project" read
  as overruling "Crafts are late" until the amendment said timing is
  unchanged.
- **The docs already planned most of "universal" Reading view.** Site Lenses
  (ADR-0016, architecture/11) list built-in layouts and a discussion reader.
  Search the docs for the internal name before designing from scratch.
- **Have a model return structure, not prose.** A map of a page's parts keeps
  the source's own words, keeps anchors, can be saved as data and reused
  without sending the page again.
- **Every modifier click is taken.** Before choosing a gesture, list what each
  browser already does with it; an unused gesture (holding a link) costs no
  habit.
- **Canvas frames:** the local preview must pass each frame's `data-props`
  defaults, or prop-driven frames are never seen in their set state;
  `<sc-for>` inside `<table>` is moved out by the browser, so use a grid of
  divs; prefix frame CSS classes so they can't collide with the shared
  stylesheet.
