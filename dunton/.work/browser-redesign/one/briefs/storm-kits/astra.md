**Astra — the choice is what owns the saved work.**

A kit answers “What should this space have?” A Project answers “What work belongs together?” These can work together. The question is whether keeping notes should create that durable home.

The documents lean toward A, but the decision is open. ADR-0034 is still Proposed. Today’s log explicitly asks whether Research or Build creates a Project or whether any space can keep Knowledge. [ADR-0034:3](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0034-browser-shape.md:3), [LOG:26](/Users/afurculita/Developer/dunton/docs/decisions/LOG.md:26)

Two facts matter across all options:

- A space and a Project are not interchangeable. “A Project may have more than one space.” Spaces are local browser state; the Project is durable and portable. A Project can therefore hold one product’s work across research and development spaces. [DUNTON.md:99](/Users/afurculita/Developer/dunton/docs/DUNTON.md:99)
- Library is already the place to find saved things across spaces within one Profile. It is “a view over records that already exist, not a new object.” It does not need to become another owner of notes. [ADR-0025:212](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0025-profile-bookmarks-and-library.md:212)

**A. Research or Build creates a Project as part of applying the kit.**

Choose this when you want one durable home for saved work, with little setup.

- **Trip:** The person opens “Set up this space…”, picks Research, and sees “Keep notes and files in a Project here.” Applying it creates the Project in place, with Undo. Their tabs stay put. They save hotel notes without enabling AI.
- **Product:** The person picks Build. They get the same durable home, plus Code Environments and Development Sessions. They can later use several spaces for that Project. Applying Build does not run code or grant access.
- **Model and decisions:** Knowledge stays in the Project. The kit configures what this space shows. This follows the proposed amendment: “turning on Knowledge in ‘Set up this space…’, makes it a Project.” It also keeps the accepted rule that Knowledge “works with Answers off.” [ADR-0034:134](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0034-browser-shape.md:134), [ADR-0035:48](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0035-instructions-are-memory-and-project-parts.md:48)
- **UX:** The setup door offers every kit. The space panel shows Knowledge, with Instructions inside, and Files. The Project page opens the work; Library finds its contents later. Onboarding still need not mention Projects.
- **Risks:** “Project” may sound excessive for a holiday notebook. Showing both “Lisbon space” and “Lisbon Project” everywhere would make two names feel like one thing. A silent conversion would feel like a mode change. Explain the result before applying, while keeping the browser frame calm.

Calling Research the act of making a Project is a wording variant of A. I would keep Research as the kit name. A product, trip or household notebook should not all have to call themselves “research”.

**B. Every space owns Knowledge; a Project groups related spaces.**

Choose this when saving notes should feel as ordinary as opening tabs, and Projects should serve larger efforts.

- **Trip:** The person picks Research and starts keeping notes. The space stays a space. No Project appears.
- **Product:** The person starts with a Build space. Later, they group it with a research space under a product Project. Creating that Project has a clear new purpose: bringing several places together.
- **Model and decisions:** Spaces now need durable ownership, export, recovery and deletion rules. That changes the Constitution’s statement that a space “is never portable Project state.” It also breaks “Knowledge, and Instructions inside it, belong to the Project.” The glossary, storage contracts, ADR-0035 and Project page would need revision. [DUNTON.md:99](/Users/afurculita/Developer/dunton/docs/DUNTON.md:99), [sitemap 08:31](/Users/afurculita/Developer/dunton/docs/sitemap/browser/08-browser-shape.md:31)
- **UX:** The panel and setup door become simpler for casual saving. The Project page becomes a view across several spaces. Library still finds saved items, but must identify which space owns each one. Onboarding can remain about spaces alone.
- **Risks:** A Project could become another name for a space group. Deleting a browser space could now threaten lasting work. Moving a space between Projects raises questions about its notes and Instructions. Shared Knowledge across Profiles becomes harder to explain. AI off remains simple: notes still work.

B is a substantial product change. It needs a reason stronger than avoiding the word “Project” during the first save.

**C. Make the Project first; then offer Research and Build.**

Choose this when an explicit Project boundary matters more than a short setup flow.

- **Trip:** Setup offers Browse and Banking. To keep research notes, the person uses “Make this a Project…”, then picks Research.
- **Product:** The person creates a Project, then applies Build. The boundary is clear, but they make two closely related choices.
- **Model and decisions:** Storage and ownership stay as they are. This preserves “Starting a Project is one quiet action” and the API instruction to lead people there, “never to a setting.” It changes the setup contract that a kit fills in a space “in one click.” [API.md:349](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/API.md:349), [API.md:354](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/API.md:354), [browser-shape:47](/Users/afurculita/Developer/dunton/docs/features/browser-shape/README.md:47)
- **UX:** The setup door has different choices before and after creation. The panel, Project page and Library otherwise follow A. Onboarding still asks no Project question.
- **Risks:** The trip researcher may never discover where notes live. Disabled Research and Build cards would add clutter and tease unavailable features. Hiding them avoids that clutter but makes discovery worse. AI off and Banking need no new model.

C makes the distinction easier to explain in a document and harder to discover in the browser.

**D. Spaces own Knowledge; a Project is the place for AI work.**

Choose this when “Project” should mean an organised job for a model.

- **Trip:** Research adds notes and Files to the space. The person never needs a Project.
- **Product:** Build adds development facilities. When the person wants model help, they create an AI work area and select the notes, files and Connections it may use.
- **Model and decisions:** Knowledge and Instructions move out of the Project. Skills, Connections and Runs remain there. This replaces the accepted decision: “A Project keeps four parts.” It also changes the Constitution’s Project definition from a durable work boundary into an execution workspace. [ADR-0035:47](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0035-instructions-are-memory-and-project-parts.md:47), [DUNTON.md:81](/Users/afurculita/Developer/dunton/docs/DUNTON.md:81)
- **UX:** The space panel holds notes and Files. Setup stays separate from enabling AI. The Project page holds jobs and receipts. Library finds material from both places. Onboarding would eventually need to distinguish Answers from this second AI concept.
- **Risks:** A Run already represents a bounded job. An AI Project could duplicate it. If turning AI off removes the Project, Projects become a mode by the back door. If the Project survives, the user has two durable places to manage. Giving it access to all space Knowledge would also blur explicit context selection.

D makes casual notes easy, but gives Projects their weakest independent purpose.

**Rules and gaps that matter whichever option wins**

- **Banking must create or use its own Profile.** A kit cannot isolate cookies inside an existing Profile. Applying Banking to an occupied space must explain the move into a separate Profile; it cannot merely change the label. The recorded decision says Banking “sets up a space in its own Profile.” [ADR-0034:152](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0034-browser-shape.md:152)
- **Saving and AI remain separate.** Research and Build must work with AI off. No kit enables Agent Runs or carries Connections. Banking explicitly turns Answers off. The charter’s blanket claim that changing kits changes no AI switch needs that exception stated clearly. [LOG:86](/Users/afurculita/Developer/dunton/docs/decisions/LOG.md:86), [browser-shape:174](/Users/afurculita/Developer/dunton/docs/features/browser-shape/README.md:174)
- **Off must not mean deletion.** The charter says turning Knowledge off “deletes nothing”. For A and C, I would keep the Project and hide Knowledge in that space. Choosing Browse should not silently detach or destroy the Project. A later return to plain browsing needs a separate, explicit action. Its name is already an open question. [browser-shape:77](/Users/afurculita/Developer/dunton/docs/features/browser-shape/README.md:77), [LOG:45](/Users/afurculita/Developer/dunton/docs/decisions/LOG.md:45)
- **Keep the five surfaces distinct.** Setup chooses what a space has. The space panel shows what it keeps. The Project page opens the work. Library finds something whose home you forgot. Onboarding starts browsing and asks about Answers separately; it need not teach this whole model.
- **Creation in place needs one contract repair.** The glossary calls a context’s Project association “immutable for its lifetime”; the API allows making a Project in place. Those statements need reconciliation under A or C. [GLOSSARY.md:104](/Users/afurculita/Developer/dunton/docs/GLOSSARY.md:104), [API.md:349](/Users/afurculita/Developer/dunton/.work/browser-redesign/one/core/API.md:349)

**My recommendation**

Choose A, with the creation made clear inside the Research or Build preview.
Use one action, one name for the work, and Undo; keep AI a separate choice.
It preserves a portable home for notes and files without requiring a second setup journey.
I am least sure whether a trip planner finds “Project” reassuring or burdensome; test that wording before changing ownership.