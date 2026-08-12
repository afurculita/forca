# Project Runtime and agent model

## Project as runtime

A Dunton Project is not only stored information. It is an active environment capable of observing events, applying deterministic rules, retrieving context, running agents, and maintaining continuity.

A Project contains:

```text
Project
├── objective and definition of done
├── instructions and policy
├── attached identities and local roots
├── resource graph
├── current Working Set
├── decisions, tasks, facts, and terminology
├── artifacts
├── live resources and monitors
├── automations and hooks
├── resident Steward
├── Worker Runs
├── attention inbox
└── audit history
```

## The resident Steward

The Steward should be conceptually always present but computationally event-driven.

### Deterministic layer

- observes tab, file, source, task, deadline, and Run events;
- executes known routing and lifecycle rules;
- updates derived status;
- wakes other layers only when required.

### Lightweight classification layer

- predicts the relevant Project;
- detects duplicates and transient resources;
- classifies resource roles;
- identifies likely relationships;
- estimates whether user attention is needed.

### Reasoning layer

- prepares re-entry briefs;
- resolves ambiguous organization;
- plans Runs;
- compares conflicting evidence;
- selects a Working Set;
- creates proposed memories, tasks, or decisions.

## Workers and Runs

A Worker exists for a bounded Run. It receives:

- an objective and definition of done;
- a base Project revision;
- selected resources and roots;
- explicit capabilities;
- identity and browser context;
- model/provider and cost constraints;
- lifecycle hooks;
- review requirements.

A Run produces:

- visible messages and status;
- tool/action log;
- file and browser changes;
- artifacts;
- proposed Project entities;
- external actions staged for commit;
- result and validation evidence.

## Browser worktrees

The conceptual browser equivalent of a Git worktree is an isolated Run context:

- separate temporary tab set;
- separate or restricted cookie/session context where possible;
- selected credentials rather than ambient access;
- independent event branch;
- reviewable Project diff;
- merge, partial merge, archive, or discard.

Irreversible external actions cannot truly merge. They follow:

```text
Research → Prepare → Preview → Commit
```

## Autonomy levels

- **Remember:** preserve user-approved Project state.
- **Suggest:** recommend organization and next actions.
- **Organize:** automatically manage local Project state.
- **Operate:** execute approved Skills and prepare outputs.
- **Autopilot:** perform narrowly authorized recurring workflows.

Default external authority should remain lower than local organizational authority.

## Interaction surfaces

The agent should not exist only as a permanent chat panel.

- **Ambient state:** icon badge or subtle status.
- **Micro-intervention:** local suggestion near relevant content.
- **Sidecar:** discussion and review beside the page.
- **Run Room:** full execution, progress, permissions, diffs, and outputs.
- **Attention Inbox:** asynchronous decisions across Projects.

## Project lifecycle

Suggested states:

```text
Inbox → Active → Waiting → Review → Done → Archived
```

A Project may also be an ongoing Area or temporary Scratch Project.

## Successful-work capture

When a procedure repeats, Dunton can propose converting it into:

- a deterministic rule;
- a hook;
- a scheduled or event-driven automation;
- a portable Skill;
- a reusable Project template.
