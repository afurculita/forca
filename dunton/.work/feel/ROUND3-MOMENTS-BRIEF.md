# Moments round 3: founder feedback (2026-11-06)

Page: `.work/feel/moments/index.html`. Add variants to it. Keep everything that is there, except where this says drop.
Read first: `.work/feel/BRIEF.md` ("For the builders" part), the page itself, and `judge/astra/moments.md`. The house rules still hold:
- one meaning per image (water = boundary or change, lamp = look here, boat = only Keep and Undo);
- ink and wash, not pink;
- the result shows at once and the effect never blocks a key;
- Reduce Motion form for each variant;
- nothing on body text;
- dark-mode pigments.

## End of the line (swipe past the last space)

- **Drop D (Harbour buoy).** Founder: "D does not work here."
- **C Mooring lines:** the founder likes that the page moves, and the idea of ropes pulling taut. But it is "not that easy to understand". Make **3 to 4 new rope variants** that read at a glance, with no caption needed. Explore yourself; some starting thoughts:
  - The rope ties the page to something the person already sees, like the space line's last dot or the chrome edge. They see what holds it back.
  - The page moves up to 8px, like the macOS rubber band people already know. The rope only explains why it stops.
  - The rope goes slack again on release, with a small settle.
  - One variant where a cleat or bollard is drawn at the very end of the space line, so the edge has a visible "end".
- **A Tide and B Narrow tide:** add one variant of each where the page also moves up to 8px, like C. Name them "A2" and "B2" (or similar) next to the originals.
- Keep the "Last space in Personal · All spaces" note on all of them.

## Opening New Tab

- **A Lamp:** the founder likes it but fears "getting annoying after 50 usages". Make **3 to 4 variants** that solve that. Explore. Ideas:
  - It fades with use: full the first few times, then a short glint only.
  - Full only from a click on the New Tab button. ⌘T gets a quiet form.
  - Full once per day or per space. Otherwise a quick still pool.
  - A much shorter lamp (under 250ms) that lands as a glint on the box rim.

  Show the repeat behaviour on the page: add a control such as "Play as the 1st / 10th / 50th time".
- **B and C Brushstroke:** the founder likes the idea but wants it "more convincing, maybe more realistic". Make **3 to 4 variants** that look like real watercolour on paper. Explore. Ideas:
  - bristle texture (many thin sub-strokes at different opacity);
  - dry-brush gaps where the brush runs out;
  - pigment pooling, and a darker edge where the wash dries (edge darkening);
  - paper grain showing through;
  - speed that varies along the stroke: a fast start and a slow lay-down;
  - a wet sheen that dries to matte;
  - SVG turbulence and displacement filters.

  Reuse the real brush look of the onboarding art in `.work/shape-presets/place-prototype/harbour-art.js` (read only its filter and stroke parts with Grep and offset). It must still feel calm on the 50th use. Say how each variant behaves on repeat.

## Checks

- Same checks as last round: no page errors, no sideways scroll, no banned words, light and dark, Sidebar only and Tab strip, and 390×844.
- Durations in labels must match the code.
- Reduce Motion text must say what the code does.
- Write new judge sheets only for End of the line and New Tab. Put them in `moments/shots/sheets/`; JPG is fine and keeps them small.

## Report

Your final message: what you added (names, one line each), anything you dropped, and the checks run. At most 250 words. Plain simple English.

CONTEXT ECONOMICS:
- Read large files with Grep or offset and limit.
- Batch tool calls.
- Don't touch any file outside `.work/feel/moments/`.
- Never commit.
