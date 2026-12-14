Couldn’t save `.work/shape-presets/place-astra.md`: the read-only sandbox rejected the write. No files changed. The complete review follows.

```markdown
Projects should follow the place.
A Profile should control how quietly tools appear, without hiding where work lives.
Keep page tools and Answers independent of Projects.
Make Project creation findable through ordinary clicks.
Treat “never allow Projects” as a separate restriction.
Prefer deliberate pins over automatic toolbar changes.
Confidence: high on these separations; medium on the exact quiet-control wording.

## 1. Mode or place?

The conflict is real. The prototype forbids a Projects setting and follows the current space. The amendment adds a Projects visibility switch. Sources: .work/browser-redesign/one/core/API.md:330; docs/decisions/ADR-0034-browser-shape.md:122.
“Place” must not mean that the space owns the Project. A Project can have several spaces. Its portable work survives them. Sources: docs/DUNTON.md:80; docs/DUNTON.md:99.

**Per-space place only.** Day 1 is a familiar browser. Week 2 adds one named place for work. Month 6 mixes ordinary browsing and several Projects. There is one everyday question: “Am I in a Project?” Hick favours that simplicity. Jakob favours leaving ordinary browsing alone.
The frame stays quiet. Discovery is the weakness. A right-click-only action trades low Heft for poor Reach.
Conversion needs a preview and Undo. The space label must retain the Profile. Shape and first run need no Projects switch. Opinion: strongest foundation. High confidence.

**Profile-wide visibility switch plus Project spaces.** Day 1 offers reassurance. Week 2 requires enabling Projects before creating one. Month 6 can hide an established body of work. There are two questions: “Are Projects shown?” and “Is this a Project?” A separate tool switch can add a third.
It reduces menu clutter, but the amendment already promises a quiet frame. Most complexity moves into Settings and recovery. This is Tesler’s problem.
Shape, first run, Create Profile and ⌘K need the switch. Turning it off must retain identity, active safety notices and a clear route back.
Undo restores visibility, but cannot undo already completed work. “Off” must not imply that background work stopped. Opinion: reject as the ordinary model. Medium-high confidence. It may suit people who want an explicit feature ban, discussed below.

**Place plus a Profile presentation choice.** Day 1 starts quiet. Week 2 exposes tools when requested. Month 6 keeps all Projects while making the whole Profile quieter. There are two distinct questions at different moments: “Where is my work?” and “How should tools appear?” The second belongs in Settings, not daily navigation.
“Keep tools in menus” could suppress optional contextual offers and temporarily hide shortcuts pinned on the toolbar. Commands remain in their usual menus.
It changes no Project membership, AI permission, routing or active work. Undo restores the presentation. Project and Profile names stay visible.
Shape gains one presentation control. The space-label menu offers it with “This Profile” stated beside it. Opinion: my preferred response to the founder’s Profile-level ask. Medium confidence. It must produce an observable difference without making tools hard to find.

**A default for future spaces.** Day 1 answers one creation question. Week 2 saves a repeated choice. Month 6 leaves existing spaces inconsistent by intention. Hick improves at creation. Tesler moves the burden into explaining “future spaces only.” Undo affects the default, not Projects already created.
Shape and Create Profile gain a default row. Current labels and Home do not change. This does not quiet today’s research window. Opinion: useful optional convenience, insufficient as the main answer. Medium confidence.

**Always create a Project, then hide it.** Day 1 looks simple. Week 2 produces unexplained saved work. Month 6 exposes invisible filing decisions. The visible question disappears, but the storage question survives. This undermines recognition and honest identity labels.
Heft can be excellent while trust is poor. Shape must explain hidden storage. Undo cannot safely discard work merely because its container was invisible. Opinion: reject. High confidence. General should remain genuinely outside Projects.

**A separate Profile kind or browser edition.** Day 1 gives a strong promise. Week 2 makes mixed work awkward. Month 6 makes a feature change look like migration. “Which browser or identity do I need?” replaces the simple place question. Familiar browser identity expectations work against this design.
First run and Create Profile gain categories. Settings needs conversion. Undo becomes harder if people create duplicate Profiles. Opinion: reject editions and permanent kinds. High confidence. Named setup templates remain worth considering in question 4.

**A temporary focus view.** Day 1 needs no decision. Week 2 hides optional controls for reading. Month 6 offers repeated relief inside any Project. It asks “Do I want fewer controls right now?” A familiar fullscreen-like action has good Reach and reversible recovery.
The frame may shrink, but the Profile name and active safety information must survive. It needs a window command, not a new Project mode. Opinion: useful companion, insufficient for a lasting Profile preference. Medium confidence.

All weight predictions here are hypotheses. I have not measured these alternatives.
The budgets are: frame green at 12, amber through 20; page 25/40; palette 20/30; dialog 22/32; side panel 22/35; band 20/30; task window 32/45.
The resting window must also stay within its matching familiar browser plus five. Required consent information stays even when it costs points. Source: docs/product/16-heft-and-reach.md:55.
Ordinary primary Reach moments need 80; others need 60. Keyboard paths allow eight Tab stops. A missing or failed Cold find caps the result at 59.
AI turn-on moments currently use a separate 55 target for wording and search routes. Do not quietly substitute the ordinary target. Sources: docs/product/16-heft-and-reach.md:144; docs/product/16-heft-and-reach.md:202.
Across the options, Fitts favours reachable targets. Spatial memory favours stable positions. Progressive disclosure must retain visible routes that support recognition.

## 2. Which tools follow the place?

The current preset couples Projects with Lens reading, Glance, Personas and Splits. These do not need the same storage boundary. Source: docs/features/browser-shape/README.md:46.

**Project tools only inside Project spaces.** Workshop, Knowledge, Vaults and Project Threads gain an obvious destination. The person asks “Which Project?” once. Menus stay smaller. The Project label explains why these tools are available.
Steward and Sweep also need their respective AI permission. Entering the place never starts either. Opinion: favour this for normal operation. High confidence. The Project menu and Home should expose tools when useful, without permanent empty panels.

**Project tools everywhere, with a destination picker.** Capture and “Open Project…” can work well this way. A person can start from a page without first remembering a navigation ritual. Recognition improves, but each write must name its destination.
Putting the whole Workshop or Knowledge search in every page menu adds choices and wrong-Project risk. A remembered invisible destination makes this worse. Opinion: favour a few explicit entrances, reject the whole tool collection everywhere. High confidence. ⌘K and the browser menu should open a named Project before acting.

**One master for all advanced tools.** This is easy to explain as “simple” versus “research.” It creates one early choice, then many exceptions. Wanting Splits should not require finding a Project switch.
Resting Heft need not improve. Settings becomes the repair shop. Undo must reverse a bundle without touching permissions or data. Opinion: reject. High confidence. Remove that coupling from Shape and its cards.

**Independent availability, quiet menus, optional individual hiding.** Lens reading, Glance, bangs, Splits and ordinary developer tools remain browser capabilities. They appear in stable page, tab, link or browser menus. A person invokes them. They do not open themselves.
Individual “Show…” choices can serve strong preferences, but should not become a mandatory setup checklist. Opinion: favour. Medium-high confidence. Shape keeps advanced detail collapsed. Each row names the normal entry point and has an exact Undo.
The no-AI reading path is already separate from capture, Project state and model use. Source: docs/features/site-lens-foundation/README.md:18.

Personas concern account identity, not just convenience. Hiding the picker must never conceal the active account.
Code Environments belong to a Project. Native developer tools and a Development Session concern a page. Do not treat all three as one developer switch.
The constitution already distinguishes Code Environments from Development Sessions. Source: docs/DUNTON.md:110.
The place model asks which task and, for Project work, which Project. A master switch adds a separate availability question.
Across these options, closing a tool restores focus. Hiding its entry never deletes its work or removes a safety notice.

Page Threads need special care. Today they are temporary and disappear after the session. Source: docs/decisions/ADR-0024-note-provisional-page-threads.md:26.
Temporary chat is simple but needs “Not saved after this session” beside the conversation. A Profile-local chat history would improve continuity but needs an explicit storage design.
A hidden Scratch Project would evade the choice and confuse identity. I reject it.
I would test explicit Profile-local history against temporary chat. Medium confidence. Neither should require making the whole browser a Project.

## 3. Is any preset still needed?

**Keep the two current presets.** They provide recognition at setup, but their names conceal choices about reading, splits and learning. Shape needs an “edited” state, a comparison and Reset. Later changes require remembering what the bundle contains.
The frame benefit is uncertain because both are meant to rest quietly. Undo must preserve all AI values and existing work. Opinion: reject the current bundles. High confidence. Their labels promise less than they change.
The amendment explicitly bundles those tools and stores a preset name and version. Source: docs/decisions/ADR-0034-browser-shape.md:135.

**Use a presentation preset only.** “Keep tools in menus” and “Offer tools in context” describe where actions appear. Both keep the same browser frame and the same available work. No feature is granted by choosing either.
This reduces setup choices without hiding complexity in permission settings. A preview should show the actual difference. Opinion: favour a small control over grand preset cards. Medium confidence. Shape owns it; first run can simply use the quiet default.

**Ask only about Answers.** This is one meaningful optional choice. Project creation happens later, where the work is. First run becomes shorter. Create Profile can show “Answers off · Change.” Shape remains available for detailed controls.
The limitation is that AI availability does not satisfy a wish to quiet non-AI tools. Undo must stop future model requests without promising to retract sent data. Opinion: favour for onboarding, combined with the later presentation control. High confidence.

**Ask nothing.** A usable browser appears immediately. Settings is the sole place to enable optional capabilities. Heft and Hick improve on day 1. Discovery suffers for somebody who installed Dunton specifically for AI. Opinion: acceptable when the person skips the offer, weaker as the only route. Medium confidence. Keep a searchable Settings route and a normal browser-menu entry.

**Offer task templates on demand.** “Set up a research Project” could arrange tools for one named Project. Recognition improves because the person already has a task. A preview and Undo contain the mistakes.
It belongs in Project creation or its menu, not in Profile identity. It must not enable AI, attach files or grant access silently. Opinion: promising later. Medium confidence. It could replace presets if repeated manual setup proves costly.

## 4. The Profile-level ask

A new-space default answers “What should I create next?” It does not answer “Make this Profile feel lighter now.”
That distinction matters more than preserving either ruling.

**“New spaces start as plain / a Project.”** Useful for frequent Project creation. It saves a click but can create unwanted Projects. A better version preselects the creation form. It still asks for the Project name and shows the Profile.
Keep General plain. The setting does not rewrite old spaces. Undo restores the default; created Projects have their own recovery. Opinion: optional, not first-run material. Medium confidence. Put it beside space creation and in Shape.

**A named research or simple template.** This offers a quick start with lower decision cost. If it changes several values, show the values first. After application, show actual settings rather than making people interpret “Research, edited.”
Create Profile must still create a separate empty identity. Copying a template must not copy accounts, Project bindings or AI approval. Opinion: reasonable convenience, low confidence until repeated setup is observed. It adds no frame elements.

**A permanent Profile kind.** The label is memorable, but people change tasks without changing identity. It adds a categorisation decision to sign-in. Month-six upgrades need a conversion flow and recovery. Opinion: reject. High confidence. Create Profile already exists to establish identity, not one Profile per Project. Source: docs/sitemap/browser/12-create-profile.md:13.

**No Profile control at all.** Pure place navigation gives the fewest settings and good everyday predictability. It makes a person repeat presentation choices across spaces when they wanted one broad change. Opinion: reject for this brief. Medium confidence. The founder’s request is legitimate even if a Projects master is the wrong control.

**My choice: one Profile presentation control.** Put “Keep tools in menus” directly in the space-label menu, with the Profile name. On means no optional contextual offers or toolbar pins. It leaves task commands in normal menus and ⌘K.
Off permits contextual offers in existing slots and restores the person’s pins. It enables no AI and starts no work.
The change covers existing and future windows of that Profile. A deliberate change may redraw them; unrequested adaptation may not.
Show a short preview. Preserve pins internally so Undo is exact. Never close a draft or hide an active Run’s stop control.
Shape and Settings expose the same value. First run defaults to on. Create Profile states the default without requiring an answer.
This is a second presentation question, not a second question about whether a Project exists. Confidence: medium.

## 5. Discovery without nagging

**Right-click and ⌘K only.** Zero added resting weight. Poor recognition for people who use neither. Undo can be excellent after discovery, but cannot rescue an undiscovered command. Opinion: reject as the sole entrance. High confidence. The prototype currently specifies those two routes. Source: .work/browser-redesign/one/core/API.md:339.

**A normal space-label click plus the browser menu.** Both expose “Make this a Project…” in a stable place. This adds a menu choice, not a resting toolbar button. Jakob and Fitts favour the familiar click and reachable label.
The preview names the space, Profile and included tabs. Cancel changes nothing. Undo reverses the new association. Opinion: favour as the durable route. High confidence. ⌘K and Settings search remain backstops.

**A short-lived line on Home.** “Keep work together in a Project” explains the benefit before asking for a concept. It adds Home words and one action, but no new frame control. Dismissal must persist. Opinion: worth testing, medium confidence. Do not stack it with the existing New View question.
The current New View line appears during the first three new tabs of the first session. That is a precedent, not proof that the same timing fits Projects. Source: docs/sitemap/browser/03-new-tab-project-home.md:18.
If tested, show the Project line once after the New View offer ends. Never show it under a Projects ban or while “Keep tools in menus” is on.

**A contextual offer after a deliberate save or tab-group action.** This connects the explanation to a need. It may reach people months later. It should not inspect page bodies or infer “research” from their history. Opinion: promising alternative to the Home line. Medium confidence. Use one optional action in the existing menu, not a toast or interrupted workflow.

**A permanent empty Project rail or repeated tips.** Recognition is strong, but the empty structure asks for attention every day. It increases Heft and makes ordinary browsing feel unfinished. Dismissal settings create another recovery task. Opinion: reject. High confidence. The space label should remain about the current place.

**No proactive offer, but searchable language.** Search “keep these tabs,” “save this work,” or “start a Project.” This helps recall through ordinary words, but cannot replace a visible pointer route. Opinion: essential supplement. High confidence. A failed find must count as a failed design, even if the command technically exists.
All discovery routes use the same creation preview and Undo. None may quietly create a Project or enable AI.
A Home invitation would deliberately amend the current ban on unsolicited tool prompts. Source: docs/decisions/ADR-0034-browser-shape.md:204.

## 6. A guarantee of “never”

**A visibility switch.** Easy to toggle and easy to undo. It removes clutter but gives no enforcement guarantee. It can hide the evidence of a Project without stopping access to it. A banking label would overpromise. Opinion: reject for “never.” High confidence. The current charter explicitly calls these presentation switches. Source: docs/features/browser-shape/README.md:28.

**A Profile restriction: “Do not allow Projects in this Profile.”** This asks one policy question in Settings. It blocks creating, attaching, opening, restoring and capturing into Projects through this Profile. Imports, links, shortcuts and other clients must respect it.
Browser Core must enforce the restriction. The Runtime must reject associated prohibited writes. Hiding controls cannot enforce it.
No Project prompts appear. A deliberate blocked request explains the restriction without showing private Project details.
Existing Projects remain stored. Before applying the restriction, show affected spaces and active work. Offer cancellation; do not detach or erase them silently.
Restoring permission makes places available again. It does not restart stopped Runs or navigation. Opinion: favour as an advanced option. Medium-high confidence. Shape can link to Profile restrictions rather than pretending this is appearance.

**A guardian- or administrator-controlled restriction.** A child must not be able to reverse it through the ordinary settings route. It needs real authority and authentication. The lock owner belongs on the settings row, not a decorative safety badge.
It adds management complexity, but avoids a false promise. Recovery belongs to the authorised adult or administrator. Opinion: support the need; do not claim that an ordinary preference implements it. High confidence.

**Use operating-system accounts or a separate browser instead.** This may provide the required wider boundary. It adds switching and migration costs. It offers poor in-product Reach, but clearer responsibility when the threat exceeds Dunton’s scope. Opinion: a valid alternative for stronger restrictions. Medium confidence. A Projects ban alone blocks neither AI websites nor other programs reading local files.
Keep the Profile name visible in every option. “Never” means until an authorised policy change, not an irreversible loss of work.

## 7. AI by place

**Only a Profile on/off choice.** One permission question is simple. It leaves ordinary pages eligible whenever Project AI is wanted. Settings and the approved Answers offer can explain it. Project-level off remains an additional restriction. Opinion: useful baseline, insufficient for “AI only in Projects.” High confidence.

**Separate AI Profiles.** Identity gives a strong visible boundary. It also requires changing cookies and sign-ins to change AI availability. That is a high Tesler cost for a work preference.
Create Profile gets more use, while ordinary navigation gets more friction. Undo cannot merge separate identities. Opinion: valid for people who already need isolation; reject as the required route. High confidence.

**A Profile rule: “Allow AI only in Project spaces.”** This adds one optional place question beside AI settings. The Profile first permits the feature. The request must then belong to a Project space. The Project and any stricter space setting must also allow it.
Check the request’s actual source and named Project. Never infer authority from whichever window happens to have focus.
A navigation between windows does not relocate a running task. Detaching its source or tightening policy must prevent further disallowed requests. Opinion: favour. High confidence on the boundary; medium on the wording.
The prototype already has a stricter per-space AI control. Preserve that extra restriction. Source: .work/browser-redesign/one/core/settings.js:71.

**Manual rules for each Project or site.** These support exceptions but require remembering coverage. They can leave accidental gaps as new places appear. Site identity is also a poor substitute for a Project’s purpose. Opinion: keep Project “inherit/off”; defer site exceptions unless there is evidence. Medium-high confidence.
All choices retain the Profile ceiling, stricter Project rules, no authority from enabling a feature, and refusal when policy cannot be read. Sources: docs/decisions/ADR-0034-browser-shape.md:55; docs/decisions/ADR-0034-browser-shape.md:70.
Outside eligible places, AI controls and learned AI pins disappear. Settings still explains the rule. No disabled AI button remains.
I would remove the amendment’s “needs this switch” card for AI links and ordinary tool searches. A direct search for AI settings can open Settings.
This preserves “off means gone” more clearly than a contextual invitation to turn AI on. It deliberately revises item 19. Source: docs/decisions/ADR-0034-browser-shape.md:207.
These AI policies need no extra resting frame controls. The location rule adds a second setup question; a Project exception adds a third only when needed.
Shape must explain the effective answer beside the control. Undo may restore permission, but cannot recover data already sent or resume a stopped Run automatically.
First run may offer Answers independently. Agent Runs stays an explicit Settings choice. Neither Project creation nor a presentation change alters either permission.

## 8. Learned pins

**Keep two automatic slots.** Familiar tools become faster to reach after repeated use. The slot count bounds toolbar weight. It does not bound surprise about which tool occupies each slot.
The current rule waits for a new window and uses five days out of fourteen. Two open windows can consequently teach different positions. Source: docs/decisions/ADR-0034-browser-shape.md:192. Opinion: plausible opt-in experiment, not a research default. Medium confidence. Unpin and Undo need stable menu routes.

**Two deliberate pins.** The person selects a shortcut when they need it. Fitts improves through repetition without a guessing rule. Show “Pin to toolbar” in the tool’s normal menu. Unpin restores the plain frame. Shape lists the pins. Opinion: preferred. Medium-high confidence. Two is a budget to test, not a cognitive law.

**Suggest pins only while customising.** Recognition improves without changing the resting frame. It requires opening customisation, so it cannot teach an undiscovered tool by itself. Opinion: a reasonable later compromise. Medium confidence. Accepting a suggestion must be explicit and reversible.

**No pins, or unlimited pins.** No pins gives the calmest stable frame but taxes frequent pointer use. Unlimited pins suits experts but can exceed the frame budget. Opinion: default to no pins, permit a small deliberate set. Medium confidence. Do not make hidden features compensate for a cluttered toolbar.

Manual pins ask “Which shortcut do I want?” Learning also asks “Why did this appear?” That extra explanation belongs in the pin menu.
Under every pin design, Project tools appear only in an eligible place. An ineligible slot never turns into a different command automatically.
Keep remaining targets stable. AI-off removes an AI pin immediately, even in an existing window.
The safety promise outranks the promise that automatic pin changes wait for a new window.
Never hide the Profile label, consent indicators or stop controls to make room. Measure both empty and occupied slots.

## 9. The founder’s two scenarios

**Browser with AI.**
1. First launch shows General and the Profile name. The browser already works. Tools stay in menus.
2. The person chooses the optional “Answers — AI replies when you ask.” Agent Runs remains off. No Project is created.
3. On a page, they choose “Ask this page” from its normal menu or ⌘K. The conversation opens only on request.
4. Before sending, the source and local or provider destination are clear. Opening the panel reads no page body. Sending follows the required consent path.
5. The page chat says it is temporary. Closing the browser will not preserve it under today’s contract.
6. The person can keep menus only, or choose contextual presentation and pin this command deliberately. The Profile and active safety indicators remain visible.
The ephemeral history limitation is material. A “browser with AI” promise may need explicit Profile-local chat history before it feels complete.

**Browser with AI, then Projects and AI months later.**
1. The existing Profile, accounts, bookmarks and AI preferences remain. There is no edition upgrade.
2. The person opens the space-label menu and chooses “Make this a Project…”. No earlier tutorial must be remembered.
3. The preview names the new Project, current Profile and chosen tabs. It distinguishes opening references from capturing page contents.
4. For an ordinary named space, the association can happen in place. Existing pages keep their identity. Unrelated tabs need not become saved Resources.
5. General needs an explicit exception: it is the safe destination for unruled external links. Prefer creating a separate Project space from selected links, keeping the General window intact.
6. That preview says pages will reopen in a new window under the same Profile. It must not silently move live forms or retarget the current window.
7. The new place shows its Project name and quiet Project menu. Home offers a useful next action. It does not open Workshop, Vaults and Knowledge panels together.
8. Answers stays as chosen. A stricter Project can turn it off. Capture, provider consent and Run Grants remain separate actions.
9. A still-open page chat can be explicitly kept in the Project. Conversations lost in earlier sessions cannot be recovered.
10. Undo reverses the new association. A Project with subsequent saved work stays stored. Returning to General leaves it available for re-entry.
The General exception is a deliberate departure from unconditional in-place conversion. Sources: docs/product/09-browser-contexts-and-routing.md:89; docs/product/09-browser-contexts-and-routing.md:104.
The prototype’s conversion creates zero captured sources and its Undo removes the fixture Project. A real recovery contract must protect subsequent writes. Source: .work/browser-redesign/one/core/frame.js:405.

The concrete design changes would be:
- **Frame and space label:** keep Project presence as the test. Add an ordinary-click creation route and the scoped quiet control. Preserve Profile identity in all four frames.
- **Shape, sitemap 08:** replace the two bundles and Projects visibility master with presentation, page-tool detail and independent AI settings. Link to Profile restrictions. Show the effective scope beside every control.
- **First run, sitemap 00:** retain working browsing and Frame choice. Offer Answers alone. Project creation remains optional. Do not ask the person to classify their future work.
- **Create Profile, sitemap 12:** retain name and empty identity. Show quiet presentation and Answers off as defaults. Put restrictions behind an explicit settings route.
- **Home, sitemap 03:** plain Home outside Projects; useful Project re-entry inside them. Test one bounded discovery line without stacking it with New View.
- **⌘K and Settings:** find actions by ordinary needs. “Make this a Project” previews creation; “less clutter” finds presentation; “AI settings” finds permission. A tool search never changes permission.
- **Prototype contract and settings:** retain core/API.md §5c’s place test. Extend §8’s scoped values and exact Undo. Update core/settings.js for presentation and the AI location rule.
- **Prototype files:** change core/frame.js for the click route, policy-aware menus and safe conversion. Revise views/arrival/00-first-run.g.js, views/arrival/08-shape.g.js, views/identity/12-create-profile.g.js and the ports/03-home.* variants.
- **AI entry control:** .work/browser-redesign/one/core/dunton.js:12 currently admits only first run and Shape outside Settings. Any approved Create Profile offer needs a deliberate contract change, not an improvised bypass.
- **Checks:** revise the affected .paths.js files and run measure.cjs, reach.cjs, gone.cjs and verify.cjs after implementation. Include all frames, both widths, plain and Project places, mixed AI rules, restrictions and pins.
Record felt results and Cold finds through scripts/ux/ledger.cjs. Test “make this quieter” as well as “keep this work.” No brainstorm option earns a measured pass.
Keep the product’s typography, themes and safety styling. This proposal changes navigation and disclosure, not the marketing identity.

## What would change my mind

- People find and explain a Projects master more reliably than place-based creation, including hidden existing Projects.
- New users cannot discover Projects through ordinary menus and one bounded offer without help.
- “Keep tools in menus” produces no useful difference, or people mistake it for stopping AI or background work.
- Research users repeatedly need the same setup, and a previewed template reduces mistakes without changing permissions.
- Deliberate pins fail frequent pointer tasks, while learned pins measurably improve Reach without unwanted changes.
- The heaviest place-based design breaks the resting reference-plus-five limit or primary Reach targets.
- People expect durable ordinary chats strongly enough that temporary page Threads make the AI-only offer feel misleading.
- The real browser cannot preserve General routing and window identity during Project creation with a comprehensible preview.
```