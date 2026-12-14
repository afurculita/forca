# Debate synthesis: where Instructions live (2026-11-04)

Debaters: Opus, Fable, Astra. Two rounds. Files: `debate-instructions.md`, `debate-r1-*.md`, `debate-r2-*.md`.

## How positions moved

| | Start | Round 1 | Final | Sure |
|---|---|---|---|---|
| Opus | Top note of Knowledge | "About this work" page | Two sections in Knowledge; rules stored in `DUNTON.md` | 75% layout, 80% store |
| Fable | Top note of Knowledge | Pinned "Rules" section in Knowledge | Two sections in Knowledge; each rule a Memory record, exported to `DUNTON.md` | 75% layout, 90% "no fifth part" |
| Astra | Fifth part | Two sections in Knowledge | Two sections in Knowledge; rules stored in `DUNTON.md` | 80% |

## Agreed (3 of 3)

- Four parts: Knowledge, Skills, Connections, Runs. No fifth "Instructions" part.
- Knowledge shows two separate sections: **Instructions on top**, **Kept** below. Instructions has its
  own plain editor; "Add instructions" stays visible when empty.
- The docs already describe this: Knowledge's Remembered view holds "accepted Memories, Decisions, and
  durable Project guidance" (`docs/product/12-project-knowledge.md:118`).
- A rule exists only when the person adopts it. Keeping a page never turns its sentences into rules
  (`DUNTON.md:178`). Model suggestions, imported files (CLAUDE.md, AGENTS.md) and kit rules arrive as
  proposals with their source.
- Profile-wide preferences ("I am a lawyer in Romania") stay separate, in the Profile.

## Still split (2 to 1): how rules are stored

- **Opus + Astra:** the Project's `DUNTON.md` (the Constitution, "canonical Project guidance",
  `GLOSSARY.md:264-266`) is the store. Edits made outside Dunton need review; Dunton keeps the last
  accepted version meanwhile (`docs/product/15-open-project-vaults-and-external-editing.md:125`).
- **Fable:** each rule is a Memory record (Memory allows "constraint" and "procedure",
  `GLOSSARY.md:683`); `DUNTON.md` is rendered from them on export.
- Both agree the glossary needs a fix: "constraint" in the Memory entry blurs Memory with rules.

## Smaller points

- Label: "Instructions" (Opus, Astra; matches Claude's project panel) vs "Rules" (Fable).
- Astra: a shortcut from the Project name opens the same Instructions editor.
- Fable: two Opus round-1 citations overreach (`DUNTON.md:220/222` is not a store map;
  `10-context:148-153` is about Team/Org material).

## Test before building

Ask real people to set "UK spelling" in a space with 14 pages and 6 notes. Then ask whether a kept page
can change that rule. Astra would accept a fifth part if it clearly wins both.

## Founder decision (2026-11-04)

- **Store: Memory records** (Fable's position). Each rule is an accepted Memory of the
  constraint/procedure kind; the Project's `DUNTON.md` is rendered from them on export, and an imported
  `DUNTON.md` / `CLAUDE.md` / `AGENTS.md` arrives as proposed Memories with their source.
- **Label: "Instructions"**, a section at the top of Knowledge, above "Kept".
- Follow-ups: `GLOSSARY.md:264-266` (Constitution says `DUNTON.md` is canonical) must change to say it
  is rendered from accepted Instruction Memories; the Memory entry's "constraint" kind is now intended,
  not a blur. Needs an ADR before code.
