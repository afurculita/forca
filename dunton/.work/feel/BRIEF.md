# The feel of Dunton: less AI-generated, more Mac (2026-11-06)

Founder: "Experiment with improving the feel of the design. It feels too AI generated. For mac, make it more
to the Liquid Glass design, apply modern principles, but keep it simple. Also add some branded things to some
actions, like when trying to swipe left/right but there is no space, add some effect based on our theme used
throughout the onboarding and website. Suggest other places where these effects can be used. Arc and Dia use an
effect like this when clicking on New Tab and a new tab with the input is opened: add an impressive effect there.
You can get inspiration from Dia and Arc."

## What exists
- The prototype: /Users/afurculita/Developer/dunton/.work/shape-presets/place-prototype/ (index.html has a
  section map; `more/*.js|css`; the New Tab box is `more/newtab.*`; swipe between spaces is `more/switching.*`).
  Screens: `shots/*.png` in this folder (Sidebar only, Tab strip, phone dark).
- The brand: /Users/afurculita/Developer/dunton/DESIGN.md (tokens, voice, visual seeds, mood references).
- The theme the founder means: the onboarding's watercolour harbour (`harbour-art.js` + `onboarding.js`:
  paper, wash, ink nib lines, the lighthouse lamp and its beam, tide, wind, a finale where the beam swings to the
  space button) and the website hero worlds (`/Users/afurculita/Developer/dunton/.work/hero-worlds-colour/`).
- Standing rules: no layout shifts; at rest almost nothing on screen; plain words; reduced motion respected; no
  default AI-UI tropes (no purple/indigo, no gradient text, no sparkle icons, no pulsing dots, no glow halos as
  decoration). Banned on-screen words: AI, Agents (allowed "Agent Runs"), Thread, magic, workspace, Sweep,
  Connectors, Reader mode.

## Questions
1. What, concretely, makes today's screens read as AI-generated? Name each tell with where it is.
2. How should Apple's Liquid Glass (macOS 26) translate to Dunton's warm cream editorial look, kept simple?
   Which surfaces become glass, which stay paper, and what never gets glass.
3. Branded effects from our harbour theme: (a) the swipe that reaches the end of the line (no more spaces);
   (b) opening New Tab and its box, "impressive" like Dia's and Arc's but ours; (c) at least six other moments
   where one such effect would help (say what it tells the person), and where effects must never appear.
   For each: what moves, how long, the reduced-motion version, and why it is ours and not a trope.

## Addendum (founder, 12:33)
"Be not-boring, non-overwhelming, without the AI-generated feeling. Be impressive. Ask other agents to judge your
designs and effects. Give me more variants, as many as you want, for me to choose from."

Plan this answers:
1. Two studies (Astra on today's screens; Fable on Liquid Glass, Dia/Arc and our theme).
2. Two builders in parallel, each its own page:
   - **Look** (`look/index.html`): 5–6 whole-window looks of the same moment (Project page, sidebar, New Tab
     box, a menu), each a coherent take: e.g. Cream glass (closest to Apple), Paper and glass (glass only on
     floating controls), Harbour light (the lamp's warmth in the materials), Ink and margin (editorial, almost no
     glass), and wilder ones. A switch picks the look, the layout, light/dark; each says in one line what it is.
   - **Moments** (`moments/index.html`): for each branded moment, 3–5 effect variants side by side to replay:
     the swipe that hits the end of the line; opening New Tab and its box; and the best "other places" from the
     studies (e.g. keeping a page, a Run finishing, making a Project, Chat answering, an empty place). Each
     variant: a Replay button, a slow-motion toggle, its reduced-motion form, and one line on what it says.
3. Judges, each alone, rate every variant 1–5 on: impressive, calm (not overwhelming), ours (not AI-generated),
   clear (says something true), and pick their top 2 per group with reasons. Builders revise once on the verdicts.
4. The founder chooses on the real pages.

## For the builders (2026-11-06, after the studies)
Read both studies first: `fable/answer.md` and `astra/answer.md` (this folder). They agree: glass only on floating
controls (toolbar/tab strip/sidebar, the floating box, swipe and cross cards), paper for content, never glass on
glass, Reduce Transparency/Increase Contrast/Reduce Motion fallbacks; one focus ring (no pink halo); one shell and
one shadow per floating thing; magenta only on Send and the active space; remove duplicate and over-explained
rows; DESIGN.md's needle ease; the harbour's ink, wash, paper, boats and lamp as the effect vocabulary; no effect on
typing, reading, errors, consent, credentials, Banking, deletion. They differ: New Tab = Fable's lamp beam from
the space button vs Astra's watercolour stroke from the New Tab control (Astra keeps the lighthouse for Chat);
the swipe-edge cap 64px wash vs 12px. Build both sides as variants, and add your own.

Both pages: one self-contained HTML file each (inline CSS/JS; Google Fonts only; reuse `harbour-art.js` by
copying what you need), a top switch row (variant · layout where it applies · light/dark · Reduce Motion ·
Reduce Transparency), a Replay and a slow-motion (×4) control for every effect, and under each variant one plain
line: what it is, what it says to the person. Fictional names, `.example` hosts, today Wed 4 Nov 2026. Banned
words on screen as above. No layout shifts. Don't commit; don't edit LOG.md or the prototype.

Done means: headless Playwright from /Users/afurculita/Developer/dunton: every variant × light/dark (× layouts on
the Look page) plus 390×844; no page errors, no sideways overflow, no banned words; each effect captured as a
frame strip (start, 25%, 50%, 75%, end) and in Reduce Motion; look at montages and fix once. Shots in
`<page>/shots/`. Final message ≤ 300 words: the variants with their one-liners, what you checked.
