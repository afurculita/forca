# Dunton product evidence

This directory creates bounded evidence for the unsigned Dunton product subset. It never produces release approval.

## Fixed inputs and build boundary

- Helium core baseline (`0.16.2`): commit `b0cbc001d3798950f1eef654bd0e747c18fd6f43`, tree `507f04ac81db73d89dc4d1bd66ad73cf2f2bd0cf`.
- helium-macos baseline (`0.16.2.1`): commit `e03ee6d666be4a82e37d91b431df7bddf615839e`, tree `143f06008938ed6faba6f039c8e6e1878240025a`.
- The only brand source is the read-only repository file `docs/design-system/assets/brand/mark-dunton.svg`, SHA-256 `10b90030b8e26c34400b58c8babdff4b92078520fbd308575d71432cb9268052`.

`assets/app-icon.svg` must be a byte-for-byte copy of that file. Raster and icon variants are derived from that copied SVG using the packaging repository's existing tooling; no brand artwork may be redrawn, substituted, or fetched.

Install the upstream project's official Python 3.13 dependencies—`httplib2`, `requests`, and `Pillow`—before the real build. Homebrew exposes the versioned formula's unversioned `python3` through `libexec/bin`, so prepend both formula paths and verify the runtime before invoking the wrapper:

```bash
export PATH="$(brew --prefix python@3.13)/libexec/bin:$(brew --prefix python@3.13)/bin:$PATH"
python3 --version
python3 -c 'import httplib2, requests, PIL'
```

The expected major/minor version is `3.13`; a newer default Homebrew Python is not a substitute because Chromium's pinned depot_tools imports these modules from the selected interpreter. Rasterization is pinned to deterministic `@resvg/resvg-js` `2.6.2`. The wrapper ignores the caller's shell, Python, home, path, and Xcode variables. It executes `/bin/bash` directly and gives the child only a closed path—Homebrew Python 3.13 `libexec/bin` and `bin`, `/opt/homebrew/bin`, then macOS system directories. Before spawning, it resolves `DEVELOPER_DIR` through absolute `/usr/bin/xcode-select`, verifies every required directory and executable, and imports `httplib2`, `requests`, and `PIL` with `PYTHONNOUSERSITE=1`. `HOME`, `TMPDIR`, XDG cache, and all Go caches are owner-only directories below `<artifact-dir>/build-env/`; locale and timezone are fixed; `GOROOT`, `GOBIN`, shell startup variables, Python startup variables, and every other caller variable are absent. The wrapper does not alter the caller's environment.

For the pinned build, `resources/generated/Assets.xcassets` is the packaging authority. The generator invokes the selected Xcode's standard `actool` directly for that bitmap catalog and uses `iconutil` for the compatibility `app.icns`. It deliberately does not pass the sibling `AppIcon.icon`: that optional layered source uses a macOS 27 schema that Xcode 26.6 cannot parse, while this issue's contract requires owned Dunton branding and does not claim macOS 27 layered/specular effects. Supporting those effects is deferred until an explicit Xcode 27 baseline change.

The build wrapper owns toolchain capture. Its patched upstream `build.sh` writes canonical, mode-`600` `artifacts/build-toolchain.json` immediately after Chromium retrieval creates `build/src`, and before pruning, patching, configuration, GN, or Ninja. The capture records the exact child environment's `xcodebuild -version`, macOS SDK version, `actool` path, and `mac_deployment_target`. The wrapper fails if the exclusive file already exists, any value is absent, the bytes or schema are non-canonical, or the owned build fails. Only a successful build can bind the toolchain file's absolute path, byte length, and SHA-256 into `application.json`.

External checkout, build, profile, NetLog, and witness roots are exclusive resources. Create a fresh mode-`700` issue root; do not reuse one. The identity audit removes its run and profile roots. Capture removes only its profile root and retains its raw NetLog/witness files under its capture root.

## Apply and build

Run from `apps/dunton` after creating a fresh external root and checking out the two fixed baselines:

```bash
node apps/browser/product/apply-product.mjs \
  --core-root "$DUNTON_PRODUCT_ROOT/helium-macos/helium-chromium" \
  --packaging-root "$DUNTON_PRODUCT_ROOT/helium-macos" \
  --baseline-ledger docs/features/helium-upstream-baseline/evidence/inherited-ledger.json \
  --output "$DUNTON_PRODUCT_ROOT/application-input.json"

node apps/browser/product/build-product.mjs \
  --packaging-root "$DUNTON_PRODUCT_ROOT/helium-macos" \
  --architecture arm64 \
  --artifact-dir "$DUNTON_PRODUCT_ROOT/artifacts" \
  --application-input "$DUNTON_PRODUCT_ROOT/application-input.json" \
  --application-evidence apps/browser/product/evidence/application.json
```

If that owned build fails after Chromium has produced reusable objects, keep the same checkout and artifact directory and rerun through the authenticated resume entry point:

```bash
node apps/browser/product/resume-product-build.mjs \
  --packaging-root "$DUNTON_PRODUCT_ROOT/helium-macos" \
  --architecture arm64 \
  --artifact-dir "$DUNTON_PRODUCT_ROOT/artifacts" \
  --application-input "$DUNTON_PRODUCT_ROOT/application-input.json" \
  --application-evidence apps/browser/product/evidence/application.json
```

The initial attempt creates mode-`600` `build-state.json`. Resume accepts only that exact baseline, checkout, source identity, application input, artifact root, architecture, prepared `build/src` tree, incremental Ninja graph, retained output, and macOS toolchain. It skips retrieval, pruning, patching, substitutions, and resource generation; it revalidates the toolchain, regenerates the existing GN graph, continues Ninja, packages, and appends to the existing build log. Any mismatch fails closed; a successful resume emits the same canonical `application.json` as a successful first attempt.

`build-product.mjs` invokes the upstream official `./build.sh arm64` under its closed environment. Resume uses the identical authenticated wrapper path and does not substitute a copied build command.

The applier rejects a dirty or wrong-baseline checkout. It copies the pinned core's exact GPL-3.0 license into the local onboarding component and applies `credits.patch` after Helium's inherited patches, removing Instrument Sans and Tabler credits because Dunton ships neither dependency. The inherited patch bytes remain unchanged. Helium forces proprietary provider logos and marketing snippets on, but public Chromium does not contain their `resources_internal` tree and Dunton forbids Helium's non-free archive. `search-assets-off.patch` therefore restores Chromium's native asset gate to `false`; public search-provider definitions, default selection, and bang code remain compiled, while unavailable provider art uses Chromium's fallback favicon. The generator fails closed if `actool`, `iconutil`, or any expected output fails. The builder requires the application-input bytes and post-overlay source/commit identity to remain exact, selects the one exact `Dunton.app` primary bundle while allowing only the closed top-level helper allowlist—`Dunton Helper.app`, `Dunton Helper (Alerts).app`, `Dunton Helper (GPU).app`, and `Dunton Helper (Renderer).app`—emits exactly one deliverable in the artifact output, and creates `application.json` exclusively after its owned build succeeds.

## Identity audit

Use a distinct, absent audit root and profile root:

```bash
node apps/browser/product/audit-product.mjs \
  --app "$DUNTON_PRODUCT_ROOT/artifacts/Dunton.app" \
  --run-root "$DUNTON_PRODUCT_ROOT/identity-profile-audit-run-01" \
  --profile-root "$DUNTON_PRODUCT_ROOT/identity-profile-audit-run-01/profile" \
  --application-evidence apps/browser/product/evidence/application.json \
  --identity-evidence apps/browser/product/evidence/identity-audit.json
```

This proves the unsigned identity subset only. It must leave both audit paths absent and reports US-01 as pending signing.

## Clean-install capture

Use another distinct, absent root:

```bash
node apps/browser/product/capture-clean-install.mjs \
  --app "$DUNTON_PRODUCT_ROOT/artifacts/Dunton.app" \
  --run-root "$DUNTON_PRODUCT_ROOT/network-capture-run-01" \
  --profile-root "$DUNTON_PRODUCT_ROOT/network-capture-run-01/profile" \
  --application-evidence apps/browser/product/evidence/application.json \
  --identity-evidence apps/browser/product/evidence/identity-audit.json \
  --capture-evidence apps/browser/product/evidence/clean-install-capture.json \
  --network-evidence apps/browser/product/evidence/network-audit.json
```

Capture is automated evidence, not a US-02 attestation. It launches the clean profile once for onboarding, closes the browser, then launches a fresh process with the same profile to prove durable dismissal and browsing. It records exactly five raw witnesses—`first-paint`, `local-policy-pages`, `dismissal-relaunch`, `keyboard-focus`, and `browse-without-account`—plus exact `initial` and `same-profile-relaunch` NetLogs and the replayed US-28 network result. It must not create or claim `onboarding-review.json` or US-02 pass.

The unsigned macOS capture processes use Chromium's test-only `--use-mock-keychain` switch, as Chromium's own browser-test launcher and ChromeDriver do. This keeps a fresh evidence profile deterministic instead of blocking its first request on an OS Keychain prompt; it does not modify the app artifact or disable, add, or redirect network traffic.

Chromium's browser navigator retains the inherited non-reserved public `dunton://` WebUI alias rewrite to internal `chrome://` URLs before WebUI lookup. Separately, BrowserURLHandler's rewrite/reverse pair handles only the three exact browser-owned policy/support routes. The reserved `policy` and `support` hosts fail closed for malformed paths, queries, fragments, and alternate ports. Exact public `dunton://` links are intercepted only on trusted owned-WebUI clicks. `navigateDuntonPolicy` requires primary-frame transient activation, validates committed source-to-target edges and exact target URLs, then performs browser-owned navigation to the corresponding internal `chrome://` route. Its six exact resolver edges—setup to privacy plus five owned-policy source-origin/target combinations—cover every rendered policy link. There is no broad renderer scheme grant. The owned WebUIs deny by default with `default-src 'none'`, retain Chromium's explicit setup script/style allowances, and also set `connect-src 'none'`, `frame-src 'none'`, and `object-src 'none'`.

Capture records two strict request-isolation probe groups in `local-policy-pages`. The `custom_scheme` group targets `dunton://policy/privacy`: fetch must be blocked with one enforced `connect-src` violation, while Chromium rejects XHR and media before CSP reporting, so both must be blocked with no violation event. The `https_sentinel` group targets `https://example.invalid/dunton-csp-probe`: fetch and XHR must each be blocked with one enforced `connect-src` violation, and media must be blocked with one enforced `media-src` violation. The sentinel proves those operations reached CSP even though custom-scheme rejection can occur earlier; its CSP block prevents network egress. Any different outcome, missing or extra event, target, directive, disposition, or blocked URL fails capture. Capture clicks the packaged public policy links and requires the corresponding canonical internal `chrome://` URL from CDP and `location.href`, including Chromium's trailing slash on host-only routes. Treating CDP's internal URL as the public spelling is a capture failure, not evidence that the user-facing scheme changed.

## Explicit operator review

Only after personally reviewing all five raw witnesses, an operator creates `apps/browser/product/evidence/onboarding-review-input.json`. Its closed schema is `dunton-onboarding-review-input/v1` with exactly:

- `application_receipt_bytes_sha256`, `identity_audit_bytes_sha256`, and `capture_receipt_bytes_sha256` over the exact stored receipt bytes;
- `witness_bytes_sha256` and `assertions`, each with exactly the five witness names above;
- each assertion set to `"pass"` or `"fail"`, `reviewed_at` as RFC 3339, and `reviewer: { id, role }` as non-empty, non-secret strings.

The input contains no screenshots, profiles, NetLogs, credentials, cookies, or tokens. A non-pass assertion, stale hash, unknown/missing field, or existing output blocks the review.

```bash
node apps/browser/product/record-onboarding-review.mjs \
  --input apps/browser/product/evidence/onboarding-review-input.json \
  --capture-evidence apps/browser/product/evidence/clean-install-capture.json \
  --application-evidence apps/browser/product/evidence/application.json \
  --identity-evidence apps/browser/product/evidence/identity-audit.json \
  --output apps/browser/product/evidence/onboarding-review.json
```

Only this command can emit the closed `dunton-onboarding-review-receipt/v1` with `US-02: "satisfied"`.

## Validate and hand off

Create the closed external evidence packet with absolute `runRoot`/`externalRepoRoot` and compact references for the five canonical evidence files. Each reference binds its canonical repository path, byte length, and SHA-256. Keep that packet outside the repository, then run:

```bash
node apps/browser/product/validate-evidence.mjs /absolute/path/to/evidence-packet.json \
  --output apps/browser/product/evidence/verdict.json
```

The output path is restricted to the absent canonical `apps/browser/product/evidence/verdict.json`; it is exclusively written as canonical JSON only after `BOUNDED-PASS`. A blocked or invalid packet leaves no verdict file. Omitting `--output` preserves the diagnostic stdout-only form.

The only passing result is `BOUNDED-PASS`: US-02 and US-28 are satisfied, US-01 remains `pending-signing`, and downstream status remains `BLOCKED` by `US-01-signing-identity-pending-issue-12`. Issue 12 must supply Dunton signing proof before US-01, any feature/release `GO`, or launch can pass.

For the sitemap and Claude Design handoff, use the proved Dunton routes and captured local-policy/onboarding evidence as inputs; this product pipeline does not create UI or release approval.
