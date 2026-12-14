# Projects as a place: Opus review (blind)

## My opinion (in short)

- Keep the 10-31 ruling: Projects are a place. Drop the Projects master switch and both presets. Sure: about 75%.
- The founder's "set it on a Profile" fits as one Profile default: **New spaces start as: Plain / A Project**. It is pre-answered "Plain".
- The only one-click Shape choice left is AI (Answers). Page tools get plain per-tool switches. They get no preset, because at rest they weigh nothing.
- Add a quiet Profile lock, "Projects in this Profile: Not allowed", for the person who wants "never". Settings only.
- Put "Make this a Project…" on a plain click of the space label, on the New space step and in ⌘K. Add one first-session line on Home (the New View precedent).
- Learned pins: keep manual pins. Ship learned pins off by default everywhere. A pin for a Project tool draws nothing in a plain space.
- The 11-03 amendment brings back the exact string Fable misread ("Just a browser", `fable-afternoon.md:25-27`). That is a regression risk. It is not a neutral rename.

## 1. Mode or place?

**Options**

- **A. Pure place (10-31).** A space with no Project is a plain browser. "Make this a Project…" turns one space into a Project, with Undo (`.work/browser-redesign/one/core/API.md:330-349`).
- **B. Profile master plus presets (11-03).** Projects on or off for the whole Profile. *Just a browser* or *Browser and Projects* (`docs/decisions/ADR-0034-browser-shape.md:122-160`).
- **C. Place plus a Profile default for new spaces.** Like A. The Profile also says what a new space starts as.
- **D. Place plus a Profile lock.** Like A. The Profile can also forbid Projects.
- **E. Profile kind at creation** ("Browsing Profile" or "Research Profile"), fixed. This is B under another name, and it cannot change later.
- **F. Space kind at creation.** The New space step asks "Plain or a Project?". This fits inside C.
- **G. Every named space is a Project.** Only General stays plain. The model is simple. But every "Work tabs" group would get a Project folder on disk, which is too heavy for a plain browser.
- **H. Auto-suggest.** Dunton spots Project-shaped behaviour and offers a Project. This breaks "no try this" (`ADR-0034-browser-shape.md:204-206`) and the no-auto-filing rule (`:175-177`). Rejected.

**Over time**

| | Day 1 | Week 2 | Month 6, wants Projects |
| --- | --- | --- | --- |
| A | Plain browser. Calm. Does not know Projects exist. | May find the right-click item, or may not. | Right-click the space, then "Make this a Project…". One step. |
| B | Card: two presets plus Answers. Picks "Just a browser". | Same. "Just a browser" reads like a mode name. | Find the card. Switch preset. Glance, Lens reading, Splits, Personas and learning also turn on (`docs/features/browser-shape/README.md:52-54`, `:96-100`). Then make a Project anyway. Three decisions. |
| C+D+F | Plain browser. Create Profile shows one pre-answered line. | One quiet Home line, once. "Make this a Project…" sits on the space label click. | Same as A. Optionally flip "New spaces start as" to A Project. |

**UX and design impact**

- *Mental model.* A asks one question per space: "is this a Project?". B asks two: "are Projects on?" and "is this a Project?". With B off, spaces "show only General" (`README.md:62`). So turning the master on leaves the person facing the second question anyway.
- *Tesler.* B does not remove complexity. It moves it into a setting the person must find. A keeps it at the place where it shows.
- *Recognition over recall.* A's action sits on the thing it changes, the space. B's switch sits in Shape, Settings or ⌘K (`08-browser-shape.md:23`), away from the work.
- *Reach.* A scores In place 1 when the action is on the space label (Reach formula, `docs/product/16-heft-and-reach.md:129`). B needs more steps.
- *Error recovery.* Both have Undo. B's preset change also writes Browser rows. Its "lists what will change" safeguard (`ADR-0034-browser-shape.md:171-172`) exists only because of that side effect.
- *Leaks.* The ux2 synthesis found the level model leaks when off and has no door when on (`review/ux2/SYNTHESIS.md:25-31`). A master needs every surface to check it. A uses one fact every surface already has, `ctx.project`.
- *Heft.* No change at rest under any option, because the frame is the same (`DUNTON.md:397-399`). A Project space adds only the Project name in the space label.
- *Honest counterpoint.* Fable's complaint was a mislabelled, hidden door, not switches as such (`fable-afternoon.md:25-28`). A Profile master with a better label might pass. B still asks the second question.

## 2. Which tools follow the place?

**Options:** (a) Project tools only in Project spaces, page tools everywhere. (b) Everything follows the Profile. (c) Everything follows the place, even page tools.

**My pick: (a).** Workshop, Knowledge, Vaults and export, Steward and Project Threads need a Project to exist. In a plain space they have nowhere to live. §5c already removes them there (`API.md:335-336`).

- **Sweep** is listed under Answers (`README.md:82`), but its output needs a home. In a plain space, the ⌘K row for Sweep should lead to "Make this a Project…" ("Sweep files its report in a Project"). Do not hide it silently.
- **Threads split cleanly.** Page Threads work in a plain space (ADR-0024-note). Project Threads work in a Project. "Make this a Project…" can file the open page Threads.
- **Page tools** (Lens reading, Glance, bangs, page Threads, Splits, Personas, developer tools) belong to the page, not the place. They follow the reveal rule's context triggers (`ADR-0034-browser-shape.md:186-194`). They need off switches, because some people hate link previews. They do not need a place rule or a preset.
- *Impact.* No new frame element. The Project drawer (⌘J) and Project ⌘K rows exist only in Project spaces, as today.

## 3. Is any preset still needed?

**Options:** (a) a tools preset (B's two). (b) Only the AI choice. (c) Nothing. (d) The AI choice plus "New spaces start as".

**My pick: (d). Sure: about 70%.**

- At rest, every shape looks the same (`DUNTON.md:397-399`). So a tools preset changes only what appears on need. Most page tools appear only after a deliberate gesture: the site button, a drag to split, a ⌘K pick. Defaulting them on costs almost nothing.
- The exceptions are tools that change behaviour (Glance taking over link clicks) or that are heavy (Code Environments, Development Sessions). These default off by their own charter. They are not a Shape bundle.
- A tools preset brings back B's bundling surprise: "I wanted Projects and got Glance".
- The AI choice must stay a card. It is a promise about safety, not about weight (`ADR-0034-browser-shape.md:28-33`).
- *Hick.* The card goes from four cells (two presets times Answers) to two plain, pre-answered rows.
- *Gap to close.* A tool that is off is never hinted at (`DUNTON.md:405-406`), and ⌘K lists only tools that are on. So an off Glance can be found only by recall, through exception 19 (`ADR-0034-browser-shape.md:208-211`). Defaulting gesture-only tools on shrinks this gap.

## 4. The Profile-level ask

**Options:** (a) "New spaces start as: Plain / A Project". (b) A preset. (c) A Profile kind. (d) Nothing.

**My pick: (a), plus the AI choice.** The Create Profile line becomes "Spaces start plain · Answers off · Change". Today it reads "Just a browser · Answers off · Change" (`docs/sitemap/browser/12-create-profile.md:42-46`).

- For a research Profile: "A Project" plus Answers on. Every new space is a Project, named after the space. The tools wait out of sight under the reveal rule. That matches the founder's "all the tools, not filling the screen".
- For a minimal Profile: "Plain" plus Answers off. Nothing to learn.
- *Why not a kind (c).* It is fixed and it is a mode. Month 6 breaks it.
- *Risk.* Empty Projects pile up if people make spaces casually. Mitigation: a Project made by the default holds no files until something is captured into it.
- *Impact.* One new Profile row (in the prototype, a `profile`-scope row such as `spaces.newAs` in `core/settings.js`). New space step: a checkbox "Make it a Project", pre-ticked from the default. First run (00): no Projects question at all.

## 5. Discovery without nagging

**Options**

- (a) Right-click and ⌘K only (today).
- (b) "Make this a Project…" on a plain click of the space label (not only right-click).
- (c) A checkbox on the New space step.
- (d) One quiet Home line in the first session, like New View (`03-new-tab-project-home.md:18-22`).
- (e) ⌘K need words: "project", "research", "keep these tabs together", "workspace", "save for later".
- (f) A route from Project-only actions (Sweep, Knowledge deep link) to "Make this a Project…". §5c already does this for pages 16 and 19 (`core/REQUESTS.md:963`).

**My pick: (b) + (c) + (e) + (f), and (d) once.**

- (b) is the biggest win. Arc and Chrome users click a space or group name to see what it can do (Jakob). The item becomes visible without a right-click (Fitts: the label is already a big, stable target).
- (d) needs a ruling. ADR item 18 forbids any "try this" (`ADR-0034-browser-shape.md:204-206`). The New View line is the precedent for one offer at the moment it matters. Proposed rules: it waits until the New View line is answered or ignored; it shows on at most three new tabs, in the first week, in a space with four or more tabs; then it never shows again. Wording is a fact plus an action: "Keep this space's tabs and notes together · Make this a Project…".
- *Nagging test.* Every route except (d) is one the person starts. (d) is capped and never repeats.

## 6. A guarantee of "never"

**Options:** (a) No lock. (b) A Profile lock in Settings. (c) A lock on the card. (d) A lock only for managed or child Profiles.

**My pick: (b). Sure: about 60%.**

- Projects are not a safety risk the way AI is. For banking, the want is calm: "never offer me this". For a child, AI and Agent Runs carry the real risk, and they already have off-means-gone.
- So the lock removes the offers ("Make this a Project…", the Home line, ⌘K rows) and refuses a Project arriving by deep link or import. Existing Projects hide; they are never deleted, matching `README.md:67-68`.
- Keep it off the card (Hick). Only someone who looks for it needs it.
- *Identity.* When locked, the space-label menu says "Projects: not in this Profile", so the state is visible, not silent.
- *Prototype.* `ctx.shell.spaces.makeProject()` already returns `false` in one case (`REQUESTS.md:964`). It returns `false` when locked too. `gone.cjs` gains a locked-Profile setup with zero "Make this a Project" controls.

## 7. AI by place

**Options:** (a) No place rule. (b) An Answers value "Only in Projects". (c) A per-space AI override. (d) "Never in Projects" (the reverse).

**My pick: (b), in Settings only, not on the card. Sure: about 55%.**

- It keeps ADR-0034's rules. The Profile sets the limit (on). Plain spaces become stricter (off). A Project can still turn AI off for itself (`ADR-0034-browser-shape.md:55-59`). Fail closed is unchanged: if the place cannot be read, AI is off.
- Shape is already resolved per space (`ADR-0034-browser-shape.md:63-65`), so enforcement costs little.
- (d) already exists: per-Project off.
- (c) multiplies scopes and breaks "one question per place".
- *Cost.* The Answers master gets a third value: Off / Only in Projects / Everywhere. The card keeps a plain tick, meaning Everywhere. *Visibility.* The space label in a plain space shows nothing extra. ⌘K "ask" there says "Answers work in Projects in this Profile" (exception 19).

## 8. Learned pins

**Options:** (a) Keep two learned slots as written. (b) Manual pins only. (c) Learned pins off by default, plus manual pins. (d) Pins scoped to the place.

**My pick: (c) plus (d). Sure: about 50%.**

- Under the place model, a pin earned for Knowledge cannot work in a plain space. Rule: a slot never reflows. An out-of-place pin leaves its slot empty, and empty draws nothing (`ADR-0034-browser-shape.md:195-196`). This keeps the slot positions fixed for spatial memory.
- Learned pins change the toolbar without a direct gesture, even if only at the next window. For a minimal person that is weight they did not ask for. Manual "Pin" from a tool's menu is familiar (Chrome's extension pin, Jakob) and fully owned.
- Keep the ADR's revisit trigger: more than a third of pins unpinned within a week (`ADR-0034-browser-shape.md:229-232`).

## 9. The founder's two scenarios (my design)

**"A browser with AI"**

1. Install. First paint is a plain browser, `General · Personal` (`00-first-run-and-import.md:34-36`).
2. Beside it, the first-run offer: Frame, and "Answers — AI replies when you ask". The person ticks Answers. Done. No Projects question. The prototype already does this (`review/run-log.md:339`).
3. At rest the frame is unchanged: no AI button (`08-browser-shape.md:36-37`).
4. On an article, the site button offers "Read with Dunton"; in Reader mode, ask questions. A selection offers "Ask about this". ⌘K "ask" opens a page Thread.
5. The space label menu has one quiet item, "Make this a Project…". Nothing else about Projects shows.

**Months later: "Projects and AI"**

1. A space "House move" has 9 tabs and 2 page Threads.
2. The person clicks the space label, then "Make this a Project…". Or ⌘K "project". Or they try Sweep and get routed to the same step.
3. The step names what moves: "It holds this space's 9 tabs and 2 page Threads". Then Make Project. The receipt has Undo.
4. The label now shows "House move". Project Threads, Knowledge and the drawer (⌘J) are there. Answers carries on unchanged, inherited by the Project.
5. Other spaces stay plain. Glance, pins and Splits did not change.
6. Optional: to make every new space a Project from now on, space label → Shape, or Settings: "New spaces start as: A Project".

Under 11-03 the same person must open the card, switch preset, read "Glance, Lens reading, Splits, Personas turn on", apply, and then still make a Project.

## Design impact summary

- **Frame:** unchanged from 10-31. Project name in the space label only in Project spaces.
- **Space label menu:** "Make this a Project…" on plain click. "Shape…" opens the AI choice and the new-space default.
- **Shape page (08):** the preset card goes (`08-browser-shape.md:42-51`). Rows left: Answers (with "Only in Projects" in Settings), New spaces start as, page-tool switches with no master, Projects lock, Agent Runs (Settings only), Pins.
- **First run (00):** Frame plus Answers only (`00-first-run-and-import.md:39-45` needs rewriting).
- **Create Profile (12):** "Spaces start plain · Answers off · Change".
- **Home (03):** plain-space Home stays the start page. Plus the one capped Project line.
- **⌘K:** need words for "Make this a Project…". A Sweep row routes to it.
- **Prototype:** no `shape.level` comeback. Add `spaces.newAs`, `projects.allowed` and an "Only in Projects" Answers value. Fix stale wording at `API.md:455-456`, which still names a first-run "Projects and AI" question that §5c removed. Extend §5c with the lock and the default. Add `gone.cjs` locked and AI-in-Projects-only setups.
- **Docs to reconcile:** ADR-0034 items 14-17 and 20, `README.md` Projects master (`:58-68`), DUNTON.md principle 14 ("a preset", `:399-400`), and the heft setups (`ADR-0034-browser-shape.md:217-222`).

## What would change my mind

- **Cold-find fails.** Fewer than about 7 in 10 blind testers find "Make this a Project…" for a task like "keep these tabs together for next week" in a plain space, even with the space-label item, ⌘K words and the Home line. Then a visible door or a master is needed.
- **Mixed spaces confuse.** Testers read a plain space next to a Project space as broken, or as "Projects turned off". Then a Profile-wide state is earning its keep.
- **People want everything off at once.** Users with Projects often want them all out of sight for an evening. That is a real mode, though Quiet Mode may already cover it.
- **The default makes junk.** "New spaces start as A Project" yields many empty Projects that people delete. Then drop it and keep only the New space checkbox.
- **The lock goes unused.** No Profile uses it in early cohorts. Then remove it.
- **Pins miss.** Learned pins clear the ADR's revisit bar. Or manual pins go unused while learned ones are kept. Then I flip on question 8.
- **A Profile master tests clean.** A master with a clear label ("Projects · hidden") beats the place model on felt Heft and Reach in a blind pair. Then B wins on evidence.
