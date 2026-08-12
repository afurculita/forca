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

### Dunton Browser

Use a typed local IPC boundary—Chromium Mojo to a broker process, Unix domain sockets, named pipes, or a generated RPC layer—without exposing raw Runtime endpoints to arbitrary webpages.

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
