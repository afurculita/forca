# Helium U1 quality evidence contract

This directory defines the compact Q0–Q12 matrix contract and its fail-closed
validator. Task 1 creates only the contract and validator: it makes no browser
quality claim, and no U1 run is accepted until all thirteen cases contain valid,
semantically proven `PASS` evidence.

## Run14 bounded closure (2026-08-26)

Run14 is immutable, inconclusive evidence, not a U1 result. Its external root
is `.../candidate-0.15.7-0.15.7.1-attempt-11/u1/run-14` (65 files, 20,009,524
bytes, sorted file-list SHA-256
`f54571ed3ca4126cc314064daac13f376b85763d870d4a32548b4c547903c5b0`); its
private log sibling is `run-14-operator-logs` (6 files, 235 bytes, sorted
file-list SHA-256
`08c2fc37985f67825decc086454683b0b2cc40dc478c1ceaaf8540ce884f78d0`). From
`2026-08-26T15:47:00Z` to `2026-08-26T15:48:35Z`, the automated lane exited
`1` with `FAIL` / `NO-GO`, exact blocker `automated capture rejected: Q4 native
UI receipt unavailable`, and empty stderr. Q0 reconfirmed `GO` for Helium
`0.15.7` / helium-macos `0.15.7.1`; the authoritative unchanged-baseline U0
conclusion remains unchanged.

Q1–Q3 raw evidence and clean teardown are retained, but no case verdicts were
derived. Q4 retained 12 CDP lines and five of 20 required screenshots, but lacks
the other 15 screenshots, install/uninstall receipts, and the founder-signed
`q04` receipt. This is evidence availability `BLOCKED`, not an observed browser
regression. Source preflight/status captures were empty and custody permissions
were clean. The fail-stop did not run parser/import/validation/Step 3 and left
no `run-01.json`, verdict, or receipts; no Run15 was selected or run.

Therefore U1 remains optional and inconclusive: it does not claim Q0–Q12
passed and does not satisfy a browser-quality or release gate. U0 remains the
authoritative unchanged-baseline `GO` and is sufficient only to begin Dunton
Browser Foundation implementation. A full U1 may be resumed only if the founder
chooses it; U1–U3 still must pass before the foundation milestone is complete,
public beta/release, or downstream product acceptance.

Large evidence files must live under one canonical external run root outside the
repository. Each reference records an absolute path, byte count, and SHA-256.
The validator rejects missing files, path escapes, symlinked path components,
reused tuples/resources, digest drift, and paths outside the matrix-declared
`raw/q00`–`raw/q12` and `receipts` locations.

Q1 authority is `raw/q01/measurements.json`,
`raw/q01/process-samples.csv`, and `raw/q01/netlog.json`. Q1 durations are
monotonic elapsed readings; RFC3339 wall timestamps bind chronology only.
Authentic Chromium NetLog event and source times are canonical signed-int64
decimal strings. Q1 resolves event, source, and phase IDs through the bounded
NetLog constants registries, then derives destinations only from the
authoritative URL-request, TCP-connect, and UDP-connect/send event-and-phase
fields. Selected URL-request and TCP/UDP-connect authority events require their
params object and `url`/`address`; UDP send may omit its address. Generic
diagnostic `url`, `host`, `hostname`, and `address` keys never become destination
authority. Q2 authority
is the private mode-0600 immutable `raw/q02/cdp-transcript.jsonl`. Every raw
request, response, and event retains its original consecutive index;
`raw/q02/result.json` binds its path, SHA-256, row count, index range, and
lifecycle. No normalized observation or selected/re-written transcript can
replace it. Every direct navigation, history traversal, and reload requires a
correlated primary-frame commit followed immediately by an exact live-target
snapshot before the next history or page command. A `Navigation` commit also
requires exactly one later correlated lifecycle `load`; a
`BackForwardCacheRestore` commit settles without `load` and is valid only for
history traversal. Back, forward, and reload then require a fresh exact
`Page.getNavigationHistory` index/URL state. The initial snapshot
binds the sole controlled `http://127.0.0.1:<fixture_port>/` entry and target;
the resulting fixture, `example.com`, and `example.org` entries have three
distinct IDs stable across every snapshot. Only the two external IDs are used
for back/forward. `Page.enable` is followed by
`Page.setLifecycleEventsEnabled`. A receive-sequence checkpoint immediately
before every transition command excludes already queued events while retaining
events received after the request and before its response. Direct navigation
binds the exact returned main-frame ID, loader ID, and URL, while history and
reload must commit a loader distinct from the prior committed loader. Each
transition has exactly one `Page.frameNavigated` commit with exact type, frame,
fresh loader, and URL. `Page.frameStartedNavigating` and
`Page.frameStartedLoading` are validated when present but are not settlement
proof. `Target.targetInfoChanged` may occur zero, one, or multiple times on
either side of the commit. Exact prior-state repeats are idempotent only through
the commit sequence; every later primary update must carry the committed URL.
Contradictory, malformed, unknown, detached, destroyed, or identity-changing updates fail.
The mandatory post-transition `Target.getTargets {}` snapshot is metadata
authority: its unique live set must exactly match the canonical registry and
session bijection, with the original attached primary page URL equal to the
committed frame URL. No target or session is reacquired.
Asynchronous bounded settled diagnostics may interleave in that snapshot
exchange, but its response alone remains snapshot authority: diagnostics never
replace commit, correlated load, BFCache, or snapshot proof. They are limited to
the exact primary-session/current-frame `Page.frameStoppedLoading`, monotonic
`Page.domContentEventFired`/`Page.loadEventFired`, and exact primary-frame,
current-committed-loader paint lifecycle names
`firstMeaningfulPaintCandidate`, `firstContentfulPaint`, and `firstPaint` with
finite non-regressing timestamps. Target events retain their registry and URL
checks, including the bounded `{current, expected}` primary URL set.
Uncorrelated `Page.loadEventFired` and precommit lifecycle events remain
diagnostic.
The bounded Q2 state machine consumes ordinary interleaved Chromium
`Page.frameStartedNavigating`, `Page.frameStartedLoading`, `Page.frameNavigated`,
`Page.domContentEventFired`, `Page.loadEventFired`,
`Page.lifecycleEvent`, `Page.frameStoppedLoading`, and target lifecycle events,
including events arriving before their command response. Their session, target,
frame, loader, URL, and monotonic CDP timestamp identities remain stable where
present. Lifecycle timestamps retain a separate high-water mark per loader. A
BFCache restore may replay older timestamps only for its restored committed
loader and never lowers that loader's high-water mark; departing and unrelated
loaders remain monotonic, while no-loader diagnostics retain global ordering.
One canonical per-target registry retains bootstrap background pages
but selects exactly one attached primary page, then spans creation, automatic
flattened secondary attachment, updates, detachment, destruction, and browser
close. Q2 never sends a fallback `Target.attachToTarget` for the created page.
`Target.targetInfoChanged` requires a stable type, literal attached boolean,
and lifecycle-compatible URL. Exact idempotent repeats for page and non-page
targets are retained no-ops; contradictions and reassignments fail. Unknown
events, duplicate transition proof events, any extra request/response, and more
than 512 rows fail closed. During controlled secondary-target close or
`Browser.close`, zero or bounded non-authoritative primary diagnostics may
arrive: at most one exact current-frame `Page.frameStoppedLoading`,
`Page.domContentEventFired`, and `Page.loadEventFired`, plus an ordered subset
of exact current-frame/current-loader paint names
`firstMeaningfulPaintCandidate`, `firstContentfulPaint`, `firstPaint`; all
timestamps are finite and non-regressing. They never establish navigation
authority. Secondary-target close may interleave them with its correlated
teardown: attached-true metadata is otherwise exact baseline-idempotent, with
at most one pre-response `Target.closeTarget` title maturation from `""` to `"about:blank"` (all other
fields, including optional-field presence, remain exact); post-response, exact secondary-session
`Inspector.detached` (`Render process gone.`), attached-false metadata,
session-bound detach, and target destroy. Attached-false metadata must equal
the current (possibly matured) record except for `attached`. `Browser.close` admits no `Inspector` or
`Target` event. The response and the current snapshot remain authority, and
every event after the `Browser.close` response fails closed. A detached, destroyed, reassigned, or
`attached:false` primary fails immediately and is never reacquired or retried.

Q3 authority is the three ordered launch receipts `raw/q03/state-0.json`,
`raw/q03/state-1.json`, and `raw/q03/state-2.json`, followed by the resource-bound
final receipt `raw/q03/teardown.json`. The runner and validator
derive their compact Q1–Q3 observations from these raw records; observation
claims are never authority. Before each Q3 storage evaluation, the sole page
must navigate, commit, and complete on the stable IANA `https://example.com/` origin; each
receipt binds exception-free exact RemoteObject results: `A` is a string and
the isolated B read is an object/null with `value: null`. Each launch also
binds its complete ordered CDP transcript by path, digest, count, and indices:
`raw/q03/launch-a1/cdp.jsonl`, `raw/q03/launch-a2/cdp.jsonl`, and
`raw/q03/launch-b1/cdp.jsonl`.

Q4 authority is the founder-signed `dunton-helium-u1-extension-ui/v1`
receipt and its hash-bound native screenshots. It pins the controller and target
fixture-tree hashes and derived IDs; the target may enter Helium only through
the witnessed Accessibility-driven Load unpacked chooser. Missing native or
founder-signature authority serializes Q4 as `BLOCKED`; an unsigned machine
capture never becomes founder authority. Every required control is found in the
bounded nested AX hierarchy and records its observed role, title, description,
keystroke, and action with its own before/after frame hashes. The signed sequence
keeps application activation, address navigation, Developer mode, Load unpacked,
chooser path entry, chooser Open, disable, enable, uninstall, and confirmation
acceptance distinct; confirmation also records the affirmative and cancellation
AX controls. Q5 authority is `raw/q05/download.json`
plus its full CDP transcript and inspected native download presentation. The
validator re-derives the trusted visible anchor interaction, exact attachment
header, sessionless browser-global download command, ordered same-GUID Browser
download events whose pre-terminal states are exactly `inProgress` and whose
single final terminal state is `completed`, descriptor-verified file digest,
and removal on every exit. Q6 authority
is `raw/q06/media.json` joined to its full CDP transcript and the external
`raw/q06/media-streams.json`; both play promises must resolve before pause or
ended-event completion, and no media payload is retained in Git. Q7 authority
is `raw/q07/tls.json`, its full CDP transcript, the retained certificate, native
interstitial screenshot, and witness. The validator re-derives trusted
launch-to-ready time from the monotonic timestamp immediately before the direct
`https://example.com/` process spawn and a bounded primary-session URL/title
readiness poll, the invalid navigation outcome, the primary-session certificate event,
page/interstitial identities, the exact launch argv and external OpenSSL command,
invalid-certificate state, zero handler requests, exact method set, forbidden
TLS-bypass absence, and private-key absence. Compact Q4–Q7
observations cannot substitute for these records.

Q9 is machine-native evidence, not a claim-only blocker result. Its receipt pins
the inherited uBlock component ID, the exact two temporary filter lines, observed
Accessibility roles/titles/descriptions, before/after screenshot hashes, the
enabled-1 → disabled → enabled-2 request/execution matrix, and unconditional
visible cleanup with the original power state restored. Power cleanup observes
the current state, conditionally presses, and re-observes the exact restored
state; failure cleanup preserves the primary error and records emergency restore
evidence. Each nonce binds the fixture reset record, ordered server request
records, reconstructed counters, DOM marker, URL, hashes, and monotonic order.
The closed v2 receipt also binds byte-exact reconstructed native scripts and
results, real focused omnibox role/subrole/value/focus/visibility, launch argv,
primary target/session, and exact paired Runtime.evaluate exchanges; omitted,
extra, reordered, stale-nonce, cross-wired, replayed, or claim-only steps fail
closed. Bounded depth/node AX descent avoids full Chromium tree materialization.
Q10 stores the fetched service response at `raw/q10/bangs.json`, binds its HTTP metadata, digest, and one absolute monotonic fetch deadline,
selects one full schema-valid Wikipedia row, and requires a native omnibox
type-bang step, exactly-one suggestion, Return step, transcript-bound initial
request, same-request-ID HTTPS Wikipedia redirect chain with normal 3xx statuses,
final 2xx response, and exactly paired loaded-page witness/capture. JSONC comments
insert separators; strict JSON traversal admits at most 64 levels and 250,000
nodes (including object keys), and every nested numeric value must be finite. Either native ceremony fails
closed with its fixed `native UI receipt unavailable` blocker.

Q1 and Q2 lifecycle records, every Q3 launch receipt, and the Q3 final teardown
use closed cleanup schemas. They bind case or launch identity, canonical profile
and raw directories, browser and fixture PID/PGID/port identities, fixture state,
natural exit, process and group absence, separate listener absence, removal
facts, and ordered RFC3339 timestamps. The compact case cleanup envelope must
equal these derived raw facts; it cannot authorize them.

Every resource path is a canonical lexical absolute path before collision
registration. Dot segments, redundant separators, and aliases fail even after
cleanup removes the target. Q3 alone may reuse one exact canonical Profile path
between A1 and A2. Its chronology is strictly A1 start/cleanup, A2
start/cleanup, B1 start/cleanup, then final teardown.

Q0 first runs the canonical sibling U0 evaluator and requires its valid
baseline `GO`. It then cross-checks the three-record projection from
`runs/run-01.json`, `source-inventory.json`, and `retained-artifacts.json`,
rehashes retained artifacts, and parses the raw `git ls-tree` line as exactly
`160000 commit <40-hex>\thelium-chromium` before accepting the core gitlink.

The founder signing policy is contract data, not a caller option. Q4, Q8, Q11,
and Q12 pin this public key (public material only):

```text
ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAINKc5QV/GI9hLLlaulWOYM8keWimaxhd2NKkk4OsqycJ Github
fingerprint: SHA256:oVKkju2dzgfhPK80aWas4RJUGWWqJ9fhqY0aggxSVIo
identity: dunton-u1-founder
namespace: dunton-helium-u1
```

Receipts are case-specific and recursively closed. Q4 binds Accessibility
authority, application activation, the ordered labelled Load-unpacked and
controller-button steps, confirmation facts, timestamps, and every screenshot
reference/digest. Q8 derives its five control/name/focus/keyboard/result rows
only from bounded canonical `/usr/bin/osascript` executions. Each raw row binds
the exact script bytes/digest, stdout, return code, timestamps, actual VoiceOver
process/state, AX role/title/description/value/focused/visible state before and
after the named operation, both screenshots, and a control-specific effect:
selected-tab identity changes, Command-L moves focus to the visible omnibox, or
the exact profile-, extension-, or download-labelled surface appears. Every row
binds the same `raw/q08/ax-capture.applescript`; unchanged, ambiguous, or
cross-wired effects block. Prompts can gate readiness or witnessing but cannot
provide those values or PASS. Its signed hash also binds
the closed machine receipt: fresh-account/run nonce, U0 candidate hashes, exact
plain `open -W -n` argv, capture-script/transcript hashes, and captures. Q11 uses
`dunton-helium-u1-native-launch/v2`; Q12 uses
`dunton-helium-u1-keychain/v2`. The native receipts bind fresh-account
attestation, nonce, streamed archive and capture-script byte/hash facts,
archive-entry manifest, extraction transcript and command, all three validated
manifests and raw references, staged absolute path, and the exact
command/timestamp/result or witnessed UI facts. Q12 binds all seven literal
commands and both explicit launch/start/exit spans.
Detached signatures are verified from current receipt, signature, and pinned
public-key bytes on every validation; file metadata is never a trust cache.
The canonical public material is `founder-signing-key.pub` and
`founder-allowed-signers`. The validator recomputes the public-key fingerprint,
requires the allowed-signers identity and key to match byte-for-byte, and uses
the fixed `dunton-helium-u1` namespace. No private key belongs in this tree.

The current account creates `/Users/Shared/Helium-U1` once as an owned trusted
sticky `1733` root, or rejects an existing symlink, foreign owner, or wrong
mode without changing it. It creates the single `0644`
transfer archive there, and leaves the original app `0700`. The fresh-account
capture command is deliberately separate from the runner:

```sh
./native_capture.sh --archive /absolute/transfer.zip \
  --archive-sha256 <sha256> \
  --candidate-app-sha256 <sha256> \
  --candidate-executable-sha256 <sha256> \
  --reference-manifest /absolute/reference-manifest.json \
  --run-nonce <safe-single-component> \
  --output-root /absolute/new-private-capture-root \
  --prompt-timeout-seconds 300 \
  --launch-timeout-seconds 900
```

The fresh account descriptor-safely opens the archive, pins its identity,
copies it into its new `0700` output root as private owned `0600` files,
rechecks source identity and exact hash, then rehashes and extracts only the
private copy. It rejects an unsafe or mismatched ZIP before extraction, stages only at
`/Users/Shared/Helium-U1/<run-nonce>/Helium.app`, verifies fresh-account
ownership plus the preserved `0700` app mode, and compares the full sorted
byte/mode/xattr manifest before and after Q11/Q12. It runs the two plain
`open -W -n` launches and the seven no-output Keychain probes with absolute
system tools. Human prompts record genuine window, HTTPS, title, quit, and
natural-exit witnesses; every prompt and launch has an absolute monotonic
deadline. Timeout, interruption, or cleanup failure terminates only processes
whose kernel-reported executable image, PGID, and exact process class still
match: the launcher is exactly `/usr/bin/open -W -n <resolved-staged-app>`,
while an app/helper executable image must be strictly inside that resolved app
directory. The shared root and stage/app `(dev,ino,uid,mode)` identities are
rechecked around manifests, launches, receipt emission, and exact removal.
Cleanup ambiguity retains the stage and cannot emit a PASS receipt. After the
initial Q12 absence (`rc 44`), an EXIT/HUP/INT/TERM cleanup is armed: every
abnormal path performs only the exact delete and final find, accepts delete
`0`/already-absent `44`, requires final find `44`, and preserves a private
cleanup record. Failure to prove absence forces status 70 and emits no PASS.
Its output is unsigned machine evidence. Review it, move the three
`*.unsigned.json` files to the canonical `q08.json`/`q11.json`/`q12.json` names, then have
the founder approve signing with the founder-controlled key outside this tree.
Do not copy or export a private key. Verify the returned detached signature:

```sh
/usr/bin/ssh-keygen -Y verify -f founder-allowed-signers -I dunton-u1-founder \
  -n dunton-helium-u1 -s q11.json.sig < q11.json
```

Repeat the same review/sign/verify operation for Q4, Q8, and Q12. The runner
considers only `q04.json`, `q08.json`, `q11.json`, `q12.json` and their exact
`.sig` siblings under `--receipt-dir`; any absent, malformed, unsafe, or
cryptographically invalid input remains its fixed `BLOCKED` result. After the
current account imports and hashes the receipts, verify the fresh-account trap
removed the resolved run-specific staging directory, then remove only the exact
transfer archive and verify both paths are absent. Never change the original
U0 `Helium.app` permissions.

## Archived operator procedure

The operator procedure is closed for this bounded plan. Run14 and its private
operator-log sibling are immutable evidence; they must not be reused, repaired,
validated, imported into, or treated as an active recipe. Its nonzero automated
exit stopped all receipt import and compact validation. No root is active now.

The preserved Run14 pointers, timing, status, hashes, source-preflight result,
and absence of packet/verdict/receipts are recorded in the bounded closure
above and the implementation-plan ledger. The runner's normal ownership,
preflight, receipt, and fail-stop rules remain contract requirements, but this
README does not allocate or direct another attempt.

A future full-U1 attempt may occur only after an explicit founder decision, a
newly amended plan, and an explicitly allocated new immutable root. It must not
reuse Run14 or infer an attempt number from this archived record.

The native reference manifest is not a one-entry attestation. Its sorted,
unique 329-entry `(path,type,mode,bytes,sha256,target)` projection must exactly
match the immutable U0 `app-bundle-manifest.jsonl`; pre and post manifests must
then equal the reference including every `xattrs_sha256`. U0 did not record
xattrs and this Python runtime exposes no xattr API, so the U0 byte/mode/type
projection is canonical while xattrs are a live reference/pre/post consistency
boundary. The transfer ZIP must have the `ditto -c -k --keepParent` shape and
contain the complete `Helium.app/` member tree: every canonical file is streamed
and rehashed, symlink type and target are checked, recorded Unix modes are
checked, derived directories are exact, and duplicates, path escapes, missing
members, and unexpected logical members fail closed. Recognized AppleDouble
companions may carry `ditto` metadata only for an existing member. Their full
v2 header, fixed filler, entry table, Finder-info/xattr table, bounded offsets,
lengths, IDs, names, zero padding, payload coverage, and ZIP CRC must validate;
unknown, duplicate, overlapping, truncated, oversized, or trailing structures
fail closed without buffering their payloads. The embedded
entry manifest and extraction transcript additionally join the signed archive
hash to the canonical projection and extracted manifest; neither can substitute
for the app payload. Unit tests use a private three-member synthetic projection
and real local `ditto --keepParent` archive so they exercise this boundary
without copying the 230 MB production binary into every fixture.

Run the tests from this directory:

```sh
python3 -B -m unittest -v test_validate_u1.py
```

Validate a packet. The public API and CLI always use the canonical matrix, U0
authority records, repository boundary, current UTC clock, archive projection,
and fixed signing policy; callers can select only the external run root:

```sh
python3 -B validate_u1.py /absolute/external/u1-run-root
```

The proof boundary is narrow. Mock-Keychain cases do not prove native Keychain
or default launch behavior; Q8 covers only its five named controls; Q12 covers
only the fixed benign Helium item lifecycle. U1 does not prove branding,
licensing, signing, notarization, updater, service, or distribution readiness.
