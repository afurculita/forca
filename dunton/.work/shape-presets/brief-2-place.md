# Brief 2: Projects as a place — explore every option, judge the UX and design impact

You are one of three independent reviewers (Opus, Fable, Astra). Work alone. In `.work/shape-presets/`,
read only this brief. Do not read any other reviewer's file there. Write plain English: short sentences,
one idea each, no jargon shorthand. Name real things (files, screens, settings).

**Write your answer to the file named at the bottom of this brief, under "Your output file".**

## This is a brainstorm

The founder does not know the right answer yet and wants every option explored before anything is
picked. Do not narrow early. For each question, lay out the real options (including ones not listed
here), then give your own opinion and say how sure you are. Disagreeing with the founder's past rulings
or with today's docs is welcome when you can show why.

## The founder's ask (2026-11-03)

> I want Dunton to feel minimalistic and stripped down from all heavy stuff if the user wants it this
> way. The user should be able to very easily set this mode on a profile. If a profile is for heavy
> research, it should give you all the tools necessary, but not fill the screen with them. Progressive
> discovery and enhancement should be a golden rule.

Also: "what if I want a browser with AI?" and "what if I pick browser with AI, then months later want
browser with Projects and AI?"

## The conflict that started this brief

- **2026-10-31 ruling, "Projects are a place, never a mode."** `.work/browser-redesign/one/core/API.md`
  § 5c (lines 330–349). No "how much Dunton shows" setting, no first-run level question, no "Show
  Projects" item. A space with no Project is a plain browser. "Make this a Project…" (right-click on
  the space, ⌘K) turns one space into a Project in place, with Undo. It replaced `shape.level` after
  blind reviewers found the "Show Projects" door confusing: see `.work/browser-redesign/one/review/ux4/fable-afternoon.md`
  (item 1), `.work/browser-redesign/one/review/ux2/SYNTHESIS.md`, `.work/browser-redesign/one/review/run-log.md:336`,
  `.work/browser-redesign/one/core/REQUESTS.md` (search "shape.level").
- **2026-11-03 ADR-0034 amendment** (`docs/decisions/ADR-0034-browser-shape.md`, section "Amendment
  2026-11-03", items 14–20) re-adds a **Projects** master switch and two presets, *Just a browser* and
  *Browser and Projects*, plus a separate **Answers** (AI) choice, a reveal rule (context plus learned
  pins in two fixed slots), and an exception to "off means gone". It was written without knowing the
  10-31 ruling. Related: `docs/features/browser-shape/README.md`, `docs/sitemap/browser/08-browser-shape.md`,
  `00-first-run-and-import.md`, `12-create-profile.md`, `docs/soul/01-future-of-the-desktop-web.md` W-09,
  `docs/DUNTON.md` principle 14, `docs/product/16-heft-and-reach.md`.

## Explore all of these

1. **Mode or place?** Projects as a per-space place (10-31) versus a Profile-wide switch (11-03) versus
   anything in between. What does each feel like on day 1, week 2 and month 6?
2. **Which tools follow the place?** Project tools (Workshop, Knowledge, Vaults, Steward, Sweep, Project
   Threads) versus page tools (Lens reading, Glance, bangs, page Threads, Splits, Personas, developer
   tools). Should Project tools appear only in Project spaces? Do page tools need a switch or preset?
3. **Is any preset still needed?** If Projects follow the place, what is left for a one-click Shape
   choice: a tools preset, only the AI choice, nothing, or something else?
4. **The Profile-level ask.** The founder wants to set "this mode" on a Profile easily. Candidates: a
   default for new spaces ("New spaces start as: plain / a Project"), a preset, a Profile kind, nothing.
5. **Discovery without nagging.** How does a person who never right-clicks learn a space can become a
   Project? Precedent: New View is offered as a quiet line on Home during the first three new tabs of
   the first session (`docs/sitemap/browser/00-first-run-and-import.md`, `03-new-tab-project-home.md`).
6. **A guarantee of "never".** Should a Profile be able to forbid Projects (banking, a child's Profile)?
7. **AI by place.** Should AI be able to follow the place ("AI only in Projects")? Keep ADR-0034's AI
   rules: Profile sets the limit, a Project can only be stricter, off means gone, fail closed.
8. **Learned pins.** Do two learned toolbar slots still make sense under the place model?
9. **The founder's two scenarios.** Walk through "browser with AI" and "browser with AI → months later
   Projects and AI" under your favourite design. What does the person see and do, step by step?

## UX and design impact (required for every option you favour or reject)

- **Mental model**: what the person must understand; how many questions they must answer ("is this a
  Project?" and "are Projects on?" is two).
- **Heft and Reach**: weight at rest and the budgets in `docs/product/16-heft-and-reach.md`; how easily
  each setting is found at its moment of need.
- **Cognitive laws**: Hick, Jakob, Tesler (conservation of complexity), Fitts / spatial memory,
  progressive disclosure, recognition over recall.
- **Discovery and learnability**; **error recovery and undo**; **identity and safety visibility**.
- **Design impact**: what changes in the frame, the space label, the Shape page (sitemap 08), first run
  (00), Create Profile (12), Home (03), ⌘K, Settings. What the prototype in `.work/browser-redesign/one/`
  would have to change (read `core/API.md` § 5c and § 8; do not edit anything).

## Output

At most about 250 lines. Start with your opinion in at most eight lines. Then one section per question
above. End with "What would change my mind" (falsifiers). Cite files as `path:line` for claims about
current docs or code. Change no other file.

## Context economics

Read only what the questions need. Grep before opening a file. Use line ranges. Never re-read a file. Do
not explore `apps/`, `packages/` or `spike/`. Aim for under 25 tool calls.

## Your output file

`.work/shape-presets/place-<your name in lower case>.md` — that is `place-opus.md`, `place-fable.md`, or
`place-astra.md`.
