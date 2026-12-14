# Workshop review — Fable (2026-11-04)

Read: brief 7, `power-synthesis.md`, `everything-synthesis.md`, `docs/features/workshop/README.md`,
`docs/architecture/08-workshop.md`, `docs/GLOSSARY.md` (Artifact :7, Code Environment :202, Coding Run :222,
Craft :307, Forgehouse :343, Resource :786, Run :803, Skill :823), `kit/vocabulary.json`.

## Short answer to the founder

No. Claude's "Design + Design in codebase" is not our Workshop. It is our **Coding Run + Development
Session** (`GLOSSARY.md:222-240`): read a repo, change it, look at the result in a local preview. The
Workshop makes a **Craft**: a small tool with its own records inside a Project, no code
(`workshop/README.md:29-30`). Claude's nearest cousin to a Craft is an Artifact with a small database,
or a custom Skill. Confidence 75%.

## Ranked recommendation

1. **Do not build a Workshop place.** Making is a by-product of the loop already decided: a Run receipt
   offers "Save as a Skill" and "Make this repeatable" (`power-synthesis.md:17-19`). Add one more receipt
   action: **"Keep a view of this"** on a Scheduled Run. That makes the first Craft: a page in the
   Project showing the Run's results over time. A Craft is shown by its own name, never as a group.
   Confidence 70%.
2. **No design canvas.** Dunton is a browser. The canvas is a tab (Claude Design, Figma). Dunton's edge
   is after the canvas: keep the design as an Artifact with provenance (`GLOSSARY.md:7`), then prove the
   built result in a Development Session with a Feature Verification Run
   (`development-sessions/README.md:18`). Confidence 80%.
3. **Keep Forgehouse off screen.** `08-workshop.md:7-12` already calls it "very late". The on-screen
   words are the verb **Make** (in ⌘K and on receipts) and the noun **Craft** (object, only where a noun
   is unavoidable: Library filter, review card). Confidence 60%.
4. **Ask-a-model building comes as an Author Run** (`08-workshop.md:106-113`), after the Run loop is
   proven. Its output is a draft to review, never an installed thing.

## 1. What a person can make here

| Thing | Dunton's job | Someone else's job |
| --- | --- | --- |
| Craft (tracker, ledger, watch list over pages) | Yes: Dunton holds the pages, the sign-ins, the records | — |
| Skill | Yes, from a receipt or by teaching | — |
| Scheduled Run | Yes: the "agent" story (`GLOSSARY.md:807-809`) | — |
| Document, slides, design | Keep it as an Artifact with sources | Making it (Docs, Claude, Figma) |
| Code | Coding Run, Change Set review | The editor |
| Dashboard | Yes, when it sits over Project records fed by pages | A BI tool over a warehouse |

Strongest ground: anything fed by pages you keep and sites you are signed into. "Price tracker for
these 5 pages" is a Scheduled Run (watch the pages, via your sign-in, read-only) writing rows into this
Project, plus a Craft that shows the rows. Nobody else can do that from inside the browser.

## 2. Say-back sentences

- **Craft:** "A small tool I added to this Project. It keeps its own records here."
- **Skill:** "A way of doing a job that I can run again."
- **Run:** "One job, happening now or finished, with a receipt."
- **Artifact:** "A thing I or a Run produced, with where it came from."

Where they blur, and the fix:

- *A Craft that runs a Skill on a schedule.* The Craft never runs anything. It asks for a Scheduled
  Run; the Run does the work and the Craft shows the result (`08-workshop.md:86-91`: a Craft goes
  through the Run Grant chain, it cannot own access). On screen: the Craft's page has a "Runs" line.
- *A Run that produces an Artifact.* The receipt is the Run; the Artifact is the output. The receipt
  says "Produced: Weekly prices.csv" and the Artifact says "From Run r-412".
- *Skill vs Craft.* A Skill is steps. A Craft is a place for records plus a view. A Craft may use
  Skills; a Skill never contains a Craft.

## 3. Who builds it

| Path | When | Review |
| --- | --- | --- |
| By hand, declarative | Now (`README.md:62-70`) | Preview names every capability (`README.md:85-86`) |
| From a receipt ("Keep a view of this") | Next | Same preview, inputs prefilled from the Run |
| From a kit template | With the first three Crafts | Same preview |
| By asking a model | Author Run, later | Draft only; the Runtime validates and installs |
| From someone's shared Craft | Later, as a file | "Made by someone else. Grants nothing." Same as imported `SKILL.md` |

One review card for every path: **Shows** (a side-panel table), **Watches** (5 pages, every morning),
**Reaches** (via your sign-in, read-only), **Keeps** (prices, in this Project). Nothing hidden behind
"Advanced".

## 4. Design and code

"Design in codebase" = Code Environment (what repo) + Coding Run (the change) + Development Session
(see it on `localhost`). Dunton already has the three. What it lacks is the canvas, and it should not
add one: it would be a tab pretending to be a browser. Dunton's design story is **verify**, not draw.

## 5. Where it lives and shows

- **Project page:** a Craft appears by its own name as a side-panel tool (`README.md:24`), not a
  "Crafts" group. Knowledge, Skills, Connections, Runs stay the only four.
- **Library:** a "Made" filter (`everything-synthesis.md:13-14`, Astra's suggestion).
- **"+ Add to this space":** one line, "a tool you made", listing Crafts from other Projects.
- **⌘K:** "Make a tracker from these tabs", "Keep a view of this Run".
- **First meeting:** on the receipt of the second or third Scheduled Run, the line "Keep a view of
  this" appears. Never a banner (`everything-synthesis.md:17-18`).

## 6. Names

| Name | Verdict | Collision |
| --- | --- | --- |
| Craft | **Pick** (object noun) | None in `vocabulary.json`; already in `GLOSSARY.md:307` |
| Make | **Pick** (verb only) | "Make something new" as a banner is rejected (`everything-synthesis.md:17`) |
| Workshop | Internal only | Sounds like a place; implies code and a bench |
| Forgehouse | Internal only | Invented word; "forge" also means fake; "Make a helper" collides with Helpers (`agents-fable.md:17, 93`) |
| Helpers | No | Reserved fallback name for Scheduled Runs (`agents-fable.md:93`) |
| Studio | No | A fixture Profile is called Studio (`vocabulary.json:56`); also Claude-flavoured |
| Bench | No | Means unfinished work; unclear to non-makers |
| Apps | No | Crafts are explicitly not apps or extensions (`README.md:76`); Chrome owns "Apps" |
| Tools | Maybe later | Chrome's "More tools" menu; generic |

## Screen sketch

```text
Project: Onboarding redesign              [Knowledge] [Skills] [Connections] [Runs]
──────────────────────────────────────────────────────────────────────────────────
Side panel › Competitor prices            (a Craft, shown by its name)
  Shows    table, last 30 days
  Watches  5 pages · every morning · last run 08:10 ✓
  Reaches  via your sign-in · read-only
  Keeps    312 rows, in this Project
  [Open rows]  [Change]  [Disable]

Run receipt r-412 (finished 08:10)
  Produced  prices-2026-11-04.csv
  [Save as a Skill]  [Make this repeatable]  [Keep a view of this]
```

## Security rules

1. A Craft reads and writes only the Project records it declared; disabling blocks writes and keeps
   the records (`README.md:67, 91-92`).
2. A Craft holds no cookies, secrets, or credentials (`08-workshop.md:136`). Reaching a site is always
   a Run with a Run Grant and a per-Run signed-in Connection (`power-synthesis.md:22-24`).
3. A Profile adapter grant is separate per Profile and per Project use (`README.md:37-40`).
4. The three sensitive-site guards apply to Craft-driven Runs too: exact-rows preview on this Mac,
   local model only in Banking, page-by-page ask even in Full access (`power-synthesis.md:55-57`).
5. Banking: no Craft may reach a site. Records only.
6. A shared or imported Craft grants nothing; the review card is shown again on add.
7. Removing a Craft asks what to do with its records: keep or delete, never silent.

## Three bold ideas

1. **"Keep a view of this"** on every Scheduled Run receipt. Risk: a pile of half-made views.
2. **"Make a tracker of these tabs."** Select tabs, get a Craft watching their extracted rows.
   Risk: page changes break it silently; needs a "last worked" line.
3. **Share a Craft as a file,** like `SKILL.md`. No marketplace. Risk: a file from a colleague looks
   trusted; the card must say it grants nothing.

## Three biggest risks

1. **A fifth object.** Craft next to Knowledge, Skills, Connections, Runs breaks say-back. Fix:
   Crafts show by their own names, never as a group.
2. **Page content reaches a model through a Craft** (the top risk of round 5,
   `power-synthesis.md:27-30`). Fix: the guards apply to every Run a Craft asks for.
3. **A Workshop place built before the loop is proven.** `08-workshop.md:7-12` says very late. A place
   now is the "Make something new" banner in disguise.
