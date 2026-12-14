# Round 7 synthesis: Workshop — Dunton's "make something" place? (2026-11-04)

Sources: `workshop-opus.md`, `workshop-fable.md`, `workshop-astra.md`.

## The founder's question: "Design + Code is like our Workshop, no?"

Mostly no (Opus "partly", Fable "no", Astra "yes, as a way to make something").
- **Claude's "Design in codebase" = Code Environments + Coding Runs + Development Sessions** (3/3).
  Read a repo, change it, look at the result in a local preview.
- **Workshop makes a Craft:** a small live tool with its own records inside a Project, no code
  (`docs/features/workshop/README.md:24-30`). Claude's nearest cousin is an artifact page with its own
  small database, not Claude Design.

## Agreed by all three

- **No design canvas in Dunton** (Opus 70%, Fable 80%, Astra 75%). Docs, slides and designs belong to
  other tools; Dunton keeps them as Artifacts with sources (often Run outputs) and hands drafts to the
  person's editor. Dunton's design job is looking at the real page with real sign-ins, and proving the
  built result in a Development Session.
- **What Dunton should make:** trackers, watch lists, comparison boards and dashboards fed by pages you
  keep and sites you are signed into. Only a browser holds those.
- **A Craft holds and shows; Runs do the work.** Page data reaches a Craft only through a Run, with
  that Run's access, Connections and guards. A Craft may offer a button ("Refresh prices") that starts a
  Run using a Skill; a schedule starts those Runs. All round-5 guards apply to every Run a Craft asks for.
- **Forgehouse stays off screen** for now. Verb **Make** (⌘K, receipts); noun **Craft** only where a
  noun is unavoidable (Library "Made" filter, review card). Opus would show the kind instead ("Tracker").
- **Building with a model** comes later, as a Run whose output is a draft you review, never an
  installed thing. Preview with sample data before it goes live.

## Say-back sentences (Astra)

- **Craft:** "A small app I add to a Project to keep and work with its own data."
- **Skill:** "A way of doing a job that I can reuse."
- **Run:** "One attempt to do a job, with a record of what happened."
- **Artifact:** "A result I can keep, open or share." (Opus: on screen show the file's own kind.)

## Where they differ: is there a "Make" place?

| | Opus | Fable | Astra |
|---|---|---|---|
| A place for making | No; keep Workshop late and small (ADR-0013:41-44) | No; making is a by-product of the loop | Yes, inside the Project, opened on request |
| First Craft comes from | The tracker spike | **"Keep a view of this"** on a Scheduled Run's receipt | **"Make a tracker"** offered after a useful Run |
| Name | Name what ships: "Tracker" | Make + Craft | Make + Craft (75%) |

## Bold ideas worth keeping

- Turn a Run's comparison into a Craft; every value keeps its source and capture date (Astra).
- Build a Craft beside the evidence: point at a value on the page, choose where it goes (Astra).
- Share the tool, keep the life private: a shared Craft installs empty; each person binds their own
  sources (Astra).

## Risks

- Four nouns (Skill, Run, Artifact, Craft) blur without the "Craft holds, Run does" rule (Opus, Fable).
- Sensitive rows at rest: a tracker fed by signed-in pages stores real data in Project files that
  sync and export (Opus).
- A Make place built before the Run loop is proven is the "Make something new" banner in disguise
  (Fable).

## Founder decision (2026-11-04)

**"Make" inside the Project** (Astra): a focused making view opened on request, never on the resting
screen; "Make a tracker" is offered after a useful Run. Agreed rules stand: a Craft holds and shows, Runs
do the work (with all round-5 guards); no design canvas; Forgehouse off screen; verb Make, noun Craft.

Follow-up (founder, 2026-11-04): "no design canvas" means not yet, not never. Make starts with
Crafts and may later grow to designs, slides and documents, like Claude's Design.
