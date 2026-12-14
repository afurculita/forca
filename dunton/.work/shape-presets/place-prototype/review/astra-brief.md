# Review brief: the Dunton onboarding ("a day in the harbour")

Founder, 2026-11-04: "Make it more instructive, interactive and user friendly. Make it amazing to the user."
You are one of five reviewers with different lenses. You propose; you do not edit. One person implements
the merged result afterwards.

## What it is

Dunton is a Mac browser. Its idea: tabs come and go, but the work you keep stays, in spaces and Projects.
The onboarding is the first thing a new person sees. It is staged in the founder's picked art world,
"Harbour": a watercolour island harbour town. Paper boats are tabs; the houses are the work you keep;
the lighthouse is Answers (the model). The light moves through one day as the steps advance:

1. 07:30 Welcome: "Tabs drift. Work stays." Begin / Skip, use the defaults.
2. 10:40 Your window: four layouts (Tab strip, Vertical tabs, One row, Sidebar only); an inked window over
   the water morphs to the one picked.
3. 13:30 Bring over: pick a source browser and what to bring; open tabs sail in as paper boats; counts tick.
4. 18:10 Answers, for your Personal Profile: On this Mac / On this Mac and a provider I add / Off.
   Choosing "on" winds the lighthouse lamp; it turns once and rests on the town.
5. 20:40 Dusk: summary; "Open Dunton" closes the harbour into the space button and the browser appears.

## Read (and only these)

- `onboarding.js` (whole file, about 330 lines): steps, copy, state, the animation.
- `index.html` lines 392–514 only: the onboarding CSS. Do not read the rest of index.html.
- Screenshots in `review/shots/` (`ob-d-*` desktop 1440×900, `ob-m-*` phone 390×844). Look at no more
  than 8; the numbers follow the flow. To try it live: open `index.html` in a browser.
- `harbour-art.js` is the art toolkit, copied unchanged. Read only the function list if you need a part
  (sky, harbour, paperBoat, beam, lighthouse, town). Never propose changing the painting style.

## Fixed (do not propose against these)

- Order: layout → bring over → Answers, Answers last, naming the Profile it applies to and how to change it.
- Never on screen: AI, Steward, Agents, Thread or Sweep as feature names, Connectors, "tools", workspace,
  magic. Use: spaces, Projects, Library, Reading view, Glance, Ask this space, Runs, Skills, Connections.
- Progressive discovery is the golden rule: nothing heavy at rest; things offer themselves where they help.
- No default AI-UI tropes: no pulsing dots, gradient text, purple glows, blobs. Plain, warm, editorial.
- The founder's bar: slight confusion = refused. Plain words, short sentences.
- It must stay calm art, not a game. Delight comes from the picture responding, not from scoring.

## Your output

Write ONE file: `review/<your-name>.md` (name given in your prompt). At most 900 words. Sections:

1. **Verdict** in three lines: what already works, what most holds it back.
2. **Proposals**, ranked, at most 10. Each: what the person sees and does · why (the confusion removed or
   the moment created) · how, concretely (which function or step in `onboarding.js`, what changes) ·
   cost S/M/L.
3. **Words**: a table of current text → better text, only where it matters.
4. **Do not do**: ideas you considered and rejected, one line each, so the merge does not reinvent them.

## Context economics

Read only the files listed. Do not explore the rest of the repo. Do not write anywhere except your one
file. Finish in one pass.


## Your lens

Your name: astra. You are the independent reviewer across all three goals: instructive (does a newcomer finish knowing what spaces, Projects, Library, Reading view and Answers are, and why tabs drifting is fine?), interactive (where should the person do something rather than read?), and user friendly (friction, clarity, keyboard, phone). Six screenshots are attached in flow order. Your final message IS your file review/astra.md: write it in the format above, nothing else.
