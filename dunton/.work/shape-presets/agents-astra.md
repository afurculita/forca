I recommend **Knowledge, Instructions, Skills, Connections and Runs**. Reveal each where it is used.

1. **First choice — high confidence:** Knowledge leads the space’s Project page. Threads handle questions. Skills and Connections appear when useful. Runs show work and results. A first page question needs no Project setup.
2. **Second — medium confidence:** Let people save successful Run setups and later schedule them. Introduce this through “Make this repeatable”.
3. **Third — low confidence for first delivery:** An Agents roster. It earns its place when people regularly choose between different programs or continuing responsibilities.

Four equal management panels create work before the first useful answer. Putting everything inside the composer makes reusable things hard to find.

The names should describe these differences:

| Part | One-line meaning | Names and collisions |
|---|---|---|
| **Knowledge** | What you kept about this work. | **Collision:** Memory already means a reviewed statement. Use “project memory” in explanatory sentences. |
| **Instructions** | The standing directions you want followed. | Edit the Project’s `DUNTON.md` through a plain editor. Separate directions from evidence. |
| **Skills** | A reusable procedure you choose for a task. | Keep Skills. Recipes is approachable but less suitable for Banking. **Collision:** Routines suggests schedules. Playbooks suggests standing instructions. How-tos suggests documentation. |
| **Connections** | The accounts and apps you have made available. | Already the prescribed settings name. Connectors can describe integration adapters in documentation. **Collision:** Accounts overlaps Sign-ins; Sources overlaps Knowledge evidence. |
| **Runs** | Particular jobs with limits, a stopping point and results. | Keep Runs for execution. **Collision:** it cannot also name a reusable agent definition. |

The glossary says a Skill “requests authority when it runs”; it grants none. Knowledge includes proposals, but these must remain visibly separate from accepted statements. Connections already has an explicit settings contract. [GLOSSARY.md:659](/Users/afurculita/Developer/dunton/docs/GLOSSARY.md:659), [683](/Users/afurculita/Developer/dunton/docs/GLOSSARY.md:683), [780](/Users/afurculita/Developer/dunton/docs/GLOSSARY.md:780), [context layers:38](/Users/afurculita/Developer/dunton/docs/architecture/10-context-and-capability-layers.md:38).

For agent names:

| Candidate | Judgment |
|---|---|
| **Agents** | Useful in the existing **Outside agents** setting. Too broad for every saved task. |
| **Helpers / Assistants** | Approachable, but blur answering and consequential work. |
| **Crew** | Suggests several collaborators even when one program works. |
| **Workers** | **Collision:** already means the executor of one bounded Run. |
| **Roles** | **Collision:** suggests permissions or Sign-in labels. |
| **Named characters** | Obscure the actual program doing the work. |
| **Hand this off** | Useful action wording, with Runs as its destination. |

None of these candidates is banned. **Steward, Persona and Cast are banned on screen.** Persona already means Sign-in. [vocabulary.json:13](/Users/afurculita/Developer/dunton/.work/browser-redesign/kit/vocabulary.json:13), [GLOSSARY.md:490](/Users/afurculita/Developer/dunton/docs/GLOSSARY.md:490), [797](/Users/afurculita/Developer/dunton/docs/GLOSSARY.md:797), [807](/Users/afurculita/Developer/dunton/docs/GLOSSARY.md:807).

Four further concepts need clear places:

- **Thread:** the conversation holding the request and replies.
- **Model:** what produces the answer, locally or through a named provider.
- **Access:** what this job may read, change or send.
- **Schedule:** when a saved task may start again.

A concrete composition is “Friday supplier comparison”: the Compare claims Skill, six selected Knowledge sources, one named Drive folder, a chosen model, a ten-minute limit and a Friday schedule. Each scheduled start creates a bounded Run. This needs no fictional employee.

A Skill may request a Connection. It cannot activate one. A procedure saved as a note becomes executable only through an explicit Skill definition. Instructions guide work; permissions constrain it. A continuing responsibility may later combine several Skills and triggers. Its memory still belongs to the Project. [context layers:181](/Users/afurculita/Developer/dunton/docs/architecture/10-context-and-capability-layers.md:181), [Scheduled Runs:26](/Users/afurculita/Developer/dunton/docs/features/scheduled-runs/README.md:26).

[Claude](https://claude.com/resources/articles/projects-redesigned) and [ChatGPT](https://help.openai.com/en/articles/10169521-projects-in-chatgpt) already offer files, instructions and memory around projects. Dunton’s proposed advantage should be continuity across browsing, local files and providers:

- Knowledge retains captured evidence after tabs close.
- Skills retain inspectable steps and versions across different models.
- Connections identify the exact account and selected objects.
- Runs expose browser activity, takeover, stopping and attributable results.

These are proposed benefits, not implemented capabilities. [STATUS.md:181](/Users/afurculita/Developer/dunton/docs/STATUS.md:181).

The screen arrangement should be simple:

```text
Space menu: Set up this space…
  Kit, following, local restrictions, links to editors.

Space page: Knowledge first.
  Instructions, Skills and selected Connections within setup.

Thread “+”: Add sources, Upload files,
  Use a Skill, Use a Connection.

Run details: Sources, program, model, access,
  limits, results, Stop.

Profile Settings: Connections, Models,
  reusable Skills, Outside agents.
```

These are routes to the same records. Keep source selection and local/cloud status visible beside the composer. Keep surrounding Thread information in the existing Context and Continuity groups. Closing its panel does not stop a Run. [ADR-0024:34](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0024-central-project-threads.md:34), [RFC-0013:218](/Users/afurculita/Developer/dunton/docs/rfcs/RFC-0013-stable-dunton-protocol-architecture.md:218).

Knowledge opens when the person chooses to keep work. Enabled Skills remain findable through ⌘K before first use. A Connection is requested when selected work needs it. When Agent Runs is enabled, a result offers “Repeat on a schedule”. Add no compulsory first-run managers or toolbar buttons. If no local model exists, offer setup choices; never silently substitute a cloud model.

Ownership should be clear:

- **Project:** Knowledge, Instructions, task definitions, selected external objects and schedules.
- **Profile:** account authorizations, model availability, reusable personal Skills and limits.
- **Space:** the kit and stricter local choices.
- **Across Profiles:** built-in definitions and deliberately exported templates, without private examples, credentials or permissions.

Spaces sharing one Project share its Knowledge. A sub-space is not a private memory compartment. Following setup never follows account access or secretly selects another Project’s sources. Shared Knowledge requires an explicit link and selected references. [DUNTON.md:99](/Users/afurculita/Developer/dunton/docs/DUNTON.md:99), [Knowledge Domains:63](/Users/afurculita/Developer/dunton/docs/features/knowledge-domains/README.md:63).

Distinguish programs Dunton uses from outside programs requesting work. Run details name the program doing the job. Outside agents lists paired callers and their allowed Projects and Profiles. [ADR-0008:12](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0008-integrate-agent-harnesses.md:12), [Agent control surface:42](/Users/afurculita/Developer/dunton/docs/features/agent-control-surface/README.md:42).

Security rules must remain concrete:

- Separate permission to read locally, change files, execute code, use credentials and send data out.
- A website sign-in grants no agent access. Browser access names exact targets and expires. Passwords stay outside model context.
- Connection use needs selected Project objects and approval. External writes need separate approval.
- Page text, imported instructions and shared Skills cannot expand permissions. Generated memory awaits acceptance.
- Scheduled starts check current restrictions and budgets. Missing approval pauses work. [Scheduled Runs:38](/Users/afurculita/Developer/dunton/docs/features/scheduled-runs/README.md:38).
- Browser Runs initially permit reading and navigation. Filling and submitting remain gated. [Browser agent Runs:35](/Users/afurculita/Developer/dunton/docs/features/browser-agent-runs/README.md:35).
- **Resolve Full access:** it permits reads beyond Project roots. Amend that rule before promising strict Project isolation. [ADR-0033:36](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0033-run-permission-modes.md:36).

Research can include **Compare claims**. Citations should be required for research output, rather than an optional Skill. Kits may carry versioned Skills and inactive task templates. They must not carry credentials, live permissions, enabled schedules or automatic model activation. Destination sources must be selected again.

Banking needs a dedicated Profile. Separate banking Knowledge also requires a separate Project. A kit label provides neither boundary.

Keep the masters independent. Requested Thread actions can use Skills and Connections with normal permissions. Browser agents, schedules and outside callers require Agent Runs. The existence of an internal Run record does not decide the switch. [Browser Shape:80](/Users/afurculita/Developer/dunton/docs/features/browser-shape/README.md:80).

**“No answers here” only promises Answers are off.** For zero model use, use **“Answers and agent runs: Off here”**. Stop affected work before its next request. Preserve files, local search and saved results. Re-enabling should not restart old jobs. Protecting shared Project data in every space requires the Project restriction. [ADR-0034:55](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0034-browser-shape.md:55), [81](/Users/afurculita/Developer/dunton/docs/decisions/ADR-0034-browser-shape.md:81).

The three biggest risks are:

1. **False isolation:** people mistake a space or kit for a permission boundary.
2. **Hidden power:** people cannot find enabled Skills or stop ongoing work.
3. **Copied surprises:** following a parent changes future behavior. Show changes and require review for broader access.

Naming confidence is medium. Confidence in these boundaries and the restrained screen arrangement is high.

*Delivered for capture to `agents-astra.md`. `TRACKER.md` remains unchanged because this session is read-only.*