# Local files and portability

## Local files are live Project resources

Dunton should not treat local files as temporary attachments. A local file can be a specification, repository file, dataset, research note, generated report, design asset, download, or evidence item that changes over time.

Web and local resources should coexist in one graph. Example relationships:

```text
Notion specification
├── implemented_by → local repository
├── discussed_in   → email thread
├── validated_by   → local test report
├── informed_by    → browser sources
└── produced       → launch checklist
```

## Native Runtime

Both Dunton for Chrome and Dunton Browser should communicate with one native Runtime responsible for:

- scoped filesystem access;
- file watching and hashing;
- safe path resolution;
- snapshots, diffs, and three-way merge;
- Git operations and worktrees;
- local search and optional embeddings;
- local model execution;
- agent processes and sessions;
- keychain and credential use;
- background work;
- import, export, and sync.

A renderer or extension should never receive unrestricted native filesystem authority.

## Multiple roots

A Project may attach several roots:

```text
product-repo
extension-repo
research-documents
brand-assets
project-downloads
```

Each root independently grants:

- read;
- create;
- write;
- watch;
- execute;
- Git;
- local indexing;
- cloud egress.

## Resource storage modes

- **Reference:** live external file represented by root alias, relative path, revision, and hash.
- **Snapshot:** immutable captured copy.
- **Managed:** canonical file stored inside the Project package.
- **Generated:** artifact produced by a person or Run.
- **Secret:** keychain reference only; raw value never enters portable state.

## Portable location model

Absolute paths must not be canonical. Use root aliases and relative paths:

```text
dunton-file://product-repo/src/project/runtime.ts
dunton-artifact://<artifact-id>
dunton-resource://<resource-id>
```

Exports can include a thin reference to a repository revision, selected snapshots, or a full archive depending on policy.

## Portable format

A Project should exist as:

- an ordinary directory usable by humans and tools;
- optionally a deterministic `.duntonproject` ZIP package;
- optionally a Git repository or subtree.

Durable records use:

- Markdown for constitutions, status, results, and decisions;
- JSON for manifests and bounded objects;
- NDJSON for append-friendly entity streams and logs;
- YAML for human-edited automations;
- native file formats for artifacts;
- unified diffs for text modifications.

SQLite, full-text indexes, vector indexes, thumbnails, and caches are rebuildable.

## Export boundaries

Portable:

- project instructions and objective;
- resources and relationships;
- decisions, tasks, accepted memories;
- visible transcripts and action logs;
- artifacts and selected snapshots;
- skills, automations, and provider binding metadata.

Not exported raw:

- cookies and active sessions;
- passwords, passkeys, API keys, OAuth tokens;
- hidden model reasoning;
- absolute paths;
- proprietary provider memory unavailable through official exports.

## High-value browser ↔ file actions

- save a webpage as reference, Markdown, snapshot, or evidence;
- append a selection to a local note with citation;
- compare a webpage with a local specification;
- find local files relevant to the current page;
- create an implementation Run from an issue and repository;
- watch a webpage and propose updates to a living local report;
- make downloads Project-aware and preserve source provenance;
- generate local artifacts with source and Run attribution.
