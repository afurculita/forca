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
└── credential references
```

A Profile may serve many Projects. A Project binds one default Profile in the MVP and may add origin-specific identity bindings later.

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

## Binding

Connection from Dunton to an external Project, conversation, repository, service object, provider runtime, MCP server, or identity. Bindings store metadata and references, never raw secrets.

## Automation

A trigger, conditions, actions, capability policy, and lifecycle state. Deterministic actions are preferred where possible; model-based actions declare the Run engine and budget.
