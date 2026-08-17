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

The Browser's command box offers the same outcome path in a compact form. A
person can first **find** local Project Knowledge, **change** a named Project
record through a visible draft, or **ask** Dunton for a bounded answer. The
first two do not create a chat by default; the third becomes a visible Project
Thread and proceeds through the ordinary Run Grant before a model responds.

### Host expression

This is shared Project UI, not an extension-only feature. Dunton for Chrome
can place it in Project Home, the side panel, or the user-invoked HUD; Dunton
Browser renders the same scoped composer in its native Project Home, sidebar,
invoked workbench, or the knowledge-aware command box. The host never changes
its authority: it must show the Project and selected sources, then route
through context selection and a Run Grant before an executor, model, or egress
is used. In early phases the conversational path is absent rather than faked
as an available chat surface; local deterministic Project commands remain
separate from model interaction.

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

Project Memory is visible, source-backed, and reviewable. The **Project
Knowledge** library makes that Memory, its sources, Decisions, cited outputs,
and pending proposals easy to search and keep while preserving their ordinary
Project records and provenance. Direct **Keep in Project** actions save the
exact source, note, or requested statement; agent- or model-produced findings
remain reviewable proposals. Personal preferences such as a writing style are
optional and local to a Profile. Temporary Run context and browser activity are
neither automatically durable Project memory nor a global pool. People can
see, retain, reset, or refuse these layers.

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

### Share learning with a Team

When a released Project has a useful tested procedure, decision, source set,
or Artifact, the person can choose **Share learning with Team**. Dunton
prepares a candidate from selected stable Project material and names exactly
what will be published, why, to whom, with which sources, redactions, expiry,
and policy checks. A Project publisher and/or Team curator reviews it before a
new immutable Team Knowledge version exists.

This is not a Project Share and does not move the Project's original records.
The Team gains an attributable publication that other entitled Projects can
find through an explicit Knowledge Link. Team-to-Organization publication uses
the same separate, reviewed flow. Opening a Project or Team source never
injects the whole Organization/Team library into a composer or a Run.

### Export or mirror the work

**Share & sync** is the explicit place to export a portable Project, mirror a
selected knowledge/artifact scope to a destination such as Notion, or inspect
an active destination. It begins with what leaves the Project and shows a
mapping/fidelity plan before account use or an external write. The portable
package remains available even when the external view is partial. A remote edit
is a visible import/drift decision, never a silent replacement of Project work.

### Work with Project files

**Browse Project files** answers the ordinary orientation question inside
Dunton: what is in this Project, and what changed? It opens a typed,
Project-scoped file surface for one named Root at a time. Listing, searching,
previewing, comparing, and reviewing there are local interactions; they do not
select a file for a Run, model context, cloud payload, or agent filesystem
grant.

**Open project folder** is the local alternative to Share & sync. It opens the
canonical Open Project Vault in a file manager or editor and shows a compact
file health state: watching, a clean external revision, a new-file candidate,
review needed, conflict, missing file, or unavailable root. It does not make a
copy, connect an account, select model context, or create a generic “two-way
sync” promise. A person can edit a normal note in another editor; protected
semantic/authority changes remain a comparison and review.

An editor handoff is deliberately generic: it does not select VS Code, pair a
Project with an editor Window, or turn an editor/Agent Host session into a
Run, source selection, or authority grant. A distinct VS Code/AHP adapter is
parked by [ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md).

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
| Share learning with Team | knowledge-domain publication mechanics |
| Export Project / Mirror to… | provider-specific sync settings |
| Browse Project files / Open project folder / Review file changes | opaque database or generic sync jargon |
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
- [Project Knowledge](12-project-knowledge.md)
- [Scoped Knowledge Domains](13-scoped-knowledge-domains.md)
- [Project export and sync destinations](14-project-export-and-sync-destinations.md)
- [Open Project Vaults and external editing](15-open-project-vaults-and-external-editing.md)
