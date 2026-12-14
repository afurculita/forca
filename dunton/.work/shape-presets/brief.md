# Brief: Browser Shape — levels, presets or switches, and the reveal rule

You are one of two independent reviewers. Work alone. Do not read any other file in
`.work/shape-presets/` except this brief. Write in plain English: short sentences, one idea each,
no jargon shorthand. Name real things (files, features, docs).

## The founder's ask (2026-11-03, verbatim)

> I want Dunton to feel minimalistic and stripped down from all heavy stuff if the user wants it
> this way. The user should be able to very easily set this mode on a profile. If a profile is for
> heavy research, it should give you all the tools necessary, but not fill the screen with them.
> Progressive discovery and enhancement should be a golden rule.

Follow-up on the levels question: "Not convinced. What are all the levels we need to support?
Maybe we should define some presets? Maybe per-tool switches are better with some presets?"

## Already decided by the founder (do not reopen)

- **Reveal rule = context plus learned.** A tool that is on appears when the page or the work needs
  it. Tools a person uses often may also be promoted. You must define "learned" so it stays safe.
- **Shape is set in three places:** when a Profile is created (every Profile, not only first run),
  one click from the space label in the frame (with undo), and Settings plus the ⌘K palette.
- **The golden rule lives in two places:** a soul thesis in `docs/soul/` (a belief, with a falsifier)
  and a product principle in `docs/DUNTON.md`, with an amendment to ADR-0034.
- Earlier, still standing: AI uses per-feature switches under two masters (Answers, Acts). The
  founder rejected an Off / Local / Cloud level ladder for AI on 2026-09-11. "Off means gone."
  Minimal never hides identity or safety. AI scope: Profile is the limit, a Project can only be
  stricter. Interface scope: a Project may change it.

## Read first (use grep and line ranges; do not read huge files whole)

- `docs/decisions/ADR-0034-browser-shape.md` — today's model: Interface level (Minimal, Standard)
  plus AI switches; first-run offers three starting shapes.
- `docs/features/browser-shape/README.md` — the AI switch list.
- `docs/product/16-heft-and-reach.md` — Heft (how heavy a screen feels) and Reach (how easy a
  setting is to find), with budgets. Note the "default" and "heaviest" setups.
- `docs/features/README.md` and the `docs/features/*/README.md` outcome lines — the tool inventory.
- `docs/DUNTON.md`, `docs/soul/01-future-of-the-desktop-web.md` — product model and soul format.
- `docs/sitemap/browser/_redesign-picks.md` and `docs/sitemap/browser/00-first-run-and-import.md`.
- `docs/decisions/ADR-0030-attention-controls-and-quiet-browsing.md` (fail-open contrast).

## Answer these

1. **Inventory.** List every user-visible tool group in Dunton, AI and non-AI (Projects, Threads,
   Lenses, Glance, Runs, Workshop, development sessions, bookmarks library, attention controls,
   personas, bangs, and so on). One line each: what it puts on screen today.
2. **The model.** What should a person choose: levels only, per-tool switches only, switches with
   named presets, or something else? Recommend one. Say why the others lose, with a concrete case.
   Respect the founder's earlier dislike of ladders. Say whether "Minimal / Standard" survives.
3. **The presets (if any).** Name each in plain words a person would use. For each: what is on,
   what shows at rest, what appears only on need. Say how many presets are too many.
4. **The reveal rule.** Define "context" triggers and "learned" promotion precisely. Learned must be
   local, per Profile, visible (the person can see why a tool was promoted), reversible, and must
   not move controls under the person's hand. Say how promotion stays inside Heft budgets (for
   example, fixed slots that swap, never grow). Say how a newly-on tool gets discovered without
   nagging (no "try this" prompts; ADR-0034 bans them for AI that is off).
5. **Scope.** How presets and switches compose with Profile and Project scope, and with editing a
   preset after picking it (is the Profile then "custom"?).
6. **Risks and falsifiers.** What would prove this wrong? What would a person find confusing?
7. **Doc changes.** Draft wording for: the soul thesis (W-09 style, with falsifier), the DUNTON.md
   principle (3–5 sentences), and an outline of the ADR-0034 amendment.

## Output

Write your answer to the file named in your launch instruction. At most about 250 lines. Lead
with your recommendation in five lines. Cite files as `path:line` for every claim about current
docs. Change no other file.

## Context economics

Read only what the questions need. Grep before opening a file. Never re-read a file. Do not
explore code under `apps/`, `packages/` or `spike/`; this is a docs-level product decision.
