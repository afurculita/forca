# Brief 4: When answers are on — Knowledge, Skills, Connectors, Agents

You are one of three independent reviewers (Opus, Fable, Astra). Work alone. In `.work/shape-presets/`,
read only this brief and `remember-synthesis.md`. Do not read any other file in that folder. Write plain
English: short sentences, one idea each, no jargon shorthand. Name real things (files, screens, settings).

**Write your answer to the file named at the bottom of this brief, under "Your output file".**

## This is a brainstorm

The founder does not know the answer. Explore every option, including ones not listed here. Then give
your own opinion and say how sure you are. Disagree with anyone, including the founder, when you can
show why. Analyse the impact on UX and design (screen weight, how a person finds each thing, first-run).

## Where we are (2026-11-04)

- Spaces are the only thing a person sees. A space menu item, **"Set up this space…"**, turns parts on
  and off. Built-in starting sets are called **kits** (Browse, Research, Build, Banking); people can save
  their own kits. A sub-space can follow its parent; a new space can copy another space's setup.
  Banking means its own Profile, because spaces in one Profile share cookies, passwords and extensions.
- **Knowledge is the heart of a Project:** "the project memory" (founder). What you find, note and decide
  is kept and searchable. Everything in the space, Answers included, works from that memory.
- We stopped calling the parts "tools": the word clashes with the tools an AI model calls.
- Two Profile-level masters (ADR-0034): **Answers** (a model replies when you ask) and **Agent Runs** (a
  model works on its own: Runs, Scheduled Runs, outside agents). Off means gone. A space can only be
  stricter than its Profile. The interface word list (`.work/browser-redesign/kit/vocabulary.json`) bans
  "AI", "Persona", "Steward", "Cast", "workspace", "magic" and others on screen.

## The founder's question

> When AI is on, Knowledge management, Skills management and Connectors become essential parts — maybe
> also Agents management? Should we call them Agents? Or another thing? How to make them distinct and
> powerful?

## What already exists in the docs (read these; quote line numbers)

- `docs/GLOSSARY.md`: **Skill** (~line 778: a declared procedure; requests authority, never grants it;
  declarative, not plugins), **Steward** (~797: the resident Project agent), **Worker** (one bounded
  Run), **Run**, **Run Context**, **Memory** (~683), **Project Knowledge** (~659), **Agent Runs** (~142),
  **Persona** (UI name "Sign-in"), **Knowledge Domain**. There is no Connector entry.
- `docs/features/agent-control-surface/`, `docs/features/provider-conversations/`,
  `docs/features/scheduled-runs/`, `docs/features/browser-agent-runs/`, `docs/features/project-threads/`,
  `docs/features/knowledge-domains/`.
- ADR-0008 (integrate agent harnesses), ADR-0033 (run permission modes), ADR-0024 (central Project
  Threads), RFC-0013 (Dunton protocol), `docs/DUNTON.md`.
- Reference the founder showed: Claude's project panel (Instructions, Context/Files, Memory, Scheduled,
  Connectors) and its composer "+" menu (Upload files, Skills, Connectors, Design system, Research,
  Memory).

## Questions to explore

1. What are the essential parts when answers or agents are on? Is the founder's list (Knowledge, Skills,
   Connectors, Agents) right? What is missing (Instructions? Permissions? Schedules? Models)?
   What is the difference, in one plain sentence each, that a person would feel?
2. **Naming.** Should "Agents" be the on-screen word? Weigh: Agents, Helpers, Assistants, Runs, Crew,
   Workers, Roles, named characters, or no noun at all (verbs: "Hand this off"). Same for Skills
   (Skills, Recipes, Routines, Playbooks, How-tos) and Connectors (Connectors, Connections, Accounts,
   Sources). Check each against the existing glossary and the banned list. Say which names collide.
3. **Distinct.** How do four parts stay four, not a soup? One mental sentence per part (for example:
   Knowledge = what it knows; Skills = how it does things; Connectors = what it can reach; Agents = who
   does the work). Does that hold under real use? Where do they blur (a Skill that calls a Connector;
   an Agent that is just a Skill plus a schedule)?
4. **Powerful.** What makes each one worth having over Claude/ChatGPT projects? Think about the
   browser's unique position: it sees pages, holds sign-ins, has the Profile boundary, runs locally.
   Composition: can an agent be "a Skill + some Knowledge + some Connectors + a schedule"? Can Skills
   and agents be shared across spaces, copied in kits, followed by sub-spaces? What is per space vs
   per Profile vs global? What security limits must hold (a Connector in Banking; an agent that reads
   one space's memory but not another's)?
5. **Where they live and how they show.** Inside "Set up this space"? A Project page section? A Profile
   settings page ("Your skills", "Your agents")? The composer "+" menu? ⌘K? Progressive discovery is
   a golden rule: tools wait, the screen rests. When does each part first appear to a new person?
6. Does this change kits (a Research kit that ships with a "Cite sources" skill)? Does it change the
   "No answers here" switch?

## Output

A ranked recommendation with a confidence level, the naming table with collisions marked, the four (or
N) one-line definitions, a sketch of where each lives on screen (plain text, short), the security rules,
and the 3 biggest risks. Under 1,500 words.

## Your output file

Opus: `.work/shape-presets/agents-opus.md` · Fable: `.work/shape-presets/agents-fable.md` ·
Astra: `.work/shape-presets/agents-astra.md` (Astra: put your whole answer in your final message; it is
captured to that file).
