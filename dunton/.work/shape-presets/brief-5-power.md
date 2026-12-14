# Brief 5: Make Knowledge, Skills, Connections and Runs powerful — in a browser

You are one of three independent reviewers (Opus, Fable, Astra). Work alone. In `.work/shape-presets/`,
read only this brief, `debate-synthesis.md` and your own earlier `agents-<you>.md`. Plain English,
short sentences, one idea each. Name real files with line numbers when you rely on them.

## This is a brainstorm

The founder does not know the answer. Explore widely, including ideas nobody has named. Then give your
own opinion and how sure you are. Analyse UX and design impact: screen weight, how a person finds each
thing, first run. Progressive discovery is a golden rule: tools wait, the screen rests.

## Decided so far (founder, 2026-11-04)

- A space is a plain browser until it remembers; then it is a Project. "Set up this space…" on the
  space label. Built-in **kits** (Browse, Research, Build, Banking) and the person's own kits. The setup
  panel design is "pick a kit by a picture of the window" first, then a panel that shows **only what is
  on**, with live status ("Knowledge: 14 pages, 6 notes"), and "+ Add" search with suggestions from the
  work ("you wrote 2 to-dos → Tasks").
- A Project keeps four parts: **Knowledge** (what it knows), **Skills** (how a job gets done),
  **Connections** (what it can reach), **Runs** (work a model does, with limits and a receipt).
  No "Agents" object: a saved or scheduled Run is what people mean by an agent. The Steward stays hidden.
- **Instructions** = a section at the top of Knowledge, above "Kept". Each rule is a Memory record;
  proposals need Adopt. `DUNTON.md` is generated on export. Keeping a page never makes its text a rule.
- Permissions are chosen per Run (ADR-0033: Ask or Full access). Schedules = Scheduled Runs. Models =
  Profile Settings › Answers. Masters: Answers and Agent Runs per Profile (ADR-0034); off means gone.

## The founder's question, still half-open

> How to make them distinct and powerful?

The first round settled names. Now go deep on **power**: what can these four do in Dunton that Claude
projects, ChatGPT projects, Arc, Dia or Comet cannot, because Dunton is the browser? It sees pages and
tabs, holds sign-ins (passwords never reach a model), owns the Profile boundary, runs locally, and has
local files.

## Questions to explore

1. **Skills.** Where do they come from: written by hand, imported SKILL.md from Claude / Claude Code,
   "do it once, save as a Skill" from what the person just did in the browser, suggested from a repeated
   pattern? How does a Skill run: inside a Thread answer, as a Run, on the page you are on, across open
   tabs? Versions, testing a Skill, sharing through kits.
2. **Connections.** API-key/MCP connections vs "the site you are signed into" as a connection with no
   key (a Run reads your bank statement page through the browser, never seeing the password). Is the
   second one safe? Per Profile vs per Project. What a person sees when a Run asks to use one.
3. **Runs.** Watching a Run in a tab; taking over; the receipt; "Make this repeatable"; Scheduled Runs
   as the "agents" people want; running several Runs side by side; a Run that waits for you.
4. **Knowledge.** Beyond kept pages: Instructions, decisions, proposals; searching across spaces; what
   Knowledge does with Answers off; how it feeds Skills and Runs.
5. **How they show.** The composer "+" menu (Claude shows Files, Skills, Connectors, Research, Memory),
   ⌘K, the Project page, the "only what is on" panel. When does a new person first meet each one?
6. **Distinct.** One sentence per part that a person can say back. Where they still blur, and the fix.
7. **Three bold ideas each**, with the one-line risk of each.

## Output

Ranked recommendations with confidence, the best idea per part, a short plain-text screen sketch,
security rules for anything new, the 3 biggest risks. Under 1,500 words.

## Your output file

Opus: `.work/shape-presets/power-opus.md` · Fable: `.work/shape-presets/power-fable.md` ·
Astra: `.work/shape-presets/power-astra.md` (Astra: put your whole answer in your final message; it is
captured to that file).
