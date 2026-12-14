# Provider and agent integrations

## Canonicality rule

Dunton owns the canonical Project. ChatGPT Projects, Claude Projects, Codex
threads, Claude Code sessions, OpenCode sessions, and Conductor workspaces are
bindings, projections, or executors. A future Herdr observation is separate:
it is device-local external evidence, not a Binding, executor, or Run.

Do not build fragile provider-to-provider synchronization:

```text
Bad:
ChatGPT Project ↔ Dunton ↔ Claude Project

Preferred:
                 Dunton Project
              canonical local state
             /        |          \
     ChatGPT view  Claude view   Agent Runs
```

## Three interoperability layers

### DPPS

Defines durable state and ownership.

### MCP

Exposes tools and context to agents and provider applications.

### ACP or native protocols

For Dunton-governed Runs, starts, steers, observes, resumes, and approves agent
sessions. A person-selected observed external session is not controlled through
this layer and cannot acquire a Run Grant retrospectively.

Memorable distinction:

```text
DPPS = state
MCP  = tools and data
ACP/native SDK = agent control
```

## ChatGPT connection

Promising approaches:

- attach a Dunton Project folder to a local ChatGPT/Codex Project workflow;
- generate `AGENTS.md` or compatible instruction projections;
- expose a Dunton MCP app with project search, status, resources, artifacts, Runs, and proposed writes;
- explicitly save useful provider responses back as Dunton artifacts, decisions, tasks, or proposed memories;
- store the external Project/session identifier as a binding.

Do not promise continuous two-way mirroring of a consumer ChatGPT Project without an official stable API.

## Claude connection

Promising approaches:

- attach the local Dunton folder to Claude desktop/Cowork or local agent workflows;
- project selected files or a Git-backed knowledge bundle to Claude Projects;
- generate `CLAUDE.md` and skills projections;
- use the Claude Agent SDK or supported CLI protocol for structured Runs;
- use MCP for Dunton resources and capabilities;
- import outputs explicitly with provenance.

Commercial authentication must use supported provider terms rather than assuming a consumer subscription can be embedded in Dunton.

## Codex

Codex is a strong first Run engine because a structured application server can expose:

- sessions and history;
- event streams;
- approvals;
- tool use;
- file changes;
- resumption;
- suitable UI integration.

Use app-server for interactive Runs and an SDK/headless mode for bounded background automation.

## Claude Code

Claude Code contributes:

- sessions, hooks, permissions, subagents, skills, MCP, file tools, and command execution;
- strong local repository workflows;
- a useful topology in which the local process retains files and tools while other clients act as remote views.

Use structured SDK/protocol integration rather than parsing terminal output where possible.

## OpenCode V2

OpenCode’s useful lessons:

- client/server separation;
- durable local agent service;
- typed client and event stream;
- session creation, import/export, and fork;
- action/resource permission model;
- provider neutrality;
- first-class plugins, skills, MCP, PTYs, Git status, and diffs.

Integrate behind a pinned, versioned adapter because V2 APIs and plugin contracts are beta. Do not make Dunton’s Project semantics depend on OpenCode’s internal model.

## Herdr

Herdr’s popularity is explained by:

- persistent terminal sessions independent from windows;
- reattachment;
- visible working/blocked/idle status;
- agent neutrality;
- local socket and CLI control.

Dunton should borrow persistence and attention semantics, not Herdr's control
surface. The accepted RFC-0002 direction is a future, person-selected,
device-local, read-only observed-session attachment: status, freshness, a
bounded source-labelled reason, and a safe route to inspect the selected
session. It does not discover terminals, control Herdr, import raw output,
receive Project context, create a portable Binding, or convert an existing
process into a Dunton Run. It remains gated by the D5-B five-working-day /
40-person-hour compatibility and threat-model spike, followed by a later
feature charter.

## Conductor

Conductor’s key lesson is that delegated work should occupy an isolated, reviewable workspace rather than only a conversation.

Dunton can use Conductor as an optional cloud executor for coding Runs. The Project, source graph, and review policy remain in Dunton.

## Why integrate instead of rebuilding

Mature harnesses already implement:

- context discovery;
- file tools and patches;
- shell execution;
- approvals and permissions;
- resumable sessions and compaction;
- skills and hooks;
- subagents;
- Git and tests;
- background work.

Dunton’s differentiator is understanding long-lived Project intent, web context, local resources, provenance, portability, and attention—not creating another universal coding harness.

## Candidate integration order

1. Codex structured adapter.
2. Claude Agent SDK/structured adapter.
3. OpenCode V2 pinned adapter.
4. ACP compatibility layer.
5. Herdr D5-B compatibility/threat-model spike only; a later charter may
   decide whether to add the narrow observed-session attachment.
6. Conductor cloud executor.
