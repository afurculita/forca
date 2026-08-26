---
issue: 02-prove-unchanged-helium-quality-matrix.md
write_paths:
  - apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/**
  - apps/dunton/docs/features/helium-upstream-baseline/.work/acceptance.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/STATE.md
  - apps/dunton/docs/features/helium-upstream-baseline/.work/worklog.md
exclusive_resources: [helium-u1-browser, helium-u1-raw-root]
---

# U1 unchanged Helium quality matrix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce a deterministic Q0–Q12 U1 evidence packet proving the approved quality claims of the U0-bound unchanged Helium artifact, or an exhaustive `NO-GO` packet.

**Architecture:** `evidence/u1/` is the compact, reviewed contract: fixtures, a single Python stdlib runner, a single fail-closed validator, compact JSON, and digest pointers. Raw NetLogs, process samples, TLS keys, fixture-server logs, browser logs, screenshots, VoiceOver output, and any controlled credential material remain only in the immutable external U1 run series `run-01` through `run-14`; repository records reference them by absolute path, bytes, and SHA-256. Run14 is the terminal bounded closure in this plan, and no raw root is active or reusable.

**Tech Stack:** Python 3 standard library, macOS `open`, `ps`, `lsof`, `security`, `shasum`, and the unchanged U0 `Helium.app`; no third-party Python package and no source, bundle, signing, or build-script modification.

**Solution category:** Clean & elegant — one isolated evidence subtree and stdlib-only tooling match the existing U0 evidence pattern without modifying upstream or inventing a browser abstraction.

---

## Claim summary

The implementation may write only `evidence/u1/**` plus the feature acceptance
and harness state/worklog records named in the YAML claim. It may create raw
files only under the external U1 raw root above; those are deliberately outside
Git and must never be staged. It must not change the U0 `evidence/**` files,
candidate scripts, Helium source checkouts, `Helium.app`, DMG, or the execution
order.

## Domain pressure-test

The canonical vocabulary is already settled: the approved design defines U1,
Q0–Q12, mock-Keychain lane, native lane, accessibility lane, U0-bound artifact,
and `GO`/`NO-GO`; the 2026-08-25 decision makes Q11/Q12 mandatory native gates.
This plan adds no term and makes no new decision, so no glossary/decision edit
or founder question is required. It preserves the decision that a newer stable
matched pair stops U1 for a U0 refresh rather than mixing results.

## What exists

- U0 accepted Helium `0.15.7` (`971d367d47ef82b3b6e3a4454aaf67e82c3e5f03`) and
  helium-macos `0.15.7.1` (`88cfff0878eaf8891dd1c64f3c0db48778f7a25e`) from the
  named external candidate root.
- U0 already records the app, executable, app-tree manifest, DMG, source
  closure, build procedure, and unchanged mock-Keychain smoke. Its candidate
  `run-official-smoke.sh` demonstrates isolated profiles, loopback CDP, NetLog,
  natural `Browser.close`, and residue checks; it remains read-only provenance.
- Q11/Q12 do not exist. Only the founder creates and enters the required fresh
  macOS account; this plan ingests that account's bound receipts.

## Phase and dependency table

| Phase | Dependency / input | Output | Stop condition |
| --- | --- | --- | --- |
| A | Issue `01` U0 evidence and candidate root | Q0 binding/freshness record | A newer stable pair or any U0 hash mismatch → U0 refresh, no U1 cases. |
| B | Q0 `PASS`, unchanged app and source status | Q1–Q7/Q9/Q10 automated raw records | Any case failure is preserved; no source/app/signing change. |
| C | Founder-created fresh account | Q8 witness; Q11/Q12 receipts | Missing/malformed receipt → Q11/Q12 `BLOCKED`, U1 `NO-GO`. |
| D | All compact inputs and raw digests | `verdict.json`, acceptance, state/worklog | Validator blocker → retain `NO-GO`; no downstream authorization. |

## Coverage diagram

```text
U0 artifact ──Q0 freshness/binding──► isolated automated lane ──► Q1–Q7, Q9–Q10
        │                                     │
        │                                     └── each case: profile + process + port + raw dir + cleanup
        ├── manual accessibility lane ─────────────────────────────────────────► Q8
        └── founder fresh-account native lane ──────────────────────────────────► Q11, Q12
                                                                                         │
Q0…Q12 compact references + raw hashes ─────────────────────────────────────────► fail-closed verdict
```

## Not in scope

No task creates or alters upstream source, `Helium.app`, the DMG, U0 scripts,
signatures, notarization, updater, branding, endpoint remediation, browser
defaults, public distribution, or a macOS account. A failed assertion results
in evidence and `NO-GO`; it never authorizes a workaround.

## File structure

| Path | Responsibility |
| --- | --- |
| `evidence/u1/README.md` | Scope, commands, raw-root boundary, and proof limits. |
| `evidence/u1/matrix.json` | Immutable Q0–Q12 allowed-mode and required-observation contract. |
| `evidence/u1/run_u1.py` | Freshness precheck, fixture serving, isolated automated cases, native-lane receipt capture, digest references, and compact result generation. |
| `evidence/u1/validate_u1.py` | Canonical JSON, hash, schema, lane, isolation, secrecy, freshness, and verdict validation. |
| `evidence/u1/test_validate_u1.py` | Stdlib `unittest` pass and mutation coverage. |
| `evidence/u1/native_capture.sh` | Hash-bound fresh-account archive extraction, Q11/Q12 capture, manifests, and cleanup. |
| `evidence/u1/founder-signing-key.pub` / `founder-allowed-signers` | Pinned founder public key/fingerprint verification material; never private key bytes. |
| `evidence/u1/fixtures/extension/controller/{manifest.json,controller.html,controller.js}` | Observer/controller fixture with visible disable, enable, and uninstall controls. |
| `evidence/u1/fixtures/extension/target/{manifest.json,target.html,target.js}` | Benign target fixture installed only through `chrome://extensions` Load unpacked. |
| `evidence/u1/fixtures/site/index.html` | Deterministic navigation, media, download, TLS, blocker, and bang fixture page. |
| `evidence/u1/fixtures/site/download.txt` | Exact controlled download bytes. |
| `evidence/u1/run-01.json` | Compact execution input/result and raw-artifact references. |
| `evidence/u1/verdict.json` | Validator-derived U1 verdict and exhaustive blockers. |
| `.work/acceptance.md` | U1 acceptance matrix with result and limitation links. |
| `.work/STATE.md` / `.work/worklog.md` | Harness transition after all deterministic checks complete. |

## Historical external raw-root layout

The following is the reviewed layout contract, not an allocation instruction.
Existing `run-01` through `run-14` roots are immutable and nonreusable; Run14
is this plan's terminal bounded closure. A future U1 attempt requires an
explicit founder decision, a newly amended plan, and a separately allocated
immutable root. Every compact reference has `absolute_path`, `bytes`, and
lowercase 64-character `sha256` fields.

```text
/Users/afurculita/Developer/dunton-helium-evidence/helium-upstream-baseline-20260825/
candidate-0.15.7-0.15.7.1-attempt-11/u1/run-01/
  artifact-bindings.json
  freshness.json
  measurements.json
  network-summary.json
  automated-results.json
  native-results.json
  accessibility-attestation.md
  raw/q01/
  raw/q02/
  raw/q03/
  raw/q04/
  raw/q05/
  raw/q06/
  raw/q07/
  raw/q08/
  raw/q09/
  raw/q10/
  raw/q11/
  raw/q12/
```

Q11/Q12 additionally use `/Users/Shared/Helium-U1/<run-nonce>/Helium.app`.
Because the U0 tree contains `0700` files, the current account must not create
the final tree. It first computes the canonical byte+mode+xattr manifest, then
creates a metadata-preserving transfer archive with `/usr/bin/ditto -c -k
--sequesterRsrc --keepParent <U0-Helium.app> <transfer.zip>`, hashes it, and
makes only that transfer file readable across accounts with `/bin/chmod 0644
<transfer.zip>`; no app-tree path is shared. In the fresh account,
the hash-bound native capture script creates the nonce directory and extracts
with `/usr/bin/ditto -x -k <transfer.zip> <nonce-dir>` so that account owns the
tree while original modes and xattrs remain. The canonical manifest sorts by
relative path and records type, mode, byte hash/size, and sorted xattr
name/value hashes. Require the extracted pre/post manifests to equal U0 and
each other. After evidence import, delete both transfer archive and nonce tree
and record their absence.

Never copy raw data into Git. Do not retain TLS private keys, an actual
credential, Keychain output, account name, platform UUID, browser history,
or unsanitized NetLog in the repository. The native Q12 receipt stores only
the five Helium Storage Key lifecycle booleans and raw-file digests; it never
creates an arbitrary credential or stores account/user/secret bytes.

## Implementation Tasks

### Task 1: Define the compact contract and validator tests

**Dependency chain:** Task 1 → Task 2 → Task 3 → Task 4 → Task 5 → Task 6 →
Task 7 → Task 8. Execute sequentially; no parallel implementers.

**Files:**
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/README.md`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/matrix.json`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/validate_u1.py`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/test_validate_u1.py`

- [ ] **Step 1: Write the complete table-driven failing validator suite.**

Build one valid packet fixture from `matrix.json`, then mutate exactly one
required predicate per subtest. The mutation table must cover every predicate
in the Q0–Q12 table below, plus malformed JSON, unknown/extra keys, duplicate or
missing cases, invalid RFC3339 UTC timestamps, Q0 after a later case, stale Q0,
wrong mode/claim, every non-`PASS` verdict, missing/extra raw reference, wrong
path/size/hash, symlink at any path component, path escape, reused resource,
forbidden flag/CDP method, secret/identity field, unclassified network row,
arbitrary signing key, fingerprint/identity/namespace mismatch, invalid
signature, and post-signature receipt mutation.
Each mutation asserts its exact blocker while the validator continues and
returns all independent blockers in sorted order with `verdict:"NO-GO"`.

- [ ] **Step 2: Run the test to confirm the missing module fails.**

Run: `cd apps/dunton/docs/features/helium-upstream-baseline/evidence/u1 && python3 -B -m unittest -v test_validate_u1.py`

Expected: `ModuleNotFoundError: No module named 'validate_u1'`.

- [ ] **Step 3: Implement the fail-closed validator and path-safe streaming digests.**

The validator never stops after the first content error. JSON/path/time parse
failures become blockers and validation continues wherever structurally safe.
Only `PASS`, `FAIL`, and `BLOCKED` are valid case `verdict` values. Implement
SHA-256 with repeated 1 MiB `read()` calls, never `read_bytes()`.

Use schema/path-specific recursive allowlists. `network_destinations[*].host`
is a required valid network field; Q12's literal Keychain account is permitted
only as the fixed schema enum and is not emitted as identity. Reject secret or
identity-shaped keys/values everywhere else, including `password`, `secret`,
`credential_value`, `username`, `hostname`, `machine_id`, and `platform_uuid`.
Do not ban substrings globally.

Define allowlists by full JSON path: packet/case keys from the exact schemas;
raw-reference objects only at `cases.Q*.raw_refs[*]` and the specifically named
receipt/screenshot/status/manifest/command reference fields in
`case_contracts`; network rows only at
`cases.Q1.observations.network_destinations[*]` with exactly `host`,
`classification`, and `rationale`. Unknown keys at any depth are blockers. A value shaped like
a raw reference anywhere else is also a blocker.

`matrix.json` owns `network_classifications` with the exact enum
`controlled-fixture`, `iana-test-site`, `helium-catalogue`, and
`observed-other`, plus deterministic host/rationale rules. Normalize a host to
lowercase without trailing dot; reject scheme, credentials, path, query, or
port. `localhost`, `127.0.0.1`, and `::1` map to `controlled-fixture` with
rationale `loopback U1 fixture`; exact `example.com`/`example.org` map to
`iana-test-site` with rationale `IANA reserved test site`; exact
`services.helium.imput.net` maps to `helium-catalogue` with rationale `inherited
Helium bang catalogue`; any other syntactically valid DNS name or IP maps to
`observed-other` with rationale `observed browser traffic; no U1 approval
claim`. Missing, invalid, or mismatched host/classification/rationale fails Q1.

For every raw reference, require an absolute lexical path, reject a symlink in
the file or any parent, then call `resolve(strict=True)`. Require the resolved
regular file to be under the separately canonicalized external run root, and
require that root to be outside the canonical repository root. Apply the same
rules to receipts, screenshots, manifests, status captures, and command logs.

Implement these closed checks:

1. Load `matrix.json`, require `schema == "dunton-helium-u1-matrix/v1"`, and
   require `run-01.json.matrix_sha256 == sha256(matrix.json)`. Require its
   `required_cases` list equals exactly `Q0` through `Q12` once, and require the
   `cases` object has exactly those keys—no missing, extra, or duplicate IDs.
2. Require every case has `schema:"dunton-helium-u1-case/v1"`, one mode listed
   by `matrix.allowed_modes[case_id]`, one allowed claim listed by
   `matrix.allowed_claims[case_id]`, an RFC3339 UTC `observed_at`, and a verdict
   in `PASS`, `FAIL`, or `BLOCKED`. `GO` derives only from thirteen `PASS`
   verdicts; `FAIL`/`BLOCKED` derives `NO-GO`.
3. Load the canonical U0 record set: `evidence/runs/run-01.json` for the build,
   source-pair commits, application/executable/app-tree/DMG/procedure bindings;
   `evidence/source-inventory.json` for selected tags, commits, trees, the
   packaging-to-core relation, and Chromium version/revision; and
   `evidence/retained-artifacts.json` for the durable candidate root and exact
   artifact paths. Require the Q0 binding's candidate root, core
   tag/commit/tree, packaging tag/commit/tree/core gitlink, Chromium
   version/revision, application/executable/app-tree/DMG hashes, and
   build-procedure hash all agree across those existing records and the bytes
   they bind. No U0 record is rewritten or supplemented. Require Q0
   `observed_at` is no older than 24 hours at derivation and precedes every
   Q1–Q12 `observed_at`.
4. Require each schema-declared raw tuple `(absolute_path, bytes, sha256)` is
   unique, path-safe as above, exists, and rehashes with the streaming helper.
5. Require Q4/Q8/Q11/Q12 compact `receipt_sha256` fields equal their raw receipt
   files and require the exact schemas in Tasks 4 and 6. Semantically verify each
   detached founder signature against the pinned public key, identity, and
   namespace. Reject an arbitrary key, fingerprint mismatch, invalid/tampered
   signature, extra keys,
   duplicate control names, duplicate focus positions, native test flags, or a
   mismatch between receipt and case verdict/claim.

- [ ] **Step 4: Declare the fixed matrix rather than infer it from a run.**

`matrix.json` has exactly `schema`, `required_cases`, `allowed_modes`,
`allowed_claims`, and `case_contracts`. Every run case has exactly `schema`,
`mode`, `claim`, `observed_at`, `verdict`, `observations`, `raw_refs`, and
`cleanup` (native/manual cases use empty nullable resource fields explicitly).
The matrix defines these exact observation keys and semantic `PASS` predicates:

| ID | Required `observations` fields | `PASS` predicate |
| --- | --- | --- |
| Q0 | `selected_pair`, both release URLs/tags/commits/trees, macOS core gitlink, Chromium version/revision, U0 procedure/app/executable/app-tree/DMG hashes, `freshness_checked_at`, pre/post checkout-status refs | newest non-draft/non-prerelease pair equals U0; every identity/hash matches; freshness ≤24h and precedes all cases; both status captures empty. |
| Q1 | app/executable/app-tree/DMG bytes, `launch_to_cdp_ms`, `launch_to_first_https_ms`, settle/sample interval/count, process-tree sample ref, CPU/RSS min/median/max/p95, NetLog ref, `network_destinations[{host,classification,rationale}]` | all four package measurements and both clocks are positive; exactly 30 post-settle samples; summaries recompute; every destination matches the matrix-owned host/classification/rationale rule. |
| Q2 | initial/final active URL, ordered history URLs/current index, initial/peak/final page-target counts, created/closed target IDs, reload/load events, natural-exit and teardown facts | expected URLs/order; counts 1→2→1; stable target/session routing; reload completes; natural exit and no process/listener residue. |
| Q3 | profile A/B canonical paths, A launch-1/write, A launch-2/read, B launch/read, three process IDs, three ports, per-launch fixture-state refs | exactly two profiles; A reused only for launches 1/2; B distinct; three process/port IDs unique; A reads `A`, B reads null; all three teardown facts pass. |
| Q4 | controller/target fixture hashes and IDs, UI-install receipt/signature, persistence row, disable/enable rows, uninstall-confirmation receipt, post-uninstall row, launch/resource/teardown facts | signed target install uses witnessed Load unpacked UI; later launches load controller only; target persists enabled, transitions enabled→disabled→enabled by real user-gesture controller buttons, confirmed uninstall occurs, controller-only relaunch reports absence. |
| Q5 | fixture/download names, fixture/output bytes+hashes, browser completion/presentation facts, deletion and teardown facts | browser download completes/presents exact filename and bytes/hash, then file is removed and teardown passes. |
| Q6 | fixture hash, ffprobe ref, exact video/audio codec rows, play/pause/resume/ended events, decoder-error count, teardown facts | VP9+Opus rows match; ordered events complete; decoder errors zero; teardown passes. |
| Q7 | trusted initial/final URL/title/security state, invalid URL/certificate-error/security state, interstitial screenshot+witness refs, fixture HTTP request count, launch flags, CDP methods, key teardown, teardown facts | trusted `https://example.com/` renders; invalid local TLS remains on native certificate interstitial; certificate error observed; HTTP handler requests exactly 0; no bypass flag/method; key deleted; teardown passes. |
| Q8 | receipt ref, VoiceOver enabled, five exact control rows with name/focus/keyboard operation/result, witness role, detached signature ref | unique increasing focus order and successful named operations for tab strip, omnibox, profile control, extension UI, download UI; signature verifies against the pinned founder key. |
| Q9 | component ID/state, filter text+digest, blocked.js/allowed.js request and execution markers for enabled-1/disabled/enabled-2, visible-toggle receipts, cleanup state | ID is `blockjmkbacgjkknlgpkjjiijinjdanf`; enabled phases block request+execution only for blocked.js while allowed.js runs; disabled phase runs both; visible toggles witnessed; filters removed and original state restored. |
| Q10 | catalogue URL/status/bytes/hash/fetched-at, root count, exact Wikipedia row/index, parser facts, omnibox input, visible suggestion text/URL, Return receipt, initial request URL, final URL, teardown facts | HTTP 200; root is a nonempty array of schema-valid rows; every `ts` is a string array; scanner handles comments/escapes/trailing commas; exactly one valid `w` row/template exists; UI enters `!w cats`, visible Wikipedia suggestion matches, and Return issues the row-derived initial request URL. The final URL may be a legitimate Wikipedia HTTPS redirect. Parsing alone never passes. |
| Q11 | `fresh_account_attestation:true`, run nonce, transfer archive hash, staged absolute app path, pre/post byte+mode+xattr manifests, launch command digest/rc/timestamps, window/title/HTTPS/natural-exit facts, machine receipt/signature refs | fresh-account assertion is true; archive hash matches; fresh account owns extracted exact nonce tree; manifests equal U0; `open -W -n <absolute staged app>` has no flags/profile/CDP and spans witnessed HTTPS navigation/quit; signature verifies and binds the assertion, nonce, manifests, and timestamps. |
| Q12 | `fresh_account_attestation:true`, same archive/staging binding fields, seven command digests+timestamps+return codes, two `open -W` spans, lifecycle booleans, machine receipt/signature refs | fresh-account assertion is true; fixed probes yield exactly 44→0→0→delete rc0→44 around two plain `open -W -n <absolute staged app>` launches with natural exits; no `-g`, `-w`, dump, or add command; manifests remain U0-equal; signature verifies and binding matches. |

`allowed_claims` contains exactly one narrow claim string per Q0–Q12 matching
the table. The validator compares each case `claim` to its case allowlist and
never derives a broader claim from prose.

`allowed_modes` is exact: Q0 is `deterministic`; Q1–Q7, Q9, and Q10 are
`automated-mock-keychain`; Q8 is `manual-accessibility`; Q11 and Q12 are
`fresh-account-native`. Each value is a one-element array.

```json
{
  "Q0": ["u0-artifact-bound-to-newest-stable-pair"],
  "Q1": ["baseline-measurements-complete-and-network-classified"],
  "Q2": ["navigation-history-tabs-and-natural-exit-work"],
  "Q3": ["two-profile-state-persists-without-cross-profile-leak"],
  "Q4": ["ui-installed-extension-lifecycle-persists-and-removes"],
  "Q5": ["controlled-browser-download-completes-and-cleans-up"],
  "Q6": ["controlled-vp9-opus-media-lifecycle-completes"],
  "Q7": ["trusted-https-renders-and-invalid-tls-remains-blocked"],
  "Q8": ["named-browser-controls-are-keyboard-and-voiceover-operable"],
  "Q9": ["pinned-ublock-toggle-enforces-and-restores-local-filters"],
  "Q10": ["native-wikipedia-bang-suggestion-navigates-from-omnibox"],
  "Q11": ["fresh-account-staged-app-launches-and-navigates-ordinarily"],
  "Q12": ["fresh-account-helium-keychain-item-persists-and-is-removed"]
}
```

- [ ] **Step 5: Run unit and mutation validation.**

Run: `cd apps/dunton/docs/features/helium-upstream-baseline/evidence/u1 && python3 -B -m unittest -v test_validate_u1.py`

Expected: all tests `OK`; retain no `__pycache__` because `-B` is required.

### Task 2: Implement Q0, fixture infrastructure, and persistent CDP transport

**Depends on:** Task 1. Execute sequentially; no parallel implementers.

**Files:**
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/run_u1.py`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/fixtures/extension/controller/manifest.json`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/fixtures/extension/controller/controller.html`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/fixtures/extension/controller/controller.js`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/fixtures/extension/target/manifest.json`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/fixtures/extension/target/target.html`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/fixtures/extension/target/target.js`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/fixtures/site/index.html`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/fixtures/site/download.txt`

- [ ] **Step 1: Add failing runner-contract tests for pair freshness and isolation.**

```python
from run_u1 import ensure_unique_case_resources, require_current_pair

def test_unique_case_resources_rejects_reuse() -> None:
    rows = [{"case": "Q1", "profile": "p1", "browser_port": 18001}, {"case": "Q2", "profile": "p1", "browser_port": 18002}]
    try:
        ensure_unique_case_resources(rows)
    except ValueError as error:
        assert str(error) == "Q2 reuses profile p1"
    else:
        raise AssertionError("reused profile was accepted")

def test_current_pair_requires_exact_tags() -> None:
    assert require_current_pair({"helium": "0.15.7", "helium_macos": "0.15.7.1"}, "0.15.7", "0.15.7.1") is None
```

- [ ] **Step 2: Run the tests before implementing the runner helpers.**

Run: `cd apps/dunton/docs/features/helium-upstream-baseline/evidence/u1 && python3 -B -m unittest -v test_validate_u1.py`

Expected: FAIL because `run_u1` does not yet exist.

- [ ] **Step 3: Implement the stdlib-only precheck and per-case resource factory.**

```python
def require_current_pair(latest: dict[str, str], helium_tag: str, macos_tag: str) -> None:
    if latest != {"helium": helium_tag, "helium_macos": macos_tag}:
        raise RuntimeError(f"U0 refresh required: latest pair is {latest}, bound pair is {helium_tag}/{macos_tag}")

def ensure_unique_case_resources(rows: list[dict[str, object]]) -> None:
    seen: dict[str, set[object]] = {"profile": set(), "browser_port": set(), "browser_process": set(), "fixture_port": set(), "fixture_process": set(), "fixture_state": set()}
    for row in rows:
        for key in seen:
            value = row.get(key)
            if value in seen[key]:
                raise ValueError(f"{row['case']} reuses {key} {value}")
            seen[key].add(value)

def fetch_latest_release(repository: str) -> str:
    request = urllib.request.Request(f"https://api.github.com/repos/{repository}/releases", headers={"Accept": "application/vnd.github+json", "User-Agent": "dunton-u1-evidence"})
    with urllib.request.urlopen(request, timeout=30) as response:
        releases = json.load(response)
    for release in releases:
        if not release["draft"] and not release["prerelease"]:
            return str(release["tag_name"])
    raise RuntimeError(f"no stable release for {repository}")
```

For Q2–Q7, Q9, and Q10, allocate a distinct browser process/CDP port/profile,
fixture server process/listener port/state directory, and raw case directory.
Reject reuse before launch. In every `finally`, close Helium naturally when
possible, terminate the complete case process trees if needed, stop the fixture
tree, and prove both ports have no listener. Record all identities and teardown
timestamps; never let one case inherit another case's fixture state.

For Q0, call `fetch_latest_release("imputnet/helium")` and
`fetch_latest_release("imputnet/helium-macos")`, resolve both exact tags with
`git ls-remote`, verify the packaging checkout's `helium-chromium` gitlink,
and rehash the U0 app, executable, app-tree manifest, and DMG before creating
any browser case directory. If either tag changes or any identity mismatches,
write only a compact `NO-GO` Q0 result and stop; do not execute Q1–Q12.

- [ ] **Step 4: Add exact harmless fixture content.**

Controller manifest: MV3, fixed key/ID, `management` only, and
`controller.html` as its action. `controller.html` contains only a status table
and three visible buttons with stable accessible labels `Disable U1 target`,
`Enable U1 target`, and `Uninstall U1 target`. `controller.js` resolves the
pinned target ID, renders only id/enabled/installType, and calls the three
management APIs only inside the corresponding click handlers.

Target manifest: MV3, separate fixed key/ID, `storage` only, and `target.html`
as its action. `target.js` increments a local visible counter and makes no
network request. Hash every file and require the derived IDs before browser
execution.

```html
<!doctype html><meta charset="utf-8"><title>U1 fixture</title><script src="/allowed.js"></script><script src="/blocked.js"></script><a download="u1-download.txt" href="/download.txt">download</a><video id="media" controls muted src="/media.webm"></video>
```

`download.txt` contains exactly `Dunton U1 controlled download\n`; compute its
SHA-256 from bytes on disk. Before Q6, require the installed encoder and create
only the external file with this command:

```bash
test -x /opt/homebrew/bin/ffmpeg
test -x /opt/homebrew/bin/ffprobe
/opt/homebrew/bin/ffmpeg -hide_banner -loglevel error -y \
  -f lavfi -i color=c=black:s=320x240:r=25:d=2 \
  -f lavfi -i sine=frequency=1000:sample_rate=48000:duration=2 \
  -shortest -c:v libvpx-vp9 -pix_fmt yuv420p -c:a libopus \
  "$RAW_ROOT/raw/q06/media.webm"
/opt/homebrew/bin/ffprobe -v error -show_streams -of json "$RAW_ROOT/raw/q06/media.webm" \
  > "$RAW_ROOT/raw/q06/media-streams.json"
```

If either executable is absent or the output is missing, empty, or lacks one
VP9 video and one Opus audio stream, write Q6 `FAIL` with the command exit and
raw digest; do not synthesize media evidence in Git.

- [ ] **Step 5: Implement the shared isolated lifecycle and CDP transport.**

```python
def run_case(case_id: str, app: Path, raw_root: Path, fixture_url: str) -> dict[str, object]:
    case_root = raw_root / "raw" / case_id.lower()
    profile = case_root / "profile"
    profile.mkdir(parents=True, mode=0o700)
    port = reserve_local_port()
    command = [str(app / "Contents/MacOS/Helium"), f"--user-data-dir={profile}", "--use-mock-keychain", "--no-first-run", "--no-default-browser-check", "--remote-debugging-address=127.0.0.1", f"--remote-debugging-port={port}", f"--log-net-log={case_root / 'netlog.json'}", fixture_url]
    process = subprocess.Popen(command, stdout=(case_root / "stdout.log").open("wb"), stderr=(case_root / "stderr.log").open("wb"))
    try:
        wait_for_cdp(port, 20.0)
        observe_case(case_id, port, case_root)
    finally:
        close_browser_or_terminate(process, port)
    return compact_case_result(case_id, case_root, profile, process.pid, port)
```

Implement `observe_case` as these fixed functions and JSON fields; no case
derives a result from log wording.

Build one tested persistent
browser-level WebSocket connection from `/json/version`. Preserve bytes after
the HTTP `\r\n\r\n` boundary as the start of the frame buffer. The transport
must handle partial reads, continuation frames, interleaved ping/pong/close
control frames, fragmented text messages, response IDs interleaved with events,
per-call and overall deadlines, and a maximum message size. Route events by
stable `targetId` and `sessionId` created through
the shared bootstrap/session allowlist `Target.setDiscoverTargets`,
`Target.setAutoAttach`, `Target.getTargets`, `Target.attachToTarget`,
`Target.createTarget`, and `Target.closeTarget`; never rediscover a page for
each call. Unit tests feed buffered handshake bytes, split headers/payloads,
fragmented JSON, interleaved events/responses, control frames, mismatched IDs,
timeouts, and oversize frames. Store request/response/event digests externally.

- [ ] **Step 6: Run Q0, fixture, lifecycle, and CDP transport tests; review the slice.**

Expected: all shared-infrastructure tests pass with no browser launch. Record
exact paths and results before Task 3.

### Task 3: Implement Q1–Q3 measurements and core browsing

**Depends on:** Task 2. Execute sequentially; no parallel implementers.

**Files:**
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/run_u1.py`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/test_validate_u1.py`

- [ ] **Step 1: Add failing Q1–Q3 predicate and mutation tests.**

Cover Q1 summary recomputation/classification, Q2 actual URL/history/target
counts and routed IDs, and Q3 exact two-profile/three-launch isolation.

- [ ] **Step 2: Implement Q1–Q3 against the shared lifecycle.**

Q1 measures app-bundle, executable, app-tree, and DMG bytes; samples the
complete process tree 30 times after the fixed settle interval; retains raw CSV
externally; recomputes CPU/RSS min/median/max/p95; and fails on every
destination that does not match the matrix-owned enum and exact host/rationale
rule.

Q2 records calls to `Page.navigate`,
`Page.getNavigationHistory`, `Page.navigateToHistoryEntry`, `Page.reload`,
`Target.createTarget`, `Target.closeTarget`, and `Browser.close`; it passes
only when initial/final actual URLs, ordered history/current index, target
counts 1→2→1, stable target/session IDs, structured responses, natural exit,
and post-close process/listener scans all succeed.

Q3 uses exactly two profiles. It launches profile A, evaluates
`localStorage.setItem('u1-profile','A')`, naturally closes, relaunches A and
evaluates `localStorage.getItem('u1-profile')`, then launches profile B and
evaluates the same getter. The compact result requires `A`, `null`, the same
canonical A path across its two launches, a distinct B path, and exactly three
unique process IDs and three unique ports. Each launch owns distinct fixture
process/port/state paths, proves process-tree and listener teardown, and Q0
captures both pre-run and post-run checkout status.

- [ ] **Step 3: Run Q1–Q3 plus shared-infrastructure tests and review the slice.**

Expected: all named tests pass. Record exact paths and results before Task 4.

### Task 4: Implement Q4–Q7 extension, download, media, and TLS

**Depends on:** Task 3. Execute sequentially; no parallel implementers.

**Files:**
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/run_u1.py`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/test_validate_u1.py`

- [ ] **Step 1: Add failing Q4–Q7 predicate and mutation tests.**

Cover the entire Q4 UI lifecycle, Q5 presentation/digest/cleanup, Q6 ordered
media/codec facts, and Q7 interstitial/no-bypass/no-handler/key teardown.

- [ ] **Step 2: Implement Q4–Q7 against the shared lifecycle.**

Q4 uses the complete controller and target fixture trees declared above. The
controller is an observer: it never installs or injects the target, rewrites
its files, or changes it outside the three founder-visible button gestures.
Launch controller only. Drive native UI only with `/usr/bin/osascript` and
System Events. Preflight `tell application "System Events" to UI elements
enabled` (currently true), activate Helium, and use bounded ≤20-second polling
for each named element. Use Command-L to visibly open `chrome://extensions`,
select the `Developer mode` checkbox and `Load unpacked` button by Accessibility
role/title, then use Command-Shift-G in the chooser, enter the exact target
path, and select `Open`. Capture `/usr/sbin/screencapture -x` frames before and
after each transition and include selector, keystroke, timestamp, screenshot
ref, and result in the signed native receipt. Never pass the target
to `--load-extension` on this or any later launch. Relaunch controller only and
require `chrome.management.getAll()` to show the installed target enabled.
UI automation then performs real clicks on the controller's three labelled
buttons, whose handlers call
`chrome.management.setEnabled(targetId,false)`,
`chrome.management.setEnabled(targetId,true)`, and
`chrome.management.uninstall(targetId,{showConfirmDialog:true})`. Record each
user gesture and management row. Witness and accept the native uninstall
confirmation; the Q4 native receipt schema is exactly
`dunton-helium-u1-extension-ui/v1` with case, Accessibility authority,
controller/target IDs and fixture hashes, Load-unpacked steps, button labels,
confirmation seen/accepted, timestamps, screenshot refs, and `verdict`. After
uninstall, relaunch controller only and require target absence. Missing UI
authority/receipt yields Q4 `BLOCKED`, never a CDP-synthesized substitute.
Any permission false, missing/ambiguous selector, label mismatch, timeout, or
invalid signature yields fixed blocker `Q4 native UI receipt unavailable`.

Q5 clicks the visible fixture `<a download="u1-download.txt">`; its server
responds with `Content-Disposition: attachment; filename="u1-download.txt"`.
Enable Browser download events and require matching
`Browser.downloadWillBegin` followed by `Browser.downloadProgress` with
`state:"completed"`. Record visible download-shelf/bubble presentation via a
hash-bound native screenshot receipt, then verify exact name/bytes/SHA-256 and remove the
file. Direct navigation or file polling alone cannot pass. Q6 calls `Runtime.evaluate` with
`document.querySelector('#media').play()`, `.pause()`, `.play()`, and waits for
the `ended` event; it records boolean results and `media-streams.json` digest.

Q7 uses `https://example.com/` for the trusted observation; record its title,
URL, launch-to-ready timestamp, and the NetLog destination classification.
For the invalid observation, create one external-only self-signed localhost
certificate with `/usr/bin/openssl req -x509 -newkey rsa:2048 -nodes -days 1
-keyout "$CASE_ROOT/tls.key" -out "$CASE_ROOT/tls.crt" -subj /CN=localhost
-addext subjectAltName=DNS:localhost,IP:127.0.0.1`, wrap a
loopback `http.server.ThreadingHTTPServer` with
`ssl.SSLContext(PROTOCOL_TLS_SERVER)`, and navigate to its HTTPS URL. Never
mutate any trust store. A `finally` block stops the fixture and unlinks the
private key even on failure, recording only its pre-delete digest and
`private_key_absent:true`. Q7 passes only when the trusted URL renders and the
local URL records a certificate-error event/security state, native interstitial
screenshot from `/usr/sbin/screencapture -x`, optional corroborating
`Page.captureScreenshot`, and witness digest, zero fixture HTTP-handler requests, and no
bypass. Its case-method allowlist is `Security.enable`, `Page.enable`,
`Page.navigate`, `Page.captureScreenshot`, `Runtime.evaluate`, and
`Browser.close`, plus the shared Target bootstrap/session methods declared in
Task 2. Reject any other Security method, especially `Security.setIgnoreCertificateErrors`, and reject
`--ignore-certificate-errors` or related launch flags.

- [ ] **Step 3: Run Q4–Q7 plus prior tests and review the slice.**

Expected: all Q4–Q7 and prior tests pass. Record exact paths and results before
Task 5.

### Task 5: Implement Q9–Q10 blocker and native bangs

**Depends on:** Task 4. Execute sequentially; no parallel implementers.

**Files:**
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/run_u1.py`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/test_validate_u1.py`

- [ ] **Step 1: Add failing Q9–Q10 predicate, scanner, and UI tests.**

Cover the Q9 enabled→disabled→enabled request/execution matrix and cleanup,
plus Q10 comments/escapes/trailing commas, catalogue shape/row, and visible
omnibox suggestion/Return predicates.

- [ ] **Step 2: Implement Q9–Q10 against the shared lifecycle.**

Q9 pins uBlock component ID `blockjmkbacgjkknlgpkjjiijinjdanf`, records its
visible component state. Use the same `/usr/bin/osascript` + System Events
preflight, Helium activation, ≤20-second named-element waits, and screenshot
capture as Q4, but emit a hash-bound machine UI receipt. Use Command-L to open
`chrome-extension://blockjmkbacgjkknlgpkjjiijinjdanf/dashboard.html#1p-filters.html`,
press Return, then select the accessible `My filters` editor and labelled
`Apply changes` button. Enter the temporary `blocked.js`/`allowed.js` rules and
press the labelled `Apply changes` control. The exact two lines are
`||127.0.0.1/blocked.js$script` and
`@@||127.0.0.1/allowed.js$script`. The fixture exposes separate
server-request counters and DOM execution markers. Navigate visibly to the
fixture, select the toolbar control whose label contains `uBlock Origin`, then
select its labelled power button. Record enabled-1 → disabled → enabled-2. Reset
server counters before every phase and use cache-busted script URLs containing
the phase nonce: enabled phases have no
blocked.js request or execution and do execute allowed.js; disabled executes
both. Reopen `My filters`, visibly remove the temporary lines, press `Apply
changes`, restore the original power state, and verify cleanup visibly and
through reset counters. Permission/selector/label/timeout/receipt mismatch is
fixed `Q9 native UI receipt unavailable` and Q9 `BLOCKED`.

Q10 fetches
`https://services.helium.imput.net/bangs.json` to `$RAW_ROOT/raw/q10/bangs.json`,
records URL, HTTP status, byte count, SHA-256, and fetched-at UTC, then parses
JSON-with-comments/trailing commas by a character scanner that removes `//` and
`/*...*/` only outside quoted strings and removes a comma only when its next
non-whitespace token is `]` or `}`. Parser tests cover line/block comments,
comment markers inside escaped strings, escaped quotes/backslashes, and trailing
commas. Require a nonempty root array, record its count, and require every row
to be an object with nonempty string `u`, nonempty `ts:list[str]`, and only the
matrix-allowlisted optional scalar/string-array keys. Bind exactly one valid
Wikipedia row whose `ts` contains `w`, whose `u` contains `{searchTerms}`, and
whose parsed HTTPS host is `wikipedia.org` or ends in `.wikipedia.org`; record
its index, full canonical row, and row digest. In the actual
browser, `/usr/bin/osascript` activates Helium, presses Command-L, types `!w
cats`, and polls System Events ≤20 seconds for one visible suggestion whose
accessible title/description identifies Wikipedia and its derived URL. Capture
the suggestion screenshot, then press Return and capture the loaded page. Emit
a hash-bound machine UI receipt containing preflight, activation, selectors,
keystrokes, bounded-wait timestamps, screenshots, and outcomes.
Record the initial request
URL derived from that exact row and the final browser URL. The initial request
must equal the derived URL; the final URL may differ only by a normal HTTPS
redirect whose host is `wikipedia.org` or ends in `.wikipedia.org`. Parsing or CDP navigation
alone cannot pass Q10.
False UI-elements preflight, missing/ambiguous suggestion, label mismatch,
timeout, screenshot failure, or invalid receipt yields fixed blocker
`Q10 native UI receipt unavailable` and Q10 `BLOCKED`.

- [ ] **Step 3: Run deterministic preflight and all automated-slice tests.**

Run: `cd apps/dunton/docs/features/helium-upstream-baseline/evidence/u1 && python3 -B -m unittest -v test_validate_u1.py && python3 -B run_u1.py --help`

Expected: tests `OK`; help lists `--candidate-root`, `--raw-root`,
`--automated-only`, and `--receipt-dir`; it performs no browser launch.

### Task 6: Capture manual and fresh-account lanes without laundering their proof

**Depends on:** Task 5. Execute sequentially; no parallel implementers.

**Files:**
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/run_u1.py`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/validate_u1.py`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/README.md`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/native_capture.sh`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/founder-signing-key.pub`
- Create: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/founder-allowed-signers`

- [ ] **Step 1: Write failing validator mutations for manual/native lane boundaries.**

```python
def test_rejects_missing_native_witness() -> None:
    root = ValidateU1Tests().make_packet()
    packet = json.loads((root / "run-01.json").read_text(encoding="utf-8"))
    packet["cases"]["Q11"]["observations"]["launch_flags"] = ["--remote-debugging-port=9222"]
    write_json(root / "run-01.json", packet)
    assert "Q11 uses forbidden test/debug/profile flags" in validate(root)["blockers"]
```

- [ ] **Step 2: Run the mutation test to confirm it fails before the check exists.**

Run: `cd apps/dunton/docs/features/helium-upstream-baseline/evidence/u1 && python3 -B -m unittest -v test_validate_u1.py`

Expected: FAIL because the validator has not yet rejected native test/debug/profile flags.

- [ ] **Step 3: Add explicit receipt schemas and forbidden-flag validation.**

`validate_u1.py` is the sole receipt validator; `run_u1.py` only ingests four
external JSON files: Q4 UI, Q8 accessibility, Q11 machine, and Q12 machine.
Q8 retains its five-control schema from the matrix table. Q4 uses the native UI
schema in Task 4.

The current account creates and hashes the metadata-preserving transfer archive
defined by the external-root contract. Only the archive is cross-account
readable; the original 0700 app remains inaccessible. `native_capture.sh` is
hash-bound in the packet and run by the fresh account. It verifies the archive
hash, creates `/Users/Shared/Helium-U1/<run-nonce>/`, extracts the archive so
the fresh account owns the preserved-0700 tree, and recomputes the identical
sorted byte+mode+xattr manifest before and after Q11/Q12. It records monotonic
timestamps, command digests/return codes, and cleanup. After the current
account imports/hashes the receipts, it deletes the archive and staging tree
and verifies both absent.

Pin the founder-selected existing agent-backed SSH public key labelled GitHub
from `ssh-add -L`
in `founder-signing-key.pub`, its SHA256 fingerprint in `matrix.json`, and the
same key under fixed identity `dunton-u1-founder` in
`founder-allowed-signers`. If no suitable key exists, the founder creates a
protected key in their password manager/SSH agent and exports only its public
key; no private key file or secret enters Git or evidence. The founder approves
the agent signing prompt. Sign each canonical Q4/Q8/Q11/Q12 receipt with:

```text
ssh-keygen -Y sign -f founder-signing-key.pub -n dunton-helium-u1 <receipt.json>
```

Verify each detached signature semantically with:

```text
ssh-keygen -Y verify -f founder-allowed-signers -I dunton-u1-founder -n dunton-helium-u1 -s <receipt.json.sig> < <receipt.json>
```

The validator also recomputes `ssh-keygen -lf founder-signing-key.pub -E
sha256`, matches the pinned fingerprint and allowed-signers key, and rejects an
arbitrary key, changed identity/namespace, invalid signature, or receipt changed
after signing.

The Q11 machine receipt schema `dunton-helium-u1-native-launch/v2` contains
exactly: schema/case, `fresh_account_attestation:true`, run nonce, archive hash, absolute staged app path,
pre/post byte+mode+xattr manifest hashes, capture-script hash, `open -W -n`
command digest/return code and monotonic start/exit timestamps, witnessed
window/HTTPS/title/quit timestamps, `window_opened`, `natural_exit`, raw refs,
signature ref, and `verdict`. The signed canonical receipt binds the
fresh-account assertion, nonce, archive/script/manifests, and timestamps.

The Q12 machine receipt schema `dunton-helium-u1-keychain/v2` contains the same
`fresh_account_attestation:true` assertion and nonce/path/hash binding, seven ordered command digests/timestamps/return codes,
two launch and natural-exit timestamp pairs, lifecycle booleans, raw refs,
signature ref, and `verdict`. Commands are fixed to:

```text
security find-generic-password -s 'Helium Storage Key' -a Helium  # rc 44
open -W -n /Users/Shared/Helium-U1/<run-nonce>/Helium.app          # wait through witnessed navigation and natural exit
security find-generic-password -s 'Helium Storage Key' -a Helium  # rc 0
open -W -n /Users/Shared/Helium-U1/<run-nonce>/Helium.app          # wait through witnessed navigation and natural exit
security find-generic-password -s 'Helium Storage Key' -a Helium  # rc 0
security delete-generic-password -s 'Helium Storage Key' -a Helium # rc 0
security find-generic-password -s 'Helium Storage Key' -a Helium  # rc 44
```

The lifecycle is exactly 44→0→0→delete rc0→44. Do not accept another
not-found code. Never use `security -g`, `-w`, dump commands, or any add command;
Q12 observes Helium's own controlled item and never creates an arbitrary one.
No command output, secret bytes, username, or raw host ID enters either receipt.
Absent/invalid receipts or signatures produce the exact Q11/Q12 `BLOCKED`
blocker and U1 `NO-GO`; there is no privilege-availability gate.

- [ ] **Step 4: Run unit tests after the lane-boundary implementation.**

Run: `cd apps/dunton/docs/features/helium-upstream-baseline/evidence/u1 && python3 -B -m unittest -v test_validate_u1.py`

Expected: all pass. If the founder has not supplied the fresh account, do not
simulate Q11/Q12; record both as `BLOCKED` and derive `NO-GO`.

### Task 7: Execute the matrix and derive compact artifacts — bounded-closed, inconclusive

**Bounded closure (2026-08-26):** Run14 is immutable failure evidence, not a
completed U1 matrix. Its external roots are
`.../candidate-0.15.7-0.15.7.1-attempt-11/u1/run-14` (65 files, 20,009,524
bytes, sorted file-list SHA-256
`f54571ed3ca4126cc314064daac13f376b85763d870d4a32548b4c547903c5b0`) and
the private sibling `run-14-operator-logs` (6 files, 235 bytes, sorted
file-list SHA-256
`08c2fc37985f67825decc086454683b0b2cc40dc478c1ceaaf8540ce884f78d0`). The
automated interval was `2026-08-26T15:47:00Z`–`2026-08-26T15:48:35Z`, exit
`1`, with exact status `FAIL` / `NO-GO` and sole blocker `automated capture
rejected: Q4 native UI receipt unavailable`; stderr was empty. Q0 was `GO`
for the current U0 pair. Q1–Q3 retained bounded raw evidence and clean teardown
but no case verdicts. Q4 retained 12 CDP lines and five of 20 required
screenshots, but has no install/uninstall receipts or founder-signed `q04`
receipt; that is evidence availability `BLOCKED`, not an observed browser
regression. `q0.json` SHA-256 is
`141f89cb4812df19734bba4f4b81a7c98f241a4f88adda8c7ffa4340c30add28` and
`automated.stdout.json` SHA-256 is
`a40fb7b2c4238649857a7be05e50826af52f3ba6b0d18180e60907840b2047fd`.
Source preflight was empty and permissions/custody were clean. The
fail-stop correctly produced no `run-01.json`, verdict, or receipts and did not
run parser/import/validation/Step 3. No Run15 was selected or run by this
bounded decision.

**Historical, non-runnable record:** The ledger below documents the consumed
Run14 attempt only. It is not an active execution recipe; do not reuse, repair,
validate, or import receipts into Run14, and do not infer a next root.

**Historical external-output outcome (never repository files):** A successful
attempt would create a compact packet, verdict, and private operator captures.
Run14 did not: fail-stop left packet, verdict, and receipt artifacts absent.

- [x] **Step 1: Record the immutable attempt ledger and source preflight.**

Immutable failed attempts:

- `run-01` — pre-Q0 CLI dispatch rejection (`automated capture requires the current-account ceremony`).
- `run-02` — pre-Q0 operator/root-ownership mismatch (passed raw root was precreated, runner correctly rejected it).
- `run-03` — Q0 `GO`, then Q1 aborted before a case verdict on `CDP target mapping mismatch` because valid `Target.targetInfoChanged` attached-state transitions were not routed.
- `run-04` — Q0 `GO` for newest `0.15.7` / `0.15.7.1`, then Q1 aborted before a case verdict on `target metadata identity mismatch` when Chromium refined an attached target from unclassified `other` to `background_page` during `Browser.close`; cleanup and source-pristine checks passed.
- `run-05` — root ended `u1/run-05`; private operator logs ended
  `u1/run-05-operator-logs`; automated timing was `2026-08-26T02:51:50Z`–`2026-08-26T02:52:31Z`.
  Baseline was Helium `0.15.7` / helium-macos `0.15.7.1`; both source pre-status
  captures were empty. Q0 `GO`; Q1 had no verdict; exit was `1`; schema was
  `dunton-helium-u1-automated-result/v1`; `automated_lane` was `FAIL`; verdict
  was `NO-GO`; the exact first blocker was `automated capture rejected: Q1 netlog object`.
  The artifact is preserved. The valid Chromium 151 NetLog had 629 event registry
  entries, `start_time`, signed source IDs, long bytes, and event-specific diagnostic
  fields; the independently approved repair uses strict registry/event-aware parsing.
  U1 passed 229/229 and U0 passed 68/68; the preserved Run 05 replay yields exactly
  nine destinations.
- `run-06` — root ended `u1/run-06`; private operator logs ended
  `u1/run-06-operator-logs`; automated timing was `2026-08-26T03:38:01Z`–`2026-08-26T03:38:46Z`.
  Baseline was Helium `0.15.7` / helium-macos `0.15.7.1`, with commits
  `971d...` / `88cf...`; both source captures and current status captures were
  empty. Exit was `1`; schema was `dunton-helium-u1-automated-result/v1`;
  `automated_lane` was `FAIL`; verdict was `NO-GO`; the exact blocker was
  `automated capture rejected: CDP command failed: {'code': -32000, 'message': 'Not attached to an active page'}`.
  Q0 was `GO`; Q1 had raw evidence only and no verdict; Q2 was partial and had
  no verdict; Q6 had preparation only; remaining cases were not reached. The
  transcript SHA-256 was `29355e3603cb970788c92a9d8cc19ca51f0a9e3c038f432f30d5710b157ca707`.
  Cleanup completed and evidence is preserved. Root cause/fix: stale same-session
  load was accepted before matching loader commit; strict command-sequence-floor
  + frame/loader/URL lifecycle state machine, target invalidation, flattened
  autoattach, and derivation parity added. Two independent reviews approved;
  U1 234/234, U0 68/68; Run06 unchanged/rejected.
- `run-07` — root ended `u1/run-07`; private operator logs ended
  `u1/run-07-operator-logs`; automated timing was
  `2026-08-26T09:12:40Z`–`2026-08-26T09:13:25Z`. Baseline was Helium
  `0.15.7` / helium-macos `0.15.7.1`, with commits
  `971d367d47ef82b3b6e3a4454aaf67e82c3e5f03` /
  `88cfff0878eaf8891dd1c64f3c0db48778f7a25e`; both source pre-status and
  current status captures were empty. Exit was `1`; schema was
  `dunton-helium-u1-automated-result/v1`; `automated_lane` was `FAIL`; verdict
  was `NO-GO`; stdout was a strict single JSON and stderr was empty; the exact
  first blocker was `automated capture rejected: Q2 navigation history is invalid`.
  Q0 was `GO`; Q1 had raw evidence only and no verdict; Q2 was partial and had
  no verdict; Q6 had preparation only; remaining cases were not reached; no
  `run-01.json` was produced. The transcript SHA-256 was
  `5b0b033fb740a18cd125500f02a0f47fbd66434b805322f51bb33db887db18ca` across
  49 rows. Cleanup completed and evidence is preserved. Root cause/fix: the
  positional controlled fixture is a legitimate history entry, so the actual
  exact history is `[fixture, example.com, example.org]` at index 2; the
  harness incorrectly required two entries. The corrected truthful three-entry
  fixture-port-bound history uses stable distinct IDs and external-only
  traversal, settled diagnostic parity, and per-transition target metadata URL
  binding. Independent runtime+derive review approved; U1 235/235, U0 68/68;
  Run07 unchanged/rejected.
- `run-08` — root ended `u1/run-08`; private operator logs ended
  `u1/run-08-operator-logs`; automated timing was
  `2026-08-26T10:24:41Z`–`2026-08-26T10:25:38Z`. Baseline was the canonical
  Helium `0.15.7` / helium-macos `0.15.7.1` pair at commits
  `971d367d47ef82b3b6e3a4454aaf67e82c3e5f03` /
  `88cfff0878eaf8891dd1c64f3c0db48778f7a25e`, with its canonical hashes;
  source pre-status and current-status captures were empty. Exit was `1`;
  schema was `dunton-helium-u1-automated-result/v1`; `automated_lane` was
  `FAIL`; verdict was `NO-GO`; stdout was strict one JSON and stderr was empty;
  the exact blocker was `automated capture rejected: timed out`. Q0 was `GO`;
  Q1 had raw evidence only and no final verdict; Q2 was partial; Q6 had raw
  result `PASS` preparation but no final packet or verdict; all other cases
  were not inferred. The Q2 transcript SHA-256 was
  `1d252b58e6e1aafd36c80f735ff0897749d7d7a22f0a5a2b26cf31545768ab49` across
  77 rows. Cleanup completed and evidence is preserved. Root cause/fix: Back
  committed as `Page.frameNavigated` `BackForwardCacheRestore` without `load`,
  and `Target.targetInfoChanged` is not a guaranteed per-transition receipt.
  The independently approved repair adds history-only BFCache settlement,
  ordinary `Navigation` load proof, post-transition `Target.getTargets` live
  registry reconciliation, phase-aware metadata audit, per-loader BFCache
  timestamp high-water, and permanent negatives. U1 243/243 and U0 68/68;
  Run08 is unchanged/rejected, and replay reaches BFCache then misses snapshot
  continuation.
- `run-09` — root ended `u1/run-09`; private operator logs ended
  `u1/run-09-operator-logs`; automated timing was
  `2026-08-26T11:58:32Z`–`2026-08-26T11:59:16Z`. Baseline was the canonical
  Helium `0.15.7` / helium-macos `0.15.7.1` pair at commits
  `971d367d47ef82b3b6e3a4454aaf67e82c3e5f03` /
  `88cfff0878eaf8891dd1c64f3c0db48778f7a25e`; all source pre-status and
  current status captures were empty. Cleanup passed and evidence is preserved
  immutable. Exit was `1`; schema was `dunton-helium-u1-automated-result/v1`;
  `automated_lane` was `FAIL`; verdict was `NO-GO`; stdout was strict one JSON
  and stderr was empty; the exact blocker was
  `automated capture rejected: target/session mapping mismatch`. Q0 was `GO`;
  Q1 had raw evidence only and no final verdict; Q2 was partial; Q6 had
  preparation only; remaining cases were not reached; no `run-01.json` was
  produced. The Q2 transcript SHA-256 was
  `73c535f4c8df02ad10df0ad6ce62a4c276a23420a6ea5d744a302578becd2016` across
  114 rows. Root cause/fix: valid secondary close order is
  `Inspector.detached` -> `Target.targetInfoChanged(attached:false)` -> matching
  `Target.detachedFromTarget`; metadata/session lifecycle were conflated. The
  approved repair retains exact binding for detach correlation while blocking
  commands, clears it only on exact detach/destruction, mirrors offline
  derivation, and validates the incidental Inspector event only within close
  collection. Independent spec and quality review approved; final U1 245/245;
  U0 68/68.

- `run-10` — root ended `u1/run-10`; private operator logs ended
  `u1/run-10-operator-logs`; automated timing was
  `2026-08-26T12:32:51Z`–`2026-08-26T12:33:37Z`. Baseline was the canonical
  Helium `0.15.7` / helium-macos `0.15.7.1` pair at commits
  `971d367d47ef82b3b6e3a4454aaf67e82c3e5f03` /
  `88cfff0878eaf8891dd1c64f3c0db48778f7a25e`; source pre-status and current
  status captures were empty, cleanup passed, and the attempt is immutable.
  Exit was `1`; schema was `dunton-helium-u1-automated-result/v1`;
  `automated_lane` was `FAIL`; verdict was `NO-GO`; stdout was strict one JSON
  and stderr was empty; the exact blocker was
  `automated capture rejected: Q2 target snapshot page event`. Q0 was `GO`;
  Q1 had raw evidence only and no final verdict; Q2 was partial and had no
  final verdict; Q6 had prepared raw result `PASS`; remaining cases were not
  inferred; no final automated `run-01.json` was produced. The Q2 transcript
  SHA-256 was
  `f4a083f674bc6f343ad49d73d48e2f67c87662879f77333672df7e602dd57a32`
  across 121 rows. Root cause/fix: valid primary-session/current-frame
  `Page.frameStoppedLoading` interleaved with mandatory `Target.getTargets`,
  plus valid current-loader paint lifecycle diagnostics before the
  `Browser.close` response; offline derive treated command response positions
  as event fences. The approved repair partitions before/after response,
  validates only exact non-authoritative settled tails, keeps the snapshot
  response sole authority, requires current committed loader/monotonic
  timestamps, and rejects all post-close-response traffic and malformed
  history/reload commits with controlled `ValueError`. The exact immutable
  Run10 replay derives final example.org, three-entry history/index2, counts
  1/2/1; spec+quality reviews approved; final U1 246/246 and U0 68/68.

- `run-11` — root ended `u1/run-11`; private operator logs ended
  `u1/run-11-operator-logs`; automated timing was
  `2026-08-26T13:17:24Z`–`2026-08-26T13:18:09Z`; Python was `3.13.15`.
  Baseline was the canonical Helium `0.15.7` / helium-macos `0.15.7.1` pair
  at commits `971d367d47ef82b3b6e3a4454aaf67e82c3e5f03` /
  `88cfff0878eaf8891dd1c64f3c0db48778f7a25e`; source pre-status and current
  status captures were empty, cleanup passed with no residue, and the attempt
  is immutable. Exit was `1`; schema was `dunton-helium-u1-automated-result/v1`;
  `automated_lane` was `FAIL`; verdict was `NO-GO`; stdout was strict one JSON
  and stderr was empty; the exact blocker was
  `automated capture rejected: Q3 Runtime.evaluate response is invalid`. Q0
  was `GO`; Q1 had raw evidence only; Q2 was partial; Q3 stopped at A1; Q6
  had preparation only; no `run-01.json` was produced. The Q2 transcript
  SHA-256 was `6db1779da412126d87f5a1e9101dbef3bfa50b63b547e770d87d400a6dbb9794`
  across 120 rows. The Q3 A1 transcript SHA-256 was
  `8d1dff39389f99344631342a745ec75b73057807289b5ad3bc6385f8e1f7e502` across
  15 rows. Root cause/fix: storage was evaluated before proving a committed
  loaded origin; the live/derive null contract contradicted; and selected
  transcript authority was arbitrary. The final approved repair uses an
  identical stable IANA origin, launch-bound A/A/null expectations, pinned
  autoattach, `Page.navigate` correlated commit/load, mandatory full
  hash-bound ordered transcripts with bounded real diagnostics, a shared exact
  decoder, and independent PID/PGID domains. Independent spec+quality reviews
  approved; disposable real A/A/null preflight passed; authoritative U1
  254/254 (372.676s; log SHA
  `e16ed627fc60a76e92b6492623b8ab630193affc99385197b82451cbd01806ae`) and U0
  68/68 (15.715s; log SHA
  `75fb67ee32e9a04ca94200be29dc8ca022d96a2f4f3023109c81a9e85c389e25`).

- `run-12` — root ended at `.../candidate-0.15.7-0.15.7.1-attempt-11/u1/run-12`;
  private operator logs ended at the sibling
  `.../candidate-0.15.7-0.15.7.1-attempt-11/u1/run-12-operator-logs`.
  The root and log root were mode `0700`; operator logs were mode `0600`.
  The absolute interpreter was `/opt/homebrew/bin/python3.13` (Python
  `3.13.15`); automated timing was `2026-08-26T14:25:00Z`–
  `2026-08-26T14:25:43Z`; exit was `1`. Strict status was
  `{schema:dunton-helium-u1-automated-result/v1, automated_lane:FAIL, verdict:NO-GO, blockers:[automated capture rejected: Q2 unexpected close event]}`;
  stderr was empty. Q0 was `GO`; Q1 was complete and cleaned, with 32 CDP
  rows (SHA-256
  `d8246fa53ca1a5b1d98ecf579ff4be328842f63f7dc9266beff4162d8533f4ee`);
  Q2 stopped after 120 rows (SHA-256
  `6bdc172a8504c59648bfdadb85cbde58d48c4c3481050efb4eb40db7cec842c9`);
  Q6 preparation was `PASS`. No `run-01.json` or verdict was produced;
  cleanup was clean, and the Q1/Q2 case directories were empty. No later
  parser, validation, native, or import steps ran. Root cause/fix: real
  Chromium emitted bounded current-primary reload paint diagnostics during
  `Target.closeTarget`, plus the pinned secondary close lifecycle/title
  maturation. Authoritative derive now validates partitioned pre-response
  diagnostics, constrained one-shot `""→"about:blank"` maturation, and exact
  post-response Inspector/`attached:false`/detach/destroy; spec `PASS`, quality
  `APPROVED`. U1 was 255/255 and U0 was 68/68 from authoritative logs under
  `/tmp/dunton-u1-authoritative.Vnsggu`; hashes were U1
  `27831f1a9959480c48bd601ddf069342f4826d1ea007f32b4db0769cf778c7e5`, U0
  tests `72eeb446e1855527774855cfb14d07b7fcb3b05c5cc94bb4fad0c3e44f21f799`,
  and U0 check
  `3efbd9107415b3986f9f6d287a17f387b8878228de7c83b2515536b67a8c17cc`.
  Run12 is immutable failed evidence.

- `run-13` — root ended at `.../candidate-0.15.7-0.15.7.1-attempt-11/u1/run-13`;
  private operator logs ended at the sibling
  `.../candidate-0.15.7-0.15.7.1-attempt-11/u1/run-13-operator-logs`.
  The run and log roots were preserved at mode `0700`; raw files and operator
  captures were preserved at mode `0600`. The absolute interpreter was
  `/opt/homebrew/bin/python3.13` (Python `3.13.15`); automated timing was
  `2026-08-26T15:18:16Z`–`2026-08-26T15:18:22Z`; exit was `1`. Strict status was
  `{schema:dunton-helium-u1-automated-result/v1, automated_lane:FAIL, verdict:NO-GO, blockers:[automated capture rejected: CDP target mapping mismatch]}`;
  stderr was empty. Q0 was `GO`: Helium `0.15.7` / helium-macos `0.15.7.1`,
  core gitlink/commit `971d367d47ef82b3b6e3a4454aaf67e82c3e5f03`, packaging
  commit `88cfff0878eaf8891dd1c64f3c0db48778f7a25e`, executable/app SHA-256
  `0585db142494b72d052d223095a58be90268b0c51322e04e650ded45f6d9108e`,
  DMG SHA-256
  `42beb559aadd058e3f27941ba65a39c1bb072bff40ceb69d641800eeab9729ea`,
  app-tree rows `329`, app-tree SHA-256
  `3ed834488fbce9597c74281299de0de24b1b42bddf84c63ca2c16e93a071be3c`.
  Source preflight captures were empty; browser PID `33355` was absent and
  port `49815` had no listener after cleanup. Q1 began and produced raw
  evidence only: its CDP transcript had exactly `13` rows with SHA-256
  `13cb1e7774edc0bcac404ab7857f547a0a0f60d1dd2543f04040ef2e1f57c93c`;
  no structured Q1 result was produced. Q2 onward were not run; the parser,
  validator, receipt import, native lanes, and Step 3 did not run. The exact
  failure was an in-flight `Target.targetInfoChanged` title `example.com`
  followed by the `Target.getTargets` snapshot title `Example Domain` for the
  same target identity/session. Bootstrap whole-object equality falsely rejected
  valid mutable metadata. The approved fix uses exact target-set equality,
  strict immutable identity equality, attached/session bijection, unique
  nonempty sessions, and atomic snapshot adoption. Spec review was `PASS` and
  quality review was `APPROVED`. Final verification was U1 `257/257`
  (`409.345s`, log root `/tmp/dunton-u1-final-verify.LO6gBH`) and U0 `68/68`
  (`16.318s`); U0 check was `GO`. Hashes were U1
  `32bb8783ffa6dc7778b038f78d6572a61ad8f24b4cb053e0d0571fec5b11748e`, U0
  tests `bce21f76290a1018d9a7bbf58d46c41d207f90f8582547b5a1788ca384aa8627`,
  and U0 check
  `3efbd9107415b3986f9f6d287a17f387b8878228de7c83b2515536b67a8c17cc`.
  Run13 is immutable failed evidence.

The `run-03` cleanup and source-pristine checks also passed. Runs `run-01`
through `run-14` are immutable and nonreusable: do not delete, repair, validate,
or import receipts into any failed root.

**Run14 bounded record:** Source-preflight and root-ownership facts follow.

Run14's private preflight captures are empty; its evidence and private-log roots
are mode `0700`. The consumed root and its sibling operator-log root are
immutable pointers recorded in the bounded ledger above, not inputs to another
procedure.

- [x] **Step 2: Record the automated fail-stop.**

Run14 reconfirmed Q0 `GO`, retained Q1–Q3 raw evidence with clean teardown,
and stopped at Q4 evidence availability. Its only automated result is the
preserved `FAIL` / `NO-GO` status and exact Q4 native-UI-receipt blocker;
Q8/Q11/Q12, receipt import, parser, validator, and later steps did not run.

- [x] **Step 3: Record that founder receipt work was not started.**

No Q4 install/uninstall or founder-signed receipt exists, and no Q8/Q11/Q12
founder ceremony was started. The bounded closure does not select a new attempt
or authorize any follow-on execution.

- [x] **Step 4: Record that no compact verdict was derived.**

No `run-01.json`, `verdict.json`, or receipt directory exists for Run14. The
full-U1 validator was deliberately not invoked after fail-stop. The retained
contract remains fail-closed: a complete U1 result would require every Q0–Q12
`PASS`, but no such result is claimed here.

**Archived procedure summary:** Before the fail-stop, the runner alone created
Run14 and its private sibling log root, captured clean source status, rechecked
Q0, and retained raw evidence. After its nonzero exit, the root was preserved
without repair, validation, import, receipt capture, or reuse. There is no
active root. No next unused root is selected by this plan; Run15 is neither
authorized nor implied. Any future U1 attempt requires an explicit
founder decision, a newly amended plan, and an explicitly allocated new
immutable root.
blocked, failed, malformed, stale, secret-bearing, reused, or overclaimed case
produces `NO-GO`/exit `1` and a sorted exhaustive blocker list.

### Task 8: Validate adversarially, update docs, and record the bounded closure

**Status:** bounded closure documentation complete. The authoritative local
tests remain U1 `257/257` and U0 `68/68`; they verify the contract and U0
evidence, not a full U1 case verdict. No full-U1 validator result was derived.

**Files:**
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/evidence/u1/test_validate_u1.py`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/.work/acceptance.md`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/.work/STATE.md`
- Modify: `apps/dunton/docs/features/helium-upstream-baseline/.work/worklog.md`

- [ ] **Step 1: Complete the table-driven mutation suite.**

Use the Step 1 mutation table as the canonical list. Assert at least one
independent mutation for every field-level `PASS` predicate in Q0–Q12. Add
combined mutations proving malformed JSON/path/time errors do not suppress
other discoverable blockers and `NO-GO` contains the exhaustive sorted set.
Include positive controls showing a valid `network_destinations[*].host` is
accepted while a host-shaped field at any non-allowlisted schema path and every
secret/identity threat is rejected.

- [ ] **Step 2: Run the full local evidence test suite and existing U0 validator.**

Run: `cd apps/dunton/docs/features/helium-upstream-baseline/evidence/u1 && python3 -B -m unittest -v test_validate_u1.py && cd .. && python3 -B validate_evidence.py --check`

Expected: all U1 unit and mutation tests `OK`; U0 validator remains green and
its tracked artifacts are unchanged.

- [x] **Step 3: Update acceptance and harness records for the bounded outcome.**

Write the exact Q0–Q12 verdict, raw-root manifest digest, proof
limitations, and whether Q11/Q12 are founder-account blocked into
`.work/acceptance.md`. Preserve every existing `STATE.md` body section; update
only the harness-owned current result, artifact list, next action, phase, next,
status, and updated timestamp through the harness state contract. Append one
timestamped `L3.execute → L3.verify` worklog entry naming the plan, verdict,
tests, and Q11/Q12 founder-account condition.

- [x] **Step 4: Record bounded L3.verify closure (no L3.commit handoff).**

Report only the bounded closure: exact repository paths, immutable Run14 roots
and their digests, command/test results, and the evidence-availability blocker.
Do not infer a Q0–Q12 table or a full-U1 `GO`/`NO-GO` verdict from this
fail-stop. Do not stage or commit.

## Failure modes

| Condition | Required compact result | Prohibited response |
| --- | --- | --- |
| GitHub latest stable tags differ from `0.15.7` / `0.15.7.1`, tag resolution fails, packaging gitlink differs, or U0 artifact hash differs | Q0 `FAIL`, `U0 refresh required` blocker, no later case starts | Reusing older metadata, changing source, or merging pairs. |
| Existing checkout status is non-empty | Q0 `FAIL` with status-file digest | `git reset`, checkout cleanup, or source patching. |
| A process, port, profile, fixture directory, or raw file is reused | affected case `FAIL` and both identities | Continuing the case or accepting shared evidence. |
| `/opt/homebrew/bin/ffmpeg` or `ffprobe` fails, or media codec check fails | Q6 `FAIL` with command/output digests | Adding generated media to Git or claiming codec coverage. |
| `example.com` does not render, local invalid TLS is bypassed, or a NetLog host/classification/rationale violates the matrix rule | Q7/Q1 `FAIL` with a classified failure record | Trust-store mutation, `--ignore-certificate-errors`, `Security.setIgnoreCertificateErrors`, or silently omitted traffic. |
| Controller cannot observe target lifecycle or macOS Accessibility authority is unavailable for uninstall confirmation | Q4 `BLOCKED` with its fixed blocker | Skipping confirmation, reclassifying manual evidence, or downgrading the requirement. |
| `bangs.json` is not HTTP 200, is malformed after safe normalization, is not a nonempty schema-valid array, lacks exactly one valid Wikipedia `w` row, or visible `!w cats` suggestion/Return does not issue the row-derived initial URL | Q10 `FAIL` with source, count, row, UI, initial URL, redirect chain, and final URL facts | Parsing-only PASS, pinning a catalogue count, selecting a different bang, inventing a template, or endpoint remediation in U1. |
| Q4/Q8/Q11/Q12 receipt signature is invalid, Q11/Q12 receipt is absent or not bound to archive/script/manifest/nonce/timestamps, or transfer/staging cleanup is incomplete | respective `BLOCKED`/`FAIL`, U1 `NO-GO` | Accepting a digest-only attestation, arbitrary key, current-account extraction, app-name resolution, mock lane, CDP, or injected profile. |
| Validator finds a malformed path/digest, secret field, stale freshness, missing cleanup, or an unresolved blocker | deterministic `NO-GO` with sorted blockers | Editing generated verdicts by hand or claiming partial `GO`. |

## Deterministic verification checklist

- `python3 -B -m unittest -v test_validate_u1.py` passes, including all
  malformed/missing/swapped/reused/overclaimed/secret/network/signature mutations.
- `python3 -B "$U1_DIR/validate_u1.py" "$RUN_ROOT"` has the same exit code and
  byte-identical stdout across two consecutive derives over unchanged inputs;
  `GO` is exit `0` and `NO-GO` is exit `1`.
- `python3 -B ../validate_evidence.py --check` passes without modifying U0.
- Every compact raw reference resolves outside the repository and matches bytes
  and SHA-256; no raw file is staged.
- Pre/post exact checkout `git status --short` captures remain empty; source,
  app, DMG, and signing state are untouched.
- Q4/Q8/Q11/Q12 cannot pass without receipts whose detached signatures verify
  against the pinned founder key; Q11/Q12 also require founder-created
  fresh-account capture and confirmed archive/staging deletion.
