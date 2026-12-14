# Browser basics · Opus (letter d) · "Scope line"

Views 04 · 05 · 60 · 61 · 62 · 63 · 70 (62 and 63 exploratory, pre-charter). One module: `browser-basics.d.js`
(+ `.css`, `.paths.js`), registering seven views. `familiar: 'chrome'` on all seven.

## 1. Mechanism

**The scope line.** Every surface in this cluster that shows, stores or grants Profile data starts with one
sentence in the same place (the first line of the surface) and the same type (15 px semibold lead, 13 px rest). It
says whose data this is and who shares it: *"Studio's history · All spaces ▾ — Shared by its 3 spaces. Personal
and Halden (client) keep their own."* The words in it are the controls. The Profile name switches Profile, and
always in that Profile's own window, so another Profile's data never shows under this frame. The space word is the
only filter. The folder word ("Downloads ▾") is the save-location setting. Rows carry **no** Profile or Project
badge. Where rows came from shows as group headings in one grammar, **"when · where"** ("Today · Halden
onboarding"), once per run, never per row. A heading's space name is the same control as the filter word. Moving
anything into a Project uses **one verb**: **Keep in ‹Project›**, always in the row menu (⋯ or Shift+F10). The frame
toast confirms it and states the consequence: "Kept in Halden onboarding redesign. Your history is unchanged."
Surfaces that come and go (download bubble, permission prompt, bang card, Reader mode header, crash band) carry the
same line, shortened. Pages that only show a site (navigation, error pages) carry none.

**Why it beats the obvious alternative.** The obvious design puts a Profile chip and a Project chip on every row and
a Profile / Space / Project filter bar on four pages. That repeats one fact N times (Words, Signals, Hues). It adds
three controls per page. And it still cannot say the one thing people get wrong: spaces *share* history,
downloads, extensions and bookmarks. A badge can only say "belongs to". A sentence can say "shared by". In
Minimal with one space the line shrinks to "Studio's history", and the page is Chrome's.

**Rules the line obeys.**
- It appears once per surface and never repeats inside rows.
- It never names a Project (Projects are not scopes of browser data). It names Profile, spaces and folder only.
- Profile and space names over 24 characters are cut in the middle ("Halden onb…redesign"). The full name goes in
  the accessible name and the tooltip.
- Screen readers get it as the surface's `h1` plus one paragraph. Filter changes announce "Showing pages opened in
  Halden onboarding. Studio's other spaces share this history."
- Minimal: no Project names anywhere and no Keep verb. The space filter and run headings appear only when the
  Profile has two or more spaces.
- Answers off: receipts drop "and its Threads" and Reading help is gone. Acts off: Run-initiated states are gone.
- Runtime unavailable: browsing is unchanged. Only **Keep** answers "Projects aren't available right now. Nothing
  changed. Try again in a moment." It is never hidden or greyed.

## 2. Per view

Shared keys (all page views): focus starts in the page's search field (Chrome habit). ↓ enters the list. ↑/↓ move
by row, Home/End go to the first or last row, Enter opens, ⌘Enter opens in a new tab. Shift+F10 or the context-menu
key opens the row menu. Delete removes the row (toast with Undo). Escape in search clears it. F6 cycles chrome →
page → panel. No single-letter shortcuts (screen-reader safe). Opening a row always goes through normal routing,
never through history.

Base page layout (60 shown; 61 and 05 use the same skeleton). Content column max 760 px, centred.

```
┌─ page ───────────────────────────────────────────────────────────────┐
│  History                                        [⌕ Search history  ] │
│  (S) Studio's history · [All spaces ▾]                               │ ← scope line, lead
│      Shared by its 3 spaces. Personal and Halden (client) keep       │ ← scope line, rest
│      their own.                                                      │
│  Today · Halden onboarding                                           │ ← run heading (when · where)
│    15:02  ◧ Pricing · Persona                  withpersona.com       │
│    14:40  ◧ Document verification · Onfido     onfido.com            │
│  Today · General                                                     │
│    11:15  ◧ Spawning · Tokio tutorial          tokio.rs        [⋯]   │ ← ⋯ on hover/focus only
│  Yesterday · Async runtime                                           │
│    18:20  ◧ Summarize Tokio issue #6431        github.com            │
│                                                   [Clear history…]   │
└──────────────────────────────────────────────────────────────────────┘
```

### 04 · Ordinary browsing (frame + site; settings `site.blocking`, `site.permissions`)

| State | Slot | Wireframe / exact words | Keys |
| --- | --- | --- | --- |
| Navigation | page (`data-site`) | Nothing Dunton-specific: back, forward, reload, stop and progress are the frame's. No scope line. | Browser standard (⌘[ ⌘] ⌘R ⇧⌘R Esc ⌘L). |
| Pop-up | chrome-band | `│ figma.com tried to open a pop-up window.  [Open it]  [Always allow on figma.com]  [×] │` After Always: toast "Pop-ups allowed on figma.com, in Studio only. [Undo]". The pop-up opens in this window's space like any link. | Band never takes focus. Announced "Pop-up blocked. Press F6 to open it." F6 → Open it; Esc dismisses (the site-settings menu still lists "Pop-ups blocked: 1 · Open"). |
| Download | overlay (bubble) | The 61 bubble (below). Its first line names Profile and folder. | ⇧⌘J downloads page. Esc closes the bubble, focus returns. |
| Permission prompt | overlay under the site-settings button | `╭ figma.com wants to use your microphone ─────╮` / `│ Only for Studio. Other Profiles will ask again. │` / `│              [Don't allow] [Allow microphone] │` | Does not steal focus. Announced: "figma.com wants to use your microphone. Press F6 to answer." F6 lands on Don't allow (safer first), Tab → Allow microphone. Esc = decide later (asks again next visit). |
| History | page | 60 at rest (⌘Y). | ⌘Y. |
| Error pages | page, no Dunton mark | DNS: `Can't find figma.cm` / `Check the address for a typo.` / `[Try again]  Go to figma.com`. Offline: `You're offline` / `figma.com will load when you're back online.` (auto-retries) `[Try again]`. Certificate: `This connection isn't private` / `Someone may be pretending to be halden-bank.eu. Nothing you typed has been sent.` / `[Go back]  Details` → Details: `The certificate expired on 20 Oct.` + link `Continue to halden-bank.eu (not safe)`. | Primary button is focused. Tab → secondary. Enter acts. |
| Session restore | chrome-band | `│ Dunton quit unexpectedly. Your 6 tabs in Halden onboarding (Studio) are back.  1 couldn't return ▾  [OK] │` ▾ → "Persona sales call notes (unsaved form) · Form text is not restored after a quit." Each window comes back in its own Profile and space. If a Profile is unavailable: "Your Halden (client) window comes back when that Profile is available." No other Profile fills in. | F6 reaches it; Enter/Esc on OK dismisses. It also leaves on the next navigation. |
| Runtime unavailable | page | Identical to Navigation. A reviewer note in the state label says so. | Same. |

### 05 · Extensions (page; Browser menu › Extensions, palette "Extensions")

```
│  Extensions                                           [Get extensions ↗] │
│  (S) Studio's extensions · On in all 3 Studio spaces ▾                    │
│      A space can't have its own. Personal and Halden (client) have theirs.│
│  From the Chrome Web Store                                                │
│    [1P] 1Password          Fills passwords on every site       [On ●] [⋯] │
│    [uB] uBlock Origin Lite Blocks ads on every site            [On ●] [⋯] │
│    [G]  Grammarly          Reads what you type · only 3 sites  [On ●] [⋯] │
│    [R]  React Developer Tools                                             │
│         Turned off by Dunton: built for an older Chrome. [Look for update] │
│  Built into Dunton                                                        │
│    [D]  PDF viewer · Reader mode   Part of Dunton. Can't be removed.     │
```

States (all page unless named): **None installed** → after the scope line: "Studio has no extensions. They're
optional; everything works without them. [Get extensions ↗]". **Installed list** → above. Permissions are
summarised in ≤ 6 words per row. ⋯ → Details: "It can: · Read and change what you type, on every site · See which
site you're on" plus Site access (below), Pin to the address bar, Remove…. **Several spaces, one Profile** → the
"On in all 3 Studio spaces ▾" word opens a popover: "General, Halden onboarding and Async runtime all use these
extensions. Turning one off turns it off in all three." **Space under another Profile** → the Profile word menu:
"Personal's extensions (opens a Personal window)" / "Halden (client)'s extensions (opens a Halden window)". The
result is a Personal-tinted window: "(P) Personal's extensions · On in its 2 spaces". Halden reads "(H) Halden
(client)'s extensions · Managed by Halden Bank IT. You can't add or remove them here." **Install pending** (dialog):
`Add Grammarly to Studio?` / `It will be on in all 3 Studio spaces. Personal and Halden (client) won't get it.` /
`It can: · Read and change what you type, on every site · See which site you're on` / `[Cancel] [Add to Studio]`
(Cancel focused). **Installed** → toast "Grammarly is on in Studio. [Undo]". **Rejected** (dialog): "Grammarly
wasn't added: the Chrome Web Store didn't answer. Nothing was installed. [Try again] [Close]". **Per-site access
restricted** → row: "Reads what you type · only 3 sites". Details › Site access: radios "On all sites · Only on
sites I choose (3) · Only when I click it". **Disabled by compatibility** → row as above, no switch, [Remove] in ⋯.
**Migrated during import** → a group headed with the same when · where grammar: "26 Oct · Brought from Chrome".
Each row ends in its result: "Added" or "Not added: no Dunton version yet". **Dunton's own components** → their own
group, Dunton mark, no switch, no Remove, the words "Part of Dunton".
Keys: Tab moves row → switch → ⋯. Space toggles a switch (announced "1Password off in all 3 Studio spaces").

### 60 · History (page; ⌘Y, Project ⋯ › "History for this Project")

| State | Delta on the base | Words |
| --- | --- | --- |
| Unattributed | rows under `Today · General` | In Standard the heading reads "Today · General · no Project". Never back-filled. |
| Attributed | rows under `Today · Halden onboarding` | The space was recorded when the page opened. Run heading only. |
| Same-Profile space filter | `[All spaces ▾]` menu (`data-choice-set`): All spaces / General / Halden onboarding / Async runtime | After choosing: `(S) Studio's history · [Opened in Halden onboarding ▾]` / "Studio's other spaces share this history; this shows where you opened each page." Run headings drop the space ("Today"). |
| Filtered by Project | entered from Project ⋯; menu options show "Halden onboarding — for Halden onboarding redesign" | When the Project also has a space on another Profile: "Halden onboarding redesign also has a space in Halden (client). Its history stays in that Profile. [Open a Halden window]". No combined list. |
| Kept from history | row ⋯ → `Keep in Halden onboarding redesign` (an attributed row's Project is offered first) / `Keep in another Project…` | Toast: "Kept in Halden onboarding redesign. Your history is unchanged. [Undo]". The row then ends "Kept in Halden onboarding redesign" (muted text, no badge). |
| Glance history | row meta reads `Glance · slack.com` | Same retention as any row. Nothing special. |
| Temporary Profile unavailability | Profile word menu: "Halden (client) · not available right now" (disabled, with reason). A Halden window already showing history becomes: | "Halden (client) isn't available right now, so its history can't be shown. It comes back when the Profile does." |
| Retention and deletion | dialog from [Clear history…] | `Clear Studio's history` / "Personal and Halden (client) aren't touched. Pages you kept in a Project stay there." / From: (•) Last hour ( ) Today ( ) Everything / Keep history for: [Forever ▾] / [Cancel] [Clear history]. Profile deletion lives in 43: "Deleting Studio deletes this history and where each page was opened." |
| Capture by default | first Keep chooser footnote | "Nothing goes into a Project unless you keep it." |

Keys: Shift+F10 → row menu → ↓ to Keep → Enter. Dialog: focus on "Last hour", Esc cancels.

### 61 · Downloads (bubble = overlay from the frame's downloads button; page = ⇧⌘J or ⌥⌘L)

```
Bubble                                         Page (base skeleton)
╭ (S) Studio · saved to Downloads ──────────╮   (S) Studio's downloads · [All spaces ▾] · saved to [Downloads ▾]
│ ▤ onfido-pricing-2026.pdf     [Cancel]    │       Shared by its 3 spaces. Personal and Halden (client) keep their own.
│   380 of 880 KB · 12 s left  ▬▬▬▬▭▭▭▭     │   Today · Halden onboarding
│ ▤ Halden KYC requirements v2.pdf          │     ▤ Halden KYC requirements v2.pdf   2.4 MB · halden-bank.eu  [Show in Finder] [⋯]
│   2.4 MB · Done            [Show in Finder]│   Mon 26 Oct · Lisbon move  (shown only in a Personal window)
│ Show all downloads  ⇧⌘J                   │
╰───────────────────────────────────────────╯
```

| State | Words / delta | Slot |
| --- | --- | --- |
| In progress | "380 of 880 KB · 12 s left" [Pause] [Cancel]; the progress line uses ink, not a hue. Closing a Glance that owns it: 33's safeguard. | overlay + page |
| Complete, unattached | Default row. Hover/focus shows [Show in Finder] [⋯]. ⋯ → Open · Show in Finder · Keep in Halden onboarding redesign · Keep in another Project… · Copy download link · Remove from list · Delete file | page |
| Profile-scoped list | The scope line. The folder word opens "Save files to: Downloads ▾ / Ask each time". | page |
| Attached | Toast: "Kept in Halden onboarding redesign. The file stays in Downloads. [Undo]". Row meta adds "Kept in Halden onboarding redesign". | page |
| Local capture-space hint | Only after that receipt, ⋯ adds "Open it in Halden onboarding (where you kept it)". | page |
| Capture-space reopening | From a View, a kept file opens in that View's space. With no hint (another Mac): "Open it in… [choose a space]". | page |
| Capture space unavailable | The "Open it in Halden onboarding" item is not offered. Nothing else changes. | page |
| Profile deletion | 43's preflight, downloads part: "Deleting Studio also deletes this list (14 items) and 2 notes on where files were kept. Files you kept in Projects stay there. The files in Downloads: [Keep them ▾]". | dialog |
| Run-initiated (needs acts) | Heading in the same grammar: "Today · Run: Compare Persona and Onfido pricing". Row: "Downloaded by the Run while it could use 2 tabs · [Review what it did]" (goes to 52). Never kept on its own. The Keep item is the person's. | page + bubble |
| Failed / cancelled | "Failed: the connection dropped at 61 %. The partial file was removed. [Try again]" · "Cancelled. Nothing was left on disk." | page + bubble |
| Dangerous file | "This file could harm your Mac, so Dunton blocked it. [Delete] [Download anyway…]" (never "Keep": that verb means Projects). | page + bubble |

Keys: bubble opens without focus when a download starts (announced once: "Downloading onfido-pricing-2026.pdf");
F6 reaches it; ↑/↓ rows; Esc closes. Completion is announced once.

### 62 · Your bookmarks (exploratory; panel ⌥⌘B; star in the address ⌘D)

```
Panel (right)                                     Star bubble (overlay under ★)
┌ (S) Your bookmarks in Studio ──────────┐         ╭ ★ Bookmarked · saved to your Studio profile ╮
│  The same in all 3 Studio spaces.      │         │ Name   [Pricing · Persona               ]   │
│ [⌕ Search your bookmarks]              │         │ Folder [Research › Competitors        ▾]   │
│ ▸ Bookmarks bar                        │         │ [Remove]                 [More ▾]  [Done]  │
│ ▾ Research                             │         ╰─────────────────────────────────────────────╯
│   ▾ Competitors            Collections: Vendors · Reading   (filters, never folders)
│      ◧ Pricing · Persona   Kept in Halden onboarding redesign
│      ◧ Document verification · Onfido  │
│ Tidy up: 3 links don't open · 2 duplicates [Review] │
│ Trash                                  │
└────────────────────────────────────────┘
```

The word "Library" never appears. It is always "Your bookmarks". The star never shows on a Project surface. Kept
items carry the words "Kept in ‹Project›", never the star.

| State | Words / delta | Slot |
| --- | --- | --- |
| Library placement | Panel above. Folders are the Chrome tree. Collections are filters inside a folder. | panel |
| First bookmark | The bubble adds: "Bookmarks stay in your Studio profile. They aren't part of any Project." / Folder [Bookmarks bar ▾] / "Also search inside pages you bookmark? It stays on this Mac and is never shared with Projects. [Turn on] [Not now]" (shown once) | overlay |
| Save confirmed | The bubble as drawn. More ▾ → Add note · Add to Collection · Read later · Keep in Halden onboarding redesign | overlay |
| Already bookmarked | "★ Already bookmarked in Research › Competitors" / [Add to Collection] / "Save another copy to…" | overlay |
| Browse / empty | "You have no bookmarks in Studio yet. Press ⌘D on any page. Bookmarks are yours; they aren't part of any Project." | panel |
| Search | Each result ends with why it matched: "Matched your note" · "Matched folder Competitors" · "Matched the page text" (only with the opt-in on) | panel |
| Capture crossing | Row ⋯ → Keep in Halden onboarding redesign. A ghost of the row travels to the frame's Project button (none with reduced motion). Toast: "Kept in Halden onboarding redesign. The Project can see it now (with Answers on: "and its Threads"). Your bookmark stays here. [Undo]". Two records: the row stays, and a separate source appears in the Project. | panel + toast |
| Captured badge | Row meta: "Kept in Halden onboarding redesign" (text, no colour). One-way: no Project surface mentions bookmarks. | panel |
| Resurfacing (opt-in) | chrome-band, left, under the identity plate: `(S) From your bookmarks: "KYC vendor comparison", saved 3 weeks ago, same site as this page. [Open] [Keep in Halden onboarding redesign] [×]`. It is never inside a Project panel. | chrome-band |
| Hygiene | "Tidy up" line → list: "This link doesn't open any more: [Remove] · ignore = do nothing" | panel |
| Sidecar repair | Row meta: "Your note couldn't be saved. The bookmark works. [Try again]" | panel |
| Trash and deletion | Delete → toast "Moved to Trash for 30 days. [Undo]". Trash item ⋯ → "Delete bookmark and its note". | panel |
| Export | dialog `Export Studio's bookmarks` / "bookmarks.html — exact: folders, titles, links, order. Left out: notes, Collections, reading state." / "Archive file — exact: everything above." / [Cancel] [Export] | dialog |

Keys: ⌘D bookmarks or opens the bubble; Enter = Done; Esc = Done (the bookmark is kept; Remove is explicit).
⌥⌘B toggles the panel. In the tree, ←/→ collapse and expand (tree pattern). Type-ahead goes to the search field.

### 63 · Bangs (exploratory; overlay = 07's address dropdown; setting `search.engine`)

```
[ !w octopus                                                         ]
╭──────────────────────────────────────────────────────────────────────╮
│ W  Search Wikipedia for "octopus"                              ⏎     │ ← Route card (row 1)
│    Sends "octopus" to en.wikipedia.org · built-in · opens here, in Halden onboarding │
│    [Pin !w] [Turn off !w] [Search Google instead]  (shown when the card is highlighted)
│ ⌕  Search Google for "!w octopus"                                    │
╰──────────────────────────────────────────────────────────────────────╯
```

The card's second line is this view's scope line: the host that gets the words, where the bang came from
(built-in / pinned / yours in Studio), and the space it opens in. The bang picks the site; the space is the one you
typed in.

| State | Words |
| --- | --- |
| Typed bang | As drawn. Source word: "built-in", "pinned by you" or "your bang in Studio". |
| First use of a custom or unfamiliar route | Line 2 starts "First time: this sends your words to kagi.com." Shown once per route. |
| Unknown or ambiguous | Row 1: "No bang called !wz. Searching Google for "!wz octopus" instead." + inline `[Search with: Google ▾]` (`data-setting="search.engine"`). No near matches. |
| Literal escape `!!` | "Search Google for "!w octopus" · bang not used" |
| URL-shaped input | No card. The normal "Go to en.wikipedia.org/wiki/Octopus" row. |
| My Bangs shelf (type `!` alone) | Heading: "Your bangs in Studio · pinned first, then most recent". Rows: "!w Wikipedia · en.wikipedia.org", "!jira · halden.atlassian.net · yours", "!yt · off". Footer: [New bang…] [Search with: Google ▾]. Empty: "Pin a bang and it shows here. Your bangs are part of your profile, not any Project." |
| Create a custom route (dialog) | `New bang in Studio` / Shortcut [!jira] / Address [https://halden.atlassian.net/search?q=%s] / "Sends your words to halden.atlassian.net" / [Cancel] [Save]. Refusals name the rule: "The address must start with https://" · "Put %s exactly once" · "Remove the name and password from the address". |
| Broken saved route | "!jira doesn't work: halden.atlassian.net no longer answers this address. Searching Google meanwhile. [Fix !jira]" |
| `!as` composition | Line 2 adds "opens as ilinca@tessellate.studio" (the account, never the banned object word). An unknown name: "No account called "work" in Studio. [Choose…]". Gated: not in the prototype until RFC-0009. |
| Two-line explanation | After navigation, on demand only, in the frame's site-settings menu: "Address: built by !w" / "Space: Halden onboarding, where you typed it". Never a band. |

Keys: Enter accepts. ⌥Enter = search normally instead. Tab enters the highlighted row's actions (the same rule as
07's "Tab to change"). Esc closes. The card never takes focus from typing and never delays Enter. It is read in
order: service, host, query, source.

### 70 · Reader mode (page; the address's "Reader mode" button, palette "Read with Dunton", ⌃⌘R)

```
┌─ page ─────────────────────────────────────────────────────────────────────────┐
│ [← Return to original]  Reading en.wikipedia.org in Halden onboarding · Studio  [Aa] [Split] [⋯] │
│                          Closes when you leave the page. Nothing is kept unless you keep it.     │
│  Contents            │  Octopus                                                 │
│   Anatomy  ↗         │  Body text (serif, 19 px, 68 ch)…                        │
│   Behaviour ↗        │                                                          │
│  Rearranged by Dunton│  Infobox (pulled from the page) ↗ in the original         │
│   Infobox ↗ · Refs ↗ │  [12] citation → opens that note in place                │
└────────────────────────────────────────────────────────────────────────────────┘
```

Material Dunton moved or built (contents, infobox, reference list) sits under the words "Rearranged by Dunton" in
the sans UI face. Each item ends with ↗, which opens that spot in the original. No edge stripes. Source text stays
in the serif.

| State | Words / delta | Slot |
| --- | --- | --- |
| Not available | Palette or ⌃⌘R on an unsupported page: toast "Reader mode isn't available here: this is a sign-in page, so Dunton won't read it." (or "…this kind of page isn't supported" / "…Halden Bank IT turned it off"). No button in the address. | toast |
| Authorized and rendering | Header shows; the body is a grey text skeleton for ≤ 400 ms. ⋯ → "Read once, for this page only · recorded 15:12". | page |
| Rendered, reversible | As drawn. Esc or [← Return to original] restores the page at the same scroll spot. | page |
| Split Lens | Left is the original (`data-site`), right is the reader. Each half has one label: "Original · Halden onboarding (Studio)" / "Reader mode · Halden onboarding (Studio)". | page |
| Anchored | Focus on ↗ announces "Opens Anatomy in the original". HN threads: "↗ on news.ycombinator.com". | page |
| Navigated away | The reader closes with the page. Announced "Reader mode closed. Nothing was kept." No toast. | — |
| Captured | ⋯ → "Keep in Halden onboarding redesign" (or select text → "Keep selection in Halden onboarding redesign"). Toast: "Kept in Halden onboarding redesign: the article and its link. [Undo]". | page + toast |
| Extractor mismatch | Toast: "Reader mode couldn't read this page properly, so here is the original." No half render. | toast |
| Answers on only | ⋯ adds "Ask about this page" (`data-ai-feature="lens"`). Gone when off. | page |

Keys: focus enters the article title. Tab order: Return → Aa → Split → ⋯ → contents → article. j/k are not used.
Space/⇧Space page down/up. Esc returns. ⌃⌘R toggles. Reduced motion: no slide, just a swap.

## 3. Moments of need

Inventory rows (settings.js) this module owns, plus later rows I will request (§ 7). "Studio" = the window's Profile.

| Setting | Moment (view · state · doing) | In place | Pointer | Keys | Steps |
| --- | --- | --- | --- | --- | --- |
| `site.blocking` (primary) | 04 · Navigation · "this site doesn't work" | frame site-settings menu, row "Blocking on this site: On · for figma.com in Studio" | click "Site settings for figma.com" → click "Blocking on this site" | ⌃L, ⇧Tab, Enter, Enter | 2 |
| `site.permissions` (primary) | 04 · Permission prompt · "let it use the microphone" | the prompt | click "Allow microphone" | F6, Tab, Enter | 1 |
| `site.permissions` | 04 · after Don't allow · "I said no by mistake" | crossed-mic button in the address → menu "Microphone: Block ▾" | click "Microphone blocked on figma.com" → click "Allow" | ⌃L, ⇧Tab ×2, Enter, ↓, Enter | 2 |
| `search.engine` (primary) | 63 · Unknown bang · "I want DuckDuckGo" | the fallback row's "Search with: Google ▾" | click it → click "DuckDuckGo" | ↓ (to the row), Tab, Enter, ↓, Enter | 2 |
| `search.engine` | 63 · My Bangs shelf · first `!g` | shelf footer, same control | same | `!`, Tab ×2, Enter, ↓, Enter | 2 |
| *later* `ext.siteAccess` | 04/05 · Grammarly on the bank site · "it shouldn't read this site" | site-settings menu › Extensions: "Grammarly can read this site ▾" → "Only when I click it" | 2 clicks | ⌃L, ⇧Tab, Enter, ↓×3, →, ↓, Enter | 2 |
| *later* `lens.appearance` | 70 · Rendered · "the text is too small / too wide" | [Aa] popover: "Text size [A− A+] · Width [Narrow · Wide] · Theme [Page · Cream · Ink] · For Reader mode in Studio" | click Aa → click A+ | Tab ×2, Enter, Tab, Enter | 2 |
| *later* `history.keep` | 60 · Retention · "don't keep my history forever" | Clear history dialog "Keep history for [Forever ▾]" | 3 clicks | Tab to Clear history…, Enter, Tab ×4, Enter, ↓, Enter | 3 |
| *later* `downloads.folder` | 61 · Profile-scoped list · "save files somewhere else / ask me where" | the scope line's "Downloads ▾" | click it → "Ask each time" | Tab ×2, Enter, ↓, Enter | 2 |
| *later* `site.popups` | 04 · Pop-up · "let this site open pop-ups" | band "Always allow on figma.com" | 1 click | F6, Tab, Enter | 1 |
| *later* `bookmarks.search` | 62 · First bookmark · "search inside my bookmarks" | bubble "Turn on"; reversed in panel ⋯ "Search inside bookmarked pages" | 1 | Tab, Enter | 1 |

Every in-place control shows value and source in its words ("On · for figma.com in Studio", "Same as Studio"). It
carries `data-setting`, flips through `ctx.settings.set(…, { say })`, and gets the toast's Undo. The Settings
fallbacks are the rows' own.

## 4. Per frame

- **The scope line, rows and words never change between frames.** Only anchors move.
- **Tab strip (default):** the bubble drops from the downloads button at the toolbar's right. The prompt drops
  from the site-settings button at the address start. The panel docks right.
- **Vertical tabs:** same anchors (the address keeps its button). The panel docks **right**, never stacked on the
  tab sidebar. At 960 the page column is about 470 px with the panel open, so the panel narrows to 300 px and the
  scope line wraps to two lines.
- **One row:** the address is narrow. Overlays anchor to `ctx.shell.address.rect` but take min 420 px and grow
  rightward. The bubble anchors to the row's right end. The pop-up and crash bands sit under the single row.
- **Sidebar only:** the address lives in the sidebar. Overlays open to the **right** of the sidebar, top-aligned
  with their anchor, so they never cover tabs. The Reader mode header spans the page only.
- **960 × 700:** page column = page width − 2 × 24 px (16 px under 600). Rows drop the domain column under 560 px and
  put it under the title. The bubble's max height is 60 % with internal scroll. Dialogs are max 440 px wide.

## 5. Heft estimate (by hand; `measure.cjs` will replace these)

| View · surface | At rest | Busiest state | Budget (green) | Biggest cost |
| --- | --- | --- | --- | --- |
| 04 · frame/page | 0 (Navigation adds nothing) | Permission prompt overlay ≈ 9; crash band with "couldn't return" open ≈ 11 | overlay ≤ 20 | Words (prompt sentence) |
| 05 · page | ≈ 15 (4 extensions) | 8 extensions + 1 off + import group ≈ 25 (amber edge) | page ≤ 25 | Choices: 8 switch rows are one same-kind list (r ≈ .8) |
| 60 · page | ≈ 13 | Month 3 day, 30 rows in 7 runs, filter menu open ≈ 21; Clear dialog ≈ 16 | page ≤ 25 / dialog ≤ 22 | Territory (ink) and run headings (Words) |
| 61 · page / bubble | ≈ 10 / ≈ 8 | 8 mixed rows (in progress, failed, dangerous, Run) ≈ 21 / bubble with 4 ≈ 13 | page ≤ 25 / overlay ≤ 20 | Controls: state rows need visible Retry, Cancel, Delete |
| 62 · panel / bubble | ≈ 16 / ≈ 11 | search with match reasons + Tidy up ≈ 21 / first-bookmark bubble ≈ 17 | panel ≤ 22 / overlay ≤ 20 | Words (match reasons, first-time lines) |
| 63 · overlay | ≈ 12 (07's dropdown + card) | unknown bang with engine menu open ≈ 17 | overlay ≤ 20 | Words (card line 2) |
| 70 · page | ≈ 11 (header + contents) | split with ⋯ open ≈ 18; window with split ≈ 26 | page ≤ 25 / window ≤ 32 | Controls in the header; the contents list (Choices) |

The run headings keep Choices low in 60 and 61, because each run is its own short list (≤ 5–6 rows). That is a
real grouping (where and when), not shelving. The scope line costs about 14 words on each surface. That is the price
of the mechanism, and I accept it.

## 6. Risks

1. **The scope line becomes boilerplate.** After a week people may stop reading it. Cut first: the second sentence
   ("Personal and Halden (client) keep their own") moves into the Profile-word menu. "Shared by its 3 spaces" stays.
2. **Run headings on heavily mixed history.** If spaces alternate every row, headings approach one per row, which
   is a badge by another name. Cut first: merge runs shorter than 2 rows into the run above with a muted
   "· General" after the time. If that still reads as noise, attribution moves to the filter only.
3. **"Keep" read as "don't delete" by the Chrome newcomer.** The receipt explains it, and Minimal hides it. The
   fallback verb is "Add to Project". "Add" is not used now because 62 needs "Add to Collection" on the
   Profile side.
4. **The Profile word opens another window.** The Arc user expects an in-place switch. The menu item says "(opens a
   Personal window)", and that is the only honest design. A reviewer may still flag one wrong expectation.
5. **05 sits on the amber edge with 8 extensions.** Cut first: the summary words on rows whose access is "every
   site", leaving only exceptions ("only 3 sites", "turned off").
6. **Reading-view measurement.** I tag the article body `data-site="lens"` because it is the site's text, not our
   copy. The integrator must confirm this is honest and not an exemption. If refused, 70 rest is ≈ 30.
7. **⌃⌘R is a new chord.** Check it against macOS and Safari before freezing. If it clashes, drop it; the address
   button and the palette remain.
8. **62 and 63 are pre-charter.** They are built for the panel only and stay out of the default tour.

## 7. Requests to file in `core/REQUESTS.md` once the API freezes

- **Data (`DN`):**
  - `history` for a week in Studio: attributed and unattributed rows, 2 Glance rows, 1 kept row, Month 3 load.
  - `extensions` per Profile: plain summaries, site access, one turned off by Dunton, an import set, Dunton's own
    components.
  - `bookmarks`: Research › Competitors, notes, Collections, one kept, 3 dead links, 2 duplicates.
  - `bangs`: built-in subset, one pinned, custom `!jira`, one broken.
  - `lensArticle`: a Wikipedia Octopus article and an HN thread.
  - One Project with a space on a second Profile (for example `halden-sso` → `halden`).
- **Frame:**
  - A downloads button.
  - A bookmark star in the address.
  - A "Reader mode" button in the address when supported.
  - Pop-up-blocked and blocked-permission buttons in the address.
  - A site-settings menu section "Extensions on this site", and pinned extension icons at the address end.
- **Settings rows:** `site.popups` (or `site.permissions` widened per permission), `ext.siteAccess`,
  `lens.appearance`, `history.keep`, `downloads.folder`, `bookmarks.search`.
