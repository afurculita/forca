# ADR-0023: Model Code Environments and bounded Coding Runs

- **Status:** Accepted, later-stage
- **Date:** 2026-08-17

## Context

Dunton already has Project Roots, Git repositories and worktrees, bounded
Runs, reviewed Change Sets, and a local Runtime. It lacks a durable,
human-visible way to name the intended code target of a Project and to bind a
person's or agent's code work to it without confusing:

- a Project with a repository;
- a Root with a temporary checkout or worktree;
- a live agent session with a durable Project record;
- an editor configuration or Window with a Project authority boundary; or
- a Git worktree with a security sandbox.

The gap matters for local, remote, and cloud code work alike. A Project may
have several repositories or targets, while any one code-changing Run needs an
unambiguous working target, revision, authority, and review path. Existing
portable raw Git-remote hints also cannot serve as this identity: they can
include userinfo, credentials, private hosts, or transport-specific details.

## Decision

### Code Environment is a typed Project record

A **Code Environment** is a named, human-visible Project record for an
intended code target: its purpose, declared Root or repository references,
allowed execution kinds, and default review policy.

It is not a fifth core object, a Profile, a named browsing space, a Browser
Context, a View, a Root, a worktree, an editor configuration or Window, an
agent session, a sandbox, or an identity/security boundary. A Root may be
referenced by several Code Environments; the Environment contributes purpose
and execution policy, not ownership of the repository.

### Separate portable intent from Runtime-local realization

A Code Environment descriptor carries only portable-policy-permitted intent:
its Project identity, name and purpose, a logical working Root reference or an
external Binding reference, declared read-only auxiliary Roots, allowed
execution kinds, and review/ref policy.

A **Code Environment attachment** is the Runtime-local realization of that
descriptor. It may contain resolved local paths, checkout/worktree/container,
VM, SSH, or cloud target details; observed revision; local host/endpoint;
credential reference; and opaque executor-discovery state. Those details,
along with browser identity, terminal contents, and editor user-data
identifiers, are never portable Project state.

An attachment's observed revision can change. A Coding Run freezes the base
revision from which it began. Its durable record retains the Code Environment,
logical working target or external Binding, frozen revision, isolation mode,
requested capabilities, validation evidence, and policy-permitted external
references—not an attachment id, local path, host-discovery value, or
credential handle.

DPPS v0.1 gains no Code Environment schema through this ADR. A future DPPS
evolution must introduce its schema, examples, migration, validator,
conformance tests, retention, and recovery behavior together; this data must
not be smuggled into `metadata` or an extension field.

#### Repository identity is credential-free and transport-neutral

A portable repository target is either a logical Root reference or a typed
`repository` Binding reference. A repository Binding's canonical identity is
its named public provider and that provider's transport-neutral,
provider-scoped repository id; it is not a clone URL. A public browse URL is
optional, policy-permitted display metadata only. It must be a normalized HTTPS
URL for that identity and contain no userinfo, password, query, fragment, or
non-default port.

Clone/remotes—including HTTPS, SSH, and scp-like forms—private endpoint or host
data, transport options, and credential references remain Runtime-local
attachment data. A repository Binding must not carry `secret_ref`; repository
credentials and SSH-key selection belong only to the local attachment or to a
Profile-local Connection used through a bounded Run Grant. If no safe
provider-scoped identity exists, portable state retains only the Root reference
and an optional content fingerprint; reconnect requires explicit local repair.
A self-hosted or private forge therefore has no portable repository identity
today; the later provider-host registry must decide whether explicitly
user-declared providers may join it. The generic Binding URL field cannot
stand in for this typed identity.

The current `roots.json` `relocation.git_remote` value is a legacy relocation
hint, not a canonical Code Environment repository identity. A later DPPS
evolution must replace or deprecate that use with the typed repository
reference, including safe legacy import/redaction rules and URI parsing against
a provider-host registry rather than a regular-expression check alone.

### One writable working Root per Code Environment and Coding Run

For a local-like target, a code-changing Code Environment has exactly one
declared writable working Git Root. It may declare zero or more auxiliary
Roots, each with a purpose, but every auxiliary Root is read-only in v1. A
Coding Run resolves one execution attachment and one working Root; an auxiliary
Root is available only when explicitly named in its bounded Run Grant.

For a cloud or remote target, the working target is an explicit repository,
branch, pull request, cloud-workspace, or equivalent Binding—not an implied
local Root. It receives no local Root grant merely because it belongs to the
same Project or has a nearby attachment.

This deliberate v1 limit makes the writable target, base revision, diff, and
merge path unambiguous. A task that must write another Root uses a separate
Code Environment or a separately reviewed future multi-Root contract.

### Coding Runs use the existing Run lifecycle

A **Coding Run** is an ordinary bounded Run whose purpose is code work. It
names its Code Environment, logical working target, frozen base revision,
isolation mode, executor, requested capabilities, validation plan/results, and
policy-permitted external references. The Runtime-local execution record may
also name its selected attachment.

- The default code-changing mode is a fresh Git worktree with a branched review
  path.
- A direct write to a primary checkout requires an explicit, visible choice for
  a small interactive task.
- A worktree prevents Git collisions; it is not a process, network,
  filesystem, or credential sandbox.
- A remote or cloud Run receives no local Root, terminal, editor context,
  browser access, or credentials by implication.
- Git commit, pull-request creation, merge, deploy, and every other external
  write remain separately staged and approved.

| Lifecycle event | Required state and behavior | Recovery |
| --- | --- | --- |
| Attachment is available | New Coding Runs may resolve its declared target after grant and review. | Start a bounded Run with a frozen base revision. |
| Checkout moves, worktree disappears, attachment is removed, or host becomes unavailable | The attachment and any affected Run become detached or blocked. Historical evidence remains intact; the Runtime does not silently retarget the Run. | A person may explicitly attach a replacement for future work. A detached Run remains attributable to its original target and must be restarted or explicitly repaired under a visible review path. |
| Code Environment is retired | New Coding Runs are blocked; the descriptor, Runs, diffs, validation evidence, and receipts remain available as history. | Explicitly restore or create a new Environment; never revive it by an ambient checkout. |
| Attachment is repaired | The replacement is a new local realization, not a rewrite of historic Run provenance. | Select it visibly for a new Run or a separately reviewed repair; it never becomes an invisible substitute for the original target. |

### Direct human edits require a distinct Code Root write contract

Dunton does not make an external editor the gateway to an attached local code
file. A person may eventually make an ordinary supported text edit through
Dunton in the selected working Root without creating a Coding Run.

That edit is a Runtime-mediated direct human filesystem edit. It must record
the attachment, Root, relative path, expected revision, actor, and selected
write mode; then follow containment, revision, reconciliation, conflict, and
receipt rules. It neither grants an agent access nor directly changes protected
Project state.

The Project-Vault field-ownership and external-edit reconciliation policy is the
governing pattern, but it is not yet a complete code-Root specification: its
direct-write examples concern file-owned notes and low-risk Markdown Artifacts.
Before native code editing ships, Dunton needs a distinct **Code Root
write/reconciliation contract** that distinguishes ordinary repository content
from Runtime-owned metadata, records Git base/diff state, and routes protected,
binary, bulk, conflicting, or branched changes to the appropriate review or
recovery path.

A direct human source edit produces an attributable local revision/receipt and
visible repository change; it is not automatically a semantic Project Change
Set. A Coding Run's worktree diff continues to use the normal Change Set and
integration path.

### Browser and filesystem authority remain conjunctive

The governing invariant is:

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

### Trust, provenance, and context stay bounded

Before a Coding Run begins, a person can review the Environment and selected
attachment; working Root, base revision, branch/worktree or remote target;
executor; requested file, command, network/egress, credential, browser, and
external-write capabilities; validation plan; and expected integration/review
path.

Attaching a Root never makes its contents automatic model context. Selected
Project Knowledge, sources, tasks, and Resources still enter a Run only through
an explicit Run Grant and egress policy. A file name, diff, terminal output,
repository metadata, or local search result is not automatically Project
Knowledge, cloud payload, global Agent Desk content, or model context.

An external harness changeset is evidence only. It may inform a Dunton Change
Set after Runtime revision and policy validation; it is never itself an
accepted Change Set, merge, or receipt.

### Deliberately deferred

Native Project-scoped list/read/search/preview/compare follows the bounded
inspection policy in ADR-0022. It is not a code-write capability and it does
not define a workbench rail layout. This ADR still does not approve native code
editing, a generic source-code platform, an embedded IDE, VS Code integration,
or an Agent Host Protocol adapter. The hard-gated VS Code/AHP deferral lives in
[ADR-0008](ADR-0008-integrate-agent-harnesses.md): neither a Code Environment
nor a bounded Coding Run authorizes that integration or turns editor/AHP state
into a Project authority boundary. The Code Root write/reconciliation contract
remains the required gate for source edits; RFC-0001c remains the retained
research record.

## Consequences

- People can name code targets by purpose without equating a repository,
  editor session, or browser identity with a Project.
- Parallel work is legible: each Coding Run has an exact target, Root,
  revision, isolation choice, authority, and review path.
- The model supports native Project file inspection without turning file access
  into unrestricted agent access or a generic disk browser.
- The Runtime needs proof of attachment identity, Root containment, revision
  integrity, worktree lifecycle, direct-write classification, no silent
  retargeting, and complete detach/repair recovery.
- Worktrees must never be advertised as a sandbox. Container, VM, remote-host,
  process, network, and credential claims need independent host proof.
- A future native source editor requires the Code Root write/reconciliation
  contract; it cannot borrow the authority of a file preview.
- DPPS requires a coordinated later evolution for the descriptor and safe
  repository reference; its current raw remote relocation hint is not enough.

## Revisit when

- a real task needs two writable Roots in one Coding Run and the
  separate-Environment workaround starts producing artificial Project
  structure;
- the DPPS evolution for the Code Environment descriptor and typed repository
  reference begins, including the provider-host registry and whether
  user-declared self-hosted providers may join it;
- native code editing is proposed, which activates the required Code Root
  write/reconciliation contract;
- the first remote or cloud executor is integrated and the no-implication
  grant boundaries face a real host; or
- Run-review evidence shows the worktree default or the explicit direct-write
  choice is routinely bypassed or misunderstood.

## Related

- [RFC-0001a: Code Environment and Coding Run Model](../rfcs/RFC-0001a-code-environment-and-coding-run-model.md) (review provenance)
- [RFC-0001c: VS Code and Agent Host Exploration](../rfcs/RFC-0001c-vscode-and-agent-host-exploration.md) (parked research provenance)
- [ADR-0004: Profile, Project, View, and Run](ADR-0004-profile-project-view-run.md)
- [ADR-0007: Native Runtime and capability broker](ADR-0007-native-runtime-and-capability-broker.md)
- [ADR-0008: Integrate agent harnesses](ADR-0008-integrate-agent-harnesses.md)
- [ADR-0012: Profile-bound Browser Contexts and routing](ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [ADR-0022: Open Project Vaults and external edits](ADR-0022-open-project-vaults-and-external-edit-reconciliation.md)
- [Local Runtime](../architecture/03-local-runtime.md)
- [Permissions, security, and egress](../architecture/05-permissions-security-and-egress.md)
- [Runs, review, and merge](../product/05-runs-review-and-merge.md)
