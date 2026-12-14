# UX build 4: Projects are subtle, never a mode

Founder, 2026-10-31: "why do we need to ask? why not make Projects something subtle that can be used when you want to
use things as a simple browser and when you want full project management". Read the block "Founder decision,
2026-10-31 16:30" at the end of `consult/synthesis.md`. Same rules and checks as `briefs/ux-build-2.md`.

## The contract (both agents build to it)

- The setting `shape.level` ("How much Dunton shows": Just a browser / Browser and Projects) is removed, with its
  first-run question, its Settings row, its Browser-menu item ("Show Projects") and `ctx.interfaceLevel`.
- Every check of the level becomes a check of the place: `ctx.project` (null when the space has no Project).
  A space without a Project shows a plain browser: no Project title, no Project Home sections, no Project palette
  rows, no drawer. A space in a Project shows the Project quietly: the title over the space (opens the switcher), its
  page, its rows in ⌘K, its drawer.
- Starting a Project is one quiet action, never a mode: "Make this a Project…" in the space's menu (sidebar caption
  menu) and in ⌘K. It names the space's tabs it will hold and creates the Project in place (prototype: a fixture
  Project for that space), with Undo.
- Off means gone still holds for AI. `gone.cjs` setups that used "Just a browser" become "a space with no Project".
- Reach moments that pointed at the level (`shape.level/*`) are removed or rewritten to the new action.
- Runner-up letters that only differ by level keep working: they read `ctx.project` too.

## B1 · core, frame, checks (Opus)

Owns: `core/*` (frame.*, settings.js, settings-page.js, router.js, views.js, frame-view.js, review-panel.js,
presets.js, dunton.js, API.md, REQUESTS.md), `kit/*`, `scripts/ux/*`. Removes the setting and `ctx.interfaceLevel`
(keep a one-release shim only if a runner-up would crash; prefer fixing the caller via a request to B2), draws the
identity block from `project()`, adds "Make this a Project…" to the space menu and the command list, updates
`gone.cjs`/`measure.cjs` setups and the Reach moments in `settings.js`, and documents the contract in API.md.

## B2 · views (Opus)

Owns: `ports/*`, `views/**`. Replaces every `ctx.interfaceLevel` check with `ctx.project`. 08-shape/d keeps its AI
part and loses the level question; 00-first-run/a loses the level question (first run: frame, AI, done). Home (03/d)
without a Project is the plain start page; with one, the Project page. 17/e, 14/d, opus.command, fable.spaces,
fable.workbench, identity, project-ops, runs-leases.d, threads-knowledge.a: grep and convert.

## Report (at most 10 lines)

What changed, checks (verify, reach, gone, measure on touched variants), and what a reviewer would still refuse.
