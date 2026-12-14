---
surface: platform
status: design-input
date: 2026-09-11
---

# AI and manual UX investigation

## Status and question

This note recommends how Dunton could combine substantial AI assistance with direct manual work across Projects. It is design input, not a claim about the best UX, a shipped capability, or validated user behavior.

The product boundary is knowledge and actions, naturally. Dunton should help a person capture useful material, create or revise a result, act within explicit authority, and return later with context intact. It should not require task boards, dependency administration, or routine project-management upkeep.

## Recommended interaction model

Use one calm, content-centered work surface with four ways to act:

1. **Direct controls** for precise operations: create, rename, edit, move, link, select, undo, restore, and choose a version.
2. **In-place AI** for work on a selection: summarize, rewrite, extract, compare, organize, or propose a next action. Show the proposed change where it will land.
3. **Conversation** for ambiguous, exploratory, or delegated work that benefits from questions and iteration.
4. **Discreet Run status** for background execution: result, current state, and Stop first; steps, logs, receipts, and errors expandable on demand.

These are entrances to the same Project records. AI does not create a separate shadow document. A generated draft becomes one canonical editable result. Direct edits advance its current revision, and later AI work starts from that revision. A handoff names the current revision rather than an earlier generated copy.

Never overwrite concurrent human edits. If the base revision changed, preserve both inputs and open a typed change review. The person can accept, edit, reject, defer, or resolve the conflict. Accepted grants and review requirements persist across inline, conversational, and background forms; changing the presentation does not broaden authority.

```mermaid
flowchart LR
    A[Capture now] --> B[Canonical Project item]
    B --> C{Choose how to work}
    C --> D[Direct edit]
    C --> E[In-place AI]
    C --> F[Conversation]
    C --> G[Background Run]
    D --> H[Current revision]
    E --> I[Review proposed changes]
    F --> I
    G --> I
    I --> H
    H --> J[Resume or hand off]
```

Capture should be immediate. Enrichment—title cleanup, summary, tags, connections, or extraction—can happen later and remain optional. The interface must distinguish **selected inputs** from **permitted access**: “Use these three sources in this Run” is different from “This Run may read the attached folder.” Neither implies permission to write, use credentials, or send data to a hosted model.

The diagram explains possible interactions; it does not propose a mode-selection screen.

Cross-Project knowledge should appear when it helps the current item: source, owner, version, and why it may matter. “A positioning update is available—compare it with this draft?” is useful when an authorized publication supplies that evidence. A mandatory relationship dashboard is not. Suggestions should be limited, relevant, attributable, dismissible, and quiet after dismissal. A correction changes the current item; it does not itself authorize a permanent preference or monitoring rule.

Execution transparency should use progressive disclosure. The default shows the requested result, status, Stop, and any decision needed. Expandable details show inputs, actions, intermediate artifacts, provider, grants, receipts, failures, and logs. External irreversibility must be stated plainly before execution; a polished completion state must not imply that a post, payment, deletion, or message is reversible.

For locally available, permitted content, basic capture, reading, editing, organization, linking, search, and export should work when AI is disabled, unavailable, or offline. Remote content still needs connectivity and authorization. Optional provider and AI-off settings are useful, but ordinary actions should not require a global manual/AI mode switch.

Capture acknowledges the saved item before optional AI processing. Keep typing, scrolling, and direct controls responsive during a Run. Preserve selection, focus, and scroll position when assistance opens or completes. Give every hover or drag action a keyboard/menu equivalent; announce meaningful status changes without moving focus. Use Dunton's expressive brand in discovery and useful completion, with a calm editing and review surface.

## Three proposed flows

### 1. Capture, correct, and reuse

A founder captures a customer-call page into Launch. Dunton saves the source immediately, then offers optional extraction. The founder corrects the extracted objection and links the note to the current launch brief. In-place AI drafts a response from the corrected revision. Later, Sales uses **Use in another Project…**, sees the source and version, and receives a permitted snapshot. The original correction remains authoritative; identity and browser access do not travel with it.

### 2. Manual draft to delegated research

A founder opens a launch memo and writes the decision manually. They select one paragraph and ask AI to find evidence among three explicitly selected resources. A background Run gathers sources and proposes a cited revision. The founder continues editing while it runs. Because the memo changed, Dunton presents a typed comparison against the new base instead of replacing text. The founder merges two sentences and rejects the rest. The current revision becomes the next conversational context.

### 3. Cross-role handoff without a board

An engineer finishes release evidence in the Product Project. Dunton offers the relevant artifact to Launch with its owner, revision, and provenance. The founder accepts it, then asks conversation to prepare a release note and a checklist of actions. A Run drafts an external post but stops before sending. The next person opens Launch and sees the accepted evidence, current draft, unresolved question, and required review—without reconstructing a task tree or maintaining status fields.

## Evidence and competitive interpretation

| Source | Documented pattern | Design implication for Dunton |
| --- | --- | --- |
| [Notion AI](https://www.notion.com/help/notion-ai-faqs), [editor](https://www.notion.com/help/writing-and-editing-basics) | Direct editing and selection coexist with inline AI; AI can use highlighted or workspace context and offers accept, discard, or retry. | Keep manual and AI operations on the same content surface. |
| [ChatGPT writing and code blocks](https://help.openai.com/en/articles/20001246) | Users can edit directly, apply AI to a selection, undo or redo, and continue from the latest edited version; availability varies by model, device, and plan. | Treat the current revision as the conversational handoff and keep recovery visible. |
| [Aside memory](https://aside.com/features/memory) | Vendor copy describes local editable Markdown memory with provenance. | Editable local memory is expected competitive ground, not unique differentiation. |
| [OpenWork workflows](https://openworklabs.com/docs/start-here/do-work-with-it/workflows), [memory](https://openworklabs.com/docs/start-here/do-work-with-it/cross-chat-memory), [roadmap](https://openworklabs.com/docs/roadmap) | Session menus and natural-language instructions both support rename, pin, archive, and group. Cross-chat memory retrieves saved sessions within documented bounds; the roadmap mixes Live, Partial, and Building. | AI plus manual controls alone is insufficient differentiation. Continuity across meaningful knowledge and results is the opportunity. |

[Microsoft's 18 human-AI interaction guidelines](https://www.microsoft.com/en-us/research/wp-content/uploads/2019/01/Guidelines-for-Human-AI-Interaction-camera-ready.pdf) support contextual timing, easy invocation and dismissal, correction, communicating scope and uncertainty, explanations, and global controls. They are validated heuristics, not evidence that this design improves Dunton productivity.

[Google PAIR](https://pair.withgoogle.com/guidebook-v2/chapter/feedback-controls/) likewise recommends context-dependent control, editable or disableable outputs, and caution when inferring intent from observed behavior.

[AI Chains](https://arxiv.org/abs/2110.01691) found that visible, editable intermediate LLM steps improved outcomes and reported control in a 20-person within-subject study, but it used older models and short flashcard/review-rewriting tasks. Our inference is to provide inspectable intermediate artifacts; the study does not establish a workflow-builder requirement or productivity gains for long-running Project work.

## Small implementation slice

For a solo-founder phase, test one canonical Markdown-backed Project item with direct editing, selection-based AI, one conversational continuation, and one background Run that returns a typed proposed change. Include revision checks, selected-input display, a separate grant summary, Stop, expandable execution details, undo/reject, and persistence across reopen. Defer relationship maps, automatic cross-Project discovery, workflow builders, and broad proactive automation.

## Usability test proposal

Run a five-user formative comparison of inline-first and chat-first entry for three tasks: correct captured knowledge, revise a draft with selected evidence, and resume a cross-role handoff. Alternate variant order (3/2 with five participants) and use equivalent fresh content to reduce learning effects. Recruit comparable technical founders; use the founder's own work for preparation rather than treating it as independent validation. Predeclare measurements:

- task success without moderator rescue;
- number and severity of corrections, including overwritten or repeated edits;
- whether the participant can explain which inputs AI used and what access it had;
- time and navigation needed to find the current result after handoff;
- noticed, understood, dismissed, and distracting notifications.

Treat numeric targets as hypotheses. Candidate thresholds are 4/5 successful completions per task, zero silent overwrites, 4/5 accurate context/access explanations, and no more than one irrelevant proactive notification per session. Five users can expose severe interaction failures; they cannot establish population-level preference or productivity impact.

Also exercise AI-off/manual completion, a delayed or failed Run, a deliberately wrong suggestion, a human edit made during generation, and keyboard-only recovery. After a short interruption, ask the participant to locate and continue the current result without opening the chat history. Any lost correction or unintended external action is a failure to repair before widening the pilot.

## Limitations

Sources were checked on September 11, 2026. This investigation uses official product documentation, published UX guidance, and one bounded academic study. It includes no hands-on competitor testing, Dunton prototype, longitudinal Project work, accessibility study, or production telemetry. Competitor capabilities are vendor-described unless stated otherwise.

## Source register

- [Founder direction: Project relationships and shared knowledge](./2026-09-11-project-relationships-and-shared-knowledge-discussion.md)
- [Notion AI FAQs](https://www.notion.com/help/notion-ai-faqs)
- [Notion writing and editing basics](https://www.notion.com/help/writing-and-editing-basics)
- [OpenAI: Working with writing blocks and code blocks in ChatGPT](https://help.openai.com/en/articles/20001246)
- [Aside memory](https://aside.com/features/memory)
- [OpenWork workflows](https://openworklabs.com/docs/start-here/do-work-with-it/workflows)
- [OpenWork cross-chat memory](https://openworklabs.com/docs/start-here/do-work-with-it/cross-chat-memory)
- [OpenWork roadmap](https://openworklabs.com/docs/roadmap)
- [Microsoft: Guidelines for Human-AI Interaction](https://www.microsoft.com/en-us/research/wp-content/uploads/2019/01/Guidelines-for-Human-AI-Interaction-camera-ready.pdf)
- [Google PAIR: Feedback and controls](https://pair.withgoogle.com/guidebook-v2/chapter/feedback-controls/)
- [AI Chains (CHI 2022)](https://arxiv.org/abs/2110.01691)
