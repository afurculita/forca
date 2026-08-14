---
surface: platform
---

# Outcome-led Project Home

## The front door

People do not arrive wanting to manage a taxonomy of tools, memory, skills,
and extensions. They arrive wanting their work to move forward. Project Home
therefore starts with a scoped composer:

```text
Ask Dunton — What needs to move forward?
Kitchen renovation · 3 selected sources

[ Prepare a Project Brief ] [ Write an update ] [ Create a Deck ]
[ Compare selected sources ] [ Make this repeatable ]
```

The scope line is as important as the prompt. By default Dunton uses the
current Project and material the person selected. It does not promise that all
accounts, browsing history, or every other Project are silently in context.

## Work products

The familiar outcomes are presented plainly, while Dunton stores them as
normal versioned Artifacts:

- **Project Brief** — the current shared understanding of the Project:
  objective, status, selected decisions and constraints, open items, and
  supporting material.
- **Report** — a time- and audience-specific update or synthesis.
- **Deck** — a presentation assembled from selected Project material.

A Project Brief is the center of continuity. It helps a person re-enter work,
gives a Run a concise starting point, is the default thing to Share with
another Project, and is the base material for a Report or Deck. It is
source-backed and versioned—not an opaque chat summary.

The brief shown after an interruption is a lighter **Resume** surface (called
the Re-entry Brief in existing documentation). It explains what changed and
the best next action; it does not replace the durable Project Brief.

Every work-product flow follows the same calm review sequence:

```text
selected Project context + selected sources
  → draft
  → inspect content, citations, sources, and destination
  → save as an Artifact
  → revise, supersede, archive, export, or publish
```

Publishing or a connected-service write continues to use Draft → Preview →
Commit.

## Make reuse feel natural

Rather than asking someone to decide whether they need a tool, prompt, skill,
or plugin, Dunton asks whether a successful action should be kept:

> **Make this repeatable**

It proposes the smallest useful form:

- a **Quick action** for a saved phrase or prompt shortcut;
- a **Skill** for a bounded repeatable procedure;
- a **Craft** for a reusable Dunton capability with a lasting native surface,
  data model, or later automation.

**Forgehouse** is the place that makes and manages Crafts. The common action
is **Add to Projects**, not a technical install ritual. Most local Crafts can
be added directly to selected Projects. If a Craft genuinely needs a browser
identity, connected account, or Profile-local setting, Dunton asks for the
relevant Profile at that point and shows the separate approval.

Forgehouse and Crafts are deliberately very late. Early Dunton should offer
the first two choices—Quick actions and declarative Skills—without requiring a
Craft system or exposing authoring as a core workflow.

## Connections and memory without surprise

The settings surface calls accounts and apps **Connections**, not Tools. A
Connection being available in a Profile does not mean the current Project—or
an agent—can use it. The person explicitly chooses relevant Project objects,
then grants a particular Run the narrow action it needs.

Project Memory is visible, source-backed, and reviewable. Personal preferences
such as a writing style are optional and local to a Profile. Temporary Run
context and browser activity are neither automatically durable Project memory
nor a global pool. People can see, retain, reset, or refuse these layers.

## Compose Projects without leaking them together

### Share with a Project

The person chooses a Project Brief and selected material, sees precisely what
will cross the boundary, and sends a one-way snapshot. The target Project
accepts an attributed copy. This is not a hidden live link, and it never moves
credentials, browsing state, connection authority, or access to the source
Project.

Later, a person may choose to follow newly published updates; each direction
is still explicit and each update is reviewable.

### Try a different direction

This creates an **Outpost**: a clearly marked, derived Scratch Project based
on the current Project's frozen revision. It is for a durable experiment, not
a tiny detour that a normal Run can handle. The Outpost begins safely, without
copied identity, credentials, active automations, or browser state.

### Bring discoveries home

Dunton presents a review of selected additions, evidence, and proposed
memories or decisions from the Outpost. The person can accept only what is
useful, keep the Outpost independent, or archive it. Dunton never suggests
that an experiment's policies, permissions, Craft changes, external actions,
or edits to existing records can be merged without a focused comparison.

## A Village Map, when useful

A Project Family Map can show how Projects relate: parent and Outpost,
incoming and outgoing Shares, enabled Crafts, and pending reviews. It helps a
person orient themselves across a village of work, but it never causes related
Projects to become implicit context.

## Language guide

Prefer these phrases in everyday UI:

| Say | Avoid making the person learn |
| --- | --- |
| Make a helper | Craft authoring or extension build |
| Add to Projects | install and enablement jargon |
| Share with a Project | bridge or cross-project graph |
| Try a different direction | fork taxonomy |
| Bring discoveries home | merge mechanics |
| Resume | re-entry implementation language |

The precise terms—Craft, Project Share, Outpost, Change Set, Connection,
Binding, and Grant—remain available in details, review panels, exports, and
documentation where clarity matters.

## Related

- [Project experience](00-project-experience.md)
- [Re-entry Brief and Attention Inbox](04-reentry-brief-and-attention-inbox.md)
- [Context and capability layers](../architecture/10-context-and-capability-layers.md)
- [Project composition](../architecture/09-project-composition.md)
- [Forgehouse](../architecture/08-workshop.md)
