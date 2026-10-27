# Dunton homepage, colour round

Founder, 2026-10-27: "give me some prototypes of the homepage of Dunton that are more colorful and with drawn
illustrations like `apps/arki/docs/design-prototypes/hero-worlds/greek-colour-meander-calm.html` — make it
amazing. Look also at novelette and dailycanvas."

## Round 3: full-screen hero, balanced page (founder, 2026-10-27) — overrides Round 2 for the hero only

"For the hero section we can go with full screen animated illustration, but be more balanced in rest."

- **Hero = round 1's hero**, full screen, edge to edge, in the world's medium: the same picture, control and caption.
  It is now gently alive. One arrival on load, then at most 3 slow ambient loops that suit the world (water
  shimmer, drifting clouds, chimney smoke, light breathing through glass, pencil lines settling). No characters
  walking, no game pieces. Loops pause when the hero is off screen. With `prefers-reduced-motion`, show a still.
- **The headline stays the strongest thing in the hero.** It sits on a quiet zone of the art (sky, paper, plain
  wall) at contrast ≥ 4.5:1. Use a paper panel only if the art cannot give that zone. The hero squint test must
  show the headline first.
- **The hero ends with the medium's own edge into the cream page**: a wet watercolour edge, the cut line, a lead
  line, the map neatline.
- **Everything below the hero = round 2**, unchanged: calm cream ground, the product leads, at most 4 small spot
  drawings, one deep colour plane for Questions, the closing as one bounded band.
- **Files:** copy `<world>-balance/` to `<world>-fullhero/`, port the hero from `<world>/src/`, and write
  `<world>-fullhero.html`. Helper scripts and temp files go in `<world>-fullhero/tmp/`, never anywhere else.

## Round 2: balance (founder, 2026-10-27) — overrides anything below

"The focus on illustrations is exaggerated. I don't see contrast between things because of it. The illustrations
should enhance the message, not take the entire control over everything."

Round 1 went too far. Its rule 7 said to paint every section edge to edge, so the art, the type and the product all
competed and nothing stood out. Round 2 keeps each world, its medium, its control and its copy, and gives the art a
budget. It is the same balance the founder set for Avocabo reading pages on 2026-10-26: a serious editorial base,
colour in planes, budgeted drawing.

**Budgets**

1. **Calm ground.** The page ground is cream `#FFF7EC`, or a quiet tint of it. Type and product sit on plain ground.
   They never sit over art, and never on cards floating over art.
2. **Hero.** One bounded picture, at most 45% of the first desktop screen (35% at 390×844). It sits beside or below
   the headline and meets the ground with the medium's own edge. Nothing is drawn behind the headline, lede or calls
   to action. The control stays next to the picture.
3. **Below the hero, the product leads.** The real browser sits on plain ground, on a paper sheet with a thin rule.
   The world touches only its edges: a sill, a shadow, or one small drawn object beside it.
4. **Spot drawings.** The feature rows, the delight and the questions together get at most 4 small drawings. Each one
   is at most 25% of its row, beside the text and the crop, never under text. A row may have none. Use fewer, larger
   elements, with plenty of empty space.
5. **Closing.** The world's end state is one bounded band, at most 50% of a screen, with the headline on plain ground.
6. **Colour.** Saturated colour lives in the drawings and in solid flat planes (no texture behind text). Use at most
   3 colour planes per screen. One section (for example Questions) may sit on one deep solid plane with cream text.
   Never pale on pale.
7. **Hierarchy.** The headline comes first, the product second, the drawing third. The squint test must show this.
8. **Detail.** The drawings keep their craft but lose the clutter: half the objects, more air. Around text and
   product the art stays quiet.

**Squint test (required before reporting).** For each slice, run
`magick <slice>.png -resize 25% -blur 0x3 <slice>-squint.png`, put the squint versions in one montage and look at it.
On every screen, the headline (or section title) and the product must be the strongest-contrast things. If a drawing
wins anywhere, cut it back.

**Files.** Round 1 stays as it is, for comparison. Copy `<world>/` to `<world>-balance/`, change its build output to
`<world>-balance.html`, and work only there.

## What changes from `../../docs/brainstorming/20-hero-worlds/full/`

The `../../docs/brainstorming/20-hero-worlds/full/` pages kept the right rules but painted them in pale pastels on cream. Most sections below the hero
were cream with a small picture. The pages the founder loved since then do the opposite:

- `apps/arki/docs/design-prototypes/hero-worlds/greek-colour-meander-calm.html`: a detailed painted temple, a
  textured sky and sea, every section painted edge to edge, the product on paper sheets inside the art.
- `apps/dailycanvas/docs/design-prototypes/hero-worlds/museum-cutaway.html` ("next level"): a dense
  coloured-pencil cross-section, full of small drawn things.
- `apps/novelette/docs/design-prototypes/hero-worlds/storybook-rises.html` (picked): deep saturated colour in
  every section, the real product framed as book pages.

So this round is **dense, saturated, fully drawn pictures in every section**, while it still reads as calm art.

## The four worlds

Same copy and outline in all four, so they compare fairly. Only the world, its medium and its control change.

| File | World | Medium | Headline | The one control (`#dial`) |
| --- | --- | --- | --- | --- |
| `harbour.html` | An island harbour town, houses stacked up a hill, a lighthouse, paper boats | Saturated watercolour and ink nib on cold-press paper | "Tabs drift. Work stays." | **The wind** (0→1): loose paper boats drift out of frame, bunting lifts, the houses stay |
| `cutaway.html` | The Project house, cut open floor by floor | Coloured pencil and ink on cream, an architect's section drawing | "Tabs are windows. Projects are the house." | **The cut** (0→1): the street front, its windows lit like tabs, slides away to show the rooms behind |
| `glasshouse.html` | A Victorian glasshouse where Projects grow in labelled beds | Leaded stained glass and a painted interior | "Tabs come and go. Projects grow." | **The sun** (hour 7→19): coloured light crosses the floor and benches, keeping the shape and lead lines of each pane |
| `atlas.html` | A pictorial map of your work: Project towns, roads, rivers, a coast | Gouache and ink on Dunton's survey paper (contour lines, meridians) | "Right where you left it." | **Weeks away** (0→21): the season turns, the pencil wander-lines (tabs) fade, the inked roads and towns (Projects) stay |

### Notes per world

- **Harbour.** The direct heir of `../../docs/brainstorming/20-hero-worlds/full/archipelago.html`, the founder's favourite Dunton page. Keep its idea
  (the wind takes the tabs, the islands stay) and raise the craft to the arki temple's level: many painted houses
  in the five brights, roof tiles, shutters, washing lines, a striped lighthouse, a harbour wall, a deep sea.
  The scroll moves through the day: morning, noon, golden hour, dusk.
- **Cutaway.** Learn the drawing technique from `museum-cutaway.html` (do not copy its subject). The scroll moves
  down the house: the roof, the main room with the House Project desk (the real browser), the Projects room, the
  hall with a note on the door (come back), Steward's room with its trays, the cellar with drawers of plain files
  (receipts). Section edges are the drawing's cut line with poché hatching.
- **Glasshouse.** Learn the lead-light technique from `apps/dailycanvas/docs/design-prototypes/hero-worlds/museum.html`
  and `stained-glass.html`: light keeps the shape and lead lines of the glass that throws it. It is never a soft
  glow, and it never washes out the product. The scroll moves through the weeks: seedlings, leaves, buds, bloom.
- **Atlas.** Dunton's identity is already a survey map (`apps/dunton/DESIGN.md` § Visual Seeds: contour ground,
  datum rule with chain ticks, compass rose, benchmark stone, theodolite). Make it a mid-century pictorial map,
  bright and charming, with small drawn towns. Pencil versus ink is the product truth: surveyors draw in pencil,
  then ink what stays. The scroll follows one inked road from town to town; each feature row is a stop on it.

## Page outline (same in all four)

Copy every word from `../../docs/brainstorming/20-hero-worlds/full/archipelago.html` (sections at lines 254–450, footer after). Do not invent facts.
Only the headline and the `Fig.` captions change per world.

1. **Header.** The lowercase `dunton` wordmark in Bricolage Grotesque 300, with the d logomark before it: an ink
   stem with the bowl swinging through teal, sunflower, coral and violet (shape: the receipt watermark path in
   `../../docs/brainstorming/19-identity-prototypes/real-browser.html` line 556). Never bold or capitalised. One link: "Add to Chrome".
2. **Hero.** One composed picture fills the screen. Headline, lede, "Add to Chrome", the small "Mac browser: join
   the waitlist". The control with a mono caption under it: `Fig. 1 — 07:30. …` saying what the picture shows.
3. **The real thing** (`#real-thing`). The real browser, `../../docs/brainstorming/19-identity-prototypes/real-browser.html?theme=light`,
   in an iframe with `id="real"`, framed inside the art where the world would hold it (a window in the harbour
   house, the desk in the cutaway, a bench in the glasshouse, the cartouche or a pinned sheet on the atlas).
   A mono label invites a click. If nobody touches it for about a second after it scrolls into view, it nudges once.
4. **Four feature rows** (`#features`). Mono kicker `No. 01 · 12:10`, the title with a full stop, two lines of body,
   and a framed scene from the world. Inside each frame is a **crop of the real browser**: the same iframe, scaled,
   `pointer-events:none`, translated to show the part that matters. Copy the crop rectangles (`data-r`) and the
   crop code from `../../docs/brainstorming/20-hero-worlds/full/archipelago.html` (CSS line 123, JS near line 1010). Never redraw the product UI.
5. **One hidden delight** (`#delight`, a `<button>` with `aria-expanded` or `aria-pressed`). Small, optional, in
   the world, your own idea. No score, no reward, no counter.
6. **Questions** (`#faq`). The five answers, verbatim. The heading sticks while the answers scroll.
7. **Closing.** The world's journey ends (dusk, the lights on, full bloom, home on the map). One line and the CTA.
8. **Footer.** Small and quiet, verbatim from `../../docs/brainstorming/20-hero-worlds/full/archipelago.html`.

## Rules (founder-approved, binding)

1. **The hero is a picture.** One composed illustration in one medium, drawn in code. No playset, no wandering
   characters, no game pieces.
2. **Motion settles.** One arrival on load, then rest. At most one tiny ambient loop, paused off screen.
   Honour `prefers-reduced-motion` (show the settled state).
3. **One control, one number.** It changes the mood of the whole picture. No targets, scores, counters, rewards.
4. **No HUD on the art.** No floating labels, tooltips or hint chips in the hero. One mono caption.
5. **The product is the product.** The real browser keeps its own design. Never restyle it into the world.
6. **Editorial type.** Bricolage Grotesque for headlines, IBM Plex Sans for body, IBM Plex Mono for captions
   (`Fig. 2 — 10:40. …`, like museum labels). Generous space. Text over art sits on a paper panel (contrast ≥ 4.5:1).
7. **Colourful, in every section.** (Round 1 wording, replaced by § Round 2: balance.) Paint each section edge to edge. Palette: Dunton's five brights (magenta `#E4599B`, teal `#3ECFB2`, sunflower `#FFC945`, coral `#FF6B4A`,
   violet `#8B5CF6`) as pigments, deepened and broken the way paint is (ultramarine shadows, viridian, ochre,
   brick), plus cream `#FFF7EC` and warm ink `#33291F`. Never a magenta→violet or orange→pink gradient sky.
8. **Ornament restraint.** At most 3 motif kinds per page, repeated with rhythm. Fewer, larger elements with space
   between. One dominant line colour.
9. **Sections meet with an edge in the world's own medium**: a wet watercolour edge, the drawing's cut line, a lead
   line, a map neatline with graticule ticks. Never a torn-paint edge.
10. **Never these:** gradient text, pulsing-dot pills, blurred colour blobs, coloured uppercase kickers, coloured bars
    glued to a card edge, confetti dots, Instrument Sans or Instrument Serif, clip-art.

## Technical

- **Folder layout** (all scratch, under `apps/dunton/.work/hero-worlds-colour/`): `<world>.html` is the page;
  `<world>/src/` holds its source parts and `<world>/build.cjs` assembles them; `<world>/shots/` holds screenshots;
  `art/` holds drop-in stills; `tools/slices.cjs` is the screenshot checker; `ref/sheet.png` shows the references.
- One self-contained HTML file per world in this folder. Inline CSS and JS. External loads: Google Fonts only
  (Bricolage Grotesque, IBM Plex Sans, IBM Plex Mono). No libraries.
- Art is SVG (or canvas where the medium needs it) drawn by inline JS, seeded so it is the same on every load.
  The drawing toolkit in `greek-colour-meander-calm.html` is free to reuse: CSS lines 1–160, SVG filters lines
  505–575 (`wash`, `wet`, `washS`, `bodyF`, `edgeF`, `nib`), helpers lines 848–975 (`wash`, `body`, `inkGroup`,
  seeded `rng`, `wobble`, `curve`, `band`, `sky`, the paper tile and deckle mask), and `frame()` near line 1239
  for how one number drives the whole picture. **Never read these big files whole: grep, then read line ranges.**
- **Drop-in slots.** Keep the loader from `../../docs/brainstorming/20-hero-worlds/full/archipelago.html` (near line 811): each scene first tries
  `art/<world>-<slot>.jpg` and shows it instead of the code art if it loads. List every slot with its size in a
  header comment. The probes' `ERR_FILE_NOT_FOUND` messages are expected.
- Works at 1440×900 and at 390×844 with **zero horizontal overflow**. On phones, re-compose the art for portrait
  (do not just shrink it) so the headline sits on quiet art.
- IDs for the shared checks: `#dial` (`<input type="range">`) with `<output id="dialOut">`, `#real`, `#features`,
  `#delight`, `#faq`.
- Accessibility: `aria-hidden` on decorative art, a label on the control, keyboard focus visible, alt text on images.

## Traps already found

- Class names like `top` or `bottom` on decorative SVGs collide with layout rules. Use unique names (`edge-top`).
- A filter sized from the shape's own box clips wide shapes. Give edge filters `filterUnits="userSpaceOnUse"` with
  an explicit region.
- `mix-blend-mode: multiply` can only darken. Lights (lit windows, light through glass, sun on water) must be
  opaque paint or `screen`, drawn after any dark glaze.
- Yellow glazed over blue with multiply turns green. Keep sky bands to their own height ranges.
- The base pages' `settle()` adds `.settled`, which turns off every animation. Remove it for a shot that must show
  motion.
- Too many SVG filters make scrolling slow. Use the reference page as the budget; reuse filters by id.
- `rm`, `cp` and `mv` are aliased to interactive prompts. Use `\rm`, `\cp -f`, `\mv -f`.
