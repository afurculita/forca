---
surface: platform
---

# Agent Gateway

## Purpose

The Agent Gateway lets Dunton select the best executor for a Run while preserving one Project model, permission experience, event stream, and review flow.

For a Coding Run, the gateway receives a named Code Environment, logical
working Root or external Binding target, frozen base revision, isolation mode,
requested capabilities, validation plan, and review path. A Runtime-local
attachment may select the actual checkout/worktree/container/remote target but
does not become durable Run state or a Project-wide filesystem grant. A
local-like code-changing Run has one writable working Git Root in v1; any
auxiliary Roots are explicit, purpose-labelled, and read-only.

If such a Run uses the browser, every action still originates from a named
browsing space. Its code-changing browser action additionally names the
execution Browser Context and bounded Run Grant; access to a human Profile also
names the leased target. The gateway cannot use a restricted/disposable Browser
Context as an ambient source space or treat a Code Environment attachment as
browser authority.

## Normalized Run protocol

```ts
interface AgentRuntime {
  capabilities(): Promise<RuntimeCapabilities>;
  startRun(input: StartRunInput): Promise<RunHandle>;
  resumeRun(runId: string): Promise<RunHandle>;
  forkRun(runId: string): Promise<RunHandle>;
  sendMessage(runId: string, message: string): Promise<void>;
  approve(request: ApprovalDecision): Promise<void>;
  interrupt(runId: string): Promise<void>;
  events(runId: string): AsyncIterable<RunEvent>;
  export(runId: string): Promise<PortableRun>;
}
```

`resumeRun` reconnects only to the exact still-live Run named by `runId`; it is
not a retry mechanism. Retrying a terminal Run uses a new bounded `startRun`
proposal with policy rechecked and a fresh base revision where one applies.

Normalized events:

```text
status
message
tool.started
tool.completed
permission.requested
file.changed
browser.changed
artifact.created
memory.proposed
task.proposed
knowledge.publication.proposed
external_action.proposed
checkpoint
error
completed
```

The gateway records only visible, actionable information—not hidden private model reasoning.

A later `knowledge.publication.proposed` event can prepare a Team/Organization
release candidate with sources and policy metadata, but it does not publish or
widen an audience. That remains a separate Knowledge Domain review.

## Normalization boundary

An executor event is **input to an adapter**. It is not a Dunton event until it
has been normalized, redacted, validated, and recorded
([ADR-0031](../decisions/ADR-0031-dunton-protocol-architecture.md) P3).

UI clients consume snapshots plus resumable Dunton events and **never consume
an executor stream directly**. Streams make clients timely; snapshots and
durable records make them correct, and a client must be able to reconstruct
state without an uninterrupted live connection.

**Adapter types stop at the adapter.** Executor SDK objects, Chromium pointers,
CDP ids, provider credentials, and local absolute paths do not enter the
canonical domain protocol. Content derived from a page keeps its origin and
trust label through every adapter and cannot become a command, permission, Run
Grant, or policy instruction merely by telling an executor to act.

Unknown commands are rejected. Unknown event types cannot trigger a side effect
or imply consent.

There is deliberately **no `run.retry`**. `resumeRun` reconnects to an exact
still-live Run; retrying a terminal Run is a new bounded proposal.
`outcome_unknown` is a first-class outcome — an ambiguous result is reported as
ambiguous rather than resolved by guess.

The first adapter is a **version-pinned OpenCode integration behind this
Gateway, not an OpenCode-shaped Project model** (P6). The
`dunton.normalized-run` port carries full versioning obligation because an
executor ships on a third party's schedule.

## Adapter hierarchy

1. Structured native protocol or SDK.
2. ACP.
3. MCP specialist tool.
4. JSON/headless CLI.
5. PTY/terminal attachment as fallback.

## Priority adapters

### Codex

Use a structured application-server interface for interactive Runs and SDK/headless modes for bounded background tasks.

### Claude

Use the supported Agent SDK or structured CLI/session integration for tools, hooks, permissions, subagents, skills, and MCP.

### OpenCode

Use a version-pinned local service/client adapter. Map its action/resource permissions and event stream into Dunton’s normalized model.

### ACP

Provide broad compatibility as Dunton’s Run model stabilizes. Keep browser-specific capabilities in Dunton extensions until standards cover them.

### Herdr

After a person explicitly selects a local source and session—and only after a
compatibility and threat-model gate—a future adapter may attach it as a
device-local, read-only observation. It may contribute only source-labelled
status, last-verified time, a bounded attention reason, and a safe external
route that opens the selected session in Herdr at the person's request. The
first attachment imports no raw output. Raw output may enter Dunton only
through a later, separately specified, person-initiated capture action using
the ordinary provenance, consent, and review path.

External-session labels and attention reasons are untrusted observation text.
Dunton renders them as length-capped plain text, without links or Markdown,
and visibly attributes each to its adapter/source. An observed-session item's
next action is fixed by its local item kind: `Inspect`, or `Open in Herdr` when
the selected source route is available. It is never derived from the reason
text. An attention reason must not reuse or near-mirror a Project roll-up
state name; for example, `review ready` is not an allowed reason for `result
ready`.

An observed session is external evidence, never a Dunton Run or authority
shortcut, and it can never be retroactively converted into one. It cannot
create a Project `working` state, which requires a Runtime-confirmed Run
lifecycle, or `result ready`, which requires Runtime validation and an
addressable receipt. See
[Re-entry Brief and Attention Inbox](../product/04-reentry-brief-and-attention-inbox.md).

### Conductor

Delegate optional remote Coding Runs. Store the workspace ID and status as an
explicit Binding; import outputs and diffs into Dunton review. A remote target
does not imply any local Root, terminal, editor context, browser access, or
credential grant.

### VS Code and Agent Host Protocol (parked)

The gateway's structured-adapter preference does **not** authorize a VS Code
companion or Agent Host Protocol (AHP) adapter. Those are expressly parked by
[ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md). Until its
research and stability gate has passed and a new reviewed decision exists, the
Runtime does not launch or attach to an Agent Host, issue AHP client tools,
render a provider-specific Agent Desk, or persist host/session identifiers as
Project state.

An ordinary **Open in editor** handoff remains editor-generic and grants no
Project context, filesystem capability, terminal access, credential, or Run
authority. If a future adapter is approved, it must be Runtime-owned and
version-negotiated; AHP sessions and changesets remain external live evidence
until normal Run, Change Set, and receipt validation succeeds. They cannot
replace the native Project-file/review contracts or become canonical Run state.

## Executor selection

A Run policy can choose based on:

- task type;
- local versus cloud requirement;
- sensitivity and egress;
- named Code Environment, selected working target, frozen revision, and
  allowed Root/Binding scope;
- desired model/provider;
- runtime availability;
- cost budget;
- required tools;
- need for persistent or remote execution.
