# Fix round notes · threads-knowledge (2026-10-30)

Picks: 06/d, 16/d (`threads-knowledge.d.js`), 18/a, 19/a (`threads-knowledge.a.js`).

## Not done, and why

- **"Threads are off · Turn on" in the Project menu** (SYNTHESIS § 5, fable). Not added. It is an offer to turn a feature
  on outside Settings, which ADR-0034 "off means gone" forbids (`scripts/ux/gone.cjs` header). The way back after
  Turn off stays the toast's Undo, and Settings.
- **06/d page states and 19/a with their feature off.** The view tab keeps the name "Threads" or "Provider conversations".
  It needs core: `R-fix-threads-knowledge-1`. 19/a still leaves its page empty when Provider is off; it waits on the same
  request, so it gets the core card instead of a view-made fallback.
- **16/d card words.** `gone.cjs` flags "Agent Runs" inside the core's own "needs … on" card: `R-fix-threads-knowledge-2`.
