# Brainstorm: kits, Knowledge and Projects in a plain space

You are one of three independent reviewers (Opus, Fable, Astra). Work blind: do not read any other file in
`.work/browser-redesign/one/briefs/storm-kits/` except this brief. Read only; edit nothing; no git commands.

Write your answer to: `.work/browser-redesign/one/briefs/storm-kits/<your-name>.md` (opus.md, fable.md or astra.md;
Astra: your final message is captured as the file, so make it the whole answer). Repo: `~/Developer/dunton`.

## The founder's question

"Why would I choose one over the other?" The founder does not know the answer yet. Map the space first, then give
your own opinion. Plain simple English, short sentences.

## The facts (verify what you rely on)

- **Kits** (decided 2026-11-04, `docs/decisions/LOG.md`, ADR-0034 item 16, charter `docs/features/browser-shape/README.md`
  "Helpers"): "Set up this space…" offers kits. A kit sets only what a space keeps and its security. Browse keeps
  nothing. Research = Knowledge + Files (+ suggested Skills). Build adds Code Environments and Development Sessions.
  Banking = its own Profile, only these sites, lock when away, answers off. Your own kit: "Save as a kit…".
- **The space panel** shows only what the space keeps: Knowledge (its Instructions inside) and Files, then "+ Add to
  this space", Security, Kit (LOG 11-04, canvas frame `.work/browser-redesign/one/briefs/canvas-b8/HelpLean.dc.html`
  and `SetupKits*.dc.html` if present).
- **A Project's parts** are Knowledge, Skills, Connections, Runs (ADR-0035). Instructions are a section of Knowledge.
- **Projects are a place, never a mode** (prototype contract `.work/browser-redesign/one/core/API.md` § 5c, founder
  2026-10-31): a space with no Project is a plain browser (no Project title, menu, Home sections, ⌘K rows, drawer).
  "Make this a Project…" is one quiet action that turns the current space into a Project in place, with Undo. A space
  holds at most one Project. Check the docs (`docs/GLOSSARY.md`, ADR-0034, ADR-0035, `docs/sitemap/` page 08) for
  whether one Project can span several spaces, and where Knowledge is said to live.
- **The conflict:** the kits make Research and Build give "any space" Knowledge. The prototype says Knowledge only
  exists inside a Project. So what happens when someone picks Research or Build in a plain space?

## Options on the table (add your own)

- **A. The kit makes the space a Project.** Picking Research or Build runs "Make this a Project…" first (or as part of
  the pick). Browse and Banking work in any space.
- **B. Any space can keep Knowledge.** Knowledge and Files no longer need a Project. A Project becomes something
  else (a group of spaces? the thing that has Skills, Connections and Runs?).
- Others you find: e.g. the kit list in a plain space shows only kits that need no Project, or Research is the name of
  making a Project, or Knowledge lives on the space and a Project is only the AI working part.

## What to write (under ~120 lines)

1. For each option: what the person sees and does (walk two people: someone who just wants to keep research notes for
   a trip; someone starting work on a product), what it changes in the model and the docs, and the risks
   (confusion, two names for one thing, a mode by the back door, off-means-gone, Banking, AI off).
2. UX and design impact: the space panel, the "Set up this space…" door, the Project page, the Library, onboarding.
3. Which earlier founder decisions each option keeps or breaks (quote file + line).
4. Your recommendation and why, in 3–5 lines, and the one thing you are least sure about.

## Context economics

Cost ≈ context × turns. Grep before you read; read docs with offset/limit; never re-read a file; stop exploring once
you can answer. Do not read the prototype's views; the API contract and the docs are enough.
