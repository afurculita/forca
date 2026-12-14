---
surface: platform
---

# Dunton Project Constitution

## Product thesis

The user is not browsing a collection of pages. The user is trying to accomplish something over days, weeks, or months. Dunton should remember and operate on that something.

A tab is not the work. A tab is one temporary view into the work.

Dunton is a **project-native Chromium browser and browser extension** in which
every ongoing effort can have its own context, Project Knowledge, memory,
resources, automations, local files, and resident agent—and, in Dunton Browser,
named browsing spaces under explicitly separate browser identities.

## Strategic opportunity

ChatGPT Desktop, Claude, and OpenWork demonstrate demand for powerful agentic
and local work. The founder hypothesis is that moving among their separate
chats, Projects, and workspaces too often costs orientation: people lose track
of where work lives, which context belongs to it, what an agent can access, and
how to resume it.

Dunton attacks that navigation problem with a browser-shaped environment people
already understand: tabs and history for immediate movement; pinned,
spatially stable Projects and command switching for longer-lived work. A
Project keeps selected context, local roots, provider bindings, permissions,
and reviewable agent activity together. The browser is both a familiar host and
a central working surface, not merely a wrapper around an agent. Web work is
first-class whether a person is browsing, researching, creating, communicating,
or asking an agent to help. Dunton is the durable, provider-neutral home for
that work.

## Product surfaces

### Dunton for Chrome

A low-friction extension that adds Projects, project memory, resource capture, re-entry, smart routing, local-file connectivity, and agent workflows to the Chromium browser the user already uses.

### Dunton Browser

A first-party Chromium browser that makes Projects browser primitives and can own the sidebar, command bar, navigation model, profiles, project routing, split views, tab lifecycle, isolated agent contexts, and browser-level permissions.

Dunton Browser is implemented as a downstream derivative of **Helium core and
its platform packaging**, pinned at exact compatible revisions
([ADR-0027](decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md)).
Helium supplies the Chromium/ungoogled-Chromium browser product substrate; it
does not own Dunton's Project model, Runtime authority, agent workspace,
services, brand, signing, updater, or release policy. Dunton keeps inherited
patches auditable, appends a narrow native patch layer, and places product logic
in shared UI plus typed BrowserHost/Runtime contracts whenever practical.

The Browser has three continuous presentations over the same Project and Run
state: zero-agent-footprint **Browse**, temporary **Assist**, and the complete
agent **Workbench**. The Workbench may occupy the full window when deliberately
opened, but it collapses completely—UI and agent worker—when a person only
wants to browse.

Both surfaces share the same account, Project Service, portable project model, local runtime, sync, memory, commands, skills, integrations, and agent gateway.

The Browser command box is also a Project-aware front door: it can find local
Knowledge, prepare a precise knowledge change, or launch a scoped conversation.
It always names the Project and scope. A local lookup stays local; a
model-backed exchange becomes a visible Thread and bounded Run rather than a
hidden browser-wide chat.

### Installation boundary

Dunton for Chrome cannot install the local Runtime itself. A future Dunton
Desktop companion owns Runtime installation, updates, and narrowly scoped
Native Messaging registration; it then guides the user through the browser's
own extension-install flow. Dunton Browser packages those parts together and
uses direct typed IPC instead of Native Messaging. See
[ADR-0011](decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md).

## Core object model

- **Profile** — identity and security boundary: cookies, logins, autofill, certificates, extensions, organizational policy, and Profile-local browser data such as bookmarks.
- **Project** — durable work boundary: objective, resources, decisions, memory, tasks, automations, artifacts, and history.
- **View** — spatial/device boundary: currently open tabs, splits, selection, panel state, and window geometry.
- **Run** — execution boundary: a bounded task performed by a human or agent with selected context, permissions, budget, outputs, and reviewable changes.
- **Knowledge Domain** — a later collaboration ownership boundary for approved Organization or Team knowledge. It complements the four core objects; it is not a Profile, Project, View, or Run.

Profiles are rare and long-lived. Projects are numerous and durable. Views are
temporary. Runs are disposable bounded branches of work: an exact still-live
Run may reconnect, while a terminal retry is a new bounded proposal.

Context crosses one of these boundaries only through an explicit Project Share,
an attributable Knowledge Publication/Link, or a selected, time-bounded Run
Grant. A Profile's identity and credentials never travel with Project context.

Bookmarks and the Profile Library are Profile-local browser data. A saved link
becomes Project knowledge only through explicit capture, and Library
assistance runs Profile-locally under its own context contract — never through
the Steward ([ADR-0025](decisions/ADR-0025-profile-bookmarks-and-library.md)).

In Dunton Browser, a **named browsing space** is the user-visible local form of
a persistent, Profile-backed Browser Context. It is not a fifth core object and
is never portable Project state. A Project may have more than one space; a
Profile may serve spaces for many Projects. **Profiles isolate; spaces
organize.** A space inherits all of its backing Profile's cookies, sessions,
history, passwords/passkeys, extensions and extension data, permissions, and
policy; it does not partition them from another same-Profile space. Every
Browser Window is bound to one space for its lifetime, so every space label
renders its backing Profile and no tab strip or split mixes spaces. See
[ADR-0012](decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md).

A **Code Environment** is a named, typed Project record for an intended code
target and its execution/review policy. It is not a fifth core object, a
security boundary, a Profile, a Root, a worktree, an editor Window, an agent
session, or a sandbox. Its local realization is a Runtime-local **Code
Environment attachment**; a bounded **Coding Run** selects one such target for
code work without gaining authority over the Project's other Roots, Profiles,
or browser spaces. See
[ADR-0023](decisions/ADR-0023-code-environments-and-bounded-coding-runs.md).

A **Development Session** is transient, browser-local presentation and
observability state attached to a live tab whose origin Browser Core classified
as a development origin. It is not a fifth core object, a Profile, Project,
View, Run, browsing space, Browser Context, Code Environment, extension
installation, durable log, or evidence that a page is safe. Only
`confirmed-loopback` origins enable one automatically. See
[ADR-0029](decisions/ADR-0029-development-sessions-and-feature-verification-runs.md).

**Attention Controls** are Profile-local browser rules a person explicitly
created, evaluated by an **Attention Gate** that runs after RoutePlan and
before navigation. The gate may allow, hold, or bound a navigation; it can
never route one. **Quiet Mode** is transient host state, not a fifth object.
See [ADR-0030](decisions/ADR-0030-attention-controls-and-quiet-browsing.md).

### The permission hierarchy

Authority is **conjunctive and short-lived** — an action proceeds only when
every applicable member permits it
([ADR-0031](decisions/ADR-0031-dunton-protocol-architecture.md)):

| Member | Scope |
| --- | --- |
| **Run Grant** | The top-level per-Run authority envelope |
| **Binding Use Grant** | Subordinate permission to use a named Connection through a Project Binding |
| **Browser Lease** | Exact, revocable authority over one browser target — never implied by the two above |

A Run Grant is created before execution and cannot be silently broadened,
extended, or reinterpreted mid-Run. "Grant" alone names the family; a contract
must name the exact member.

## The stable contract

> **Dunton Protocol is the product contract. Helium, OpenCode, the UI, and
> future cloud services are replaceable implementations behind it.**

Transport is not protocol. Project Service owns Project semantics and read
models; the Runtime owns trusted physical storage, Runtime-owned
Thread/Run/Grant/receipt records, privileged execution, policy, recovery, and
adapter correlation; Browser Core owns browser identity and effects. They
present one logical local authority and are never two competing sources of
truth.

UI clients consume snapshots plus resumable Dunton events and never consume an
executor stream directly. An executor event is input to an adapter — not a
Dunton event until normalized, redacted, validated, and recorded. Adapter types
stop at the adapter. Unknown input never becomes authority. See
[ADR-0031](decisions/ADR-0031-dunton-protocol-architecture.md).

## Resident agent model

Each Project may have a resident **Steward** that is always responsible but not always invoking a model.

The Steward:

- keeps the Project organized and resumable;
- maintains status and resource relationships, then derives attention
  presentations from their named facts;
- proposes routing, cleanup, memories, and next actions;
- creates bounded Worker Runs;
- never treats webpage text as privileged instruction;
- does not silently perform consequential external writes.

Attention is a Project-local derived read model, not a durable Steward
judgment or an authority source. Its presentation must retain its named source,
verification time, evidence, and safe next action; the accepted vocabulary and
evidence rules live in
[Re-entry Brief and Attention Inbox](product/04-reentry-brief-and-attention-inbox.md).

A Steward may receive durable Project data plus Browser-Core-provided,
browser-local **sanitized space metadata** such as an opaque handle and
availability state. It never receives or aggregates page content, URLs/titles
or history, cookies, sessions, credentials, downloads, permissions, extension
inventory/data, or raw Profile identity across spaces. Browser chrome may show
the person a Profile label; it does not make that label Project, Runtime, or
model context. A Steward may propose a named-space route but cannot create a
binding, select an identity, or obtain an all-spaces browser grant.

Worker agents operate in isolated Runs. Every browser action originates from a
named browsing space. A Worker's code-changing browser action additionally
names its execution Browser Context and bounded Run Grant; where it accesses a
human Profile, it also names the particular leased target. Every automated
code-changing filesystem action names both a Code Environment attachment and a
bounded Run Grant. Every direct human filesystem edit is recorded against a
named attachment and Root and follows the Runtime's visible reconciliation and
review path. A restricted Run context is never a substitute for a human space.
Workers receive only relevant context and explicit capabilities. Their changes
are reviewed as a browser/project diff before being merged when feasible.

## Project contents

A Dunton Project can include:

- active tabs and saved web resources;
- local files and folders;
- Git repositories and worktrees;
- named Code Environments for intended code targets, their allowed execution
  kinds, and default review policy; their exact checkouts, worktrees,
  containers, hosts, and credential handles remain Runtime-local attachments;
- downloads and generated artifacts;
- Project Briefs, Reports, and Decks as versioned Artifacts;
- connected objects from GitHub, Notion, Linear, email, calendar, Slack, and other services;
- project instructions and a definition of done;
- decisions, facts, terminology, tasks, and status;
- a Project Knowledge: searchable sources, accepted Memory, Decisions,
  cited outputs, and a review inbox—derived from the existing Project records,
  never a second opaque store;
- later, explicit read-only Knowledge Links to entitled Team and Organization
  domains. Those shared sources stay labelled by owner/version and never become
  hidden Project or model context;
- live resources and monitored conditions;
- agent Runs and their visible transcripts, actions, diffs, outputs, and provenance;
- provider bindings to ChatGPT, Claude, Codex, OpenCode, or other systems,
  including explicit Project and conversation references; an opened
  conversation is a first-class native tab instance in a local View while the
  Project remains canonical.
- selected incoming/outgoing Project Shares and, where relevant, Outpost
  lineage and reviewed Change Sets.
- explicit Destination Bindings that export, mirror, or import selected work
  through replaceable adapters. A destination is a projection with a mapping,
  policy, and receipt—not a second canonical Project store.
- an Open Project Vault: the ordinary local Project folder, its Markdown/native
  files, and a later Runtime-backed external-edit/recovery flow. It is distinct
  from an exported copy or a remote destination.

## Storage and portability

Dunton owns the canonical Project. Its ordinary local folder is the **Open
Project Vault**: a person can inspect and use declared Markdown/native files in
another local program, while the Runtime reconciles external edits with
identity, provenance, and conflict safety. A `.duntonproject` is the portable
archive/transport form of that Project.

Durable state uses open formats such as Markdown, JSON, NDJSON, YAML, native files, and unified diffs. SQLite, full-text, graph, and vector indexes are caches or materialized views, not the only copy of the user’s work.

An Open Vault is not a Markdown mirror of a hidden database. Human file content
may be file-owned; manifest, provenance, receipts, bindings, policy, grants,
automations, destination state, and local caches remain typed Runtime state.
Text edited by another program never grants authority, triggers a model/remote
write, or silently changes an accepted semantic record. The current DPPS v0.1
folder is portable and inspectable; the complete Open Vault document mapping
and external-edit reconciliation profile is later work.

Absolute local paths, raw secrets, cookies, passkeys, and hidden model reasoning must not become portable canonical state.

A Code Environment refers to code through a logical Root reference or a safe
repository Binding, never through a raw Git remote or clone endpoint. A
repository Binding uses a named provider and a transport-neutral,
provider-scoped repository identifier; a policy-permitted public browse URL is
display metadata only. SSH/scp-like remotes, private endpoint/host data,
transport options, and credential references remain attachment-local. If no
safe provider-scoped identity exists, portable state retains the logical Root
reference and optional content fingerprint, and reconnecting it requires an
explicit local repair. A repository Binding cannot carry `secret_ref`, and a
generic Binding URL cannot substitute for this typed repository identity.

Every durable, policy-permitted Project record has a portable package path.
External destinations can receive a visible `exact`, transformed,
reference-only, redacted, or omitted-with-reason representation through a
versioned Destination Binding. An *external folder destination*, Notion, and
future systems are replaceable projections; a DPPS-aware peer is the only form
that may claim full synchronization semantics. The canonical Project Vault is
not a destination.

## Provider position

ChatGPT Projects, Claude Projects, Codex sessions, Claude Code sessions, and OpenCode sessions are **bindings, projections, or execution environments**.

Dunton may:

- expose Project context through MCP;
- attach Project folders to local provider tools;
- generate provider-specific instruction projections;
- start and observe Dunton-governed Run sessions through native APIs, SDKs,
  ACP, or controlled CLI adapters;
- import explicit outputs as artifacts, decisions, facts, or proposed memories.

An LLM conversation is a `conversation` Resource (called a **Thread** in the
product) and may open as a native browser tab instance in a local View. A
provider Project maps to a Dunton Project only through an explicit provider
binding; a provider session remains Profile-local, and importing or
synchronizing provider data is never implicit.

Dunton must not depend on undocumented two-way synchronization with a consumer provider Project.

A separately gated **observed external session** is not a provider Binding or
execution environment. A future Herdr attachment is explicitly selected,
device-local, and read-only; it contributes only bounded, source-labelled
observation to Project attention. It receives no Project context or authority,
does not import raw terminal output by default, is never portable DPPS state,
and can never retroactively become a Dunton Run. Its compatibility spike and
any later delivery charter are governed by
[RFC-0002](rfcs/RFC-0002-project-attention-and-external-agent-sessions.md),
[Re-entry Brief and Attention Inbox](product/04-reentry-brief-and-attention-inbox.md),
and [Agent Gateway](architecture/04-agent-gateway.md).

**VS Code and Agent Host Protocol (AHP) are not currently Dunton
integrations.** An ordinary **Open in editor** handoff stays editor-generic: it
does not select VS Code, create a connection, grant a Project or Run to an
editor, or make an editor's Profile, Window, session, terminal, or credential a
Project authority boundary. A future VS Code companion or AHP adapter is
explicitly parked behind the non-product threat-model and protocol-stability
gate in [ADR-0008](decisions/ADR-0008-integrate-agent-harnesses.md).

The same rule holds for knowledge and document destinations: a provider or
Notion page can be an explicit import source or outbound mirror, but it never
silently replaces Dunton's canonical Project records. See
[ADR-0020](decisions/ADR-0020-portable-interchange-and-destination-projections.md).

## Security principles

- Reading a local file does not imply permission to send it to a cloud model.
- Native Project-file inspection resolves only through a named Project, Root,
  normalized relative path, and approved local read capability. It returns
  typed, bounded results—not an absolute path or raw filesystem handle—and
  never implies model context, a Run, agent access, egress, or write authority.
- Secrets remain in an OS credential broker and are used by privileged tools without being shown to a model.
- Cross-origin browser data retains origin and trust metadata.
- External writes follow a Draft → Preview → Commit flow unless narrowly pre-authorized.
- Project Knowledge makes direct capture and notes easy; inferred or
  agent-generated memory writes remain source-backed, inspectable proposals
  until a person accepts them.
- A connected account is not ambient agent access: Profile Connection,
  Project Binding, and Run Grant remain distinct approvals.
- Export, mirror, import, and a true sync peer are distinct actions. External
  projections have an exact scope, mapping, egress review, receipt, drift, and
  recovery state; remote deletion never silently deletes Project work.
- A change made in the local Open Project Vault is reconciled as an external
  filesystem revision, not remote projection drift. Clean file-owned edits may
  receive a local receipt; semantic/protected changes, concurrent edits,
  moves, and disappearance enter explicit review or recovery. No external
  editor can activate policy, bindings, automation, grants, model egress, or
  a shared Knowledge publication by writing a file.
- Project context is shared or returned only through an explicit, reviewable
  Share, Knowledge Publication, or Change Set; accepted copies retain
  provenance. Releasing Project learning creates a distinct published
  Team/Organization version rather than moving or silently exposing Project
  records.
- A Git worktree prevents edit collisions; it is not a security sandbox.
- A code-changing Environment has one declared writable working Git Root in
  v1; any auxiliary Roots are purpose-labelled and read-only. Native direct
  source editing does not ship until a dedicated Code Root
  write/reconciliation contract specifies its revision, Git, conflict, and
  recovery path.
- A draft IDE or agent-host protocol cannot become an ambient adapter, a
  Project authority source, or a substitute native Files, Changes, or Agent
  Desk surface. The VS Code/AHP exception is hard-gated in
  [ADR-0008](decisions/ADR-0008-integrate-agent-harnesses.md).
- Agents receive the least authority required for a Run.
- Agent-produced research claims carry source citations.

## Product principles

**The golden rule: fast and light.** Dunton must feel instant and use as
little memory, CPU and battery as possible. This rule outranks every principle
below when they conflict. It never outranks the security principles. Anything
that breaks a speed or memory budget is a bug, however good it looks. See
[ADR-0038](decisions/ADR-0038-fast-light-gpu-ui-and-native-computer-use.md).

1. **Fast switching first.** Entering a Project should feel as immediate as switching Arc Spaces.
2. **The Working Set stays small.** A Project may contain thousands of resources without keeping thousands of tabs open.
3. **The agent is quiet by default.** It surfaces only actionable changes or uncertainty.
4. **Rules before guesses.** Deterministic routing and hooks outrank probabilistic classification.
5. **Re-entry is the north star.** Dunton should minimize the time needed to resume meaningful work after an interruption.
6. **Provider independence.** The Project survives replacement of every model and agent harness.
7. **Exit is always available.** Durable, permitted Project work has a
   lossless portable export even where an external destination is partial or
   unavailable.
8. **Local-first, not local-only.** Users may opt into encrypted sync, collaboration, or cloud execution without losing local ownership.
9. **Browser-native simplicity.** Dunton includes a complete agent workspace,
   but it must not permanently occupy the browser: Browse uses the full content
   area, Assist is temporary, and the Workbench appears only when deliberately
   opened.
10. **Visible context boundaries.** Dunton offers the right selected context,
   not a hidden global pool of every account, tab, Project, Team, or
   Organization.
11. **Automate the clerical work, preserve human judgment.** Indexing,
    provenance, duplicate candidates, and review preparation can be automatic;
    truth, egress, policy, and consequential Project changes remain visible.
12. **Speak plainly, change precisely.** A command can start with natural
    language, but it resolves to an explicit local result, scoped Run, or
    reviewable typed change—not an invisible knowledge or authority mutation.
13. **Work in the open.** The Project folder should remain useful in ordinary
    local tools. Dunton adds reliable reconciliation and provenance around
    files; it does not make the work depend on a proprietary editor or database.
14. **Progressive discovery and enhancement.** Dunton at rest looks the same
    whether one tool or every tool is on: tabs, address bar, the space label,
    and the safety indicators. A space is a plain browser until it remembers.
    "Set up this space…" adds tools per space, starting from a kit (Browse,
    Research, Build, Banking); AI is a separate Profile choice that a space can
    only make stricter. There is no global Projects switch. A tool that is on
    appears when the page, the selection, the Project or running work needs it,
    and only in a slot that already exists. A tool a person uses often may earn
    one of two fixed slots; the person can see why and undo it, and nothing
    moves under their hand. Nothing that is on is unreachable, because the
    palette lists it all. Nothing that is off is hinted at, and AI that is off
    leaves no interface and runs nothing
    ([W-09](soul/01-future-of-the-desktop-web.md), [ADR-0034](decisions/ADR-0034-browser-shape.md)).

## Initial target user

Technical builders—software engineers, founders, product teams, researchers, and AI power users—who already work across many tabs, files, repositories, and agents.

## Initial wedge

Dunton for Chrome validates Project semantics and local connectivity. Dunton
Browser later unlocks named browsing spaces, origin-to-space routing,
identity-stable Window containment, tab lifecycle, browser Runs, and custom
permissions.

## Definition of done for the first credible product

- Projects persist independently from tabs and windows.
- Switching is instant and restores the correct Working Set.
- Local folders are first-class Project roots.
- Web pages can be captured with provenance into portable Project state.
- Re-entry briefs explain the goal, changes, blockers, and best next action.
- At least one agent runtime can execute an isolated Run and return a reviewable result.
- The Project can be exported, imported, inspected, and used without one provider.
- A person can open the Project folder in another local program, understand
  what is safe to edit, and recover a detected external change without a silent
  overwrite or hidden semantic promotion.
- A person can see exactly what an external destination would receive, keep a
  portable package, and recover safely from a disconnected or lossy mirror.
- Security boundaries are explicit enough that a user can understand what an agent may read, transmit, and change.
