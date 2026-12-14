# ADR-0035: Instructions are Memory; a Project's parts are Knowledge, Skills, Connections, Runs

- **Status:** Accepted, founder 2026-11-04
- **Date:** 2026-11-04

## Context

Founder direction (2026-11-03/04): a space is a plain browser until it
remembers, and then it is a Project
([ADR-0034 amendment 2026-11-04](ADR-0034-browser-shape.md#amendment-2026-11-04--places-space-setup-and-kits)).
The founder asked what a Project then holds, how to make each part distinct,
and where a Project's standing rules ("use UK spelling", "never email the
client") live.

Three reviewers (Opus, Fable, Astra) answered blind, then debated where rules
live in two rounds. The records are in `.work/shape-presets/agents-*.md` and
`.work/shape-presets/debate-synthesis.md`.

What the docs already say:

- A Connection is a Profile-local authorization for an account or app
  ([GLOSSARY](../GLOSSARY.md#connection)).
- A Skill requests authority when it runs; it never grants it
  ([GLOSSARY](../GLOSSARY.md#skill)).
- A Run is the bounded unit of model work, with a Grant and a receipt
  ([ADR-0004](ADR-0004-profile-project-view-run.md),
  [ADR-0033](ADR-0033-run-permission-modes.md)).
- Memory is a reviewed Project statement. Its kinds already include
  constraint and procedure. A direct, user-authored instruction may accept the
  exact statement with a receipt
  (`ADR-0018-project-knowledge-and-reviewable-automation.md:47`,
  [GLOSSARY](../GLOSSARY.md#memory)).
- Knowledge's Remembered view already holds "accepted Memories, Decisions, and
  durable Project guidance" (`docs/product/12-project-knowledge.md:118`).
- The Constitution entry calls the Project's `DUNTON.md` "canonical Project
  guidance" ([GLOSSARY](../GLOSSARY.md#constitution)).
- Webpage text is never a privileged instruction
  ([DUNTON.md](../DUNTON.md), Steward rules).

The market word for these parts is mixed. Claude calls reach "Connectors".
People say "agents" for saved or scheduled model work. Dunton bans Steward,
Persona and Cast on screen because a named character suggests standing memory
and standing power (`.work/browser-redesign/kit/vocabulary.json`).

## Decision

1. **A Project keeps four parts.**
   - **Knowledge** — what the Project knows, because the person kept or
     accepted it. It works with Answers off.
   - **Skills** — how a job gets done: steps, checks, and what it will ask
     for. A Skill has no access of its own.
   - **Connections** — what a model may reach beyond the pages the person
     opens: an account or app the Profile has connected. Each use is asked for
     and logged.
   - **Runs** — work a model does with limits the person set, ending in a
     receipt.
2. **The on-screen words are exactly these.** "Connection" is the glossary
   word and the screen word. "Connectors" is not used anywhere. The items are
   never called "tools" on screen, because "tools" also names what a model
   calls.
3. **There is no Agents object.** A saved or scheduled Run is what people mean
   by "an agent". "Agent" stays a ⌘K search word and part of the **Agent
   Runs** master name, never a list of things to manage. The Steward stays
   hidden.
4. **Other things people expect are not parts.**
   - Permissions are chosen per Run: Ask or Full access
     ([ADR-0033](ADR-0033-run-permission-modes.md)).
   - Schedules are Scheduled Runs.
   - Models are chosen in Profile Settings › Answers.
5. **Skills, Connections and Runs appear where they are used.** That is ⌘K,
   the Ask box, "Hand this off…" in page and Thread menus, and the Project
   page. They are not switches in "Set up this space…". A kit may name
   suggested Skills. A kit never carries a Connection and never turns Agent
   Runs on ([ADR-0034](ADR-0034-browser-shape.md) item 2 and amendment
   item 16).
6. **Instructions are a section of Knowledge, not a fifth part.** It sits at
   the top of Knowledge, above **Kept**. It has its own plain editor.
   "Add instructions" stays visible when the section is empty.
7. **Each Instruction is an accepted Memory record** of the constraint or
   procedure kind. A rule exists only when the person writes it or adopts it.
8. **Proposed rules need Adopt.** A rule proposed by a model, by an imported
   `DUNTON.md`, `CLAUDE.md` or `AGENTS.md`, or by a kit arrives as a proposed
   Memory with its source. It does nothing until the person picks Adopt.
9. **Keeping a page never makes its text a rule.** Text from a kept page, a
   Connection, or Knowledge is data, never an instruction.
10. **`DUNTON.md` is generated from accepted Instruction Memories.** Dunton
    writes the Project's `DUNTON.md` on export from the accepted Instruction
    Memories. It is no longer the hand-edited canonical store. An edit to the
    file made outside Dunton comes back as proposed Memories, under the same
    review that external edits already get
    ([ADR-0022](ADR-0022-open-project-vaults-and-external-edit-reconciliation.md)).
11. **Profile-wide preferences stay in the Profile.** "I am a lawyer in
    Romania" is a Profile Preference, not a Project Instruction.

## Consequences

### Positive

- One store for rules. An Instruction carries a source, a receipt and Undo,
  like every other Memory.
- One sentence per part that a person can say back. No part blurs into
  another.
- No standing character with its own memory or power. Power is still given
  per Run, through a Grant.
- Rules imported from Claude Code or Codex projects land as proposals, so a
  copied file cannot quietly change what a Run does.

### Negative

- People who want to edit `DUNTON.md` by hand now go through review. A hand
  edit is a proposal, not the source.
- People who look for "my agents" must find Runs. ⌘K synonyms carry that
  until a Cold find proves it works.
- Docs that call `DUNTON.md` canonical must change: the
  [Constitution](../GLOSSARY.md#constitution) entry (done with this ADR),
  [ADR-0022](ADR-0022-open-project-vaults-and-external-edit-reconciliation.md)
  (`DUNTON.md` "remains editable human guidance"), and
  `docs/product/15-open-project-vaults-and-external-editing.md`.
- Skills need a file format outside agents can read. That needs its own ADR,
  because Skills are declarative only today.

## Rejected options

- **A fifth part, "Instructions".** Rules would get a second home beside
  Knowledge. All three reviewers dropped it by the final round.
- **`DUNTON.md` as the store** (Opus and Astra's final position). It keeps one
  file people can edit anywhere. The founder chose Memory records instead: a
  rule then has the same source, review and receipt as every other kept thing,
  and the file is a rendering.
- **An Agents object.** A named agent reads as a character with its own memory
  and power. Dunton already refused that three times (Steward, Cast, Persona).
  A saved Run does the same job with one source of each.
- **"Connectors".** Claude's word. In Dunton it would be a second word for the
  Connection record.

## Revisit when

- People set "UK spelling" and then believe a kept page can change it (the
  test in `debate-synthesis.md`).
- A Cold find for "schedule an agent" fails even with ⌘K synonyms.
- A person must keep a model with its own standing memory across Projects.
  Then "agent" is a real object and needs its own glossary entry that is not
  Steward.
