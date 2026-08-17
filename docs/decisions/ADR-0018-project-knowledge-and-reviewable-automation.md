# ADR-0018: Make Project Knowledge a curated, indexed surface with reviewable automation

- **Date:** 2026-08-16
- **Status:** Accepted, later-stage

## Context

Dunton must make the useful memory of a Project easy to find and easy to add
while a person is asking a question, searching, reading, or reviewing agent
work. A separate opaque "AI memory" store would make the product feel clever
at the cost of ownership, provenance, and correction. It would also blur the
boundaries between a Project, a Profile, a live View, and a Run.

DPPS already has the durable ingredients: Resources, source-backed Memories,
Decisions, Tasks, Artifacts, Relationships, Runs, Change Sets, and Events.
It does not need a second canonical database merely to offer a knowledge-base
experience.

## Decision

### Project Knowledge is a derived Project surface

Each Project has a **Project Knowledge** surface (the everyday label may be
**Knowledge**). It is a searchable, browsable read model over that Project's
existing durable records:

- Resources and their provenance are the source library;
- accepted Memory contains reviewed, atomic statements;
- proposed Memory and Change Sets form the Knowledge Inbox;
- Decisions, Tasks, Project Briefs, Reports, Decks, and cited Run outputs add
  their existing durable meaning; and
- typed Relationships make sources and statements navigable.

Local full-text, vector, graph, duplicate, and freshness indexes are
rebuildable caches or materialized views. They are not the only copy of the
knowledge, a new portable entity, or a global cross-Project pool.

### Keeping something must be obvious and low-friction

Every relevant surface offers a plainly labelled **Keep in Project** action.
It says exactly which of these will happen before the Runtime writes:

| Person's intent | Durable result |
| --- | --- |
| Keep this source or selected excerpt | An explicitly captured Resource with provenance and a receipt. |
| Save a note | A `note` Resource owned by the selected Project. |
| Remember this finding, constraint, term, procedure, status, task, or decision | A source-linked proposed entity in the Knowledge Inbox; a direct, user-authored Project Memory instruction may accept the exact statement with a visible receipt and undo. |

A direct human action may create the requested source or exact statement. An
agent-generated claim, provider content, or inferred interpretation never
becomes accepted Memory merely because it was useful-looking.

### Automate preparation and maintenance, not truth or authority

The Runtime may automatically and locally normalize metadata, build/rebuild
indexes, identify duplicate or related candidates, retain source links,
calculate freshness, and prepare compact re-entry views after an explicit
capture or accepted change. It may also stage source-backed proposals for
facts, constraints, terminology, status, tasks, relationships, or
supersession.

Semantic acceptance, deletion/archive, Decision acceptance, Project Brief
edits, cross-Project sharing, external publication, new automation policy,
and any model/connector egress remain reviewable user choices. A recurring or
model-based automation must have an explicit Project policy and execute as a
bounded Run with its normal Connection → Binding → Run Grant path where one is
needed. Its outputs are proposals or Change Sets, not silently accepted
knowledge.

### Retrieval stays selected and Project-scoped

Local retrieval can rank relevant Project Knowledge for a person or prepare a
candidate context set. Before material is given to a model, provider-backed
Thread, external executor, or Run, the selected items and resulting egress
remain visible and are governed by the ordinary Run Grant and review rules.
Opening a Thread, typing a search, browsing history, or connecting an account
does not harvest data into Knowledge or grant it to a model.

### No DPPS core-format change in this decision

This decision deliberately reuses the existing DPPS records and provenance
rules. It introduces a read model and interaction contract, not a
`knowledge_base` primitive. A future portable automation feature that needs
new engine, budget, output-disposition, approval, or receipt fields must make
a separate DPPS schema, examples, validator, changelog, and migration change.

## Consequences

- Project Knowledge can be immediately useful even before a provider, agent
  runtime, or cloud egress is enabled: capture, notes, source search, and
  review work locally.
- The UI has one predictable place to find what a Project knows, what is
  pending review, and why a statement is believed.
- Automation reduces clerical work without silently promoting untrusted web
  text, model output, or account data into durable truth.
- Knowledge does not cross Project, Profile, provider, or executor boundaries
  unless an existing explicit Share, capture/import, Run path, or later
  attributable Knowledge Publication/Link permits it. A shared-domain reference
  is still not ambient model context.

## Related

- [Project Knowledge](../product/12-project-knowledge.md)
- [Context and capability layers](../architecture/10-context-and-capability-layers.md)
- [DPPS Memory, Decisions, and Tasks](../specs/dpps-v0.1/06-memory-decisions-tasks.md)
- [Project workbench copilot](../product/11-project-workbench.md)
- [ADR-0019](ADR-0019-scoped-knowledge-domains-and-publication.md)
