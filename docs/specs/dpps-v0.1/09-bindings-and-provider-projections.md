# 9. Bindings and provider projections

## 9.1 Binding purpose

A Binding connects a Project to an external object or execution environment without making that object canonical.

Core binding types:

```text
provider_project
agent_session
repository
service_object
mcp_server
identity
remote_executor
sync_remote
```

## 9.2 Canonicality

Core roles:

- `projection` — selected Dunton state is shown or synchronized outward.
- `executor` — the external system performs Runs.
- `reference` — link to an external object.
- `sync_peer` — authorized DPPS-aware synchronization peer.

Consumer ChatGPT or Claude Projects SHOULD normally be `projection` or `reference` bindings.

## 9.3 Direction

```text
manual
inbound
outbound
bidirectional
```

`bidirectional` is permitted only when an official stable interface supplies conflict and deletion semantics sufficient for the implementation.

## 9.4 Secrets

Bindings may contain an opaque `secret_ref` such as `keychain://dunton/openai/work`, but MUST NOT contain the secret value.

## 9.5 Instruction projections

`DUNTON.md` is canonical human-readable Project guidance.

Provider/tool projections may include:

- `AGENTS.md`
- `CLAUDE.md`
- `.claude/skills/`
- `.agents/skills/`
- `.opencode/skills/`

An implementation SHOULD preserve existing user-authored provider files and reveal conflicts rather than overwrite them silently.

## 9.6 ChatGPT and Claude Projects

A binding may store:

- provider;
- external Project ID or URL;
- selected projected Resources;
- last export/import time;
- supported capabilities;
- sync direction;
- user-visible notes.

When no official two-way API exists, the binding MUST be `manual`, `inbound`, or `outbound`, not falsely marked as continuous bidirectional sync.

## 9.7 Destination projections and sync peers

A service such as a Notion page/database may use a `service_object` Binding
with the `projection` role to render selected Dunton state outward. The Binding
is a reference to the target; it does not make that target canonical or imply
that external edits may overwrite DPPS records. An explicit import retains the
foreign snapshot/provenance and enters ordinary review.

`sync_remote` with the `sync_peer` role is reserved for a DPPS-aware peer that
can preserve IDs, revisions, tombstones, conflict rules, and deletion
semantics. A provider API that happens to support reads and writes is not,
without those guarantees, a bidirectional sync peer.

DPPS v0.1's generic Binding fields do not define source selectors, mapping
profiles, fidelity/redaction dispositions, item mappings, cursors, remote
revisions, Projection receipts, or conflict policy. Those future records must
arrive as a versioned interoperable format change rather than hidden
`metadata`/extension behavior.

## 9.8 MCP

Dunton may expose an MCP server with capabilities such as:

```text
list_projects
get_project_status
search_project
read_resource
list_decisions
list_recent_changes
create_artifact
propose_memory
start_run
get_run_status
```

MCP authorization is separate from DPPS storage.

## 9.9 ACP and native agent adapters

An `agent_session` Binding is a correlation reference for an exact
Dunton-governed Run. It may record the selected runtime and its external
session/thread ID only when Dunton has started and governs that Run;
the adapter maps that Run's events into its DPPS Run package under the Run's
existing grants, review, and receipt path. The external runtime may keep richer
internal state.

An independently running observed external session is not an `agent_session`
Binding. A future Herdr attachment is user-selected, device-local, and
read-only: it cannot enter portable DPPS state, export session identity or raw
output, map itself into a Run package, or be retroactively promoted into a
Dunton Run.
