# Study brief: what Dunton should learn from Strawberry Browser (2026-11-04)

You are one of five analysts (two Opus, two Fable, one Astra). Each has a lens and writes alone; one
person merges after. Go deep: this is a study, not a skim.

## The founder's words (verbatim)

"This is Strawberry Browser. Very much in the direction that I envision for Dunton, but still different.
I like a lot of their ideas. Let's learn how they do it. We should steal a lot of them from them. Do a
deep analysis on them. I like how Chats, Skills, Routines, agents, projects, files become first
citizens in this browser. It can also make things."

## The material

Ten screenshots of Strawberry, dark theme, in `inspiration/strawberry/` (repo root
`/Users/afurculita/Developer/dunton`). Look at every one at full size; the text is small. What they
show, roughly:
- `chat-page.png`: a chat with the companion "Ari" ("Evening chat with Alex"); a right panel with
  General (the companion, Connect apps), Files ("Work in a folder"), Credits; a follow-up box.
- `23.05.46`: Chat History (filters: Unread, Needs input, Archived, Routines, Companion).
- `23.07.47`: Routines: Calendar / All routines / Run history; "Suggested for you" routines; a week
  calendar; App triggers; an empty state with a video.
- `23.08.00`: Library (My Workspace): Artifacts / Projects / Companion files / All files.
- `23.08.43`: New tab: the companion's avatar, a prompt box ("I want to create a project for…"),
  chips Create · Skills · Meetings · Apps · Help, "Some ideas for you", "Your first month in Strawberry".
- `23.08.54`: Skills: My skills / Shared with me / Official Skills; Create Skill.
- `23.09.04`: Apps: connected apps (GitHub, Google), Essentials, Productivity, Sales & CRM; Add Custom MCP.
- `23.09.17`: Library › All files, with browser profiles and folders in one list.
- `23.10.16`: Settings › Memory: "Dreams: every night, your companions go through the day's notes…".
- `23.10.48`: Settings › AI Provider: "ChatGPT in Strawberry", allowance, accounts.
- Everywhere: a left sidebar with a grid of pinned sites, then New Tab · Chat History · Routines ·
  Library · Apps · Skills · Meetings, then Chats, then Tabs; tab-group folders across the top.

You may also use what you know of Strawberry from your own knowledge; say when you do, and do not
present a guess as an observation.

## Dunton today (read only these, in parts)

- `docs/decisions/LOG.md`, the 2026-11-04 Decisions section (~60 entries). It is the current design.
- `docs/features/browser-shape/README.md` (the charter): skim the tables.
- ADR titles to know they exist (read a section only if you need it): ADR-0013/0014 (Make, Crafts),
  ADR-0025 (Library), ADR-0033 (Run permissions), ADR-0034 (browser shape, progressive discovery),
  ADR-0035 (a Project's parts: Knowledge, Skills, Connections, Runs; no Agents object), ADR-0036
  (signed-in sites as Connections, sensitive-site guards, making Skills).
- The live prototype: https://claude.ai/artifact/WLoU8vbh2sU8U25ufipNBc (do not open its files; another
  builder is editing them).

In one paragraph: Dunton is a Mac browser for work that lasts weeks. Tabs come and go; what you keep
stays, in spaces. A space can become a Project, which has Knowledge (with Instructions), Files,
Skills, Connections and Runs, plus Chats (saved questions and answers). Answers can be off for a
whole Profile; Agent Runs (anything that works on its own, including Scheduled Runs) is off by default
and turned on only in Settings. The golden rule is progressive discovery: nothing heavy at rest, things
offer themselves where they help. Never on screen: AI, Steward, Agents (except "Outside agents"),
Thread, Sweep, Connectors, magic, workspace, "tools" for setup items.

**The tension to face, not dodge.** Strawberry puts Chats, Skills, Routines, Apps, Library and
Meetings in the sidebar at rest, and a companion with a face on the New tab. Dunton decided the
opposite (quiet at rest, no persona). The founder now says he likes Strawberry's first-class objects.
Say clearly which Dunton decisions each idea would change, and propose the version that gets the
benefit with the least loss. Do not assume the old decisions win, and do not assume they lose.

## Your lens

Given in your prompt. Stay in it; the others cover the rest.

## Output

One file, `<your folder>/analysis.md`, at most 1,600 words:
1. **In five lines**: what Strawberry gets right that Dunton lacks, and the one idea to steal first.
2. **How they do it**: for each surface in your lens, what is on screen, what it implies about their
   model, and why it works or does not. Cite the screenshot.
3. **Steal list**, ranked, at most 10. Each: the idea · how it looks in Dunton, in Dunton's words ·
   which Dunton decision or ADR it changes (or "none") · effort S/M/L.
4. **Do not steal**: one line each, with why.
5. **Questions for the founder**: at most 3, each a real either/or that changes the design.

Write nowhere else. Do not edit any doc or prototype.
