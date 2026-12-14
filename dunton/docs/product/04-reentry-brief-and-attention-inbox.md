---
surface: platform
---

# Re-entry Brief and Attention Inbox

## Project Brief versus Resume

A **Project Brief** is the durable, versioned Artifact that captures a
Project's current understanding: objective, status, selected decisions and
constraints, open items, and supporting material. It can be reviewed, shared
with another Project, and used as a source for Reports and Decks.

The small interruption-oriented surface below is a **Resume** (the existing
Re-entry Brief). It is generated from the current Project state to help a
person continue immediately. It does not create a second canonical Brief
system.

## Re-entry Brief

The brief answers:

- What is the goal?
- What did I do last?
- What changed?
- What is blocked?
- Which Runs finished or failed?
- Which decision needs attention?
- What is the best next action?
- Which resources belong in the current Working Set?

Example:

```text
You last worked here 4 days ago.

• Two Runs finished.
• The product spec changed after the implementation plan.
• PR #18 now has review feedback.
• The next browser action needs a named space under the right Profile.

Recommended next action:
Review the three new requirements before merging the prototype.
```

## Attention Inbox

The inbox is Project-centric rather than application-centric.

Include only events requiring review:

- result ready;
- permission or decision needed;
- monitored source changed materially;
- deadline or blocked condition;
- proposed memory or task;
- later, a Knowledge Publication awaiting Team/Organization review, a shared
  source withdrawal, or a follow-update conflict;
- failed automation;
- external action ready to commit;
- conflict requiring resolution.

Routine observations remain in the timeline.

Which sources may raise these items at all — how a monitor, Connection,
provider source, Automation, or agent proposal becomes entitled to claim
attention in a Project — is not settled here. It is proposed in
[RFC-0014](../rfcs/RFC-0014-attention-admission-and-deferral-intents.md).

### Flow, recency, and recovery

Seen is not resolved, and unresolved is not urgent. A routine observation is
read in the timeline and then recedes. It is never converted into an
outstanding task, and a person is never required to file, archive, or clear
routine history to reach a quiet state. Recent timeline material stays directly
reachable, and older material stays recoverable by search against its named
source fact.

Receding is available only to routine observations. A decision, permission,
safety condition, deadline, blocked condition, or reviewable result keeps the
evidence, freshness, verification, and escalation rules below, and never
recedes because time passed.

How a person expresses what should happen to an actionable item next — keep as
reference, review later, or return on a named condition — is likewise proposed
in [RFC-0014](../rfcs/RFC-0014-attention-admission-and-deferral-intents.md).
`dismiss` remains the only recorded exit until that is dispositioned.

## Attention vocabulary, evidence, and recovery

An attention presentation is a derived, Project-local read model over named
Project, Run, Change Set, policy, recovery, or later external-session facts.
It is not a new canonical task/agent object and never supplies authority by
itself. Every actionable presentation names its source fact, attention reason,
last verified time, evidence or receipt, and one safe next action.

The five Project Home attention states are the sole icon vocabulary:

| State | Meaning | Required rendering rule |
| --- | --- | --- |
| `quiet` | No person-facing action is required. | Do not invent activity from routine history. |
| `monitoring` | A named source is being observed without a current action. | Show its source and last verified time. |
| `working` | A Runtime-confirmed Run lifecycle is active. | Show the exact Run and last verified time; progress never steals focus. |
| `decision required` | A bounded action cannot advance, needs review, or its source is no longer verifiable. | Show a concise reason and the relevant evidence/receipt. `blocked` is a reason in this state, not a sixth state. |
| `result ready` | A reviewable outcome meets the evidence floor below. | Show the outcome, evidence, uncertainty, and available safe decision. |

### Projection layers and source text

A Project roll-up, attention item, Dunton Run, and observed external session
are four distinct layers. A roll-up may summarize them, but it never flattens
their source, lifecycle, or authority:

| Layer | Purpose | Authority and durability |
| --- | --- | --- |
| Project roll-up | One compact answer to the Project's posture. | Derived from Project facts; it uses only the five states above and is not a canonical Project field. |
| Attention item | A reason a person may need to act, with evidence and one safe next action. | Derived from a named source fact; routine events remain in the timeline. |
| Dunton Run | A bounded, granted, reviewable execution branch. | Its lifecycle and audit record are durable under Dunton authority. |
| Observed external session | A read-only local observation of an external process. | A device-local adapter attachment; the external process remains outside Dunton authority. |

A bounded Run's `blocked` lifecycle may supply the concrete reason for a
`decision required` item; it is not another Project state. A fresh observed
external-session fact may support a source-labelled `monitoring` presentation,
or `decision required` when it identifies a human decision, but it never
establishes `working` or `result ready`. No item is admitted merely because
background activity exists.

An attention reason names the concrete source condition, not a Project
roll-up state. It must not repeat or near-mirror a roll-up name: use `Change
Set needs review`, not `review ready`, and `permission request awaiting
response`, not `decision required`.

For a later explicitly bound external-session attachment, adapter-supplied
session labels and attention reasons are untrusted display text. Cap labels at
160 Unicode characters and reasons at 512 before projection; render them as
literal plain text, never links or Markdown, and visibly attribute them to
the adapter source. The recommended next action is selected only from
Dunton's local typed item kind: an observed-session item may offer `Inspect`
or, for a Herdr attachment, `Open in Herdr`; it is never constructed from the
external label or reason.

Verified means Dunton can re-resolve the named source and, where applicable,
its expected revision. If a source fact can no longer be verified, its
presentation must visibly degrade to `decision required — unverified since
<time>`. It may not persist as a confident `working`, `monitoring`, or
`result ready` state. The prior verified fact remains as attributed history,
but a replacement Run, attachment, session, or target never silently inherits
it.

`result ready` has a strict evidence floor: the Runtime has confirmed the
Run's terminal outcome and an addressable Change Set or Artifact with a receipt
has been validated against the expected Project/Run or target revision. An
agent-reported completion is an unverified claim, not `result ready`. An
acceptance action appears only after Runtime revision and policy validation;
it cannot imply a publish, merge, deploy, send, or other external write.

Facts resolve by provenance tier: an addressable source record or receipt
validated by its durable owner against expected revision and policy outranks a
Runtime-confirmed lifecycle or observation tied to that source, which outranks
an explicitly bound external-session observation or agent-reported claim,
which outranks a derived or cached presentation. A human decision reaches the
highest tier only when recorded in a Runtime receipt. A lower tier never
overrides a higher tier. Genuine conflicts remain visible as discrepancies with
their sources and timestamps; they are not collapsed into an apparently certain
state.

A visible **Retry** creates a new bounded Run proposal for the same safe scope,
rechecks policy, and freezes a fresh base revision where one applies; it never
resumes, retargets, or reuses the prior Run as though it were current. A scope
change is a revision proposal, not a retry. Protocol-specific reconnection of
the exact existing Run is a distinct recovery operation and must remain visibly
labelled as such.

## Attention quality

Track:

- accepted versus dismissed interventions;
- stale attention items;
- false-positive source changes;
- time to first meaningful action;
- Projects repeatedly reopened without progress.
