---
surface: platform
---

# System overview

## Logical architecture

```text
┌─────────────────────────────────────────────────────────────────┐
│ Product surfaces                                                │
│                                                                 │
│ Dunton for Chrome               Dunton Browser                  │
│ Standard extension APIs         Privileged Chromium APIs        │
└──────────────────────────────┬──────────────────────────────────┘
                               │ Shared typed capability contract
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│ Dunton Project Service                                          │
│                                                                 │
│ Projects          Resource graph       Memory and decisions     │
│ Views             Attention            Skills and automation    │
│ Event log         Import/export        Sync and collaboration   │
└──────────────────────────────┬──────────────────────────────────┘
                               │ Local authenticated IPC
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│ Dunton Runtime                                                  │
│                                                                 │
│ File broker        File watcher         Git/worktrees            │
│ Search/index       Snapshots/diffs      Keychain broker          │
│ Local models       Background scheduler Browser Runner          │
│ Agent Gateway      MCP client/server    Export/validation        │
└──────────────────────────────┬──────────────────────────────────┘
                               │ Normalized Run Protocol
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│ Agent adapters                                                  │
│                                                                 │
│ Codex app-server   Claude Agent SDK   OpenCode V2                │
│ ACP agents         Herdr connector    Conductor executor         │
│ Generic CLI/PTY fallback                                        │
└─────────────────────────────────────────────────────────────────┘
```

## Separation of concerns

### Product surfaces

Own browser-specific interaction and capability acquisition. They do not own canonical Project storage or unrestricted local authority.

### Project Service

Owns domain semantics and portable state. It should be independently testable from Chromium and provider runtimes.

### Dunton Runtime

Owns privileged native capabilities and long-running execution. It survives UI restarts and enforces root, credential, egress, and process policies.

### Agent Gateway

Normalizes status, messages, tools, permissions, file changes, artifacts, checkpoints, and completion across agent runtimes.

## Deployment modes

### Extension-only local mode

- Chrome extension UI.
- Native Messaging to Runtime.
- Dunton Desktop installs/updates the Runtime and selected per-user host
  registrations; the browser independently confirms extension installation.
- Local Project store.
- Optional encrypted sync.
- Optional separate Chromium Runner for isolated agent browsing.

### Dunton Browser mode

- Built-in Dunton component application.
- Privileged browser services.
- Native Runtime through typed IPC.
- One packaged browser/Runtime installation; no Native Messaging pairing.
- First-class Project/profile/view integration.

### Collaborative mode

- Local canonical copy plus encrypted synchronization.
- Shared Project records and artifacts.
- Device-local Views remain private by default.
- Remote Runs available by explicit policy.

## Architectural invariants

- No provider owns canonical Project state.
- UI renderers do not receive ambient filesystem or credential authority.
- Secrets never enter portable files.
- Project and View state remain separable.
- A Site Lens projection is untrusted, host-local View state until a person
  explicitly captures material or accepts a reviewed Run output into a Project.
- Runs can survive a UI restart.
- Every external side effect is attributable to a user, automation, or Run.
- Browser-specific APIs are hidden behind a product-oriented adapter.
