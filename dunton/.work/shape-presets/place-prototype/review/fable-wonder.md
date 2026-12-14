# fable-wonder — amazing and interactive, still calm art

## Verdict

Works: the day as progress, the ghost window that morphs, boats that sail in, the lamp that turns once.
Holds it back: the picture only answers clicks; between clicks it is a still print. The person's own things (bookmarks, Profile, source browser) leave no mark on the town; "Open Dunton" is a cut, not a moment.
Fix: let the harbour answer the hand, and let choices leave visible marks, with what `harbour-art.js` already returns.

## Proposals

**1. Wind under your hand (top).** Moving the pointer over the picture is a breeze: bunting lifts, laundry swings, the lamp's pennant stretches, boats bob more. Still pointer, still air. Why: the picture becomes a place on every step, with nothing added at rest. How: `H.harbour` returns `H.wind`, an array of functions (0..1), unused today; keep it on `parts.HB.wind` (and the dusk harbour's). In `loop()` ease `windNow` toward a target set from pointer speed (`pointermove` on `ob`), decaying to 0.1; call each wind function; scale `bobY`/`bobR` in `placeBoat` by `1 + windNow`. In `startImport` hold the target at 0.7 for `DUR`: boats arrive on a rising breeze. Off under `reduce`. Cost S.

**2. Wind the lamp by hand.** On step 3 the lantern is a handle. Hover: a soft halo. Drag around it: the beam follows; let go and it eases round to rest on the town. Arrow keys do the same with focus. "On this Mac" still winds it by itself; with "Off" a drag lights it only while held, so the person feels what they turned off. Why: the caption promises "wound by hand"; make it true. How: in `paint()` add a transparent circle (r 60) at `parts.lantern` in the `lamp` layer, `pointer-events:all`, `tabindex=0`, `aria-label="Turn the lamp"`. `lampTo` already has `at(angle)` and `end`; on `pointermove` take the angle from the circle's screen centre and call `at`; on `pointerup` run the existing ease to `end`. Cost M.

**3. Dusk shows what you brought.** Boats sail in the colour of the source browser. At dusk the lit windows follow the bookmarks: all lit if they came over, a few if you started fresh. Why: the person's data visibly becomes the town. How: `addBoat(..., col)` already accepts a hex (`paperBoat` does `C[cn] || cn`); pass `src.tile`. Paint the dusk layer in `stage()` on first entry to step 4 instead of in `paint()`, with `lit: bookmarks brought ? 1 : .3` (`house()` lights a window when `r() < o.lit`). Cost S.

**4. The Profile has a house.** On step 3 the front house nearest the quay gets a small inked tag, "Personal". At dusk its windows light first, half a second before the rest. Fine print: "another Profile gets its own house". Why: "Profile" is the one word here the person cannot see. How: `parts.HB.town.fronts[0]` has `x`, `w`; add an SVG `text` (Plex Mono, ink) at `760 + x + w/2, 806` in the `lamp` layer, hidden until step 3. Early light: one `rect` of `C.lamp`, `mix-blend-mode:screen`, over that house, faded in 500 ms before `parts.dusk`. Cost M.

**5. The finale: the light finds your space.** On "Open Dunton" the beam swings from the town to the space button behind, and the harbour closes into that point. Skip does the same in short: sky to dusk in a second, lamp winds, boats leave, close. Why: the last second is what people remember; today both ends are a cut. How: `finish()` already has the space button centre (`cx`, `cy`); before adding `closing`, rotate `parts.rot` toward it (lantern from the glow circle's screen rect) over 700 ms. Skip: class `ob.fast` (0.9 s transitions), `stage(4)`, `finish` after 1400 ms. Cost S.

**6. Hover previews the window.** Hovering or focusing a layout card morphs the ghost window; leaving snaps back to the pick; clicking keeps it. Why: four cards compare in two seconds without committing. How: `placeGhost(previewId)`; `pointerenter`/`pointerleave`/`focusin` on `.ob-lay`; `.gw-p` transition 0.45 s while previewing. Cost S.

**7. Boats lean from the hand.** A boat under the pointer leans away a few degrees, dips, settles. No grabbing. Why: "Tabs drift", literally, before a word is read. How: in `loop()` map the pointer into picture units with `parts.boats.getScreenCTM().inverse()` (includes the camera transform); boats within 90 units get `b.lean` (rotate ±6°, y +2), eased out in `placeBoat`. Cost S.

## Words

| Current | Better |
| --- | --- |
| Fig. 4 — 18:10, golden hour. The lamp is wound by hand. | Fig. 4 — 18:10, golden hour. Wind the lamp: drag it round, or choose below. |
| Fig. 5 — … The houses stay, and the lamps are lit. | Fig. 5 — 20:40, dusk. The boats go. The lit windows are what you brought; they stay. |
| Choose one to go on | Choose one to continue |

## Do not do

- Drag boats to a dock, or count what you dock: a game.
- One boat per bookmark: clutter and slow; windows carry that count.
- Beam follows the pointer on every step: tiring, fights the camera.
- Camera parallax on pointer: fights the 2.6 s camera transition and the lamp-drag maths.
- Hover labels on houses naming features: heavy at rest.
- A "name your Profile" field: a fourth choice; the house is called Personal.
- Sound, confetti, sparkles, pulsing anything; auto-playing the day while the person reads.
