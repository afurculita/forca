# Fable — kits, Knowledge and Projects in a plain space

## 0. What the docs already say (checked)

The conflict is smaller than the brief states. The docs already pick A. Only the prototype contract sits on the other side, and it is older.

- `docs/decisions/ADR-0034-browser-shape.md:128-134` (item 14, 11-04): "A space is a plain browser until it remembers. 'Make this a Project…' …, **or turning on Knowledge in 'Set up this space…', makes it a Project**. One space has at most one Project; one Project may span many spaces and Profiles."
- `docs/features/browser-shape/README.md:77`: Knowledge row — "Turning it on makes the space a Project; turning it off deletes nothing." Rows 78-79: Workshop, Vaults and export "Only in a space that is a Project."
- `docs/sitemap/browser/08-browser-shape.md:31`: "Knowledge, and Instructions inside it, belong to the Project."
- `docs/GLOSSARY.md:109-112` (Browsing space): "A Project browsing space belongs to one Project; a General browsing space is ordinary no-Project browsing." `docs/GLOSSARY.md:705`: "A space becomes a Project when it remembers."
- `docs/decisions/ADR-0035-…md:48-49`: Knowledge is one of the four Project parts; "It works with Answers off."
- Against: `.work/browser-redesign/one/core/API.md:349-355` (10-31): starting a Project is one action, "Make this a Project…", and a plain space routes "to the action's words …, never to a setting"; `:207` "A plain-space view offers this, never a setting." This predates the 11-04 kits.

So "Knowledge ⇒ Project" is decided; "a setting never makes a Project" is the prototype's older rule. The open question is really: how does picking Research feel, and do we keep two doors.

Two loose ends I found on the way: **Files** is in the Research kit (LOG build-brief default) but has no row in the charter table (`README.md:75-83`). And the canvas kit lines (`SetupKits.dc.html`) say Research "answers from it, sums it up" and Build has "connectors" — the first promises AI a kit cannot turn on, the second is a banned word (ADR-0035 item 2).

## 1. The options

### A. The kit makes the space a Project

**Trip person.** Opens a space, "Set up this space…", picks Research. One step: "This space becomes a Project, 'Lisbon'. It keeps pages and notes. Make Project / Undo." The space label now shows a bold name over the caption. Keep appears on pages; the panel shows Knowledge (Instructions), Files, + Add, Security, Kit: Research. They never touch AI.
**Product person.** Picks Build. Same step, plus Code Environments and Development Sessions. The Project page (⌘J) exists. Skills, Connections and Runs appear where used, only when the Profile allows AI.
**Model and docs.** Nothing new. Update API.md § 5c: the kit step and "Make this a Project…" are the same step with two entrances. Add the Files row to the charter. Fix the kit lines.
**Risks.** (1) Two names for one thing: "Make this a Project…" and "Research" both make a Project. (2) A Project title appears over a space whose owner only wanted notes. (3) Not a mode: it is per space, in place, with Undo, and a plain space stays plain. (4) Off means gone holds: Knowledge off deletes nothing (`README.md:77`); switching kit to Browse hides, never deletes. (5) Banking and Browse never make a Project. (6) AI off: a Research Project with Answers off is just a memory. Fine; ADR-0035 says Knowledge works with Answers off.

### B. Any space can keep Knowledge; a Project is something else

**Trip person.** Picks Research. Knowledge turns on. No Project, no title line, no ⌘J page. Cleanest for them.
**Product person.** Picks Build. Gets Knowledge, Code Environments, Development Sessions. Still no Project. To get Skills, Connections and Runs they must "Make this a Project…". A Project is now the AI working part.
**Model and docs.** Big. Knowledge moves from Project to space (ADR-0035 item 1, GLOSSARY Project Knowledge, sitemap 08:31, sitemap 16). A Project keeps three parts, all AI. "One Project may span many spaces" (ADR-0034:133) now needs a Project-level Knowledge too, or a Project has no memory of its own — either two Knowledges (two names for one thing) or a Project that forgets. Workshop, Vaults and export (`README.md:78-79`) are "only in a Project", so a Knowledge-only space cannot export its notes.
**Risks.** (1) **A mode by the back door.** With Answers and Agent Runs off, a Project under B has nothing in it. A Project is then "AI on" with a different name. ADR-0034's 10-31 ruling and the 11-04 amendment both forbid this. (2) The founder's one sentence, "a plain browser until it remembers; then it is a Project" (`README.md:20-21`, ADR-0034:129, GLOSSARY:705), becomes false. (3) Banking and AI off are unaffected, but export of notes breaks.

### C. The plain-space kit list shows only kits that need no Project

Browse and Banking only; Research and Build appear after "Make this a Project…". **Reject.** It hides the two kits most people want and makes the person learn "Project" before they can keep a note. It also puts the Project question back in the way, which first run avoids on purpose (ADR-0034 item 22).

### D. Research is the name of making a Project (A, with one door)

Same as A, but "Make this a Project…" is not a separate action. It is a ⌘K synonym that opens "Set up this space…" with Research picked. One mechanism, one step, two sets of words that land in the same place. This removes A's risk (1).

## 2. UX and design impact (for A/D)

- **Space panel.** Unchanged from the 11-04 shape: Knowledge (Instructions inside), Files, + Add to this space, Security, Kit. The Kit row reads "Research · becomes a Project". Nothing else.
- **"Set up this space…" door.** The Research and Build pictures get a third line that says it plainly: "This space becomes a Project. It keeps what you keep." Drop "answers from it, sums it up" (that is Answers, a Profile master, not the kit's gift). Build's lines drop "connectors".
- **The one step.** Picking Research or Build in a plain space shows the makeProject step from API § 5c, with the kit's lines added: "It holds this space's 4 tabs… It keeps pages, notes and files." Make, with Undo in the receipt. Picking Browse or Banking shows no such step.
- **Project page (⌘J).** Appears after the step. Four parts; Skills, Connections and Runs sections draw nothing while the Profile's masters are off (off means gone), so a Research Project with AI off shows Knowledge and Files only.
- **Library.** No change. One Profile, every space, things kept; a plain space contributes nothing kept, because it keeps nothing.
- **Onboarding.** No change. No Project question (ADR-0034 item 22; LOG 11-04 "Declined … naming 'Project' in onboarding"). The first time anyone meets the word Project is the Research step, and the step explains it in one line.
- **Title line.** The only visible cost. The space label gains a bold name. Default the Project name to the space's name so nothing new has to be typed or read.

## 3. Earlier founder decisions, kept or broken

| Decision | A / D | B | C |
| --- | --- | --- | --- |
| "Plain browser until it remembers; then it is a Project" (`README.md:20-21`, ADR-0034:129, GLOSSARY:705) | keeps | breaks | keeps |
| Knowledge on ⇒ Project (ADR-0034:130-131, `README.md:77`) | keeps | breaks | keeps |
| Projects a place, never a mode (API.md:340, ADR-0034:121-123) | keeps | breaks (Project = AI on) | keeps |
| One Project may span many spaces (ADR-0034:133) | keeps | strains (whose Knowledge?) | keeps |
| Knowledge is a Project part, works with Answers off (ADR-0035:48-49) | keeps | breaks | keeps |
| No Project question at first run (ADR-0034 item 22) | keeps | keeps | breaks in spirit |
| "Never to a setting" (API.md:355, 10-31) | breaks the letter; the step is the same action | keeps | keeps |
| Kits set only what a space keeps and security (ADR-0034:154, LOG 11-04) | keeps | keeps | keeps |
| Off means gone; kit change deletes nothing (`README.md:174`) | keeps | keeps | keeps |

## 4. Recommendation

**D: A with one door.** Research and Build make the space a Project, through the same one step "Make this a Project…" already has, with the kit's lines on it and Undo. "Make this a Project…" stays as words in ⌘K and the space menu but lands on that step with Research picked. Browse and Banking never make a Project. Update API.md § 5c and `:207` to say the step has two entrances; add the Files row to the charter; fix the kit lines. This keeps every 11-04 decision and the 10-31 "place, never a mode" ruling, and costs one line in the kit picker.

**Least sure:** whether the Project title over the trip-notes space is too much for someone who only wanted to keep a few pages. If testing shows it is, the fix is in the frame (a quieter name line for a Project with AI off), not in the model.
