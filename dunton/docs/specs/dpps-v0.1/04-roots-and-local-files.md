# 4. Roots and local files

## 4.1 Root declarations

`.dunton/roots.json` declares portable roots. It MUST NOT contain device-specific absolute paths.

Each root has:

- stable `root_id` and `alias`;
- `kind`;
- `portable_mode`;
- required capabilities;
- sensitivity and egress policy;
- relocation hints such as Git remote or content fingerprint.

## 4.2 Root kinds

- `managed` — the Project directory or another package-managed subtree.
- `external` — arbitrary user-selected local directory.
- `git` — repository with Git-aware revision and worktree behavior.
- `generated` — managed output root.

## 4.3 Portable modes

- `reference` — export only root metadata and file references.
- `snapshot` — include selected immutable snapshots.
- `include` — include the root content subject to export policy.
- `exclude` — root metadata may remain, content is omitted.

## 4.4 Capabilities

Capabilities are independent booleans or policies:

```text
read
create
write
watch
execute
git
index_local
cloud_egress
```

`cloud_egress` uses an egress policy rather than a simple boolean.

`watch` permits local observation of changes beneath the attached root. It does
not itself standardize a file-authority model, approve a semantic Project
write, authorize model/network egress, or make a normal editor a DPPS Core
Writer. A later Open Vault profile will define reconciliation receipts and
review/recovery behavior for selected human-facing files.

## 4.5 Device mapping

A local Runtime maps `root_id` or `alias` to a device path in a nonportable store under `.dunton/local/` or the OS application data directory.

An importer resolves roots by:

1. package-managed relative location;
2. exact Git remote and revision;
3. content fingerprint;
4. prior device mapping;
5. user selection.

## 4.6 File locators

```json
{
  "type": "file",
  "root_alias": "product-repo",
  "relative_path": "src/project/runtime.ts",
  "content_hash": "sha256:...",
  "revision": "git:abc123"
}
```

`relative_path` MUST stay within the root after normalization.

## 4.7 Storage modes

Resource metadata can describe:

- a live reference;
- an immutable snapshot;
- a managed file;
- a generated artifact;
- an opaque secret binding.

The mode affects export and write policy but does not change the Resource’s identity.

## 4.8 Writes

Recommended policies:

- `direct` — low-risk managed state;
- `proposed` — diff and review;
- `branched` — worktree/copy and merge.

A write request SHOULD include an expected revision. A mismatch produces a conflict rather than overwriting silently.

## 4.9 Large and binary content

Large roots SHOULD remain references unless an archive export is explicitly requested.

Binary changes SHOULD create a new version or snapshot. A visual diff MAY be attached as an Artifact.
