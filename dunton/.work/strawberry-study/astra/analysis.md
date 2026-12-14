## 1. In five lines

Strawberry makes durable work recognisable; Dunton’s discovery rules risk making the same objects difficult to find.  
Named lists, filters and files give people routes back without reconstructing a conversation.  
The chat details panel makes context and consumption tangible, although authority remains unclear.  
These screenshots demonstrate interface coherence; reliable automation, safe memory and output quality remain unproved.  
**Steal the details panel first:** make scope, permissions, spending and outputs inspectable beside each chat or Run.

## 2. How they do it

All ten screenshots were inspected at original resolution. This assessment distinguishes visible evidence from implications. Dunton comparisons concern its written design, not verified implementation.

**The shell and companion — [S1, chat](/Users/afurculita/Developer/dunton/inspiration/strawberry/chat-page.png); [S5, New tab](</Users/afurculita/Developer/dunton/inspiration/strawberry/Screenshot 2026-11-04 at 23.08.43.png>).** Persistent destinations, an immediately recognisable companion and concrete suggestions reduce uncertainty about what the browser offers. The cost is substantial: pinned sites and seven destinations precede ordinary tabs. Ari’s face supplies continuity, but identifies neither the executing model nor the scope of its access. “Work in a folder” usefully promises bounded context; its actual read/write boundary is unshown. Personalised suggestions name the founder’s businesses without explaining their source. That is evidence of personalisation, not evidence of surveillance—or permission.

**Chat History — [S2](</Users/afurculita/Developer/dunton/inspiration/strawberry/Screenshot 2026-11-04 at 23.05.46.png>).** Search, dates, Unread, Needs input, Archived and Routines imply conversations can become ongoing work with an attention state. This is valuable: people can find unfinished business without rereading everything. However, only two conversations are visible; no actual blocked task demonstrates what “Needs input” means. Dunton should distinguish “answer my question” from “approve an external action.” Both require attention; they carry different authority.

**Routines — [S3](</Users/afurculita/Developer/dunton/inspiration/strawberry/Screenshot 2026-11-04 at 23.07.47.png>).** Calendar, All routines, Run history and App triggers form a coherent proposed operating model. Named suggestions make automation understandable through jobs. But the calendar is empty, there are no app triggers, and a tutorial occupies the execution surface. Nothing here demonstrates recovery after sleep, missed schedules, duplicate prevention or successful execution. Personalised production-log triage is a particularly strong promise without visible source access or a result. Dunton should borrow the relationship between schedule and execution history; a weekly calendar can wait until schedules justify it.

**Skills — [S6](</Users/afurculita/Developer/dunton/inspiration/strawberry/Screenshot 2026-11-04 at 23.08.54.png>).** My skills, Shared with me and Official Skills establish reusable instructions as manageable objects. That is real interface value. The empty collection demonstrates neither reuse nor reliability. “Official” describes provenance, not fitness for this account and task. Dunton’s untested drafts, deliberate teaching, pinned versions and separation of Skills from access are stronger contracts. Preserve them while making the resulting objects easier to inspect.

**Library and making — [S4, Artifacts](</Users/afurculita/Developer/dunton/inspiration/strawberry/Screenshot 2026-11-04 at 23.08.00.png>); [S8, All files](</Users/afurculita/Developer/dunton/inspiration/strawberry/Screenshot 2026-11-04 at 23.09.17.png>).** One named Markdown artifact demonstrates a visible output object beyond chat. Its contents, origin, quality and portability are unshown; it does not establish a capable creation environment. Browser profiles appearing beside a folder under All files make containment ambiguous. “Shared with —” does not explain whether something is local, private or merely unshared. This is a presentation concern, not proof of broken isolation. Dunton’s Profile boundary and Library-as-view are clearer: finding something must never implicitly make it model context.

**Connected apps — [S7](</Users/afurculita/Developer/dunton/inspiration/strawberry/Screenshot 2026-11-04 at 23.09.04.png>).** GitHub and Google are marked connected; a searchable catalogue and Custom MCP make extension understandable. Recognisable services are better discovery cues than infrastructure vocabulary. Yet this overview does not identify the connected accounts, granted operations or Project scope. Details may exist behind each row; the screenshot cannot establish their absence. Dunton should expose the distinction between an account being authorised and one Run being allowed to use it. Broad catalogue coverage is not evidence that individual integrations work reliably.

**Memory “dreams” — [S9](</Users/afurculita/Developer/dunton/inspiration/strawberry/Screenshot 2026-11-04 at 23.10.16.png>).** Credit where due: the copy discloses the time, device requirement, credit consumption and skipped execution when funds are low. The switch is on; its default is unknown. The metaphor makes automated retention sound benign while leaving crucial semantics unresolved: what is selected, changed, discarded, transmitted or reversible? Companion Memory tabs are promised, but their controls are unseen. Running on an open device does not establish local inference. Disabling dreams may also differ from disabling initial note collection. Dunton should expose maintenance as reviewable work, with sources and receipts; automatic instruction adoption must remain prohibited.

**Credits and provider — [S10](</Users/afurculita/Developer/dunton/inspiration/strawberry/Screenshot 2026-11-04 at 23.10.48.png>), alongside S1.** The chat reports three credits used and 1,189 available; Settings reports a separate ChatGPT-linked allowance at 100%. This makes consumption visible but leaves the funding hierarchy difficult to predict. The greeting does not establish a tariff. The screen advertises an alternate funding arrangement; it proves neither Dunton’s eligibility for it nor the data route. A payment account, model destination and permission grant answer different questions. Dunton should show all three, and stop at the agreed budget rather than silently changing funding or provider.

**Where Dunton should hold—and yield.** ADR-0033–0036 provide stronger explicit boundaries: per-Run authority, sensitive-page previews, no credentials to models, adopted Instructions and Skills without access. These must survive. But restraint alone does not solve discovery: the decision log already records the founder missing Reading view. Allow immediate, deliberate object pins in the existing two slots. That narrowly changes ADR-0034’s learned discovery and ADR-0025’s prohibition on a resting Library entry. It earns Strawberry’s accessibility without adopting its whole sidebar. Dunton must still demonstrate enforcement; written safeguards are not operational evidence.

## 3. Steal list

Ranked by value surviving scrutiny. Effort concerns the surface; underlying Runtime enforcement remains a prerequisite.

| Rank / idea | Dunton version | Decision changed | Effort |
|---|---|---|---|
| **1. Inspect work beside the conversation** | **Details:** Project, selected sources, folder access, Connections, model destination, Run mode, budget and resulting files. Explain actual scope before execution. | None; expresses ADR-0033/0036. | M |
| **2. Make useful objects immediately reachable** | **Pin Chats / Skills / Runs / Library** into the existing two slots, by choice, without waiting five days. Disabled features stay absent. | ADR-0034 §19–20; ADR-0025 and November 4 “no resting Library icon.” | M |
| **3. Find work requiring intervention** | Project › Runs filters: **Needs your approval**, **Needs an answer**, **Failed**, **Finished**. Link each item to its reason and receipt. | None; extends ADR-0035 presentation. | M |
| **4. Give outputs an independent life** | Adopted files appear in Project Files and Library, linked to their originating chat/Run and sources. Open, inspect and export without replaying chat. | None; ADR-0025. Preserve ADR-0013/0014’s later Crafts timing. | M |
| **5. Pair schedules with evidence** | **Scheduled Runs:** next occurrence, timezone, execution device, last result, pause and missed-run explanation; calendar as an optional view. | None; ADR-0035. Agent Runs activation stays in Settings. | M |
| **6. Make reusable instructions inspectable** | Skill cards show purpose, author/source, version, required Connections and **Untested** status; offer **Try**, **Teach a Skill**, **Save as a Skill**. | None; ADR-0036. | M |
| **7. Use familiar services to explain Connections** | Search by service, then show account, allowed operations and Project binding; distinguish removing a binding from revoking account access. | None; ADR-0035/0036. | M |
| **8. Make spending predictable** | Show funding source and estimated spend before a paid Run, actual spend afterward, and an enforceable maximum. Explain unavailable estimates. | None; extends ADR-0033’s budget presentation. | M |
| **9. Make memory maintenance accountable** | **Review suggested instructions** with sources and changes. Optional scheduled preparation appears in Runs; proposals still require **Adopt**. | None if using existing Run switches and ADR-0035 adoption rules. | M |

## 4. Do not steal

- **A companion as the apparent authority:** a face cannot explain which model, account or grant acted.
- **“Dreams” as consent language:** name retention and revision plainly.
- **Permanent empty destinations:** they advertise breadth while consuming browsing space.
- **Connection logos as permission summaries:** service identity does not describe access.
- **Profiles presented as ordinary files:** this weakens the visible isolation boundary.
- **Credit-driven memory continuity:** depleted funds must not make accepted knowledge disappear or silently change.
- **A creation roadmap inferred from one artifact card:** require an inspectable result before expanding Make.
- **Calling this demo-ware outright:** empty account states are insufficient evidence of nonfunctional features.

## 5. Questions for the founder

1. Allow immediate user-chosen pins for enabled objects, including Library, **or** retain learned pins as the only route to persistent shortcuts?
2. Offer optional scheduled preparation of memory proposals, **or** keep memory review entirely user-invoked? Adoption remains explicit either way.
3. Keep Make’s first release limited to Crafts, **or** expand it to documents now, accepting the change to ADR-0013/0014’s scope and timing?