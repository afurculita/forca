# Wave 1: port your round-1 variants into the one prototype

The founder chose to port every round-1 variant (2026-10-28). You port your own.
The goal: the founder opens `one/index.html`, picks any variant of any view, and mixes them with the
others inside one real browser frame, in any of the four frames, with Heft and Reach measured live.

Repo: `~/Developer/dunton`. Work folder: `.work/browser-redesign/`.

## Read first (large files by grep or offset, never whole)

1. `one/core/API.md` — API 1, frozen 2026-10-28 (440 lines; read it once, whole: it is the contract).
   § 0 glossary, § 1 your files, § 2 register, § 3 lifecycle, § 5 slots (a surface that traps focus is a
   dialog), § 10 tags, § 13 paths, § 16 commands. If it does not fit your design, append a request to
   `one/core/REQUESTS.md` (§ 16) and keep going. Never reach into core internals; `verify.cjs` fails on it.
2. `one/ports/03-home.d.*` — the worked example, updated to API 1 names. Copy its shape.
3. Your round-1 files and your NOTES in `<view>/`.
4. `REVIEW.md` § keyboard clashes and § kit fixes. Ports use the new keys (⌥⌘N, ⌃1–6, ⌥⌘., ⌃⌥←/→,
   ⌘⇧T, ⌥Tab) wherever your original used the old ones.
5. If your view has a round-1 pick: `consult/synthesis.md` § 4, the row for your view. Apply its actions in
   the port of the pick, and say in your report which ones you applied.

## What a port must do

- Remove your own chrome. The frame owns every tab, address field and sidebar. Your markup goes into
  `ctx.root` and the slot your view uses.
- Keep the design. A port is not a redesign. Change only what the contract, the new keys, or § 4 require.
- Every state from your original, through `states`. Fake toasts and dead buttons become real routes
  (`ctx.go`, `ctx.toast` with Undo, `ctx.openSettings`).
- Tag what the measures read (`API.md` § 6). Lower Heft only by removing or merging things, never by
  hiding them from the tags. A port that games the meter is rejected.
- Honour Minimal level and AI off: with them on, AI features are gone, not greyed.
- A `.paths.js` for every moment of need your view owns (the rows in `one/core/settings.js` that name your
  view). Each path works by pointer and by keys.

## Checks before you hand in (API.md § 16; each under `timeout 600`, Bash tool `timeout: 600000`)

Run them in this order, and run the full measure only once, last:

1. While building: `verify.cjs --views <yours> --no-heft --quick`.
2. `reach.cjs --views <yours>`, then `gone.cjs --views <yours>` (about a minute each). Fix what they find.
3. Last: `measure.cjs --views <yours>`, then `verify.cjs --views <yours>` (all themes; it includes
   `measure.cjs --verify`, which fails on rows made stale by any later core or kit edit, so measure first).
   Exit 0 on both.
4. Each variant is green, or amber with a one-line reason. Red is not done. `ledger.cjs status` shows yours
   as "needs review", not "blocked".

## Rules

- No git commands. Write only the files `API.md` § 1 gives you.
- Never `pkill -f` or `killall`.
- Batch independent tool calls. Never re-read a file or screenshot already in your context.

## Report (at most 12 lines)

Per variant: file, Heft at rest in the Tab strip frame, Heft range across the four frames, Reach per moment,
band. Then the requests you filed and the § 4 actions you applied.
