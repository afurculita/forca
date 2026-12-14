# Brief 7: Workshop — Dunton's "make something" place?

You are one of three independent reviewers (Opus, Fable, Astra). Work alone. In `.work/shape-presets/`,
read only this brief, `power-synthesis.md` and `everything-synthesis.md`. Plain English, short sentences,
one idea each. Name real files with line numbers. Do not edit anything under `docs/`.

## This is a brainstorm

The founder does not know the answer. Explore widely, give your opinion and confidence, analyse UX and
design impact. Progressive discovery is a golden rule: tools wait, the screen rests.

## The founder's question (2026-11-04)

> Claude has Design + Design in codebase (and Slides, Design System, Docs, Dashboard under "Make
> something new"). Design + Code is like our Workshop, no?

## What Dunton has

- `docs/features/workshop/README.md`: a finished technical spike. A Project-local tracker added through
  the side panel: request → review → add to this Project → use. No model, no code, no IDE, no new
  permission. "Workshop" is the internal name; **Forgehouse** is the planned person-facing name.
  A **Craft** is made once and added to several Projects, like an extension; each Project keeps its own
  data and approvals (ADR-0013, ADR-0014, `docs/architecture/08-workshop.md`).
- `docs/GLOSSARY.md`: Craft (~268), Artifact (7), Resource (~743), Code Environment, Coding Run.
- `docs/features/code-environments/`, `docs/features/development-sessions/`.
- Decided today: a Project keeps Knowledge, Skills, Connections, Runs. Skills come from a Run receipt
  ("Save as a Skill") or "Teach a Skill". Library (one Profile) lists what you kept, made or added.
  No "Agents" object. Interface words to avoid: AI, workspace, magic, Steward
  (`.work/browser-redesign/kit/vocabulary.json`). Fable flagged that Forgehouse's "Make a helper"
  wording collides with "Helpers".

## Questions to explore

1. **What can a person make in Dunton?** Crafts (small working apps with their own data), documents,
   pages, dashboards, slides, designs, code? Which belong in a browser and which are someone else's job
   (Claude, Google Docs, an IDE)? Where is Dunton strongest because it holds the pages and sign-ins
   (for example a dashboard over sites you are signed into; a tracker fed by pages you keep)?
2. **Craft vs Skill vs Run vs Artifact.** One sentence each that a person can say back. Where they blur
   (a Craft that runs a Skill on a schedule; a Run that produces an Artifact) and the fix.
3. **Who builds it.** By hand (declarative), by asking a model ("make me a price tracker for these 5
   pages"), from a template in a kit, from someone else's shared Craft. Review before it runs.
4. **Design and code.** Is "Design in codebase" Dunton's Code Environments + Coding Runs + Development
   Sessions? Should Dunton have a design canvas at all?
5. **Where it lives and shows.** A Workshop/Forgehouse place, the Project page, Library ("Made" filter),
   "+ Add to this space", ⌘K. When does a new person first meet it?
6. **Name.** Workshop, Forgehouse, Crafts, Make, Studio, Bench, Apps… Check collisions.
7. **Security.** What a Craft may read and change; adapter grants per Profile and Project; Banking.
8. **Three bold ideas each**, with the one-line risk of each.

## Output

Ranked recommendation with confidence, say-back sentences, the naming table with collisions, a short
plain-text screen sketch, security rules, 3 biggest risks. Under 1,300 words.

## Your output file

Opus: `.work/shape-presets/workshop-opus.md` · Fable: `.work/shape-presets/workshop-fable.md` ·
Astra: `.work/shape-presets/workshop-astra.md` (Astra: put your whole answer in your final message; it
is captured to that file).
