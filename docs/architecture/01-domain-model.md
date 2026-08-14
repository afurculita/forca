---
surface: platform
---

# Domain model

## Profile

Identity and security boundary.

```text
Profile
├── cookies and sessions
├── logins and passkeys
├── autofill
├── extensions
├── certificates
├── proxy/network policy
├── organization policy
├── credential references
├── Profile-local Connections
└── optional personal preferences and Quick actions
```

A Profile may serve many Projects. A Project may use a default Profile for MVP
routing and may add origin-specific identity bindings later. Neither condition
gives a Project or Run ambient access to the Profile.

## Project

Durable work boundary.

Core fields:

- identity and name;
- mode: Area, Project, or Scratch;
- lifecycle state;
- objective and definition of done;
- constitution/instructions;
- attached roots and provider bindings;
- resources and relationships;
- Working Set policy;
- memory, decisions, tasks, terminology, and status;
- automations, live resources, and attention;
- Runs and artifacts;
- Project Briefs, Reports, and Decks as typed Artifacts;
- enabled Crafts, Project Skills, and Quick actions;
- explicit Project Shares and optional Outpost lineage;
- portability, sensitivity, and egress policy.

## View

Device/window-specific spatial state.

- device and window identity;
- selected Project;
- open resource tabs;
- split layouts;
- selected resource;
- sidebar state;
- scroll/selection restoration where feasible;
- local-only UI preferences.

Views are exportable but optional and are not authoritative for Project membership.

## Resource

A durable item related to the Project.

Kinds include:

- web page or snapshot;
- local file or directory;
- Git repository or revision;
- application surface;
- connected SaaS object;
- conversation;
- note;
- artifact;
- task or decision reference;
- dataset, image, PDF, or media.

A Resource has state separate from kind:

```text
app | working | reference | waiting | evidence | output | transient | archived
```

## Relationship

A typed edge between Resources or other Project entities.

Recommended types:

```text
opened_from
supports
contradicts
implements
depends_on
generated_from
supersedes
blocked_by
mentioned_in
assigned_to
validates
references
```

Custom types use namespaced identifiers.

## Memory

A source-backed, scoped durable statement.

Kinds:

- fact;
- constraint;
- preference;
- terminology;
- procedure;
- status;
- summary.

States:

```text
proposed | accepted | superseded | expired | rejected
```

Decisions remain distinct records because they need alternatives, rationale, consequences, and status.

Profile Preferences are not Project Memory. They are optional local working or
writing preferences with retention and reset controls. Run Context is also
separate: it contains temporary selected material, observations, and tool
results that expire or archive with the Run.

## Run

Bounded execution branch.

- base Project revision;
- objective and definition of done;
- context selector and resource snapshot;
- runtime/agent binding;
- capabilities and budgets;
- isolation policy;
- visible events and actions;
- proposed changes and external actions;
- result and validation;
- merge/archive/discard state.

## Artifact

A generated or managed output with media type, revision, provenance, source Resources, and producing Run.

Common user-facing Artifact roles are **Project Brief**, **Report**, and
**Deck**. They share one provenance and revision model rather than separate
storage systems. A Re-entry Brief is a materialized continuity view, not a
second canonical Artifact type.

## Binding

Connection from Dunton to an external Project, conversation, repository, service object, provider runtime, MCP server, or identity. Bindings store metadata and references, never raw secrets.

A **Connection** is the Profile-local account authorization and credential
reference used at runtime. A Binding can select allowed external objects and
uses, but never contains the Connection's secret. A **Grant** is the
time-bounded permission for one Run to use a Connection through a Binding.

## Project Share

A one-way, reviewed, attributed snapshot sent from one Project to another.
It is selected durable context, not a live cross-Project capability grant.

## Outpost

A derived `Scratch` Project with a new Project ID, a frozen parent base
revision, and lineage. It has the normal Project lifecycle and no inherited
identity or authority.

## Change Set

A reviewable proposal entering a target Project from a Run, Outpost, Craft
revision, or Project Share. It records its source, expected base state,
selected changes, dispositions, conflicts, and merge receipt.

## Quick action

A Profile- or Project-scoped phrase, prompt template, or shortcut that starts
an ordinary scoped request and carries no authority of its own.

## Skill

A reusable, declared procedure with inputs, outputs, validation, and requested
capabilities. A Skill requests capabilities when it runs; it does not grant
them.

## Craft

A versioned, declarative Forgehouse capability that can provide a reusable
native surface, data model, and one or more Skills. Craft authority is always
separately approved for its Project use and any required Profile adapter.

## Automation

A trigger, conditions, actions, capability policy, and lifecycle state. Deterministic actions are preferred where possible; model-based actions declare the Run engine and budget.
