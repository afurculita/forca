# Brief 7: Workshop — Opus review (2026-11-04)

Read: the brief, `power-synthesis.md`, `everything-synthesis.md`, and the docs it names.

## Short answer to the founder

Partly. Claude's "Make something new" makes **finished outputs** (a deck, a doc, a dashboard page).
Dunton's Workshop makes **small live tools with their own records** inside a Project
(`docs/features/workshop/README.md:24-28`). The nearest Claude match is an Artifact page that keeps
its own database. It is not Claude Design. "Design in codebase" maps onto Code Environments + Coding
Runs + Development Sessions, not onto Workshop (see Q4).

## Ranked recommendation

1. **Keep Workshop late and small (80%).** ADR-0013 already defers Crafts "to a very late version"
   (`docs/decisions/ADR-0013-declarative-project-workshop.md:41-44`). Do not add a "Make something"
   place now. Dunton is a browser first.
2. **One rule ends the blur: a Craft never runs anything (75%).** It stores and shows. Page data
   reaches a Craft only through a Run, with that Run's access, Connections and guards.
3. **Make only what a browser does best (75%):** trackers, watchers and dashboards fed by pages you
   keep and sites you are signed into. Documents, slides and designs go to other tools.
4. **No design canvas (70%).** Dunton's design job is looking at the real page with real sign-ins and
   sending what you see to a Coding Run.
5. **Name what ships, not a place (55%).** v1 is "Tracker". An umbrella word comes only when there
   are three kinds. Drop "Forgehouse" from the interface.

## Q1. What a person can make, and who owns it

| Thing | Dunton? | Why |
|---|---|---|
| Tracker / checklist | Yes (spike exists) | Own records, stays in the Project (`README.md:87-88`) |
| Watcher (price, status, "changed since") | Yes | Fed by a Scheduled Run over pages you keep |
| Dashboard over signed-in sites | Yes, later | Only a browser holds those sign-ins. Biggest edge, biggest risk |
| Deck, Report | As a Run output only | Already Artifacts with sources (`GLOSSARY.md:315-319`, `:781`). Export to Slides/Docs |
| Long documents | No | Google Docs, Claude |
| Visual designs | No | Claude, Figma |
| Code | No editor | Coding Runs hand work to your editor or agent (`GLOSSARY.md:222-229`) |

## Q2. Say-back sentences

- **Skill:** "A way of doing a job that I can reuse."
- **Run:** "A job happening now, or the record of it after it finished."
- **Artifact:** "Something a job or I produced, that I can open, keep or send." (Internal word.
  In the interface it is the file's own kind: a Deck, a Report, a PDF.)
- **Craft:** "A small tool in my Project that keeps its own list."

Where they blur, and the fix:

- *A Craft that runs a Skill on a schedule.* Not allowed. The schedule is a Scheduled Run (saved Run +
  clock, `power-synthesis.md:17-19`). The Craft shows that Run's latest rows and has one button:
  "Run now", which opens New Run for review.
- *A Run that produces an Artifact.* That is normal. The Artifact sits on the receipt. "Keep" puts it
  in Library.
- *Dashboard: Artifact or Craft?* A snapshot is an Artifact (fixed revision). A dashboard that
  refreshes is a Craft fed by a Scheduled Run. The test: "does it change after today?"

## Q3. Who builds it (order of release)

1. **From a template in a kit.** Kits already carry template content (`GLOSSARY.md:143-150`). Safest
   first meeting.
2. **From a Run receipt:** "Keep these rows as a tracker". Specific values become columns, same as
   "Save as a Skill".
3. **By asking:** an Author Run proposes a draft and stops (`README.md:97-103`, `ADR-0013:24-25`).
4. **By hand:** a block form (columns, views, one source Run) for people who want control.
5. **From someone else:** imported Crafts start disabled until reviewed (`ADR-0013:35-36`). Never
   their records.

Every path ends on the same plain review sheet (`README.md:64`). Nothing runs before "Add".

## Q4. Design and code

- "Design in codebase" ≈ **Code Environment** (where the code lives, `GLOSSARY.md:202-211`) +
  **Coding Run** (a bounded change) + **Development Session** (your local app in a tab,
  `GLOSSARY.md:231-240`, still proposed).
- Dunton's strength is the live page, not a canvas. Bold idea 1 below is the design loop.
- A canvas would compete with Claude and Figma, add a large surface, and break "the screen rests".

## Q5. Where it lives and when you first meet it

- **No place at rest.** No sidebar icon, no "Make" banner (Library already rejected one,
  `everything-synthesis.md:21`).
- **Project page:** a "Trackers" section appears after the first one exists.
- **Library:** a "Made" filter lists them across spaces, one Profile only.
- **Entry points:** "+ Add to this space" → "A tracker…"; ⌘K "Make a tracker"; the Run receipt.
- **First meeting:** the second time a Run returns the same kind of rows. The receipt offers
  "Keep these rows as a tracker". Never on day one.

Sketch (Project page, after one tracker):

```text
Onboarding redesign                                   [+ Add]
──────────────────────────────────────────────────────────────
Knowledge   Skills   Connections   Runs   Trackers (1)

Trackers
  Competitor prices      5 pages · refreshed 08:00 by "Check prices"
  ┌──────────────┬────────┬──────────┬────────┐
  │ Site         │ Price  │ Changed  │        │
  │ shop-a.com   │ €49    │ today ↑  │ Open ↗ │
  │ shop-b.com   │ €52    │ —        │ Open ↗ │
  └──────────────┴────────┴──────────┴────────┘
  [Run now]  [Edit]  ···  (Turn off · Add to other Projects)
```

Review sheet before "Add":

```text
Add "Competitor prices" to Onboarding redesign?
  Keeps:     its own rows, in this Project only
  Filled by: the Run "Check prices" (asks for its own access)
  Sends:     nothing off this Mac
  Changes:   nothing outside its rows
                                        [Cancel]  [Add]
```

## Q6. Name

| Name | Collision / problem | Verdict |
|---|---|---|
| Forgehouse | Opaque; hard to say back. Its "Make a helper" (`GLOSSARY.md:346`) collides with the helper that answers from the command bar (`kit/data-clusters.js:206`) and the "local helper" (`docs/sitemap/extension/00-first-run-connection.md:40`) | Drop from interface |
| Workshop | No interface collision. Suggests a big place we do not want | Keep internal (code, ADRs) |
| Craft | Whimsical; "add a Craft" says nothing | Keep internal |
| Studio | Fixture Profile "Studio" (`kit/data.js:6-17`); trope word | No |
| Make | Echoes Claude's "Make something new"; fine as a verb | Verb only: "Make a tracker" |
| Apps | Implies code and installs; clashes with installed web apps | No |
| Tools | Clashes with "More tools" / Developer tools menus | Umbrella later, 55% |
| Bench | Obscure | No |
| **Tracker** (kind name) | None found | **Pick for v1** |

## Q7. Security rules

1. A Craft is data and layout, never code. Dunton renders it (`ADR-0013:21-30`).
2. It reads and writes only its own records. Anything more is a named line on the review sheet.
3. It never reads pages, tabs or sign-ins. Page data arrives only through a Run, under that Run's
   access and the three sensitive-site guards (`power-synthesis.md:51-53`).
4. Reuse never shares data. Each Project use and each Profile adapter grant is separate
   (`README.md:35-48`).
5. No egress, notifications or schedules of its own.
6. A new revision that asks for more re-asks. Imports start off.
7. **Banking:** built-in templates only in v1. Rows never in shared previews, exports or another
   Profile's Library.

## Bold ideas

1. **Point at the page, start a Coding Run.** In a Development Session tab, click an element, say
   "make this tighter", and get a Coding Run against the Code Environment. This is Dunton's "design in
   codebase". *Risk:* it needs Development Sessions and Coding Runs to be solid first.
2. **Trackers that appear where they matter.** On a site a tracker watches, a quiet badge shows the
   last value. *Risk:* tools appearing by themselves break "the screen rests". Badge only, never a panel.
3. **A signed-in dashboard with "open the source" on every number.** Built on this Mac from Connection
   rows. *Risk:* it gathers your most sensitive numbers in one view.

## Three biggest risks

1. **Scope creep.** A "make" place pulls Dunton toward Claude or Notion and away from being a browser.
2. **Four nouns.** Skill, Run, Artifact, Craft. Without "a Craft never runs", people cannot tell them
   apart.
3. **Sensitive rows at rest.** A tracker fed by signed-in pages stores real data in Project files
   (`README.md:88`). Those files sync and export.

## Confidence

Analogy answer 80%. "A Craft never runs" 75%. No canvas 70%. Name "Tracker" 55%.
