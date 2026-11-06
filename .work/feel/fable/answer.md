## 1. What makes today's screens read as AI-generated

1. **A pink halo on every focused box.** The address field, the New Tab box and the palette all use a magenta 1px border, plus a 3px pink outer ring, plus a 40px shadow (`newtab.css:6`, `.asfind:focus-within`). This is the stock "AI prompt box" look.
2. **An empty page with one centred pill input** (sb-1, middle row). This reads as a chatbot start page. The placeholder is set in IBM Plex Mono at 16px in the large shots but in Sans in the small ones, so it reads as a "prompt field".
3. **Palette rows that explain themselves.** Every row has an icon, a bold title and a grey sentence under it. Section labels are uppercase and letter-spaced ("THIS PAGE", "COMMANDS"). It looks like the shadcn command menu, and "Keep this page" appears twice (st-1, bottom right).
4. **A prompt-builder sentence** (`Chat ▾ · On this Mac, quick ▾ · about this page ▾ :`) with a pink "Send ↵" pill.
5. **Bright letter squares** standing in for favicons (L/F/S/P), and **a pink status dot** before "Lighthouse lenses".
6. **One shadow and one radius for everything.** `0 14px 40px #33291F2E` and 9–14px corners are on `.cmenu`, `.mvedge`, `.allsp` and the choice cards. Popovers are pure `#FFFFFF` on cream. Nothing has depth hierarchy.
7. **Generic motion.** `switching.css` uses `cubic-bezier(.2,.7,.2,1)` at 160–260ms fades, and `mvEdge .18s ease-out` is a 4px slide. DESIGN.md's needle ease (`cubic-bezier(.3,1.42,.36,1)`) is never used. The `.mvcap` toast is a dark pill at top centre.
8. **The brand is missing from the product.** The contour ground, panel grain, nib ink and lamp live only in onboarding. Without them the chrome is a stock kit on cream.

## 2. Liquid Glass, translated to cream and kept simple

What Apple says (WWDC25 "Meet Liquid Glass", Apple Newsroom):
- Glass is "a distinct functional layer for controls and navigation", not content.
- "Always avoid glass on glass."
- Use the Regular variant. Never mix it with Clear.
- Tint "only… primary elements and actions".
- Elements "materialize… by modulating the light bending", instead of fading.
- Shadows adapt: stronger over text, lighter over plain ground.
- Reduce Transparency makes glass frostier. Reduce Motion removes the elastic behaviour.

**Our recipe: one "cream glass" class.**
- `background: color-mix(in srgb, var(--raised) 86%, transparent)`
- `backdrop-filter: blur(20px) saturate(1.3)`
- Our 4% grain tile on top.
- `box-shadow: inset 0 1px 0 #FFFFFFB3, inset 0 0 0 .5px var(--line)`
- Outer shadow `0 6px 18px #33291F14`. Over host-page text, raise it to `0 10px 28px #33291F2E`, as Apple's adaptive shadow does.
- Dark: tint `--raised` (`#2B241D`) at 82%, highlight `#F3E9DA1F`.
- Over a host page, keep DESIGN.md's ratified 92% tint for legibility.
- Corners are concentric: inner radius = outer radius − inset.

**Glass:**
- The sidebar, as a floating pane inset 8px from the window edge.
- The tab strip and toolbar.
- The address/New Tab box when it floats over a page.
- The swipe-edge card and the Profile-cross card.

**Paper (opaque `--card`/`--bg`):**
- The palette's result list inside the glass box, so there is no glass on glass.
- Menus that open from glass.
- Settings, the Library and Chat bodies.

**Never glass:**
- The web page and Reading view.
- Quotes, drafts, diffs and receipts.
- Sign-in, permission and payment prompts.
- Anything in the Banking space.
- Glass stacked on glass.

**Tint:** the magenta fill goes only on Send and the active space. Focus becomes a plain 2px `--primary` outline, with no wash halo.

**Accessibility:** Reduce Transparency means 100% `--raised` and no blur. Increase Contrast means the border becomes `1px var(--fg)` at 40%.

## 3. Branded effects from the harbour

**Shared set-up.** One `<svg class="fx">` overlay sits over `#win` with `pointer-events:none`. It reuses the `wash`, `washS` and `nib` filters from `harbour-art.js`. Every effect uses DESIGN.md's durations (120/200/300/440/700/900ms) and the needle ease.

### (a) Swipe past the last space: the tide meets the quay wall

**Today:** `switching.js:201` resists up to 64px, then shows a card.

**What moves:**
- While dragging, a vertical ink line draws along the pushed edge. It is the quay wall: `stroke:#4A3B2C`, 1.4px, nib filter, `stroke-dashoffset` follows the drag.
- A watercolour wash piles up against that wall. Its width equals the existing `dx` (at most 64px). Fill is the space's colour `var(--pt)` at 18%, `mix-blend-mode:multiply`, with the `washS` edge.

**On release past 36px:**
- Two inked ripple arcs draw in over 200ms.
- They then travel 28px inward and fade over 440ms, needle ease.
- The wash slides back out over 300ms, then the edge card appears.

**Reduced motion:** no rubber band. A still 3px ink line shows at the edge for 600ms, then the card.

**Why it is ours:** this is the onboarding's water hitting stone, drawn with our nib. It is not an iOS bounce.

### (b) Opening New Tab: the lamp finds the box

**What I could confirm:**
- Dia 1.15.0 notes say the New Tab Page "uses your profile color, with a theme‑colored gradient animation under the command bar". It fades in and shimmers.
- Dia's team say they "fluidly animate" the Assistant Bar.
- I found no exact timing or easing for Dia.
- I could not confirm how Arc's command bar animates, so I am not describing it.

We do a lit, directed beam instead of a shimmer. It continues the onboarding finale, where the beam ended on the space button.

**Timeline:**
1. **0ms:** the box is focused and takes typing at once. Nothing ever waits on the effect.
2. **0–300ms:** a beam wedge (`H.beamPath`, spread 5.5° with a 2.2° core) starts at the space button and swings 18° to rest on the box centre, ease-out cubic. This is the same curve as `turnTo` in `onboarding.js`.
   - Light theme: lamp `#FFD45E` at 0.28, `multiply`, `wash` edge.
   - Dark theme: `#FFE6A6`/`#FFF1C9` with `screen`, exactly as in `harbour-art.js`.
3. **120–420ms:** the box materializes. Glass tint goes 0 → 92%, blur 0 → 20px, scale .97 → 1, needle ease.
4. **300–420ms:** a nib ink rule draws under the input (`stroke-dashoffset`). It stays as the input's bottom line.
5. **420–1120ms:** the beam narrows and fades. A pool of lamp wash under the box fades to 0 over 700ms. At rest, nothing remains.

**Repeats:** another ⌘T within 10 seconds skips the beam and only materializes the box.

**Closing:** the box dematerializes in 200ms. The beam does not return.

**Reduced motion:** the box appears instantly with a still lamp pool, which fades out over 200ms. Opacity only.

### (c) Other moments where one effect helps

1. **Keep this page.** A paper boat (`paperBoat`, in the tab's colour) sails along a curve from the title to the Knowledge row in 700ms. It lands with a single ripple ring. *It tells you:* where the page went. *Reduced:* the row count ticks and the row holds `--wash` for 1s.
2. **A citation clicked in Chat.** The beam points from the chat pane to the quoted passage. The passage takes a lamp wash that fades over 2s. *It tells you:* "it came from here." This is our "every claim has a source" promise, made visible. *Reduced:* the highlight only.
3. **Crossing into another Profile.** This replaces the 6px coloured border. The tide comes in: a wash of the Profile's colour crosses the window with a `washS`-displaced edge in 440ms, then ebbs over 300ms. *It tells you:* you are in Work now. *Reduced:* a still tint for 600ms.
4. **An Agent Run finished while you were away.** The Runs icon's lamp lights, a steady `#FFD45E` wash fill that holds until you open the Run. It never pulses. *It tells you:* something waits for you. *Reduced:* identical, since it is already still.
5. **Back or forward with no history left.** The same tide-against-the-quay as the swipe end, at the toolbar edge. *It tells you:* there is nowhere further to go.
6. **Dragging a tab to another space or into split view.** The tab tilts with the drag speed, like the wind on the washing line (`rotate = speed × 6°`, capped at 8°). It settles at 0 with the needle ease in 300ms. *It tells you:* it is being carried. *Reduced:* no tilt.
7. **Undo close tab.** The boat sails back into the strip in 440ms. *Reduced:* the tab appears in place.
8. **A space's last tab is closed.** An inked horizon line draws once across the empty page in 700ms and stays as a quiet still. *It tells you:* the space is empty, not broken.

**Never use an effect on:**
- typing, scrolling, hover, or ordinary tab switches;
- errors, warnings, permission prompts, sign-in, payments, or the security lock;
- the Banking space, Reading-view text, or Settings;
- anything that blocks input or loops ambiently in the chrome.

The same effect never plays twice within 10 seconds.

**Why none of this is a trope:** each effect is light with a source, water with an inked edge, or paper that folds. All of it comes from `harbour-art.js`. There are no glows, gradients, sparkles or shimmer.

Sources: [Meet Liquid Glass, WWDC25](https://developer.apple.com/videos/play/wwdc2025/219/) · [Apple Newsroom, June 2025](https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/) · [Dia updates](https://www.diabrowser.com/updates) · [The strategy behind Dia's design](https://browsercompany.substack.com/p/the-strategy-behind-dias-design)
