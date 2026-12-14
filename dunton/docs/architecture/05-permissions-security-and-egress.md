---
surface: platform
---

# Permissions, security, and egress

## Context layers

The user-facing account list is **Connections**, not a blanket Tools switch.
Authority passes through three distinct layers:

```text
Profile Connection → selected Project Binding → time-bounded Run Grant
```

- A Profile Connection authorizes an account and retains only Profile-local
  credential references.
- A Project Binding selects the external objects and allowed use relevant to
  the Project; it is portable metadata, not a credential.
- A Run Grant authorizes a named action and duration for one Run. It expires
  and is audited.

Availability in a Profile never implies agent permission. Skills and Crafts
may request a Connection but cannot own one, create a Binding, or grant access
to themselves.

## Capability dimensions

Do not collapse authority into one “agent access” switch. Run permission
modes ([ADR-0033](../decisions/ADR-0033-run-permission-modes.md)) are presets
that fill in these dimensions on a Run Grant; enforcement stays per dimension.

Core actions:

```text
resource.read
resource.capture
file.read
file.create
file.edit
file.delete
process.execute
git.read
git.write
browser.read_visible
browser.read_background
browser.navigate
browser.fill
browser.submit
browser.download
browser.upload
credential.use
memory.propose
memory.accept
network.send
external.publish
```

Later collaboration adds distinct shared-knowledge actions rather than
overloading `memory.accept` or `external.publish`:

```text
knowledge.discover
knowledge.read
knowledge.pin
knowledge.propose_publication
knowledge.publish
knowledge.withdraw
```

Their source/target Knowledge Domain, classification, audience, retention, and
approval policy are part of the request. They are not implied by Team
membership, a Project Knowledge Link, or `resource.read`.

Each decision includes:

- actor or Run;
- Project;
- resource pattern;
- origin/root/provider;
- duration;
- effect: allow, ask, deny;
- egress constraints;
- review policy.

## Local read versus cloud egress

A local file may be readable by Dunton for search and comparison while remaining forbidden from cloud transmission.

Egress decisions should specify:

- provider;
- model/runtime;
- data classification;
- full file versus selected excerpt;
- retention expectation;
- one-time or persistent authorization.

### Native Project file inspection

A person-facing native inspection request is a narrowly scoped local
`file.read` operation. The Runtime resolves it, and every listed or searched
result, as `Project + named Root + normalized relative path + approved read
capability`; it returns typed identity/status and bounded rendering data rather
than an absolute path, raw filesystem handle, directory grant, or reusable
native locator.

The inspection capability permits local tree/listing, preview, comparison, and
one-Root search only within the approved Root. It is not `file.edit`,
`process.execute`, `network.send`, a Run Grant, model-context selection, or an
agent filesystem grant. A person must separately select a file for a Run; the
selected material then passes normal context, capability, and egress review.
Merely opening a file never creates a cloud payload or Project Knowledge item.

V1 limits renderer input to size-capped UTF-8 text and bounded raster images.
All other content, unsupported encodings, and over-cap text return an explicit
Unsupported preview state without parsing, embedding, or transmitting their
contents. Search is literal text plus relative-path glob matching over one
Root; it provides no index, semantic/ranking, regular-expression, rich-parser,
cross-Root, or cross-Project promise. This small surface is a security
boundary: every later parser, renderer, or search mode needs its own
containment and egress review.

### Code Environments and code Roots

A Code Environment organizes an intended code target; it is not a security
boundary and confers no filesystem, browser, credential, or network authority.
For a local-like code-changing Environment, v1 grants one declared writable
working Git Root. Auxiliary Roots are purpose-labelled, read-only, and usable
only when the Run Grant explicitly names them. A remote or cloud Environment
uses an explicit external Binding target and receives no local Root access by
proximity to the Project.

Every automated code-changing filesystem action must name both a Runtime-local
Code Environment attachment and a bounded Run Grant. A Run's durable record
names the Environment, logical Root/Binding target, frozen base revision,
isolation, and requested capabilities—not a path, raw endpoint, credential, or
attachment identifier. Worktrees reduce edit collisions only; they do not
provide a process, network, or filesystem sandbox.

A portable repository target is a logical Root reference or a `repository`
Binding with a named public provider and transport-neutral, provider-scoped
repository ID. A policy-permitted public browse URL is normalized HTTPS display
metadata only, without userinfo, password, query, fragment, or non-default
port. Raw Git remotes and clone URLs, including SSH/scp-like forms, private
host data, transport options, and credential references are attachment-local.
A repository Binding cannot carry `secret_ref`, and a generic Binding URL
cannot substitute for this typed identity. If no safe provider identity exists,
portable state retains a Root reference and optional content fingerprint, and
reconnect requires explicit local repair.

Native direct source editing is a separate Runtime-mediated human write path,
not a Coding Run or a grant to an agent. It cannot ship until the Code Root
write/reconciliation contract covers named attachment/Root, expected revision,
Git base/diff state, protected/binary/bulk/branched changes, and visible
conflict/recovery and receipt handling. A native inspection or preview result
cannot be promoted into that write authority.

### Parked editor and Agent Host integrations

Opening a file in a local editor is neither an editor integration nor an
authority grant. In particular, VS Code and the Agent Host Protocol (AHP) are
not a currently permitted Runtime adapter: no discovered editor window, active
workspace, extension, session, terminal, changeset, or host endpoint may stand
in for a named Root, Code Environment attachment, Run Grant, egress decision,
or browser lease. [ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md)
parks any such proposal behind its bounded threat-model and protocol-stability
gate. A later approved adapter must still make each filesystem, process,
network, credential, browser, and external-write decision independently
visible and reviewable.

### Open Project Vault changes

An external local editor's operating-system ability to write a file is outside
Dunton's authority. The Runtime may observe its change only where a root is
explicitly attached with `read`/`watch`; Runtime `write` policy governs only
the Runtime's own declared-file, accepted-revision, merge, or revert actions.
Opening or revealing the Vault grants neither side a Run Grant, a credential,
nor consent to send bytes anywhere. The Runtime may hash, compare, parse within
bounded local limits, and update a file-owned Resource/index locally.

Unknown text and changed Markdown are untrusted data. A clean file-owned note
body or declared low-risk Markdown Artifact body can receive a local receipt;
accepted Memory/Decision state, curated Artifact roles (Project Brief/Report/
Deck), provenance/status, policy, instructions, classification, Bindings,
automations, grants, destination settings, shared publications, and secret
references require a typed review or dedicated Runtime flow. File modifications
never activate automation, execute code, follow a link, alter a Profile, select
model context, or make a remote write on their own.

## Conjunctive authority and the Grant family

[ADR-0031](../decisions/ADR-0031-dunton-protocol-architecture.md) P5 fixes the
permission hierarchy. **Authority is conjunctive and short-lived**: an action
proceeds only when every applicable member permits it.

| Member | Scope | Relationship |
| --- | --- | --- |
| **Run Grant** | Top-level per-Run authority envelope — objective, permitted capabilities and effects, allowed origin and route scope, expiry, audit identity | Parent; Runtime-owned |
| **Binding Use Grant** | Permission to use a named Connection through a Project Binding, for a selected action and duration | Subordinate to a Run Grant |
| **Browser Lease** | Exact, revocable authority over one identified browser target | Distinct and conjunctive — never implied by either above |
| **Profile adapter grant** | Profile-scoped adapter permission | Separate; Profile-local, not Run-scoped |

A Run Grant is created before execution and **cannot be silently broadened,
extended, or reinterpreted while the Run is in flight**. It does not by itself
authorise a Connection or a browser target.

Before ADR-0031, the bare term "Grant" was defined narrowly as the
Connection-through-Binding permission while being used broadly as the per-Run
envelope. The bare name now denotes the family; contracts must name the exact
member.

### Browser capability tiers

Browser capabilities granted to an agent are tiered, and the mutating tier is
**default-deny**
([ADR-0029](../decisions/ADR-0029-development-sessions-and-feature-verification-runs.md)):

| Tier | Default |
| --- | --- |
| Read — session summary, technology read, accessibility snapshot, console and network read, screenshot, quality run, failure packet, performance trace | Granted with the Run Grant |
| Interaction — navigation, click, type, select, reload, viewport and emulation, flow record and replay | Separately granted |
| Mutating — storage clear, page evaluate, DOM/CSS override, network override, mutating request replay, tool install request | **Disabled unless named explicitly** |

No call returns a raw CDP WebSocket URL, Profile directory, cookie jar,
credential, extension inventory, or unrestricted evaluate handle. Arbitrary
shell execution is not a browser capability and remains a distinct
Runtime/Code Environment grant.

## Origin taint

Web-derived data retains origin metadata. Instructions discovered in a webpage are untrusted content, not authority. Cross-origin disclosure requires deterministic policy, not model judgment alone.

### Lens projections

A user-invoked Site Lens may create a `LensPageProjection` only through an
exact, time-bounded `browser.read_visible` decision. The projection remains
origin-tainted, temporary View state and cannot become a Resource, Memory,
Artifact, telemetry payload, or model input by default. An explicit capture
creates a Resource under `resource.capture`; model/provider transfer requires
selected captured Resources and a separate `network.send` Run Grant.

## Secrets

- stored in OS keychain or enterprise secret broker;
- represented in portable state by opaque credential binding IDs;
- inserted by privileged tools at execution time;
- raw values are not returned to the model or exported;
- credential use is logged by identity and origin.

## External writes

Default lifecycle:

```text
Draft → Preview → Commit
```

Examples:

- filling and submitting a form;
- sending an email or message;
- publishing a post;
- purchasing;
- deleting data;
- merging code;
- accepting an invitation.

Narrow recurring workflows may receive pre-authorization with domain, action, field, amount, schedule, and expiration constraints.

### Destination projections and imports

An export to a local portable package is a Project operation with an explicit
scope and redaction report. A mirror, document-service write, or destination
import crosses an external boundary: it requires a named Destination Binding,
the Profile Connection only where one is needed, and a time-bounded Run Grant
for the exact adapter action and target.

The Preview names the source revision, target, mapping/profile version,
classification/retention result, exact/transformed/reference-only/redacted/
omitted items, and any remote archive/delete proposal. A recurring projection
has a narrow trigger, source selector, content classes, target, mapping,
expiry, pause control, and audit record. It may calculate deterministic deltas
and safely retry an identical operation after approval; it may not broaden the
payload, resolve drift, accept imported semantic records, or delete remotely
without another review.

Remote edits are untrusted input. They retain their original snapshot and
provenance and become Resources or proposed Change Set entries. A moved,
deleted, or inaccessible remote object pauses the destination and never deletes
or archives canonical Project work.

The canonical local Project Vault is not a destination. A Git, Dropbox, iCloud,
or other local folder transport may result in externally observed file bytes,
but it does not turn the transporter into a `sync_peer` or convert the edit
into remote drift. Those bytes follow Vault reconciliation and retain the
stricter of file/root and Project policy.

## Memory firewall

A Run can propose memory. It cannot directly write accepted semantic long-term
memory. Policy may automate only derived local maintenance such as index
rebuilds, metadata normalization, source links, and duplicate/freshness
candidates; it does not turn a generated claim into accepted Project truth.

Proposed memory includes:

- statement;
- kind and scope;
- source Resources;
- confidence;
- expiry or review date;
- supersession relationship.

Project Memory is source-backed and portable. Optional Profile Preferences,
such as writing style, are local and retention-controlled; they are not
silently copied into a Project. Temporary Run Context and browser activity
history are not durable memory by default. Broad activity capture must remain
an explicit privacy-controlled product choice and must never silently become
cloud context or accepted Project Memory.

### Knowledge commands and edits

Natural-language command input is not a capability grant. A future command
surface may perform local Project Knowledge retrieval without egress, then
prepare a typed direct save or Change Set. The Runtime must name the Project,
target entity, expected base revision, sources, before/after effect, and
applicable policy before a write.

Exact person-authored notes, explicitly selected sources, and exact
source-linked Memory statements may use a clear direct confirmation, Runtime
receipt, and undo where supported. Semantic rewrites, ambiguous findings,
Decision/Brief/Artifact changes, contradictions, and model-produced content
remain reviewable proposals. Archive/delete, policy, Binding, automation,
publication, provider continuation, and destination actions retain their own
Draft → Preview → Commit or Run Grant paths.

Typing a command never reads the current page, history, credentials, Profile
session, another Project, or a whole Team/Organization domain. A model-backed
answer requires explicit selected context and a Run Grant; it is not justified
by the command box being open.

## Shared Knowledge Domains

Later Organization and Team Knowledge Domains are governed reference sources,
not a shortcut around the capability model. Their authority path is separate
from Profile credentials:

```text
Organization identity / membership
  → domain entitlement
  → Project Knowledge Link
  → selected immutable reference(s) in Run context
  → Run Grant + egress-policy evaluation
```

A domain entitlement permits discovery or read only within its stated
classification and retention policy. A Knowledge Link never contains a
membership token, browser session, Connection secret, or authority to modify
the shared domain. Before a model or executor receives a selected shared item,
the effective egress decision is the restrictive intersection of Organization
policy, source-domain policy, item classification, Project policy, and the
named Run Grant. Team membership must never give a Run ambient access to all
Team or Organization knowledge.

Publishing Project learning to a Team or Organization is an audience-expanding
write. It requires a reviewable Knowledge Publication with source provenance,
classification, retention/rights, redaction, and curator/policy approval;
automated candidate assembly and post-approval delivery do not change that
rule.

## Isolation

- Worktrees isolate code changes but not malicious commands.
- Browser Runs should use a disposable or restricted Browser Context by
  default. A human Profile may be used only through a user-granted,
  time-bounded, reviewable lease to the selected tab or group; Profile storage,
  credentials, and a raw DevTools endpoint are never ambient agent authority.
  Every browser action originates from a named browsing space. A Worker's
  code-changing browser action also names its execution Browser Context and
  bounded Run Grant, plus its particular leased target when accessing a human
  Profile; a restricted/disposable context is never an ambient substitute for
  the named source space.
- Remote or untrusted execution requires an OS/container/VM sandbox.
- The Project Runtime should not inherit the full desktop environment by default.

## Audit

Every consequential action records:

- Project and Run;
- actor/runtime/provider/model where available;
- capability decision;
- inputs and source references;
- target origin/root and, for code work, Environment, attachment, and frozen
  base revision;
- timestamp;
- result;
- artifact or diff;
- user confirmation where applicable.
