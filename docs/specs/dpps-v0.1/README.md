# Dunton Portable Project Specification — DPPS v0.1

**Status:** Draft  
**Version:** `0.1.0-draft`  
**Schema version:** `0.1`  
**Date:** 2026-08-12

DPPS defines a provider-neutral, inspectable representation of a long-lived Project that spans web resources, local files, repositories, decisions, tasks, memory, automations, provider bindings, and agent Runs.

## Why this exists

A browser Project should survive:

- closing every tab;
- switching browsers or devices;
- changing LLM providers;
- replacing Codex with Claude Code, OpenCode, or another agent;
- disconnecting cloud sync;
- exporting Dunton entirely.

DPPS is the minimum interoperability contract. Implementations may use databases, vector indexes, graph stores, or event sourcing internally, but they must be able to import and export the portable records defined here.

## Core principles

1. **The Project is canonical.** Provider Projects and Dunton-governed agent
   sessions are bindings or projections. A person-attached observed external
   session is device-local evidence, not a DPPS Binding or Run.
2. **Local-first ownership.** The durable representation is inspectable and can exist as an ordinary folder.
3. **Resources outlive Views.** Closing a tab does not delete the Project resource.
4. **Open formats.** Markdown, JSON, NDJSON, YAML, native files, and diffs.
5. **No raw secrets.** Credentials remain outside the package.
6. **No absolute paths.** Local roots use aliases and device-specific relocation.
7. **Provenance by default.** Durable facts, decisions, artifacts, and agent changes retain sources and actors.
8. **Agent outputs are reviewable.** Runs produce visible events and proposed changes, not hidden ownership of the Project.
9. **Local read and cloud egress are distinct.** A readable file is not automatically transmissible.
10. **Extensible without capture.** Namespaced extensions are allowed; portable core fields remain provider-neutral.
11. **Package first, destination second.** A DPPS package is the lossless
    portability path; external systems receive declared projections or explicit
    imports, never hidden canonicality or implied peer sync.
12. **Inspectable is not yet writable-vault conformance.** v0.1 folders and
    managed files are useful in ordinary tools, but v0.1 does not define a
    per-document/frontmatter mapping or external-change reconciliation profile.

## Documents

- [`00-overview.md`](00-overview.md)
- [`01-package-layout.md`](01-package-layout.md)
- [`02-identifiers-and-uris.md`](02-identifiers-and-uris.md)
- [`03-project-manifest.md`](03-project-manifest.md)
- [`04-roots-and-local-files.md`](04-roots-and-local-files.md)
- [`05-resources-relationships-and-provenance.md`](05-resources-relationships-and-provenance.md)
- [`06-memory-decisions-tasks.md`](06-memory-decisions-tasks.md)
- [`07-events-views-and-sync.md`](07-events-views-and-sync.md)
- [`08-runs-and-agent-interoperability.md`](08-runs-and-agent-interoperability.md)
- [`09-bindings-and-provider-projections.md`](09-bindings-and-provider-projections.md)
- [`10-security-egress-and-secrets.md`](10-security-egress-and-secrets.md)
- [`11-export-import-and-conformance.md`](11-export-import-and-conformance.md)

## Schemas and examples

- [`schemas/`](schemas/) — JSON Schema 2020-12 definitions.
- [`examples/minimal/`](examples/minimal/) — smallest conforming Project.
- [`examples/software-product/`](examples/software-product/) — richer browser/software Project with local roots, decisions, tasks, bindings, automation, View, and Run.

## Validate

From the app root, validate both bundled examples with:

```bash
npm run validate:dpps
```

The wrapper hashes [`requirements.txt`](requirements.txt), provisions an
isolated virtual environment under the operating system's temporary directory
on first use, and runs both examples. It writes no environment into the
repository.

For direct or custom validation, install the declared packages in your chosen
Python environment:

```bash
python3 -m pip install -r docs/specs/dpps-v0.1/requirements.txt
```

Then validate a DPPS folder:

```bash
python3 docs/specs/dpps-v0.1/tools/validate_dpps.py /path/to/project
```

Package a Project as a `.duntonproject` ZIP:

```bash
python tools/package_project.py /path/to/project output.duntonproject --mode standard
```

This reference packager proves package export only. It is not an adapter for
Notion or another external destination; those later Projection capabilities
require the contract in
[ADR-0020](../../decisions/ADR-0020-portable-interchange-and-destination-projections.md).
It also does not make the output a live Open Project Vault; the later Vault
profile and local reconciliation contract are described in
[ADR-0022](../../decisions/ADR-0022-open-project-vaults-and-external-edit-reconciliation.md).

## Stability

This is a prototype contract. Before `1.0`, fields may change with a migration. Implementations should preserve unknown namespaced extension data and reject unsupported major schema versions rather than silently discarding records.
