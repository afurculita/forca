# Place prototype: what is still missing

Date: 2026-11-04. The prototype is `index.html` + `onboarding.js` in this folder.

Sources:
- `docs/decisions/LOG.md`. Cited as "LOG 11-04 **title**".
- The canvas frames, cited by frame name, with the canvas row in brackets.
- ADR amendments, cited as "ADR-00NN item N".
- The syntheses in `.work/shape-presets/*-synthesis.md`.
- The sitemap pages 00, 08, 12, 31, 70, the charter `docs/features/browser-shape/README.md` and its `open-questions.md` ("OQ n").

How the prototype was checked: I searched `index.html` and `onboarding.js` for each item's on-screen words. "Toast" means the control exists, but clicking it only shows a toast. "Absent" means the words never appear.

Priority:
- **must** — a decided item that the main story needs.
- **should** — a decided or drawn state that makes the story complete.
- **could** — a drawn alternative, a leaning that was never decided, or a far edge case.

Quoted words come from the source. When a frame uses a word that was later banned (Thread, Sweep, Connectors, Workshop, tools), the row gives the corrected words. Those rows say "(words updated)".

---

## 1. Missing

### 1A. Profiles

| # | Item | Source | What the person sees and does (exact words) | States to show | Where it goes | Pri |
|---|---|---|---|---|---|---|
| P1 | More than one Profile: switch between them | ADR-0034 item 14 ("Profiles isolate; spaces organize"); ADR-0025 amendment ("never shows another Profile's items"); SavePreset ("Available in the Work Profile"); BankingProfile | The space label always reads `<space> · <Profile>`. The person switches to **Work** and sees only Work's spaces, Library and kits. Library's footer still says "Only this Profile." | Personal (the current one); Work, which holds Harbor Co. and the kit "Client work"; Banking, which holds Bank. Library in Work shows no Personal items. | The space-label menu: a "Profiles" group under "Spaces" (not drawn; placement is an assumption). The label's Profile half changes. | must |
| P2 | Create a Profile at the sign-in moment | CreateProfile [row 3]; sitemap 12 | On `mail.northwind.example/signin` ("Sign in to Northwind Mail"), a card: "A new Profile for this account". "It starts empty. No cookies, passwords, extensions, permissions or network settings come from other Profiles." Fields: **Name**, **Group (optional)**. Line: "Answers off · Change". "Its spaces start plain. Make any one a Project later." Buttons: **Cancel**, **Create Profile**. | Offered at sign-in; **Continue in current space** (the default, one action; it names the space and Profile); **Choose existing** (lists Profiles with groups and their General spaces); Create; "Answers off · Change" opens the Answers choice; Created (you land in the new Profile's General space); Cancelled (nothing changes). | A new tab, "Sign in — Northwind Mail", or a guide step that opens that page. | should |
| P3 | Answers asked again for each new Profile | onboarding.js ("Only for the Personal Profile; another Profile asks for itself"); sitemap 12 ("never copies another Profile's AI values") | Creating Work shows "Answers off · Change". Change opens the same three choices as onboarding, titled for Work. | Off (the default); changed to "On this Mac". | Inside the P2 card. | should |
| P4 | A new Profile starts with plain spaces | sitemap 12 "Created"; ADR-0034 item 22 | After Create, the label reads "General · Work". Nothing is kept. No Project rows. | One state. | After P2. | should |
| P5 | Profile groups | CreateProfile "Group (optional)"; sitemap 12 "Choose existing" | The Profile list is grouped (for example "Clients": Work). | Grouped list; a Profile with no group. | The P1 list. | could |

### 1B. Spaces and Projects

| # | Item | Source | What the person sees and does (exact words) | States to show | Where it goes | Pri |
|---|---|---|---|---|---|---|
| S1 | A plain space at rest (General) | Main [row 1]; sitemap 08 "Frame at rest, plain space"; ADR-0034 item 19 | Label "General · Personal". Tabs, the address bar, the label, and the safety indicators. Nothing else. No Project page, no Ask, no Instructions. | At rest; the space-label menu opened. | A second space. Today every tab is in the Project "Lighthouse lenses". | must |
| S2 | Space list and switching | SpaceMenu [row 1] | The space-label menu shows "Spaces" with "General · 4 tabs" and "Banking · 1 tab" (Bank moves to its own Profile, see B1), then **New space ⌃⇧N** and **Rename this space…**. Picking a space swaps the tabs and the label. | The current space is ticked. Other spaces: General, Thesis (a Project), Thesis › Sources (a sub-space), Lens drawings (a second space of Lighthouse lenses). | The space-label menu (today it has only Set up / Project page / Library). | must |
| S3 | "Make this a Project…" on the label menu | SpaceMenu; ADR-0034 item 14; place-synthesis §1 ("must be reachable without a right-click") | In a plain space the menu's first row is **Make this a Project…** with "Give this work its own memory". Then **Set up this space…** with "Kits: Browse · Research · Build · Banking · yours". | Shown only in a plain space. In a Project space the menu shows **Project page** instead. | The space-label menu. | must |
| S4 | The one-step "Make this space a Project" sheet | MakeProject [row 1] | Title "Make this space a Project". "A Project gives one goal its own memory. What you find, note and decide is kept and searchable. Everything in it, Answers too if you turn them on, works from that memory and nothing else." "It starts with this space’s 4 tabs and is kept as a folder on this Mac. Other spaces stay plain." Tab chips: Fresnel lens · Cordouan lighthouse · Optics of lighthouse lenses · Inbox. **Project name** field; "Kept as a folder on this Mac. Nothing is uploaded." Buttons **Cancel**, **Make Project**. | Empty name; name typed ("Lighthouse lenses"); Cancel. Also the open privacy line "nothing from these pages is kept until you keep it" (OQ 5, see C14). | A sheet over the page. | must |
| S5 | The receipt after Make Project | ProjectSpace [row 1] | Label becomes "Lighthouse lenses · Personal". A bar: "This space is now the Project “Lighthouse lenses”. Its page opens with ⌘J." **Undo**. | Receipt; Undo (back to a plain space, label back to General). | A toast bar. | must |
| S6 | ⌘J opens the Project page | ProjectSpace | ⌘J opens the Project page of the current space. In a plain space it does nothing. | — | Keyboard. | could |
| S7 | Make this a Project inside General | place-synthesis §3 step 2 (a leaning) | "If the space is General, the step makes a new Project space instead." General stays plain and the chosen tabs move. | — | A variant of S4. | could |
| S8 | New space sheet | NewSpace [row 6]; ADR-0034 item 17 | "New space". "A space keeps its own tabs and its own setup." Fields **Name**, **Inside**. "Set it up": **Same as Thesis** / **Copy from a space** / **A kit**. "Follows Thesis as it changes: Knowledge, Instructions, Files (words updated: drop Tasks, Thread, Sweep unless Tasks stays, C4)." "Change any one later; that one stops following." "Copy from a space · Lighthouse lenses ▾ — a one-time copy of its setup; its pages and notes stay where they are." "A kit · Browse, Research, Build, Banking, Client work ▾". **Cancel**, **Create space**. | Each of the three choices picked; Inside set to none (then "Same as" is hidden). | From S2 "New space ⌃⇧N". | should |
| S9 | Sub-space follows its parent | SubSpace [row 6]; ADR-0034 item 17; sitemap 08 | Label "Thesis › Sources · Personal". "Set up Sources". "A space inside Thesis." **Same as Thesis**: "Follow its setup as it changes. Change one here and only that one stops following." Rows: Knowledge "Shared with Thesis: one memory for both spaces." · Same as Thesis; Files · Same as Thesis; Lock when away · Same as Thesis; one changed row "This space only" (sitemap 08 says "Set here", C18). "1 change here." **Follow Thesis again**. | All following; one row changed; after "Follow Thesis again". | The setup panel, when the space is Sources. | should |
| S10 | Stop remembering in this space | MemoryOff [row 6]; remember-synthesis §2f | "Stop remembering in this space?" "Nothing is deleted. Lighthouse lenses keeps its Knowledge in its folder on this Mac: 14 pages, 6 notes, 3 decisions. Its other space, “Lens drawings”, still remembers." "Files and your questions leave this space, and any access you gave a Run here ends. Undo brings the link back, but not ended access. Archive or delete the work from its own page." (words updated: drop Tasks, Thread, Sweep). **Keep it on**, **Stop remembering**. | Asked; done, with a receipt and Undo; the label goes back to plain. | The space-label menu row "Stop remembering here…" (remember-synthesis). Also turning Knowledge off in Set up (sitemap 08). | should |
| S11 | Archive and Delete a Project | remember-synthesis §2f ("Archive and Delete on the Project page only"); MemoryOff ("Archive or delete the work from its own page") | At the foot of the Project page: **Archive this Project…**, **Delete this Project…**. Delete has its own confirm and offers export first. | Archive confirm; Delete confirm. | The Project page foot. | could |
| S12 | Rename this space | SpaceMenu | **Rename this space…** turns the label into a text field in place. | Editing; saved. | The space-label menu. | could |
| S13 | A Project that spans two spaces | MemoryOff ("Its other space, “Lens drawings”, still remembers"); remember-synthesis §1 | The Project page shows "Spaces: Lighthouse lenses · Lens drawings". | — | The Project page header. | could |
| S14 | Re-entry: the first return | LearnReturn [row 5] | Address bar "Search this Project or type an address". "Back after 3 days. You closed every tab; nothing was lost." **Reopen where I left off**, **Start fresh**. "Where you left off": Optics of lighthouse lenses (PDF) · page 12; Fresnel lens — how lighthouses reach the horizon; Cordouan lighthouse — Wikipedia. "Kept": 4 pages; 1 note · “Compare ring counts across the lens orders”; 1 question · Why rings of prisms? (words updated from "1 Thread"). "Changed since you left": Cordouan lighthouse — Wikipedia was edited. | Return with no tabs; after Reopen; after Start fresh. | A new guide step. The Project space with all tabs closed. | should |

### 1C. Home and the new tab

| # | Item | Source | What the person sees and does (exact words) | States to show | Where it goes | Pri |
|---|---|---|---|---|---|---|
| H1 | A real New tab page | CardA–D background; sitemap 03/00 | "New tab". A large field "Search or type an address". Shortcuts: Inbox · Calendar · News · Maps. | Empty; typing (the same suggestions as the address bar). | Browser menu › New tab and ⌘T (today a toast). | must |
| H2 | The one quiet line on Home | Discovery [row 3]; place-synthesis §2.4 (a leaning) | "Working toward something? Make this space a Project and give it a memory you can search." **Make this a Project…**, **Not now**. | Shown only in a plain space with 4+ tabs, after the New View offer ends, at most 3 times per Profile. Not now is final. Make… opens S4. | The New tab page (H1) in General. | should (see C9) |
| H3 | The New View line in the first session | sitemap 00 ("a quiet line on Home during the first three new tabs"); sitemap 03 | A quiet line on Home that asks what ⌘T should open. | Shown during the first 3 new tabs; answered. | H1. | could |

### 1D. Set up this space and kits

| # | Item | Source | What the person sees and does (exact words) | States to show | Where it goes | Pri |
|---|---|---|---|---|---|---|
| K1 | "+ Add to this space" as a search with suggestions | ADR-0034 item 18; sitemap 08; SetupDock [row 8] | A field "Add… type a need, like “to-dos”". "Suggested for this work": **Tasks** "You wrote 2 to-dos" · "What is done and what is next." · "↵ Add". "Everything else": Code Environments, Development Sessions (Build items). In a plain space Knowledge is in the list, and adding it makes the space a Project (ADR-0034 item 14). | Empty with 2 suggestions; typed "to-dos" → Tasks; typed "GitHub" → a line pointing to Project page › Connections (the GitHub answer is an assumption); added → a receipt. | Replaces today's Add menu, which wrongly lists Skills, Connections, Runs (see C2). | must |
| K2 | The folded Security row opens | ADR-0034 item 18; SpaceTools, SetupDock "Security" | The "Security · standard" row opens in place: **Its own Profile** "Separate logins, cookies, passwords and extensions." · **Only these sites** "Links to other sites open in General." · **No answers here** "Nothing in this space asks a model." · **Lock when away** "Touch ID to reopen after 5 idle minutes." | Standard (all off); Banking (strict, all on); one switched on by hand. "Its own Profile" opens B1. | The setup panel (today a toast). | should |
| K3 | "AI in this space" row, stricter only | ADR-0034 item 15 and item 3; sitemap 08 "Project AI row" and "Project row locked by the Profile" | The row reads "Profile: on · This Project: off". When the Profile has Answers off, the row is off and says "The Profile sets the limit." | Profile on, space inherits; Profile on, space off; Profile off (locked). | The K2 Security group, or its own row in the setup panel. | should |
| K4 | Kit picker with a picture of the window | ADR-0034 item 18; SetupKits [row 8 D] | "How should this space work?" "Pick by what you will see. Only this space changes." Four cards, each with a small window picture: **Browse** "A plain browser. Nothing is kept." · **Research** · **Build** · **Banking** "Its own Profile. Locked. No answers." "What you will see with Research" gives three lines (words updated: "A folder on the space label. What you keep, note and decide is searchable from the address bar." · "Ask this space in the address bar answers only from what you kept." · "Files wait in the space menu, not on the screen."). Also **Client work · your kit**, **Fine-tune each part**, **Use Research**. | Each kit selected with its three lines; your kit shown. | The current kit sheet has text cards but no pictures, no own kits and no "Fine-tune". | should |
| K5 | Your own kits appear in the picker | ADR-0034 item 16; SetupKits "Client work · your kit"; Settings "Your kits" | After "Save as a kit…", the kit (for example "Museum talk") shows in the kit picker and under "New space › A kit". | Saved; picked for a new space. | Kit sheet; S8. Today the save only shows a toast. | should |
| K6 | Save as a kit, with a template | SavePreset [row 7]; ADR-0034 item 16 | "Save as a kit". "Set up new spaces like Harbor Co. in one click." **Kit name**. "Includes": Knowledge · Files · Lock when away (words updated). "Also start with (a template)": **A “Brief” note** "Its headings, not its text." · **3 starting tasks** "Kickoff call · Collect logins · Agree scope". "Saved pages and notes" "Never copied: they belong to Harbor Co." "Available in the Work Profile. Edit or delete it in Settings › Shape." **Cancel**, **Save kit**. Also "Suggested Skills" (ADR-0034 item 16; still open, OQ 9). | Template ticks on and off. | Extends today's Save sheet (name + one line). | should |
| K7 | Banking kit turns into its own Profile | BankingProfile [row 7]; ADR-0034 item 16; sitemap 08 "Banking" | See B1. Picking Banking in the kit picker says it opens in its own Profile, and why. | — | The kit sheet → B1. | must |
| K8 | Copy another space's setup, once | ADR-0034 item 17; NewSpace | "Copy from a space · Lighthouse lenses ▾ — a one-time copy of its setup; its pages and notes stay where they are." | Copied; afterwards the two spaces are independent. | S8. | should |
| K9 | Live status in the panel for every item | ADR-0034 item 18 ("Knowledge: 14 pages, 6 notes") | Already done for Knowledge and Files. Add the same for Tasks ("2 open") once Tasks is added. | — | The setup panel. | could |
| K10 | Suggested Skills line under Research | sitemap 08 "Setup panel, Research" ("a line naming suggested Skills") | One line, for example "Suggested Skill: Compare sources" (the content is open, OQ 9). | — | The setup panel. | could |
| K11 | A Profile's default for new spaces | Settings [row 3] "New spaces start with" | "New spaces start with" · "A kit. Set up any space from its label." · **Browse** ▾. | Browse; Research. | Settings (G1). | could (see C21) |

### 1E. Project page and its parts

| # | Item | Source | What the person sees and does (exact words) | States to show | Where it goes | Pri |
|---|---|---|---|---|---|---|
| J1 | Edit Instructions, and the empty state | ADR-0035 item 6; ProjectPage [row 7] "Edit" | **Edit** beside "Instructions · followed in every answer and Run" opens a plain editor, one rule per line. When there are none: **Add instructions** stays visible. | Editing; saved; empty with "Add instructions". | The Project page. | should |
| J2 | Proposals from a source | ADR-0035 item 8; ProjectPage | "Proposed from “Brief” note: Keep it under 30 minutes · **Adopt** · **Dismiss**". Variants: from an imported `CLAUDE.md`, from a kit. | A model proposal (built); a note proposal; a file-import proposal. | The Project page Instructions section. | could |
| J3 | Kept rows open the source | power-synthesis ("Knowledge works with Answers off… reopening sources"); ProjectPage | Clicking "Cordouan lighthouse — Wikipedia · kept 3 days ago" opens the page. A note opens the note. | — | The Project page (rows are static today). | should |
| J4 | Keep a page, a note, a decision | ADR-0025 amendment ("a quiet link appears after the first keep"); remember-synthesis §1 ("Knowledge holds only what the person kept") | A Keep action on a page, and "New note" / "Decision". Receipt: "Kept in Lighthouse lenses." The first keep in a Profile also shows a quiet "Library" link. | The first keep (with the link); later keeps; Undo. | Not drawn in this thread (C25). Suggest the site/lock menu or ⌘K "Keep this page". | must |
| J5 | Knowledge search inside the Project | ProjectPage "Search all 14 pages, 6 notes, 3 decisions"; ADR-0025 amendment ("Knowledge understands one Project") | The link searches this Project only. | Results; none. | Today it opens Library (C17). | should |
| J6 | "Questions you asked" opens a list | ProjectParts "Threads · 1 · answers from this memory"; HelpAsk "Your earlier question" | A list: "Which lighthouses still use their first lens?" · Asked 2 days ago; "Why rings of prisms?". Each opens its answer with sources. | List; one answer open. | The Project page row (static today). | should |
| J7 | Files opens the folder list | ProjectPage "Files · 3 in the folder · Open" | Three files with Open (in any app on this Mac). | — | The Project page row (static or toast today). | could |
| J8 | Skill: edit the steps | PartsSkills "Edit the steps" | The steps as lines: "Open each lens-order page you kept" / "Read the focal length and size" / "Make a table, citing each page". "Reads kept pages only · needs no Connection". Save. | Editing; saved, which makes a new version (ADR-0036 item 16). | The Skills panel (toast today). | should |
| J9 | Teach a Skill: recording | ADR-0036 item 12; PartsSkills | **Teach a Skill** starts recording "on that gesture, shows that it is recording, and stops when the person stops it". A band: "Teaching “Check a museum’s opening hours” · Stop". After Stop: an untested draft "Draft · not tried yet · 4 steps". | Recording; stopped; draft. | The Skills panel and a band across the page (toast today). | should |
| J10 | Save as a Skill from a receipt | ADR-0036 item 11 and 14 | "The specific values in the Run become inputs." A sheet lists inputs (for example "Lens orders: 1–6"). **Try on this tab** runs it once. Save → "Draft · not tried yet". | Inputs; trying; saved as a draft. | The Runs receipt (toast today). | should |
| J11 | "See the 4 pages" for the journal offer | PartsSkills; ADR-0036 item 13 | The 4 journal entries where you copied a citation. "From your Browsing journal. Nothing is recorded until you start teaching." | List; Teach it → J9. | Skills panel (toast today). | could |
| J12 | Add a Connection | ADR-0036 items 1, 4; PartsConnections "Add a Connection" | Two ways: "Through your sign-in": pick a site you are signed in to (the person picks the site first; a Run can never propose one). "Through a key": paste an API key or add an MCP server. | Pick a site; the site added, "read only"; add a key. | The Connections panel (toast today). | should |
| J13 | A Connection's detail and removal | ADR-0036 item 6 | "Remove from this Project" leaves the Profile's sign-in in place. | — | Connections panel. | could |
| J14 | Imported SKILL.md arrives as a draft | ADR-0036 item 15 | "Imported · untested draft · no access of its own". | — | Skills panel. | could |
| J15 | "Make a helper" offer | ADR-0014 amendment ("“Make a helper” and “Make a tracker” are offered after a useful Run") | A second offer on a suitable receipt. | — | A Runs receipt. | could |

### 1F. Runs and permissions

| # | Item | Source | What the person sees and does (exact words) | States to show | Where it goes | Pri |
|---|---|---|---|---|---|---|
| R1 | Starting a Run: what it reads, and Ask or Full access | ADR-0035 item 4 ("Permissions are chosen per Run: Ask or Full access", ADR-0033); prototype toast "Starts a Run. It shows what it will read first, then asks you." | Before a Run starts, a card: what it will read ("6 pages you kept in this Project"), which Skill and Connection it uses, and a choice **Ask** / **Full access**. **Start**. | Ask; Full access (the Full access indicator shows on the frame, ADR-0034 item 11); cancelled. | Run it / Run again / Refresh (all toasts today). | must |
| R2 | The Run's working tab and the Run bar | power-synthesis ("Runs get a working tab"); LOG 11-04 **The Run colour is a person's setting**; one prototype `core/frame.js` (Run bar with "End access") | A Run works in its own tab under a coloured Run bar with **End access**. "Find who made the Cordouan lens · Step 2 of 3 · Reading kept page 4 of 6". | Running; ended. | A new tab opened from the Runs "Now" card. | should |
| R3 | Take over and Continue | power-synthesis (3 of 3); `features/browser-agent-runs/architecture.md` "Take over" | Clicking in the working tab, or **Take over**, pauses the Run. **Continue** checks what changed, then goes on. | Paused; continued. | R2. | should |
| R4 | A Run that needs you | power-synthesis ("waits and opens the exact tab (sign in, confirm)") | "This Run needs you: sign in to Museum archive." It opens the tab. The Run never sees what you typed. | Waiting; resumed. | R2 and the Runs card. | should |
| R5 | Run colour | LOG 11-04 **The Run colour is a person's setting** | Right-click the Run bar › "Run colour…" › **Lavender**, **Sand**, **Sage**, **Slate**. Also Settings › Appearance › Run colour. | Each colour. | R2; G1. | should |
| R6 | Lending a signed-in site to one Run | ADR-0036 item 3; PartsConnections "Lent to one Run at a time, then taken back"; sitemap 51 | When a Run uses "Auction listings", it asks: "Lend your signed-in tab on lots.auction-house.example to this Run? Read only." After the Run: "Taken back." | Asked; lent; taken back. Each Run asks again. | R1 and R2. | should |
| R7 | Exact-rows preview on this Mac | ADR-0036 item 7; power-synthesis guard 3; PartsConnections "Shows you the exact rows on this Mac before anything is kept" | Before page text from a sensitive site reaches a model: "These rows would be sent. Built on this Mac." Each row has a remove ×. **Send these rows**, **Don’t send**. | All rows; 2 removed; Don't send. | A sheet during a Run on the Banking page (B2) or the Museum archive. | must |
| R8 | Ask page by page, even in Full access | ADR-0036 item 9 | On a sensitive site, the Run asks "Read this page?" before each page, even with Full access. | Asked on page 1 and page 2. | R2 on a Banking page. | should |
| R9 | Local model only in Banking | ADR-0036 item 8 | "In Banking only the model on this Mac is used." If none is set up: "This Run can't read the page: no model on this Mac is set up." | With a local model; without one. | R1 in a Banking space; Arrange already says the line. | should |
| R10 | A Scheduled Run needs Agent Runs on | Settings [row 3] "Agent Runs — AI works on its own · Turned on here only, never from a menu or a page"; ProjectPage "Scheduled · Needs Agent Runs, in Settings"; ADR-0034 items 2, 8 | With Agent Runs off: the "Watch auctions" card and Make's "Every Monday morning" say "Needs Agent Runs, in Settings". | Agent Runs off (the default); on. | Runs panel; Make; G1. | should (see C15) |
| R11 | The Skill version a Run used | ADR-0036 item 16 | The receipt line "Used · Skill “Compare lens orders” (version of 28 Oct)". | — | Runs receipt. | could |
| R12 | A card for something that is off, reached on purpose | ADR-0034 item 21; sitemap 08 "Off item reached on purpose" | When ⌘K "schedule" is typed with Agent Runs off: a card says "Scheduled Runs are off. Turn on Agent Runs in Settings." **Open Settings**. Never shown unasked. | — | ⌘K (X1). | should |
| R13 | A receipt for a refused request | sitemap 08 "Refused request receipt" | "An outside agent asked for a model while Answers was off · <caller> · 10:42". | — | Settings › Answers history. | could |

### 1G. Library and Downloads

| # | Item | Source | What the person sees and does (exact words) | States to show | Where it goes | Pri |
|---|---|---|---|---|---|---|
| L1 | Downloads page | ADR-0025 amendment ("The Downloads page stays"); LOG 11-04 **Library** | A plain page listing downloads. It opens with the Library search carried over ("Search Downloads for “lens”"). Each download has **Keep in this space** / **Attach**. Kept ones then join Library. | Filtered by "lens"; one kept (it now shows in Library › Files). | Browser menu › Downloads, and the Library line (toasts today). | should |
| L2 | History page | ADR-0025 amendment ("History and the Glance archive keep their own pages") | A plain History page for this Profile. | — | Browser menu › History (toast). | could |
| L3 | Bookmarks opens Library filtered | ADR-0025 amendment (bookmarks live in Library) | Browser menu › Bookmarks opens Library with the "Your bookmarks · in no space" group. | — | Browser menu (toast). | could |
| L4 | "Open in Thesis": open where it lives | LibraryWide "Open in Thesis"; everything-synthesis ("open in the right space with the right sign-in") | It opens the item in the Thesis space; the label changes to Thesis. | — | Library selection card (toast today). Needs S2. | should |
| L5 | "Open in a Glance" from Library | LibraryWide | The item opens on top of the page. | — | Library selection card (absent). | should |
| L6 | Drag into the page | Library [row 9] ("Lens-maker’s workshop — submit a drawing" · "Drop a PDF here to upload") | Drag a Library file onto the page's drop zone to attach it. | Dragging; dropped. | A 6th tab with the upload page (toast today). | could |
| L7 | Skills and Made items behind a filter; Instructions in search | ADR-0025 amendment | A "Skills" chip. Searching "UK spelling" shows the Instruction; Edit opens that Project's Knowledge. | — | Library chips and results. | should |
| L8 | The quiet Library link after the first keep | ADR-0025 amendment | After the first keep, a quiet link "Library" appears (placement not drawn). | Before; after the first keep. | J4. | should |
| L9 | Library in another Profile | ADR-0025 amendment ("never shows another Profile's items, counts or thumbnails") | In Work, Library lists only Work's items; Banking items never in previews or suggestions. | — | P1. | should |

### 1H. Settings

| # | Item | Source | What the person sees and does (exact words) | States to show | Where it goes | Pri |
|---|---|---|---|---|---|---|
| G1 | A real Settings page | Settings [row 3] (`dunton://settings/shape`); sitemap 08 "Profile settings"; LOG (Settings › Answers, › Pages, › Appearance) | Sections from the frame: General · Appearance · Shape · Sites · Links and search · Browsing · Glance, plus Answers and Pages, which the LOG names (C10). Header: "What Dunton brings to the Personal Profile. Other Profiles keep their own." | Each section below. | Browser menu › Settings ⌘, (toast today). A new tab. | must |
| G2 | Settings › Answers | Settings "Answers — AI replies when you ask · Questions about a page or a Project. Nothing runs while it is off."; ADR-0035 item 4 (Models live here); charter Answers table | The master switch with its rows collapsed. Models: "On this Mac" / "a provider I add" (the onboarding choices). The rows avoid banned words (C6). | Off; on with rows collapsed; rows expanded; a mixed state. | G1. | must |
| G3 | Settings › Agent Runs | Settings "Agent Runs — AI works on its own · Turned on here only, never from a menu or a page."; sitemap 08 "Agent Runs expanded — its four rows, all off, each with one sentence" | A master switch, off. Expanded: four rows, all off, each with one sentence (Browser agent Runs, Scheduled Runs, outside agents, plus the Steward row, whose on-screen name is open, OQ 10). | Off; expanded. | G1. | must |
| G4 | Settings › Pages: helpers for all sites | HelpSite "All sites: Settings › Pages"; charter "Helpers" | Reading view "Everywhere" (Offer it / Always / Never; look: A− A+, Paper / White / Dark, Narrow / Wide). Glance: hold a link to open it on top (on/off). A list of sites with their own choices ("lighthouse-heritage.org · Not offered · 4 Nov") and kept arrangements ("planning.example · Arrangement saved · Forget"). | Default; one site override; off everywhere. | G1. | should |
| G5 | Settings › Appearance › Run colour | LOG 11-04 **The Run colour is a person's setting** | Run colour: Lavender · Sand · Sage · Slate. | — | G1. | should |
| G6 | Settings › Shape: kits | Settings "New spaces start with", "Your kits · Client work · Edit", "New kit… · Start from a space you like, or from scratch. · New"; SavePreset ("Edit or delete it in Settings › Shape") | Your kits listed with Edit; New kit…; a new-spaces default (K11). Kit line updated: "Client work · Knowledge, Files, Tasks · lock when away · starts with a Brief note" (drop "Thread"). | List; edit a kit. | G1. | should |
| G7 | Learned pins | ADR-0034 item 20; Settings "Toolbar pins" (words updated); charter "Learned pins" | Two slots right of the address bar. A pin carries a "pinned by use" mark. Its menu: "Pinned because you used Reading view on 6 of the last 14 days" · **Unpin** · **Pin for good** · **Forget learned choices**. Settings has the learning switch; off deletes the counts. | Empty slots (nothing drawn); one pin; the pin menu; learning off. | The frame toolbar and G1. | should |
| G8 | Projects in this Profile: Allowed / Never | Settings "Projects in this Profile · Never hides “Make this a Project…”. Existing Projects stay on disk. · Allowed"; place-synthesis §2.3 (a leaning) | One row. Never hides "Make this a Project…" everywhere in the Profile. | Allowed; Never. | G1. | could (see C20) |
| G9 | Profile switches: Library, Bangs, Attention controls | charter "Profile — set in Settings"; sitemap 08 | Three rows with "What off removes". | — | G1. | could |
| G10 | Layout default and per-space or per-Profile override | LOG 11-04 **All four layouts stay** ("a space or Profile can override it"); sitemap 00 "Frame offered" | Layout: "Every space" default; "This space uses its own layout" / "This Profile". | Default; a space override. | Browser menu › Layout gains a scope line, or G1 › Appearance. Placement not drawn. | should |

### 1I. Helpers (Reading view, Glance, Splits, Ask)

| # | Item | Source | What the person sees and does (exact words) | States to show | Where it goes | Pri |
|---|---|---|---|---|---|---|
| A1 | Layout switcher in the Reading view bar | ADR-0016 amendment ("The person can switch layout from the Reading view bar"); ReadProduct "Product ▾", ReadThread "Discussion ▾", ReadArranged "Arranged ▾" | The "Article ▾" menu lists Article · Discussion · Product · Arrange this page; picking one redraws the page. | Each layout. | The Reading view bar (toast today). | should |
| A2 | Reading view not available | sitemap 70 "Not available" ("the route is unsupported, sensitive, or blocked… Say which, and offer nothing further") | On the Northwind Bank page the book icon is absent; the lock menu says "Reading view: not offered on sensitive sites". | — | The B2 tab. | could |
| A3 | A kept arrangement used on the next visit | ADR-0016 amendment; ReadArranged "Use it next time" | Later visits open "Arranged by Dunton · saved on this Mac" without the Run. "Forget this arrangement" sits in the lock menu. | Saved and reused; forgotten. | The planning tab and the lock menu. | should |
| A4 | Open in split view from a link's menu | charter Helpers ("Splits · Always available from a link's menu") | The right-click menu gains "Open in split view"; two pages side by side. | Split; closed. | The link context menu (absent). | should |
| A5 | Glance: open on top, then promote or split | sitemap 31 "Promoted / split" | "Open as a tab" exists. Add "Open in split view" in the Glance header. | — | Glance header. | could |
| A6 | Select text → Ask about this | Walkthrough [row 4] steps 2–3 | Selecting text shows a small bar: **Copy** · **Ask about this** · **Search for this**. Ask opens the side panel "About this page · not kept" in a plain space, or "kept in the Project" in a Project ("Filed in Lighthouse lenses, with this page as its source."). With Answers off, the bar shows no Ask. | Answers on, plain space; Answers on, Project; Answers off. | The article page. | should |
| A7 | Reading view as a split beside the source | sitemap 70 "Split Lens" | Source and Reading view side by side. | — | Reading view bar. | could |
| A8 | Glance turned off for the whole Profile | HelpGlance ("Holding a link won’t open it on top any more, anywhere in this Profile."); charter ("Profile, and per site") | "Don't open links this way" in the first Glance turns it off for the Profile; the lock menu then reads "Links open as normal tabs" (HelpSite). | — | The first Glance (today off per site, C3). | should |

### 1J. Banking

| # | Item | Source | What the person sees and does (exact words) | States to show | Where it goes | Pri |
|---|---|---|---|---|---|---|
| B1 | Give Bank its own Profile | BankingProfile [row 7]; ADR-0034 item 16 | On `online.northwindbank.example/accounts` ("Accounts — Northwind Bank"), label "Bank · Personal". "Give Bank its own Profile". "Spaces in one Profile share their logins, cookies, passwords, history and extensions. For banking, a separate Profile keeps them apart." "Now: inside Personal": Shares 9 extensions with your other spaces · Shares cookies and history · Blocking follows Personal. "After: its own Profile, “Banking”": No extensions · Its own cookies; history kept 7 days · Strict blocking · no answers · Lock when away · links elsewhere open in Personal. "You will sign in to your bank again once. Nothing is copied from Personal." **Keep it in Personal**, **Create Banking Profile**. | Offered; created (label "Bank · Banking"); kept in Personal. | Reached from the kit picker (K7) or the Bank space. A Northwind Bank tab. | must |
| B2 | A Banking space at rest | ADR-0034 item 16; prototype Banking kit | Label "Bank · Banking". No Ask in the address bar; Reading view not offered (A2); "Only these sites". | — | After B1. | should |
| B3 | Lock when away | SpaceTools "Lock when away · Touch ID to reopen after 5 idle minutes." | After idle time the window shows a lock: "Bank is locked. Touch ID to open." | Locked; unlocked. | B2 (a guide step can fake the idle time). | should |
| B4 | Only these sites | SpaceTools "Links to other sites open in General."; BankingProfile "links elsewhere open in Personal" | A link to another site opens in Personal with a note "Opened in Personal: Bank keeps only its own sites." | — | B2. | should |
| B5 | Sensitive-site guards in Banking | ADR-0036 items 7–10 | All three at once: R7, R8, R9. | — | B2. | must (via R7) |

### 1K. ⌘K, the palette

| # | Item | Source | What the person sees and does (exact words) | States to show | Where it goes | Pri |
|---|---|---|---|---|---|---|
| X1 | ⌘K palette with need words | ADR-0034 items 14, 15, 20 ("The palette lists every item that is on, one sentence each"); sitemap 08 trigger ("set up", "kit", "simple", "less clutter", "research", "project", "remember"); place-synthesis ("keep these tabs") | ⌘K opens a palette. Rows: Library · Make this a Project… · Set up this space… · Teach a Skill · Make a tracker · Keep this page, each with one sentence. Typing "remember" finds "Make this a Project…". | Empty; "remember"; "schedule" with Agent Runs off (R12). | Today ⌘K opens Library directly (C16). | must |

### 1L. Onboarding and the founder's two scenarios

| # | Item | Source | What the person sees and does (exact words) | States to show | Where it goes | Pri |
|---|---|---|---|---|---|---|
| O1 | Scenario walk: "Browser with AI → months later, Projects too" | Walkthrough [row 4]; place-synthesis §3 | Seven steps: 1 First run (Answers ticked) · 2 Reading (select → Ask about this) · 3 Ask ("About this page · not kept") · 4 Months later (more tabs; hint "Same browser, more tabs. Click the space label.") · 5 Space label · 6 Make Project · 7 A Project (the answer panel "kept in the Project"). | Answers on path; Answers off path ("Answers is off, so the selection offers no Ask."). | A new guide step group. Needs S1, S3–S5, A6. | must |
| O2 | Answers off on the first-run card, never blocking | ADR-0034 item 22; CardA [row 2] | "One choice, any time". "Dunton already works as a browser. Change this later from the space label." "Answers — AI replies when you ask · Ask about a page or your work. Off: no AI buttons appear and no model runs." "AI that works on its own stays off." **Done**. | The onboarding Answers step lets you skip (see C12). | onboarding.js step 3. | could |
| O3 | Import results per item, and "Nothing to import" | sitemap 00 "Per-item results", "Nothing to import" | Each type reports success, partial or failure with a reason; one failure does not stop the rest. | One failure (for example Passwords: "Your Mac said no"); nothing to import. | onboarding.js step 2. | could |

### 1M. Learning frames (drawn alternatives, row 5)

| # | Item | Source | What the person sees and does (exact words) | States to show | Where it goes | Pri |
|---|---|---|---|---|---|---|
| E1 | "Show, don't define": preview what the space gains | LearnShow [row 5] | "Make this space a Project". "Here is what this space gains." "Now: a plain space · 4 open tabs · Here, everything works on one page at a time. Close the tabs and nothing is remembered." "As a Project · Lighthouse lenses": Knowledge, this Project’s memory · "Every page, note and decision you keep, searchable"; Files · a folder on this Mac, open in any app; Skills, Connections, Runs when you add them; Ask this space · with Answers on (words updated: drop Tasks, Workshop, Thread). **Cancel**, **Make Project**. | Before and after. | An alternative to S4, reached by a guide toggle. | could |
| E2 | "A different word": Remember this work | LearnWord [row 5]; remember-synthesis §2b | The menu row "Remember this work… · Keep what you find, note and decide". Sheet "Remember this work": "Dunton keeps what you find, note and decide here, and lets you search it any time. Everything in it, Answers too if you turn them on, works from this memory and nothing else." "Call it". "Dunton calls remembered work a Project. It is a folder on this Mac." **Cancel**, **Remember it**. | — | An alternative to S3/S4. ADR-0034 item 14 picked "Make this a Project…"; keep this only as a ⌘K synonym. | could |

---

## 2. Superseded (do not build)

| Drawn | Replaced by |
|---|---|
| SetupDock [row 8 C]: tiles Thread "1 open", Sweep "Yesterday", Reader "On articles", Previews "On links"; "Connectors 2 GitHub links kept"; "Everything else: Workshop, Code, Split view, Developer tools" | LOG 11-04 **Helpers show up where they help**; HelpLean [row 12]. The panel holds only Knowledge (with Instructions) and Files. Its "+ Add" search shape and "Suggested for this work · Tasks" stay (K1). |
| SetupTiles [row 8 A]: 18 tiles (Instructions, Files, Connectors, Tasks, Thread, Sweep, Workshop, Code, Reader, Previews, Split, Dev) | Row 8 picked C from D, then the helpers decision narrowed it. |
| SetupSentence [row 8 B] ("This space remembers what you keep ×, … It could also + reach GitHub, Slack…") | Not picked (row 8). |
| SpaceTools [row 6]: the 18-switch list with "On every page, when it helps: Reader view / Link previews / Split view / Developer tools" | Row 8 note "the 18-switch list above is too much"; ADR-0034 items 16, 18. |
| SetupKits copy "“Ask” opens a Thread at the side" and "Sweep and Files wait in the space menu" | The helpers decision. The picture picker shape stays (K4) with new copy. |
| CardB "Fewer tools / All tools", CardC "When Dunton’s tools show up · Only when I ask / When a page calls for it" | ADR-0034 item 22 (first run asks Answers only) and the helpers decision. |
| CardD "Choose a shape · Just a browser / Browser and Projects" | Rejected (ADR-0034 amendment, "Rejected: the 2026-11-03 draft"). |
| ADR-0034 item 12 presets "Just a browser / Browser and Projects / Projects and AI"; the Interface level Minimal / Standard | ADR-0034 amendment items 14, 19, 22. |
| Settings frame "Page tools · When tools show up · Show reader view · Show link previews · Show split view · Show developer tools" | Helpers live on the page and in Settings › Pages; developer tools are Development Sessions in the Build kit (ADR-0034 item 16). |
| "Read with Dunton" in the site button (CardC, Settings, place-synthesis) | Reading view: a labelled button in the address bar once, then the book icon (HelpReader [row 12]). |
| "Link previews" | Glance, opened by holding a link (LOG 11-04 **A Glance opens by holding a link**). |
| A Glance opened with a modifier click | The same LOG entry: no modifier key. |
| A resting Library icon in Sidebar only and Vertical tabs (build 7) | LOG 11-04 **The Library has no resting icon in any layout**. |
| ProjectPage [row 7] side rows "Connections · Add", "Tasks · 2 open · View", "Scheduled · Needs Agent Runs, in Settings" | ProjectParts [row 10]: Skills, Connections, Runs, then Files and questions. The "Needs Agent Runs" line comes back as the Runs off-state (R10). |
| "Connectors" anywhere | "Connections" (ADR-0035 item 2). |
| "Workshop · small apps, like a tracker" (LearnShow, SpaceTools) | "Make", inside the Project; noun "Craft" only in Library "Made" and the review card (ADR-0013 and 0014 amendments). Forgehouse stays off screen. |
| "Thread" and "Sweep" as on-screen words (LearnReturn, LearnShow, NewSpace, SubSpace, MemoryOff, SavePreset, Library chips, Settings kit line) | "Ask this space", "Summarise what this space kept", "Questions you asked" (C1). |
| Instructions as a fifth part; `DUNTON.md` as the store | ADR-0035 items 6, 7, 10 (a section of Knowledge; Memory records; `DUNTON.md` generated). |
| An "Agents" list | ADR-0035 item 3 (a saved or Scheduled Run is the agent). |
| "Make this repeatable" on the receipt (power-synthesis) | "Save as a Skill" (ADR-0036 item 11). |
| "Keep a view of this" (workshop-synthesis, Fable) | "Make a tracker" (ADR-0013 amendment). |
| "Pin tools I use often" (Settings frame) | The learned-pins row needs a new label without "tools" (OQ 10). |
| "Remember this work…" as the main verb (LearnWord; remember-synthesis leaning) | ADR-0034 item 14: "Make this a Project…" (E2 stays only as a ⌘K synonym). |

---

## 3. Conflicts and open questions

1. **"Questions you asked" vs "Threads".** The canvas (ProjectParts, Library chip "Threads") says Threads. The prototype says "Questions you asked" to keep the rule that Thread never appears. LOG 11-04 marks this open for the founder.
2. **"+ Add to this space" lists Skills, Connections, Runs and Code Environments** (`index.html` ~1276). ADR-0034 item 15 and ADR-0035 item 5 say Skills, Connections and Runs are not setup items. Sitemap 08 makes "+ Add" a search with work suggestions (Tasks). Fix with K1.
3. **Glance off scope.** HelpGlance: "Don't open links this way" turns it off "anywhere in this Profile". The prototype turns it off on this site only, with undo from the lock. The charter allows both ("Profile, and per site in the lock menu"). Decide which one the first-Glance button does.
4. **Tasks: is it still a thing?** ADR-0034 item 16 lets a kit carry "starting tasks". SetupDock suggests Tasks; SavePreset has "3 starting tasks". But Tasks is not one of the four parts, and no built-in kit turns it on. Where do Tasks show on the Project page?
5. **Research kit contents.** ADR-0034 item 16 says Research keeps Knowledge and Files. The charter table also turns on Workshop, Vaults and export, and Personas for Research and Build. One of them must change.
6. **Answers sub-rows use banned words.** The charter's Answers rows are "Project Threads", "Lens AI", "Sweep" and "Provider conversations". Thread and Sweep may not appear on screen (handoff Words list). Settings › Answers needs new labels.
7. **Agent Runs rows.** One row is "Steward", which stays hidden (ADR-0035 item 3; OQ 10). Its on-screen label is open.
8. **Learned pins label.** "Pin tools I use often" uses "tools" (OQ 10). Also, place-synthesis leaned toward manual pins by default, but ADR-0034 item 20 kept learned pins. The ADR wins.
9. **Home line and first-time lines vs the discovery floor.** ADR-0034 item 20 says "No 'try this', badge, toast, or panel, for any item." The Discovery line (H2), the address bar's "New: you can ask a question here" and the once-only Reading view offer are each a kind of "try this". Place-synthesis asked for a narrow exception for the Home line. The amendment does not grant one.
10. **Settings section names.** The canvas and SavePreset use "Settings › Shape". The LOG and the prototype use "Settings › Answers", "Settings › Pages" and "Settings › Appearance". The frame's sections (General, Appearance, Shape, Sites, Links and search, Browsing, Glance) have no "Answers" or "Pages". Pick one list.
11. **Harbor Co.'s Profile.** SavePreset puts Harbor Co. in the **Work** Profile. Library, LibraryWide and the prototype list it under "Other spaces in Personal". Since Library never shows another Profile, one of them is wrong. Suggestion: move the Library row to a Personal space, and keep Harbor Co. in Work.
12. **The onboarding Answers step blocks and has three values.** It says "Choose one to go on" and offers On this Mac / On this Mac, and a provider I add / Off. ADR-0034 item 22 and sitemap 00 say the Answers offer never blocks browsing and ignoring it is final. CardA and sitemap 12 show a single tick, "Answers off · Change". (The welcome screen's "Skip, use the defaults" softens this.) Also sitemap 00: "an offer beside the work, never a wall"; the harbour scene covers the window.
13. **The LOG says "ADR-0034 § 12 stands"** (Onboarding keeps the Answers question). But the amendment says item 22 replaces item 12. The intent is item 22's Answers choice; the LOG's reference is stale.
14. **Make a Project "in place" vs ADR-0012:84** (OQ 5). A Context's Project link cannot change. Either amend ADR-0012 or open a new context and reopen the tabs. The S4 sheet's privacy line (tabs held for re-entry, nothing kept until you keep it) is also open.
15. **Scheduled Runs without Agent Runs.** The prototype shows a Scheduled Run and lets Make pick "Every Monday morning", but Agent Runs is a Settings-only master that is off by default. Either seed the sample with Agent Runs on, or show the off-state (R10).
16. **⌘K is the palette, not Library.** The prototype's ⌘K opens Library straight away. The docs make ⌘K the palette (ADR-0034 items 14, 15, 20), with Library as one row.
17. **Knowledge search vs Library.** "Search all 14 pages, 6 notes, 3 decisions" on the Project page opens Library, which spans the Profile. ADR-0025: "Knowledge understands one Project; Library finds a thing when you forgot its home."
18. **A sub-space's changed row:** "This space only" (SubSpace frame) vs "Set here" (sitemap 08).
19. **The reverse verb.** You enter with "Make this a Project…", but you leave with "Stop remembering here" (MemoryOff). Turning Knowledge off in Set up does the same thing. One verb pair is needed.
20. **The Projects lock (Allowed / Never).** The Settings frame draws it and place-synthesis leans to it. The ADR-0034 amendment says "no global Projects switch" and does not mention the lock.
21. **"New spaces start with a kit"** (Settings frame) and **"New spaces remember"** (remember-synthesis 2e) are drawn or leaned. Neither is decided.
22. **"Answers: in Projects only"** as a third value (place-synthesis 2.5) is a leaning only.
23. **Splits** are "always available from a link's menu" (charter), but the prototype's link menu has no split.
24. **Suggested Skills per kit** are still open (OQ 9).
25. **The Keep gesture and the quiet Library link** were not drawn in this thread, but Knowledge, the Library rules and ADR-0025 all depend on them.
26. **Banking applied in place.** The prototype switches the current space to the Banking kit and shows "Its own Profile". BankingProfile and ADR-0034 item 16 say Banking means a new Profile ("Create Banking Profile"; "You will sign in to your bank again once").
27. **"Only these sites" fallback wording.** Three versions: "Links to other sites open in General" (SpaceTools), "others open in your main Profile" (prototype) and "links elsewhere open in Personal" (BankingProfile).
28. **Ask in a plain space.** Walkthrough's plain-space answer is "About this page · not kept" (page Threads are provisional, ADR-0024-note). The helpers decision defines only "Ask this space", which answers from what the space kept. What does Ask do in a Browse space?
29. **The Teach a Skill journal offer needs the Browsing journal on** (RFC-0018). RFC-0018 starts Activity detection on when AI is enabled (OQ 6), which clashes with "turning a Project on starts no watching".
30. **Run colour and the Run bar** were decided in the one prototype (build 7). This prototype has neither. Copy the one prototype's words ("End access", "Run colour…").

---

## 4. Sample content for the build

Keep the existing "Lighthouse lenses" sample. Add the following.

**Profiles**
- **Personal**: General, Lighthouse lenses (a Project, spaces "Lighthouse lenses" and "Lens drawings"), Thesis (a Project) with the sub-space Sources.
- **Work** (group "Clients"): Harbor Co. (kit "Client work"), with the tab "Kickoff notes — Harbor Co." and the address bar "Search this space or type an address".
- **Banking**: the space Bank, with the tab "Accounts — Northwind Bank" at `online.northwindbank.example/accounts`.
- New at sign-in: the "Northwind Mail" Profile at `mail.northwind.example/signin`.

**General (plain) tabs**
- Fresnel lens — how lighthouses reach the horizon
- Cordouan lighthouse — Wikipedia
- Optics of lighthouse lenses (PDF)
- Inbox

These are the 4 tabs that "Make this a Project" names. Keep the current Project tabs for the Project space.

**Thesis**
- Kept: "Fresnel’s 1822 memoir (scan)" (Sources, gallica.bnf.fr, 3 weeks ago); "Lens orders 1–6, compared" (Run result, 2 weeks ago); "Why stepped lenses weigh less" (a question, 2 weeks ago).
- Sub-space Sources: "Optics of lighthouse lenses (PDF)" at `optics-archive.example/lenses.pdf`; one changed row.

**Kits**
- Browse, Research, Build, Banking.
- "Client work" (Work): Knowledge, Files, Tasks, lock when away. It starts with a "Brief" note (headings only) and 3 starting tasks: Kickoff call · Collect logins · Agree scope.
- "Museum talk" (Personal, saved in the prototype).

**Lighthouse lenses Knowledge** (already in the prototype; keep the counts)
- 14 pages, 6 notes, 3 decisions.
- Instructions: Always cite the source page. · UK spelling. · Written for a general audience.
- Proposals: "Give sizes in metric first." (model, "You did this in 3 notes"); "Keep it under 30 minutes" (from the "Brief" note); one from an imported `CLAUDE.md`, "Use plain English".
- Questions you asked: "Why rings of prisms?" · "Which lighthouses still use their first lens?" (2 days ago).

**Skills**
- "Compare lens orders": tried, used 4 times, saved from a receipt on 28 Oct. 3 steps. Inputs: lens orders (1–6), kept pages.
- "Check a museum’s opening hours": draft, taught yesterday, 4 steps.
- "Watch listings": used by the Scheduled Run.

**Connections**
- Museum archive (`archive.maritime-museum.example`, through your sign-in, read only).
- Auction listings (`lots.auction-house.example`, through your sign-in, read only, used by 1 Scheduled Run).
- Zotero (key added 12 Oct, asks each time).

**Runs**
- Now: "Find who made the Cordouan lens", step 2 of 3, reading kept page 4 of 6.
- Scheduled: "Watch auctions for lens parts", Mondays 9:00. It needs you once: "sign in to Auction listings".
- Recorded: "Compare lens orders 1–6", done yesterday.
- New, for the guards: in Bank, "Find what I spent on lens parts this year". Only the local model; it asks page by page.

**Exact-rows preview (Northwind Bank)**

| Date | Payee | Amount |
|---|---|---|
| 3 Nov | Harbour Lighting | −£84.00 (the Fresnel desk lamp from the shop tab) |
| 28 Oct | lots.auction-house.example | −£120.00 |
| 21 Oct | Maritime Museum membership | −£45.00 |
| 1 Nov | Salary | +£2,140.00 |

The salary row is the one the person removes.

**Craft**
- "Lens orders" (already built).

**Downloads**
- lenses.pdf (optics-archive.example, kept)
- memoir-1822-scan.pdf (gallica.bnf.fr, not kept)
- desk-lamp-receipt.pdf (shop.example, not kept)
- lens-supplier-quote.pdf (attached in Harbor Co., Work; shows only in Work)

**Learned pin**
- "Reading view", "used on 6 of the last 14 days".

**Glance off states**
- "Links open as normal tabs".
- "Used twice this week".
