# Projects as a place: synthesis of three blind reviews (2026-11-03)

Inputs: `place-opus.md`, `place-fable.md`, `place-astra.md`, each written alone against `brief-2-place.md`. This is a
map, not a decision; every "Leaning:" is a leaning. Cites were checked against docs and prototype unless marked *(unverified)*.

## 1. Where all three agree

- **Keep the 10-31 ruling. Projects are a place, never a mode.** Opus 75%, Fable 75%, Astra "high". Drop the
  Projects master switch and the two presets in ADR-0034 items 14 and 16.
- **The 11-03 amendment brings back the exact string the ux4 reviewer misread.** "Just a browser" read as a mode
  name (`.work/browser-redesign/one/review/ux4/fable-afternoon.md:25-27`). Opus calls it a regression risk. Fable
  and Astra say the same in other words.
- **One question per space ("is this a Project?") beats two ("are Projects on?" plus "is this one?").** All three,
  by Tesler and Hick. A master moves the question into Settings; it does not remove it. With the master off, spaces
  "show only General" (`docs/features/browser-shape/README.md:62`), so the second question returns when it goes on.
- **Project tools follow the place. Page tools do not.** Workshop, Knowledge, Vaults, Steward, Project Threads exist
  only in a Project space (already §5c, `core/API.md:335-337`). Lens reading, Glance, bangs, page Threads, Splits,
  Personas, developer tools act on a page and need no place rule. The 11-03 bundle that turns on Glance, Lens,
  Personas and Splits because the person wanted a Project (`README.md:46-55`) is the bug. All three; Opus and Astra "high".
- **The AI choice (Answers) stays its own one-click choice.** It is a safety promise, not a weight setting. All three.
- **No Profile kind or edition. No auto-filing, auto-suggest, or create-then-hide.** All three; Astra "high".
- **A Profile should be able to forbid Projects.** All three want a Settings row, default allowed, existing Projects
  hidden and never deleted (`README.md:68-69`). Opus 60%, Fable 70%, Astra "medium-high".
- **"Make this a Project…" must be reachable without a right-click.** All three. Astra: right-click plus ⌘K alone
  "trades low Heft for poor Reach".
- **A pin for a Project tool draws nothing in a plain space; its slot stays reserved so nothing moves.** All three.
- **The founder's second scenario is the strongest argument.** One step under the place model; three under 11-03. All three.

## 2. Where they split

### 2.1 What the Shape card holds

- Opus: Answers plus "New spaces start as: Plain / A Project". No tools preset; at rest all shapes weigh the same
  (`docs/DUNTON.md:397-399`), so a tools preset buys little.
- Fable: "Tools: Fewer / All" plus Answers. The weight of "all tools" shows in menus and ⌘K, not the frame; the
  overlay budget is 20 green (`docs/product/16-heft-and-reach.md:62`). Nine toggles is not "very easily".
- Astra: Answers alone at first run. A separate presentation control, "Keep tools in menus / Offer tools in context",
  in Shape and the space-label menu. It changes where offers appear, not what is available.

Impact. *Hick:* all three beat the four-cell 11-03 card; Astra's first run asks one thing. *Tesler:* Fable's preset
hides per-tool rows under one word ("Fewer" is a name to decode); Astra's control moves nothing, it only mutes offers.
*Discovery:* a tool that is off is never hinted at (`DUNTON.md:405-406`), so Fable's "Fewer" makes off tools findable
only by recall; Astra's "menus only" keeps them findable. *Undo:* Fable keeps the "edited / Reset" ledger for the tools
row only. *Design:* sitemap 08 card rewrite (`08-browser-shape.md:42-51`) and 00 first run losing the Projects question
in every option; Fable adds `tools.preset` to `core/settings.js`; Astra adds a presentation row.

Leaning: Answers is the only card item all three keep, and Opus and Astra ask only that at first run. Two of three
want a one-click "less" control somewhere, but disagree on what it changes. Leaning: first run asks Answers only; a
"less" control belongs in Shape and Settings, and its content (availability vs. where offers appear) is open.

### 2.2 The Profile-level "mode"

- Opus: "New spaces start as: Plain / A Project" on the Profile. Research Profile = A Project plus Answers on.
- Fable: no new-spaces default. It asks for a Project name before tabs exist and files work the person did not file
  (`ADR-0034-browser-shape.md:174-176`). The Profile says only Tools, Answers, Projects allowed/never.
- Astra: a presentation control ("Keep tools in menus") is the real answer to "make this Profile feel lighter now".
  A new-spaces default answers a different question ("what should I create next?"); optional, not first-run.

Impact. *Tesler:* the default adds "future spaces only" to explain (Astra). *Heft:* none touch the frame at rest.
*Discovery:* Opus's default pre-ticks "Make it a Project" on the New space step, itself a discovery route. *Undo:*
the default is undone as a setting; Projects it made need their own cleanup (Fable's "many empty Projects"). *Identity:*
Astra's control shows "This Profile" beside it. *Design:* the Create Profile line (`12-create-profile.md:42-46`) changes
in every option; Opus adds `spaces.newAs`, Astra a presentation row, Fable nothing Projects-shaped.

Leaning: no Projects-shaped mode on the Profile. The Profile-level ask is met by the lock (3/3) plus a quieter-tools
control (Fable and Astra, 2/3). The new-spaces default is one for, one against, one "optional" — keep it out until a
population that makes Projects constantly shows up (Fable's falsifier).

### 2.3 The "never" lock

- Opus: Settings-only row. Calm, not safety; AI is the risk, not Projects. The space-label menu says "Projects: not
  in this Profile" so the state is visible. 60%.
- Fable: "Projects: allowed / never", per Profile never per space. Default "allowed" shows nothing; that is the one
  way it differs from a master. 70%.
- Astra: a restriction, not a visibility switch. Browser Core and Runtime refuse create, attach, open, restore, capture,
  import, deep link. A child's lock needs authority a child cannot reverse in Settings. "Medium-high".

Impact. One policy row, read once; off the card in all three. *Safety:* Astra warns a "banking" label overpromises if
the lock is only presentation, which is what the charter calls these switches today (`README.md:31`). *Undo:* lifting
the lock restores places; it restarts nothing. *Design:* `ctx.shell.spaces.makeProject()` returns `false` under the
lock (it already does when the space has a Project, `core/REQUESTS.md:964`); Home line, ⌘K rows and Project-page
offers vanish; `gone.cjs` gains a locked setup.

Leaning: a Settings-only Profile row, default allowed, enforced where Projects are created or arrive (makeProject,
import, deep link, restore), existing Projects hidden not deleted. The child/managed case needs an authority story
Dunton does not have yet; Astra is right that an ordinary preference should not claim it.

### 2.4 Discovery

- Opus: plain click on the space label (biggest win), a New space checkbox, ⌘K need words, a route from Sweep and
  Project-only pages, one capped Home line (after New View, ≤3 new tabs, first week, 4+ tabs).
- Fable: one Home line at 4+ tabs, ≤3 showings per Profile, dismiss is final; plus ⌘K and right-click. No plain click.
- Astra: plain click plus the browser menu as the durable route. Home line "worth testing", never stacked with New
  View; or a contextual offer after a deliberate save or tab-group action. Ordinary search words are essential.

Impact. The label click and the Home line are recognition; ⌘K words are recall. *Fitts/Jakob:* the label is a big,
stable target and Arc and Chrome teach "click the group name". *Nagging:* every route but the Home line is
person-started; the Home line is capped. *Rules:* ADR item 18 forbids any "try this" (`ADR-0034:204-206`); a Home line
amends it, as the New View line already does (`03-new-tab-project-home.md:18-23`). *Design:* `core/frame.js` click
route; Home views and `.paths.js`; ⌘K need words in `core/settings.js`; Reach "Cold find" at 80 (`16-heft:146`) is the test.

Leaning: space-label plain click + ⌘K ordinary words + the route from Project-only pages (all already built or cheap),
plus one capped Home line shown only after the New View offer ends, in a space with 4+ tabs. Item 18 gets a narrow
exception. Astra's "after a save or group action" offer is a second candidate if the Home line tests badly.

### 2.5 AI by place

- Opus: third Answers value "Only in Projects", Settings only; the card keeps a plain tick. 55%.
- Fable: same. A plain space is a scope stricter than the Profile, which the rule allows (`core/API.md:432`). If the
  row reads as a mode, drop it. 45%.
- Astra: same rule, "high" on the boundary. Check the request's real source and named Project, never the focused
  window. Also: remove the item-19 card for AI links; an AI-settings search opens Settings instead.

Impact. A second setup question only for people who want it. *Safety:* all three keep Profile ceiling, Project only
stricter, off means gone, fail closed (`ADR-0034:55-59`); `ai.space` already exists (`core/settings.js:71`). *Design:*
a three-value row; a `gone.cjs` setup "plain space under in Projects only shows no AI"; ⌘K "ask" in a plain space
says "Answers work in Projects in this Profile" (item 19).

Leaning: add "Answers: in Projects only" in Settings, not on the card. Keep item 19 as written; Astra's removal is one
voice. Watch Fable's trigger: if the three-value row makes people misjudge whether a Profile uses AI, it goes.

### 2.6 Learned pins

- Opus: learned pins off by default; manual "Pin" from a tool's menu. 50%.
- Fable: keep learned pins, place-aware. Habit is not touched by the place model. 60%.
- Astra: deliberate pins preferred; learned pins an opt-in experiment. Two windows can learn different positions
  (`ADR-0034:192`). AI-off removes an AI pin at once, even in an open window; safety outranks "waits for a new window".

Impact. The reserved-slot rule holds in all three. Opus and Astra count a learned change as weight the person did not
ask for; Fable counts it as habit. All keep "see why, unpin" and the revisit trigger (`ADR-0034:229-232`).

Leaning: manual pins by default; learned pins off or opt-in (Opus and Astra). The reserved-slot rule is settled.

### 2.7 Astra-only points worth carrying

- **General is the safe destination for unruled external links** (`09-browser-contexts-and-routing.md:89`, verified).
  Converting General in place is a departure; prefer a new Project space from selected tabs. Nobody else saw this.
- **Page Threads are provisional, no durable record** (`ADR-0024-note:26`, verified). "Browser with AI" loses its
  chats at session end, which may make the AI-only offer feel misleading.
- A Project may have more than one space (`DUNTON.md:101`, verified): "place" is not "the space owns the Project".
- Code Environments (Project) vs Development Sessions (page) are not one switch (`DUNTON.md:110`, *unverified*).

## 3. The founder's two scenarios under the leaning design

**"Browser with AI."**

1. Install. First paint: plain browser, `General · Personal` (`00-first-run-and-import.md:34-36`).
2. The first-run offer asks Frame and "Answers — AI replies when you ask". Tick Answers. Done. Projects are not named.
3. Frame at rest: tabs, address bar, space label, safety indicators. No AI button, no Project button.
4. On an article the site button offers "Read with Dunton"; select text → "Ask about this"; ⌘K "ask" → a page
   Thread that says it is not kept after the session (ADR-0024-note).
5. Nothing else about Projects shows, except the ⌘K row and, later, one capped Home line in a busy space.

**Months later: "Projects and AI".**

1. A space "House move" holds 9 tabs and 2 page Threads. Home says once: "Keep this space's tabs and notes
   together · Make this a Project…". Or the person clicks the space label. Or types "keep these tabs" in ⌘K.
2. One step: "New Project: House move · It holds this space's 9 tabs: …" → Make Project. Receipt with Undo
   (`core/frame.js:398-412`). If the space is General, the step makes a new Project space instead.
3. The label shows "House move". Project Home, drawer (⌘J), Knowledge and Project ⌘K rows exist for this space only.
   The Project inherits Answers and may set itself stricter. The 2 open page Threads can be filed.
4. Other spaces stay plain. Glance, Splits, pins, Settings: untouched. No preset moved, no "edited" badge.

## 4. What must change if the place model holds

**Docs**

- `docs/decisions/ADR-0034-browser-shape.md`: rewrite items 14 (Projects group → the lock), 16 (presets → Answers
  plus any "less" control), 17, 20; item 18 gains the Home-line exception; 19 stays; heft setups :217-222.
- `docs/features/browser-shape/README.md`: Projects master table (:58-69) → one lock row; preset columns (:46-55)
  go; :31 must say the lock is enforced, not presentation.
- `docs/sitemap/browser/08-browser-shape.md` :24-30, :36-37, :42-51; `00-first-run-and-import.md` :39-45;
  `12-create-profile.md` :42-46; `03-new-tab-project-home.md` gains the Home line beside New View.
- `docs/DUNTON.md:399-400` principle 14 ("through a preset"); `docs/product/16-heft-and-reach.md` setups :79-85
  and moments :205-206; `docs/soul/01-future-of-the-desktop-web.md` W-09 *(not read by any reviewer; check)*.

**Prototype (`.work/browser-redesign/one/`)**

- `core/API.md`: §5c extended with the lock and the AI place rule; :455-456 stale "Projects and AI" → "Answers".
  `core/dunton.js:12` comment says the same stale thing.
- `core/settings.js`: add `profile.projects` (allowed | never), the third `ai.answers` value; optional "less" row.
- `core/frame.js:398-412`: plain-click route, lock check, General exception, filing of open page Threads.
- `views/arrival/00-first-run.g.*`, `views/arrival/08-shape.g.*`, `views/identity/12-create-profile.g.*`,
  `ports/03-home.a.*` and their `.paths.js`.
- `scripts/ux/gone.cjs` (`16-heft-and-reach.md:262`): locked-Profile setup, plain space under "in Projects only".
  Astra also names measure/reach/verify/ledger scripts *(unverified)*.

## 5. Falsifiers

- **Place model:** fewer than ~7 in 10 blind testers find "Make this a Project…" for "keep these tabs for next week"
  within two minutes, even with the label click, ⌘K words and the Home line (all three). Or testers read a plain space
  beside a Project space as "Projects turned off" (Opus, Fable). Or a master labelled "Projects · hidden" wins a blind
  Heft/Reach pair (Opus, Astra).
- **Card = Answers only:** people who installed for "less" cannot get it in one click (Fable). Or "Tools: Fewer / All"
  reads as a mode name like "Just a browser" did (Fable). Or "Keep tools in menus" makes no felt difference, or is
  mistaken for stopping AI (Astra).
- **No new-spaces default:** a real population makes a Project of every space and would pay the empty-Project cost
  (Fable, Astra). Reverse, if added: it yields junk Projects people delete (Opus).
- **Lock in Settings only:** no early Profile uses it → remove (Opus). A child reverses it through Settings → it needs
  authority, not a row (Astra).
- **Home line:** it reads as a nag or stacks badly with New View (Astra); or cold-find passes without it (Opus).
- **AI in Projects only:** the three-value row makes people misjudge whether a Profile uses AI (Fable, ADR :229-232).
- **Manual pins default:** deliberate pins fail frequent pointer tasks while learned pins measurably raise Reach
  without unwanted change (Astra, Opus).
- **Provisional page Threads:** people expect chats to last, so the AI-only offer feels misleading until a
  Profile-local history exists (Astra).
