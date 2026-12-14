# opus-teach: what does the person understand?

## 1. Verdict

- Works: the day's light, the boats sailing in, the lamp. "Tabs drift. Work stays." is strong.
- Holds it back: the picture decorates; it does not demonstrate. The metaphor is told once, in a tiny corner caption. On phones the caption is hidden (`.ob-cap{display:none}` under 720px), so the metaphor is gone.
- At the browser, people know their layout and import counts. They do not know what a space is, why drifting tabs are safe, or what Answers read.

## 2. Proposals (ranked)

**1. Follow one house all day: it is your first space.** · M
- Sees: imported boats dock at one quay-front house. The lamp rests on it. At dusk a small inked tag beside it reads "your first space".
- Why: "space" is used three times and never shown. One house you watch all day *is* the definition.
- How: pick a front from `parts.HB.town.fronts` (offset 760, 792), near x≈1180 where the beam already ends. `startImport()`: boat `tx/ty` go to that front. `lampTo()`: compute `end` from it. Step 4: an ink tag with the `#nib` filter, like `.gw`.

**2. Welcome plays the sentence once.** · S–M
- Sees: after the headline lands, one boat sails to the house. A window there warms to lamp colour. The boat drifts off; the window stays lit.
- Why: the product idea, and why drift is safe, in four seconds, with no reading.
- How: in `go(0)`, give one harbour boat a `from` path to the house and a delayed `leave`. Fade in one lamp-colour window rect. The caption follows the action. Reduced motion: end state.

**3. Answers' light falls only on the house.** · S
- Sees: the beam rests on your space. The boats stay unlit.
- Why: "Answers only use what a space kept" becomes visible, not claimed.
- How: the angle from proposal 1, plus the caption and copy in Words.

**4. Dusk: light first, then drift.** · S
- Why: today the boats leave as the windows light (`leave.t0 = now + 400`, while `.ob-dusk` fades over 2.2 s). Boats vanishing before anything is lit reads as loss. Light first, then drift, reads as safety.
- How: in `stage()` step 4, start `leave` at about 2400 ms.

**5. Name Library where bookmarks land.** · S
- Why: Library appears once, buried in a row note. The browser toast ("…are in Library (⌘K)") then has nothing to connect to.
- How: change the `sheet()` step 2 done footer (Words).

**6. Foreshadow the offers at dusk, in one line.** · S
- Why: an expected offer is not mistaken for an ad.
- How: one `.ob-fine` line under the step 4 `ob-sum`. Founder to confirm Glance's wording (I read "hold a link" from prototype item 4).

**7. Teach on phones too.** · S
- How: in `sheet()` steps 0 and 4, add the caption as a line under the lead. Show it only under 720px.

**8. A calm first minute in the browser.** · S
- Sees: as the circle closes into the space button, the space name in the sidebar holds a soft lamp-colour wash for about 1.5 s, then fades. Then the Library toast shows. Reading view offers itself after the first scroll.
- Why: house → space button → this space is one continuous idea. One thing teaches at a time.
- How: `close()` adds a one-shot class before `Place.render()`. The toast waits for the wash to end.

## 3. Words

| Current | Better |
|---|---|
| A browser for work that lasts weeks. Three choices, about a minute, and you are in. | A browser for work that lasts weeks. Tabs come and go. What you keep stays, in a space. Three choices, about a minute. |
| Fig. 1 caption | (after the demo) A tab came in. You kept the page. The tab drifted off; the page stayed. |
| Every space starts with this layout. A space or a Profile can choose its own later. | Every space starts like this. One space can choose its own later. |
| they go to Library, in no space, until you add them to one | kept in Library. Add any to a space later. |
| 9 paper boats came in. Those are your tabs. | 9 tabs docked at your first space. 412 bookmarks are in Library. |
| Dunton can answer questions from what a space keeps, sum it up, and arrange messy pages for reading. | Ask a space a question. Dunton answers from what that space keeps, nothing else. It can also sum up or tidy a page. |
| The light went round once. It rests on the town. | The light rests on your space. It reads what the house keeps, not the boats going past. |
| (dusk, new) | On pages, Reading view and Glance offer themselves once, beside the address. |

## 4. Do not do

- Coach marks or tooltips on the browser UI after "Open Dunton".
- "Click a boat to let it go". The demo plays itself, so it never becomes a game.
- Labels on many houses or boats. Use one tag, on one house, at dusk only.
- A fourth "how it works" step, or a slide carousel.
- Defining Project in onboarding. It is never shown there, so the word only confuses. Let it offer itself later; the founder writes its one line.
- A pulsing space button. Use one fading wash.
