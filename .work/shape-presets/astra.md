Use per-tool switches with three named starting presets.  
Offer **Browse**, **Research**, and **Build software**.  
Retire **Minimal / Standard** as user-facing levels.  
Keep AI permission separate, under **Answers** and **Acts**.  
Reveal enabled tools through context and local learning, within fixed space budgets.

This is a proposal. References describe the current docs. Most Browser surfaces remain specifications: the extension has implemented capture and Working Sets, while the Dunton Browser core has not been implemented. “On screen” below therefore means the documented interface, unless stated otherwise. `docs/STATUS.md:173`, `docs/STATUS.md:193`

**The inventory covers both tools and the controls that must remain available.**

- Ordinary browsing — navigation controls, tabs, permission prompts, download progress, and error recovery. `docs/sitemap/browser/04-ordinary-browsing-quality.md:22`
- Profiles and spaces — the current identity and work location, with switching and management controls. `docs/DUNTON.md:99`, `docs/sitemap/browser/02-browser-chrome-anatomy.md:49`
- Browser Shape — interface choices and the two AI masters, with feature switches underneath. `docs/sitemap/browser/08-browser-shape.md:22`
- Frame and layout — Sidebar only, Vertical tabs, Tab strip, or One row; split views add panes with their own origins. `docs/sitemap/browser/00-first-run-and-import.md:50`, `docs/sitemap/browser/15-splits-and-layout.md:25`
- Settings and command palette — searchable controls, local Knowledge results, proposed changes, and scoped model actions. `docs/product/16-heft-and-reach.md:135`, `docs/sitemap/browser/07-knowledge-aware-command-box.md:38`
- Projects and Home — Project names, objectives, resource counts, Working Sets, and recent work. `docs/sitemap/browser/03-new-tab-project-home.md:43`
- Capture and continuity — explicit capture, Project binding, re-entry, and chosen Working Set restoration. `docs/features/project-continuity-loop/README.md:20`
- Project Knowledge — search, filters, sources, selected items, and review status. `docs/sitemap/browser/16-project-knowledge.md:39`
- Workbench — a deliberately opened Project workspace with context, attention, Knowledge, and permitted actions. `docs/sitemap/browser/17-project-workbench-copilot.md:33`
- Extension HUD — a temporary, summoned workspace centred on the active Project Thread. `docs/features/extension-hud/README.md:20`
- Project Threads — conversations, selected context, answers, confirmations, and inline Run Grants. `docs/features/project-threads/README.md:21`
- Reading Lenses — transformed public pages with source links and a return to the original. `docs/features/site-lens-foundation/README.md:20`
- Wikipedia Reading Lens — article reading and links back to source sections and citations. `docs/features/wikipedia-reading-lens/README.md:20`
- Hacker News Discussion Lens — readable comment hierarchy, branch controls, and original-comment links. `docs/features/hacker-news-discussion-lens/README.md:20`
- Lens AI — article questions, generated timelines, and summaries; its switch leaves ordinary Lens reading available. `docs/features/browser-shape/README.md:43`
- Glance — an inline preview or temporary window, with dismiss, promote, and compare actions. `docs/features/glance/README.md:29`
- Bookmarks and Profile Library — familiar bookmark saving, Collections, notes, reading state, and explained search. `docs/features/profile-bookmark-library/README.md:22`
- Library assistance — suggested notes, semantic recall, and duplicate candidates behind a separate indexing choice. `docs/features/profile-bookmark-library/README.md:99`
- Bangs — direct-search aliases, a My Bangs shelf, and a destination disclosure before navigation. `docs/features/dunton-bangs/README.md:26`, `docs/features/dunton-bangs/README.md:33`
- Platform navigation adapters — disclosed URL transformations and a safe fallback. `docs/features/platform-navigation-adapters/README.md:19`
- Attention Controls — person-created navigation rules, Quiet Mode, remaining-time indicators, and explained hold pages. `docs/features/attention-controls/README.md:19`, `docs/decisions/ADR-0030-attention-controls-and-quiet-browsing.md:81`
- Personas and Casts — account selectors, persistent identity badges, and comparisons in split panes. `docs/features/profile-local-personas/README.md:132`
- Private and Guest browsing — separate temporary browsing windows and a device-handoff action. `docs/features/ephemeral-browsing/README.md:22`
- Guest-first previews — a restricted Guest window with a preview bar and explicit promotion into a named space. `docs/features/guest-first-link-preview/README.md:32`
- History — Profile-scoped entries, search, time grouping, and recorded Project or space attribution. `docs/sitemap/browser/60-project-aware-history.md:30`
- Downloads — file details, progress, origin, Profile, and Run attribution where applicable. `docs/sitemap/browser/61-project-aware-downloads.md:27`
- Extensions and media — an extensions tray and mini-player in the documented browser utilities. `docs/sitemap/browser/02-browser-chrome-anatomy.md:48`
- Files and Open Project Vault — file lists, search, previews, comparisons, editor routes, and recovery states. `docs/sitemap/browser/26-open-project-vault.md:49`
- Code Environments and Coding Runs — a named code target, frozen revision, requested capabilities, outputs, and review. `docs/features/code-environments/README.md:19`
- Development Sessions — a development strip with error counts, warning counts, failed requests, and reload state; deeper inspection opens DevTools. `docs/decisions/ADR-0029-development-sessions-and-feature-verification-runs.md:81`
- Feature Verification Runs — frozen acceptance criteria and replayable evidence for a classified development origin. `docs/features/development-sessions/README.md:19`
- Workshop — a Project-local tracker with task creation, completion, and disable controls. `docs/features/workshop/README.md:24`
- Forgehouse Crafts — a future reusable tool catalogue with separate installation into each Project. `docs/features/workshop/README.md:35`, `docs/STATUS.md:180`
- Sweep — cited research outputs from explicitly selected captured Resources. `docs/features/sweep-wedge/README.md:20`
- Run workspace and review — selected context, executor, budget, access, progress, citations, proposed changes, and receipts. `docs/sitemap/browser/17d-native-run-workspace-and-review.md:45`
- Steward — proposed cleanup, memories, routing, and next actions, plus bounded Worker Runs. `docs/DUNTON.md:169`
- Browser agent Runs — background browser work with steering, queuing, stopping, and receipts. `docs/features/browser-agent-runs/README.md:19`
- Scheduled Runs — visible, pausable schedules and results returned to re-entry for review. `docs/features/scheduled-runs/README.md:26`
- Outside agents — terminal and coding-agent access to bounded Runs with receipts. `docs/features/agent-control-surface/README.md:19`
- Provider conversations and bindings — native conversation tabs and explicit provider-to-Project mappings. `docs/features/provider-conversations/README.md:19`, `docs/sitemap/browser/19-provider-project-binding.md:25`
- Project Shares and Outposts — selected sharing, alternative work, and reviewed changes brought home. `docs/features/project-composition/README.md:19`
- Team and Organization Knowledge — scoped results with ownership, version, provenance, and publication review. `docs/sitemap/browser/18-scoped-knowledge-domains.md:25`
- Export and destinations — selected scope, destination, fidelity, approvals, receipts, conflicts, and recovery. `docs/sitemap/browser/25-project-export-and-sync-destinations.md:32`
- Project health and activity — Runtime availability, operation facts, policy outcomes, and exact recovery actions. `docs/sitemap/browser/17e-project-health-activity-and-recovery.md:24`
- Desktop companion — installation, pairing, updates, diagnosis, and removal of the local Runtime. `docs/features/desktop-companion/README.md:19`
- Identity and safety — Profile and Project identity, browser security, active access, remembered consent, and lease information. These are protected controls. `docs/decisions/ADR-0034-browser-shape.md:79`, `docs/sitemap/browser/02-browser-chrome-anatomy.md:48`

**Presets should set up tools, not rank people or grant authority.**

Levels lose because different work needs different tools. A researcher can want Lenses and Sweep without development tools. A developer can want Personas and development sessions without research tools. Neither person is meaningfully “above” the other.

Switches alone lose at Profile creation. Someone should not have to understand this inventory before browsing. Presets alone lose when a researcher wants everything in Research except Glance.

Use presets as editable starting sets. Each optional tool group gets a plain switch. Do not create switches for every button inside a tool.

Retire Minimal / Standard. “Standard” currently means the full browser interface, minus disabled AI. That makes a heavier screen sound like the normal destination. `docs/sitemap/browser/08-browser-shape.md:35`

Keep Browse, Assist, and Workbench as temporary presentations. They already describe how work opens and closes, rather than permanent capability levels. `docs/DUNTON.md:55`

Separate three kinds of choice:

- **Show this tool:** controls optional interface entry points and contextual appearances.
- **Allow this AI feature:** controls whether the feature may exist and run.
- **Approve this action:** grants the particular access or execution being requested.

The existing ADR already separates interface presentation from AI authority and says enabling AI grants nothing by itself. Preserve that distinction. `docs/decisions/ADR-0034-browser-shape.md:34`, `docs/decisions/ADR-0034-browser-shape.md:74`

**Start with three presets.**

Ordinary browsing, identity, security, Settings, the palette, native bookmarks, history, and downloads remain available in all three. So do access to existing Projects, recovery, and export.

The following table covers optional tool presentation. “On” means available for deliberate use and contextual reveal. It does not mean open, running, connected, or authorised.

| Optional tool group | Browse | Research | Build software |
| --- | --- | --- | --- |
| Project work: capture, re-entry, Working Sets, Knowledge | Behind the Project entry | On | On |
| Reading Lenses | Off | On | Off |
| Glance | Off | On | Off |
| Library extras: Collections, notes, reading state | Off | On | Off |
| Bangs | Off | On | On |
| Code Environments | Off | Off | On |
| Development Sessions | Off | Off | On |
| Workshop | Off | Off | On |
| Personas and Casts | Off | Off | On |
| Shares and Outposts | Off | Off | Off |
| Team and Organization Knowledge | Off | Off | Off |
| External connections and destinations | Off | Off | Off |

The last three groups remain available to enable individually. Their management and recovery controls remain reachable when an existing connection or obligation needs attention.

Attention rules, Private browsing, Guest browsing, and safety routing are separate browser choices. A preset must not silently start Quiet Mode, remove an attention rule, change identity, or alter link routing.

- **Browse:** At rest, show the chosen browser frame, identity, required safety information, and the single Project entry. Optional tools appear only after the person enables them.
- **Research:** At rest, show the same calm frame. Reveal reading controls on supported pages, capture in the active Project, and research actions beside selected captured sources. Open libraries and panels only when requested.
- **Build software:** At rest, show the same calm frame. Reveal development controls on recognised development origins, code targets inside Project work, and account selectors when account choice matters.

Every new Profile starts with AI off. Picking a preset later preserves its existing AI choices. Show those choices beside the preset: “Research · Answers off · Acts off.”

A person can explicitly enable Answers or Acts within the same Shape controls. Research must never imply permission to send sources to a model. This replaces the current “Projects and AI” starting shape, which enables all four Answers features. `docs/decisions/ADR-0034-browser-shape.md:90`

Cap the initial picker at three presets. A fourth needs evidence that many people repeatedly make the same substantial changes. Avoid an “Everything” preset. The all-on combination belongs in testing.

**Context should reveal an action, not perform it.**

Each tool needs a documented trigger. Use facts already available through the tool’s existing authority.

- A supported public article exposes “Read with Dunton.” Matching a known site is not permission to inspect every page or call a model.
- An active Project makes capture and Project work relevant. Entering that Project makes re-entry relevant.
- Selecting captured Resources exposes Sweep when its AI switch permits it. Selection does not start the Run.
- Opening a Thread exposes its conversation controls. A provider website does not automatically become a bound conversation.
- A browser-confirmed development origin exposes development controls. A page cannot declare itself trusted. The current contract limits automatic activation to confirmed loopback origins. `docs/DUNTON.md:119`
- Typing a bang exposes its destination disclosure. Selecting a Persona exposes the applicable identity.
- A pending review, active lease, failure, or running operation exposes the required status and control. These are consequences to manage, not promotional suggestions.

Keep context detection local. Do not add browsing-history analysis, remote classification, background page scraping, or new extension permissions to make reveal smarter.

Reveal at stable boundaries: navigation completion, a deliberate selection, opening a menu, or entering a Project. Do not open panels automatically or take keyboard focus.

**Learned promotion should remember tool use, not infer the person’s work.**

Use this initial rule:

- Count only deliberate human invocations of an enabled tool.
- Make a tool eligible after five invocations across at least three days within the last 28 days.
- Store only tool identifiers and daily counts within that Profile.
- Record no URLs, page titles, content, queries, Project names, or navigation history.
- Exclude Private, Guest, and locked-Profile activity.
- Send nothing to a model, telemetry service, another Profile, or the portable Project.
- Show the reason beside its management control: “Shown here because you opened Glance six times on four days.”
- Offer **Keep here**, **Remove shortcut**, and **Forget learned choices**.
- Removing a learned shortcut prevents its automatic return until the person allows it again.
- Turning learning off deletes the counters. Turning a tool off removes its learned shortcut.

These thresholds are a testable starting point, not an established finding.

Put at most two learned shortcuts in fixed positions inside a deliberately opened tool menu. Keep every enabled tool’s normal location stable. Promotion adds a duplicate route; it never removes the original route.

Refresh candidates at most once daily. Apply changes only when the menu next opens. Never reorder an open menu or replace a control under pointer or keyboard focus. Explicitly kept shortcuts take priority.

A tool can be frequent without being relevant to the current page. Its shortcut may open the tool, but must not suggest that the page is supported.

**Promotion must spend an existing space budget.**

The two shortcut positions swap occupants; they never grow into a third row. Contextual actions use a fixed action position or the tool’s existing menu. Multiple matches go behind one menu.

Learning adds nothing to the resting frame. It cannot displace identity, consent, access, or security information.

The current green targets are 12 for the resting frame, 20 for overlays, 22 for side panels, and 32 for a window with a task surface. The whole resting window also has the familiar-browser reference plus five limit. Keep those limits. `docs/product/16-heft-and-reach.md:59`, `docs/product/16-heft-and-reach.md:69`

The current test setups are Minimal with AI off, and Standard with Answers and Agent Runs on. Replace the level names without weakening coverage. Add the all-tools-on combination, maximum learned shortcuts, and competing context triggers. `docs/product/16-heft-and-reach.md:79`

A new shortcut must fit both measured and felt Heft. A required safety fact stays even when it costs points. `docs/product/16-heft-and-reach.md:84`, `docs/product/16-heft-and-reach.md:116`

**Discovery starts where the person enabled the tool.**

After enablement, the same settings row explains where the tool appears. It may offer a deliberate **Open** action. The normal command becomes searchable immediately.

At the next matching context, show the ordinary action in its stable location. Do not add a welcome panel, “new” badge, pulsing icon, repeated toast, or “try this” prompt.

An enabled tool remains reachable through its stable menu and the palette even before a contextual trigger occurs.

Disabled AI appears only inside Shape settings. A palette search can open Shape settings, but must not produce a disabled AI command or upsell. That follows the current off-state promise. `docs/decisions/ADR-0034-browser-shape.md:59`

Resolve the contradictory “needs … on” card in Heft and Reach. It names a disabled feature outside Shape settings, despite the ADR’s stronger rule. `docs/product/16-heft-and-reach.md:191`

**Scope should remain visible at the point of change.**

Offer Shape during creation of every Profile. Use Browse with AI off when the person skips it. Do not repeat the offer.

One click on the space label opens native Shape controls. Show the Profile name, any Project override, and the effective values before a change. Settings and ⌘K reach those same controls.

Treat this popover as Dunton’s own settings UI. Explicitly amend the older restriction to accommodate the founder’s three agreed entry points. Web content, agents, and external clients still cannot enable AI. `docs/decisions/ADR-0034-browser-shape.md:70`

Profile interface values are defaults. A Project may inherit, show, or hide each optional interface group. Choosing a Project preset writes interface overrides for that Project. It does not change the Profile’s permissions.

AI remains the intersection of the Profile master, Profile feature switch, and the Project’s inherited or stricter values. A Project never enables what the Profile forbids. `docs/decisions/ADR-0034-browser-shape.md:48`

Project interface overrides cannot change Profile-owned rules, indexing consent, identities, or connections. Attention rules are explicitly Profile-wide today. `docs/decisions/ADR-0030-attention-controls-and-quiet-browsing.md:120`

Changing an interface switch makes that scope custom. Display **Research · changed**, with **See changes** and **Reset to Research**. Frame choices and AI permissions remain separately named. Learned shortcuts do not make a preset custom.

Apply a preset as one reversible settings change. Undo restores the exact previous switches and overrides. It must not restart stopped Runs or repeat external actions.

Store the chosen preset version. Updating a preset never silently changes existing Profiles. New AI features still arrive off. `docs/decisions/ADR-0034-browser-shape.md:77`

**The main risks are mistaken permission, missing tools, and moving controls.**

- **Research sounds like AI permission.** Test whether people can correctly predict model use before confirming the preset. Any surprise model execution is a failure.
- **Browse sounds like deleting Projects.** Test switching an established Profile to Browse and back. Existing work must remain intact and findable.
- **“Off” means different things.** Label presentation switches “Show…” and AI switches “Allow…”. Never describe a hidden interface as disabled execution.
- **Learning creates a moving target.** Any control moving during interaction is a defect. Frequent manual removal is evidence that the threshold or placement is wrong.
- **Contextual tools become undiscoverable.** Test finding Lens reading, capture, Shape, and Run stopping without naming their controls.
- **Project scope is mistaken for Profile scope.** A correct click with the wrong expectation must fail the test, as the current Cold-find contract requires. `docs/product/16-heft-and-reach.md:168`
- **Presets are poor fits.** If most researchers immediately enable the same omitted tool, revise Research. If Browse and Research produce no meaningful difference in use, merge them.
- **Calmness hides cost elsewhere.** Reject a design that meets resting Heft by making ordinary tool access repeatedly miss Reach targets.

Use the existing primary Reach target of 80, other-moment target of 60, and eight-Tab-stop limit. Do not claim success before independent Cold finds and felt scores exist. `docs/product/16-heft-and-reach.md:140`

Keep the failure rules separate. Missing AI settings mean AI stays off. Failed Attention Controls allow navigation and report the failure. Neither result justifies guessing what the person intended. `docs/decisions/ADR-0034-browser-shape.md:63`, `docs/decisions/ADR-0030-attention-controls-and-quiet-browsing.md:64`

**Proposed soul wording follows the existing Claim / Why / Falsified / For Dunton format.** `docs/soul/01-future-of-the-desktop-web.md:169`

**W-09 — More capability need not mean more browser**

**Claim.** People will choose powerful browsers when that power does not demand constant attention. A browser can support deep work while leaving ordinary browsing simple.

**Why we believe it.** A person’s work changes within a day. The tools useful during research or development need not occupy the screen while that person reads a page. We believe control over what appears will matter more than the number of available tools.

**Falsified if.** People repeatedly fail to find enabled tools when they need them, or choose permanently visible controls because contextual reveal makes work slower. The belief also fails if experienced users find the adaptive browser more distracting than a stable, fuller interface.

**For Dunton.** Let each Profile start small and choose its tools. Reveal enabled tools when the work calls for them. Let local, explainable learning shorten familiar paths without moving controls during use. Identity, permission, and safety remain visible.

**Proposed addition to `docs/DUNTON.md`, beside browser-native simplicity:** `docs/DUNTON.md:381`

**Progressive discovery and enhancement.** Each Profile can keep Dunton stripped down or make more tools available through editable starting presets. Enabled tools appear when the page or the work needs them, while local, explainable learning may shorten paths to frequently used tools. More capability must fit the same screen budgets without moving controls during use. Disabled AI leaves no interface or execution behind. Identity, consent, active access, and safety remain visible.

**The ADR-0034 amendment should cover these changes.**

1. Replace Minimal / Standard with optional interface switches and the three editable presets.
2. Preserve Answers and Acts, their per-feature switches, and the Profile limit on Project AI.
3. Define “available”, “visible”, and “authorised” separately.
4. Specify the preset table, custom state, exact undo, and versioned preset application.
5. Extend Shape to every Profile creation, the space-label settings popover, Settings, and ⌘K.
6. Define each tool’s contextual trigger, stable entry point, and off state.
7. Specify local learning fields, retention, thresholds, explanation, reset, exclusions, and fixed shortcut positions.
8. Protect identity, safety, active-operation control, recovery, and access to existing work.
9. Preserve AI failure rules, stop behaviour, Run Grants, and per-Run permission modes.
10. Require a named AI switch before any later Library, coding, verification, or Craft feature runs a model. The current switch list has eight entries and requires new model features to register. `docs/features/browser-shape/README.md:42`, `docs/features/browser-shape/README.md:51`, `docs/features/browser-shape/README.md:56`
11. Map existing Minimal settings to Browse. Preserve Standard’s enabled tools as a custom starting set. Preserve all AI values.
12. Update the Browser Shape charter and sitemap 08; replace the first-run choices in sitemap 00; add Shape to sitemap 12, which currently asks only for a name and optional group. `docs/sitemap/browser/00-first-run-and-import.md:39`, `docs/sitemap/browser/12-create-profile.md:24`
13. Update Heft and Reach’s setups, disabled-feature handling, and feature count. Its current checker description refers to seven features. `docs/product/16-heft-and-reach.md:193`
14. Re-measure changed designs. Existing redesign picks demonstrate the previous design, not this proposal; they explicitly do not replace page contracts. `docs/sitemap/browser/_redesign-picks.md:12`

I could not save this draft: the launch instruction supplied no output filename, and this session permits only filesystem reads. No files were changed.