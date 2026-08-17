---
surface: platform
---

# Project experience

## Primary experience

Switching Projects should feel no heavier than switching Arc Spaces.

The user clicks an icon, swipes, uses a numeric shortcut, or invokes the command bar. Dunton immediately restores the latest View and Working Set.

If the Project was dormant, a small dismissible re-entry brief appears without blocking browsing.

The shell uses familiar browser conventions: tabs and history for immediate
navigation, pinning and a spatially stable Project rail for durable work, and a
command bar for jumping. On every switch, the Project identity, selected
context and local roots, and active Runs or reviewable results remain legible;
the user should not need to reconstruct which chat or window owns the work.

## Project sidebar

```text
DUNTON BROWSER                                      ● 2

APPS
GitHub
Notion
Figma

WORKING SET
Workspace architecture
Chromium component extensions
project-runtime.ts
Portable Project Spec

RUNS
✓ Competitive research                    Review
● Extension prototype                     Working
! Naming decision                         Naming decision requested
```

The sidebar should not expose the full resource graph by default.

The attention marks use the five-state Project contract in
[Re-entry Brief and Attention Inbox](04-reentry-brief-and-attention-inbox.md).
`✓` renders only for `result ready`: a Runtime-confirmed terminal Run plus an
addressable Change Set or Artifact with a receipt validated against the
expected revision. An agent completion claim alone is not enough. A blocked or
unverified item instead names its reason and last verified time under
`! decision required`.

## Project Home

Project Home is available when the user needs depth. It contains:

- objective and current status;
- definition of done;
- re-entry brief and timeline;
- Working Set and saved resources;
- Project Knowledge: searchable sources, accepted memories, cited outputs, and
  a review inbox for proposed findings;
- later, clearly labelled Organization/Team knowledge sources available through
  explicit Knowledge Links, with no implicit import or model context;
- decisions, tasks, and blockers;
- local roots and connected services;
- the Open Project Vault: open folder/editor actions and a compact health fact
  for file changes, review, conflict, or missing-file recovery;
- Runs and artifacts;
- automations and Skills;
- Project permissions and egress;
- portable export/import plus provider and Destination Bindings, with clear
  external-mirror receipts and recovery rather than a hidden sync toggle.

Its front door is outcome-led: **Ask Dunton — What needs to move forward?**
In Dunton Browser, the command box can also begin that work: it clearly enters
Project Knowledge mode to find local evidence, draft a precise change, or
prepare a scoped conversation. The composer shows the current Project and
selected sources. It can suggest preparing a Project Brief, writing an update,
creating a Deck, comparing selected sources, or making successful work
repeatable. It must not imply that all browser activity, accounts, or Projects
are ambient context; a model-backed exchange becomes a visible Thread and
bounded Run only after context/Grant review.

## Project modes

- **Area:** ongoing context such as Work or Personal.
- **Project:** goal-driven and potentially completable.
- **Scratch:** temporary comparison or investigation that can be promoted or archived.

An **Outpost** is a derived Scratch Project for a durable alternative
direction. It can later be kept, archived, or brought home through a review of
selected discoveries. A normal bounded agent experiment should remain a Run.

The UI should infer sensible defaults and avoid forcing taxonomy during capture.

## Open Project Vault

The Project folder is a normal, local, editable Vault—not a detached export.
Project Home makes **Open project folder**, **Open in editor**, **New note**,
and **Review file changes** easy to find. A file manager or editor handoff does
not connect an account, select model context, or grant an agent any authority.

When another program changes a declared Project file, Dunton makes the result
specific: a clean note revision, a new-file candidate, a protected change that
needs review, a conflict, a missing file, or a root that needs reconnection.
The person never needs to guess whether a message about “sync” refers to the
local Vault or to a remote destination.

## Project state

Suggested lifecycle:

```text
Inbox → Active → Waiting → Review → Done → Archived
```

A waiting Project can declare a condition such as a reply, PR status, date, price, source change, or Run completion.

## Desired emotional quality

- calm;
- spatially memorable;
- immediate;
- trustworthy;
- quietly intelligent;
- more capable than Arc without feeling more complicated.
