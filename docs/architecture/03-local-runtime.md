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
- local search and rebuildable indexes;
- credential brokerage;
- local models;
- background scheduler;
- agent process management;
- MCP endpoints;
- import/export and schema migrations.

## Suggested implementation

Rust is preferred for the production Runtime because it is suitable for a long-lived native service with filesystem, process, IPC, and security responsibilities. A TypeScript prototype may be acceptable for early product validation if the capability boundary remains stable.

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
- actor and Run;
- review policy.

## Write modes

- **Direct:** managed low-risk files.
- **Proposed:** produce diff and await acceptance.
- **Branched:** write to worktree/copy and merge later.

## Cache policy

The Runtime may maintain:

- SQLite materialized state;
- FTS indexes;
- embeddings;
- thumbnails;
- extracted text;
- browser snapshot caches.

All caches must be rebuildable from portable state plus attached roots.

## Process lifecycle

- survives UI restarts;
- uses explicit version negotiation;
- supports safe shutdown and recovery;
- persists Run metadata before starting external processes;
- records capability requests and decisions;
- can reconnect to supported agent runtimes after interruption.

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
