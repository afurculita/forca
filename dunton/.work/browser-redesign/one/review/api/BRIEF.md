# API review before freeze

You review the contract that about 40 builder agents (Fable, Opus, Astra) will write against.
They will port 48 round-1 variants and build 8 clusters of views, 3 authors each.
Every unclear line in this contract is copied 40 times. Find those lines now.

Repo: `~/Developer/dunton`. Work folder: `.work/browser-redesign/`.

## Read (in this order; large files by grep or offset, never whole)

1. `one/core/API.md` — the contract (179 lines).
2. `one/ports/03-home.d.{js,css,paths.js}` and `one/ports/07-command.d.*` — the two worked examples.
3. `one/core/*.js` — the core the contract describes (frame, router, settings, tweaks, meter, tours).
4. `scripts/ux/heft-core.js`, `scripts/ux/reach-core.js` — how bloat (Heft) and findability (Reach) are measured.
5. `consult/synthesis.md` §2a–§2d only — the spec the core was built from.
6. One round-1 original to port in your head: `10-switcher/` variant E, or `14-restore/` variant D.

## Questions

1. **Builder dry run.** Port that one round-1 variant against the contract, on paper or in your scratch folder.
   Where is the contract unclear, missing a piece, or forcing a hack?
2. **Measurement is unavoidable.** Can a builder ship a view whose Heft or Reach is wrong or missing without
   any check failing? Can a builder lower Heft by drawing chrome outside the tagged slots, or by any trick?
   A measure that can be gamed is worse than none.
3. **Four frames.** Can one view render right in Sidebar only, Vertical tabs, Tab strip and One row without
   branching per frame? What breaks at 960 × 700?
4. **Settings and overrides.** The frame resolves space → Profile → onboarding answer → Tab strip.
   Is `settings.get/explain/set/on` enough for a view to show a setting in place, at the moment it is needed?
5. **Names.** Could a reader who sees only a definition line say what it is for? List each cryptic name.
6. **Anything else** that will make 40 builders produce 40 different shapes.

## Output

Findings ranked, most harmful first, at most 60 lines. For each one:

- `file:line`
- what a builder would do wrong because of it (a concrete scenario)
- the fix, in one or two lines
- **must fix before freeze** or **can wait**

End with one line: freeze now, freeze after the must-fix items, or do not freeze (why).

Do not run git. Do not edit anything outside your own output.
