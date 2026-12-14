---
title: Code Environment and Coding Run Model
type: rfc
surface: platform
status: accepted-as-adr-0023
date: 2026-08-17
review: claude-accepted-model-direction
series: RFC-0001
---

# RFC-0001a: Code Environment and Coding Run Model

> **Disposition:** Accepted as
> [ADR-0023: Model Code Environments and bounded Coding Runs](../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md).
> This RFC is retained as the reviewed proposal; ADR-0023 is the normative
> model decision. It does not by itself add a DPPS schema or implementation
> contract.

## Scope

This RFC defines the durable model and authority boundary for code work in a
Dunton Project. It covers Code Environments, Runtime-local attachments, Coding
Runs, Roots, direct code mutation, browser use by a Coding Run, and trust /
provenance requirements.

It deliberately does **not** define a Files or Changes user interface, a
workbench rail layout, a VS Code integration, or an Agent Host Protocol (AHP)
adapter. The native-file/review portion was accepted through ADR-0010,
ADR-0022, and ADR-0023; the separate VS Code/AHP exploration remains parked by
[ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md).

## Context

Dunton already names Git repositories, worktrees, Roots, agent Runs, diffs,
outputs, provenance, and local Runtime responsibilities. What is missing is a
human-visible, durable way to name the intended code target of a Project and
to bind a bounded Run to it without confusing:

- a Project with a repository;
- a Root with a temporary worktree;
- a live agent session with a durable Project record;
- an editor configuration or Window with a Project authority boundary; or
- Git worktree isolation with a security sandbox.

The Runtime already owns Root attachment, containment, file operations,
revision checks, Git/worktrees, and agent-process management. This RFC gives
those capabilities a precise Project-level model; it does not widen them.

## Decisions

### 1. Code Environment is a typed Project record, not a core primitive

A **Code Environment** is a named Project record for an intended code target:
its purpose, declared Root references, repository/ref policy, allowed execution
kinds, and default review policy. It is first-class and human-visible, but it
is not a fifth core object or a security boundary.

The Profile, Project, View, and Run model remains unchanged. A Code Environment
is not a Profile, named browsing space, Browser Context, View, Root, worktree,
editor configuration/Window, agent session, or sandbox. A Root can be referenced by
several Environments; an Environment supplies purpose and execution policy, not
ownership of the repository.

```text
Project
  ├─ Code Environment descriptor
  │    └─ Code Environment attachment (Runtime-local)
  │          └─ checkout / worktree / container / remote target
  └─ Coding Run
       ├─ exact Root + revision + capabilities
       ├─ executor
       ├─ validation evidence
       └─ reviewed Change Set → merge, discard, or receipt
```

### 2. Intent is separate from local realization

The descriptor contains only portable-policy-permitted intent:

```text
CodeEnvironment
  id, projectId, name, purpose
  workingTarget: logical Root reference | external Binding reference
  auxiliaryRootRefs[] (local-like target only; read-only in v1)
  allowed execution kinds / default review policy
  repositoryBindingRef? / allowed ref policy
```

A **Code Environment attachment** is Runtime-local realization:

```text
CodeEnvironmentAttachment
  environmentId, attachmentId, availability
  resolved paths and exact checkout/worktree/container/VM/SSH/cloud target
  current observed revision and host/endpoint reference
  credential reference and opaque local executor-discovery state
```

Absolute paths, raw endpoints, tokens, terminal contents, editor user-data
identifiers, browser identity, and credentials remain local. The attachment's
observed revision may change; a Coding Run freezes the base revision it began
from. A durable Run retains the Environment id, logical Root or external
Binding reference, frozen revision, isolation mode, and external reference as
permitted—not an attachment id, local path, host-discovery value, or credential
handle.

DPPS v0.1 does not gain a Code Environment schema in this RFC. The first
implementation may keep the descriptor Runtime-local while an ADR decides its
portable form, schema, examples, migration, and validation together.

For a portable repository target, the descriptor uses either a logical Root
reference or a typed `repository` Binding reference. A repository Binding's
canonical identity is its named public provider and that provider's
transport-neutral, provider-scoped repository id; it is not a clone URL. A
public browse URL is optional, policy-permitted display metadata only. It must
be a normalized HTTPS URL for that identity and contain no userinfo, password,
query, fragment, or non-default port. Clone/remotes—including HTTPS, SSH, and
scp-like forms—private endpoint or host data, transport options, and credential
references remain Runtime-local attachment data. A repository Binding must not
carry `secret_ref`; a generic Binding URL cannot stand in for this typed
identity. If no safe provider-scoped identity exists, portable state retains
only the Root reference and an optional content fingerprint; reconnect requires
explicit local repair.

### 3. One working Root per Coding Run; auxiliary Roots are explicit and read-only

For a local-like target, a code-changing Environment has exactly **one declared
writable working Git Root**. It may declare zero or more auxiliary Roots, each
with a purpose, but every auxiliary Root is read-only in v1. A Coding Run
resolves one execution attachment and one working Root; an auxiliary Root is
available only when explicitly named in its Run Grant.

For a cloud/remote target, the working target is an explicit repository,
branch, pull request, cloud-workspace, or equivalent Binding—not an implied
local Root. It receives no local Root grant by proximity to the Project or a
local attachment.

This is a deliberate v1 limit. It makes a writable target, base revision, diff,
and merge path unambiguous without pretending that a Project is a single-
repository workspace. A task that must write another Root uses a separate
Environment or a separately reviewed future multi-Root contract.

### 4. A Coding Run is an ordinary bounded Run

A **Coding Run** is an existing Run whose purpose is code work. Its durable
record names its Environment, logical working target, exact frozen base
revision, isolation mode, executor, requested capabilities, validation
plan/results, and returned external references. The Runtime-local execution
record may additionally name the selected attachment.

- Default code-changing mode is a fresh Git worktree with a branched review
  path.
- Direct writes to a primary checkout require an explicit, visible choice for
  a small interactive task.
- A worktree prevents Git collisions; it is not a process, network, or
  filesystem sandbox.
- A remote or cloud Run is a distinct target. It receives no local Root, local
  terminal, local editor context, browser access, or credentials by implication.
- Git commit, pull request creation, merge, deploy, and every other external
  write remain separately staged and approved.
- If a checkout moves, a worktree disappears, or a host becomes unavailable,
  its attachment and affected Run become detached or blocked. They are never
  silently retargeted to another Root or host.
- Retiring an Environment preserves historical Run references but blocks new
  Runs. Removing or losing an attachment detaches affected Runs; an explicit
  repair may attach a replacement, but it never silently points a historical
  or active Run at another checkout or host.

### 5. Direct human edits in code Roots require a dedicated write contract

Dunton does not make an external editor the gateway to an attached local code
file. A person may make an ordinary supported text edit through Dunton in the
selected working Root without creating a Coding Run.

That edit is a Runtime-mediated direct human filesystem edit. It records the
attachment, Root, relative path, expected revision, actor, and selected write
mode; it then follows containment, revision, reconciliation, conflict, and
receipt rules. It neither grants an agent access nor directly changes protected
Project state.

The existing Project-Vault field-ownership and reconciliation policy is the
governing pattern, but not yet a complete code-Root specification: its direct
write examples concern file-owned notes and low-risk Markdown Artifacts. Before
native code editing ships, Dunton needs a Code Root write/reconciliation contract
that distinguishes ordinary repository content from Runtime-owned metadata,
records Git base/diff state, and routes protected, binary, bulk, conflicting,
or branched changes to the appropriate review or recovery path.

A direct human source edit produces an attributable local revision/receipt and
visible repository change; it is not automatically a semantic Project Change
Set. A Coding Run's worktree diff continues to use the normal Change Set and
integration path.

### 6. Browser and filesystem authority stay conjunctive and explicit

The governing conjunction is:

> **Every browser action originates from a named browsing space. A Worker's
> code-changing browser action additionally names its execution Browser Context
> and bounded Run Grant; where it accesses a human Profile, it additionally
> names the particular leased target. Every automated code-changing filesystem
> action names both a Code Environment attachment and a bounded Run Grant.
> Every direct human filesystem edit is recorded against a named attachment and
> Root and follows the Runtime's visible reconciliation and review path.**

A restricted or disposable Run Browser Context is an execution target, never an
ambient substitute for a named source space. A named source space does not
grant its Profile, session, browser storage, or browser capability to a Coding
Run. Likewise, a Code Environment attachment is not browser authority, and a
browser-space route is not filesystem authority.

### 7. Trust, provenance, and context remain bounded

Before a Coding Run begins, the person can review:

- Environment and selected attachment;
- working Root, base revision, branch/worktree or remote target;
- executor and whether it is local, remote, or cloud-hosted;
- file read/write, command, network/egress, credential, browser, and external
  write capabilities; and
- validation plan and expected integration/review path.

Attaching a Root never makes its content automatic model context. Selected
Project Knowledge, sources, tasks, and Resources still enter a Run through an
explicit Run Grant and egress policy. A file name, diff, terminal output,
repository metadata, or local search result is not automatically Project
Knowledge, cloud payload, global-Agent-Desk content, or model context.

An external harness changeset, where one exists, is evidence only. It can
inform a Dunton Change Set after Runtime revision and policy validation; it is
never itself an accepted Change Set, merge, or receipt.

## Consequences

### Benefits

- A person can name code targets by purpose without equating a repository,
  editor session, or Chrome identity with a Project.
- Parallel work is legible: each Coding Run has an exact attachment, Root,
  revision, isolation choice, and review path.
- Local, remote, cloud, worktree, and browser authorities are visible rather
  than ambient.
- The model permits native Project file inspection without turning file access
  into unrestricted agent access or a generic disk browser.

### Costs and proof debt

- Code Environment introduces a two-layer descriptor/attachment lifecycle and
  later DPPS design, migration, validation, retention, and recovery work.
- The Runtime needs proof of attachment identity, Root containment, revision
  integrity, worktree lifecycle, direct-write classification, and no silent
  retargeting.
- Worktrees must never be advertised as a sandbox; container, VM, remote-host,
  process, network, and credential claims need independent host proof.
- A future native source editor cannot borrow the authority of a file preview;
  it needs a separately specified write and recovery contract.

## Related

- [Dunton Project Constitution](../DUNTON.md)
- [ADR-0004: Profile, Project, View, and Run](../decisions/ADR-0004-profile-project-view-run.md)
- [ADR-0007: Native Runtime and capability broker](../decisions/ADR-0007-native-runtime-and-capability-broker.md)
- [ADR-0008: Integrate agent harnesses](../decisions/ADR-0008-integrate-agent-harnesses.md)
- [ADR-0012: Profile-bound Browser Contexts and routing](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [Local Runtime](../architecture/03-local-runtime.md)
- [Permissions, security, and egress](../architecture/05-permissions-security-and-egress.md)
- [Open Project Vault](../sitemap/browser/26-open-project-vault.md)
