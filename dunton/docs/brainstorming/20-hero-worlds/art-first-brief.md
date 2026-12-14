# Hero worlds, round 2: art first

Founder feedback on round 1 (2026-10-23): all four heroes "feel too much like a game, like inside a game. ardia.dev doesn't seem like that. There is a balance."

## Why round 1 felt like a game

| Round 1 did | Ardia does |
| --- | --- |
| 3D toy assets (low-poly, plasticine, candy vector) | One painting in one real craft medium |
| Many loops at once: bobbing tabs, birds, trams, NPCs | One arrival (the sunrise), then the picture rests |
| A drag-to-target mechanic with rewards (counters, bursts, receipts) | One control that changes the mood of the whole picture |
| HUD over the art: labels with counts, tooltips, hint chips | One mono caption hint; the art stays clean |
| Product truth acted out by game pieces | The real product, framed inside the painting like a window |

## The rules (the balance)

1. **The hero is a picture.** One still fills the screen, made in one real medium. Code adds light and small motion on top; it never draws the world.
2. **Motion settles.** One arrival on load, then rest. At most one tiny ambient loop, paused off screen.
3. **One control, one number.** The toy changes the whole picture's mood through one value (like Ardia's `--t`). No targets, scores, counters or characters.
4. **No HUD on the art.** No floating labels, tooltips or popping receipts in the hero. One mono caption may hint at the control.
5. **The product is the product.** From the second section, the real Dunton Browser ([real-browser.html](../19-identity-prototypes/real-browser.html)) sits inside the art like a window, in its own design.
6. **Editorial type.** One big headline, mono captions like museum labels, generous space.
7. **Play is hidden lower down.** One small, optional delight per section, never in the way.

## Art source

Founder, 2026-10-23: no local model download. The founder may generate the stills later; until then the illustrations are drawn in code.

- The code draws **one composed illustration in the world's medium**, not a playset: fixed framing, no wandering characters, no game pieces. Rule 1 still holds in spirit: the world is a picture.
- **Drop-in slots.** Each page first tries `art/<world>-a.jpg` (and `-b.jpg`, `-c.jpg`, `-d.jpg`, plus `-a-portrait.jpg` for phones). If a file loads, it replaces the code illustration for that state. If not, the code illustration shows. Worlds: `night-town`, `pop-up-paper`, `archipelago`, `clay-diorama`.

## The four worlds

Each world: one medium, one hero still (plus a second state where the control needs one), art-directed crops for 16:9 and 9:16, two scroll scenes. A second state is made by image-to-image from the first at low strength, so the two match and can cross-fade.

### Night town

- **Medium:** gouache illustration on paper, visible brush and grain.
- **Headline:** "Your work waits up."
- **Control:** the street clock sets *days away* (0 → 21). Turning it deepens the dusk and lights the windows one by one. Code builds the window masks from the difference between the dark and lit stills, then reveals them left to right as the number rises.
- **Stills:** (A) street at dusk, Project houses dark; (B) the same, every window warm; scroll: (C) a kitchen window seen from the street, (D) the kitchen inside.

### Pop-up paper

- **Medium:** a studio photograph of a real paper-craft pop-up book: card stock, white cut cores, soft shadows.
- **Headline:** "Tabs flutter. Projects stay."
- **Control:** the pull tab sets *how open the book is* (0 → 1). State A is half open; state B is fully open. Cross-fade with a slight parallax on two cut-out plates (sky, ground).
- **Stills:** (A) pop-up landscape half open; (B) fully open, the three Project buildings standing; scroll: (C) the House front opened like a dollhouse, (D) loose paper slips settling on the page.

### Archipelago

- **Medium:** watercolour and ink on cold-press paper, loose washes, white paper showing through.
- **Headline:** "Tabs drift. Work stays."
- **Control:** the wind (0 → 1). As it rises, the loose paper boats drift out of frame and the water shimmers; the islands stay. That is the product truth as weather, not as a game.
- **Stills:** (A) calm sea, islands, many paper boats; (B) the same with the boats gone and wind on the water; scroll: (C) the House island close up, (D) a jetty at dusk.

### Clay diorama

- **Medium:** a macro photograph of a real plasticine diorama, tilt-shift, fingerprints, studio light.
- **Headline:** "Make your work stick."
- **Control:** *focus* (0 → 1). Dragging racks focus from the loose clay tabs in the foreground (blurred clutter) to the Project workshop behind (sharp). Built from one still plus a depth-blur layer in code.
- **Stills:** (A) the diorama, focused on the workshop; scroll: (C) the House with its roof lifted, (D) the same village a week later.

## Image prompts

Shared suffix for every prompt: *"Palette: magenta #E4599B, teal #3ECFB2, sunflower #FFC945, coral #FF6B4A, violet #8B5CF6, warm cream #FFF7EC, warm ink #33291F. Calm, joyful, unhurried. Leave the top third quiet for a headline. No text, no letters, no logos, no people's faces, no glow effects."*

Never: oil paint or impasto, meadows, sheep, a sun as the subject, torn paint edges.

- **Night A:** "Gouache illustration on textured paper of a small candy-coloured town street at deep dusk: a magenta gabled cottage, a teal studio with a round porthole window, a sunflower workshop with a sawtooth skylight roof, their windows dark. A stone viaduct behind, string lights unlit, wet cobbles, a cast-iron street clock on a post at the right. Violet sky fading to teal at the horizon, visible brush strokes and paper grain, wide 16:9."
- **Night C:** "Gouache illustration of a cream-framed four-pane kitchen window at night seen from the street, warm light inside, a sunflower wall with pinned paper notes and wood floor samples on a table, flower box below, violet night around, brush texture."
- **Paper A:** "Studio photograph of a real paper-craft pop-up book, half open on a warm cream desk: layered card-stock hills in magenta, coral and violet, a teal paper sky, puffy cream paper clouds on thin wooden sticks, three small folded paper buildings (cottage, studio, domed lab) still half lying flat, white cut cores on every edge, soft window light from the left, shallow depth of field, wide 16:9."
- **Archipelago A:** "Loose watercolour and ink on cold-press paper: a bright teal sea seen from a low angle, three small islands (a magenta hill with a cottage, a violet one with a striped lighthouse, a coral one with a domed lab), many small folded paper boats in cream, magenta and sunflower drifting on the water, wet-on-wet sky in sunflower and coral, white paper showing through, fine ink lines, wide 16:9."
- **Clay A:** "Macro tilt-shift photograph of a handmade plasticine diorama on a seamless sunflower paper sweep: a round island of layered clay, a coral clay house with a magenta roof, a violet booth with curtains, a cream-and-violet domed lab, small rounded clay tab shapes scattered in the foreground out of focus, visible fingerprints, soft studio softbox light, gentle contact shadows, wide 16:9."

Make each second state (B) by image-to-image from A at strength 0.35–0.5, changing only what the control changes. Make each 9:16 crop by outpainting A, or by regenerating with the subject centred.

## Full page (round 3)

Founder, 2026-10-24: grow all four worlds into full pages. Same outline for all four, so they compare fairly. Each page lives at `full/<world>.html` and starts from `round-2/<world>.html`.

**The journey.** Scrolling moves the world forward, one moment per section, like Ardia's one hour per section. Each world picks its own axis (time of day, tide, pages of the book, the studio light). The hero's control and the scroll share the same number where that makes sense. Sections meet with an edge in the world's own medium (a wet watercolour edge, a cut-paper edge, a clay lip, a painted horizon), never Ardia's torn paint edge.

**Sections, in order:**

1. **Hero.** The round-2 hero, with its listed gaps fixed.
2. **The real thing.** The real browser (`../19-identity-prototypes/real-browser.html`) framed in the art. A mono label invites a click. If nobody touches it for about a second after it scrolls into view, it nudges once.
3. **Four feature rows.** Each row has a numbered mono kicker (No. 01 to No. 04), a short title ending with a full stop, two lines of body, and a framed scene from the world at that moment. Inside each frame is a **crop of the real browser**: the same iframe, scaled, with `pointer-events: none`, translated to show the part that matters. Never redraw product UI.
   - No. 01 **Projects, not tabs.** Tabs come and go. A Project keeps its pages, notes and open questions for weeks. Crop: the Projects list and the Kept list.
   - No. 02 **Come back to it.** Away three weeks? Dunton shows what changed and what is next. Crop: the return summary (signals).
   - No. 03 **Steward suggests. You decide.** Steward tidies and proposes. Nothing is written until you accept. Crop: the suggestions with accept and dismiss.
   - No. 04 **Receipts. Your files.** Every save leaves a receipt. A Project is a folder of plain files on your disk. Crop: the receipts.
4. **One hidden delight.** Small, optional and in the world (for example, a lamb-to-find kind of game, but your own idea). Reached from a small card. Never in the way.
5. **Questions.** Five short, honest answers. The heading sticks while the answers scroll. Facts to use (do not invent others):
   - Dunton for Chrome comes first, as an extension. Dunton Browser for Mac comes later, on the same Projects.
   - A Project is a folder of plain files you own. It works offline. The cloud is optional and asked for each time.
   - Capture is explicit. Dunton never reads your history, cookies, passwords or form values.
   - Steward never writes without your yes. Every write gets a receipt.
   - Tabs still work as tabs. A Project just keeps what matters.
6. **Closing.** The world's journey ends (dusk, night, the book closing, the tide out). One line and the call to action.
7. **Footer.** Small and quiet. Three short link columns and plain legal copy.

**Calls to action.** The primary is "Add to Chrome". The secondary is a small "Mac browser: join the waitlist". This matches what exists today.

**Still true from round 2's rules:** one picture per section, motion settles, no HUD on the art, no game mechanics outside the hidden delight, and drop-in `art/` slots for every scene (name new slots `<world>-e.jpg` and so on, and list them in the report).

## Drop-in image slots (full pages)

Save stills as `20-hero-worlds/art/<world>-<slot>.jpg`. A file that loads replaces the code art for that scene. Sizes are what the builders asked for; the pages crop to fit. `-portrait` files are 9:16 phone versions.

| Slot | Archipelago | Clay diorama | Night town | Pop-up paper |
| --- | --- | --- | --- | --- |
| a | hero calm, 2400×1500 | hero, 2400×1350 | hero dusk, windows dark, 1600×905 | hero half open, 2880×1620 |
| b | hero windy, boats gone, 2400×1500 | — | same as a, every window lit, 1600×905 | hero fully open, 2880×1620 |
| c | House jetty (the real thing), 2400×1950 | — | magenta House wall, 1600×1000 | House opened like a dollhouse, 2880×1620 |
| d | closing dusk, 2400×1350 | — | — | closing, closed book, 2160×1720 |
| e | No. 01 noon House island, 1600×1200 | No. 01 island from above on coral, 1200×800 | No. 01 House wall 9 pm, 1200×900 | No. 01 spread, 2000×1240 |
| f | No. 02 lab mooring, 1600×1200 | No. 02 low from the booth on teal, 1200×800 | No. 02 teal studio wall midnight, 1200×900 | No. 02 dusk spread, 2000×1240 |
| g | No. 03 lighthouse, 1600×1200 | No. 03 the lab close on teal, 1200×800 | No. 03 workshop wall 3 am, 1200×900 | No. 03 tray spread (flower at 87% / 83%), 2000×1240 |
| h | No. 04 golden-hour jetty, 1600×1200 | No. 04 house from behind on violet, 1200×800 | No. 04 kitchen wall at first light, 1200×900 | No. 04 file-box spread, 2000×1240 |
| i | beach cove (delight), 2400×840 | closing dusk, 2400×1600 | dark terrace (delight), 1200×420 | — |
| j | evening lighthouse (questions), 800×1000 | — | sky before dawn (questions), 1600×1200 | — |
| k | — | — | closing street at dawn, all lit, 1600×905 | — |

Leave quiet space where the page lays a product crop over a feature still (e–h): the right-hand side for paper and clay, the window area for night town. Night town needs these exact clear zones (x, y in the 1200×900 still): e 420–781, 203–843; f 190–1010, 275–772; g 190–1010, 271–775; h 190–1010, 348–699.
