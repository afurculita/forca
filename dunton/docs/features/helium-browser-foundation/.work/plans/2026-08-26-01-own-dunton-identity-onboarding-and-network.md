---
issue: 01-own-dunton-identity-onboarding-and-network.md
write_paths:
  - apps/dunton/apps/browser/product/**
exclusive_resources:
  - dunton-helium-derivative-checkout
  - dunton-browser-clean-profile
---

# Dunton identity, onboarding, and clean-install network Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce and prove the unsigned Dunton identity contract, Dunton onboarding, and clean-install network subset while keeping full US-01 and feature/release readiness blocked on issue-12 Dunton signing proof.

**Architecture:** `apps/browser/product/` is the auditable Dunton tail applied after the exact Helium `0.15.7` / helium-macos `0.15.7.1` baseline: one closed product contract, one deterministic overlay, and one fail-closed evidence validator. The overlay owns browser-visible strings, unsigned bundle/profile identifiers, the bundled first-run behavior, policy links, inherited-service defaults, and brand assets; raw Chromium/Helium checkouts, builds, profiles, NetLogs, and screenshots remain outside Git and are referenced by absolute path, bytes, and SHA-256. The validator can emit only an in-scope `BOUNDED-PASS`; issue 12 must add Dunton signing identity before US-01 or any feature/release `GO` is possible.

**Tech Stack:** Node 24 ESM and `node:test`; POSIX shell/macOS `PlistBuddy`, `codesign`, `shasum`, Chromium NetLog/CDP; Helium's documented quilt/build flow.

**Solution category:** Clean & elegant — a narrow, append-only Dunton product tail and evidence contract preserve upstream auditability and keep product behavior outside Chromium internals except for the required identity/service seams.

---

## Claim summary

The implementation may create or modify only `apps/dunton/apps/browser/product/**`. The external pinned derivative checkout and clean browser profile are exclusive, disposable execution resources and must never be staged. No baseline evidence, feature docs, issue files, root scripts, app package manifest, or upstream checkout is a Git write target.

## Domain pressure-test

The plan uses the recorded meanings of Dunton Browser, Browser Core, Profile, named General space, Browse, and Dunton-owned identity. It honors Q2 without choosing an optional service: all inherited default-active product services are disabled; automatic updates and new Dunton services stay out of scope. Bundled `dunton://policy/privacy`, `dunton://policy/terms`, and `dunton://support` pages are local product destinations, not a new service. No glossary or decision edit is required.

## Visual-design boundary

Behavior follows [`docs/sitemap/browser/00-first-run-and-import.md`](../../../../sitemap/browser/00-first-run-and-import.md), whose existing `## Claude Design prompt` owns later layout and presentation work. This issue implements only semantic content, states, focus, actions, gating, and audit hooks. Its one brand asset is not an unspecified future export: the ratified Dunton design-system mark is a fixed read-only input. A later design pass may restyle the functional surface without changing this plan's state contract, tests, or pinned brand-mark bytes.

## Exact product contract

`contract/product.json` is closed-schema data with these normative values:

```json
{
  "schema": "dunton-browser-product/v1",
  "baseline": {
    "coreCommit": "971d367d47ef82b3b6e3a4454aaf67e82c3e5f03",
    "packagingCommit": "88cfff0878eaf8891dd1c64f3c0db48778f7a25e"
  },
  "identity": {
    "productName": "Dunton",
    "bundleName": "Dunton Browser",
    "executableName": "Dunton",
    "bundleIdentifier": "com.dunton.browser",
    "profileDirectoryName": "Dunton",
    "internalScheme": "dunton"
  },
  "policy": {
    "privacy": "dunton://policy/privacy",
    "terms": "dunton://policy/terms",
    "support": "dunton://support"
  },
  "services": {
    "heliumServicesEnabled": false,
    "heliumServiceOrigin": null,
    "automaticUpdatesEnabled": false,
    "remoteOnboardingEnabled": false,
    "remoteNonFreeAssetsEnabled": false
  },
  "forbiddenVisibleMarkers": ["Helium", "helium.computer", "services.helium.imput.net", "imput.net"],
  "allowedCleanInstallClasses": ["loopback-test-fixture", "user-navigation", "certificate-or-revocation"]
}
```

The bundled first-run contract has exactly three non-blocking states: `offered`, `dismissed`, and `complete`. First paint is a working Browse window in `General · Default`; `Start browsing` is always available; dismissal is durable; no Project, account, model, agent, import, telemetry, or network consent is created or requested. The local policy pages say what Browse does **not** start or send and link only to the other local policy pages. Import remains a separately invoked later surface owned by sitemap page 00, not this issue.

## File structure

| Path | Responsibility |
| --- | --- |
| `product/README.md` | Inputs, exact commands, external-root boundary, evidence limitations, and sitemap/design handoff. |
| `product/contract/product.json` | Closed identity, policy, service-default, forbidden-marker, and network-class contract above. |
| `product/contract/onboarding.json` | Exact semantic copy, states, actions, focus order, durable dismissal, and no-account/no-agent assertions. |
| `product/contract/network-allowlist.json` | Empty product-service allowlist plus closed classification rules for loopback, explicit user navigation, and observed certificate/revocation traffic. |
| `product/assets/app-icon.svg` | Byte-for-byte copy of the committed canonical Dunton mark at `docs/design-system/assets/brand/mark-dunton.svg`, SHA-256 `10b90030b8e26c34400b58c8babdff4b92078520fbd308575d71432cb9268052`; no agent-authored artwork. |
| `product/assets/asset-manifest.json` | Canonical-mark source path/digest plus asset owner/source, SHA-256, and exact replacement mapping for all 32 baseline `replace` rows. |
| `product/onboarding/{index.html,onboarding.js}` | Unstyled semantic functional first-run surface; CSS/layout is deliberately absent until the Claude Design pass. |
| `product/policy/{privacy.html,terms.html,support.html}` | Bundled local policy/support destinations with no scripts or external subresources. |
| `product/patches/dunton/{series,identity.patch,onboarding.patch,services-off.patch}` | Small quilt tail over the applied baseline: identity/profile/bundle seams, bundled onboarding registration, and inherited default-service disablement. |
| `product/apply-product.mjs` | Commit/cleanliness preflight, patch/application orchestration, 32-asset replacement, and external application-input manifest. |
| `product/build-product.mjs` | Exact `./build.sh arm64` wrapper that proves the output bundle identifier, copies one result to the fixed external artifact path, and creates immutable `application.json` binding applied source and built binary. |
| `product/audit-product.mjs` | Source/bundle/profile/string/asset/Plist audit for the unsigned identity subset of US-01 and onboarding static invariants for US-02. |
| `product/capture-clean-install.mjs` | Two-process clean-profile launch/relaunch, first-run witness capture, phase-exact NetLog/CDP collection, shutdown, immutable raw-digest capture receipt, and automated US-28 replay only; it cannot attest US-02. |
| `product/record-onboarding-review.mjs` | Deterministic closed-schema recorder that validates an explicit human operator review input against immutable capture/application/identity bytes, then exclusively creates the US-02 onboarding-review receipt. |
| `product/validate-evidence.mjs` | Closed-schema validation for the identity-contract/onboarding/network subset; it always preserves US-01 signing as an issue-12 downstream blocker. |
| `product/test/{fixtures/**,product-contract.test.mjs,apply-product.test.mjs,build-product.test.mjs,audit-product.test.mjs,network-audit.test.mjs,onboarding-review.test.mjs}` | Valid fixture plus one-predicate mutation coverage. |
| `product/evidence/application.json` | Immutable build/application receipt: baseline commits, applied source-tree/contract/patch/asset hashes, executable hash, and app-tree manifest hash. Created once with exclusive-create semantics; every integrity reference uses its SHA-256 over the exact stored bytes. |
| `product/evidence/identity-audit.json` | Distinct immutable identity receipt: `application_receipt_bytes_sha256` over the exact stored `application.json` bytes, matching source/binary identity, Plist/profile/string/policy findings, cleanup facts, and signing deferral. |
| `product/evidence/clean-install-capture.json` | Immutable automated capture receipt: exact application/identity receipt hashes, exact raw witness byte digests/references, `initial` and `same-profile-relaunch` NetLog digests, teardown facts, and US-28 result; never US-02 `PASS`. |
| `product/evidence/onboarding-review-input.json` | Operator-created, closed-schema input produced only after inspecting the captured witnesses: five named assertion results, exact capture/application/identity/witness hashes, review timestamp, and non-secret reviewer identifier/role. |
| `product/evidence/{onboarding-review.json,network-audit.json,verdict.json}` | Exclusively created review receipt, automated network result, and bounded verdict; no profile, NetLog, screenshot, credential, or machine identity bytes. |

## Task 1: Lock the contracts and validator first

**Files:** Create `contract/product.json`, `contract/onboarding.json`, `contract/network-allowlist.json`, `validate-evidence.mjs`, `test/product-contract.test.mjs`, and the minimum valid/mutated fixture files under `test/fixtures/**`.

- [ ] **Step 1: Write failing closed-schema tests.** Assert the exact product JSON above; exact onboarding state/action/focus graph; `Start browsing` from every state; durable dismissal; no account/model/agent/import/telemetry/network permission; local-only policy URLs; empty product-service allowlist; unique observed destinations; exact evidence schemas; SHA-256/byte/path verification; no symlink/path escape; no unknown keys; and sorted exhaustive blockers. Assert the immutable canonical mark source is exactly `docs/design-system/assets/brand/mark-dunton.svg` with SHA-256 `10b90030b8e26c34400b58c8babdff4b92078520fbd308575d71432cb9268052`; an absent, non-regular, or wrong-hash source must fail before `product/assets/app-icon.svg`, the asset manifest, patch target, or external checkout changes exist. Add separate RED mutations for absent `application.json` → `application-receipt-missing`; changed application byte/hash/field → `application-receipt-tampered`; absent `identity-audit.json` → `identity-audit-receipt-missing`; and changed identity-audit byte/hash/field → `identity-audit-receipt-tampered`. The byte cases must append whitespace-only bytes after receipt creation (for example, one trailing space) while preserving a parseable, canonically equivalent JSON value, and must still produce the stated tamper blocker. Cross-binding tests must require `identity-audit.application_receipt_bytes_sha256` to equal `SHA-256` of the exact stored `application.json` bytes, not a parsed/re-serialized/canonical form: replace it with the SHA-256 of canonically serialized application JSON and require `identity-audit-receipt-tampered`. Baseline commits, post-overlay source-tree hashes, executable SHA-256, and app-tree manifest SHA-256 must match in both receipts; capture and network receipts must name that same executable/app-tree pair. Add RED cases where a capture-only packet has no onboarding-review receipt and keeps US-02 blocked; an operator input fabricates or uses stale application, identity, capture, or exact witness-byte hashes; one of the five named assertions is absent or non-`pass`; the input has an unknown key; or an existing onboarding review output would be overwritten. Each must fail closed and leave US-02 blocked. A complete in-scope packet may emit only `BOUNDED-PASS`, with `US-01: pending-signing`, `US-02/US-28: satisfied`, `downstream_status: BLOCKED`, and blocker `US-01-signing-identity-pending-issue-12`; tests must prove this validator can never emit `GO` or `US-01: satisfied`. Mutate each remaining in-scope predicate separately and assert its exact blocker.
- [ ] **Step 2: Confirm red.** Run `cd apps/dunton && node --test apps/browser/product/test/product-contract.test.mjs`; expect failure `ERR_MODULE_NOT_FOUND` for `../validate-evidence.mjs`.
- [ ] **Step 3: Implement the three JSON contracts and validator.** Use only Node built-ins and stream files in 1 MiB chunks. For every immutable receipt and cross-receipt reference, compute `SHA-256` over the exact stored file bytes before JSON parsing; never decode, reserialize, or canonicalize those integrity bytes. Parse the bytes only to validate the closed JSON schema and fields. Canonical JSON hashing is permitted solely as a separately named `*_semantic_sha256` field for an explicitly semantic comparison; it must never satisfy receipt-integrity, tamper, or cross-receipt binding checks. Require every raw reference to be an absolute regular file outside the repository and below the declared run root, and reject secrets/profile contents/host identity fields in compact evidence. US-02 remains blocked unless a valid, exclusively created onboarding-review receipt has all five named `pass` assertions and exact capture/application/identity/witness byte bindings; a capture receipt by itself never satisfies US-02.
- [ ] **Step 4: Confirm green.** Run the command from Step 2; expect all contract and mutation subtests to pass and exit `0`.

## Task 2: Build the behavior-only onboarding and local policy surfaces

**Files:** Create `onboarding/index.html`, `onboarding/onboarding.js`, `policy/privacy.html`, `policy/terms.html`, `policy/support.html`, and extend `test/product-contract.test.mjs`.

- [ ] **Step 1: Add DOM/source assertions before implementation.** Tests require one `main`, one `h1`, labelled `General · Default`, `Start browsing` as the first actionable control, `Learn how privacy works`, no blocking dialog, no remote URL/subresource, no form/password/email input, and no account/model/agent/import/telemetry permission action. JS must persist only `dunton.onboarding.state` with `dismissed|complete`; policy pages must contain no scripts and cross-link only through the three exact `dunton://` URLs.
- [ ] **Step 2: Confirm red.** Run `cd apps/dunton && node --test apps/browser/product/test/product-contract.test.mjs`; expect `ENOENT` for `onboarding/index.html`.
- [ ] **Step 3: Implement semantic HTML and the two-transition controller.** `Start browsing` writes `complete`; `Not now` writes durable `dismissed`; both return focus to the browser host through the single `dunton-onboarding-close` custom event. Do not add CSS, visual geometry, animation, an import flow, or artwork.
- [ ] **Step 4: Confirm green.** Run the command from Step 2; expect all tests to pass.

## Task 3: Add the auditable Dunton patch tail and asset replacement

**Files:** Create `assets/app-icon.svg`, `assets/asset-manifest.json`, `patches/dunton/series`, the four named patch files, `apply-product.mjs`, `build-product.mjs`, `test/apply-product.test.mjs`, `test/build-product.test.mjs`, and upstream-shaped fixtures under `test/fixtures/{core,packaging}`.

- [ ] **Step 1: Write failing application tests.** Cover wrong/missing baseline commits, dirty checkout, a missing/non-regular/wrong-hash canonical mark source at `docs/design-system/assets/brand/mark-dunton.svg`, a missing mapping for any of the 32 `replace` rows in the baseline inherited ledger, patch fuzz/rejects, a remaining remote onboarding/non-free-assets dependency, a remaining enabled Helium service/default origin, and a successful deterministic application-input manifest. Before any copy, manifest, patch, or external-checkout write, the source must be a regular file whose SHA-256 is exactly `10b90030b8e26c34400b58c8babdff4b92078520fbd308575d71432cb9268052`; each negative fixture proves the failure leaves all such targets absent. The valid fixture must prove `product/assets/app-icon.svg` is byte-for-byte equal to that source and has the same digest; it must also prove the exact identity values, bundled onboarding/policy registration, `services.helium.imput.net` disabled with no fallback origin, remote onboarding and non-free search-data downloads removed, and all replacement targets byte-bound to the owned asset manifest. Build-wrapper tests require exclusive creation of final `application.json` and reject overwrite, changed input-manifest bytes, or an app whose executable/app-tree identity does not match the receipt it writes.
- [ ] **Step 2: Confirm red.** Run `cd apps/dunton && node --test apps/browser/product/test/apply-product.test.mjs`; expect `ERR_MODULE_NOT_FOUND` for `../apply-product.mjs`.
- [ ] **Step 3: Implement the patch tail and applier.** Before any repository, manifest, patch, or external-checkout write, resolve the repository-relative read-only source `docs/design-system/assets/brand/mark-dunton.svg`, reject a missing/non-regular file or any SHA-256 other than `10b90030b8e26c34400b58c8babdff4b92078520fbd308575d71432cb9268052`, then copy its bytes unchanged to `product/assets/app-icon.svg` and record the same source path and digest in `asset-manifest.json`. Require explicit `--core-root`, `--packaging-root`, `--output`, and `--baseline-ledger`; compare `git rev-parse HEAD` to the two contract commits and require `git status --porcelain` empty before writing. Apply `identity.patch`, `onboarding.patch`, `services-off.patch`, then `credits.patch`; copy the bundled surfaces and the pinned core's exact GPL-3.0 license into the local onboarding component. The final credits patch removes inherited Instrument Sans and Tabler metadata because the local Dunton onboarding ships neither dependency, without mutating inherited patch bytes. Use the packaging repository's existing asset tooling only to derive required raster/icon variants from the byte-exact `product/assets/app-icon.svg`; replace every ledger asset mapped by repository+path; emit a canonical application-input manifest containing pre/post commits, source-tree hashes, patch hashes, asset hashes, changed paths, and no absolute checkout path. For the pinned Xcode 26.6 build, compile the owned bitmap `Assets.xcassets` directly with standard `actool` and derive the compatibility `app.icns` with `iconutil`; do not pass the sibling macOS 27-schema `AppIcon.icon`. Record Xcode, SDK, `actool`, and deployment-target identity. Layered/specular icon effects remain out of scope until an explicit Xcode 27 baseline change. Do not generate, substitute, redraw, or otherwise author brand artwork.
- [ ] **Step 4: Confirm green and deterministic replay.** Run `cd apps/dunton && node --test apps/browser/product/test/apply-product.test.mjs apps/browser/product/test/build-product.test.mjs`; expect all tests pass. Apply twice to two fresh fixture copies and expect byte-identical application-input JSON. Execute every Dunton inner-patch regression with macOS `/usr/bin/patch`, the executable used by the release build, against pinned post-inherited bytes; do not treat `git apply` compatibility alone as proof. Execute the patched icon generator with captured tool arguments and require exactly the owned `Assets.xcassets`, no `.icon` argument, non-empty `Assets.car` and `app.icns`, and propagated `actool` failure. On the pinned real toolchain, execute the generator twice from its clean generated state and require byte-identical output hashes. The build-wrapper tests use a fake `build.sh` and require exactly one resulting `.app`, `CFBundleIdentifier=com.dunton.browser`, executable `Dunton`, a complete build log, destination `<artifact-dir>/Dunton.app`, and one exclusively created immutable `application.json`; zero/multiple apps, a nonzero build, or an existing output receipt fails.
- [ ] **Step 5: Apply and build the real derivative in the exclusive checkout.** The resource owner runs this exact command with an absent `/Users/afurculita/Developer/dunton-helium-foundation/issue-01` root; it creates or permissions the parent first:

  ```bash
  export DUNTON_PRODUCT_PARENT=/Users/afurculita/Developer/dunton-helium-foundation
  export DUNTON_PRODUCT_ROOT="$DUNTON_PRODUCT_PARENT/issue-01"
  export DUNTON_BROWSER_APP="$DUNTON_PRODUCT_ROOT/artifacts/Dunton.app"
  export DUNTON_IDENTITY_AUDIT_ROOT="$DUNTON_PRODUCT_ROOT/identity-profile-audit-run-01"
  export DUNTON_NETWORK_CAPTURE_ROOT="$DUNTON_PRODUCT_ROOT/network-capture-run-01"
  set -e
  if [ -e "$DUNTON_PRODUCT_PARENT" ] && [ ! -d "$DUNTON_PRODUCT_PARENT" ]; then
    printf '%s\n' "BLOCKED product parent is not a directory: $DUNTON_PRODUCT_PARENT" >&2
    exit 41
  fi
  if [ ! -e "$DUNTON_PRODUCT_PARENT" ]; then
    mkdir -m 700 "$DUNTON_PRODUCT_PARENT"
  fi
  chmod 700 "$DUNTON_PRODUCT_PARENT"
  if [ -e "$DUNTON_PRODUCT_ROOT" ]; then
    printf '%s\n' "BLOCKED clean product root already exists: $DUNTON_PRODUCT_ROOT" >&2
    exit 42
  fi
  mkdir -m 700 "$DUNTON_PRODUCT_ROOT"
  git clone --recurse-submodules https://github.com/imputnet/helium-macos.git "$DUNTON_PRODUCT_ROOT/helium-macos"
  git -C "$DUNTON_PRODUCT_ROOT/helium-macos" checkout --detach 88cfff0878eaf8891dd1c64f3c0db48778f7a25e
  git -C "$DUNTON_PRODUCT_ROOT/helium-macos" submodule update --init --recursive
  cd /Users/afurculita/Developer/workspace/apps/dunton
  export PATH="$(brew --prefix python@3.13)/libexec/bin:$(brew --prefix python@3.13)/bin:$PATH"
  test "$(python3 -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")')" = 3.13
  python3 -c 'import httplib2, requests, PIL'
  node apps/browser/product/apply-product.mjs --core-root "$DUNTON_PRODUCT_ROOT/helium-macos/helium-chromium" --packaging-root "$DUNTON_PRODUCT_ROOT/helium-macos" --baseline-ledger docs/features/helium-upstream-baseline/evidence/inherited-ledger.json --output "$DUNTON_PRODUCT_ROOT/application-input.json"
  node apps/browser/product/build-product.mjs --packaging-root "$DUNTON_PRODUCT_ROOT/helium-macos" --architecture arm64 --artifact-dir "$DUNTON_PRODUCT_ROOT/artifacts" --application-input "$DUNTON_PRODUCT_ROOT/application-input.json" --application-evidence apps/browser/product/evidence/application.json
  ```

  Expect an existing non-directory `DUNTON_PRODUCT_PARENT` to print `BLOCKED product parent is not a directory: <parent>` and exit `41` before any root, clone, or evidence write. Otherwise, the command creates an absent parent with mode `700` or resets an existing directory parent to mode `700` before checking the issue root. An existing `DUNTON_PRODUCT_ROOT` must print `BLOCKED clean product root already exists: <root>` and exit `42` before its `mkdir`, clone, or evidence writes. On the only passing path, `mkdir -m 700 "$DUNTON_PRODUCT_ROOT"` creates the fresh exclusive issue root before clone; then expect both baseline commits verified, the removed remote onboarding download's three dead `pruning.list` targets removed with it, the pinned core GPL-3.0 license retained for the local onboarding credits, stale Instrument Sans/Tabler credits removed, four Dunton patches applied without fuzz, 32 asset rows replaced, `./build.sh arm64` exit `0`, and exactly one bundle at `/Users/afurculita/Developer/dunton-helium-foundation/issue-01/artifacts/Dunton.app` with `CFBundleIdentifier=com.dunton.browser`. Retain this mode-`700` external build/evidence root for the dependent audit and capture steps; preserve the build log and output-tree manifest below it, never copy them into Git, and leave the later dedicated audit/capture roots to their own required cleanup.

## Task 4: Prove the unsigned product-identity subset and onboarding invariants

**Files:** Create `audit-product.mjs`, `test/audit-product.test.mjs`, and `evidence/identity-audit.json` (`application.json` is the immutable Task-3 input).

- [ ] **Step 1: Write failing audit tests.** The fixture app audit must inspect `Info.plist`, executable/bundle names, bundle identifier, profile directory creation, internal policy routes, application strings, packaged resources, and asset hashes. One mutation each restores a Helium marker, identifier, profile path, URL, old asset hash, remote subresource, service origin, account gate, or agent permission and must yield a stable blocker. Internal source-only `helium_*` identifiers are allowed only when absent from user-visible strings, packaging, profiles, policy links, and runtime destinations.
- [ ] **Step 2: Confirm red.** Run `cd apps/dunton && node --test apps/browser/product/test/audit-product.test.mjs`; expect `ERR_MODULE_NOT_FOUND` for `../audit-product.mjs`.
- [ ] **Step 3: Implement fail-closed audit.** Require `--app`, `--run-root`, `--profile-root`, `--application-evidence`, and `--identity-evidence`. Open `application.json` read-only; refuse to overwrite an existing identity receipt; compute `application_receipt_bytes_sha256` from its exact stored bytes, then parse and verify the app executable/app-tree and baseline/post-overlay source identity against the application receipt before auditing. Refuse to start unless both the run root and profile path are absent; create them with owner-only permissions, hash the app tree and relevant Plist/resource/string/profile observations, close every owned process, remove the temporary profile and run root, then require both paths absent before success. Exclusively create canonical `identity-audit.json` containing that exact-byte application receipt hash and repeated baseline/source/executable/app-tree identity, plus compact findings and cleanup digests. Do not claim signing identity—issue 12 owns it; report `US-01: pending-signing` even when the unsigned identity subset passes, and fail the subset if the bundle contains a Helium signing requirement or identifier.
- [ ] **Step 4: Run against a dedicated fresh identity-profile root.** Run `test ! -e /Users/afurculita/Developer/dunton-helium-foundation/issue-01/identity-profile-audit-run-01 && test ! -e /Users/afurculita/Developer/dunton-helium-foundation/issue-01/identity-profile-audit-run-01/profile && test ! -e /Users/afurculita/Developer/workspace/apps/dunton/apps/browser/product/evidence/identity-audit.json && cd /Users/afurculita/Developer/workspace/apps/dunton && node apps/browser/product/audit-product.mjs --app /Users/afurculita/Developer/dunton-helium-foundation/issue-01/artifacts/Dunton.app --run-root /Users/afurculita/Developer/dunton-helium-foundation/issue-01/identity-profile-audit-run-01 --profile-root /Users/afurculita/Developer/dunton-helium-foundation/issue-01/identity-profile-audit-run-01/profile --application-evidence apps/browser/product/evidence/application.json --identity-evidence apps/browser/product/evidence/identity-audit.json`; expect `IDENTITY-CONTRACT PASS`, `US-01 PENDING-SIGNING`, `US-02 STATIC-PASS`, matching application/source/executable/app-tree hashes, no in-scope blocker, both audit paths removed, immutable identity receipt created, and exit `0`.

## Task 5: Capture clean-install evidence, then record an explicit operator review

**Files:** Create `capture-clean-install.mjs`, `record-onboarding-review.mjs`, `test/network-audit.test.mjs`, `test/onboarding-review.test.mjs`, `evidence/clean-install-capture.json`, `evidence/onboarding-review-input.json`, `evidence/onboarding-review.json`, and `evidence/network-audit.json`.

- [ ] **Step 1: Write failing capture and operator-review tests.** Synthetic Chromium NetLogs must cover URL hosts, DNS/TCP/UDP destinations, IPv4/IPv6, loopback, an explicit user navigation, a documented certificate/revocation observation with rationale, unknown host/IP, missing constants/events, repeated observations, conflicting or duplicate destinations within one phase, malformed URL/address, and truncated capture. Unknown or unclassified traffic must fail. Capture fixtures must emit only a closed `clean-install-capture.json` with exact stored-byte hashes of `application.json` and `identity-audit.json`, complete `initial` and `same-profile-relaunch` NetLog digests, teardown facts, and exact raw witness-byte digests/references for `first-paint`, `local-policy-pages`, `dismissal-relaunch`, `keyboard-focus`, and `browse-without-account`; they must never create `onboarding-review.json` or report US-02 `PASS`. In `onboarding-review.test.mjs`, table-test a capture-only packet, fabricated/stale application/identity/capture/witness hashes, a missing named assertion, each non-`pass` assertion, an unknown input key, and existing-output overwrite. Each case must fail before a passing onboarding receipt exists and must leave US-02 blocked.
- [ ] **Step 2: Confirm red.** Run `cd apps/dunton && node --test apps/browser/product/test/network-audit.test.mjs apps/browser/product/test/onboarding-review.test.mjs`; expect `ERR_MODULE_NOT_FOUND` for `../capture-clean-install.mjs` or `../record-onboarding-review.mjs`.
- [ ] **Step 3: Implement automated capture only.** Require `--run-root`, `--app`, `--profile-root`, `--application-evidence`, `--identity-evidence`, `--capture-evidence`, and `--network-evidence`, and refuse to start unless both the run root and profile path are absent or either output receipt already exists. Verify the exact application/identity receipt-byte hashes and source/binary identity before launch. Create the run root/profile with owner-only permissions; launch without `--no-first-run`, with loopback CDP and a phase-specific `--log-net-log`; capture raw witnesses for exactly `first-paint`, `local-policy-pages`, `dismissal-relaunch`, `keyboard-focus`, and `browse-without-account`. Helium's inherited navigation rewrites each public `dunton://` WebUI request to an internal `chrome://` committed URL before WebUI lookup and restores `dunton://` only in browser UI formatting, so the capture must click packaged public Dunton links while requiring the corresponding internal CDP and DOM URLs. The first process proves the working Browse target plus the internally committed setup page, keyboard order, local policies, and durable `Not now`; close it through CDP, wait for exit, then launch a fresh process with the same profile and prove setup is absent before performing the sole explicit navigation to `https://example.com/`. Close through CDP and require both browser exits, no owned processes/listeners, and two complete raw NetLogs. Replay both phases mechanically; every emitted row must use one of the three contract classes and bind its exact source event, while graph-bound DNS/TCP/UDP observations prove the IANA navigation rather than creating undeclared classes. A certificate/revocation destination passes only when the evidence row includes the observed hostname/IP, OS/browser purpose, and raw-event digest; no wildcard or suffix rule is allowed. In a `finally` cleanup, terminate only owned PIDs, close the owned CDP listener, delete the temporary profile, and require the profile path absent; preserve both NetLogs and all witness files under the capture root. Exclusively create `clean-install-capture.json` with each witness's absolute external raw reference and SHA-256 over its exact bytes, both phase NetLog digests, application/identity receipt-byte hashes, `profile_cleanup:"absent"`, teardown digests, `capture_status:"captured"`, and no US-02 verdict. Exclusively create `network-audit.json` for US-28 only. Never create, modify, or claim `onboarding-review.json` or a US-02 result.
- [ ] **Step 4: Record the explicit operator review.** The operator—not the capture tool or agent—reviews the five raw witnesses after capture and exclusively creates `evidence/onboarding-review-input.json` with no keys beyond this closed schema: `schema:"dunton-onboarding-review-input/v1"`; `application_receipt_bytes_sha256`; `identity_audit_bytes_sha256`; `capture_receipt_bytes_sha256`; `witness_bytes_sha256` with exactly `first-paint`, `local-policy-pages`, `dismissal-relaunch`, `keyboard-focus`, and `browse-without-account`; `assertions` with exactly those five keys and a literal `"pass"` or `"fail"` result for each; `reviewed_at` as an RFC 3339 timestamp; and `reviewer:{id,role}` as non-empty, non-secret strings. The input must not contain screenshots, profile/NetLog contents, credentials, cookies, tokens, or an implied reviewer. Implement `record-onboarding-review.mjs` to require `--input`, `--capture-evidence`, `--application-evidence`, `--identity-evidence`, and `--output`; read all receipt bytes before parsing, reject unknown/missing keys or secret-like reviewer fields, require every input hash to equal the exact current capture/application/identity/witness bytes, require all five assertion values to be `"pass"`, refuse an existing output, then exclusively create `onboarding-review.json`. Its closed receipt repeats the five assertion results, exact receipt/witness byte hashes, review timestamp, and supplied non-secret reviewer id/role; it reports `US-02:"satisfied"` only after those checks. A non-pass or stale/mismatched input exits nonzero and cannot create a passing receipt.
- [ ] **Step 5: Run the real capture, then the distinct review recorder.** First run `test ! -e /Users/afurculita/Developer/dunton-helium-foundation/issue-01/network-capture-run-01 && test ! -e /Users/afurculita/Developer/dunton-helium-foundation/issue-01/network-capture-run-01/profile && test ! -e apps/browser/product/evidence/clean-install-capture.json && test ! -e apps/browser/product/evidence/onboarding-review.json && cd /Users/afurculita/Developer/workspace/apps/dunton && node apps/browser/product/capture-clean-install.mjs --app /Users/afurculita/Developer/dunton-helium-foundation/issue-01/artifacts/Dunton.app --application-evidence apps/browser/product/evidence/application.json --identity-evidence apps/browser/product/evidence/identity-audit.json --run-root /Users/afurculita/Developer/dunton-helium-foundation/issue-01/network-capture-run-01 --profile-root /Users/afurculita/Developer/dunton-helium-foundation/issue-01/network-capture-run-01/profile --capture-evidence apps/browser/product/evidence/clean-install-capture.json --network-evidence apps/browser/product/evidence/network-audit.json`; expect `capture_status:captured`, `US-28 PASS`, `US-02 PENDING-OPERATOR-REVIEW`, matching application/identity hashes, clean process/listener teardown, capture profile absent, raw evidence retained under the capture root, and exit `0`. After personally reviewing each named raw witness, an explicit operator creates the closed `onboarding-review-input.json`; then run `node apps/browser/product/record-onboarding-review.mjs --input apps/browser/product/evidence/onboarding-review-input.json --capture-evidence apps/browser/product/evidence/clean-install-capture.json --application-evidence apps/browser/product/evidence/application.json --identity-evidence apps/browser/product/evidence/identity-audit.json --output apps/browser/product/evidence/onboarding-review.json`. Expect `US-02 PASS` only from this second command, with all five `pass` assertions and the supplied reviewer id/role. Any missing input, non-pass assertion, hash mismatch, or missing operator review remains `FAIL`/blocked, never an exception silently promoted to pass.
- [ ] **Step 6: Confirm fixture green.** Run the command from Step 2; expect all classification, malformed-input, capture-only, operator-review, stale-hash, overwrite, and receipt tests to pass.

## Task 6: Derive the final verdict and verify the issue

**Files:** Create `README.md` and `evidence/verdict.json`; extend `validate-evidence.mjs` tests only if final integration exposes a missing predicate.

- [ ] **Step 1: Document exact inputs and limits.** Record baseline commits, the pinned read-only source `docs/design-system/assets/brand/mark-dunton.svg` and SHA-256 `10b90030b8e26c34400b58c8babdff4b92078520fbd308575d71432cb9268052`, byte-for-byte copy rule, apply/audit/capture/explicit-operator-review commands, exclusive resource ownership, distinct fresh-root and cleanup rules, sitemap/Claude Design handoff, and that capture is automated evidence rather than a US-02 attestation. Document the closed operator-review input, all five required assertions, non-secret reviewer id/role, exact byte bindings, and that the operator must create the input only after personally reviewing the captured witnesses. State that issue 12 must supply Dunton signing proof before US-01 or any feature/release `GO` can pass.
- [ ] **Step 2: Validate compact evidence.** Run `cd apps/dunton && node apps/browser/product/validate-evidence.mjs /absolute/path/to/evidence-packet.json --output apps/browser/product/evidence/verdict.json`; expect `BOUNDED-PASS`, `identity-contract/US-02/US-28: satisfied`, `US-01: pending-signing`, `downstream_status: BLOCKED`, blocker `US-01-signing-identity-pending-issue-12`, and matching exact-byte application/identity/capture/onboarding/network source+binary+witness bindings. A capture-only packet, missing/non-pass/unknown-key operator review, fabricated/stale hash, whitespace-only or semantic receipt-byte tamper, exact-byte cross-receipt mismatch, other binding mismatch, `GO`, or `US-01: satisfied` is a validator failure.
- [ ] **Step 3: Run product tests.** Run `cd apps/dunton && node --test apps/browser/product/test/*.test.mjs`; expect every test passes, none skipped, exit `0`.
- [ ] **Step 4: Run Dunton gates.** Run `cd apps/dunton && npm run check && npm test`; expect both commands pass with no skipped test. No template sync applies: Dunton is not an `apps/{name}/start`, `backend`, `server`, or `native` template-backed app.
- [ ] **Step 5: Hand off to L3.commit.** Report the exact files under `apps/dunton/apps/browser/product/**`, commands/results, external raw-root references, and use of both exclusive resources. Do not stage or commit; `L3.commit` owns the shared Git index.

## Self-review

- The unsigned identity-contract subset maps to Tasks 1, 3, and 4; US-01 remains pending issue-12 signing proof. US-02 maps to Tasks 1, 2, and 5 only after an explicit human operator review receipt validates every named assertion; US-28 maps to Tasks 1, 3, and 5.
- The plan adds no optional service, update/signing work, import flow, internal-symbol rename sweep, or visual design.
- Every repository write is inside the single claimed subtree; external checkouts/raw evidence are exclusive resources, not staged paths.
- A missing asset, witness, raw file, digest, classification, or environment-dependent run blocks the bounded pass. Even a complete bounded pass preserves the issue-12 signing blocker and cannot become `GO`.
