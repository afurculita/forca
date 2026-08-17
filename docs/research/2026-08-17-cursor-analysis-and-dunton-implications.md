---
title: Cursor — product analysis and implications for Dunton
type: strategic-research-note
app: dunton
status: active
completed: 2026-08-17
tags: [research, cursor, agents, re-entry, attention, review]
---

# Cursor — product analysis and implications for Dunton

## Executive call

Cursor's April 2026 **Agents Window** is a useful signal, but not a surface
to clone. It makes the human problem of coordinating several live agent
sessions visible: where work is happening, what is ready, what needs attention,
and how to inspect the result. Cursor deliberately retains a separate classic
IDE for close, file-oriented work.

That validates a narrow Dunton refinement already implicit in the current
architecture:

> Make Project re-entry, bounded Run attention, evidence, and the next human
> decision exceptionally clear. Do not make a fleet of agents, a transcript
> list, or an IDE clone the center of Dunton.

The appropriate Dunton object remains the **Project**. A Cursor-like agent
session maps to a bounded Dunton **Run** or to clearly labelled external-session
evidence; it is not a new canonical Project object, an ambient authority, or a
global task store.

This note is a research record and design input. It does not change the product
constitution, accepted ADRs, feature queue, DPPS, or implementation contracts.

## What was examined

### Scope and date clarification

- **Cursor 3 / Agents Window** was the latest major desktop-interface launch
  found in this pass. Cursor made it generally available on **2026-04-02**.
- **Cursor for iPad**, released **2026-07-29**, is the latest explicit
  user-facing UI launch found in this pass. It extends related ideas—pinned
  chats, an Inbox, split review, full PR review, and screenshot markup—but is
  not evidence that the desktop Agents Window contains the same Inbox or
  layout.
- **Design Mode** is a later visual-feedback interaction. It is important
  because it turns visual direction into structured context, not because it
  is a generic drawing tool.

The source set is primarily Cursor's first-party product posts, documentation,
and changelog. Community feedback is included only as qualitative counter-
evidence; it is not a representative usability study or a measure of adoption.

## Evidence-backed observations

### 1. Cursor changed the default object from a file to an agent session

Cursor 3 positions the Agents Window as a unified workspace for agents across
repositories and environments. Its sidebar brings local and cloud sessions
together; the launch material also describes sessions initiated from desktop,
web, mobile, Slack, GitHub, and Linear. The purpose is to let a person manage
parallel work at a higher level while retaining access to code and files when
needed.

Sources: [Cursor 3 launch](https://cursor.com/blog/cursor-3) and
[Agents Window documentation](https://cursor.com/docs/agent/agents-window).

**What this supports:** multi-session coordination is a real product job.

**What it does not support:** that every agentic product should replace its
primary object with a session, or that a grid of agents improves a browser-
native Project experience.

### 2. Cursor separates orchestration from close inspection

Cursor keeps the traditional IDE available and documents the two surfaces as
appropriate for different jobs: the Agents Window for managing parallel work,
the IDE for extension-heavy and multi-file close work. A person can switch
between them or keep both open.

Source: [Agents Window documentation](https://cursor.com/docs/agent/agents-window).

**Transferable lesson:** a high-level coordination view and a deep inspection
view should complement each other. For Dunton, this reinforces the existing
quiet Project rail → focused Project workbench → scoped review/grant model; it
does not justify a permanent sidecar beside ordinary browsing.

### 3. Verification is part of the work loop

Cursor's cloud agents can return demos and screenshots; the Agents Window
supports diffs, commits, and pull-request handling. Cursor's review material
also explicitly treats review as necessary even after an agent's changes
compile or pass tests.

Sources: [Cursor 3 launch](https://cursor.com/blog/cursor-3),
[Agent Review documentation](https://cursor.com/docs/agent/agent-review), and
[Cursor guidance on reviewing and testing](https://cursor.com/learn/reviewing-testing).

**Transferable lesson:** completion is not approval. Results need visible
scope, evidence, uncertainty, and a deliberate next decision.

### 4. Parallelism needs isolation and an unmistakable target

Cursor uses separate worktrees for isolated agent changes, and later Agents
Window improvements added branch selection before an agent starts. This
reflects a basic coordination constraint: a task is unsafe or confusing if its
target, base, and resulting changes are ambiguous.

Sources: [Cursor worktrees documentation](https://cursor.com/docs/configuration/worktrees)
and [Cursor 3.1 changelog](https://cursor.com/changelog/3-1).

**Transferable lesson:** show the target before execution and retain it with
the result. Dunton already has the more rigorous native form of this idea in
Code Environments, Runtime-local attachments, bounded Run Grants, base
revisions, and review paths. A worktree is useful collision control; it is not
a security sandbox or a substitute for a Run Grant.

### 5. Visual feedback is useful when it carries exact context

Cursor Design Mode can select an element or group, draw on a frozen viewport,
or accept voice direction. It provides the agent both a visual frame and
technical context such as element identity, component/attribute/style data,
and the relevant code context.

Sources: [Design Mode documentation](https://cursor.com/docs/agent/design-mode)
and [Design Mode launch](https://cursor.com/blog/design-mode).

**Transferable lesson:** a screenshot with a pin can be a valuable first step,
but screenshot markup alone is materially weaker than code-aware targeting.
For Dunton, a future annotation must begin as explicit captured Resource or
Lens state; it must not create ambient page capture, implicit model context,
or invisible browser authority.

### 6. Mobile reinforces the attention-and-review model

Cursor's iPad release keeps chats visible, allows split review beside chat,
adds full PR review, and introduces an Inbox whose categories include active
work, needed attention, and PRs under review. It also offers point annotation
and drawing on screenshots.

Source: [Cursor, now on iPad](https://cursor.com/changelog/ipad).

**Transferable lesson:** the most portable coordination primitive is not a
desktop grid. It is a clear distinction between background progress, a result
that can be reviewed, and something that needs a person now.

## Qualitative counter-evidence and guardrails

Public feedback around Cursor's Agents Window is useful as anecdotal
counter-evidence. Reported friction includes missing close-inspection
capabilities, unclear organization of sessions/workspaces, and focus changes
that interrupt the user. These reports do not establish prevalence, but they
are consistent with Cursor's own choice to retain the IDE.

Sources: [Agents Window discussion](https://forum.cursor.com/t/cursor-3-agents-window/156509)
and [usability-gap discussion](https://forum.cursor.com/t/cursor-3-0-agentic-ide-huge-potential-but-blocked-by-key-usability-gaps/156803).

The Dunton guardrails are therefore:

- do not force agent-first orchestration on a person who is browsing,
  inspecting a source, or working in a detail-oriented flow;
- do not make a background completion steal focus;
- do not show raw agent inventory as a badge or call it attention;
- do not treat an external session transcript as a complete, trusted Dunton
  Run; and
- do not use a generic task or agent dashboard to flatten Project, Run, View,
  Profile, browsing-space, or authority boundaries.

## Dunton fit: refine existing direction rather than add a new model

Dunton already specifies the parts Cursor makes prominent. The important work
is to make them concrete, coherent, and calm:

| Cursor concept | Dunton-native mapping | Existing Dunton authority |
| --- | --- | --- |
| Agent overview | Derived Project/Run attention read model | [Re-entry Brief and Attention Inbox](../product/04-reentry-brief-and-attention-inbox.md) |
| Agent session | Bounded Run or clearly labelled external-session evidence | [Dunton constitution](../DUNTON.md), [ADR-0006](../decisions/ADR-0006-steward-and-isolated-workers.md) |
| Demos, screenshots, diffs, PR review | Cited output, Artifacts, Change Set, and receipt | [Runs, review, and merge](../product/05-runs-review-and-merge.md) |
| Local/cloud/worktree target | Code Environment + Runtime-local attachment + Run Grant | [ADR-0023](../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md) |
| Agent-first workspace + IDE | Quiet rail, focused workbench, and scoped deep review | [Project workbench](../product/11-project-workbench.md) |
| Inbox | Project-local attention, with a later explicit cross-Project aggregation | [Project Home attention states](../sitemap/browser/03-new-tab-project-home.md) |
| Visual Design Mode | Later explicit capture/Lens/Run interaction; no ambient page authority | [Site Lens foundation](../features/site-lens-foundation/README.md) |

The existing Browser workbench exploration is particularly important. It
already prohibits a new Agent Desk, requires an Agent entry to resolve to an
identifiable bounded Run or separately named Steward, and forbids a permanent
Files/Agents dashboard beside ordinary browsing. See
[workbench layout variants](../sitemap/browser/_project-workbench-layout-variants.md).

The differentiator remains clear:

| Cursor | Dunton |
| --- | --- |
| Coordinates active coding-agent sessions. | Coordinates a durable, local-first Project across sources, files, decisions, agent outputs, review, and re-entry. |
| Uses agent sessions as the primary visible unit. | Keeps Project canonical; Runs are bounded execution and Views are temporary. |
| Can optimize an IDE workflow. | Must preserve ordinary browsing, selected context, identity boundaries, and provider independence. |

## Recommended sequence

Cursor strengthens the current delivery order; it does not justify bypassing
it.

| Order | Dunton move | Why now / later |
| --- | --- | --- |
| 1 | Finish the Project continuity loop and its restart/re-entry proof. | Attention is not trustworthy if capture, Restore, and Runtime recovery are not trustworthy. |
| 2 | Define and prototype a compact Project-local attention card: state, why it matters, freshness, evidence, and one safe next action. | This applies the strongest Cursor lesson without adding an agent platform. |
| 3 | In the first reviewed Run, render a result/evidence summary above the existing detailed Thread, Change Set, and receipt. | The user should be able to review without reconstructing a transcript. |
| 4 | After Run/consent/egress proof, consider an explicit Project Home aggregation of only actionable Project signals. | It must remain a labelled read model, never global context or a new task store. |
| 5 | Evaluate a narrow, read-only external session adapter one harness at a time. | It must be a source of attributable status/evidence, not an authority shortcut. |
| 6 | Research visual annotations through explicit captured Resources or Site Lenses. | Do not introduce DOM-aware or browser-control semantics before host, capture, and authority proof. |

The reviewed proposal and disposition in
[RFC-0003](../rfcs/RFC-0003-project-attention-and-run-review.md) preserve these
choices as review history. They do not add an item to the implementation queue.

## What to validate with people

The strongest claims here are product hypotheses. Validate them with technical
builders who return to long-running Projects and who use one or more agents:

1. After an interruption, can they identify the Project's goal, what changed,
   what needs their decision, and one safe next action without opening a
   transcript?
2. Does an evidence-first result summary shorten review without increasing
   reversals or missed uncertainty?
3. Do people distinguish `working`, `decision required` (including a concrete
   `blocked` or `unverified since <time>` reason), and `result ready` correctly
   when those states come from different sources?
4. Does an explicit Project-local attention model stay quiet enough over days
   of routine activity?
5. When (if ever) does a cross-Project aggregation help rather than turn
   Dunton into a project-management dashboard?
6. For visual feedback, is an explicit screenshot/region annotation sufficient
   before code-aware target mapping is technically and trust-wise credible?

Useful measures are existing Dunton measures: time to first meaningful action
on re-entry, attention acceptance/dismissal, stale attention, false-positive
state, time from result-ready to human decision, post-decision reversal, and
focus-interruption complaints. Cursor's marketing claims and public product
activity do not prove these outcomes for Dunton.

## Source confidence and revalidation

| Source class | Confidence | Limits |
| --- | --- | --- |
| Cursor first-party product posts and documentation | High for documented product behavior and terminology. | They are vendor descriptions, not independent proof of usability, adoption, or productivity. |
| Cursor changelog | High for stated release timing and announced features. | It can change and does not necessarily describe every platform's parity. |
| Community feedback | Low for prevalence; useful as qualitative counter-evidence. | Self-selected, anecdotal, and version-specific. |
| Dunton implications | Product hypotheses constrained by current Dunton documents. | Require prototype and behavioral validation before an ADR or implementation commitment. |

Revalidate Cursor availability, exact interaction behavior, protocol/API
stability, licensing, security, and pricing before an implementation decision,
following Dunton's [research revalidation policy](REVALIDATION.md).
