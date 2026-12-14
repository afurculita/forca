# Round 1 — Fable

## Position

I stay on A, with one change. Instructions are Memory. The Knowledge panel shows them as its own
section, "Rules", pinned above "Kept". Four parts, not five. 65% sure.

Why Memory, not a new record:

- `GLOSSARY.md:683` already lists what a Memory can be: "fact, constraint, terminology,
  procedure, preference, or status". "UK spelling" is a constraint. "Always cite" is a
  procedure. The record type exists. A fifth part would be a second store for the same thing.
- ADR-0018 (`docs/decisions/ADR-0018-...md:47`) says a person's own statement is accepted at once,
  with a receipt and undo. A rule typed by the person is exactly that. (Honest note: the word
  "instruction" on that line means the act of telling Dunton to remember. The brief leans on it
  harder than it holds. The kinds list at `GLOSSARY.md:683` is the real support.)
- `DUNTON.md:220` puts "project instructions" inside Project contents, beside decisions and terms.
  Not beside Skills or Connections.

## Astra's strongest point, stated fairly

A rule and a fact must never be confused. "Always cite sources" tells the model what to do. "The
deadline is Friday" tells it what is true. If both sit in one list among 14 kept pages and 6 notes,
a person cannot find the rule cold, and a model may read a fact as an order. One file,
`DUNTON.md`, in a plain editor, is also how CLAUDE.md and AGENTS.md already work. People know it.

## My answer

The confusion Astra fears is a panel problem, not a store problem. Fix the panel.

- The store is split already. A kept page is a Resource. A rule is an accepted Memory with a kind.
  Project Knowledge (`GLOSSARY.md:659`) is an index over both, "not a second canonical store".
  The model never gets page text as a rule, because page text is never Memory. ADR-0018:50 says an
  agent claim "never becomes accepted Memory merely because it was useful-looking". That is the
  injection gate, and it is per statement.
- A free-text `DUNTON.md` is weaker on security, not stronger. Paste a CLAUDE.md from the web and
  the whole file is now rules, with no source and no receipt. As Memory, each line is one statement
  with source = that file, a receipt, and undo. Import becomes a bulk Keep. Export renders the
  Rules section to a `DUNTON.md`. One source, one rendering. `10-context-and-capability-layers.md:156`
  names "Memory, a Decision, or a constitution" as three things; a rendered constitution keeps that
  true without a second hand-edited copy.
- Cold find: the Rules section is always shown when a space remembers, even empty, with one line:
  "Tell it how to work here: UK spelling, always cite sources." A person who asks "where do I say UK
  spelling" sees it at the top of Knowledge. One panel, two headings, no fifth part.
- Scope: "I am a lawyer in Romania" is a Profile Preference (`10-context-...md:165`: "writing
  style or a preferred meeting format"). Neither A nor B owns it. Profile Settings does. Good.
- Answers off: a rule is still a note to yourself. "The talk is for a general audience" is worth
  reading on re-entry with no model at all. The Constitution is "human-readable" by definition
  (`GLOSSARY.md:264`). Instructions survive Answers off because they are Knowledge.
- Where rules come from: typed (accepted at once), proposed by a model (Knowledge Inbox, like any
  Memory), imported (bulk Keep from a file), from a kit (starter Rules, Opus's row at
  `agents-opus.md:62`). All four fit the Memory path. A fifth part would need its own copy of each.

## What would change my mind

- A decision that `DUNTON.md` is the canonical, hand-edited Constitution and Memory is derived from
  it. Then the file is the source, and B is right: show the file.
- Proof that prompt assembly must treat rules as a separate block (system position, different
  trust) in a way a Memory `kind` cannot carry.
- A cold-find test where people still miss the Rules section at the top of Knowledge.
