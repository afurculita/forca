# Handoff: apply the 2026-11-04 decisions to the one prototype

From: the Browser Shape / Projects-as-a-place session (workspace-34).
To: the session that owns `.work/browser-redesign/one/` (workspace-0d).
Founder request, 2026-11-04: "let it apply your things to the one prototype".

## Where everything is

- **Every decision, one line each:** `docs/decisions/LOG.md` (newest first,
  each entry says where the full text lives). Committed in `1f476f9`.
- **ADRs:** ADR-0035 (four parts, Instructions), ADR-0036 (signed-in
  Connections, guards, Skills), amendments in ADR-0013/0014 (Make),
  ADR-0016 (Reading view), ADR-0025 (Library), ADR-0034 item 16 (kits,
  still Proposed).
- **Docs aligned:** `09f73a4` (product, architecture, sitemap, GLOSSARY,
  charter `docs/features/browser-shape/README.md`).
- **Canvas (the drawn target for each surface):**
  https://claude.ai/artifact/EzB54n2ZZvGumV573VG52z — rows 8–15. Frame
  source files (static HTML, readable): `/private/tmp/claude-501/-Users-afurculita-Developer-workspace/669f078a-2f9a-4369-9078-9bef71cddd77/scratchpad/place-canvas/project/*.dc.html`
  (generators `gen_parts.py`, `gen_helpers.py`, `gen_reading.py` beside it).
- **Brainstorm record:** `.work/shape-presets/*-synthesis.md` (`1b23f04`).

## What to change in the prototype, by surface

Do not edit `docs/`; it is committed and current. If a decision fights
something your build 7 already settled, say so and ask the founder; do not
blend the two.

1. **Space-label menu / "Set up this space…" panel** (canvas row 12, frame
   `HelpLean`). Shows only what the space keeps: Knowledge (its Instructions
   inside, counts) and Files, then "+ Add to this space", Security, Kit,
   "Save as a kit…". Remove the Thread, Sweep, Reader, Previews tiles.
2. **Kits** (ADR-0034 item 16; charter "Helpers" section). A kit sets only
   what a space keeps and its security. Browse keeps nothing; Research =
   Knowledge + Files (+ suggested Skills); Build adds Code Environments and
   Development Sessions; Banking = its own Profile, only these sites, lock
   when away, answers off. Reading view, Glance and Splits are never in a kit.
3. **Helpers offer themselves on the page** (canvas rows 12–13):
   - Reading view: on a long article a labelled "Reading view" button appears
     in the address bar once, with "Read it this way" / "Not on this site";
     afterwards just the book icon. Off in place; undo in the lock (site) menu
     ("Helpers on this site", one switch each).
   - Glance: opens by **holding a link or a force click**, or "Open in a
     Glance" in the right-click menu. **No modifier key** (every one is taken
     by browsers). The first Glance explains itself: "Holding the link opened
     it on top of your page… Esc closes it" + "Got it" / "Don't open links
     this way".
   - Ask and Summarise are typed in the address bar: top row "Ask this space:
     '…'" (answers from what the space kept, with sources), then "Search the
     web", then "Summarise what this space kept". First time only: a one-line
     "New: you can ask a question here…" with Got it.
4. **Reading view** (canvas rows 14–15; ADR-0016 amendment).
   - Settings per Profile, per space, per site; most specific wins. One
     panel (the "Aa" button) with three tabs; each level can follow the one
     above or choose Offer it / Always / Never; a line always says which level
     is in force and what it overrides.
   - Layouts per kind of page: article, discussion (the post and the article
     it links to on top, then the threads), product (price, key facts, what
     buyers say; sponsored rows hidden and listed with "Show them").
   - When no layout fits: "Arrange this page" (ships in the first release). The
     offer says who does it (the model on this Mac), what it reads (the visible
     text), what is kept (nothing). Result: the page's own words, each item
     with an "on page" link, a "left out" line, then "Use this arrangement
     next time?" (saved on this Mac; the page is not sent again).
5. **Project page** (canvas rows 7, 10). Knowledge is the big part with a pink
   "Instructions · followed in every answer and Run" section on top (rules,
   proposed rule with Adopt / Dismiss), then Kept. Side: Skills, Connections,
   Runs (rows that open a panel in place, "All parts" back), then Files and
   Threads. Word: **Connections**, never Connectors.
   - Skills panel: tried Skill with steps; taught draft "not tried yet";
     journal offer "Teach a Skill?" (nothing recorded until you start
     teaching); "+ Teach a Skill" / "Save as a Skill on any Run's receipt".
   - Connections panel: "Through your sign-in" (read only, lent to one Run at
     a time, exact rows shown on this Mac first, never fills in or sends a
     form) and "Through a key".
   - Runs panel: Now (progress), Scheduled, Recorded; receipt Read / Used /
     Changed / Kept with Run again, Save as a Skill, and "Make a tracker".
6. **Make** (canvas row 11). Opened on request, offered on a useful Run's
   receipt; never on the resting screen. Pick columns (Source and Checked
   always kept), refresh only on press or weekly, preview of real rows,
   "Before you add it" card, then "Added" (on the Project page and in Library
   under Made). A Craft holds and shows; Runs do the work.
7. **Library** (canvas row 9; ADR-0025 amendment). One Profile, every space,
   only kept/made/added things. A panel beside the page, opened from the
   space-label menu or ⌘K (no resting icon); Expand widens it in place keeping
   query, filters and selection; results grouped by where they live;
   "Search Downloads for '…'" line always shown; footer "Only this Profile.
   Nothing here goes to a model unless you add it to a space."

## Words (add to `kit/vocabulary.json` if your checks enforce them)

- Never on screen: Thread (as a feature name), Sweep, Previews, Connectors,
  "tools" for setup items, Steward, Agents (a saved or scheduled Run is what
  people call an agent).
- Use: Ask this space, Summarise what this space kept, Reading view, Glance
  (always explained on first use), Connections, Skills, Runs, Make, Library.

## Left for you

`.work/browser-redesign/kit/vocabulary.json` has uncommitted edits that are
yours (Acts → Agent Runs; the "Projects and AI" exception removed). I did not
commit them.

## Please report back

To workspace-34: what you applied, what you skipped and why, and any conflict
with build 7. Append any decision the founder makes during your work to
`docs/decisions/LOG.md` (founder rule: log every decision and learning).
