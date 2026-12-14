# Brief 3: "Every space can remember" — tools and presets per space

You are one of three independent reviewers (Opus, Fable, Astra). Work alone. In `.work/shape-presets/`,
read only this brief. Do not read any other file in that folder. Write plain English: short sentences,
one idea each, no jargon shorthand. Name real things (files, screens, settings).

**Write your answer to the file named at the bottom of this brief, under "Your output file".**

## This is a brainstorm

The founder does not know the answer. Explore every option, including ones not listed here. Then give
your own opinion and say how sure you are. Disagree with anyone, including the founder and the earlier
proposals, when you can show why.

## Where we are (2026-11-03)

- **10-31 ruling, "Projects are a place, never a mode"** (`.work/browser-redesign/one/core/API.md` § 5c,
  lines 330–349). No global Projects switch. A plain space is a plain browser. "Make this a Project…"
  turns one space into a Project. Blind reviewers had found the old global "Show Projects" switch
  confusing (`.work/browser-redesign/one/review/ux4/fable-afternoon.md` item 1).
- **The founder's definition of a Project (2026-11-03):** Knowledge is the most important part: "it's
  the project memory". A Project is one goal with its own searchable memory; its tools, and AI if on,
  work from that memory and nothing else. Re-entry is a benefit, not the headline.
- **Docs:** `docs/DUNTON.md` (Core object model ~line 78, Project contents ~line 207, principles ~369);
  `docs/GLOSSARY.md` (Project, Project Knowledge); ADR-0004 (Profile / Project / View / Run), ADR-0012
  (spaces: "Profiles isolate; spaces organize"; a Project may have more than one space), ADR-0034
  (Browser Shape, AI switches, and an 11-03 amendment that the reviewers rejected), F-02 in
  `docs/soul/02-strategic-forks.md` (explicit capture), RFC-0018 (observation is opt-in).
  Project-only tools today: Project page, capture and Working Sets, Knowledge, Project Threads, Steward,
  Agent Runs, Sweep, Workshop, Vault (files), Code Environments, connected services, Shares.
  Page tools that work anywhere: Lens reading, Glance, page Threads, bangs, splits, Development Sessions.

## The founder's new idea

> Why not have all the spaces be Projects? Why not expose everything a Project has as tools, and the
> user can enable them when they want? We can give presets to the user maybe?

## One merged proposal on the table (judge it; do not assume it is right)

"Every space can remember." The person only sees spaces. Each space has a Tools menu. **Memory
(Knowledge)** is the root switch, off by default; turning it on creates the folder and the space takes
the work's name (the word "Project" may appear here, or never). Other Project tools hang under Memory
and need it: files, tasks, Threads, Sweep, Workshop, Steward, code environments. Page tools stay
available everywhere. **Presets per space** (Browse: no memory · Research: memory, Thread, Sweep ·
Build: memory, files, code environments, dev sessions · Custom), with a Profile default for new spaces.
Underneath, one Project may still span several spaces.

Known objections to the literal idea: memory on everywhere breaks explicit capture and privacy; tools
depend on memory, so they are a tree, not a flat list; a folder per space clutters disk; "space =
Project" one-to-one breaks Projects that span Profiles and spaces.

## Explore all of these

1. **Literal, merged, or other?** Every space a Project; every space can remember; the 10-31 place model
   as is; anything else. Day 1, week 2, month 6 for each.
2. **Memory default and privacy.** Off by default? On for some presets? What exactly is remembered
   (only explicit captures, or more)? Square it with F-02 and RFC-0018.
3. **The tool tree.** Which tools need memory, which need files, which need AI (Answers / Agent Runs),
   which stand alone. Draw the dependencies in words.
4. **Presets.** Which ones, how many, their names, per space vs per Profile default, what "Custom" means,
   what happens when a person edits a preset.
5. **Naming.** Does the person ever see the word "Project"? Is the tool called "Memory" or "Knowledge"?
   What is the verb ("Make this a Project", "Turn on memory", "Remember this work")?
6. **Spaces and Projects.** One-to-one or not? What breaks in ADR-0004 / ADR-0012 if they merge? How does
   one Project span two Profiles under this model?
7. **Turning memory off.** What happens to what was remembered, to the folder, to the tools? Undo?
8. **AI.** How the Answers and Agent Runs switches sit inside this; ADR-0034's AI rules still hold
   (Profile is the limit, a Project can only be stricter, off means gone, fail closed).
9. **The founder's scenarios.** "Browser with AI"; "browser with AI → months later Projects and AI";
   and "a heavy research Profile". Walk each step by step under your favourite design.

## UX and design impact (required for every option you favour or reject)

Mental model and number of questions a person must answer; Heft (weight at rest) and Reach (finding a
setting at its moment) per `docs/product/16-heft-and-reach.md`; Hick, Jakob, Tesler, Fitts / spatial
memory, recognition over recall; discovery; undo; identity and safety visibility; privacy. Which screens
change: frame and space label, the space's Tools menu, New space, Create Profile, first run, Settings,
⌘K, Home, the Project page.

## Output

At most about 250 lines. Start with your opinion in at most eight lines. One section per question.
End with "What would change my mind". Cite files as `path:line`. Change no other file.

## Context economics

Grep before opening a file. Line ranges only. Never re-read a file. No `apps/`, `packages/`, `spike/`.
Under 25 tool calls.

## Your output file

`.work/shape-presets/remember-<your name in lower case>.md` — that is `remember-opus.md`,
`remember-fable.md`, or `remember-astra.md`.
