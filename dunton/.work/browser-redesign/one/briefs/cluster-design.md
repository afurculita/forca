# Cluster design: notes first, code after the API freezes

You are one of three authors (Fable, Opus, Astra) who each design one whole cluster of Dunton browser views.
Each author designs blind: do not open another author's notes or files in your cluster folder.
The founder will mix the best of all three in one prototype. The goal is the best browser UX in the industry,
with many features that still never feel bloated.

Repo: `~/Developer/dunton`. Work folder: `.work/browser-redesign/`. This step is design only. **Write no code
yet.** The code contract (`one/core/API.md`) is being fixed right now; you build against it after it freezes,
and you will be told when.

## Read (large files by grep or offset, never whole)

1. The sitemap page of every view in your cluster: `docs/sitemap/browser/<nn>-*.md`. The state brief and
   the required states are the contract. Every required state gets a design.
2. `.work/browser-redesign/consult/synthesis.md`: § 2a (Heft: what bloat is and the budgets), § 2b (Reach:
   finding the right setting at the moment it is needed), § 3 (your cluster's row and its top bloat risk),
   and § 5 if your cluster is Arrival.
3. `.work/browser-redesign/one/core/settings.js`: the settings rows that name your views. Each one needs a
   place where the person finds it in context, at the moment of need.
4. `.work/browser-redesign/REVIEW.md` § keyboard clashes (the new keys).
5. Skim `one/core/API.md` § 4 (slots: page, overlay, panel, chrome band, dialog) so your design fits a slot.

## What your design must do

- **One mechanism carried across every view in the cluster.** Not one idea per view. A chip in one view and
  a banner in the next is its own bloat.
- Every required state of every view, plus the quiet state and the difficult state (long names, failure,
  40 tabs, an active lease, whatever is hard for your cluster).
- Works in all four frames (Sidebar only, Vertical tabs, Tab strip, One row) and at 960 × 700.
- Minimal level and AI off: AI features are gone, not greyed.
- Answers your cluster's top bloat risk (synthesis § 3) explicitly.
- Four people must never hesitate: a newcomer from Chrome, an Arc power user, a 65-year-old on a 13-inch
  laptop, a keyboard and screen-reader user. Slight confusion (a wrong first action, a wrong idea of what
  will change, a hint they needed) refuses the design for that moment.
- Bans: pulsing-dot pills, gradient text, sunset or default-blue palettes, blobs, coloured stripes on card
  edges, a box inside a box, lorem ipsum, Instrument fonts. Plain words; no jargon.

## Write `views/<cluster>/NOTES-<you>.md` (under `.work/browser-redesign/one/`)

1. **Mechanism** in one paragraph, and why it beats the obvious alternative.
2. **Per view:** each state with an ASCII wireframe, the exact words on screen, which slot it uses, and what
   the keyboard does.
3. **Moments of need:** for each settings row, when the person needs it, where it appears in place, and the
   steps to reach it by pointer and by keys.
4. **Per frame:** what changes between the four frames, if anything.
5. **Heft estimate** per view at rest and in its busiest state, against the budget, with the biggest cost.
6. **Risks:** where a reviewer is most likely to refuse it, and what you would cut first.

At most 400 lines. No git. Never `pkill -f` or `killall`.

## Report (at most 8 lines)

Your mechanism in one sentence, the view that was hardest, your heaviest state and its estimate, and the
path to your notes.
