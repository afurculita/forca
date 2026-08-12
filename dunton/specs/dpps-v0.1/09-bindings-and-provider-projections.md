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

## 9.7 MCP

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

## 9.8 ACP and native agent adapters

An agent session binding records the runtime and external session/thread ID. The adapter maps events into the DPPS Run package. The external runtime may keep richer internal state.
