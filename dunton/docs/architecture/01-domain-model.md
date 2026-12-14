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
├── bookmarks and the Profile Library sidecar
├── direct-search bang routes: favourites, custom, disabled
├── Profile-local Connections
└── optional personal preferences and Quick actions
```

A Profile may serve many named browsing spaces across many Projects. A space
inherits its backing Profile's identity and storage; it does not partition
them. A Project's first browser action selects or creates a space rather than
inheriting an ambient Profile. Origin-to-space rules are local browser policy,
not portable Project state. None of those facts gives a Project or Run ambient
access to the Profile.

Bookmarks are Profile-local browser data. Each deliberate bookmark is a native
Chromium bookmark plus a linked `BookmarkRecord` sidecar in the Profile
Library; a saved link becomes Project knowledge only through explicit capture
as a Resource, and Library assistance is Profile-scoped — never Steward or Run
context ([ADR-0025](../decisions/ADR-0025-profile-bookmarks-and-library.md)).

Direct-search bang routes are Profile-local browser data on the same terms. A
pinned core catalogue ships with the browser; favourites, custom routes, and
disabled routes belong to the Profile. Resolving a bang produces a URL for the
ordinary RoutePlan and creates no Project, Run, or capture record
([ADR-0026](../decisions/ADR-0026-browser-local-direct-search-bangs.md)).

## Project

Durable work boundary.

Core fields:

- identity and name;
- mode: Area, Project, or Scratch;
- lifecycle state;
- objective and definition of done;
- constitution/instructions;
- attached roots and provider bindings;
- named Code Environments, their logical Root/Binding targets, execution
  policy, and default review policy;
- resources and relationships;
- Working Set policy;
- memory, decisions, tasks, terminology, and status;
- automations and live resources;
- Runs and artifacts;
- Project Briefs, Reports, and Decks as typed Artifacts;
- enabled Crafts, Project Skills, and Quick actions;
- explicit Destination Bindings for portable export, external projection, or
  reviewed import; and
- an optional Open Project Vault configuration: declared human-facing content
  roots, their reconciliation policy, and local Vault health; and
- explicit Project Shares and optional Outpost lineage;
- later, a primary Team affiliation and explicit read-only Knowledge Links to
  entitled Organization/Team Knowledge Domains;
- portability, sensitivity, and egress policy.

Project attention is a derived, Project-local read model over named Project
facts. It is neither a portable core field nor an authority source; its
presentation and evidence contract belongs in
[Re-entry Brief and Attention Inbox](../product/04-reentry-brief-and-attention-inbox.md).

A future observed external session is a separate device-local attachment to an
external process. It contributes only source-labelled, read-only evidence to
the attention projection; it is not a Project field, Binding, View, Run, or
portable DPPS record, and it can never be promoted into a Run.

## View

Device/window-specific spatial state.

- device and Window identity, with an immutable Browser Context/named-space
  association in Dunton Browser;
- selected Project, derived from the Window's Context where applicable;
- open resource tabs;
- split layouts;
- selected resource;
- sidebar state;
- scroll/selection restoration where feasible;
- command-box mode, unsubmitted input, local lookup cards, and uncommitted
  Knowledge Change Drafts; and
- local-only UI preferences.

Views are exportable but optional and are not authoritative for Project membership.

## Open Project Vault

The **Open Project Vault** is the ordinary local directory of a canonical
Project, opened in a file manager, Obsidian, VS Code, Git, or another local
program. It is a Project storage/access mode, not a second Project, a View, a
Destination Binding, or a sync peer.

Human-facing Markdown/native files may be file-owned Resources. The Runtime
retains the mapping between a file and Project identity/provenance, observes
only declared managed roots, and reconciles a changed file against the last
accepted revision. A clean file-owned edit can form a direct local revision;
semantic/protected changes produce a Change Set; a concurrent/missing/invalid
file becomes a recovery state. DPPS v0.1 has no normative per-document Open
Vault profile, so this is a later contract rather than a claim that every
current structured record can safely be edited by any Markdown application.

## Code Environment

A **Code Environment** is a typed, named Project record for an intended code
target. It contains purpose, a logical working Root reference or external
Binding reference, allowed execution kinds, ref policy, and default review
policy. It is first-class and human-visible, but not a fifth core object or a
security boundary. It is not a Profile, named browsing space, Browser Context,
View, Root, worktree, editor configuration/Window, agent session, or sandbox.

Its **Code Environment attachment** is a Runtime-local realization: resolved
checkout/worktree/container/VM/SSH/cloud target, observed revision, and local
host, credential, and executor-discovery state. A descriptor is intent; an
attachment is neither portable Project state nor an authority grant. A Root may
serve several Environments, which provide purpose and execution policy rather
than repository ownership.

An editor or Agent Host session is not a Code Environment attachment merely
because it opens the same checkout. VS Code/AHP integration is separately
parked by [ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md); no
editor Profile, Window, session, terminal, credential, or host identifier is a
portable Project field or authority boundary.

For a local-like code-changing Environment, v1 declares exactly one writable
working Git Root. It may name purpose-labelled auxiliary Roots, but those are
read-only and become available to a Coding Run only when its Run Grant names
them. A remote or cloud target is an explicit repository/branch/pull request/
workspace Binding and receives no local Root authority by its Project
association.

A native direct human source edit is a Runtime-mediated filesystem operation,
not a Coding Run. It needs a dedicated Code Root write/reconciliation contract
before shipping: named attachment and Root, relative path, expected revision,
actor, selected write mode, Git base/diff handling, and conflict/recovery path.
The existing Open Project Vault contract guides that work but does not yet make
arbitrary source files direct-editable.

## Resource

A durable item related to the Project.

Kinds include:

- web page or snapshot;
- local file or directory;
- Git repository or revision;
- application surface;
- connected SaaS object;
- conversation (**Thread** in the product UI);
- note;
- artifact;
- task or decision reference;
- dataset, image, PDF, or media.

A Resource has state separate from kind:

```text
app | working | reference | waiting | evidence | output | transient | archived
```

### Thread

A Thread is a conversation Resource. Provider-backed Threads retain an
external locator and provenance; provider Project membership is represented by
an explicit Binding rather than by a browser Profile or provider-owned
canonical state. A local View contains one or more browser tab instances that
may present a Thread; their placement is device-local, and closing one never
changes the Resource. A command-box local lookup does not create a Thread; a
model-backed command conversation creates or resumes one and invokes a
bounded Run for each managed continuation.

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

### Project Knowledge

Project Knowledge is a derived, searchable Project read model over Resources,
Memory, Decisions, Tasks, Artifacts, cited Run output, and Relationships. It
does not introduce a second canonical entity or a global memory pool. Full-text,
semantic, graph, duplicate, and freshness indexes are rebuildable local state;
the portable records and their provenance remain authoritative. A Run may use
only its visible selected Knowledge references through its Run Grant.

An externally edited Markdown file may contribute a changed file Resource and
local index result after reconciliation. Its prose is still evidence, not an
accepted Memory/Decision/Task or agent instruction until the person takes the
appropriate direct-save or review action.

### Knowledge Change Draft

A View-local typed preparation of a person's command before durable change.
It resolves a target entity, expected base revision, sources, intended
operation, and policy/review requirements. The Runtime converts it to an exact
direct record write with a receipt or to a Change Set; it is not a new
canonical memory entity or a generic mutable knowledge object.

### Knowledge Domain

A later collaboration-owned collection of knowledge for an Organization or
Team. A Knowledge Domain is distinct from Profile, Project, View, and Run:
Organization/Team membership and domain policy are control-plane facts, while
the domain owns approved shared publication versions. Project Knowledge remains
the Project-owned library over portable Project records.

A Project may have a primary Team affiliation for defaults and explicit
read-only **Knowledge Links** to entitled Organization or Team domains. A Link
allows discovery/read under policy; it is not a credential, named browsing
space, origin-to-space rule, provider Connection, source-Project handle, or
Run authority.

### Knowledge Publication

A one-way, reviewed, immutable publication version that promotes selected
knowledge from a Project to a Team, or from a Team to an Organization. It
retains source revisions/hashes, provenance, classification, audience,
retention, publisher/curator receipts, and supersession/withdrawal state. It
creates a new owned shared version; it never changes the Project source record
in place.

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

A **Coding Run** is an ordinary bounded Run for code work. Its durable record
names its Code Environment, logical working target, exact frozen base revision,
isolation mode, executor, requested capabilities, validation plan/results, and
permitted returned external references. The Runtime-local execution record may
use the selected attachment. By default a code-changing local Run uses a fresh
Git worktree and a branched review path; a worktree prevents Git collisions,
not process, network, or filesystem compromise.

Every automated code-changing filesystem action names both a Code Environment
attachment and a bounded Run Grant. Every browser action originates from a
named browsing space; a Worker's code-changing browser action additionally
names its execution Browser Context and Run Grant, and a human-Profile access
also names the leased target. Neither a Run Browser Context nor a Code
Environment attachment is an ambient substitute for those separate grants.

The executor field is intentionally protocol-neutral. AHP live-session state
and external changesets remain external evidence unless a future approved
adapter maps them through the normal Runtime validation, Run, Change Set, and
receipt path; [ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md)
currently parks that proposal.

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

A portable repository target is a logical Root reference or a `repository`
Binding reference. Its Binding identity is a named public provider and that
provider's transport-neutral, provider-scoped repository ID, never a clone
URL. A policy-permitted public browse URL is normalized HTTPS display metadata
only, without userinfo, password, query, fragment, or non-default port.
Clone/remotes, including SSH and scp-like forms, private endpoint/host data,
transport options, and credential references stay Runtime-local attachment
data. Without a safe provider-scoped identity, portable state retains only the
Root reference and an optional content fingerprint; reconnect requires explicit
local repair. A repository Binding cannot carry `secret_ref`, and a generic
Binding URL cannot substitute for this typed repository identity.

### Destination Binding and Projection

A **Destination Binding** is a user-facing Binding for an external export,
mirror, or import target. It selects a source scope, adapter, target object,
mapping/profile version, direction, permitted content categories, and policy;
it records receipts and recovery without carrying a credential. A destination
usually uses `service_object` + `projection`. Only a DPPS-aware target with
stable revisions, tombstones, conflicts, and deletion semantics can use
`sync_remote` + `sync_peer` and offer bidirectional reconciliation.

A **Projection** is the outward representation created from a frozen Project
revision. It may be less expressive than the Project and must identify each
item as exact, transformed, reference-only, redacted, or omitted. Remote edits
are drift or an explicit import proposal; they never silently overwrite or
delete the canonical Project.

The canonical Open Project Vault is not a `folder` Projection. A folder used
as a separate remote/shared destination is a Projection; a change made to the
canonical locally attached Vault file uses local reconciliation instead of
remote-drift import rules.

## Project Share

A one-way, reviewed, attributed snapshot sent from one Project to another.
It is selected durable context, not a live cross-Project capability grant.

Project Share is deliberately distinct from Knowledge Publication: a Share
copies selected material into a target Project, while a Publication makes a
version available from an Organization/Team domain to entitled linked Projects.

## Outpost

A derived `Scratch` Project with a new Project ID, a frozen parent base
revision, and lineage. It has the normal Project lifecycle and no inherited
identity or authority.

## Change Set

A reviewable proposal entering a target Project from a Run, Outpost, Craft
revision, Project Share, or semantic command change. It records its source, expected base state,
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
