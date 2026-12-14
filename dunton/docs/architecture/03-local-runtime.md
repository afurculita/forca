---
surface: platform
---

# Dunton Runtime

## Responsibilities

The Runtime is a trusted native process shared by Dunton Browser and Dunton for Chrome.

It owns:

- portable Project storage;
- root attachment and relocation;
- filesystem capability enforcement;
- file reads, writes, creation, and watches;
- path normalization and traversal prevention;
- content hashing and revision checks;
- snapshots, diffs, and merge;
- Git repositories, branches, and worktrees;
- Code Environment descriptor/attachment realization and Coding Run launch
  records;
- local search and rebuildable indexes;
- credential brokerage;
- local models;
- background scheduler;
- agent process management;
- MCP endpoints;
- import/export and schema migrations;
- deterministic interchange snapshots, destination-adapter validation, and
  per-item projection/import receipts for later external destinations.
- later, Open Project Vault watch/reconciliation: declared human-file mappings,
  own-write suppression, bounded parsing, external-file receipts, Change Sets,
  conflicts, and recovery. This is not implemented by the current Runtime.

## Suggested implementation

Rust is preferred for the production Runtime because it is suitable for a long-lived native service with filesystem, process, IPC, and security responsibilities. A TypeScript prototype may be acceptable for early product validation if the capability boundary remains stable.

## Authority split and the commit boundary

Per [ADR-0031](../decisions/ADR-0031-dunton-protocol-architecture.md) (P2),
Project semantics and physical storage are owned separately:

| Owner | Owns |
| --- | --- |
| **Project Service** | Project schemas, invariants, domain semantics, and canonical Project read models |
| **Dunton Runtime** | Trusted physical portable storage; Runtime-owned Thread, Run, Run Grant, and receipt records; live Run journaling; policy, capability, credential, egress, and audit brokers; recovery; adapter correlation |
| **Browser Core** | Browser identity, target validity, navigation, and effects |

They may be modules in one process or separate components behind an
authenticated `dunton.project-runtime` port — but **never two competing sources
of truth**. A renderer or executor cache is only a projection, and a renderer
never merges Project Service and Runtime responses into a new source of truth.

### Preparation and launch are separate crash-safe transactions

```text
run.prepare
  validate Project command and expected revision
    -> atomically persist queued Run + Grant decision + idempotency outcome
       + outbox event
      -> publish committed Dunton event / update read model
      -> do not launch

run.start
  revalidate queued Run + exact input/base + current Grant
    -> atomically persist launch intent/claim + idempotency outcome + outbox event
      -> supervisor claims that exact intent and launches at most one execution
        -> persist confirmed process/session identity and run.started
```

A split deployment uses durable inbox/outbox records and idempotent
acknowledgement, never a distributed in-memory transaction. **The supervisor
reconciles an unacknowledged launch claim after a crash before it may retry**,
so an ambiguous spawn never produces a second execution.

### Two logs, not two aliases

The Runtime-local execution journal is authoritative for live Run transitions.
The portable Project event log is a separate, policy-filtered audit and
interchange record. An explicit mapping may copy a committed fact between them
with preserved causation. They are not aliases, and an executor stream is
neither one.

Ordinary web pages never receive a Runtime endpoint, bearer token, pipe handle,
BrowserHost object, executor credential, or event subscription. Privileged
internal pages receive only typed client read models and commands.

## IPC

### Extension

Native Messaging is the primary privileged channel. Large streaming data can later use an authenticated loopback transport negotiated through Native Messaging.

#### Installation and pairing

The extension cannot install the Runtime or write its own Native Messaging host
manifest. A Dunton Desktop companion owns that privileged installation step:

```text
Dunton Desktop installer
  ├── installs / updates the Runtime
  ├── detects recognized browser applications, not browser-profile contents
  ├── writes a per-user host manifest only for selected browser targets
  └── opens the browser-approved extension install flow
          ↓
Dunton for Chrome
  └── sends a versioned health request and displays its paired state
```

Host manifests list exact extension origins. The stable development ID is a
convenience for unpacked builds; production Chrome Web Store and Edge Add-ons
IDs are explicit release configuration, not an implicit wildcard. The host
origin check is only the first boundary: every request remains subject to
Runtime Project, capability, egress, and Run policy.

The current CLI installer is a development tool that proves this flow. It can
discover recognized installed browser applications and print a dry-run before
writing any registration. It must be subsumed by Dunton Desktop onboarding for
consumer release. See
[ADR-0011](../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md).

### Dunton Browser

Use a typed local IPC boundary—Chromium Mojo to a broker process, Unix domain sockets, named pipes, or a generated RPC layer—without exposing raw Runtime endpoints to arbitrary webpages.

Dunton Browser packages the UI, browser core, Runtime integration, and updater
as one product. It does not use Native Messaging or a separate extension
pairing flow.

## Root broker

A root record maps a portable alias to a device-specific location held outside exported canonical state.

Operations are resolved as:

```text
project_id + root_alias + relative_path + requested capability
```

The broker verifies:

- root attachment;
- path containment;
- capability;
- sensitivity and egress policy;
- current revision;
- actor and, for a Run-scoped operation, the named Run and Grant;
- review policy.

## Native Project file inspection

The Runtime is the only authority that resolves a native Project-file
inspection request. The request, and each item returned from a listing or
search, names the Project, named Root, normalized relative path (with `.` for
the Root itself), and the approved local read capability that was exercised.
The Runtime returns a typed file result with that identity, current
revision/status, classification-safe metadata, and only an operation-specific
bounded payload. The shared UI never receives an absolute device path, raw
filesystem handle, directory capability, or transferable native locator.

Inspection is a person-facing local read path, not a Run. It may render the
current attached bytes and their unavailable, detached, observed-change, or
recovery state, but it does not by itself accept a revision, create a receipt,
add the file to Project Knowledge or model context, select it for a Run, grant
an agent filesystem access, or authorize egress. Selecting a file as Run
context remains a separate explicit action subject to the normal Run Grant and
egress policy.

The initial inspection contract deliberately supports only a small renderer
set:

- UTF-8 text within a documented per-file byte cap;
- bounded raster-image payloads after Runtime type and size validation; and
- a typed **Unsupported preview** result for all other formats, encodings, and
  over-cap text. That result names the Root, relative path, known type/size,
  and reason, but does not parse, embed, or transmit the content.

Search is a direct operation over exactly one named Root. It supports literal
text matching in eligible UTF-8 text and glob matching against normalized
relative paths. V1 promises no persistent index, semantic or regular-expression
search, ranking, cross-Root/cross-Project result set, or rich-document parser.
Any cache used to make a scan faster is rebuildable implementation state, not a
search corpus or source of truth. A new parser or renderer needs a separate
threat-model and containment review before it can join this contract.

For a local-like code-changing Code Environment, the broker resolves exactly
one declared writable working Git Root. It may resolve purpose-labelled
auxiliary Roots only as read-only inputs and only when the Run Grant names
them. A cloud or remote Code Environment resolves an explicit external Binding
target instead; proximity to a Project, attachment, or local Root grants no
local filesystem capability.

## Code Environment attachments and Coding Runs

A Code Environment descriptor expresses Project-level intent: purpose,
logical Root or external Binding target, allowed execution kinds, ref policy,
and default review policy. The Runtime realizes it as a local attachment with
resolved checkout/worktree/container/VM/SSH/cloud target, observed revision,
and host/credential/executor-discovery state. Paths, endpoints, credentials,
and attachment IDs do not enter portable state.

When starting a Coding Run, the Runtime freezes the selected logical target and
base revision before it launches an executor. The durable Run records the
Environment, target, frozen revision, isolation mode, requested capabilities,
validation plan, and permitted returned external references; the local
execution record may use the selected attachment. If a checkout moves, a
worktree disappears, or the host is unavailable, the attachment and affected
Run become detached or blocked. An explicit repair may attach a replacement,
but must never silently retarget an active or historical Run.

A portable repository target uses a logical Root reference or a `repository`
Binding with a named public provider and transport-neutral, provider-scoped
repository ID. It never stores a raw Git remote or clone endpoint. A
policy-permitted public browse URL is normalized HTTPS display metadata only;
SSH/scp-like remotes, private host data, transport options, and credential
references remain attachment-local. If no safe provider identity is available,
the Runtime retains only the Root reference and optional content fingerprint
until an explicit local repair reconnects it. A repository Binding cannot carry
`secret_ref`, and a generic Binding URL cannot substitute for this typed
repository identity.

## Write modes

- **Direct:** managed low-risk files. A native inspection result never confers
  `file.edit`; native direct source editing is unavailable until the Code Root
  write/reconciliation contract below is implemented.
- **Proposed:** produce diff and await acceptance.
- **Branched:** write to worktree/copy and merge later.

### Code Root write/reconciliation contract

Before Dunton offers native direct source editing, the Runtime must specify and
enforce a dedicated Code Root contract. A direct human edit records the named
attachment, Root, relative path, expected revision, actor, and selected write
mode; it verifies containment and revision, records Git base/diff state, and
uses an explicit conflict, review, or recovery path for protected, binary,
bulk, branched, concurrent, missing, or invalid changes. It creates an
attributable local revision/receipt and visible repository change; it neither
creates a Coding Run nor grants an agent filesystem authority.

## Open Project Vault reconciliation

The Runtime, not a browser renderer or an external editor, reconciles a local
Vault change. An explicitly attached managed root with `watch` permission is
the only observation scope. On a stable filesystem event or a manual rescan the
Runtime verifies containment, applies path/file-size/parser limits, hashes the
bytes, finds the last accepted mapping, and classifies the change.

```text
known file-owned body + clean base → direct content revision + local receipt
new external Markdown/file          → discovery/adoption candidate
semantic or protected field         → external-file Change Set + review
same-base concurrent change         → 3-way conflict/rebase
missing/invalid/unavailable path    → recovery state, no silent tombstone
```

The Runtime preserves raw external bytes and the last accepted version for a
review or recovery path. It attributes observed changes as an external local
file event rather than inventing a human identity. It only suppresses the exact
generation/hash it wrote itself and performs a follow-up read, preventing an
atomic-save loop without hiding a nearby external edit.

The watcher may update local hashes, Resource metadata, and rebuildable indexes
without a model, network, or Run. It must not execute embedded content, grant a
capability, expand selected Run context, activate imported automation, or
write to a provider/destination merely because a file changed.

## Cache policy

The Runtime may maintain:

- SQLite materialized state;
- FTS indexes;
- embeddings;
- thumbnails;
- extracted text;
- browser snapshot caches.

All caches must be rebuildable from portable state plus attached roots.

## External interchange boundary

The Runtime owns the portable Project package and any later Destination
Binding execution. It forms a frozen, hashed Interchange Snapshot, validates
adapter capability and policy, presents a Draft → Preview → Commit plan, and
records each outcome. UI hosts do not write a Notion page, parse foreign data
into accepted Project records, or infer a successful transfer from a browser
request. Connections remain Profile-local; destination executions use the
same Connection → Binding → time-bounded Run Grant boundary as other external
actions.

An Open Project Vault is separate from this boundary. Opening or revealing the
canonical local Project folder needs no Runtime write authority. Runtime
observation uses explicit root read/watch policy; its own write policy applies
only when it creates a declared file, applies an accepted direct revision, or
performs an approved merge/revert. Reconciliation produces a local receipt or
Change Set; it is not an adapter execution, Destination Binding, inbound
import, or external egress action.

## Knowledge command boundary

The Runtime is also the authority behind a future knowledge-aware command
surface. A UI host may ask it to query a Project-scoped derived index, prepare
a typed change draft, commit an exact person-authored low-risk result, review a
Change Set, or prepare a conversational Run. It may not grant the renderer a
generic knowledge-write capability, infer a target/source scope from browser
state, or let command text bypass Project policy.

The likely protocol shape is typed rather than imperative:

```text
knowledge.query
knowledge.draft_change
change_set.review
change_set.commit
run.prepare_interactive
```

The Runtime validates Project, entity target, expected revision, provenance,
classification, and policy before a direct write; it returns a durable receipt
only after commit. A model-backed command route creates or resumes a Thread and
prepares the normal bounded Run/Grant/egress flow. The Browser command box and
Chrome HUD only own local input, placement, and recovery UI.

## Process lifecycle

- survives UI restarts;
- uses explicit version negotiation;
- supports safe shutdown and recovery;
- persists Run metadata before starting external processes;
- records capability requests and decisions;
- can reconnect to supported agent runtimes after interruption.

### Parked VS Code / Agent Host boundary

The Runtime currently has no VS Code companion or Agent Host Protocol (AHP)
adapter. A generic Vault **Open in editor** request is a local handoff, not a
Runtime connection to that editor and not a Run Grant. Under
[ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md), the Runtime
must not launch `code agent host`, attach to an AHP endpoint, persist an Agent
Host identifier, or accept live AHP files, terminals, changesets, or session
state as Project authority until the explicit research and stability gate is
met and a later reviewed adapter contract exists.

### Spawn environment discipline

External processes (agent harnesses, CLIs, local models) are spawned with
fixed absolute paths, fixed argument arrays, and an **explicit fixed
`PATH`** — never the environment inherited from a browser-launched context.
Evidence: the Phase-1 native-messaging spike (2026-08-07,
[archived roadmap wedge Phase 1](../archive/research-copilot/roadmap.md)) found Arc
hands native-messaging hosts a bare `PATH`
(`/usr/bin:/bin:/usr/sbin:/sbin`), which breaks `#!/usr/bin/env`-style
shebang wrappers. The constraint generalizes to every browser-launched
Runtime entry point, and no spawn ever uses shell string interpolation.
