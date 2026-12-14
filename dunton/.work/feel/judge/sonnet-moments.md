# Verdict on the 23 branded moments

I judged from the montage strips and the variant names and intent text in `index.html`. The frames are small. Fine detail (stroke quality, timing) is a guess from 5-frame strips. Scores are 1-5: I = Impressive, C = Calm, O = Ours, Cl = Clear.

## End of the line (swipe past the last space)

| Variant | I | C | O | Cl | Note |
|---|---|---|---|---|---|
| A Tide against the quay | 4 | 3 | 5 | 4 | A pink wash floods the right edge, then thins to a ripple and a label. Strongest in light. In dark it is a muddy magenta slab. |
| B A narrow tide, and the words | 3 | 4 | 4 | 5 | Pale blue sliver plus "No more spaces". Reads at once. The edge element is the weakest part. |
| C Mooring lines | 2 | 5 | 4 | 4 | Tiny rope marks at the edge. Calm, but almost invisible in the strips. |
| D Last page of the sketchbook | 4 | 3 | 5 | 4 | A paper-edge strip with a page curl. Very Dunton, fits the paper theme. Heavy at the 25-50% frames. |
| E The harbour buoy | 3 | 5 | 5 | 3 | A small red buoy in the corner. Charming. It says "end" less clearly than the label does. |

**Top 2**
1. **A.** It gets noticed and uses the harbour wash directly. Fix: cap the wash opacity at about 70% of today's in dark, and use a cooler tone there. It is magenta and muddy now.
2. **D.** It is the truest metaphor ("last page") and not a stock trope. Fix: shorten the peak hold, and make the strip thinner so it never covers article text.

**Drop:** C. It is too faint to register, so it fails "Impressive", and it adds nothing B's label doesn't. Keep the buoy (E) only as a small accent inside the final pick, not as its own variant.

## Opening New Tab

| Variant | I | C | O | Cl | Note |
|---|---|---|---|---|---|
| A The lamp finds the box | 5 | 3 | 5 | 4 | A warm beam sweeps down onto the box, the onboarding lamp. In dark it is a big pale diagonal smear across the page. Most memorable, and risky. |
| B A brushstroke from New Tab | 4 | 4 | 4 | 4 | A pink line draws under the box. Neat and short. Closest to an Arc or Dia feel. |
| C A boat comes in | 3 | 3 | 5 | 3 | A small boat and wake cross the box. Delightful but easy to miss. In the strips it looks like noise. |
| D Inked, then washed | 3 | 4 | 4 | 4 | The box outline is inked, then a pink wash fills it. Feels like a stamp. Pink in dark is heavy. |
| E Set down on still water | 2 | 5 | 4 | 4 | Faint ripple rings. Calm and nearly invisible. |

**Top 2**
1. **A.** It is the only one that carries the onboarding lamp, so only Dunton could have it. It is also the only one people would tell others about. Fix: shrink the beam to the box's own width and about 350 ms, and cut its dark-mode brightness by half so it never washes the page.
2. **B.** The safest "impressive but not overwhelming". The brushstroke is our wash and nib line. Fix: draw the stroke along the box's bottom edge only, and fade it as the first key is pressed.

**Drop:** E. Too faint to count as an effect, and the most generic (any ripple animation).

## Other moments

| Variant | I | C | O | Cl |
|---|---|---|---|---|
| keep-a A boat to Knowledge | 4 | 3 | 5 | 5 |
| keep-b A lit window beside "Kept" | 2 | 5 | 3 | 4 |
| cite-a The lamp points at the source | 3 | 4 | 5 | 5 |
| cite-b A nib traces the passage | 4 | 4 | 5 | 5 |
| cite-c Pigment drops on the passage | 3 | 4 | 4 | 4 |
| profile-a The tide comes in | 5 | 2 | 5 | 5 |
| profile-b Colour bleeds into the chrome | 3 | 4 | 4 | 5 |
| run-a The lamp lights | 3 | 4 | 5 | 4 |
| run-b A boat comes home | 3 | 4 | 4 | 3 |
| undo-a The boat sails back | 3 | 4 | 4 | 4 |
| undo-b Redrawn in ink | 3 | 5 | 4 | 5 |
| last-a One horizon line | 3 | 5 | 4 | 4 |
| last-b Low tide and one boat | 4 | 4 | 5 | 5 |

**Top 2 per moment**
- **Keep:** A first (the boat shows where the page went; fix: land the boat on the Knowledge row and hold it 200 ms). B second (calm and clear; fix: lengthen its glow so it can be seen at all).
- **Cite:** B first (the nib is our ink-line language; fix: trace at reading speed, then leave a faint underline). A second (the lamp meaning "source" is good; fix: keep the beam on the passage only, not the page).
- **Profile:** B first. It is calm enough for something frequent. Fix: keep the tint inside the sidebar and tab strip only. A second. The full-window tide is the most impressive frame on the page, but it covers the article. Fix: limit it to the chrome and the first 300 ms, or use it only on the first crossing per session.
- **Agent Run:** A first. A lamp that stays lit until you look is quietly "ours". Fix: put the lamp on the Agent Runs button and make sure it never pulses. B second (cute; fix: make it dock where the lamp would sit).
- **Undo:** B first. Redrawing in ink is plain and quick. Fix: keep it under 250 ms. A second (returns the tab to its place; fix: draw the arc from the real tab position, since in the strip it is thin and hard to follow).
- **Last tab:** B first. The low-tide band with a boat is the best "empty, not broken" image. Fix: lower the band's height and lighten the water in dark. A second (calm; fix: draw the line once, then keep it still).

**Drop:** profile-a as the default (not calm; the 25-75% frames hide the article). run-b is weak because a boat reads as "arrived", not "waiting for you". cite-c is too close to cite-b and to a plain highlight.

## Overall

- **Shipping set, all kept short:** edge-a (or d), nt-a, cite-b, keep-a, run-a, undo-b, last-b, profile-b.
- **Pink is overused.** edge-a, nt-b and nt-d all lean on it, and in dark it turns heavy and muddy. That is where a little "AI palette" creeps in. Use the existing wash colours, one per space or Profile.
- **The strongest idea is the onboarding lamp and beam.** Use it for New Tab, Agent Runs and cite. Do not use it everywhere, or it becomes a trope.
- **Limit of this review:** the frames were too small to judge easing and exact timing. Check a live replay of nt-a and edge-a at full size before the final pick.
