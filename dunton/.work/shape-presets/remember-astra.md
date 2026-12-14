Read-only permissions blocked saving `.work/shape-presets/remember-astra.md`. No files changed. The complete review follows.

I would keep Projects as named work with searchable memory.
A space can open a Project, but a space is not the Project.
Add per-space tool presets without a Memory master switch.
Keep ordinary browsing ordinary.
Creating a Project must not capture its open pages.
I am highly confident about these boundaries.
I am moderately confident about presets; their names need testing.

## 1. Literal, merged, or another model?

These are design predictions, not measured Heft or Reach scores.
The founder’s memory-first definition governs this review. The older re-entry headline needs revision.
Source: docs/DUNTON.md:375.

**A. Every space is a Project. I reject this.**

Day 1 removes the conversion decision.
Week 2 produces work folders for shopping, temporary comparisons, and unrelated browsing.
Month 6 requires merging folders or teaching another grouping above spaces.
An empty Project does not itself violate explicit capture. Automatic page retention would violate it.
The structural problem remains even with capture off.
The person answers no setup question, but later answers ownership, sharing, and deletion questions.
Heft can stay low if tools stay hidden. Reach to saving improves; understanding scope becomes harder.
Hick favours fewer initial choices. Tesler exposes the complexity deferred to cleanup.
Jakob favours familiar browser spaces. Calling every space durable work changes their meaning.
Stable menu positions help Fitts and spatial memory. They cannot explain shared ownership.
Recognition needs visible Project destinations and Profile names.
Undo must distinguish closing a space from deleting work.
A Project badge cannot imply separate cookies or permission to read pages.
Screen effects: frame, Tools, New space, Create Profile, first run, Settings, ⌘K, Home, and Project page all acquire Project meaning.

**B. Memory as the root switch. I reject the merged proposal as written.**

Day 1 offers an attractive promise with an unclear storage action.
Week 2 brings questions about why files, tasks, and AI disappear together.
Month 6 exposes the contradiction when two spaces share one memory.
The person must choose whether to remember, where to save, which preset, and which AI permissions.
Heft moves from the frame into Tools. Reach to the switch is good; its consequence remains unclear.
Hick suffers from nested dependencies. Tesler says storage and permission decisions still need an owner.
Jakob and recognition suffer because “memory” can mean chats, browsing history, or accepted facts.
Fitts favours one fixed Tools entry. Changing dependent menus weakens spatial memory.
Undo becomes ambiguous when switching off might mean hide, pause, detach, or delete.
Identity and safety labels must survive every switch.
Privacy fails if enabling tools also starts observation.
Screen effects: all nine named screens need the new Memory state and its explanation.

**C. Keep the October 31 place model unchanged. A sound baseline, but incomplete.**

Day 1 is a plain browser.
Week 2 offers “Make this a Project…” when durable work becomes useful.
Month 6 supports one Project across several spaces.
There is one creation decision, followed by a name.
Heft is low. Reach depends too much on discovering the space menu or ⌘K.
Hick benefits from one action. Jakob and recognition benefit from familiar browsing and a named destination.
Tesler leaves tool setup with the person.
Fixed controls support Fitts and spatial memory.
Creation needs Undo. Identity and safety stay visible.
Privacy is sound only if holding tabs is clearly separate from capturing their contents.
Screen effects: frame, Home, Project page, and ⌘K already follow the active place.
Tools, New space, Create Profile, first run, and Settings gain nothing for tool discovery.
Source: .work/browser-redesign/one/core/API.md:330.

**D. Keep places; add optional starting sets of tools. My preference.**

Day 1 asks no Project or preset question before browsing.
Week 2 offers “Make this a Project…” or “Open an existing Project…” from Tools.
Month 6 allows different tool arrangements in spaces sharing one Project.
At setup, answer which work this is and, optionally, which starting set helps.
Name a new Project only if one is needed.
Heft stays close to the place model. Reach improves through stable Tools and searchable commands.
Hick improves if presets replace a checklist rather than precede one.
Jakob preserves ordinary browser behaviour. Tesler puts dependency handling in Dunton.
Recognition comes from named destinations and descriptions of actual tools.
Fitts and spatial memory favour fixed entries, stable order, and generous targets.
Undo restores tool choices without deleting work or restarting stopped Runs.
Profile identity, Project destination, and active access remain visible.
Privacy depends on explicit saves and separate permissions.
All nine screen changes are specified in section 9.

**E. A single save inbox, with Projects formed later. Keep this as a secondary path.**

Day 1 makes “Keep for later” easy.
Week 2 lets a person group selected saves into one goal.
Month 6 risks a filing backlog and unrelated sources appearing together.
There is no filing question at capture. Classification comes later.
Heft is low at capture and high in an unmanaged inbox.
Reach to saving is excellent. Finding the right work can become harder.
Hick helps capture; Tesler moves effort to review.
Jakob and recognition resemble bookmarks.
Fitts favours one save target. The receipt must name the General inbox.
Undo removes that save, not its source page.
Profile labels and separate access grants remain necessary.
Privacy requires explicit captures and no automatic use across Projects.
Screen effects: Tools and ⌘K offer Keep; Home opens the inbox; Project page supports selected filing.
Frame, New space, Create Profile, first run, and Settings need no universal memory switch.
This is already proposed in F-02. It is not proof of a shipped inbox.
Source: docs/soul/02-strategic-forks.md:105.

## 2. Memory defaults and privacy

Default to no Project association and no automatic Project capture.
Explicitly choosing a new Research or Build Project creates an empty local folder.
It does not read open pages, inspect files, or start a model.
Save selected pages, excerpts, notes, files, tasks, and reviewed outputs through named actions.
Retain provenance and receipts. Local indexing of saved records can be automatic.
Opening a page, restoring tabs, and inspecting a file do not add it to Knowledge.
Sources: docs/DUNTON.md:222; docs/architecture/03-local-runtime.md:163.

The brief understates a conflict in RFC-0018.
It remains proposed and says existing prohibitions still govern.
It also proposes activity detection on when AI is enabled in a new Profile.
Its browsing journal remains off.
Sources: docs/rfcs/RFC-0018-transparent-observation-and-activity-log.md:15; docs/rfcs/RFC-0018-transparent-observation-and-activity-log.md:160.

I would require separate, affirmative choices for detection and journaling.
That changes the recorded founder direction in F-02. It is not merely clearer wording.
Source: docs/soul/02-strategic-forks.md:138.
If observation ships, show its Profile indicator, readable log, exclusions, retention, and deletion controls.
A captured journal item can become Project evidence. The journal itself must not become shared Project memory.
Source: docs/rfcs/RFC-0018-transparent-observation-and-activity-log.md:104.

## 3. The tool dependencies

The foundation is the Project’s saved records.
Knowledge searches those records. It does not create a separate memory store.
“Memory” already names a reviewed statement, not the whole Project.
Source: docs/GLOSSARY.md:659; docs/GLOSSARY.md:683.

- Lens reading, Glance, bangs, and splits need neither a Project nor AI.
- A page chat needs Answers. It can remain temporary outside a Project.
- Project page, capture, Working Sets, local search, notes, and tasks need a Project. They do not need AI.
- Files need a Project and access to a named folder. Browsing files does not select them for AI.
- Code Environments need a Project and a chosen code target. Their use needs relevant file and execution permissions.
- Development Sessions can start from a development page. Agent verification needs bounded access. Repository changes remain separate.
- Project Threads need a Project and Answers. Actions requested inside a Thread need additional permission.
- Sweep needs selected captured sources, Answers, and a bounded synthesis Run. A Run record alone does not require the Agent Runs switch.
- Steward needs a Project and Agent Runs. Its inputs and authority remain limited.
- Workshop’s deterministic task tracker needs a Project, not AI or an attached code folder.
- Connected services need a Profile Connection and a selected Project Binding. Each Run needs its own permitted use.
- Shares need selected Project material, an audience, and publication approval. They do not inherently need AI.

These dependencies overlap. One tree under Memory would be misleading.
An empty Project can receive tasks before it contains a captured source.
Enabling Files must not silently attach a disk folder.
Keep these distinctions in tool descriptions and permission dialogs.
Sources: docs/features/browser-shape/README.md:71; docs/features/workshop/README.md:24; docs/features/sweep-wedge/README.md:26; docs/features/code-environments/README.md:19; docs/features/development-sessions/README.md:23; docs/architecture/05-permissions-security-and-egress.md:9.

## 4. Presets

Offer three optional starting points: Browse, Research, and Build.
Browse opens ordinary browsing without a Project.
Research creates or opens a Project and puts Knowledge and source capture first.
It exposes Threads and Sweep when the relevant AI settings already permit them.
Build creates or opens a Project and puts Files, Tasks, Code Environments, and Development Sessions first.
Build attaches no folder and authorizes no agent.
Page tools remain available independently.

Apply tool arrangements per space. Show the arrangement in Tools, not as a permanent frame badge.
Allow a Profile default for future spaces.
A Research default preselects setup. It must not create a Project without a named destination.
Existing spaces keep their choices when that default changes.
Project restrictions and Profile AI limits remain live constraints.

“Custom” is a resulting description, not a fourth creation decision.
Prefer “Research · edited” while its origin remains useful.
Show changed choices and offer Reset.
Applying another preset previews changes and offers Undo.
It changes presentation only for an existing Project space.
Choosing Browse there offers the separate “Use plain browsing” transition.
It never deletes a Project, changes AI, starts observation, adds credentials, or restarts work.

## 5. Names

Keep the word Project. It names the durable thing shared by several spaces.
Use “Knowledge” for the searchable collection.
Explain it once: “The sources, notes, and decisions saved for this Project.”
Use “memory” in the promise, not as a switch or competing library name.
“Make this a Project…” remains the creation action.
“Open an existing Project…” handles work that already exists.
“Keep in Kitchen renovation” names the destination at capture.
“Turn on memory” conceals too many consequences.
“Remember this work” is warm copy but an imprecise command.
Do not rename a space automatically. Show any proposed name before creation.
The Project name can supply the first space’s suggested name.
Knowledge should lead the Project page. Re-entry information supports it.

## 6. Spaces and Projects

One space has at most one Project.
One Project may have several spaces, including spaces in different Profiles.
Merging them would make local browser identity part of portable work.
It would also make deleting a Profile threaten the shared Project.
Both violate the existing separation.
Sources: docs/decisions/ADR-0004-profile-project-view-run.md:14; docs/decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md:60; docs/decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md:127.

Example: Kitchen renovation has Quotes in Personal and Purchasing in Studio.
Both open the same saved Project records.
Signed-in websites, history, and extensions stay with their respective Profiles.
Each space may arrange tools differently.
Use “Kitchen renovation” as the Project heading and “Purchasing · Studio” as its space label.
Opening a second space names the destination Profile and creates or focuses that space’s window.
It never transfers cookies, live forms, or another Profile’s journal.

There is a concrete contract conflict.
ADR-0012 makes a live context’s Project association immutable.
The October 31 prototype says conversion happens in place.
Preserve the action’s wording, but create a new bound context and freshly open selected tabs.
Keep the original window available. Do not claim to preserve unsaved form state.
Undo returns there.
Seamless live conversion would require an explicit ADR amendment.
Sources: docs/decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md:83; .work/browser-redesign/one/core/API.md:339.

## 7. Turning memory off

Do not offer one switch with three meanings.
“Hide Files here” changes this space’s presentation and keeps its records.
“Use plain browsing” leaves this Project by opening an unbound space in the same Profile.
“Archive Project” retires work. “Delete Project” is a separate destructive action.
Knowledge remains available while the Project remains open.
Its folder does not disappear because a tool is hidden.

Before leaving, name the saved Project and other spaces that still use it.
End access granted through the departing space.
Identify Project schedules that will continue elsewhere.
Offer their management separately. Leaving one space must not silently change another.
Undo returns to the former space and arrangement.
It does not restart stopped Runs or recreate expired grants.
Deletion needs a preview of affected records and a stated recovery period.
Do not promise that Undo retracts information already sent to a provider.
Workshop provides a useful distinction: disabling writes preserves task records.
Source: docs/features/workshop/README.md:91.

## 8. AI

Keep Answers and Agent Runs separate from presets and Project creation.
The Profile is the upper limit. A Project can restrict each feature further.
Any space restriction may narrow access, never widen it.
Show the effective value and its source in Settings.
Example: “Answers off · Disabled in Studio.”
Unavailable or unreadable policy means no AI.
The Runtime enforces this even when a request bypasses the browser.
Sources: docs/features/browser-shape/README.md:110; docs/features/browser-shape/README.md:114.

Answers can support page chat in a plain space.
Agent Runs permits relevant agent features. It grants no particular action.
Run grants still name sources, targets, capabilities, and allowed egress.
Project membership does not make every saved item automatic model context.
Opening a page or tool starts no model.
When AI is off, remove its controls and stop its work before the next request.
Keep saved outputs accessible as ordinary records.
AI settings remain in Settings. Do not put AI teasers into Tools.
Do not adopt the rejected amendment’s off-state discovery exception without a separate decision.
Safety indicators remain until access has actually ended.
Sources: docs/architecture/07-browser-first-platform.md:282; docs/decisions/ADR-0034-browser-shape.md:207.

## 9. Founder scenarios and the screens

**Browser with AI.**

1. First run opens a working browser with no Project.
2. The person separately enables Answers in the first-run offer or Settings.
3. They ask about a page. The selected context is visible.
4. Page chat remains temporary unless they explicitly keep it.
5. Provider use asks for consent. Temporary chats cannot reuse Project consent.

No preset starts observation. The temporary page-chat contract supports this path.
Source: docs/decisions/ADR-0024-note-provisional-page-threads.md:26.

**Browser with AI, then Projects months later.**

1. Open Tools and choose “Make this a Project…”.
2. Name the goal and review the tabs to open in its new space.
3. Optionally choose Research. Existing AI choices remain unchanged.
4. Capture selected sources or explicitly keep the current page chat.
5. Return through the Project name and search Knowledge.

Unkept old chats and past browsing do not appear retrospectively.
Inside a Project, first-send promotion must visibly name the Project and pending capture.
Source: docs/decisions/ADR-0024-note-provisional-page-threads.md:49.

**A heavy research Profile.**

1. Create a Profile for the required accounts.
2. Optionally choose Research as the starting arrangement for new spaces.
3. Set Answers separately. Leave Agent Runs off unless needed.
4. Create one Project for each goal.
5. Add spaces to the same Project when the goal stays the same.
6. Capture sources, search Knowledge, and invoke Sweep over selected sources.
7. Enable Steward separately if wanted. Approve its actual scope.

The Profile can contain many goals without becoming one shared AI memory.

**Screen changes in the preferred model.**

- Frame and space label: retain the Project destination, Profile name, and safety indicators. Avoid preset badges and automatic tool pins.
- Tools: open from the space label. Put creation or the named Project destination first. Keep tool order stable. Show “This space” and the arrangement’s origin.
- New space: default to browsing. Offer existing Project or new Project as explicit alternatives. Presets stay optional.
- Create Profile: ask about identity. Offer a default tool arrangement later in the same screen. Keep AI separate.
- First run: remove the global Project choice. Keep the browser usable and AI optional.
- Settings: separate space tools, defaults for new spaces, Project restrictions, AI, and observation. Never hide export or recovery behind a preset.
- ⌘K: find “save”, “remember”, “research”, “make a project”, and “plain browsing”. Resolve each to a named action with a visible destination.
- Home: stay a browser start page in plain spaces. Offer the explicit save inbox without implying automatic memory.
- Project page: lead with Knowledge search, saved sources, and reviewed decisions. Put tools and recent work after them.

Measure every alternative with the same tasks and content before choosing.
Include saving, finding a source, enabling a tool, leaving a Project, and adding a second Profile.
Use calm and fully equipped states across all four frames.
Test at 1440 and 960 pixels. Include the older-reader Cold find at 1024.
The frame’s green budget is 12. Its red boundary is above 20.
The whole resting window must remain within the familiar reference plus five.
Primary Reach needs 80; other moments need 60.
A missing or failed Cold find caps Reach at 59.
Keep the special AI-enablement measurement separate.
Never remove a consent fact to improve a score.
Sources: docs/product/16-heft-and-reach.md:59; docs/product/16-heft-and-reach.md:144; docs/product/16-heft-and-reach.md:185; docs/product/16-heft-and-reach.md:202.
After prototypes exist, run measure.cjs, reach.cjs, gone.cjs, and verify.cjs.
Record independent felt scores and Cold finds through scripts/ux/ledger.cjs.
This review changes no interface and claims no measured result.

## What would change my mind

I would favour Memory if people correctly predict capture, sharing, and off behaviour without coaching.
They must also understand one memory shared by spaces in different Profiles.
I would favour universal Projects if sustained use shows little folder clutter and no mistaken retention.
I would drop presets if people repeatedly edit them before doing useful work.
I would favour the unchanged place model if it matches discovery without the extra setup choice.
Test these with real tasks on day 1, after two weeks, and after sustained use.
Correct scope predictions matter more than liking a name.