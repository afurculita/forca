# 1. Package layout

## 1.1 Minimal Project

A conforming Project directory MUST contain:

```text
DUNTON.md
.dunton/
└── project.json
```

`DUNTON.md` is the human-readable Project constitution. `.dunton/project.json` is the machine-readable manifest.

## 1.2 Recommended layout

```text
Project-Name/
├── DUNTON.md
├── AGENTS.md                     Optional provider/tool projection
├── CLAUDE.md                     Optional provider/tool projection
├── artifacts/                    Managed outputs
├── sources/                      Included snapshots and documents
├── skills/                       Portable Skills
└── .dunton/
    ├── project.json
    ├── roots.json
    ├── resources.ndjson
    ├── relationships.ndjson
    ├── memories.ndjson
    ├── decisions.ndjson
    ├── tasks.ndjson
    ├── events.ndjson
    ├── bindings.json
    ├── automations.yaml
    ├── conflicts.ndjson          Optional unresolved conflicts
    ├── views/                    Optional device/window state
    ├── runs/                     Portable Run records
    ├── cache/                    Rebuildable; excluded by default
    └── local/                    Device-local; MUST NOT be packaged by default
```

## 1.3 Required and optional files

| Path | Status | Purpose |
|---|---|---|
| `DUNTON.md` | Required | Human-readable objective, context, and policy |
| `.dunton/project.json` | Required | Project manifest |
| `.dunton/roots.json` | Optional | Portable root declarations |
| `.dunton/resources.ndjson` | Optional | Current Resource records |
| `.dunton/relationships.ndjson` | Optional | Typed graph edges |
| `.dunton/memories.ndjson` | Optional | Durable/project memory |
| `.dunton/decisions.ndjson` | Optional | Decisions and rationale |
| `.dunton/tasks.ndjson` | Optional | Project task state |
| `.dunton/events.ndjson` | Optional but recommended | Append-only audit/history |
| `.dunton/bindings.json` | Optional | External/provider/runtime bindings |
| `.dunton/automations.yaml` | Optional | Human-editable automation definitions |
| `.dunton/views/*.json` | Optional | Device/window Views |
| `.dunton/runs/*` | Optional | Run packages |
| `.dunton/cache/**` | Noncanonical | Rebuildable indexes/caches |
| `.dunton/local/**` | Device-local | Path mappings and local secrets metadata; not portable |

## 1.4 Path rules

- All package paths use `/` separators.
- Paths MUST be relative to the package root.
- `..` path segments are forbidden in portable records.
- Absolute POSIX paths, Windows drive paths, UNC paths, and home-directory shortcuts MUST NOT appear in canonical file locators.
- Symlinks MAY exist in a directory Project but exporters SHOULD resolve or explicitly record them; a package MUST NOT contain a symlink that escapes the package root.
- Case sensitivity follows the package filesystem. Implementations SHOULD detect collisions that would break on case-insensitive systems.

## 1.5 NDJSON

Each non-empty line in an `.ndjson` file is one independent JSON object conforming to the relevant schema.

- UTF-8 encoding.
- Newline-delimited.
- Blank lines MAY be ignored.
- Writers SHOULD append a trailing newline.
- Duplicate entity IDs are invalid unless the file is explicitly an append-only log and the schema permits versioned records. DPPS entity files represent current state and therefore MUST contain at most one live record per ID.

## 1.6 Managed and external content

Files under `artifacts/`, `sources/`, and `skills/` are package-managed by default.

External local files are represented through Root aliases and relative paths. They are not copied unless an export mode or Resource policy includes a snapshot.

## 1.7 Caches

`.dunton/cache/` MAY contain SQLite, FTS, embedding indexes, thumbnails, extracted text, or graph materializations. A conforming export MUST be valid without this directory.
