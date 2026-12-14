# Remember — Fable's answer to brief 3

## Opinion (read this first)

1. Keep the 10-31 place model. Change one thing: the verb. "Make this a Project…" becomes "Remember this space…". Memory is the only per-space switch.
2. Do not give every space a Tools menu, and do not give spaces presets. That moves ADR-0034's switch list one level down and doubles where a setting can live. Reach falls, Heft rises.
3. The other Project tools are not switches. They are rooms in the memory. They show by the reveal rule (ADR-0034 item 18) once a space remembers, and never before.
4. Presets stay per Profile. Two of them, plus the Answers tick. One new Profile default: "New spaces remember" (off, on for a research Profile).
5. Memory holds only what the person kept or accepted (ADR-0018). Never history. F-02 and RFC-0018 hold unchanged.
6. The person still sees the word "Project". It is the name of a space's memory once named. The switch is called "Memory", not "Knowledge".
7. If memory is per space, the Profile-level "Projects master" is redundant. Drop it. That is a change to the 11-03 amendment, and I say so below.
8. Confidence: 75% on 1–3 and 5; 60% on 4, 6 and 7.

## 1. Literal, merged, or other?

**A. Literal: every space is a Project.**
Day 1: every new space makes a folder, takes a name, and gets a Project page. The person who wanted a browser now has eight folders named "Space 3".
Week 2: captures land in the wrong "Project" because every space is one. Filing proposals (F-02, `docs/soul/02-strategic-forks.md:110-116`) have nothing to tell apart.
Month 6: disk is full of empty vaults; Projects that span two Profiles (`docs/decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md:702`) cannot exist. Rejected.

**B. Merged: every space can remember, with a Tools menu and presets per space.**
Day 1: the person meets a Tools menu with ten rows on their first space. Hick's law: ten choices before any payoff.
Week 2: the person has edited three spaces three ways and no longer knows which space has Sweep. Spatial memory breaks because the same menu looks different in each space.
Month 6: two places hold the same switch (Profile Settings and each space's Tools). "Why is Workshop off here?" has two answers. Rejected in this form. The root idea (memory is the one real switch) is right.

**C. 10-31 place model as is.**
Day 1: plain browser. Good.
Week 2: "Make this a Project…" is the only door. It reads as a mode, and it hides what the person gets: a memory. The founder's definition (memory is the headline) is not in the words.
Month 6: fine, but the research Profile has to repeat the gesture on every space, and the Projects master (ADR-0034 item 14) still asks a Profile-level question that 5c ruled out (`.work/browser-redesign/one/core/API.md:330-335`).

**D. What I favour: the place model with memory as the verb.**
Day 1: plain browser. The space label's menu has one quiet row: "Remember this space…". Nothing else.
Week 2: the person turns memory on in one space. It takes a name. It becomes a Project. Capture, files, Threads and the Project page appear in that space only, as the reveal rule allows.
Month 6: a research Profile has "New spaces remember" on, so every new space asks for a name and remembers. A plain Profile never does. One Project can still hold several spaces across two Profiles.

## 2. Memory default and privacy

- Default: off, per space, in every Profile. A Profile may set "New spaces remember" to on. That only pre-ticks a box the person still sees in New space.
- What is remembered: only what ADR-0018 lists — kept sources, accepted Memory, Decisions, Tasks, cited Run outputs (`docs/decisions/ADR-0018-project-knowledge-and-reviewable-automation.md:45-47`; `docs/GLOSSARY.md:659-664`). Never history, never open tabs, never what the person read.
- F-02 holds: capture is one gesture into a known place (`docs/soul/02-strategic-forks.md:104-108`). Memory on means "this space has a known place". Memory off means captures go to the Profile's General inbox, as today.
- RFC-0018 holds: observation is a separate, proposed, opt-in AI feature (`docs/rfcs/RFC-0018-transparent-observation-and-activity-log.md:5`, `:100`). Turning memory on never turns observation on. The Memory row says so in one sentence: "Keeps only what you keep."
- Privacy by place: a space that does not remember shows no capture button, so nothing can be kept by accident. That is stronger than today, where capture to the General inbox exists everywhere.

## 3. The tool tree, in words

Stand alone (page tools, any space): Lens reading, Glance, bangs, splits, Development Sessions. Page Threads need Answers.

Need memory (they are rooms in the same folder, not switches):
- Capture and Working Sets: they are the way things get into memory.
- Knowledge page (the search over memory). Vault: the folder on disk that memory lives in. Tasks: a kind of memory record.
- Connected services and Code Environments: Project records (`docs/DUNTON.md:110-115`). No memory, no record to hang them on.
- Shares: need memory and an account.

Need memory and Answers: Project Threads; the Steward's model-backed proposals (the Steward's clerical part, indexing and freshness, needs only memory — `docs/DUNTON.md:169-181`).

Need memory and Agent Runs: Agent Runs, Workshop (the agent workspace), Sweep.

So the tree is: Memory at the root. Under it, rooms that appear when the Project holds something for them (a file, a task, a Thread). AI rooms appear only when the Profile's AI switch is on. There is no row to flip for a room. The only switches are: Memory (per space), the Browser rows and AI rows (per Profile, ADR-0034 item 14), and a Project's "stricter" overrides on its own page (item 17).

## 4. Presets

- Per Profile only. Two: **Just a browser** and **Full browser** (every page tool on). Beside them, the Answers tick, as item 16 has it. The second preset no longer carries a Projects master, because there is none (see 7 below).
- Research Profile is not a third preset. It is Full browser + Answers + "New spaces remember" on. Three ticks on Create Profile. Fewer presets, same reach.
- Per-space presets: no. A space has one question ("Remember?") and a Project has overrides on its page. That is enough.
- "Custom" means "edited". Item 17 already defines it: the preset's name plus "edited", See changes, Reset. Keep it.
- Editing a preset: a switch change marks the Profile "edited". It never touches any space's memory. Moving preset later lists what will change and leaves every Project on disk (item 17).

## 5. Naming

- The person sees "Project". It is the name of a space's memory once named. Jakob's law: ChatGPT and Claude both call this a Project, and both put memory at its heart. Hiding the word would cost recognition for no gain.
- The switch is "Memory". The founder's own words are "project memory". "Knowledge" sounds like a wiki you read, not a thing that remembers you. One word for people: Memory. The glossary's "Project Knowledge" stays the name of the index underneath (`docs/GLOSSARY.md:659`); the page the person opens is called "Memory". Flag: this is two names for one surface. If that bothers us, rename the glossary entry, not the screen.
- The verb: "Remember this space…". Its one step: a name field, and the line "Holds this space's 4 tabs: Gmail, Calendar, Slack, GitHub" (5c already has this). Button: "Remember". Receipt: "Thesis remembers this space · Undo".
- The reverse: "Stop remembering". Never "Delete Project" on the same row.
- Joining: "Remember this space… → New memory / Thesis / Garden". One list, so a second space joins an existing Project without a second concept.

## 6. Spaces and Projects

- Not one-to-one. A Project may have many spaces and span Profiles (`docs/DUNTON.md:101-103`; `docs/decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md:702`). My model keeps that: memory on a space either starts a Project or joins one.
- Nothing in ADR-0004 breaks. Project stays the durable work boundary; Profile stays identity; a space stays a Browser Context that organizes. "Profiles isolate; spaces organize" holds (`docs/DUNTON.md:104`).
- What would break if they merged: a Project across two Profiles needs two spaces, one per Profile. One-to-one makes that impossible. And credentials would ride along with the Project, which `docs/DUNTON.md:92` forbids.
- Two Profiles, one Project, step by step: in Profile Work, a space remembers as "Thesis". In Profile Personal, the person makes a space, picks "Remember this space… → Thesis". The space label shows "Personal · Thesis". Memory is shared; cookies are not. The list offers only Projects this account can see; a Project never carries a Profile's sessions.

## 7. Turning memory off

- "Stop remembering" on the space label menu, in ⌘K, and on the Project page.
- The space becomes plain at once. Capture, the Project page, the ⌘K rows and the drawer go (5c, "off means gone").
- The Project and its folder stay on disk. Off hides, never deletes (ADR-0034 item 17, moving back). If this was the Project's last space, Home lists it under "Projects with no space", with Open and Delete. Delete is its own step with its own confirm.
- Undo: one exact reversal in the receipt, within 400 ms, focus returned (`docs/product/16-heft-and-reach.md:141`).
- Nothing in memory is lost by stopping. Nothing is remembered after stopping.

## 8. AI

- Answers and Agent Runs stay per Profile, per ADR-0034 items 2, 3, 5, 6, 7, 9, 10. Profile is the limit; a Project can only be stricter; off means gone; the Runtime fails closed.
- In a space with no memory and Answers on: page Threads and Lens AI, nothing remembered. Answers has no memory to read.
- In a space that remembers, with Answers on: Answers reads that Project's memory and nothing else. That is the founder's definition made concrete. The Thread header says "Using Thesis memory".
- A Project's stricter override lives on its page ("No AI in this Project"), as item 17 allows. No AI switch appears on the space label.
- Turning memory on never turns AI on (item 8, item 10). Turning AI on never creates memory.

## 9. The founder's scenarios, under my design

**Browser with AI.** Create Profile: Just a browser, Answers ticked. Every space is plain. Page Threads work. No space remembers. No folder exists. Settings shows no Project rows. Done.

**Browser with AI, then months later Projects and AI.** The person right-clicks the space label. "Remember this space…" is there (it is one row, not a tool, so it is not hidden by any preset). They type "Thesis", press Remember. The label reads "Work · Thesis". Capture appears on the site button. The Project page opens on Home. The next Thread says "Using Thesis memory". No Settings visit. No preset change. One question answered.

**A heavy research Profile.** Create Profile: Full browser, Answers ticked, "New spaces remember" ticked. Agent Runs on in Settings, as ADR-0034 keeps it. Each New space asks for a name with Remember pre-ticked; the person can untick it for a scratch space. Every remembered space gets capture, Memory, Threads, Sweep, Workshop as the reveal rule shows them. Tools do not fill the screen, because nothing is on the frame at rest beyond the label (item 15).

## UX and design impact

- Questions a person must answer: plain Profile, zero. Any Profile, one per space they want remembered. Research Profile, one extra tick at Create Profile. The merged proposal asks a preset question per space plus a tree of switches. Mine asks one.
- Heft: at rest the frame is unchanged (item 15). The space label gains one menu row. No Tools menu, no toolbar. The merged proposal adds a menu of ten rows to every space.
- Reach, for "I want this space to remember": Steps 1 (right-click label), In place full, Words "Remember", Undo full, Backstop by "remember", "project", "memory", "keep". Should score 80+. For "why did this space stop remembering": the Project page says "Stopped 3 Nov · Undo".
- Hick: one row beats ten. Jakob: "Project" and "Memory" are the words every AI product uses. Tesler: the complexity of twelve tools stays, but it lives in one place (Profile Settings) and reveals by context, so the person never meets it as a list. Fitts and spatial memory: the label menu is the same in every space; only one row changes state.
- Recognition over recall: the person never has to recall which tool is on where. They look at the label: a name means it remembers.
- Discovery: the palette lists every tool that is on (item 18 floor). "Remember this space" is also a ⌘K row in a plain space.
- Identity and safety: unchanged; the label keeps Profile first, Project second.
- Privacy: nothing remembers unless named. Nothing observes unless RFC-0018 is on. Stopping hides, deleting is separate.

Screens that change:
- Space label and frame: menu row "Make this a Project…" becomes "Remember this space…" / "Stop remembering". Label shows "Profile · Project" when remembering.
- Space Tools menu: none. Do not build it.
- New space: name field plus "Remember this space" tick, default from the Profile.
- Create Profile: Just a browser / Full browser, Answers tick, "New spaces remember" tick.
- First run: unchanged (Just a browser, all AI off, never blocks).
- Settings: the Projects master row goes. A "Memory" section: new-spaces default, "What memory keeps" (one paragraph), the list of Projects with Open and Delete.
- ⌘K: "Remember this space", "Stop remembering", "Open Thesis memory".
- Home: plain unless the space remembers; then the Project's Home sections, as 5c.
- Project page: a "Memory" room (search), and the "stricter" AI override.

The change to the 11-03 amendment: items 14 and 16 name a Projects master and a "Browser and Projects" preset. If memory is per space, that master is the global switch 5c ruled out, wearing a new name. Drop it. The Projects rows (Workshop, Vaults, Knowledge) become rooms, not switches. Item 17's "a Project may override" stays. I am 60% sure on this; the brief says reviewers already rejected the amendment, which raises my confidence a little.

## What would change my mind

- Evidence that people want Sweep or Workshop in a space that does not remember. Then memory is not the root, and the tree needs a second root.
- A Cold find test where "Remember this space…" is not found but "Make this a Project…" is. Then keep the old verb and put "memory" in the row under it.
- Proof that per-Profile "New spaces remember" leads to many empty Projects on disk within a month. Then make it a prompt, not a pre-tick.
- A reason a Project must exist without any memory (a pure file Vault, say). Then "Project" and "Memory" are two things, and the switch must say so.
- A blind reviewer who reads "Memory" as "Dunton watches me". Then call the switch "Keeps" or "Project memory" and test again.
