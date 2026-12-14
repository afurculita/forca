---
title: Dunton — Helium browser foundation — decisions and remaining proof
type: open-questions
app: dunton
feature: helium-browser-foundation
---

# Questions — Helium browser foundation

The founder adopted all eight recommendations on 2026-09-11. The
[decision record](decisions.md#2026-09-11--adopt-foundation-operating-and-acceptance-policies)
is authoritative. Policy choices are settled; the evidence gates below remain
open until their delivery work proves them. This index does not mark issues
complete or change historical verdicts.

| # | Question in plain terms | Adopted answer | Remaining work |
| --- | --- | --- | --- |
| Q1 | How often do we update, and how much custom browser code can we afford? | [Daily checks and immediate security integration; eight hands-on hours per routine refresh; narrow patch tail.](decisions.md#q1-upstream-maintenance) Two consecutive overruns pause new native scope while security updates continue. | [Upstream U3](../helium-upstream-baseline/README.md) and [Issue 13](issues/13-rehearse-real-security-update.md) must prove sustainability. |
| Q2 | Which Helium online services should we keep using? | [No Helium production dependencies.](decisions.md#q2-service-ownership) Own updater and bang catalogue; preserve extension installation, extension updates, and ad-blocking updates through audited delivery. | [Issue 14](issues/14-preserve-independent-browser-capability-delivery.md) delivery implementation and [Issue 11](issues/11-preserve-browser-quality-and-performance.md) capability audit; [Issue 12](issues/12-sign-update-rollback-and-migrate.md) owns updater delivery. Closed Issue 01 remains historical evidence. |
| Q3 | How do we prove we can build Helium without starting the Dunton fork? | [Bounded unchanged-source build and quality proof in U1, with replay-ready evidence.](decisions.md#q3-unchanged-build-scope) Independent repetition remains optional; U3 and Issue 13 prove maintenance separately. | Complete the [U1 quality matrix](../helium-upstream-baseline/issues/02-prove-unchanged-helium-quality-matrix.md); reuse valid evidence. |
| Q4 | Can we afford to keep the browser secure? | [48-hour security turnaround; 24-hour emergency target, measured from Chromium release including Helium delay.](decisions.md#q4-security-update-capacity) | Capacity remains **unproven**. [Issue 13](issues/13-rehearse-real-security-update.md) requires funded ownership, backup, escalation, and a real end-to-end rehearsal before public beta. |
| Q5 | Will moving from Chrome make users start over? | [Gradual adoption of existing Projects, with explicit extension setup and preserved Profile boundaries.](decisions.md#q5-migration-adoption) | [US-37](PRD.md) and [Issue 12](issues/12-sign-update-rollback-and-migrate.md): representative migration pilot; adoption remains **unproven**. |
| Q6 | Where does BrowserHost sit when everything ships together? | [Typed Browser Core boundary; Project Service owns semantics and Runtime owns trusted storage, policy, and Run records.](decisions.md#q6-browserhost-boundary) Conformance now; independent wire major only with a second consumer. | [Protocol Work package E](../dunton-protocol/README.md) and [Issue 05](issues/05-enforce-browserhost-trust-boundary.md) contract implementation and checks. |
| Q7 | Why did automated keyboard input sometimes disappear? | [Resolved: retain the documented 20 ms key-release gap.](decisions.md#q7-keyboard-dispatch) | No new keyboard work. The September 8 canonical capture supersedes the September 5 no-canonical-capture note; remaining Browse acceptance is separate. |
| Q8 | Does Helium's existing 3-pixel border violate zero agent footprint? | [Allow the exact inherited Helium 0.16.2 left/right/bottom frame; zero additional agent pixels.](decisions.md#q8-inherited-browser-frame) | [Issue 02](issues/02-deliver-zero-footprint-browse.md) must version the measurement contract/validator and bind a separate revalidation result. Preserve the original failed verdict. |

## Evidence that remains unchanged

Q7's original check observed roughly one-third of key-downs dropped with a
zero-gap key release and 0/20 dropped with a 20 ms gap. The fix is in
`native/macos-capture-helper.swift` (`keyReleaseGapMicroseconds`). Six
teardown-path defects were also fixed with tests.

The first canonical Browse capture, dated 2026-09-08,
`issue-02-browse-run-20260908T202502Z`, measured 3 CSS px on the left, right, and
bottom against `maximumAllocationRegressionCssPixels: 0`. Its original
`machine-verdict.json` marks US-03 `failed` (`allocation-regression`). The
adopted Q8 interpretation does not retroactively change that verdict or satisfy
human native review and the other acceptance legs.

**Q1 sustainability and Q4 operating capacity can still stop the browser.**
Adopting limits resolves the policy questions; building more product features
does not supply the required proof.
