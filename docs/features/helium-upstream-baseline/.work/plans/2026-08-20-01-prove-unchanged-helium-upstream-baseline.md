---
issue: 01-prove-unchanged-helium-upstream-baseline.md
write_paths:
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/README.md
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/source-inventory.json
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/inherited-ledger.json
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/retained-artifacts.json
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/build-procedure.md
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/validate_evidence.py
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/test_validate_evidence.py
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/runs/run-01.json
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/runs/run-02.json
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/verdict.json
exclusive_resources: []
---

# Prove the Unchanged Helium Upstream Baseline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prove one current matched Helium core/macOS packaging pair, reproduce its untouched Apple Silicon build and smoke launch twice, and derive a bounded U0 `GO` or `NO-GO` from local evidence.

**Architecture:** Keep only compact JSON, Markdown, validator code, and hashes in the claimed feature `evidence/` paths. Put clones, build trees, applications, and full logs in durable local evidence roots outside the repository; reference each by path, size, SHA-256, and producing command. The Python standard-library validator checks the evidence contract and derives the verdict without legal, cloud, or release-custody machinery.

**Tech Stack:** Bash, Git, curl, macOS Apple Silicon build tools required by the selected upstream release, JSON, SHA-256, Python 3 standard library and `unittest`.

**Solution category:** Clean & elegant — this is the smallest evidence-only implementation of the founder-approved bounded U0 contract.

---

## Claim summary

Only the ten files listed in `write_paths` may be created or changed. Large upstream inputs and outputs stay outside the repository. No Dunton source, patch, rebranding, identity, service, issue, state, worklog, or feature-contract file changes. The plan claims no exclusive shared resource.

## Bounded verdict

`GO` means only: primary upstream metadata proves the chosen pair; all consumed source inputs are immutable and hashed; inherited patches, licences/notices, assets, and endpoints are inventoried with no GO-blocking unknown; and two independent clean macOS Apple Silicon environments/operators completed the same untouched build and smoke procedure. It does not prove fork hygiene, Dunton branding, distribution, legal clearance for release, signing/notarization, updater readiness, or security-update/rebase readiness.

`NO-GO` is a complete valid outcome. A missing second environment/operator, failed untouched build, source edit, unresolved input, unknown licence obligation, unclassified asset/endpoint, or failed smoke check is recorded as a blocker. Never patch or rebrand Helium in U0.

## Evidence contracts

- `source-inventory.json`: `schema_version`, `captured_at`, `primary_metadata` records (`url`, `local_path`, `sha256`), `selected_pair` (`core` and `packaging`, each with repository, tag, 40-hex commit, metadata evidence; packaging also identifies the retained manifest path/field that pins core), `snapshot_disposition`, `authority_classes`, `inputs`, and `unresolved_inputs`. Every consumed input records role, source URL, immutable revision, checksum, and provenance. Tags are labels, not authoritative pins.
- `authority_classes` contains exactly these validator-owned IDs: `packaging-core-pin`, `packaging-build-manifests`, `dependency-lockfiles`, `chromium-and-ungoogled-deps`, `git-submodules`, `git-lfs`, and `runtime-fetch-logs`. Each has status `present` or `not-applicable`, the selected commit, exact repository-relative source paths, retained raw bytes/log paths and hashes, a format-specific parser, and derived input IDs. `not-applicable` requires a retained full-tree/search command and hash that the validator parses to prove no applicable path/entry exists. The validator starts at the selected packaging/core build entrypoints, derives referenced manifest/lock/DEPS paths, checks `.gitmodules`, `.gitattributes` plus `git lfs ls-files --all`, and consumes the complete fetch logs from both runs; a row cannot waive its class by declaration.
- `inherited-ledger.json`: `patches`, `licences_and_notices`, `assets`, `endpoints`, and `unknowns`. Every row has a unique validator-derived `id`, component, source location, provenance, observed facts, upstream claims, and reviewer conclusion. Source-derived rows use `discovery_scope: "frozen-tree"`; later application-audit rows use `discovery_scope: "bundle"`. Assets/endpoints have exactly one disposition: `retain`, `replace`, `disable`, or `release-blocking`; endpoints also have `build` or `runtime` phase. Unknown/conflicting licence or corresponding-source scope is a GO blocker, not an automated legal conclusion.
- `retained-artifacts.json`: each compact or external artifact has `id`, `kind`, durable local path, byte size, SHA-256, producer command/log path, and capture time. It contains exactly one artifact for each validator-owned frozen-tree scan ID `frozen-tree-patches`, `frozen-tree-licences-notices`, `frozen-tree-source-assets`, and `frozen-tree-endpoints`; the artifact records the selected repository/commit roots and scan command as provenance. Hash source metadata, manifests, inventories, procedure, validator/tests, run records, artifact bundles, all four scan outputs, and full logs. Paths may be machine-local; hashes make references immutable. No cloud receipt is required.
- Each `runs/run-0N.json`: run/environment/operator IDs; absolute checkout/build/profile roots; clean provisioning evidence; host/tool versions; source/procedure hashes; exact command-log references; each pinned repository's expected/observed HEAD, canonical tree hash, and empty pre/post status evidence; build result, elapsed time, application path/size/SHA-256; launch/smoke results; `bundle_and_fetch_audit`; a redacted flow summary; blockers. Every referenced log/artifact resolves through `retained-artifacts.json` to bytes whose size/hash the validator recomputes. The summary retains only process, direction, protocol, remote host/IP and port, timestamps, and byte counts—no payload, URL query, cookie, token, credential, or user path.
- Each passing run's `bundle_and_fetch_audit` records that run's exact application SHA-256, procedure SHA-256, and `audit_closure_sha256` over canonical hashes of final `source-inventory.json`, `inherited-ledger.json`, and `build-procedure.md`; bundle/fetch audit log artifact IDs and hashes; and parser-derived asset, endpoint, and fetched-input IDs. The validator re-hashes the logs, re-runs the parsers, and requires exact ID equality. Missing audit, wrong artifact/procedure/closure binding, reused audit log, or omitted/extra finding forces `NO-GO`.
- `verdict.json` and `README.md` are generated by the validator from the preceding files. They record per-story results, blockers, evidence-file hashes, an evidence-closure hash, and the bounded meaning above.

## Story mapping

| Story | Plan proof |
| --- | --- |
| US-01 | Task 2 selects the matched pair from primary metadata and records tags, commits, manifest proof, and snapshot disposition. |
| US-02 | Task 2 inventories every consumed direct/transitive source with immutable revision and checksum. |
| US-03 | Task 3 inventories inherited patch order, licences/notices, and corresponding-source inputs. |
| US-04 | Task 3 inventories and classifies assets and build/runtime endpoints. |
| US-05 | Task 5 records the untouched Apple Silicon build or its blocker. |
| US-06 | Task 5 records clean-profile launch, four smoke observations, and redacted flows. |
| US-07 | Task 6 records an independent replay or the honest unavailability blocker. |
| US-08 | Tasks 1 and 7 mechanically derive and publish the bounded verdict. |

## Task 1: Add the small executable validator

**Files:**

- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/validate_evidence.py`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/test_validate_evidence.py`

- [ ] **Step 1: Write tests before implementation**

Write fixture packages in `tempfile.TemporaryDirectory`. Assert: a complete two-run fixture derives `GO`; a blocked run 2 derives `NO-GO`; malformed revision/checksum fails validation; mutated tag-ref or packaging-manifest bytes, a selected commit not resolved by its retained tag, or a packaging core pin not equal to the selected core fail validation; each missing authority-class row, false `not-applicable`, missing/unparsed authoritative path, and authoritative input omitted from or extra in `inputs` forces `NO-GO`; unresolved input, ledger unknown, invalid disposition, dirty/wrong HEAD or tree, missing/hash-mismatched log/artifact, failed smoke item, reused root/environment/operator, or duplicated run evidence forces `NO-GO`; for each run, missing audit, wrong application/procedure/closure digest, reused audit log, audit-log hash mismatch, or omitted/extra parsed audit finding forces `NO-GO`; changing one evidence byte changes `closure_sha256`.

For each of patches, licences/notices, source-only assets, and endpoints, add distinct negative fixtures proving that a missing scan row, extra scan row, duplicate scan row, missing frozen-tree ledger row, extra frozen-tree ledger row, duplicate ledger row, malformed scan row, malformed ledger row, syntactically valid but unparsed scan row, and syntactically valid but unparsed ledger row each force `NO-GO`. Also prove a missing/extra scan artifact, wrong scan kind/path/hash/provenance, unsorted rows, and a ledger ID not equal to the validator-derived ID force `NO-GO`. Run without bytecode:

```bash
PYTHONDONTWRITEBYTECODE=1 python3 -B -m unittest apps/dunton/docs/features/helium-upstream-baseline/evidence/test_validate_evidence.py -v
```

Expected before implementation: failure because `validate_evidence` cannot be imported. Expected after implementation: all named cases pass with no skips.

- [ ] **Step 2: Implement `validate_evidence.py` as the only helper**

The file exposes `evaluate(root: Path) -> dict[str, object]` and this CLI:

```bash
PYTHONDONTWRITEBYTECODE=1 python3 -B apps/dunton/docs/features/helium-upstream-baseline/evidence/validate_evidence.py --check
PYTHONDONTWRITEBYTECODE=1 python3 -B apps/dunton/docs/features/helium-upstream-baseline/evidence/validate_evidence.py --derive
```

Use only `argparse`, `hashlib`, `json`, `pathlib`, `re`, and `sys`. Add `--scan-frozen-tree --core-root PATH --packaging-root PATH --output-root PATH` to write the four fixed JSONL filenames described in Task 3; `--check` loads the five input records, re-hashes every retained local byte, rejects absent/malformed fields and repository paths outside the ten claims, prints the derived JSON, and exits nonzero only for malformed evidence. Implement small format-specific parsers for retained `git ls-remote` output, selected packaging manifest/build entrypoints, referenced manifests/lockfiles/DEPS, submodule/LFS evidence, complete per-run fetch logs, all four frozen-tree JSONL schemas, and bundle audit logs; do not add a generalized evidence framework. The required authority-class and frozen-tree scan ID sets are constants in validator code, not read from evidence. For each scan row, derive `id` as `<category>:<sha256>` over canonical sorted compact JSON containing exactly every schema field defined for that category in Task 3, reject unknown fields/types and noncanonical ordering, and require exact set equality with the matching frozen-tree ledger IDs. Any missing, extra, duplicate, malformed, or unparsed scan/ledger row is a named `NO-GO` blocker. `--derive` performs the same validation, writes canonical sorted/indented `verdict.json`, and renders `README.md` from that same object. Verdict blockers are accumulated mechanically in this order:

1. selected-pair or primary-metadata proof missing/malformed, selected tags not resolving to selected commits, or packaging manifest not resolving to the selected core;
2. missing/unproved authority class, unresolved/mutable/unhashed input, parser failure, or any exact input-ID difference between parser-derived authoritative sources and `inputs`;
3. missing/malformed/unparsed frozen-tree scan, scan provenance/hash mismatch, any missing/extra/duplicate or non-derived frozen-tree ledger ID, ledger unknown/release-blocking licence conflict, or asset/endpoint without one allowed disposition;
4. run 1 or run 2 absent, blocked, failed, dirty, non-arm64, wrong pinned HEAD/tree, missing/hash-mismatched retained log/artifact, procedure/source hash mismatch, or any smoke action false;
5. passing-run IDs, checkout/build/profile roots, environment IDs, or operator IDs not pairwise distinct, any root inside the repository, or equal semantic run fingerprints after excluding only `run_id`;
6. unexplained application-hash difference; absent/stale/reused bundle-and-fetch audit; audit artifact/procedure/closure mismatch; or parsed audit finding absent from or extra in the inventory/ledger.

The helper hashes these repository members in sorted path order: source inventory, inherited ledger, retained artifacts, procedure, validator, validator tests, and both run records. It computes `closure_sha256` over canonical JSON `{relative_path: sha256}`. It never accepts a hand-authored verdict field as input.

- [ ] **Step 3: Run the validator tests**

Run the unittest command above. Expected: all named positive, blocker, malformed, and tamper tests report `ok`; no `__pycache__` is created.

## Task 2: Prove and freeze the matched upstream pair

**Files:**

- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/source-inventory.json`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/retained-artifacts.json`

- [ ] **Step 1: Capture primary metadata before selecting**

Create a durable local evidence root outside the repository with `mkdir -p`, restrict it with `chmod 700`, and record its absolute path in `retained-artifacts.json`. From that root, capture complete responses and command output:

```bash
curl --fail --silent --show-error --location 'https://api.github.com/repos/imputnet/helium/tags?per_page=100' --output helium-tags.json
curl --fail --silent --show-error --location 'https://api.github.com/repos/imputnet/helium-macos/releases?per_page=100' --output helium-macos-releases.json
git ls-remote --tags https://github.com/imputnet/helium.git > helium-tag-refs.txt
git ls-remote --tags https://github.com/imputnet/helium-macos.git > helium-macos-tag-refs.txt
shasum -a 256 helium-tags.json helium-macos-releases.json helium-tag-refs.txt helium-macos-tag-refs.txt
```

Expected: every command exits 0; files are non-empty; hashes are registered locally. If GitHub pagination links exist, follow and retain every page before selection.

- [ ] **Step 2: Resolve compatibility and immutable commits**

Clone both repositories into the durable root, inspect every current non-draft/non-prerelease macOS candidate's immutable packaging manifest/build configuration, and record the exact file and field that selects Helium core. Resolve annotated tags to commits with `git rev-parse '<tag>^{commit}'`, retain the manifest bytes/hash, and explain whether `0.15.5`/`0.15.5.1` was retained or replaced. If primary metadata cannot prove a unique compatible pair, record an unresolved blocker; do not guess.

- [ ] **Step 3: Close the transitive source inventory**

Follow the selected packaging/core build entrypoints through Chromium, ungoogled-Chromium, Git submodules, Git LFS, lockfiles, DEPS/CIPD/gclient inputs, archives, generated download URLs, and fetched components. Create all seven mandatory `authority_classes` rows. For each class, retain the exact manifest/declaration paths and bytes or the complete absence-proof tree/search log; complete per-run fetch logs satisfy `runtime-fetch-logs`. Derive input IDs with the same format-specific parsers used by the validator. For every consumed source, record exact commit/version/URL and SHA-256. The validator independently derives the applicable path set and union of input IDs, requires every class to be proved, and compares that union exactly with `inputs`; a missing/unparsed path or omitted/extra/unattributed input is a named blocker, never a self-declared complete inventory. `unresolved_inputs` contains every missing/moving input and may be nonempty only with resulting `NO-GO`.

- [ ] **Step 4: Check the inventory**

Run `python3 -m json.tool` and validator `--check`. Expected: structurally valid inventory; its pair and closure checks pass, or named source blockers derive `NO-GO`.

## Task 3: Inventory inherited material and flows

**Files:**

- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/inherited-ledger.json`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/retained-artifacts.json`

- [ ] **Step 1: Inventory from the exact frozen trees**

Run the validator's `--scan-frozen-tree` command against the exact selected core and packaging checkouts after verifying their commits and pristine canonical trees. It writes UTF-8, newline-terminated JSONL at `<output-root>/frozen-tree-scans/{patches,licences-notices,source-assets,endpoints}.jsonl`; rows have no blank lines, are sorted by the validator's canonical identity tuple, and are unique. Common provenance fields are `repository`, 40-hex `commit`, repository-relative `path`, `component`, and `source_kind`. Patch rows add `series_path` and zero-based `series_index`; licence/notice rows add `document_kind`; source-asset rows add `asset_kind`; endpoint rows add positive `line`, `expression`, and `phase` (`build` or `runtime`). The scanner fails if a candidate cannot be represented by one schema instead of dropping it. Register each output under its fixed artifact ID with exact path, byte size, SHA-256, producer command/log, capture time, and both selected repository/commit roots. These retained outputs cover inherited patch order, every discovered licence/notice and component scope, GPL-3.0 corresponding-source candidates, source-only images/icons/fonts/media/native binaries, and literal or constructed endpoints from frozen trees, packaging configuration, and generated pre-build resources. The built application is audited separately after Task 5 produces it.

- [ ] **Step 2: Classify without changing upstream**

Populate the four ledger arrays from parsed scan rows, copying the validator-derived `id` and marking them `discovery_scope: "frozen-tree"`; never hand-invent an ID. Give every asset and endpoint exactly one allowed disposition and every endpoint a phase. Put unreadable, dynamically unresolved, unattributed, unknown-licence, conflicting, or incomplete corresponding-source items in `unknowns` as release-blocking. Keep observed facts, upstream claims, and reviewer conclusions separate. U0 performs no replacement, disabling, legal signing, or source edit.

- [ ] **Step 3: Validate the ledger**

Run `python3 -m json.tool` and validator `--check`. Expected: each of the four parser-derived frozen-tree ID sets equals its ledger set exactly, with no malformed, unparsed, missing, extra, or duplicate rows; zero unclassified rows; any unknown remains visible and mechanically blocks `GO`.

## Task 4: Freeze the untouched build and smoke procedure

**Files:**

- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/build-procedure.md`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/retained-artifacts.json`

- [ ] **Step 1: Write the exact procedure discovered from upstream**

Record literal Bash-compatible prerequisite, checkout, submodule/LFS/fetch, hash verification, build/package, launch, smoke, teardown, and hashing commands. Name exact working directories and environment variables. Commands redirect stdout/stderr to fail-loud durable logs and preserve exit codes. Do not use undefined shell functions, ellipses, or prose standing in for commands.

- [ ] **Step 2: Preserve practical safety**

The procedure starts from fresh external checkout/build roots, verifies selected commits/checksums, records `git status --porcelain=v1` before and after, and refuses to continue after source drift. It uses a new empty browser profile, applies no Dunton patch/rebranding, and records a minimal/redacted observed network-flow summary during smoke launch. Full logs stay local and are hash-referenced.

- [ ] **Step 3: Freeze the procedure**

Run `shasum -a 256` on `build-procedure.md`, register the hash, and require both runs to cite it. Any later procedure change invalidates both runs and requires clean replay.

## Task 5: Execute clean run 1

**Files:**

- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/runs/run-01.json`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/retained-artifacts.json`

- [ ] **Step 1: Build untouched upstream on Apple Silicon**

On macOS arm64, provision a fresh external root from the frozen procedure, verify all inputs, execute every command verbatim, and record environment/toolchain, command logs, elapsed time, result, artifact path/size/SHA-256, and pristine pre/post source proof. On failure, preserve evidence and record the blocker; do not edit source or retry with undocumented steps.

- [ ] **Step 2: Smoke-launch from a clean profile**

Launch the exact built application/hash with the recorded empty profile. Record browser-window open, one ordinary HTTPS navigation, second-tab open/close, and clean exit, plus the redacted flow summary. Every check is an explicit boolean; any false/missing item blocks `GO`.

- [ ] **Step 3: Audit the final application and fetched-input closure**

Scan the built application bundle's resources and binaries for all Task 3 asset/endpoint categories. Parse run 1's complete build/fetch logs with the Task 2 format-specific parsers. Update `inherited-ledger.json`, `source-inventory.json`, and `retained-artifacts.json` with every new finding and audit-log hash. Record run 1's `bundle_and_fetch_audit` bound to its application hash, frozen procedure hash, and final audit-closure hash. If a finding changes the frozen input set or procedure, update and re-hash the procedure, discard run 1's checkout/build/profile roots, and repeat Task 5 from a fresh root before recording a passing run. An unresolved, missing, or mismatched bundle/fetch audit remains an honest `NO-GO` blocker.

## Task 6: Replay independently or record honest unavailability

**Files:**

- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/runs/run-02.json`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/retained-artifacts.json`

- [ ] **Step 1: Use a second clean environment/operator**

A different operator replays only the frozen procedure on a separately provisioned macOS arm64 environment with new checkout, build, cache, and profile roots. It may not reuse run 1's checkout, build output, profile, or undocumented knowledge. Record independent environment/operator IDs, pinned HEAD/tree and pristine-status proof, hash-verified logs/artifacts, and the same build/smoke evidence as run 1; explain any application-hash difference. The validator compares semantic run fingerprints so copying run 1 and changing identifiers cannot pass.

- [ ] **Step 2: Re-audit the replay output**

Run the same final-bundle and fetch-log audits against run 2 and compare their derived input/ledger IDs with the frozen records. Record a distinct run-2 audit log and `bundle_and_fetch_audit` bound to run 2's exact application hash and the same frozen procedure/audit-closure hashes. If new findings appear, update the inventory/ledger; when procedure or audit closure changes, invalidate both runs and replay Tasks 5 and 6 from fresh roots so both audits bind the final closure. Otherwise retain and hash the no-new-findings audit. Only two present, distinct, hash-valid, correctly bound audits may reach a passing verdict.

- [ ] **Step 3: Fail honestly when replay is unavailable**

If the second environment or operator is unavailable, create a structurally valid `run-02.json` with status `blocked`, no invented execution evidence, and exact blocker `independent-replay-unavailable`. This necessarily derives `NO-GO`.

## Task 7: Derive, inspect, and hand off

**Files:**

- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/verdict.json`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/README.md`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/retained-artifacts.json`

- [ ] **Step 1: Register final hashes and derive**

Register the final compact/external evidence hashes, then run validator `--derive` followed by `--check`. Expected: README/verdict match the same mechanical result; `GO` has US-01 through US-07 satisfied and no blockers, otherwise `NO-GO` lists every blocker.

- [ ] **Step 2: Run all verification**

```bash
PYTHONDONTWRITEBYTECODE=1 python3 -B -m unittest apps/dunton/docs/features/helium-upstream-baseline/evidence/test_validate_evidence.py -v
PYTHONDONTWRITEBYTECODE=1 python3 -B apps/dunton/docs/features/helium-upstream-baseline/evidence/validate_evidence.py --check
python3 -m json.tool apps/dunton/docs/features/helium-upstream-baseline/evidence/verdict.json >/dev/null
git diff --check
git status --short -- apps/dunton/docs/features/helium-upstream-baseline/evidence
```

Expected: tests pass without skips, validator accepts the evidence package, JSON parses, diff check is silent, and status names only the ten claimed evidence files. Hand off exact paths, hashes, run outcomes, and bounded verdict to L3.commit; do not stage or commit.
