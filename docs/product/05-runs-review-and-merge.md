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
- artifacts;
- validation results;
- cost and provider;
- proposed Project changes;
- staged external actions.

## Visibility and handoffs

A View may render an Agent Screen: a live browser, terminal, or application
surface for one Run. It is an observation and control surface, not a security
boundary or a new canonical Project object.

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

## Merge semantics

- entity additions merge by stable ID;
- text changes use diff and revision checks;
- code changes prefer Git worktrees;
- binary changes create new versions;
- memories and decisions require explicit acceptance by default;
- external actions require commit.

## Resumption

A Run should survive UI closure. Supported runtimes can reconnect through native session IDs; otherwise Dunton retains enough state to show that the external session is detached or unrecoverable.
