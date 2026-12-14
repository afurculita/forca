---
surface: platform
---

# Runs, review, and merge

## Starting a Run

A Run definition includes:

- objective;
- definition of done;
- selected Project context;
- local roots and revision;
- browser origins and identity;
- runtime/agent;
- tools and Skills;
- capabilities;
- budget and deadline;
- isolation and review mode.

For a **Coding Run**, that definition also names the Code Environment, logical
working Root or external Binding target, frozen base revision, executor, and
validation/integration path. The Runtime-local launch record may use the
selected Code Environment attachment. A local-like code-changing Run has
exactly one writable working Git Root in v1; purpose-labelled auxiliary Roots
are read-only and must be explicitly included in its Run Grant.

## Coding Run contract

A Coding Run is an ordinary bounded Run, not a new core object, editor session,
or Project-wide development sandbox. Its default local code-changing mode is a
fresh Git worktree and branched review path. Direct writes to a primary checkout
require an explicit visible choice for a small interactive task; a worktree
prevents Git collisions but not malicious processes, network access, or
filesystem escape.

For a remote/cloud target, the target is an explicit repository, branch, pull
request, cloud workspace, or equivalent Binding. It receives no local Root,
terminal, editor context, browser access, or credentials by implication. If a
checkout moves, a worktree disappears, or a host becomes unavailable, the
attachment and affected Run become detached or blocked; a repair is explicit
and never silently retargets an active or historical Run.

Every automated code-changing filesystem action names both a Code Environment
attachment and a bounded Run Grant. Every browser action originates from a
named browsing space; a Worker's code-changing browser action additionally
names its execution Browser Context and Run Grant, and human-Profile access
also names the specific leased target. Neither a restricted/disposable Browser
Context nor a Code Environment attachment is an ambient authority substitute.

### Editor and Agent Host boundary

The Run Room is executor-neutral. It can show only the Runtime's typed Run,
review, validation, and receipt state; it does not turn an editor Window,
terminal, extension, or live provider session into a Project authority surface.
In particular, VS Code and the Agent Host Protocol (AHP) are not an approved
Run host or native Agent Desk integration. An **Open in editor** handoff stays
an explicit local handoff and gives the editor neither a Run Grant nor selected
Project context. Any future AHP adapter remains hard-gated by
[ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md); its live
changeset is external evidence until normal Runtime review accepts it.

## Run states

```text
queued → preparing → working → blocked → reviewing → completed
                                  ↘ failed / cancelled
```

## Review surface

The Run Room shows:

- current status and plan;
- visible messages;
- tools and browser actions;
- optional live Agent Screen for this Run, with observe, pause, redirect, and human take-over;
- permission requests;
- resource and file changes;
- for Coding Runs: Environment, logical target, attachment availability,
  frozen base revision, worktree/branch or remote target, requested Root scope,
  and validation evidence;
- artifacts;
- validation results;
- cost and provider;
- proposed Project changes;
- staged external actions.

## Visibility and handoffs

A View may render an Agent Screen: a live browser, terminal, or application
surface for one Run. It is an observation and control surface, not a security
boundary or a new canonical Project object.

An Agent Screen must not be used to embed, fork, screen-scrape, or silently
attach the VS Code workbench or Agents window. That distinct integration is
parked by [ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md), even
where another approved executor supplies an observable terminal or application
surface.

Worker-to-Worker handoffs record the sender, recipient, selected context,
delegated capability, expected outcome, and result. Delegation never broadens
the recipient's authority. See the [OpenMausBot research note](../brainstorming/12-openmausbot-local-agent-workbench.md)
for the product precedent and its limitations.

## Project diff

Example:

```text
Added
+ 12 Resources
+ 1 competitive matrix
+ 3 proposed memories
+ 2 proposed tasks

Workspace
+ Pin side-panel documentation
- Archive 8 duplicate results
~ Update Project summary

Files
~ docs/portable-project.md
+ artifacts/architecture-report.md

External actions
! GitHub issue drafted — not submitted
! Email drafted — not sent
```

The user can accept changes individually or as a safe group.

The same review surface should evolve into a **Change Set** for a Run, a
returning Outpost, an incoming Project Share, a semantic command-box change,
or a Craft update. It always
shows the source, expected base revision, selected items, conflicts, and the
resulting receipt; it never makes one source type look automatically safer
than another.

## Merge semantics

- entity additions merge by stable ID;
- text changes use diff and revision checks;
- code changes prefer Git worktrees;
- a Coding Run's worktree diff follows the normal Change Set and integration
  path; a direct human source edit instead creates an attributable local
  revision/receipt and visible repository change;
- binary changes create new versions;
- memories and decisions require explicit acceptance by default;
- external actions require commit.
- returning Outposts begin with selected additive changes; changes to existing
  records require comparison against their frozen base revision.
- Project Shares are accepted as attributed snapshots, not live cross-Project
  access.
- Team/Organization Knowledge Publications are separate, immutable
  collaboration-domain releases. A Run may propose a candidate, but publication
  selection, audience, classification, and curator approval do not merge into a
  Project through the ordinary Run review path.
- permission, Connection, automation, Craft-authority, and external-action
  changes use dedicated approval flows rather than generic merge.
- Run-produced Project Knowledge additions are source-linked Change Set items:
  a person accepts, edits, rejects, or defers them individually; indexing and
  relation candidates may be automatic, but generated Memory is not accepted
  merely because a Run completed.

A completed review creates a merge receipt containing the source, target,
actor, timestamp, target revisions before/after, item decisions, and conflict
resolutions.

## Resumption

A Run should survive UI closure. Supported runtimes can reconnect through the
native session ID of the exact Dunton-governed Run; otherwise Dunton retains
enough state to show that the Run's executor session is detached or
unrecoverable. A separately observed external session is not a Run-resumption
path and follows the read-only attachment rules in
[Re-entry Brief and Attention Inbox](04-reentry-brief-and-attention-inbox.md).

Reconnecting an exact, still-live Run after UI closure restores observation of
that Run; it is not a retry. Retrying a completed, failed, cancelled, or
blocked Run creates a new bounded Run proposal for the same safe scope with a
freshly frozen base revision where one applies. It never resumes or retargets
the historical Run.

For a Coding Run, a missing checkout/worktree/host detaches or blocks its
Runtime-local attachment without changing its durable Environment, logical
target, or frozen base revision. A replacement is selected explicitly for a new
Run or separately reviewed repair; it is never silently substituted into the
historical Run.
