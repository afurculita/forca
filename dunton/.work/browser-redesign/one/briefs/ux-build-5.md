# UX build 5: polish from the second blind round

The second blind round (`review/ux4/{fable-afternoon,opus-control,fable-consistency}.md`) said "almost" three times.
Projects are now subtle (build 4; contract in `core/API.md` § 5c). Same rules and checks as `briefs/ux-build-2.md`;
verify only what you touch plus views that lean on it; never wrap a script in `timeout`; AI states with
`--config heaviest`. Read the report items your package names. No git, never `pkill -f`/`killall`.

## Q1 · AI truth, Settings (Opus)

Owns: `views/project-ops/project-ops.d.*` (17d), `views/threads-knowledge/threads-knowledge.d.*` (06/d, 16/d),
`core/settings.js`, `core/settings-page.js`, `core/dunton.js`.
1. Truth: a Run's result names only sources it was given (opus-control problem 1); the log while it works shows its
   steps live, not an empty page until it ends.
2. "AI off" for All Profiles reads as All Profiles on every row ("Off · All Profiles"), never "Off · From Studio";
   Settings search "turn off ai" finds the Answers and Agent Runs switches first.
3. "Ask about this page": the Thread shows a Stop while it answers and a reply box after; the prototype answers only
   what it can answer truthfully (a fixture answer for fixture pages; otherwise say plainly that the real browser
   answers here), never "Claude is answering…" forever.
4. Settings felt 4 (heavy): cut what a person does not need on first look (fable-afternoon and opus-control name the
   rows); the rail never grows an unexplained section (the "figma.com" section needs its own one-line reason or goes).

## Q2 · small surfaces (Fable)

Owns: `kit/components.*`, `kit/tokens.css`, `views/browser-basics/*`, `views/glance/*`, `views/runs-leases/*`,
`ports/{11-spaces.b,17-workbench.e}.*`, `views/_shared/fable.spaces.js`.
1. Secondary buttons: plain text, one line, primary last (04/d and 51/d stacked; 33/d magenta outline).
2. One close: an icon "×" top-right for rails, drawers (17/e's chevron), Glance (its "× Close"), and Reader mode gets
   an exit.
3. Header dropdowns plain text on History and Downloads; every "on" state magenta (no black checkboxes/progress).
4. 51/d's notice is not clipped at 1024; 62/d's save popover fits its input; 11/b's "···" has no stuck ring.
5. The Glance from Calendar names its origin once, and its "Change" menu has at most 5 items (fable-afternoon item 3).

## Q3 · frame and ⌘K (Opus)

Owns: `core/frame.*`, `core/layouts/*`, `core/API.md`, `ports/07-command.d.*`, `views/_shared/opus.command.*`.
1. The frame's heaviest Sidebar state went from 10.9 (green, 10-30) to 15.7 (amber). Find the cause with
   `scripts/ux/measure.cjs --variants 02-frame.core --states <rest states> --fresh` (it prints per-part reasons) and
   bring it back to green without hiding where you are.
2. ⌘K results say the action, not the current value: "vertical tabs" offers "Use vertical tabs" (applies, with Undo)
   and "Browser frame settings"; the same pattern for other setting rows.

## Report (at most 10 lines)

Per item: done / not and why; checks; what a reviewer would still refuse.
