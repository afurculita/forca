---
title: Project Attention, Run Portfolio, and Review Packets
type: rfc
surface: platform
status: draft
date: 2026-08-17
review: claude-review-requested
series: RFC-0002
---

# RFC-0002: Project Attention, Run Portfolio, and Review Packets

> **Status:** Draft — decision requested. This is a review-first product
> proposal. It does not change the Project / Profile / View / Run model,
> portable schema, implementation queue, Runtime API, authority contract, or
> surface layout. An accepted ADR and any corresponding contract work would be
> required before implementation.

## Decision requested

This RFC asks reviewers to select a coherent small package, rather than adopt
Cursor's surface wholesale.

| Decision | Options | Recommendation |
| --- | --- | --- |
| 1. First attention surface | **A.** Project-local attention and Resume refinement; **B.** immediate cross-Project `Needs you` view; **C.** persistent agent/fleet desk | **A** |
| 2. Result detail | **A.** evidence-first review packet above the existing detailed Run review; **B.** transcript-first completion; **C.** a new independent approval system | **A** |
| 3. Agent/session model | **A.** a bounded Run or labelled external-session evidence; **B.** a durable global agent object | **A** |
| 4. Visual feedback | **A.** later explicit screenshot/region annotation research; **B.** immediate DOM/component-aware targeting; **C.** no visual-feedback exploration | **A**, then evaluate B only after proof |
| 5. Parallelism | **A.** one clear Run first; deliberate parallel views only after demand and isolation proof; **B.** multi-agent tiles/grid in the first experience | **A** |

**Proposed package:** 1A, 2A, 3A, 4A, and 5A.

## Context

Cursor 3's Agents Window makes a useful proposition: when people delegate
work to several agents, they need a coherent way to see activity, evidence,
review, and the next human decision. It also preserves a classic IDE for
close inspection. Cursor's later iPad experience reinforces the attention and
review aspects, while Design Mode shows the value of visual feedback that
carries exact context.

The relevant findings and limits are preserved in the
[Cursor research note](../research/2026-08-17-cursor-analysis-and-dunton-implications.md).

Dunton already has a stronger and broader canonical model: Projects preserve
work over time; Runs are bounded execution; Views are temporary; Profiles and
browser identities are separate boundaries. The existing product direction
already includes a Resume, Project-centric Attention Inbox, quiet rail,
focused workbench, Run Room, Change Set, and receipt. This RFC asks how to
make those existing ideas more legible—not whether to replace them with a
Cursor-style Agent Desk.

## Problem

As Dunton begins to add reviewed Runs, a person must be able to answer four
questions quickly and safely:

1. What is this Project trying to accomplish?
2. What meaningful work is happening or has changed?
3. What specifically needs my attention, and why now?
4. What evidence supports the result, and what is the safe next action?

A raw transcript, generic toast, or collection of unlabelled agent sessions
does not reliably answer those questions. Conversely, a global task dashboard
would conflict with Dunton's calm browser-shaped daily experience, Project
boundaries, and current delivery order.

## Proposed direction

### 1. Project attention is a derived read model, not a new object

The Project remains canonical. A **Project attention item** is a compact,
derived presentation of existing Project/Run/receipt facts. It names:

- Project identity and objective;
- a source fact: a Run, Change Set, policy request, captured-resource change,
  Vault/recovery event, or later external-session observation;
- state and attention reason;
- last verified time and freshness;
- direct evidence or receipt; and
- one safe next action.

It is not a fifth core primitive, a global task record, an automatic browser-
history event, model context, or proof that an agent has authority.

The initial state vocabulary should refine existing Dunton concepts rather
than create a parallel taxonomy:

| Execution fact | Attention presentation | Meaning |
| --- | --- | --- |
| No relevant change | `quiet` | Nothing needs a person now. |
| Routine passive observation | `monitoring` | A fact is being watched; it is not a call to action. |
| Run in a confirmed active lifecycle | `working` | Progress exists; it should not steal focus. |
| Run/policy/recovery cannot advance | `decision required` or `blocked` | The exact blocker and scope are visible. |
| Result/Change Set is ready | `result ready` | The result is ready for evidence-led review, not implicitly accepted. |

`Execution fact` and `attention presentation` remain distinguishable. For
example, a completed Run may be `result ready`; it is not therefore merged,
approved, or externally committed.

### 2. A review packet improves the existing Run/Change Set experience

When a Run or related Change Set needs review, the workbench should lead with
a compact **review packet** before the detailed Thread, trace, artifacts, diff,
and receipt. It is a presentation of existing durable records, not a second
approval system.

Every packet must show:

1. **Intent and scope** — Project, selected sources/context, Run target where
   relevant, executor, and the defined outcome.
2. **Outcome** — what the Run claims it produced or changed.
3. **Evidence** — citations, validation results, Artifacts, diffs, screenshots,
   receipts, and their timestamps.
4. **Uncertainty** — failures, skipped validation, unsupported claims, stale
   context, blocked steps, or remaining risk.
5. **Next decision** — inspect, accept a reviewed local change, request a
   revision through a new bounded Run proposal, retry the same safe scope,
   discard, or resolve a dedicated policy/recovery flow.

The packet must clearly distinguish `agent-reported`, `Runtime-confirmed`, and
`human-confirmed` evidence. An `Approve`-like action can only accept the
already available local Change Set; it cannot silently publish, merge,
deploy, send, or exercise an external write.

### 3. Keep ordinary browsing quiet and deep work reachable

This RFC does not choose a new rail, shell, pane, or desktop layout. The
existing workbench documents remain the design authority. The desired
interaction rule is:

```text
quiet ordinary browsing
  → Project-local Resume / attention summary
  → focused workbench when a person chooses to inspect or act
  → scoped review or grant for consequential work
```

Background state may create an accessible, rate-limited notice, but it must
not take focus or replace a person's current page. Opening a review has a
clear return target and preserves the current View.

### 4. External agent sessions are evidence until they are governed Runs

An integration can later contribute an explicitly bound, source-labelled
session observation: status, timestamp, confidence, output reference, and
attention reason. It must not silently become a complete Dunton Run or gain
Project, local-file, browser, credential, egress, or external-write authority.

This preserves the direction in [ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md):
Dunton owns Project context, orchestration, permission, provenance, and
review; replaceable harnesses execute bounded work through structured adapters
or controlled fallbacks.

### 5. Visual feedback is an explicit later research track

Cursor's Design Mode suggests that visible regions can make feedback more
precise, but Dunton should not equate that with automatic page capture or a
browser-control grant. A later exploration may test a person-attached frozen
screenshot with a region/pin, source/provenance, viewport information, and a
clear intended use.

Any code-aware element targeting, live DOM extraction, or model-bound visual
context requires separate BrowserHost, Site Lens, capture, Run Grant, and
egress proof. It is not authorized by this RFC.

## Alternatives considered

### A. Improve Project-local attention and review packets — recommended

Use the existing Resume, Project-centric Attention Inbox, Run review, Change
Set, receipt, and workbench directions. Add a compact attention card and
evidence-led review packet as a future presentation/read-model refinement.

**Why:** it delivers the useful Cursor lesson while preserving Project
centrality, quiet browsing, explicit context, and the current sequence.

### B. Add an immediate cross-Project `Needs you` home — later only

Create a Project Home aggregation of only actionable Project signals.

**Value:** may reduce orientation cost for people returning to several active
Projects.

**Why later:** it must prove that it helps more than it creates dashboard
pressure. It must remain a labelled read model with no cross-Project context,
global task authority, raw session counts, or unreviewed inventory badges.

### C. Build a persistent Agent Desk or fleet grid — defer

Show agents/sessions across Projects as a permanent panel or tiled grid.

**Why not now:** it conflicts with the existing workbench guardrails and the
delivery order. Dunton has not yet proven agent Runs, consent, audit, egress,
BrowserHost, or status fidelity. A session grid would be visually compelling
but would risk becoming a generic agent platform rather than a Project-native
browser.

### D. Make a transcript the primary review view — reject

Show the conversational trace first and require people to reconstruct scope,
evidence, and decision from it.

**Why not:** this preserves agent activity but fails the re-entry and review
job. The transcript remains available as detailed evidence, never the only
summary.

### E. Ship DOM/component-aware feedback immediately — defer

Replicate visual target mapping before the local Runtime, Site Lens,
BrowserHost, Run Grant, and egress boundaries exist.

**Why not:** this could turn an annotation feature into ambient page access or
hidden model context. Begin with explicit captured-resource research only.

## Delivery placement and non-goals

This RFC does **not** add or reorder a feature. The feature index remains the
delivery-order authority. The likely dependency path is:

1. finish the Project continuity loop;
2. establish Runtime policy, consent, audit, and egress;
3. ship the user-summoned HUD using that contract;
4. prove one bounded, cited, reviewed Run; then
5. decide whether the attention card and review packet should become a small
   follow-on contract for the existing Project workbench and Project Home.

Deliberate non-goals:

- a new core `work item` or `agent` primitive;
- a permanent Files/Agents dashboard or Cursor/IDE clone;
- an implementation commitment, DPPS schema change, Runtime request, or UI
  layout decision;
- automatic parallel-agent orchestration, local/cloud handoff, or agent tiles;
- automatic model context, external-session import, write, merge, publish,
  deploy, or browser action; and
- DOM/component-aware visual feedback, ambient screenshot capture, or browser
  control.

## Evaluation plan

Validate the direction with a prototype or read-model simulation before an ADR
or queued work begins. Recruit technical builders who resume long-running
Projects and, where possible, use more than one agent.

| Question | Evidence of success | Guardrail |
| --- | --- | --- |
| Can a person orient quickly? | They identify objective, state, evidence, and next action without opening the transcript. | Measure time to first meaningful action after re-entry. |
| Does a packet improve review? | Decisions are faster without more reversals or missed uncertainty. | Track request-changes, post-accept reversal, and explicit uncertainty inspection. |
| Are states trustworthy? | People can distinguish working, blocked, decision-required, and result-ready. | Track shown-state versus Runtime-confirmed-state mismatch. |
| Does attention stay calm? | Routine updates are ignored without critical items being missed. | Track dismissal, snooze, stale attention, focus-interruption complaints, and false positives. |
| Is cross-Project aggregation warranted? | It shortens orientation for multi-Project users without dashboard pressure. | Compare it against Project-local Resume before adopting it. |
| Is visual feedback worth the authority cost? | A captured frame/pin makes feedback meaningfully less ambiguous. | No page/model/egress authority may be inferred from annotation alone. |

## Questions for Claude and other reviewers

1. Does the proposal preserve the existing Project / Profile / View / Run
   distinction, especially when an external agent session is shown?
2. Is a derived attention read model sufficiently precise, or does it need an
   explicit source/precedence model before prototype work?
3. Does the review-packet proposal fit the existing Change Set and receipt
   grammar without creating a second approval path?
4. Which of the five decision choices should be selected now, deferred, or
   rejected—and why?
5. What is the minimum evidence standard before an attention item may say
   `result ready` or a review packet may offer a local acceptance action?
6. Are the focus, accessibility, and privacy guardrails sufficient for a
   background Run that becomes actionable while a person is browsing?
7. What would falsify the premise that evidence-first orientation is more
   useful than transcript-first navigation for Dunton's target users?

## Related

- [Cursor research note](../research/2026-08-17-cursor-analysis-and-dunton-implications.md)
- [Dunton Project Constitution](../DUNTON.md)
- [Re-entry Brief and Attention Inbox](../product/04-reentry-brief-and-attention-inbox.md)
- [Runs, review, and merge](../product/05-runs-review-and-merge.md)
- [Project workbench](../product/11-project-workbench.md)
- [Project Home attention states](../sitemap/browser/03-new-tab-project-home.md)
- [Run workspace and review](../sitemap/browser/17d-native-run-workspace-and-review.md)
- [Project health, activity, and recovery](../sitemap/browser/17e-project-health-activity-and-recovery.md)
- [Workbench layout variants](../sitemap/browser/_project-workbench-layout-variants.md)
- [ADR-0006: Resident Steward plus isolated Worker Runs](../decisions/ADR-0006-steward-and-isolated-workers.md)
- [ADR-0008: Integrate agent harnesses](../decisions/ADR-0008-integrate-agent-harnesses.md)
- [RFC-0001c: VS Code and Agent Host Exploration](RFC-0001c-vscode-and-agent-host-exploration.md)
  (parked research provenance; ADR-0008 controls its gate)
