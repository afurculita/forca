# Synthesis: "Every space can remember" (brief 3, 2026-11-03)

Three reviews: Opus (`remember-opus.md`), Fable (`remember-fable.md`), Astra (`remember-astra.md`, sandbox blocked
its write; the text is the review). This is a brainstorm map. "Leaning" lines are leanings, not decisions.
Facts cited by only one reviewer were checked against the docs; "unverified" marks the ones that were not.

## 1. Where all three agree

- **Reject the literal idea.** Every space as a Project puts a folder on disk per space, empties the word "Project", and breaks ADR-0012 (a Project spans spaces and Profiles, `ADR-0012:702`). Opus 75%, Fable 75%, Astra "highly confident".
- **Keep the 10-31 place model as the base.** A plain space is a plain browser. One space has at most one Project; one Project may have many spaces. All three, high confidence.
- **Memory/Knowledge holds only what the person kept or accepted.** Never history, never page content they did not keep (`ADR-0018:45-47`, verified). Turning a Project on starts no watching. All three, high.
- **AI rules from ADR-0034 stay.** Profile is the limit, a Project can only be stricter, off means gone, fail closed. Project creation never asks about AI. Agent Runs stays a Settings-only choice. All three, high.
- **Keep the word "Project".** It is the noun Grants, Shares, export, and support need. All three (Fable 60%).
- **The Project page leads with Knowledge.** Re-entry is a benefit shown under it. All three.
- **Stopping is not deleting.** Leaving a Project keeps its folder and records; Delete is a separate act on the Project page with its own confirm. All three, high.
- **The Profile-level "Projects master" (ADR-0034 item 14/16, verified) conflicts with the place rule.** Fable drops it outright; Opus renames the preset to "Browser and tools" so it no longer carries Projects; Astra: "remove the global Project choice" from first run. All three, Fable 60%.
- **Observation (RFC-0018) is a separate decision.** No preset or Project act turns it on. All three. Note: Astra alone found `RFC-0018:158-162` (verified): a new Profile starts with Activity detection **on** when AI is enabled. The RFC is still Proposed, so the older contracts still forbid it. Opus and Fable wrote as if the default were off.

## 2. Where they split

### 2a. Per-space Tools menu and presets vs none
- Opus: no per-space Tools menu, no per-space presets (70% sure). Tools appear by the reveal rule. Templates ("Start from: Blank/Research/Build") could fill Knowledge later, never set switches.
- Fable: no per-space Tools menu, no per-space presets. Ten rows per space is a Hick failure; two homes for one switch is a Reach failure.
- Astra: keep per-space presets Browse/Research/Build in a Tools menu opened from the space label. They are "optional starting sets", shown in Tools, never as a badge. Moderate confidence; names need testing.
- UX impact: a Tools menu adds a second place where a setting can live (Profile Settings plus each space). Reach drops for "why is X off here?". Spatial memory breaks when the same menu differs per space. Tesler: presets push dependency handling to the person unless Dunton owns the tree. Discovery gains one fixed entry point (Astra's point). Undo is clean for presentation-only changes.
- Design impact: SpaceTools frame goes, or survives as a Project-page "Start from" row. The space label menu holds one or two rows. Settings keeps one switch list.
- Leaning: no per-space Tools menu and no per-space presets; keep Astra's "stable entry on the space label" as the home of the one verb. If starting sets return, they are Project templates that fill Knowledge, not switch sets.

### 2b. Memory root switch vs "Remember…" action vs no master
- Opus: an action, "Remember this work…", with a receipt and Undo. Not a switch. Reverse: "Stop remembering here…".
- Fable: "Remember this space…", the only per-space switch, on the space label menu. Reverse: "Stop remembering".
- Astra: no Memory master at all. Keep "Make this a Project…" and add "Open an existing Project…". "Turn on memory" hides too many consequences.
- UX impact: a switch says "nothing lost" when the truth is "a store was unlinked" (Opus). An action with a receipt tells the truth and has one exact Undo. A verb about the benefit ("remember") beats a verb about the container ("Project") for Cold find; Astra warns it is imprecise as a command. Privacy: a "memory" switch can read as "watching"; the one-line "keeps only what you keep" fixes most of that.
- Design impact: SpaceMenu gains the verb; MakeProject keeps its one step but the title changes; the receipt gains the privacy line.
- Leaning: an action, not a switch, with a receipt. Words lean to "Remember this work…" with "Make this a Project" kept as a ⌘K synonym. Not settled: a Cold find test decides the words.

### 2c. The tool's name: Memory vs Knowledge
- Opus: Knowledge. "Memory" already means one reviewed statement (`GLOSSARY.md:683`, verified).
- Fable: Memory for the person; "Project Knowledge" stays the index name underneath. Flags this as two names for one surface.
- Astra: Knowledge. "Memory" goes in the promise copy only.
- UX impact: one word for one thing (recognition over recall). Two names for one surface will show up in support and in ⌘K. "Memory" is the warmer word and the founder's own; "Knowledge" is the accurate one.
- Design impact: ProjectSpace heading, Project page room name, ⌘K row names, the Settings section name.
- Leaning: Knowledge as the tool and page name; "memory" only in sentences ("What this Project remembers"). Two of three, and the glossary backs it. Renaming the glossary entry is the only way to make "Memory" clean.

### 2d. Does making a Project capture the open tabs?
- Opus: yes, the step says "It holds this space's 4 tabs", and that counts as remembered.
- Fable: Knowledge never holds open tabs; the step still names the tabs the space holds.
- Astra: creating a Project must not capture pages. Holding tabs must be clearly separate from capturing their contents. Make a new bound context and reopen the selected tabs, per `ADR-0012:84` (verified: a Context's Project link is immutable).
- UX impact: privacy and F-02 explicit capture. Holding tab URLs for re-entry is one thing; indexing page content is another. The step must say which one happens. Undo: in-place keeps form state; a new context does not (Astra says do not claim it).
- Design impact: MakeProject copy ("It holds…" vs "It keeps… / It does not read these pages"); the receipt; ADR-0012 amendment or a new-context flow.
- Leaning: the Project holds the space's tabs as re-entry state only; nothing from those pages enters Knowledge until captured. The step says so in one line. Conflict to surface: 10-31 "in place" vs ADR-0012:84; Opus proposes amending ADR-0012 for the one change "no Project → new Project". Astra wants a new context. Unresolved.

### 2e. "New spaces remember" Profile default
- Opus: yes, a Profile setting; new spaces start as Scratch Projects (`GLOSSARY.md:774-776`, verified: Scratch may auto-archive); empty ones archive after 14 days with Undo.
- Fable: yes, a tick on Create Profile; it pre-ticks the box in New space. Heavy research = Full browser + Answers + this tick.
- Astra: a Research default may preselect setup but must not create a Project without a named destination.
- UX impact: one tick replaces a third preset. Risk is empty folders (Fable's own falsifier). Scratch auto-archive answers that only if the person trusts the notice. Recognition: NewSpace must show the tick every time, never silent.
- Design impact: CreateProfile (one tick), NewSpace (name field + pre-ticked line), Settings Profile section, Home ("Projects with no space").
- Leaning: add the default, as a tick the person always sees in NewSpace, and require a name. Scratch auto-archive is attractive but unverified in use.

### 2f. Turning memory off
- Opus: "Stop remembering here" unlinks the space; folder stays; Undo re-links; Delete lives on the Project page with export first.
- Fable: same, plus Home lists "Projects with no space" with Open and Delete; Undo within 400 ms.
- Astra: never one switch with three meanings. Separate "Hide X here", "Use plain browsing" (open an unbound space), "Archive Project", "Delete Project". Name other spaces still using it; end grants from the departing space; do not promise Undo retracts data already sent to a provider.
- UX impact: honesty of the reverse act. Astra's list is the fullest safety story; its cost is more rows. Identity: grants through the leaving space must end.
- Design impact: MemoryOff frame shows the receipt and what stayed; Project page gains Archive and Delete; Home gains the orphan list.
- Leaning: one reverse act on the space ("Stop remembering here" = unlink, keep everything), with Archive and Delete on the Project page only. Take Astra's receipt content: name the other spaces, say grants ended, say what Undo cannot undo.

## 3. The founder's idea under the leaning design

Keeps:
- The person only sees spaces until they choose. Projects never show as a mode or a global switch.
- Knowledge is the heart and the root. Every Project tool hangs off it.
- One quiet act turns a space into remembered work, and a Profile default can make that the norm.
- One Project still spans several spaces and Profiles.

Loses, and why:
- "All spaces are Projects": all three rejected it. Empty folders, a word that means nothing, ADR-0012 breaks.
- "Expose every tool as a switch the user enables": Opus and Fable rejected it. Tools are rooms that appear when the Project holds something for them (ADR-0034 item 18). Only AI, Shares, Outposts and Team Knowledge keep real switches, because they send data off the device or start a model.
- "Presets per space": Opus and Fable rejected it; Astra kept it. Two homes for a switch, Hick, test grid × spaces × edited. The leaning keeps presets per Profile only.
- "Memory as a switch": the leaning makes it an action with a receipt, because a switch hides what happens to the data.

## 4. The three scenarios under the leaning design

**Browser with AI.** Create Profile: "Just a browser", tick Answers. Every space is plain. Page Threads and Lens AI work on pages. No Project word, no folder, no Project rows in Settings. Captures go to the General inbox. Note the RFC-0018 default: if that RFC lands as written, Activity detection starts on here; the card must say so or the RFC must change.

**Browser with AI, then months later Projects and AI.** A page Thread gets long. Its menu offers "Keep in a Project…"; or the person right-clicks the space label, or types "keep" / "remember" / "project" in ⌘K. One step: a name (taken from the space, editable), "It holds this space's 5 tabs; nothing from these pages is kept until you capture it", Remember. Receipt with Undo. The label reads "Work · Japan trip". The Project button, capture and the Project page appear in this space only. The next Thread header says "Using Japan trip Knowledge". Nothing from past months fills in. Other spaces stay plain.

**Heavy research Profile.** Create Profile: "Browser and tools", Answers ticked, "New spaces remember" ticked. Agent Runs on in Settings if wanted. Each New space asks for a name with Remember pre-ticked; untick for a scratch tab set. Sweep runs on captured sources with Answers; "Keep" files its result. Steward appears only where the space remembers and Agent Runs is on. Month 2: a Personal-Profile space joins the same Project via "Remember this work… → Add to: Thesis (Work)". Empty Scratch Projects archive with a notice and Undo.

## 5. Canvas frames now wrong or needing a variant

Frame roles below are read from their names; I did not open the canvas.
- **Main**: fine for a plain space. Needs the "remembering" variant: label "Profile · Project name", nothing else added at rest.
- **SpaceMenu**: wrong. Replace per-space Tools entry with one row, "Remember this work…" (or "Stop remembering here…" when remembering).
- **MakeProject**: variant. Keep the one step; retitle; add the privacy line about tabs vs captures; receipt copy.
- **ProjectSpace**: variant. Knowledge first; subtitle "What this Project remembers"; AI row "Same as Profile · Off here"; Archive and Delete.
- **CardA-D**: wrong where a card says "Browser and Projects" or carries a Projects master. Rename to "Browser and tools"; add the "New spaces remember" tick as a third line, not a preset.
- **Settings**: wrong. Drop the Projects master row. Add Profile "New spaces remember", a one-paragraph "What Knowledge keeps", and the Projects list with Open, Archive, Delete. Keep observation as its own section.
- **Discovery** (⌘K): variant. Rows "Remember this work…", "Stop remembering here", "Open <Project> Knowledge", synonyms "keep", "save research", "project", "memory"; "Add to: <Project>" only when Projects exist.
- **CreateProfile**: variant. Two presets, Answers tick, "New spaces remember" tick.
- **Walkthrough** (first run): variant. No global Project choice; Just a browser, AI off, never blocks.
- **LearnShow / LearnWord / LearnReturn** (reveal rule, learned pins): unchanged in rule; variant copy if any frame names Memory or a Tools menu.
- **SpaceTools**: wrong under the leaning. Remove, or keep one frame as the rejected option for the record.
- **NewSpace**: wrong. No preset picker. Name field plus "Remember this work" line, ticked only when the Profile default is on, always visible.
- **MemoryOff**: variant. Becomes the "Stop remembering" receipt: what stayed, other spaces still in the Project, grants ended, Undo.

## 6. Falsifiers per leaning

- 2a (no per-space Tools/presets): blind first-afternoon reviews where people look for a "tools for this space" menu and miss the label row and ⌘K at both widths; or evidence people want different page tools per space often enough to pay for the test grid.
- 2b (action, "Remember this work…"): a Cold find where "Make this a Project…" is found and "Remember this work…" is not; or people cannot predict what the act does to data (Astra's test).
- 2c (Knowledge): a blind reviewer reads "Knowledge" as a wiki and does not connect it to "remembers"; then rename the glossary entry and use Memory.
- 2d (tabs held, not captured): people believe the pages were read anyway; or the ADR-0012 amendment fails security review, forcing the new-context flow.
- 2e ("New spaces remember"): many empty Projects on disk within a month; then make it a prompt, not a pre-tick.
- 2f (one reverse act + separate Archive/Delete): people cannot tell unlink from delete after the receipt; then Astra's split rows win.
- Shared: a reason a Project must exist with no Knowledge (a pure file Vault); then "Project" and "Knowledge" are two things and the verb must say so.
