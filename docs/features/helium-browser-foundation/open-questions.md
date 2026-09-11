---
title: Dunton — Helium browser foundation — open questions
type: open-questions
app: dunton
feature: helium-browser-foundation
---

# Open questions — Helium browser foundation

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | What is the rebase cadence, and what is the maximum tolerable patch surface? | [Upstream baseline U3](../helium-upstream-baseline/README.md) | The top recorded product risk turns on this number. |
| Q2 | Which inherited Helium services are removed, and which are kept? | Rebranding pass | ADR-0026 already excludes Helium's bang catalogue feed as a dependency. |
| Q3 | How is the unchanged-build rehearsal scoped so it reduces risk without becoming a fork? | [Upstream baseline U1](../helium-upstream-baseline/README.md) | The baseline now owns this proof. |
| Q4 | Can Dunton fund and operate Chromium security updates at the required cadence? | Proof gate D | A business question with a hard product consequence. |
| Q5 | Does Chrome-extension migration create an unacceptable adoption reset? | Proof gate D | — |
| Q6 | Where exactly does the BrowserHost seam sit, given `dunton.browser-host` ships inside one build? | With [dunton-protocol](../dunton-protocol/README.md) Work package E | Contract and conformance now; wire majors only when a second consumer exists. |
| Q7 | ~~Why does `CGEvent postToPid` keyboard dispatch drop non-deterministically?~~ RESOLVED 2026-09-05: key-up was posted with no gap after key-down; Chromium drops ~1/3 of key-downs at 0 ms, 0/20 at 20 ms. Fixed in `native/macos-capture-helper.swift` (`keyReleaseGapMicroseconds`). | Remaining Task 6 blocker is environmental only: the capture needs an unlocked, untouched host for ~3 minutes (see STATE.md Next action). Six teardown-path defects found by the first full runs are fixed with tests. | Eighteen runs on 2026-09-05; six reached all 12 samples; none canonical yet. |
| Q8 | Does the 3-point frame Helium's chrome draws on the left, right, and bottom of the web area count as a reserved surface under US-03? First canonical capture (2026-09-08, `issue-02-browse-run-20260908T202502Z`) measured left/right/bottom = 3 CSS px against `contract.json` `maximumAllocationRegressionCssPixels: 0`, so `machine-verdict.json` marks US-03 `failed` (`allocation-regression`). It is browser chrome inherited from Helium 0.16.2, not an agent surface. | Founder decision | Options: (A) treat inherited chrome as allowed and raise the threshold to 3 (re-run `validate-browse.mjs` only, no new capture); (B) keep 0 and open a Dunton UI fix to remove the frame; (C) keep 0 and record US-03 as failed for this build. |

## Recommended answers — 2026-09-11

These recommendations answer every question above. They do not establish
operating capacity, migration acceptance, or a passing browser verdict. The
numeric targets below are proposed operating limits, not measured results.

### Q1 — How often do we update, and how much custom browser code can we afford?

**Recommendation:** Check upstream daily and start integrating every security
release immediately. Budget for weekly updates and emergency releases outside
that schedule. Chromium documents weekly security refreshes and unscheduled
updates; a monthly-only maintenance cycle is insufficient
([Chromium update policy](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/docs/security/updates.md)).

Keep the Dunton patch tail limited to branding, packaging, browser integration,
and native surfaces. Keep Project and agent logic outside Chromium internals;
avoid Dunton-specific changes to the rendering engine, JavaScript engine, and
sandbox.

Set the provisional maintenance ceiling at **one engineer-day of hands-on work
per routine upstream refresh**, excluding unattended build time. Record total
elapsed time separately against Q4's delivery target. Track patch count,
changed upstream lines, and conflicts, but judge the maximum tolerable patch
surface by measured maintenance burden rather than a line-count allowance.
After two consecutive overruns, pause new native scope and simplify the patch
tail while continuing security updates. Validate this limit in U3; Q1 remains
unproven until the rehearsal establishes that the chosen surface is affordable.

### Q2 — Which Helium online services should Dunton keep using?

**Recommendation:** Ship with no dependency on Helium production endpoints,
as required by the [foundation charter](README.md#repository-and-ownership-map).
Disable inherited endpoints first and explicitly inventory the capability
affected by each removal.

- **Replace:** browser update delivery with Dunton-owned signing and delivery;
  the bang catalogue feed with Dunton's pinned, validated catalogue under
  [ADR-0026](../../decisions/ADR-0026-browser-local-direct-search-bangs.md).
- **Preserve the capability:** extension installation, extension updates, and
  ad-blocking updates. Select and verify their delivery mechanisms before
  release, subject to the inherited component, licence, endpoint, and quality
  audits. Do not silently disable them or assume that Helium's production
  infrastructure is available to Dunton.
- **Omit initially:** optional inherited network services, including crash
  reporting to Helium. Add a Dunton-owned service only for a validated need
  with an explicit privacy and consent contract.

Helium currently describes Chrome Web Store downloads and updates as routed
through its services, so endpoint removal requires functional verification
([Helium features](https://helium.computer/)). This recommendation does not
authorize a wholesale fork of Helium Services.

### Q3 — How do we prove we can build Helium without starting the Dunton fork?

**Recommendation:** Keep U1 a bounded, private reproduction exercise. Pin the
matched source revisions, build unchanged source, run the agreed browser-quality
matrix, and record dependencies, commands, timings, checksums, and results.

The exit condition is a replay-ready evidence packet that another engineer can
use to reproduce the build and assess its quality. No branding or Dunton product
patch belongs in that exercise. Reuse valid completed evidence; do not restart
U1 merely to answer this question. U3 separately proves that the later fork can
survive a real upstream security update
([upstream-baseline charter](../helium-upstream-baseline/README.md)).

### Q4 — Can we afford to keep this browser secure?

**Recommendation:** Record operating capacity as **not yet demonstrated**.
Continue authorized private work, but keep public beta blocked until ownership,
funding, and update performance are proven.

- Propose a maximum **48-hour security-update turnaround**, with a **24-hour
  emergency target**. Start the clock at the applicable Chromium security
  release, including any wait for Helium; do not reset it when Helium catches up.
- Name a release maintainer, backup coverage, and an escalation owner. Fund the
  build infrastructure, signing, testing, and maintenance time using measured
  rehearsal costs.
- Complete a real security-update rehearsal covering patched revisions,
  build/tests, signed output, installation, recovery, and elapsed time. Define
  an escalation response when Helium lag or Dunton failures breach the target.

These are targets to prove, not an assertion that the team can meet them. If the
required capacity cannot be funded, continue delivering Dunton through Chrome
while browser distribution remains gated. Missing capacity or rehearsal evidence
remains `NO-GO` under the
[security-update issue](issues/13-rehearse-real-security-update.md).

### Q5 — Will moving from Chrome make users start over?

**Recommendation:** Make adoption gradual. Let a user resume one existing
Dunton Project in Dunton Browser while retaining Chrome alongside it.

Preserve Project content, captured resources, work history, and receipts. Guide
users through essential extension setup and disclose anything requiring
reinstallation or sign-in. Project portability does not imply portability of
Profile credentials or extension state. Preserve Profile isolation and do not
promise simultaneous writable access to a Project without a supported Runtime
ownership contract.

Run a small migration pilot with representative users and their essential
extensions. The acceptance question is whether they can resume real Project
work without developer help, data loss, or cross-Profile leakage. Record setup
time, failures, and abandonment. Keep the adoption gate open until that evidence
exists; extension compatibility alone does not prove an acceptable migration.

### Q6 — Where does BrowserHost sit when everything ships together?

**Recommendation:** Keep BrowserHost as a narrow, typed internal boundary.
One shipping binary does not merge ownership or remove command validation.

- **Browser Core, exposed through BrowserHost:** owns browser identity and
  effects, including tabs, windows, Profiles, browser contexts, and browser
  actions. It validates targets and applicable authority before effects.
- **Project Service:** owns Project semantics and read models.
- **Runtime:** owns trusted storage, Run records, policy, grants, privileged
  execution, recovery, and durable receipts.
- **UI and executors:** request actions through these contracts; they do not
  become authorities or gain raw Profile credentials or unrestricted DevTools
  access.

Specify the contract and conformance checks now in
[Dunton Protocol Work package E](../dunton-protocol/README.md). Defer stable wire
major-version promises until a second consumer exists, as recorded in
[ADR-0031](../../decisions/ADR-0031-dunton-protocol-architecture.md).

### Q7 — Why did automated keyboard input sometimes disappear?

**Recommendation:** Keep the root cause closed. Key release followed key press
too quickly; the documented fix inserts a 20 ms gap. The recorded check found
0 drops in 20 attempts with that gap, compared with roughly one-third dropped
without it. This is bounded evidence, not a guarantee against every input failure.

The Q7 row's September 5 statement that no canonical capture exists is historical:
Q8 records a canonical capture from September 8. Its allocation failure is a
separate acceptance question and does not reopen the keyboard-dispatch bug.

### Q8 — Does Helium's existing 3-pixel border violate zero agent footprint?

**Recommendation:** Choose **A with a scoped baseline clarification**. Allow
the documented inherited 3 CSS px frame on the left, right, and bottom while
requiring **zero additional pixels reserved for agent UI**. This follows
[US-03](PRD.md), which prohibits persistent agent surfaces and reserved Workbench
pixels before an explicit action.

Record the frame as inherited browser chrome for the measured Helium baseline;
do not grant every surface a general 3-pixel allowance that could hide a new
agent allocation. Preserve the original capture and failed verdict under the
original contract. Version the clarified contract and produce a separately
identified revalidation result using the existing capture if it contains all
required measurements. A new capture is needed only if the evidence is
insufficient or the measured browser changes.

This records the recommended interpretation; it does not change the validator,
contract, or US-03 verdict by itself.

## Notes

**Q1 and Q4 are the ones that can stop the browser entirely.** Both are
explicitly proof gates rather than engineering tasks, and neither is answerable
by building more.
