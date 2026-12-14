# Fable · Projects as a place — options, judgement, design impact (blind, 2026-11-03)

## Opinion (eight lines)

1. Keep the 10-31 ruling: a Project is a place, never a mode. Drop the Projects master switch and the "Browser and Projects" preset. Sure: 75%.
2. Add one Profile row, **Projects: allowed / never**. "Never" is a lock for banking and child Profiles, not a mode. Sure: 70%.
3. The one-click Shape card keeps two things only: **Tools: Fewer / All** (page tools) and **Answers** (AI). Projects are not on the card. Sure: 60%.
4. No "new spaces start as a Project" default. It files work before the person has any. Sure: 65%.
5. Discovery is one quiet line on the plain Home when a space holds four or more tabs, shown at most three times, plus the ⌘K row that is always there. Sure: 60%.
6. AI gets a third value, **Answers: in Projects only**. It fits the "a Project can only be stricter" rule if a plain space counts as a scope. Sure: 45%.
7. Learned pins stay, but a Project-tool pin draws only in a Project space; the slot stays reserved so nothing moves. Sure: 60%.
8. Under this design the founder's second scenario ("months later, Projects too") has no step at all. That is the strongest reason to pick it.

## 1. Mode or place?

Options:

- **A. Pure place (10-31).** No Profile switch. A space with no Project is a plain browser; "Make this a Project…" turns it into one in place with Undo (`.work/browser-redesign/one/core/API.md:330-349`).
- **B. Profile master (11-03).** A "Show Projects" master per Profile, two presets (`docs/decisions/ADR-0034-browser-shape.md:122-158`).
- **C. Place plus a lock.** As A, plus a Profile row "Projects: allowed / never". Not a mode: "allowed" shows nothing until a space is made a Project.
- **D. Place plus a new-space default.** As A, plus "New spaces start as: plain / a Project".
- **E. Profile kind.** Personal / Research / Locked, chosen at Create Profile. A preset wearing an identity.

How each feels:

| | Day 1 | Week 2 | Month 6 |
| --- | --- | --- | --- |
| A place | Zero questions. A browser. | Right-click a busy space → Project. One step, tabs named. | Some spaces are Projects, some not. The label says which. |
| B master | A card with two presets and a checkbox. The person picks a name they cannot yet judge. | Chose "Just a browser"? Projects do not exist; the door is a Settings row (the ux4 finding: `.work/browser-redesign/one/review/ux4/fable-afternoon.md:27-30`). | "Edited" badge, See changes, Reset: a preset ledger to understand (ADR:159-162). |
| C place + lock | Same as A. | Same as A. | A banking Profile can never grow a Project. One row, read once. |
| D place + default | Same as A. | A research Profile asks for a Project name on every new space, before tabs exist. | Many empty Projects. Dunton filed on the person's behalf (against ADR:170-172). |
| E kind | A three-way identity question at first run. | Kind and shape blur: "is Research a Profile or a setting?" | Changing kind is a migration; nobody changes it. |

Mental model. A asks one question, per space, at the moment the space has tabs: "is this a Project?". B asks two: "are Projects on?" and "which space is the Project?", plus a preset name to decode. Tesler: the question does not vanish under B; it moves to first run, where the person has the least information to answer it. Hick: B's card is three choices at first paint; A's first paint has none. Jakob: Arc and Chrome teach "turn these tabs into a group"; no browser teaches "a Projects master". Fitts and spatial memory: A's action is on the thing it changes (the space caption); B's is in Settings, far from the space.

Heft. Under A a plain space shows no Project button, so the frame at rest is lighter than "Browser and Projects" at rest (`docs/product/16-heft-and-reach.md:60`, frame green ≤ 12). Under B the Project button sits on the frame of every space the moment the master is on (ADR:130-134), including spaces that hold nothing project-like.

Error recovery. A: "Make this a Project…" has Undo in the receipt (API.md:339). B: a preset change over an edited Profile needs a "what will change" sheet (ADR:166-167). A has fewer ways to be wrong.

Identity and safety. Equal: both keep the space label `General · <Profile>` (`docs/sitemap/browser/00-first-run-and-import.md:36`).

Where B is right and A is silent: the founder wants a Profile that can never be heavy. A alone cannot promise that. That is why I pick **C**, not A.

## 2. Which tools follow the place?

Project tools (Project UI, Workshop, Vaults and export, Knowledge, Project Threads; Steward and Sweep are AI rows, `docs/features/browser-shape/README.md:60-66,82,91`) follow the place. They exist only in a Project space. This is already the 5c rule (API.md:335-337) and needs no switch: a plain space has no Project to work on, so "Show Workshop" in a plain space is a switch with no effect.

Page tools (Lens reading, Glance, bangs, page Threads, Splits, Personas, developer tools) do not follow the place. They act on a page, and pages exist in every space. Options:

- **A. No switch.** All on; the reveal rule (ADR:183-193) keeps them off the frame at rest. Weight shows up only in menus: the site button, the selection menu, ⌘K.
- **B. Per-tool switches only.** The charter's Browser rows (README.md:44-55). Off removes the tool from menus and ⌘K. No preset.
- **C. Per-tool switches plus a two-value preset, Fewer / All.** One click for "stripped", one for "everything"; rows under it for the person who wants Glance but not Lens.

I pick **C**. The founder's "stripped down" is felt in menus and ⌘K, not on the frame, because W-09 already empties the frame (`docs/soul/01-future-of-the-desktop-web.md:186-197`). Overlay budget is 20 green (16-heft:62), so menu rows are the weight that a preset really saves. B alone is nine rows to read for a one-word wish. A alone gives the person no one-click "less".

What this fixes in the amendment: today "Browser and Projects" bundles four page tools with Projects (README.md:46-55 show Lens, Glance, Personas, Splits off only in Just a browser). A person who wants Glance without Projects must pick the heavy preset and then edit. That is "Standard means more", the very thing the amendment says it removed (ADR:118-120).

## 3. Is any preset still needed?

Options: a tools preset; only the AI choice; nothing; a Profile kind.

- Nothing: the first-run card goes; Settings has nine page-tool rows and the Answers rows. Calm first paint. But "I want less" costs nine toggles. Fails the founder's "very easily".
- Only the AI choice: first run already does this in the prototype (`.work/browser-redesign/one/review/run-log.md:339`: "first run = tabs, Answers, Done"). Cleanest. Loses the one-click "fewer tools".
- Tools preset plus AI choice (my pick): a card with two rows. Row 1, **Tools: Fewer · All**. Row 2, **Answers — AI replies when you ask**, off. Two decisions, both with a plain default (Fewer, off). Hick stays at four options in two groups. "Edited" with See changes and Reset (ADR:159-162) still applies to the tools row only.
- Profile kind: rejected in § 1.

Name note. "Fewer tools / All tools" names what the person gets. "Just a browser" named a mode and read as one (ux4 fable-afternoon:27-30). If "Fewer" sounds thin, "Essential · All" is the alternative.

## 4. The Profile-level ask

The founder wants "this mode" set on a Profile easily. Candidates:

- **A default for new spaces** ("New spaces start as: plain / a Project"). Rejected: it asks for a Project name before tabs exist and files work the person did not file (ADR:170-172, "Dunton files nothing on its own").
- **A preset.** The Tools card from § 3. Yes, but it is about page tools, not Projects.
- **A Profile kind.** Rejected (§ 1 E).
- **Nothing.** Fails the founder's words.
- **The lock** ("Projects: allowed / never"). Yes. It is the only Projects-shaped thing a Profile needs to say.

So the Profile answers three things, each one line in Settings and on the Create Profile step: Tools (Fewer / All), Answers (off / on / in Projects only), Projects (allowed / never). Create Profile keeps its one pre-answered line, now "Fewer tools · Answers off · Projects allowed · Change" (`docs/sitemap/browser/12-create-profile.md:42-46`). That is three facts in one line; if it reads long, Projects stays in Settings only and the line keeps two facts.

A "heavy research" Profile is: All tools, Answers on, Projects allowed. It gives every tool and fills no screen, because the tools wait (W-09) and Projects appear only where the person made one. Nothing extra is needed to make it feel heavy; the person's Projects make it so.

## 5. Discovery without nagging

The problem: a person who never right-clicks must learn a space can become a Project. Options:

- **A. The ⌘K row only.** Already the discovery floor (ADR:195-197, "the palette lists every tool that is on"). Recall, not recognition: they must know to search.
- **B. A quiet line on Home**, like New View (`docs/sitemap/browser/03-new-tab-project-home.md:18-23`; `00-first-run-and-import.md:46-48`). Shown on the plain Home when the space holds four or more tabs: "This space holds 5 tabs · Make it a Project…". A fact the browser knows (DUNTON.md principle 4) picks the moment. At most three showings per Profile; dismiss is final and silent, like declining import (00:37-38).
- **C. A line on Project-only pages** when reached from a plain space (Knowledge, provider binding, restore): already built (`.work/browser-redesign/one/core/REQUESTS.md:963`).
- **D. The space caption's own menu** (right-click): already built (API.md:338-339).
- **E. A tour or badge.** Rejected by ADR item 18 ("No 'try this', badge, toast, or panel").

I pick **B + C + D**, with A as the floor. B is the one addition. It is recognition over recall, it sits in a slot that already exists (Home), it offers and never acts, and it has a precedent the founder accepted. Four tabs is the threshold because the one step names the tabs the Project will hold (API.md:338-339); fewer tabs make a thin Project. Under "Projects: never" the line never shows, and `gone.cjs` must prove it.

## 6. A guarantee of "never"

Yes. A Profile row **Projects: allowed / never**. Under "never": no "Make this a Project…" anywhere (`ctx.shell.spaces.makeProject()` returns `false`), no Home line, no ⌘K rows, no Project-only page offers, and a dropped or deep-linked Project asks the item-19 card ("needs Projects allowed") only when the person followed their own route. Existing Projects in that Profile hide and stay on disk, as the charter already promises (README.md:68-69). The lock is per Profile, never per space, so it cannot be half-true. A managed or child Profile can set it and hide the row.

This is the only Projects switch a Profile has. It differs from the 11-03 master in one way that matters: its default is "allowed", and "allowed" shows nothing. A master's default is a preset the person must pick.

## 7. AI by place

Options:

- **A. AI follows the Profile only** (today). Profile sets the limit; a Project can only be stricter; off means gone; fail closed (ADR items 2, 3, 6; API.md:456-459).
- **B. "Answers: in Projects only"** as a third Profile value. Profile is on; every plain space is off. API § 8 already reads and writes settings per space (`where: { space, profile, project }`, API.md:432). A plain space is a scope that is stricter than the Profile, which the rule allows. The space label plus the AI indicator show it per place.
- **C. "Answers: only outside Projects."** The founder's "browser with AI" is this, but by accident; nobody asks for it. Rejected.

I lean to **B**, at 45%. The want is real: "AI may touch only the work I deliberately filed". It also answers "I want AI but not Projects" (16-heft:206) in reverse. The cost: a three-value row where a checkbox was, and one more `gone.cjs` setup (plain space under "in Projects only" must show no AI). If the row reads as a mode, drop it; the two-value row plus a Project-level "stricter" already covers most of it.

Off means gone holds in every option. A plain space under B shows no Thread button, no Lens AI, no Ask; the moment the space becomes a Project, the Project inherits the Profile's "on" and may set itself stricter.

## 8. Learned pins

Options: keep as written (ADR:188-193); drop; keep and make place-aware.

Keep, place-aware. Pins are about habit, which the place model does not touch. Two edges:

- A Project-tool pin (Workshop, Knowledge) means nothing in a plain space. Rule: the slot stays reserved and draws nothing there. "An open window never changes" (ADR:190) holds because the slot does not move; only its content appears or not with the space.
- Learning counts per Profile, one per tool per day (ADR:189). Project-tool use counts only in Project spaces, which is already true because the tool exists only there.

The two-slot limit and the "pinned by use" mark stay. If a Profile is "Projects: never", Project tools never earn a slot, by the same rule.

## 9. The founder's two scenarios (under § 1 C + § 3)

**Browser with AI.**

1. First run: tabs are open behind the offer. The card shows "Tools: Fewer · All" and "Answers — AI replies when you ask". The person ticks Answers. Done. Nothing else is asked.
2. The frame: tabs, address bar, space label `General · Personal`, safety indicators. No Project button. No AI button.
3. They select text on a page: the selection menu offers Ask (Answers on, context reveal). They open a page Thread from the site button (ADR-0024-note). Lens AI appears on a Lens page.
4. They never see the word Project, except as the one ⌘K row and, after the fourth tab in a busy space, the Home line. If they dismiss it three times, it is gone.

**Browser with AI, then months later Projects and AI.**

1. One day a space holds Gmail, Calendar, Slack, GitHub. Home says "This space holds 4 tabs · Make it a Project…", or they right-click the caption, or type "project" in ⌘K.
2. One step: "It holds this space's 4 tabs: Gmail, Google Calendar, Slack, GitHub" → Make Project. Receipt with Undo.
3. The space label now shows the Project name. The Project button appears inside the label. Project Home, drawer (⌘J), Project rows in ⌘K exist for this space only. AI is already on; the Project inherits it and may set itself stricter.
4. Their other spaces are unchanged. No preset moved, no Settings visit, no "edited" badge, no migration sheet.

Under the 11-03 design step 1 of the second scenario is instead: find the space-label menu or Settings, change preset to "Browser and Projects", read a "what will change" list (Glance turns on, Lens turns on, learning turns on), then still make the Project. Four page tools change because they wanted a Project.

## Design impact (what changes where)

Under my pick:

- **Frame and space label**: unchanged from API.md § 5c. Plain space: caption only. Project space: name and Project button in the label.
- **Shape page (sitemap 08)**: the card becomes "Tools: Fewer · All" plus Answers. Groups below: Browser rows (per tool), Answers, Agent Runs, Learning. New row **Projects: allowed / never** at the top of its own small group; no Projects master, no "Show Project UI / Workshop / Vaults / Knowledge" rows (they follow the place). Lines `08-browser-shape.md:24-30,42-50` rewrite; the "Browser and Projects with Answers at rest" frame (08:36-37) becomes "a Project space with Answers".
- **First run (00)**: 00:39-45 becomes the two-row card. "Projects" is not said at first run.
- **Create Profile (12)**: 12:42-46 pre-answered line gains "Projects allowed" or keeps two facts (§ 4).
- **Home (03)**: the plain Home gains the quiet line (§ 5) beside the New View line, same style and lifetime.
- **⌘K**: "Make this a Project…" row stays (API.md:338). Under "never" it is absent.
- **Settings**: one new row; Browser rows stay; Projects group shrinks to the lock.
- **ADR-0034 amendment**: items 14 (Projects group becomes the lock), 15 (unchanged), 16 (presets become Tools: Fewer / All), 17 (preset moves write only Browser rows), 20 (Minimal → Fewer, Standard → All) rewrite. Items 18 and 19 stay.
- **Charter (`docs/features/browser-shape/README.md:58-69`)**: the Projects master table becomes one row, Projects: allowed / never, with "what never removes".
- **Heft (`16-heft-and-reach.md:66-70`)**: default = Tab strip, Fewer tools, AI off, plain space; heaviest = Vertical tabs, All tools, Answers and Agent Runs on, both learned slots full, in a Project space.
- **Prototype (`.work/browser-redesign/one/`)**: § 5c stays as is. `core/settings.js` gains `profile.projects` (`allowed | never`) and `tools.preset` (`fewer | all`); `ctx.shell.spaces.makeProject()` returns `false` under never; `gone.cjs` adds a never setup and, if § 7 B is taken, a plain-space "in Projects only" setup; the 08 views regain a card (B2 removed it, run-log:339) with two rows, not three; the Home views add the quiet line. API.md:456-459 still names a first-run "Projects and AI" question; it should read "Answers" only.

## What would change my mind

- Cold-find tests where people who want Projects cannot find "Make this a Project…" within two minutes under the place model, even with the Home line. Then a visible Profile-level door is needed and B (master) returns.
- Evidence that people read "Tools: Fewer / All" as a mode name the way they read "Just a browser". Then drop the tools preset and keep only Answers (§ 3 option 2).
- People who make a Project in one space and are surprised that other spaces have no Project tools. That would show "per space" is not understood, and a Profile-wide "on" is the mental model after all.
- A real population (teams, managed devices) that wants "every new space is a Project" and would pay the empty-Project cost. Then § 4 D comes back as a Profile default, off by default.
- Heft data showing menus under "All tools" exceed the overlay budget (20 green) on the site button or selection menu. Then the preset is not enough and per-tool reveal needs a cap.
- A finding that a three-value Answers row (§ 7 B) reads as a mode or makes people misjudge whether a Profile uses AI (the ADR's own revisit trigger, ADR:229-232). Then Answers stays a checkbox.
