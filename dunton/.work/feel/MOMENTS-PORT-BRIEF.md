# Port the picked moments into the place prototype (2026-11-06)

## Founder picks

- **End of the line:** "B2 on right side, C3 on left".
  - Swiping right past the last space plays **B2**: the narrow tide, and the page gives up to 8px.
  - Swiping left past the first space plays **C3**: one rope from the page to a bollard on the window edge. It sags 14px, then pulls taut as the page gives up to 8px.
  - The two sides mean different things. The first space is tied to the quay. Past the last space is open water.
- **New Tab:** **A2**, the lamp that fades with use. The box is solid from the first frame. Over time the lamp goes from full, to a short beam, to a glint.

## Source and target

- **Source:** `.work/feel/moments/index.html`. Read the variants `edge-b2` (about line 563), `edge-c3` (about line 640) and `nt-a2` (about line 734), plus the shared helpers they call. Use Grep and offset+limit.
- **Target:** `.work/shape-presets/place-prototype/`.
  - Read the section map in `index.html` first, then `.work/ask-composer/PORT-BRIEF.md` for the hook conventions.
  - The swipe lives in `more/switching.js`. Look at `G_MV`, `edgeHit`, the `.mvedge` element, and the `MOVE.edge` settings ("Cross freely" and the others).
  - New Tab lives in `more/newtab.js`.

## What to build

1. Add a new file pair, `more/moments.css` and `more/moments.js`. Hook into the swipe and New Tab code; don't rewrite it.
2. **Edge effects:**
   - They play only when the swipe really hits the end. Under the Profile edge settings that is:
     - "Cross freely": the very first and last space across Profiles;
     - the other settings: the ends of the current Profile's line.
   - Read the settings to work out which is the true end.
   - The note keeps saying the truth. On the right: "Last space in {Profile} · All spaces". On the left: "First space in {Profile} · All spaces". It shows at the 8px limit.
   - The page gives at most 8px and springs home. Nothing else moves. This is a rubber band, not a layout shift.
3. **A2 on New Tab:** count uses per Profile in the prototype's state.
   - Use the same steps as the moments page: full lamp, then a short beam, then a glint, at the same use counts.
   - It plays in every New Tab mode (N1 full page, N2 box over the page, N4 draft tab).
   - The box takes keys at once.
4. **Window styles:** the effects must look right in all nine styles (`data-wlook`), in light and dark, and in every layout.
5. **Reduce Motion:** use the same forms as the moments page.
6. **Settings:** don't add a new setting. If Settings has a "Motion" or similar place, mention there that Reduce Motion is respected. Otherwise add nothing.
7. **Guide:** if the guide has a step for swiping or New Tab, let it show the effect once.

## Rules

- Don't touch:
  - `.work/feel/moments/`;
  - `.work/browser-redesign/*`, `scripts/ux`, `TRACKER.md`, `competitors/` and `hero-worlds-colour`.
- Banned on-screen words:
  - AI, Steward, Persona;
  - Agents (except "Agent Runs" and "Outside agents");
  - Thread or threads, Sweep, Connectors, magic, workspace, Reader mode;
  - "Ask" as the chat name;
  - "tools" for setup items.
- Plain simple words on screen.

## Checks

- **Prototype sweep driver:** the first `*sweep*` or `*drive*` `.cjs` in `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/669f078a-2f9a-4369-9078-9bef71cddd77/scratchpad/build-w/`. Run it from `/Users/afurculita/Developer/dunton`. Last run: 116 steps, no errors.
- **New check, edges:** a recorded drag past both ends.
  - Right shows B2 and the "Last space" note; left shows C3 and the "First space" note.
  - The page offset never goes over 8px and returns to 0.
  - No page errors.
- **New check, New Tab:** open New Tab 1, 10 and 50 times and confirm the A2 steps. The box takes typing on the first frame.
- Run both new checks with Harbour glass and with Classic, in light and dark.
- Save frame strips (JPG) to `.work/feel/port-shots/`.

## Report

Your final message: what you built, the files touched, anything that didn't fit, and the check results. At most 200 words, in plain simple English.

CONTEXT ECONOMICS: `index.html` is about 150 KB, so never read it whole. Batch tool calls. Never commit.
