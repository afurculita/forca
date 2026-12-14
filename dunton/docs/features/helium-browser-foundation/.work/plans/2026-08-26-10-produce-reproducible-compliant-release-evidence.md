---
issue: 10-produce-reproducible-compliant-release-evidence.md
write_paths:
  - apps/dunton/release/provenance/**
  - apps/dunton/release/compliance/**
exclusive_resources:
  - dunton-helium-derivative-checkout
---

# Reproducible Release Evidence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce and fail-closed validate compact release evidence that binds the real issue-01 Dunton derivative to immutable inputs, an independent clean-runner result, and complete corresponding-source/compliance materials for US-25, US-26, and US-27.

**Architecture:** After issue 01 completes its reviewed focused `L3.commit` and releases the shared derivative checkout, add a standard-library Python evidence validator, deterministic app archiver, clean-run recorder, and one deterministic release-packet producer under `release/provenance`, backed by a machine-readable material-role contract under `release/compliance`. The main evaluator imports the fixed repository-owned upstream validator and authenticates the canonical `helium-upstream-baseline/evidence` package itself before it examines release records; callers cannot substitute a baseline root or self-asserted `GO` JSON. Issue 01's `application.json` remains immutable build-time evidence and never acquires commit, tag, source-archive, or release facts. Tasks 1–4 build contract/tooling; Task 5 requires the exact SHA reported by issue 01 L3.commit as explicit operator and CLI input, then the packet producer creates a separate post-commit receipt and all release/compliance records around that immutable application receipt. Producer and runner both turn `artifacts/Dunton.app` into the one comparable file `artifacts/Dunton.app.tar` with the same deterministic argv; only the real commit/tag/source/application/binary-bound packet may satisfy issue acceptance.

**Tech Stack:** Python 3 standard library (`argparse`, `hashlib`, `json`, `pathlib`, `platform`, `subprocess`, `unittest`), JSON, Markdown.

**Solution category:** Clean & elegant — this extends the existing immutable JSON + Python fail-closed evidence convention without changing the upstream baseline, adding runtime dependencies, or mixing signing/updater scope into provenance.

**Scheduling prerequisite and acquisition:** Do not start Task 1 until issue 01's reviewed focused `L3.commit` has handed off its exact 40-hex SHA and released `dunton-helium-derivative-checkout`. Issue 10 then acquires that resource exclusively before any task runs and holds it through Task 6 verification; a missing review, SHA, or resource release is a scheduling blocker, never an input to infer.

---

## Claim summary

- `apps/dunton/release/provenance/**` — release-evidence schema enforcement, clean-run execution/capture, tests, and operator instructions.
- `apps/dunton/release/compliance/**` — canonical required-material roles and the corresponding-source/licensing handoff contract.
- `dunton-helium-derivative-checkout` is acquired by issue 10 only after issue 01's reviewed focused `L3.commit` hands off its exact SHA and releases the resource; it serializes every issue-10 task, while the external checkout, clean runner, and raw evidence remain outside Git.

## Pre-write domain pressure-test

- Canonical terms are already fixed by PRD US-25–US-27 and the feature decision “Release engineering is a shipping gate, not follow-up.”
- The upstream-baseline U0 `GO` is an immutable input authenticated by the main evaluator. Its optional U1 run remains untouched and unattempted; its separate distribution `NO-GO` must not be misrepresented as release clearance.
- No glossary, feature decision, or open-question change is needed. The sibling cascade references only establish downstream dependency on this foundation.

## File structure

- Create `apps/dunton/release/provenance/validate_release_evidence.py` — strict loader and fail-closed evaluator/CLI for all three story contracts.
- Create `apps/dunton/release/provenance/test_validate_release_evidence.py` — temporary portable-package fixtures and mutation tests for pins, hashes, paths, secrets, runner evidence, and compliance completeness.
- Create `apps/dunton/release/provenance/record_clean_run.py` — execute an argv-only build command and atomically record its log, environment, status, output hashes, and declared deterministic exceptions.
- Create `apps/dunton/release/provenance/archive_app.py` — canonical deterministic `Dunton.app` directory-to-tar conversion shared by producer and clean runner.
- Create `apps/dunton/release/provenance/test_record_clean_run.py` — success/failure/spec-validation tests for the recorder.
- Create `apps/dunton/release/provenance/produce_release_packet.py` — closed-schema `init`, `prepare`, `runner-response`, and `finalize` producer for every release/compliance record and deterministic transfer packet.
- Create `apps/dunton/release/provenance/test_produce_release_packet.py` — producer determinism, closed-input, explicit-SHA, bundle-import, compliance-output, and transfer-binding tests.
- Create `apps/dunton/release/provenance/README.md` — exact release package layout, preparation order, commands, verdict semantics, and proof limits.
- Create `apps/dunton/release/compliance/required-materials.json` — schema version 1 list of required US-27 material roles and validation kind.
- Create `apps/dunton/release/compliance/README.md` — release-matched source, notices, credits, GPL offer, and legal-review boundary.

### Task 1: After issue-01 handoff and resource acquisition, define and validate the release evidence contract (tooling only)

**Files:**
- Create: `apps/dunton/release/compliance/required-materials.json`
- Create: `apps/dunton/release/provenance/test_validate_release_evidence.py`
- Create: `apps/dunton/release/provenance/validate_release_evidence.py`

- [ ] **Step 1: Write the required-material contract**

Create this complete data file; the validator loads it instead of duplicating the list:

```json
{
  "schema_version": 1,
  "roles": [
    {"role": "release-source-tag", "kind": "git-tag-record"},
    {"role": "corresponding-source-manifest", "kind": "json"},
    {"role": "dunton-workspace-source", "kind": "source-member"},
    {"role": "helium-core-source", "kind": "source-member"},
    {"role": "helium-packaging-source", "kind": "source-member"},
    {"role": "chromium-source", "kind": "source-member"},
    {"role": "ungoogled-chromium-inputs", "kind": "source-member"},
    {"role": "submodule-source-set", "kind": "source-member"},
    {"role": "fetched-component-set", "kind": "source-member"},
    {"role": "asset-input-set", "kind": "source-member"},
    {"role": "tool-input-set", "kind": "source-member"},
    {"role": "build-reconstruction", "kind": "source-member"},
    {"role": "component-records", "kind": "json"},
    {"role": "sbom-spdx-json", "kind": "spdx-json"},
    {"role": "third-party-notices", "kind": "nonempty-text"},
    {"role": "credits", "kind": "nonempty-text"},
    {"role": "gpl-source-offer", "kind": "json"},
    {"role": "secret-scan-report", "kind": "json"}
  ]
}
```

This contract has exactly ten roles whose `kind` is `source-member`. `corresponding-source-manifest` is one additional, separate material and is never counted as a source-member role.

- [ ] **Step 2: Write failing validator tests**

Build one valid release tree per test in `tempfile.TemporaryDirectory()`. The fixture writes small binary/source/script files, calculates their real hashes, and binds them to digests/pins read from `CANONICAL_BASELINE_ROOT`; it never authors a passing baseline JSON. For tamper tests only, copy the canonical package to a temporary directory, patch `CANONICAL_BASELINE_ROOT` while retaining the fixed repository-owned validator module, mutate one copied record, and assert authentication fails. Write these exact release record shapes:

```python
release = {
    "schema_version": 1,
    "release_id": "dunton-0.1.0-alpha.1",
    "inputs": [
        input_record("chromium", "git-commit", CHROMIUM),
        input_record("ungoogled-chromium", "content-sha256", digest(patch_stack)),
        input_record("helium-core", "git-commit", CORE),
        input_record("helium-macos-packaging", "git-commit", PACKAGING),
        input_record("dunton-patch-tail", "git-tree", "1" * 40),
        input_record("submodule", "git-commit", "2" * 40),
        input_record("component", "content-sha256", digest(component_archive)),
    ],
    "binary": {**file_record("artifacts/Dunton.app.tar", binary_archive), "role": "dunton-app-archive"},
    "source_release": {
        "issue01_commit": ISSUE01_SHA,
        "tag": "dunton-browser-source/dunton-0.1.0-alpha.1",
        "tag_object": TAG_OBJECT,
        "tag_target": ISSUE01_SHA,
        "tag_bundle": file_record("source/release-source.bundle", tag_bundle),
        "corresponding_source_manifest_sha256": digest(source_manifest),
        "corresponding_source_set_sha256": canonical_source_member_set(source_manifest),
        "binary_sha256": digest(binary),
        "application_receipt_sha256": digest(application_receipt),
        "post_commit_provenance": file_record("provenance/post-commit-provenance.json", post_commit_receipt),
        "tagged_product": {
            "product_tree_oid": PRODUCT_TREE_OID,
            "contract_tree_oid": CONTRACT_TREE_OID,
            "patches_tree_oid": PATCHES_TREE_OID,
            "assets_tree_oid": ASSETS_TREE_OID,
            "product_contract_sha256": PRODUCT_CONTRACT_SHA256,
            "patch_inventory_sha256": PATCH_INVENTORY_SHA256,
            "asset_inventory_sha256": ASSET_INVENTORY_SHA256,
            "app_tree_sha256": APP_TREE_SHA256,
        },
    },
    "baseline": {
        "source_inventory_sha256": digest(baseline / "source-inventory.json"),
        "verdict_sha256": digest(baseline / "verdict.json"),
    },
}
```

In that snippet, `baseline` is `validate_release_evidence.CANONICAL_BASELINE_ROOT`, and `CORE`, `PACKAGING`, and `CHROMIUM` come from its authenticated inventory rather than duplicated fixture constants. `application.json` contributes only immutable build-time contract/patch/asset and app-tree facts. `provenance/post-commit-provenance.json`, created by issue 10, binds SHA-256 of those exact application-receipt bytes to the explicit issue-01 commit, annotated tag object/target, derived tagged-source facts, the closed corresponding-source manifest/member set, producer app-tree receipt, and release archive.

`clean-runner.json` must use schema version 1, the same `release_id`, `status: "passed"`, `exit_code: 0`, `independent: true`, unequal 64-hex producer/runner fingerprints, a non-empty argv array, an environment object with `os`, `os_version`, `architecture`, and `toolchain`, the release input-set digest, output records containing the binary role/hash, and an explicit `deterministic_exceptions` array. `compliance.json` must use schema version 1, bind the same release ID/input-set/binary/source hashes, list each required material exactly once, list every release input ID in `component_input_ids`, and identify the closed corresponding-source manifest and member-set hash in `source_offer`.

Add nineteen `unittest.TestCase` methods: retain the existing sixteen names, then add `test_post_commit_receipt_binds_immutable_application_bytes_without_requiring_later_fields`, `test_exact_operator_commit_is_required_and_latest_path_history_is_never_inferred`, and `test_release_bundle_is_imported_and_resolved_in_a_temporary_repository`. Put all three story comments above the fixture-contract and cross-story provenance methods. The fixture-contract test proves validator logic only and asserts exactly ten `source-member` roles plus one separate `corresponding-source-manifest` material; adding, removing, reclassifying, or duplicating either class fails. Baseline tests retain their tamper/substitution coverage. Provenance tests mutate arbitrary tags, tag targets, focused commits, bundle objects, source/binary hashes, archive roles/paths, contract/patch/asset bytes and inventories, application-receipt bytes, post-commit receipt fields, and normalized app-tree hashes. The explicit-commit test creates a newer unrelated path commit and proves omission, `HEAD`, `git log`, and that newer SHA cannot replace the exact operator/L3.commit SHA. The bundle test imports the bundle into an empty temporary bare repository, then mutates the bundled ref/tag object/peeled commit independently. Every cross-binding mismatch must produce a `source-derivation:`, `post-commit-provenance:`, or `receipt-binary:` blocker and block all three stories.

Each mutation asserts the exact blocker prefix (`input:`, `baseline:`, `clean-runner:`, `compliance:`, `path:`, or `secret:`) and the affected story is `blocked`; the happy path asserts `status == "valid"`, `verdict == "GO"`, and all three stories are `satisfied`.

- [ ] **Step 3: Run the validator test to verify it fails**

Run from the repository root:

```bash
python3 -m unittest apps/dunton/release/provenance/test_validate_release_evidence.py -v
```

Expected: FAIL with `ModuleNotFoundError` for `validate_release_evidence` because the validator does not exist yet.

- [ ] **Step 4: Implement the minimal strict validator**

Implement the following constants exactly; private helpers may only support the enumerated rules and must return stable blocker strings rather than raise on hostile evidence:

```python
SHA256 = re.compile(r"[0-9a-f]{64}")
GIT_OID = re.compile(r"[0-9a-f]{40}")
REQUIRED_INPUT_ROLES = {
    "chromium", "ungoogled-chromium", "helium-core",
    "helium-macos-packaging", "dunton-patch-tail", "submodule", "component",
}
REVISION_PATTERNS = {
    "git-commit": GIT_OID,
    "git-tree": GIT_OID,
    "content-sha256": SHA256,
}
SECRET_KEYS = re.compile(r"(?:token|password|secret|private[_-]?key|cookie)", re.I)
SECRET_VALUES = re.compile(r"(?:BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,}|Bearer\s+\S+)")

```

Define `APP_ROOT = Path(__file__).resolve().parents[2]`, `REPOSITORY_ROOT = APP_ROOT.parents[1]`, `CANONICAL_BASELINE_ROOT = APP_ROOT / "docs/features/helium-upstream-baseline/evidence"`, and `CANONICAL_BASELINE_VALIDATOR = CANONICAL_BASELINE_ROOT / "validate_evidence.py"`. Expose typed functions named `digest(path)`, `strict_load(path)`, `portable_file(root, value)`, `canonical_input_set(inputs)`, `authenticate_canonical_baseline()`, `import_and_resolve_tag_bundle()`, `evaluate(evidence_root, material_contract, issue01_commit)`, and `main()`. `issue01_commit` is a required 40-lowercase-hex CLI/API argument supplied from issue 01 L3.commit; no code path may infer it from `HEAD`, path history, a receipt, or the tag.

The implementation rules are exact:

1. Load `release.json`, `clean-runner.json`, `compliance.json`, both baseline JSON files, and `required-materials.json` with duplicate-key rejection; unknown schema versions or wrong scalar/collection types are malformed.
2. Normalize only POSIX relative file paths. Reject empty, `.`, `..`, absolute, backslash, repeated-separator, dot-segment, missing, non-file, and any symlink in the root-to-leaf chain. Recompute every size/hash.
3. Require the explicit operator commit, focused path set, clean product subtree, exact immutable application bytes, exact tag, and temporary-repository bundle resolution. Derive product subtree and contract/patch/asset facts from that commit. Require one separate `corresponding-source-manifest` material, then load it with duplicate-key rejection and require exactly ten source-member roles, unique stable IDs/paths, valid size/hash/revision/input bindings, and canonical member-set hash. Authenticate Chromium, ungoogled-Chromium, submodule, fetched component/asset, and tool rows against canonical baseline source-inventory/retained-artifact closure; verify every member byte; and run reconstruction in a fresh isolated root to prove the declared targets/apply order reproduce the exact pre-product-tail source/input state consumed by issue 01. Compare build-time facts only with immutable `application.json`; compare commit/tag/tree/source-manifest/member-set/application-byte/producer-app/release-archive facts only with post-commit provenance. Inventory-only or unreconstructable source evidence fails.
4. `authenticate_canonical_baseline()` must load `CANONICAL_BASELINE_VALIDATOR` with `importlib.util.spec_from_file_location`, call that module's `evaluate(CANONICAL_BASELINE_ROOT)`, regenerate its outputs with `generated_outputs`, and require every generated byte to equal the canonical file before accepting status `valid`, baseline verdict `GO`, and zero baseline blockers. It then returns the already-validated inventory/result used for pin and digest comparisons. Never trust `release.json`'s baseline status, a copied verdict's claims, or validator code below a caller-supplied root. Require exact equality between release Helium core, packaging, and Chromium revisions and the authenticated `selected_pair.core.commit`, `selected_pair.packaging.commit`, and `verified_dependency_facts.chromium.commit`. Read `optional_replay` only to report it; never require or execute U1.
5. Compute `input_set_sha256` as SHA-256 of compact, sorted-key JSON over inputs sorted by ID. Require the same value in clean-runner and compliance records.
6. Require a passed, exit-zero independent runner, distinct fingerprints, exact build/archive argv, and one regular-file `dunton-app-archive` output whose hash equals `release.json.binary.sha256`. Recompute normalized producer/runner app-tree hashes. Compare the producer app-tree hash only with immutable `application.json.binary.app_tree_sha256`; bind that build-time fact to the later commit/tag/source/release chain only through `post-commit-provenance.json`, which contains the exact application byte hash, explicit commit, tag name/object/target, four derived tree OIDs, three derived inventory hashes, corresponding-source manifest/member-set hashes, producer app-tree receipt/hash, release archive role/path/hash, and clean-run-spec hash. Require the detached request manifest to bind the exact post-commit receipt, clean-run spec, and closed request member set; require the response manifest to bind the request archive SHA-256 and closed response member set. The runner app-tree/archive must equal the producer/release values. No field is backfilled into `application.json`, and exceptions cannot waive equality.
7. Load `required-materials.json`; require every listed role exactly once and no unknown role. Require exactly ten `source-member` materials and exactly one separate `corresponding-source-manifest` material. All eleven files are first-class release materials whose hashes equal the manifest, authenticated input closure, post-commit receipt, source-tag record, GPL offer, component records, SBOM, and compliance record. Require valid SPDX/component/notices/credits/GPL/secret evidence. The release-source-tag JSON repeats the exact release ID, issue-01 commit, tag object/target/bundle, application byte hash, corresponding-source manifest/member-set hashes, producer app-tree receipt, and release archive hash. Source, producer, runner, and release bindings are conjunctive.
8. Recursively scan JSON keys/strings and text compliance files for the secret patterns above. Do not decode binary/archive bodies.
9. Return sorted unique blockers and canonical baseline/story summaries. Any malformed/path/secret, unsafe-archive/manifest, source-closure/reconstruction, `source-derivation:`, `post-commit-provenance:`, bundle-import, explicit-commit, or `receipt-binary:` error blocks all three stories. `GO` requires zero blockers.
10. CLI arguments are exactly required `--evidence-root`, required `--issue01-commit`, optional `--material-contract`, and `--check`; print stable sorted JSON. Reject absent/non-40-hex commit, `--baseline-root`, and every unknown argument.

- [ ] **Step 5: Run the validator tests to verify they pass**

```bash
python3 -m unittest apps/dunton/release/provenance/test_validate_release_evidence.py -v
```

Expected: `Ran 19 tests` and `OK`.

### Task 2: Record a clean reproduction without shell or ambient-secret capture (tooling only)

**Files:**
- Create: `apps/dunton/release/provenance/test_record_clean_run.py`
- Create: `apps/dunton/release/provenance/record_clean_run.py`
- Create: `apps/dunton/release/provenance/archive_app.py`

- [ ] **Step 1: Write failing recorder tests**

Use a temp work root and a build command that creates `artifacts/Dunton.app/Contents/MacOS/Dunton`. Add four `unittest.TestCase` methods named `test_passed_command_records_exact_argv_environment_log_and_output_hash`, `test_failed_command_records_failed_status_and_returns_nonzero`, `test_spec_rejects_shell_string_same_runner_secret_fields_and_outside_output`, and `test_app_archive_is_byte_deterministic_with_normalized_metadata`.

The first asserts atomic `clean-runner.json`, a portable log path, exit 0, exact `dunton-app-archive` output hash/path, explicit empty exceptions, and only the four allowlisted environment keys. The second asserts the failed record still exists and cannot look passed. The third table-tests malformed input before any subprocess starts, including any archive argv/role/path variation. The fourth creates equivalent app trees with different mtimes/ownership metadata and asserts byte-identical `artifacts/Dunton.app.tar`; symlink targets are archived without traversal, files are sorted, and an output symlink or non-`.app` input fails.

- [ ] **Step 2: Run the recorder tests to verify they fail**

```bash
python3 -m unittest apps/dunton/release/provenance/test_record_clean_run.py -v
```

Expected: FAIL with `ModuleNotFoundError` for `record_clean_run` or `archive_app`.

- [ ] **Step 3: Implement the argv-only recorder**

Implement `archive_app.py` first: walk the `.app` without following symlinks; emit an uncompressed POSIX pax tar in lexicographic path order; normalize uid/gid to `0`, uname/gname to `root`, mtime to `0`, directory mode to `0755`, regular-file mode to `0755` only when any executable bit is present and otherwise `0644`; preserve symlink link text; reject device/socket/FIFO entries, path escapes, and an existing/symlink output. Then implement `record_clean_run.py` with `load_spec(path)`, `record(spec_path, work_root, evidence_root)`, and `main()`, using this exact allowlist:

```python
ALLOWED_ENVIRONMENT = {"os", "os_version", "architecture", "toolchain"}

```

`clean-run-spec.json` has schema version 1, release ID, input-set SHA-256, unequal producer/runner fingerprint SHA-256 values, `independent: true`, exact `build_command` `['node', 'source-workspace/apps/dunton/apps/browser/product/build-product.mjs', '--packaging-root', 'helium-macos', '--architecture', 'arm64', '--artifact-dir', 'artifacts', '--application-input', 'runner-evidence/application-input.json', '--application-evidence', 'runner-evidence/application.json']`, exact `archive_command` `['python3', 'apps/dunton/release/provenance/archive_app.py', '--app', 'artifacts/Dunton.app', '--output', 'artifacts/Dunton.app.tar']`, exactly the four allowlisted environment string fields, one output whose role is `dunton-app-archive`, whose path is `artifacts/Dunton.app.tar`, and whose `producer_sha256` is copied byte-for-byte from `post-commit-provenance.json.release_archive.sha256`, plus an explicit deterministic-exceptions array. With `work_root=clean-work`, every relative path resolves beneath `clean-work`; reconstruction creates `clean-work/source-workspace`, `clean-work/helium-macos`, and `clean-work/apps/dunton/release/provenance`. Issue-01 `apply-product.mjs` creates fresh `clean-work/runner-evidence/application-input.json`; build-product alone creates fresh immutable `clean-work/runner-evidence/application.json`. Neither command addresses or overwrites producer `apps/dunton/apps/browser/product/evidence/application.json`. `finalize` later copies the producer archive hash into `release.json.binary.sha256`. Reject unknown keys, secret-like keys/values, shell strings, path escapes, symlinks, output directories, and any other command/output role/path. Run build then archive with `subprocess.run(argv, cwd=work_root, shell=False, stdout=log, stderr=STDOUT)`. Hash the log, runner-only application receipt, and exact archive; record missing outputs as blockers and return the first nonzero exit.

- [ ] **Step 4: Run recorder tests to verify they pass**

```bash
python3 -m unittest apps/dunton/release/provenance/test_record_clean_run.py -v
```

Expected: `Ran 4 tests` and `OK`.

### Task 3: Produce the complete release packet deterministically (tooling only)

**Files:**
- Create: `apps/dunton/release/provenance/produce_release_packet.py`
- Create: `apps/dunton/release/provenance/test_produce_release_packet.py`

- [ ] **Step 1: Write eight failing producer tests**

Add the existing six producer tests plus `test_request_archive_rejects_unsafe_members_before_extraction` and `test_response_archive_rejects_unsafe_members_before_extraction`. Fixtures use isolated Git repositories and fake app/source trees. Assert `prepare` creates every required record, exactly ten source-member files, one separate corresponding-source manifest material, the request archive, detached request manifest, extractor copy/hash, and archive checksum. Mutate the material contract and produced set to eleven or nine source-member roles, or to zero/two manifest materials, and require failure. Assert `finalize` alone creates release/compliance after a valid safely extracted response. Each new test table-mutates absolute member names, `../` traversal, normalized duplicate names, symbolic links, hard links, character/block devices, FIFO/socket/special entries, missing/extra members, size/hash mismatch, and archive-vs-manifest mismatch. Every mutation must fail before any destination file is written and must block all three stories.

- [ ] **Step 2: Run the producer tests to verify RED**

```bash
python3 -m unittest apps/dunton/release/provenance/test_produce_release_packet.py -v
```

Expected: FAIL with `ModuleNotFoundError` for `produce_release_packet`.

- [ ] **Step 3: Implement one closed-schema, six-mode producer**

Implement `init`, `prepare`, `extract`, `reconstruct`, `runner-response`, and `finalize` subcommands in `produce_release_packet.py`. Every parser rejects unknown CLI flags and every JSON loader rejects duplicate/unknown/missing keys.

`operator-input.json` schema version 1 contains exactly: `release_id`, `issue01_commit`, `source_tag`, `producer_fingerprint_sha256`, `runner_fingerprint_sha256`, `runner_environment` with exactly `os`, `os_version`, `architecture`, `toolchain`, and `source_offer_uri`. `init` requires `--issue01-commit` and writes this canonical JSON; the commit must be 40 lowercase hex. `prepare` requires the same `--issue01-commit` separately and rejects disagreement with the file.

`post-commit-provenance.json` schema version 1 contains exactly: `release_id`, `issue01_commit`, `application_receipt`, `tag`, `tagged_product`, `corresponding_source` (`manifest_path`, `manifest_sha256`, canonical member-set SHA-256, and every member role/path/hash), `producer_app_receipt`, `release_archive`, and `clean_run_spec_sha256`. These are issue-10 facts; the producer never writes them into `application.json`. The subsequently generated detached request manifest binds the exact post-commit receipt hash and clean-run-spec hash without introducing a receipt/request cycle.

`prepare` receives explicit repository, derivative, application-receipt, app, canonical-baseline evidence, and output roots. It authenticates the baseline and retained-input records, verifies the explicit commit/receipt/tag, and creates the one separate `corresponding-source-manifest` material at `corresponding-source/manifest.json`. Required unique source-member roles are exactly ten: focused Dunton workspace source/tag bundle; Helium core and packaging tag/bundles; authenticated transitive Chromium source; ungoogled-Chromium patches/configuration/input bytes; recursive submodule sources; fetched component archives; build-time asset inputs; compiler/tool inputs; and deterministic reconstruction/build instructions. Each manifest row contains role, stable ID, portable regular-file path, size, SHA-256, authenticated revision/input ID, reconstruction target, and apply order. Every byte needed by the issue-01 apply/build command is copied into those ten members; a URL, mutable checkout path, inventory-only row, absent retained input, non-ten member count, or non-one manifest count is a blocker. Each member and the manifest are separate compliance materials, and the canonical ten-member-set hash is bound into post-commit provenance.

The producer generates component/SBOM/notices/credits/GPL/secret evidence from this closed source set and generates the exact clean-run spec. `reconstruct` validates every corresponding-source member, then deterministically creates `clean-work/source-workspace`, checks out the explicit Dunton commit, creates `clean-work/helium-macos` and its Helium core tree at authenticated revisions, restores transitive Chromium/ungoogled inputs, recursive submodules, fetched components/assets/tools to manifest-declared targets, verifies the reconstructed source/input hashes, and stops before applying the Dunton product tail. The subsequent issue-01 apply/build commands consume only these reconstructed paths and the runner-only receipt paths; no network or producer checkout is an undeclared rebuild input.

For request/response transport, emit a detached closed manifest listing every archive member's unique normalized POSIX path, size, and SHA-256. Archives contain only regular-file members and no directory headers. `extract --kind request|response` first opens every header without extracting; rejects absolute/empty/dot/backslash/`..`/duplicate-normalized names, symlink/hardlink/device/FIFO/socket/special types, and any mismatch with the detached manifest; then creates a fresh mode-`0700` temporary directory, creates parent directories itself, writes regular files without following links, verifies each resolved path remains contained plus every size/hash, and atomically renames the completed directory. Failure removes the temporary root and leaves the requested destination absent.

`runner-response` accepts only the verified request root and completed clean work root. It creates canonical `runner-response-manifest.json` with request hash, clean-runner record/log/archive paths and hashes, app-tree hash, runner fingerprint, and passed status; then creates deterministic `runner-response.tar` plus checksum. `finalize` requires the same explicit commit, verifies request/response checksums and every inner path/hash, imports/resolves the tag bundle again, re-derives post-commit facts, authenticates baseline evidence, and only then atomically writes `release.json` and `compliance.json`. Partial output stays under a same-root temporary directory and is removed on failure; final promotion uses `os.replace` per file.

- [ ] **Step 4: Run producer tests to verify GREEN**

```bash
python3 -m unittest apps/dunton/release/provenance/test_produce_release_packet.py -v
```

Expected: `Ran 8 tests` and `OK`.

### Task 4: Document the reproducible operator and compliance handoff (tooling only)

**Files:**
- Create: `apps/dunton/release/provenance/README.md`
- Create: `apps/dunton/release/compliance/README.md`

- [ ] **Step 1: Write the provenance operator guide**

Document this exact sequence and proof boundary:

```markdown
# Dunton release provenance

1. Wait for issue 01's focused commit, record its 40-hex SHA, and create the exact annotated tag `dunton-browser-source/dunton-0.1.0-alpha.1` resolving to that SHA; later releases derive the same `dunton-browser-source/{release_id}` form, and an arbitrary label is not release-source evidence.
2. Copy the immutable U0 `source-inventory.json` and `verdict.json` digests into `release.json`; do not derive a new source pair here.
3. Run `produce_release_packet.py init` and `prepare`; the producer, not an operator, creates every source/binary/compliance material and the separate post-commit receipt beneath one fresh evidence root.
4. Transfer the producer-generated request/checksum; on the second clean macOS runner execute the exact checkout/apply/build/archive/record/response commands; verify the response checksum after transfer back.
5. Run `produce_release_packet.py finalize`; require the post-commit receipt, tag import, source archive, immutable application bytes, producer archive, runner archive, `release.json`, and `compliance.json` to form one hash-bound chain.
6. Run `validate_release_evidence.py --issue01-commit "$DUNTON_ISSUE01_SHA" --check`; retain its verdict with the release. Any blocker is `NO-GO`.

The U0 baseline proves unchanged-upstream build/smoke only. Optional U1 is not invoked by these tools. A Dunton release remains blocked until its own evidence has no blockers and the later signing/update gates pass. SHA-256 seals consistency and correspondence; release Git/tag attestation supplies authenticity.
```

Include the literal command forms:

```bash
python3 apps/dunton/release/provenance/record_clean_run.py \
  --spec "$DUNTON_CLEAN_RUN_SPEC" \
  --work-root "$DUNTON_CLEAN_WORK_ROOT" \
  --evidence-root "$DUNTON_RELEASE_EVIDENCE_ROOT"

python3 apps/dunton/release/provenance/validate_release_evidence.py \
  --evidence-root "$DUNTON_RELEASE_EVIDENCE_ROOT" \
  --issue01-commit "$DUNTON_ISSUE01_SHA" \
  --check
```

Define the evidence/spec/work roots plus `DUNTON_ISSUE01_SHA` as explicit operator inputs, with the SHA copied exactly from issue 01 L3.commit. State that no command infers it and a failure/skipped/blocked result remains visible rather than being rewritten as passed.

- [ ] **Step 2: Write the compliance guide**

State that `required-materials.json` is the machine contract; each distributable binary must travel with the same release ID, focused issue-01 source commit, exact annotated tag and tag bundle, source/input-set hash, exactly one separate corresponding-source manifest material, exactly ten hashed source-member archives including deterministic reconstruction/build instructions, complete component record, SPDX SBOM, notices, credits, GPL source offer, and zero-finding secret-scan report. State that the tag, complete ten-member source set, application receipt, and `Dunton.app.tar` hash are conjunctive and no arbitrary tag, partial source archive, or directory-valued binary satisfies them. State that the offer must remain available for the legally required duration determined by release counsel, that modified deployed Helium Services triggers a separate AGPL review, that non-free assets/trademark/endpoint/signing checks live in their own issues, and that this engineering validator is evidence rather than legal advice.

- [ ] **Step 3: Verify the docs contain no fake clearance or optional-U1 command**

```bash
rg -n 'U0|U1|NO-GO|corresponding-source|GPL|AGPL|not legal advice' apps/dunton/release/provenance/README.md apps/dunton/release/compliance/README.md
! rg -n 'run_u1|validate_u1|distribution.*GO' apps/dunton/release/provenance apps/dunton/release/compliance
```

Expected: the first command finds every required boundary term; the second exits 0 because no optional-U1 invocation or false distribution `GO` exists.

### Task 5: Using the acquired derivative checkout, produce, reproduce, transfer, and validate the real issue-01 release packet

**Files:**
- Write only external evidence beneath `/Users/afurculita/Developer/dunton-helium-foundation/issue-10-release-evidence-run-01`; make no additional repository-file writes.

- [ ] **Step 1: Re-verify the handed-off exact L3.commit SHA and create its annotated source tag**

```bash
export DUNTON_DERIVATIVE_ROOT=/Users/afurculita/Developer/dunton-helium-foundation/issue-01
export DUNTON_RELEASE_EVIDENCE_ROOT=/Users/afurculita/Developer/dunton-helium-foundation/issue-10-release-evidence-run-01
export DUNTON_RELEASE_ID=dunton-0.1.0-alpha.1
export DUNTON_SOURCE_TAG="dunton-browser-source/$DUNTON_RELEASE_ID"
export DUNTON_ISSUE01_SHA="${ISSUE01_L3_COMMIT_SHA:?issue 01 L3.commit must supply its exact commit SHA}"
case "$DUNTON_ISSUE01_SHA" in (*[!0-9a-f]*|'') exit 1;; esac
test "${#DUNTON_ISSUE01_SHA}" -eq 40
test "$(git cat-file -t "$DUNTON_ISSUE01_SHA")" = commit
test "$(git diff-tree --root --no-commit-id --name-only -r "$DUNTON_ISSUE01_SHA" | sed '/^apps\/dunton\/apps\/browser\/product\//d' | wc -l | tr -d ' ')" = 0
test -z "$(git status --porcelain --untracked-files=all -- apps/dunton/apps/browser/product)"
git show "$DUNTON_ISSUE01_SHA:apps/dunton/apps/browser/product/evidence/application.json" > /tmp/dunton-issue01-application.json
cmp /tmp/dunton-issue01-application.json apps/dunton/apps/browser/product/evidence/application.json
test ! -e "$DUNTON_RELEASE_EVIDENCE_ROOT"
if git show-ref --verify --quiet "refs/tags/$DUNTON_SOURCE_TAG"; then
  test "$(git rev-parse "refs/tags/$DUNTON_SOURCE_TAG^{commit}")" = "$DUNTON_ISSUE01_SHA"
else
  git tag -a "$DUNTON_SOURCE_TAG" "$DUNTON_ISSUE01_SHA" -m "Dunton issue 01 source for $DUNTON_RELEASE_ID"
fi
test "$(git rev-parse "refs/tags/$DUNTON_SOURCE_TAG^{commit}")" = "$DUNTON_ISSUE01_SHA"
```

Expected: all commands exit 0 using the operator-supplied SHA. No `HEAD`, `git log`, path-history, receipt, or tag inference supplies the commit. The focused committed receipt bytes equal the clean product subtree's receipt bytes.

- [ ] **Step 2: Initialize and prepare the deterministic producer packet**

```bash
export DUNTON_PRODUCER_FINGERPRINT_SHA256="${DUNTON_PRODUCER_FINGERPRINT_SHA256:?set the producer fingerprint hash}"
export DUNTON_RUNNER_FINGERPRINT_SHA256="${DUNTON_RUNNER_FINGERPRINT_SHA256:?set the independent runner fingerprint hash}"
python3 apps/dunton/release/provenance/produce_release_packet.py init \
  --release-id "$DUNTON_RELEASE_ID" --issue01-commit "$DUNTON_ISSUE01_SHA" --source-tag "$DUNTON_SOURCE_TAG" \
  --producer-fingerprint-sha256 "$DUNTON_PRODUCER_FINGERPRINT_SHA256" --runner-fingerprint-sha256 "$DUNTON_RUNNER_FINGERPRINT_SHA256" \
  --runner-os macOS --runner-os-version 15 --runner-architecture arm64 --runner-toolchain xcode-clang \
  --source-offer-uri https://downloads.dunton.app/source/dunton-0.1.0-alpha.1 \
  --output "$DUNTON_RELEASE_EVIDENCE_ROOT/operator-input.json"
python3 apps/dunton/release/provenance/produce_release_packet.py prepare \
  --input "$DUNTON_RELEASE_EVIDENCE_ROOT/operator-input.json" --issue01-commit "$DUNTON_ISSUE01_SHA" \
  --repository-root /Users/afurculita/Developer/workspace --derivative-root "$DUNTON_DERIVATIVE_ROOT" \
  --application-receipt apps/dunton/apps/browser/product/evidence/application.json \
  --app "$DUNTON_DERIVATIVE_ROOT/artifacts/Dunton.app" \
  --baseline-evidence-root apps/dunton/docs/features/helium-upstream-baseline/evidence \
  --output-root "$DUNTON_RELEASE_EVIDENCE_ROOT"
```

Expected: `prepare` exits 0 and deterministically creates the post-commit receipt, exactly one separate corresponding-source manifest material, exactly ten source-member files, app archive, component records, SBOM, notices, credits, GPL offer, zero-finding secret report, exact clean-run spec, detached request manifest, `runner-request.tar`, archive checksum, `safe-extractor.py`, and extractor checksum. It does not modify producer `application.json` or create final release/compliance verdicts before independent evidence returns.

- [ ] **Step 3: Transfer the request and reproduce on the independent runner**

On the producer:

```bash
export DUNTON_RUNNER_HOST="${DUNTON_RUNNER_HOST:?set the independent runner SSH host}"
ssh "$DUNTON_RUNNER_HOST" 'test ! -e /Users/runner/dunton-issue10-transfer && mkdir -m 700 /Users/runner/dunton-issue10-transfer'
scp "$DUNTON_RELEASE_EVIDENCE_ROOT/runner-request.tar" "$DUNTON_RELEASE_EVIDENCE_ROOT/runner-request.manifest.json" "$DUNTON_RELEASE_EVIDENCE_ROOT/runner-request.sha256" "$DUNTON_RELEASE_EVIDENCE_ROOT/safe-extractor.py" "$DUNTON_RELEASE_EVIDENCE_ROOT/safe-extractor.sha256" "$DUNTON_RUNNER_HOST:/Users/runner/dunton-issue10-transfer/"
```

On the independent runner:

```bash
export DUNTON_RUNNER_ROOT=/Users/runner/dunton-issue10-clean-run-01
cd /Users/runner/dunton-issue10-transfer
shasum -a 256 -c runner-request.sha256
shasum -a 256 -c safe-extractor.sha256
test ! -e "$DUNTON_RUNNER_ROOT"
python3 safe-extractor.py extract --kind request --archive runner-request.tar --manifest runner-request.manifest.json --destination "$DUNTON_RUNNER_ROOT"
export DUNTON_ISSUE01_SHA="$(python3 -c 'import json; print(json.load(open("/Users/runner/dunton-issue10-clean-run-01/operator-input.json"))["issue01_commit"])')"
python3 "$DUNTON_RUNNER_ROOT/tools/produce_release_packet.py" reconstruct \
  --manifest "$DUNTON_RUNNER_ROOT/corresponding-source/manifest.json" \
  --source-root "$DUNTON_RUNNER_ROOT/corresponding-source" --destination "$DUNTON_RUNNER_ROOT/clean-work"
test "$(git -C "$DUNTON_RUNNER_ROOT/clean-work/source-workspace" rev-parse HEAD)" = "$DUNTON_ISSUE01_SHA"
test "$(git -C "$DUNTON_RUNNER_ROOT/clean-work/helium-macos" rev-parse HEAD)" = 88cfff0878eaf8891dd1c64f3c0db48778f7a25e
test "$(git -C "$DUNTON_RUNNER_ROOT/clean-work/helium-macos/helium-chromium" rev-parse HEAD)" = 971d367d47ef82b3b6e3a4454aaf67e82c3e5f03
mkdir -p "$DUNTON_RUNNER_ROOT/clean-work/apps/dunton/release/provenance"
cp "$DUNTON_RUNNER_ROOT/tools/archive_app.py" "$DUNTON_RUNNER_ROOT/clean-work/apps/dunton/release/provenance/archive_app.py"
mkdir -m 700 "$DUNTON_RUNNER_ROOT/clean-work/runner-evidence"
node "$DUNTON_RUNNER_ROOT/clean-work/source-workspace/apps/dunton/apps/browser/product/apply-product.mjs" \
  --core-root "$DUNTON_RUNNER_ROOT/clean-work/helium-macos/helium-chromium" --packaging-root "$DUNTON_RUNNER_ROOT/clean-work/helium-macos" \
  --baseline-ledger "$DUNTON_RUNNER_ROOT/clean-work/reconstruction/baseline/inherited-ledger.json" \
  --output "$DUNTON_RUNNER_ROOT/clean-work/runner-evidence/application-input.json"
test ! -e "$DUNTON_RUNNER_ROOT/clean-work/runner-evidence/application.json"
python3 "$DUNTON_RUNNER_ROOT/tools/record_clean_run.py" \
  --spec "$DUNTON_RUNNER_ROOT/clean-run-spec.json" --work-root "$DUNTON_RUNNER_ROOT/clean-work" --evidence-root "$DUNTON_RUNNER_ROOT/clean-work/runner-evidence"
python3 "$DUNTON_RUNNER_ROOT/tools/produce_release_packet.py" runner-response \
  --request-root "$DUNTON_RUNNER_ROOT" --work-root "$DUNTON_RUNNER_ROOT/clean-work" --output-root "$DUNTON_RUNNER_ROOT/response"
```

Expected: safe extraction completes before any request byte is used; deterministic reconstruction creates every source/build input beneath `clean-work`, including `clean-work/source-workspace`; apply writes only runner-only `application-input.json`; build-product receives both required application arguments and alone creates immutable runner-only `application.json`; the committed producer receipt is untouched. Response mode writes the closed response manifest, runner receipt/log/archive evidence, deterministic response tar, and checksum.

Back on the producer:

```bash
mkdir -m 700 "$DUNTON_RELEASE_EVIDENCE_ROOT/runner-transfer"
scp "$DUNTON_RUNNER_HOST:/Users/runner/dunton-issue10-clean-run-01/response/runner-response.tar" "$DUNTON_RUNNER_HOST:/Users/runner/dunton-issue10-clean-run-01/response/runner-response.manifest.json" "$DUNTON_RUNNER_HOST:/Users/runner/dunton-issue10-clean-run-01/response/runner-response.sha256" "$DUNTON_RELEASE_EVIDENCE_ROOT/runner-transfer/"
cd "$DUNTON_RELEASE_EVIDENCE_ROOT/runner-transfer"
shasum -a 256 -c runner-response.sha256
```

Expected: transfer checksum verifies before finalization; finalization still performs manifest-first safe response extraction and inner hash verification. An unavailable runner, unsafe member, manifest mismatch, wrong request hash, failed build, malformed response, or changed transfer remains an explicit blocker.

- [ ] **Step 4: Finalize and validate through the main evaluator**

```bash
cd /Users/afurculita/Developer/workspace
python3 apps/dunton/release/provenance/produce_release_packet.py finalize \
  --input "$DUNTON_RELEASE_EVIDENCE_ROOT/operator-input.json" --issue01-commit "$DUNTON_ISSUE01_SHA" \
  --output-root "$DUNTON_RELEASE_EVIDENCE_ROOT" \
  --runner-response "$DUNTON_RELEASE_EVIDENCE_ROOT/runner-transfer/runner-response.tar" \
  --runner-response-manifest "$DUNTON_RELEASE_EVIDENCE_ROOT/runner-transfer/runner-response.manifest.json"
python3 apps/dunton/release/provenance/validate_release_evidence.py \
  --evidence-root "$DUNTON_RELEASE_EVIDENCE_ROOT" --issue01-commit "$DUNTON_ISSUE01_SHA" --check \
  > /tmp/dunton-issue-10-release-verdict.json
mv /tmp/dunton-issue-10-release-verdict.json "$DUNTON_RELEASE_EVIDENCE_ROOT/verdict.json"
```

Expected: finalize creates `release.json` and `compliance.json`; the evaluator authenticates canonical U0, re-imports the bundle in a temporary repository, re-derives every post-commit binding, and reports US-25–US-27 satisfied only for this real packet.

### Task 6: Run complete verification, release the shared checkout, and hand off to L3.commit

**Files:**
- Verify only: all ten claimed files above.

- [ ] **Step 1: Verify the immutable upstream baseline without changing it**

```bash
python3 apps/dunton/release/provenance/validate_release_evidence.py --evidence-root "$DUNTON_RELEASE_EVIDENCE_ROOT" --issue01-commit "$DUNTON_ISSUE01_SHA" --check > /tmp/dunton-release-evidence-verdict.json
python3 -c 'import json; d=json.load(open("/tmp/dunton-release-evidence-verdict.json")); assert d["canonical_baseline"]["verdict"] == "GO"; assert d["canonical_baseline"]["distribution_verdict"] == "NO-GO"; assert d["canonical_baseline"]["optional_replay"] == "not-attempted"; assert d["verdict"] == "GO"'
```

Expected: both commands exit 0 through the main evaluator; U0 remains `GO`, distribution remains `NO-GO`, optional replay remains `not-attempted`, and the real release evidence is `GO` for US-25–US-27 only.

- [ ] **Step 2: Run the focused release suite**

```bash
python3 -m unittest discover -s apps/dunton/release/provenance -p 'test_*.py' -v
```

Expected: `Ran 31 tests` and `OK`; the suite's contract assertions confirm exactly ten source-member roles plus one separate corresponding-source-manifest material.

- [ ] **Step 3: Run the Dunton static gate**

```bash
cd apps/dunton && npm run check && npm test
```

Expected: exit 0; output includes `Feature contract check passed` and the Node test runner reports zero failures/skips/cancellations.

- [ ] **Step 4: Confirm scope and hand off**

```bash
git status --short -- apps/dunton/release/provenance apps/dunton/release/compliance
```

Expected: only the ten repository files claimed in the `Files` sections are new or modified; this repository-file count is independent of the ten source-member materials. Report those exact paths, all commands/results, the external real-evidence root, explicit issue-01 L3.commit SHA, post-commit receipt/tag record, and `exclusive_resources: [dunton-helium-derivative-checkout]`; then release that resource after verification completes. Do not stage or commit; issue 10's `L3.commit` owns the shared Git index and creates the one focused issue commit.
