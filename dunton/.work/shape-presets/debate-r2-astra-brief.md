# Debate: is Instructions a part of its own, or the top of Knowledge?

You are one of three debaters: Opus, Fable, Astra. Plain English, short sentences, one idea each.
Name real files and line numbers when you rely on them.

## The question

When a space remembers (it is a Project), Dunton shows four parts a person keeps: **Knowledge**
(this work's memory), **Skills** (how a job gets done), **Connections** (what it can reach) and
**Runs** (work a model does). Where do **Instructions** live? Instructions are standing rules for
this work: "Always cite sources", "UK spelling", "The talk is for a general audience".

- **Position A (Opus, Fable):** Instructions are the pinned top of Knowledge, its first note. Fewer
  parts. `DUNTON.md:220` lists project instructions as Project content; ADR-0018:47 accepts a
  user-authored instruction as Memory; the Constitution entry is at `GLOSSARY.md:264`.
- **Position B (Astra):** Instructions are a fifth part of its own. Rules must stay apart from
  evidence (the pages and notes you kept), so a rule is never mistaken for a fact and a fact never
  acts as a rule. Edited as the Project's `DUNTON.md` in a plain editor.

## Read first

- The three original answers: `.work/shape-presets/agents-opus.md`, `agents-fable.md`,
  `agents-astra.md` (search them for "Instruction").
- Whatever docs you need: `docs/GLOSSARY.md` (Memory ~683, Project Knowledge ~659, Constitution
  ~264), `docs/DUNTON.md`, ADR-0018, ADR-0033, `docs/architecture/10-context-and-capability-layers.md`.

## Things worth testing (not a checklist; pick what decides it)

- Security: page text is never an instruction (`DUNTON.md:178`). Does putting rules inside the same
  store as kept page text make prompt injection or confusion easier, or is the store split anyway?
- What a person sees: one more panel vs a rule hidden among 14 pages and 6 notes. Cold find: "where
  do I tell it to always use UK spelling?"
- Where rules come from: typed by the person, proposed by a model, imported from Claude's project
  instructions or a CLAUDE.md / AGENTS.md file, inherited from a parent space or a kit.
- Scope: Profile-wide rules ("I am a lawyer in Romania") vs this-work rules. Does either position
  handle both?
- Answers off: Knowledge still works without a model. Do Instructions mean anything then?
- A third option nobody named yet (for example: one Knowledge panel with two clearly separate
  sections, "Rules" and "Kept"; or Instructions living on the space label's setup).

## Round 1 — rebuttal

Write `.work/shape-presets/debate-r1-<you>.md` (under 600 words): your position, the strongest point
on the other side stated fairly, your answer to it, and what evidence would change your mind.
You may switch sides or propose a third option.

## Round 2 — final word

Only when told round 2 has started: read all three `debate-r1-*.md` files, then write
`.work/shape-presets/debate-r2-<you>.md` (under 400 words): final position, what moved you (or why
nothing did), and your confidence.

You are Astra. ROUND 2 has started. Read .work/shape-presets/debate-r1-opus.md, debate-r1-fable.md and debate-r1-astra.md, then write your final word. Your output file is .work/shape-presets/debate-r2-astra.md; put your whole answer in your final message (it is captured to that file).
