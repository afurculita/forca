# 8. Runs and agent interoperability

## 8.1 Run package

A portable Run directory is:

```text
.dunton/runs/<run-id>/
├── run.json
├── transcript.jsonl       Optional visible messages
├── actions.jsonl          Optional tool/action records
├── changes.json           Optional proposed Project changes
├── result.md              Recommended human-readable result
└── artifacts/             Optional Run-local outputs
```

## 8.2 Run manifest

`run.json` includes:

- Run and Project IDs;
- base Project revision;
- objective and definition of done;
- status and timestamps;
- selected runtime/agent binding;
- context selector;
- capabilities;
- isolation policy;
- budgets;
- an external executor correlation reference, when applicable, only for a
  Dunton-governed Run;
- result summary.

## 8.3 Run status

```text
queued
preparing
working
blocked
reviewing
completed
failed
cancelled
```

## 8.4 Isolation modes

```text
none
scoped
copy
worktree
container
vm
remote
browser_context
```

Isolation declares execution topology, not a guarantee. A Git worktree is not a security sandbox.

## 8.5 Visible transcript

Portable transcripts contain only content visible to the user or deliberately exposed by the runtime:

- user messages;
- agent messages;
- explicit plans;
- tool summaries;
- permission requests;
- status;
- results.

Hidden model reasoning is neither required nor expected.

## 8.6 Actions

Actions record meaningful tool or browser operations, capability requirements,
target, status, approval, and result. Raw command output from a
Dunton-governed Run MAY be referenced as an explicitly captured Artifact rather
than embedded, subject to the ordinary provenance, consent, and review path.
Raw terminal output from an observed external session is excluded until a
separately specified, person-initiated capture action exists.

## 8.7 Proposed changes

A Run does not silently own canonical Project state. `changes.json` can propose:

- entity additions, updates, or tombstones;
- file patches or new versions;
- new Resources and Relationships;
- Memories, Decisions, and Tasks;
- View changes;
- staged external actions.

## 8.8 Agent protocols

DPPS is compatible with:

- provider-native SDKs and application servers;
- ACP for agent control;
- MCP for tools and context;
- structured CLI or HTTP APIs;
- durable terminal/session hosts;
- remote execution services.

For a Run Dunton starts and governs, its adapter may retain an external
executor/session correlation reference. That correlation belongs only to the
exact governed Run; it is not a portable claim over an independently running
session and cannot retarget or upgrade one.

An observed external session, including a future Herdr attachment, is a
user-selected, device-local, read-only observation. It is not a DPPS Binding
or Run, does not map events into a Run package, and does not export an endpoint,
session identifier, terminal detail, output cursor, or raw output. DPPS remains
the durable result and provenance layer.

## 8.9 Capability declaration

A Run lists requested capabilities. The Runtime or policy broker evaluates them against Project, root, origin, credential, egress, and user policies.

## 8.10 Merge

Accepted Run changes become new canonical records and Events. Rejected or discarded Runs may remain archived for provenance without affecting Project state.
