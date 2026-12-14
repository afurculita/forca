# Run 02 independent operator packet

This packet is for a second physical Apple Silicon Mac and a different human
operator from Run 01. It is an evidence-capture handoff, not a pass claim.
This exact reviewed packet satisfies Run 02 readiness and the baseline can be
**GO** while Run 02 remains `not-attempted`. Actual Run 02 execution is
optional assurance only.

Lease: `a9fc56cb-f938-4c1b-bd9e-b94b86cb55af`.

The frozen official route is [build-procedure.md](build-procedure.md). Do not
edit that bound procedure or substitute a developer/component route.

## Preconditions

- Use a physical Apple Silicon Mac (`arm64`), not the Run 01 machine, and a
  distinct human operator. Record a non-secret operator identifier, not a
  personal name if that is not appropriate for the evidence record.
- Use an empty, task-specific run root on a volume with enough free space for
  Chromium. Do not put it in an existing browser profile, source checkout, or
  personal browser data directory.
- Install the upstream prerequisites already demonstrated by Run 01: Xcode
  command-line tools/Xcode, Git, Python 3, curl, `rg`, and core macOS tools.
  The capture script fingerprints their installed versions. No `sudo`, signing
  credentials, notarization credentials, secrets, or personal browser profile
  are used.
- Start from a checkout containing this exact packet. Compute and retain the
  packet SHA before capture; the script does this and copies the packet into
  the retained run root. This packet, `run-02-operator-capture.sh`, and
  `run-02-custody-seal.py` are one frozen executable packet boundary; the
  validator checks each exact repository digest before accepting readiness.

## Execute exactly

From this repository checkout, choose a new absolute directory on an
external/local work volume, outside this Git worktree, and a unique unused
local port. Replace the example root below with the operator's own absolute
location; the capture script rejects relative roots and roots inside this
worktree. The values below are task-specific; they never use `HOME`.

```bash
set -euo pipefail
EVIDENCE_ROOT="$PWD/apps/dunton/docs/features/helium-upstream-baseline/evidence"
RUN02_ROOT="/absolute/path/outside/this/git-worktree/helium-upstream-baseline-run-02-$(date -u +%Y%m%dT%H%M%SZ)"
RUN02_PORT=9510
RUN02_OPERATOR_ID="replace-with-non-secret-distinct-operator-id"
test "$RUN02_OPERATOR_ID" != "replace-with-non-secret-distinct-operator-id"
bash "$EVIDENCE_ROOT/run-02-operator-capture.sh" "$RUN02_ROOT" "$RUN02_PORT" "$EVIDENCE_ROOT/run-02-operator-packet.md" "$RUN02_OPERATOR_ID"
```

The script refuses a relative root, a root inside this Git worktree, an
existing root, any existing Helium process, or an occupied CDP port;
fingerprints the host/toolchain; clones
and detaches the exact packaging and core pins, proves clean trees before and
after `./build.sh arm64`, captures durable build command/log/exit/elapsed
records, and records executable, tree-manifest, and DMG hashes. It then uses a
fresh profile inside `smoke/profile`, an isolated NetLog inside `smoke/`, opens
`https://example.com/`, opens and closes a second `https://example.org/` tab,
proves the CDP listener belongs to the recorded child/profile, requests scoped
`Browser.close`, and records process, port, crash, and fatal-log scans. It
never globally quits an application. A verified-child TERM cleanup is a trap
only for failure; that capture is failed and cannot become a pass.

The script requires `ioreg` and derives `host/stable-identity.txt` directly
from the physical Mac's `IOPlatformUUID`: it retains only a domain-separated
SHA-256 (`dunton-helium-run-02-io-platform-uuid-v1`), never the raw UUID. This
is the stable Run 02 host identity binding; it contains no username, serial
number, network address, or personal-profile path.

`host/fingerprint.txt` is deliberately allowlisted to model identifier, chip,
physical/logical core counts, memory, OS product version, and firmware version.
It must never retain hardware serials, hardware UUIDs, or provisioning UDIDs.

If the build or smoke fails, retain the root unchanged and report the failure;
do not retry in the same root and do not alter the source tree to force a pass.

## Retained output layout

```text
RUN02_ROOT/
  operator-packet.md  operator-packet.sha256  host/  toolchain/
  checkout/  logs/official-build.log  metadata/
  artifacts/  smoke/profile/  smoke/chromium-netlog.json
  smoke/cdp-*.json  smoke/*-tab*.json  smoke/natural-shutdown.txt
  smoke/crash-reports.txt  smoke/fatal-log-scan.txt
  comparison/run-01-difference.md  completion-candidate.json
  custody-manifest.json
```

## Human review and attestation

`completion-candidate.json` is deliberately `unreviewed-candidate`: it is
operator evidence only, never a pass claim and never a maintainer attestation.
The script does not create a maintainer review.

If any future `runs/run-02.json` claims `status: passed`, the independent
operator must retain the unchanged run root and provide it to a separate
maintainer. The maintainer must copy the retained outputs beneath
`evidence/runs/run-02-custody/`, keep the generated portable manifest with
hashes/sizes aligned to every copied file, complete the six-row comparison, and
write a separate `maintainer-review.md` containing `Reviewed by:` and an
independent-review attestation. The final manifest must include that review.
After writing the review, reseal the copied custody root exactly:

```bash
set -euo pipefail
EVIDENCE_ROOT="$PWD/apps/dunton/docs/features/helium-upstream-baseline/evidence"
python3 "$EVIDENCE_ROOT/run-02-custody-seal.py" "$EVIDENCE_ROOT/runs/run-02-custody" "runs/run-02-custody"
```

The completion record must then name these exact fields:

- packet path and SHA-256;
- the canonical Run 01 identity-record path/SHA-256 and the same record copied
  into Run 02 custody;
- machine fingerprint path/SHA-256, the stable-identity file SHA-256 plus its
  IOPlatformUUID-derived digest, `arm64`, and an explicit statement that it
  is a different physical Mac from Run 01;
- non-secret operator ID and the exact phrase `different human operator from
  Run 01` in the operator attestation;
- exact core and packaging commits;
- official build command, exit `0`, durable log/timing paths and SHA-256s, and
  clean-tree result;
- HTTPS, second-tab, natural-shutdown, crash-scan, and NetLog evidence paths
  and SHA-256s;
- executable, bundle-tree-manifest, and DMG SHA-256 values; and
- a six-row Run 01 comparison (`host fingerprint`, `toolchain fingerprint`,
  `exact pins`, executable, bundle-tree, and DMG SHA-256), each marked exactly
  `same` or `different` with a non-empty explanation; and
- the portable custody-manifest path/SHA-256 and separate maintainer-review
  path/SHA-256.

The validator opens every listed custody file and verifies its path, size, and
SHA-256. It rejects arbitrary hashes, missing files, PENDING comparisons,
same-host/operator claims, stale child/port evidence, or non-empty crash/fatal
scans. These custody, independence, build, smoke, and review requirements all
remain mandatory for any attempted completion. They are optional-assurance
checks and do not revoke readiness when Run 02 is `not-attempted`; they never
clear the distribution NO-GO verdict.
These in-repository SHA-256 values are consistency seals, not detached-signature
authenticity claims; Git commit and release attestation provide that later
integrity boundary.

## Run 01 identity prerequisite

The retained historical Run 01 artifacts originally lacked a stable host
identity digest and canonical operator identifier. A founder/custodian
attestation is now captured in `runs/run-01-identity-attestation.md`, with the
canonical record at `runs/run-01-identity.json`; it truthfully binds the
original Run 01 physical Mac, a deterministic non-secret host identity digest,
and a stable non-secret operator identifier without retaining the raw UUID.
For a truthful future re-capture, use the same domain-separated IOPlatformUUID
derivation without retaining the raw UUID. The maintainer must bind that record
SHA, host digest, and canonical operator ID in the Run 02 review. This does
not record, imply, or complete a Run 02 attempt. Until a fully reviewed Run 02
record exists, Run 02 remains `not-attempted` and a passed Run 02 is rejected
with `run-02:canonical-run-01-identity-required` when its identity binding is
missing or invalid. The existing reviewed packet remains the US-07 readiness
evidence unless the packet or either executable packet dependency is missing
or its exact digest is altered.
