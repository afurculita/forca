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
│ Views             Derived attention    Skills and automation    │
│ Event log         DPPS interchange     Destination projections  │
│                    Sync peers/collaboration                       │
│ Later: Knowledge Domains, Links, and publication receipts       │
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
│ Interchange plans  Adapter receipts     Import proposals         │
└──────────────────────────────┬──────────────────────────────────┘
                               │ Normalized Run Protocol
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│ Agent adapters for governed Runs                               │
│                                                                 │
│ Codex app-server   Claude Agent SDK   OpenCode V2                │
│ ACP agents                          Conductor executor          │
│ Generic CLI/PTY fallback                                        │
└─────────────────────────────────────────────────────────────────┘
                               │
                               │ Separate read-only observation path (later)
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│ User-selected Herdr observer → derived Project Attention only   │
│ Device-local; not a Run adapter, Binding, or authority path     │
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

Its Normalized Run Protocol applies only to Dunton-governed Runs. A future
user-selected Herdr attachment is a separate, device-local, read-only
observation source for derived Project Attention. It neither enters that
protocol nor creates a portable Binding, Run, or authority path; raw output
and terminal control remain outside its first attachment.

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
- First-class Project/named-space/Profile/View integration, with Profile
  isolation and identity-stable Windows.

### Collaborative mode

- Local canonical copy plus encrypted synchronization.
- Shared Project records and artifacts.
- Later Organization/Team Knowledge Domains with entitlement-checked Links and
  immutable publication versions; Project packages retain only permitted
  references/pins and provenance, never membership or live authorization.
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
- A portable DPPS package is the lossless exit path. External destinations are
  explicit Projection Bindings with visible scope, fidelity, approval, and
  recovery; they never replace canonical Project state by implication.
- The canonical Project folder is an Open Project Vault: local editors may
  work on declared human files, while the Runtime reconciles their changes and
  keeps semantic/authority changes reviewed. It is not a destination or a
  generic sync peer.
- Browser-specific APIs are hidden behind a product-oriented adapter.
