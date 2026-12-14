# Opus · "Every space can remember" — tools and presets per space

## My opinion (about 75% sure)

1. Keep the 10-31 place model. Change the door: the verb is **"Remember this work…"**, an action with a receipt, not a switch in a Tools menu.
2. What it makes is still a Project. The person sees the word once: on the Project page, and in the space label ("Onboarding redesign · Project"). The tool is **Knowledge**, never "Memory", because Memory already means one accepted statement (`docs/GLOSSARY.md:683`).
3. Reject the literal idea ("every space is a Project"). It breaks ADR-0012, puts a folder on disk for every space, and turns "Project" into a word that means nothing.
4. Reject presets per space. Keep the two Profile presets plus the AI choice. Add one Profile default: "New spaces remember". New spaces then start as Scratch Projects, and an empty one archives itself.
5. Most Project tools need no switch of their own. Once a space remembers, the reveal rule shows them when the moment calls (ADR-0034 item 18). Only AI keeps real switches.
6. "Stop remembering" unlinks the space and keeps the folder. Undo puts the link back. Deleting a Project is its own, separate act.
7. Remembering is only explicit capture: what you keep and what you write. It never means watching. RFC-0018 observation stays its own AI switch.

## 1. Literal, merged, or other?

**A. Literal: every space is a Project.**
- Day 1: every new space makes a folder and a Project. It works. Nobody notices yet.
- Week 2: Finder shows 9 Project folders. Six of them are empty ("Shopping", "Banking"). ⌘K has a Project row for each one. Grants and Shares can now point at "Banking".
- Month 6: "Project" means "space". The word no longer marks the work that matters. Re-entry, the north star (`docs/DUNTON.md:375`), gets worse, because every space now looks like work to come back to.
- What breaks:
  - ADR-0012 says a space's Project link is fixed for its whole life (`docs/decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md:84`).
  - A Project may have many spaces, and a Profile may serve many Projects (`docs/DUNTON.md:101-102`).
  - F-02 warns that empty containers have no payoff (`docs/soul/02-strategic-forks.md:84-86`).
- Verdict: **reject.**

**B. Merged: "Every space can remember".** Memory is the root switch. Tools hang under it. There are four presets per space.
- Day 1: a new person opens the space's Tools menu and sees a tree of switches: Memory, then files, tasks, Threads, Sweep, Workshop, Steward. That is 7 or more choices before they have kept anything. Hick's law counts against it.
- Week 2: they turn Memory on in "Thesis", then off again. What happened to the 40 captures? A switch suggests nothing is lost. The truth is that a store was unlinked. The switch says less than what really happened.
- Month 6: the Research space has preset "Research, edited". The Build space has "Build, edited". The Profile default is "Browse". Three badges and three See-changes lists, at the space level. The ux4 review already scored Settings 3 of 5 for scope chips like "Only in Studio" (`.work/browser-redesign/one/review/ux4/fable-afternoon.md:20`). This adds more of them.
- What it gets right: the person sees only spaces until they choose. Knowledge is the root. Page tools work everywhere. A Project can still span several spaces.
- Verdict: **keep the idea, reject the shape** (a switch tree plus presets per space).

**C. The 10-31 place model as written** (`.work/browser-redesign/one/core/API.md:330-349`).
- Day 1: a plain browser. Good.
- Week 2: "Make this a Project…" sits on a right-click and in ⌘K. The words are about the container, not the benefit. A person who wants "keep my research" will not search for "Project".
- Month 6: works well for people who found it.
- Verdict: **right model, wrong words.** Its in-place change also conflicts with ADR-0012:84 (see § 6).

**D. My pick: C plus a benefit verb, plus one Profile default.**
- Day 1: a plain browser. One question at Profile creation, the existing card (ADR-0034:135-157).
- Week 2: they type "remember", "keep" or "save research" in ⌘K. Or they right-click the space. Either way they find "Remember this work…". There is one step and a receipt with Undo.
- Month 6: Projects exist only where the person chose them, plus Scratch Projects from the Profile default. Empty Scratch archives itself (`docs/GLOSSARY.md:774-776`).

## 2. Memory default and privacy

- **Off by default** for every new space, in every preset. Turn it on in two ways:
  - an explicit act ("Remember this work…"), or
  - the Profile default "New spaces remember", which the person ticks themselves.
- **What is remembered:** only what F-02 already allows. That is:
  - captures (one gesture into a known place, `docs/soul/02-strategic-forks.md:104-108`),
  - notes and Decisions the person writes,
  - files they put in the Vault,
  - the tabs the step names ("It holds this space's 4 tabs").
  - It never includes history, other visits, or page content the person did not keep.
- AI-made memory stays a proposal until a person accepts it (`docs/DUNTON.md:337-339`).
- **Turning memory on starts no watching.** Observation (Activity detection, Browsing journal) is RFC-0018's own pair of AI switches. It is still Proposed (`docs/rfcs/RFC-0018-transparent-observation-and-activity-log.md:13-24, 44-48`).
- Even a "research" setup never turns observation on. Mixing them would make "remember" mean "watch". That is exactly the surveillance shape F-02 rejects (`docs/soul/02-strategic-forks.md:88-92`).
- **The step says it in one line:** "Dunton keeps what you capture here. It does not record your browsing."

## 3. The tool tree (dependencies in words)

- **Stand alone (any space):** Lens reading, Glance, bangs, splits, Library, attention controls, Development Sessions.
- **Need Answers (any space):** page Threads, Lens AI, Sweep, provider conversations (`docs/features/browser-shape/README.md:76-83`). Sweep is an Answers feature, not a Knowledge one.
  - I disagree with the merged proposal here. Sweep can run in a plain space.
  - Its result works like a page Thread: temporary, with "Keep in a Project…".
  - Putting Sweep under Memory would hide a research tool from exactly the person who has not yet decided to remember.
- **Need a Project (Knowledge is the root):**
  - Capture and Working Sets.
  - The Project page.
  - Knowledge search and review.
  - Tasks and Decisions.
  - The Vault folder. The folder *is* the Project's storage. Knowledge is the index over it (`docs/GLOSSARY.md:441-445, 659-664`).
  - Workshop (Artifacts).
  - Code Environments (a Project record, `docs/DUNTON.md:110-118`).
  - Connected services, bound per Project.
  - Shares.
- **Need a Project and Answers:** Project Threads (page Threads filed into the Project), Sweep results saved into the Project.
- **Need a Project and Agent Runs:** Steward, browser agent Runs, Scheduled Runs (`docs/features/browser-shape/README.md:85-94`).
- **Need Code Environments:** Coding Runs (and Agent Runs).

So there are three roots: the Project, Answers and Agent Runs. Only the two AI roots need real switches (off means gone, fail closed).

Inside a Project, the other tools need no switch at all. They live in slots that already exist: the Project button, the Project page and ⌘K. They show up when the moment calls (ADR-0034:178-193). One example: Code Environments are offered when a loopback dev origin is open.

Shares, Outposts and Team Knowledge stay one-by-one switches, because they send data off the device.

## 4. Presets

- **Keep the two Profile presets and the separate AI choice** (ADR-0034:135-157). Their names under the place model:
  - **Just a browser**, and
  - **Browser and tools** (Lens, Glance, splits, learning).
- Neither preset decides about Projects any more. The place decides that.
- **Add one Profile setting, not a preset:** "New spaces remember" (off by default).
  - When on, New space shows a ticked line: "Remember this work".
  - The new space starts as a Scratch Project.
  - If it stays empty for 14 days, it archives itself, with a notice and Undo.
  - This is the "heavy research Profile" lever.
- **No presets per space.** Reasons:
  - The tools inside a Project do not need presets, because they appear in context.
  - What differs between spaces is real data (a folder, Grants), not a look.
  - It would multiply the test grid. Today that grid is presets × AI choice (ADR-0034:215-220). Per-space presets add × spaces × "edited".
- **"Custom"** means what it already means: any switch changed after a preset. The Profile shows "edited", See changes and Reset (ADR-0034:159-174).
- **Editing a preset** only marks it "edited". It never moves other Profiles. Undo is one exact reversal.
- **If the founder still wants per-Project starting points**, add them later as Project *templates* inside the "Remember this work…" step:
  - the choices are "Start from: Blank · Research · Build", collapsed by default;
  - a template fills Knowledge (a definition of done, starter Decisions). It does not set switches.
- Confidence that presets per space are wrong: 70%.

## 5. Naming

- **Verb:** "Remember this work…" in ⌘K and on the space's right-click. It replaces "Make this a Project…".
  - ⌘K also finds it by "project", "keep", "save research", "memory" (the Reach Backstop, `docs/product/16-heft-and-reach.md:136-143`).
- **Noun:** Project. After the act, the space label reads "Onboarding redesign" with a small "Project" caption on the Project page and in the receipt.
  - Why keep the word: ADRs, Grants, Shares, export and support all need a noun.
  - "A remembering space" is not a noun anyone can say aloud.
- **Tool:** Knowledge. "Memory" in the glossary is one reviewed statement (`docs/GLOSSARY.md:683-689`). Calling the whole store "Memory" would make "accept this Memory" mean two things.
  - The founder's sentence "it's the project memory" can be the Project page's subtitle: "What this Project remembers".
- **Reverse:** "Stop remembering here…" (unlink). Delete: "Delete Project…", only on the Project page.

## 6. Spaces and Projects

- **Not one-to-one.** Keep N spaces to 1 Project (`docs/DUNTON.md:101-102`, ADR-0004:29).
- **What breaks if they merge:**
  - A Project could no longer cover Work and Personal identities. ADR-0004's main gain, "Projects can use shared identities without multiplying profiles", becomes "a Project per Profile".
  - Routing rules that send links to a Profile's General space stop meaning anything (ADR-0012:346-352).
- **Conflict to surface (Rule 7):** ADR-0012:84 says a live Context's Project link never changes. Creating a Project's first space "creates a new Context". Two things contradict it:
  - the 10-31 "makes it in place" (`API.md:338-342`), and
  - any switch-style "turn memory on".
  - Pick one. My pick: amend ADR-0012 to allow exactly one change, from no Project to a new Project, with a receipt. The identity, cookies and Profile stay the same, so no security boundary moves. Unlinking is the reverse. Moving to a *different* Project still makes a new Context.
- **One Project across two Profiles:**
  - In the second Profile, ⌘K "Remember this work…" offers "Add to: Onboarding redesign (Work)".
  - This row shows only when Projects already exist, so day 1 still has zero extra choices.
  - The space keeps its own Profile. Only Project context crosses, never credentials (`docs/DUNTON.md:90-92`).

## 7. Turning memory off

- **"Stop remembering here"** unlinks this space. Its tabs stay. The space becomes plain. The Project, its folder and its Knowledge stay on disk. The Project is still in ⌘K and in the Library under Projects.
- **Undo** in the receipt puts the link back, exactly as it was.
- **Later:** re-link the space through "Remember this work… → Add to: Thesis".
- **If it was the Project's last space**, the receipt says so: "Thesis has no space now. It stays in your Library."
- **The tools:** Project tools vanish from this space (the place rule). They are not switched off for the Profile.
- **Delete** is separate. It lives on the Project page, offers export first, and moves the folder to the Trash so it can be recovered. This follows ADR-0034's "off hides, it never deletes" (ADR-0034:171-174).

## 8. AI

- **Unchanged rules:**
  - The Profile is the limit. A Project can only be stricter (ADR-0034:55-59).
  - Off means gone (66-69).
  - Fail closed.
- **The "Remember this work…" step asks nothing about AI.** The Project inherits the Profile's AI. The Project page has one row: "AI here: Same as Profile · Off for this Project". It never shows "On" when the Profile is off.
- **Answers:** in a remembering space, page Threads become Project Threads that answer from Knowledge only (the founder's definition). In a plain space they stay page Threads.
- **Agent Runs:** still a Settings choice only. No preset, card or template turns it on (ADR-0034:151-152). The Steward appears only when the space remembers *and* Agent Runs is on.
- **No Project, no Knowledge-based AI.** A plain space's AI sees only the page or selection it was asked about.

## 9. The founder's scenarios (under D)

**"Browser with AI".**
1. Create the Profile. The card shows "Just a browser" and the "Answers" checkbox. The person ticks Answers. That is one question.
2. On the first day of browsing: page Threads and Lens AI are on pages. There is no Project word, no Project button, no drawer.
3. They capture nothing. Bookmarks go to the Library (`docs/DUNTON.md:94-97`).

**"Browser with AI, then months later Projects and AI".**
1. Months in, a page Thread about a trip gets long. The Thread's own menu offers "Keep in a Project…" (ADR-0024-note). The person also finds "Remember this work…" by typing "keep" in ⌘K.
2. One step: name (taken from the space), "It holds 5 tabs and this Thread", and the privacy line. They press "Remember".
3. The receipt has Undo. The space label now shows "Japan trip". The Project button appears. Knowledge holds the Thread and the 5 tabs.
4. Answers in this space now answers from Knowledge. Nothing from the past months is filled in on its own.
5. The other spaces stay plain.

**"A heavy research Profile".**
1. Create Profile "Research". The card shows "Browser and tools" and ticks Answers. In Settings, the person turns on "New spaces remember".
2. New space opens with "Remember this work" already ticked. They name it "Sleep and memory papers". It is a Scratch Project.
3. Sweep across open tabs gives a cited result. "Keep" puts it into Knowledge.
4. Week 3: two Scratch spaces held nothing. Each archives itself with a notice and Undo.
5. Month 2: they add a space in their Work Profile to the same Project.

## UX and design impact

| Measure | B (merged) | D (my pick) |
| --- | --- | --- |
| Questions before value | Profile preset + per-space preset + tool tree | 1 (the Profile card); 1 more only when they choose to remember |
| Mental model | "Spaces have tool sets" | "A space is a browser until I ask it to remember" |
| Heft at rest | Same frame; adds a Tools menu per space | Same frame; nothing added (principle 14, `docs/DUNTON.md:397-407`) |
| Reach: "keep my research" | Tools menu → Memory switch: 2 steps; the word "Memory" is fine | ⌘K "keep" or right-click: 1 step; Backstop full |
| Reach: "why is Sweep missing?" | Hidden under Memory: fails Cold | Shown with Answers in any space |
| Hick | Tree of 7 or more | One verb; tools appear in context |
| Jakob | Settings-like tree, as in Arc space settings | Like "Save to…" / "Add to folder" |
| Tesler | Person manages dependencies | System holds the tree |
| Undo | Switch off/on; what happens to data is unclear | Receipt Undo; unlink keeps data |
| Identity / safety | Unchanged | Unchanged; Profile always in the label |
| Privacy | "Memory on" can sound like watching | Says "captures only", one line |

**Screens that change (D):**
- **Frame and space label:** the Project name when the space remembers. No change otherwise.
- **The space's right-click:** "Remember this work…" and "Stop remembering here…".
- **New space:** one checkbox, shown only when the Profile default is on.
- **Create Profile and first run:** the card renames "Browser and Projects" to "Browser and tools" and keeps the Answers checkbox.
- **Settings, Profile:** "New spaces remember". Settings, Project page: the AI-stricter row and Delete.
- **⌘K:** the verb and its synonyms, and "Add to…" rows when Projects exist.
- **Home:** plain in plain spaces. Project sections when the space remembers.
- **Project page:** the subtitle "What this Project remembers", and Knowledge first.
- **No per-space Tools menu.**

## What would change my mind

- **Toward B:** blind first-afternoon reviews where people look for a "tools for this space" menu and miss the right-click and ⌘K verb. That would mean a Cold-find failure for "Remember this work…" at both widths.
- **Toward per-space presets:** evidence that people want different *page* tools per space (Lens on in Research, off in Banking) often enough to beat the cost of the test grid. Project overrides (ADR-0034:171-174) may already cover this.
- **Toward the literal idea:** a lazy folder (made on first capture) plus Scratch auto-archive that keeps Finder and ⌘K clean in a month-6 test, *and* an ADR-0012 rewrite the security review accepts.
- **Against "Project" as the visible noun:** user tests where "Project" makes people think of tasks and deadlines and they refuse to use it for a trip or a hobby. Then the noun could be the work's own name, and "Project" would live only in docs.
