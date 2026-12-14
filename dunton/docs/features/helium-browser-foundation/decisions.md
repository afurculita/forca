---
title: Dunton — Helium browser foundation — decisions
type: decisions
app: dunton
feature: helium-browser-foundation
---

# Decisions — Helium browser foundation

Append-only.

## 2026-08-20 — Split upstream proof from Browser product integration

**Decision**: Queue `helium-upstream-baseline` independently for U0–U3. This
charter retains ADR ownership and waits on that baseline plus `sweep-wedge`
before H4–H7 product integration.

**Reason**: Upstream feasibility can invalidate the Browser thesis without
depending on Project features; Browser product behavior cannot bypass those
features merely because the upstream builds.

**Evidence basis**: founder scheduling decision and the
[track-split design](../../specs/2026-08-20-browser-foundation-track-split-design.md).

## 2026-08-20 — Own the browser-base decisions, including ADR-0012

**Decision**: This charter owns ADR-0001, ADR-0010, ADR-0012, and ADR-0027.

**Reason**: ADR-0012's subject — Profile-bound Browser Contexts, named spaces,
Window containment, RoutePlan — is Browser Core behaviour, and Browser Core is
this charter's deliverable. Seven charters `requires_adr: [ADR-0012]` against
it; exactly one must own it.

**Evidence basis**: the single-owner rule in the feature contract check; the
[decision coverage map](../../roadmap/03-decision-coverage.md).

## 2026-08-20 — Keep product logic out of Chromium internals

**Decision**: Dunton product logic lives outside Chromium internals wherever
practical.

**Reason**: Every line inside internals is a permanent rebase cost against an
upstream that moves constantly, and the top recorded risk is browser maintenance
overwhelming product work.

**Evidence basis**: [AGENTS.md](../../AGENTS.md) current constraints;
[roadmap/02](../../roadmap/02-risks-and-mitigations.md).

## 2026-08-20 — Release engineering is a shipping gate, not follow-up

**Decision**: Security updates, signing, updater reliability, and support are
preconditions for public release.

**Reason**: A browser that cannot be security-updated on schedule is a liability
to the people using it, however complete its features are.

**Evidence basis**: [roadmap/00](../../roadmap/00-implementation-sequence.md)
proof gate D; ADR-0027.

## 2026-08-29 — Resume failed product builds from authenticated preparation

**Decision**: Split the owned macOS product build into an authenticated
preparation and a resumable compile/finalization transition. The first attempt
records an exclusive checkpoint before invoking Helium. A resume may preserve
`build/src/out` only while rebuilding the generated source tree from the
currently supplied, canonically verified application input. It then regenerates
GN files, reruns Ninja and packaging, and uses the same application-receipt
finalizer as a clean attempt.

The checkpoint binds the absolute packaging root, architecture, exact
application-input bytes, baseline commits, and post-overlay source-tree hashes.
A later attempt may advance to a new canonical application input only when the
baseline commits and packaging root are unchanged and the current source trees
match that new input. The checkpoint keeps the ordered input transition rather
than treating old output as current evidence. Resume rejects a missing or
malformed checkpoint, a different checkout or architecture, changed commits,
unbound source bytes, an absent Ninja output tree, an already completed
application receipt, or toolchain drift.

The Helium wrapper owns the mechanical preservation boundary: it moves only
`build/src/out` aside on the same filesystem, rematerializes and patches the
source tree through the normal upstream preparation, restores `out`, runs GN
generation, runs `ninja chrome chromedriver`, and packages normally. A trap
restores the preserved output if preparation fails. No caller may point at an
arbitrary prebuilt app or log, and resume never finalizes an app without a
successful build command in that attempt.

**Alternatives rejected**:

- A development-only `ninja` bypass cannot produce application evidence and
  would leave the expensive release lane fragile.
- Always deleting `out` is simple but turns a late compile error into another
  full Chromium build.
- Trusting an existing app or completed log cannot prove which source and
  toolchain produced the bytes.

**Testing contract**: fixture tests must prove red/green for a failed first
attempt followed by resume, changed canonical input on the same pinned commits,
checkpoint and checkout tampering, architecture/toolchain drift, missing output,
prebuilt-app injection, and final receipt equivalence between clean and resumed
paths. The real checkout must then pass a no-op incremental build and launch the
resulting signed development app.

**Reason**: Chromium compilation is large enough that deleting verified prior
objects after an isolated source failure makes Dunton impractical to develop.
The preserved object graph is useful only if source preparation and evidence
identity remain fail-closed.

**Evidence basis**: the 2026-08-29 issue-01 build failed at action 56,430 of
57,098 on an obsolete `GURL` call; the retained output compiled and launched
after the canonical repair, while the original evidence wrapper correctly
refused to certify that manually repaired generated tree.

## 2026-08-29 — Preserve prepared source for incremental resume

**Supersedes**: the source-rematerialization part of the decision above.

**Decision**: An authenticated resume keeps the initial attempt's prepared
`build/src` tree and Ninja graph in place. It revalidates the checkpoint, fixed
overlay inputs, retained graph/output, and exact macOS toolchain, then runs GN,
Ninja, and packaging only. It does not retrieve Chromium, prune, reapply
patches, rerun substitutions, or regenerate resources.

Because the prepared tree is retained, resume requires the exact application
input from the immediately preceding attempt. Advancing to a different input,
even on the same baseline commits, requires a fresh preparation/build.

**Reason**: A real retained-output trial proved that rematerializing
byte-identical Chromium source changes hundreds of thousands of input
timestamps. Ninja consequently scheduled 54,595 actions, making the retained
objects practically useless. Keeping the owned prepared tree is Chromium's
normal incremental-build model and limits retries to the genuinely dirty graph.

## 2026-09-02 — Start Issue 02 before Issue 01 closes

**Decision**: Begin Issue 02's disjoint Browse evidence work before Issue 01 is moved to `issues/closed/`. Preserve Issue 02's declared dependency on Issue 01; this is an explicit execution-order override, not evidence that the dependency is satisfied.

**Reason**: The founder explicitly requested progress on Issue 02 while Issue 01's product build and review were complete but its signing-owned US-01 acceptance and focused commit remained pending.

**Evidence basis**: founder instruction to start Issue 02; disjoint Issue 02 write scope `apps/dunton/apps/browser/presentation/browse/**`.

## 2026-09-03 — Separate product identity from production signing

**Decision**: Accept Issue 01 at its recorded canonical `BOUNDED-PASS` for Dunton product identity, onboarding, and clean-install network behavior. Issue 12 exclusively owns production signing/notarization under US-29; Issue 01 neither depends on Issue 12 nor claims signing complete.

**Reason**: Treating US-01's product identity audit as dependent on Issue 12 created a cycle because Issue 12 already depends on Issue 01. The PRD already has US-29 for signed/notarized package identity, so removing signing from US-01 preserves each outcome exactly once and restores the declared acyclic execution graph.

**Evidence basis**: canonical Issue 01 evidence packet `issue-01-helium-0.16.2-final-ui-20260902T145000Z` (`BOUNDED-PASS`) and founder direction recorded in feature state.

## 2026-09-05 — Issue 02 Browse capture is Dunton-only (Helium reference subject dropped)

**Decision**: The Browse capture contract, capture, and validator prove US-03/US-04 on Dunton alone. The `helium-reference` subject introduced by the 2026-09-02 plan is removed.

**Reason**: The issue never asked for a comparative capture; the two-subject design was an agent's plan choice, never a founder decision. US-04 is an absence check on Dunton's own process tree, IPC, and network log. US-03 is provable directly from Dunton's accessibility tree, screenshots, and window/web-area geometry. The Helium half doubled run time and the host-condition failure surface (three of tonight's failures were in or right after the Helium pass) for a stricter diff nobody required.

**Evidence basis**: founder pick in the 2026-09-05 session (`AskUserQuestion`, option A) after the keystroke root cause was fixed and run 2 completed all 12 Helium samples; see worklog entry for 2026-09-05T21:xxZ.

## 2026-09-11 — Adopt foundation operating and acceptance policies

**Status:** Accepted. **Evidence basis:** The founder requested propagation of
all eight recommended answers into decisions, architecture, PRDs, and issues.
Acceptance of policy does not establish implementation, operational capacity,
or a passing evidence verdict. This section owns the policies below; delivery
documents reference it and specify their verification work.

### Q1: Upstream maintenance

Check upstream daily and begin integrating every applicable security release
immediately. Reserve weekly maintenance capacity plus emergency coverage.
Keep a narrow Dunton patch tail for branding, packaging, browser integration,
and native surfaces; keep Project and agent logic outside Chromium internals.
Avoid Dunton-specific rendering-engine, JavaScript-engine, and sandbox changes.

The initial maximum tolerable maintenance burden is **one engineer-day (eight
hands-on hours) per routine upstream refresh**, excluding unattended build
wait. Record elapsed time separately under Q4. Track patch count, changed
upstream lines, conflicts, and effort; the cap measures maintenance burden,
not permission to introduce arbitrary patches below a line-count limit.
Two consecutive overruns pause new native scope and require patch-tail
simplification; security updates continue. U3 must demonstrate that the actual
patch surface fits this budget before the sustainability gate passes.

**Reason:** The cost of carrying changes through updates determines whether
the fork is maintainable. Policy is settled; measured sustainability remains
open. See [U3](../helium-upstream-baseline/README.md) and
[Issue 13](issues/13-rehearse-real-security-update.md).

### Q2: Service ownership

No shipped Dunton capability depends on Helium production endpoints. Dunton
owns update signing and delivery and its pinned, validated bang catalogue
under [ADR-0026](../../decisions/ADR-0026-browser-local-direct-search-bangs.md).
Preserve extension installation, extension updates, and ad-blocking updates
through explicitly selected delivery mechanisms, subject to component,
licence, endpoint, privacy, and browser-quality audits. Omit optional inherited
services, including crash reporting to Helium; add independent services only
for validated needs with explicit consent contracts.

**Reason:** Service removal must preserve ordinary browser usefulness without
an implicit upstream operating dependency. Closed Issue 01 remains historical
identity/endpoint evidence; [Issue 14](issues/14-preserve-independent-browser-capability-delivery.md)
owns delivery implementation, [Issue 11](issues/11-preserve-browser-quality-and-performance.md)
owns remaining capability and delivery verification, and Issue 12 owns updater
delivery. No wholesale Helium Services fork is authorized by this decision.

### Q3: Unchanged-build scope

U1 is a private unchanged-source build and browser-quality proof at exact
matched revisions. Its exit is a replay-ready evidence packet with commands,
inputs, timings, checksums, and quality results. Independent repetition remains
optional assurance under the accepted upstream policy. Reuse valid evidence;
do not add branding or Dunton product patches to this exercise.

U3 owns the mechanical upstream refresh and patch-maintenance proof.
Foundation Issue 13 consumes that evidence and proves the signed end-to-end
security-update operation. Shared revision/build evidence may be reused when
its identity and inputs match; U3 does not depend on Foundation Issue 13.

**Reason:** Reproduction and ongoing maintenance are different risks and need
separate exit criteria, without duplicate rehearsals or circular gates.

### Q4: Security-update capacity

The maximum supported turnaround is **48 hours from the applicable Chromium
security release to an available, tested, signed Dunton update**, with a
**24-hour emergency target**. Count Helium and packaging delay in that clock.
Every applicable security release is integrated immediately; the emergency
target does not permit deferring other security updates.

Before public beta, name a release maintainer, backup coverage, and escalation
owner; fund infrastructure, signing, testing, and maintenance using measured
costs; and complete a real update rehearsal covering revisions, tests, signed
output, installation, recovery, availability, and elapsed time. Record the
response to upstream delay and missed targets. A missed applicable target or
missing owner, funding, or evidence cannot silently pass the release gate.

**Reason:** A chosen service target is not demonstrated operating capacity.
Capacity remains **unproven** and public beta remains gated by
[Issue 13](issues/13-rehearse-real-security-update.md). Continue authorized
private work and Chrome delivery if browser operation cannot be funded.

### Q5: Migration adoption

Support gradual adoption: a person can resume an existing Dunton Project in
Dunton Browser while retaining Chrome. Preserve Project content, captured
resources, work history, and receipts. Explain extension reinstallation and
sign-in requirements. Profile credentials and extension state are not portable
Project data; concurrent access requires a supported Runtime ownership contract.

Before claiming acceptable adoption, run a representative migration pilot
with essential extensions and predeclared participant scope and acceptance
criteria. Record whether users resume real work without developer help, setup
time, failures, and abandonment. Data loss and cross-Profile leakage fail the
pilot. This proof is distinct from upgrade/rollback testing and remains open
under [Issue 12](issues/12-sign-update-rollback-and-migrate.md).

### Q6: BrowserHost boundary

Browser Core owns browser identity and effects, validating targets and
authority through a narrow typed BrowserHost contract. Project Service owns
Project semantics and read models. Runtime owns trusted storage, policy,
grants, Run records, privileged execution, recovery, and durable receipts.
UI and executors request operations; they acquire no authority, raw Profile
credentials, or unrestricted DevTools handles by sharing a build.

Specify and test the contract now in
[Protocol Work package E](../dunton-protocol/README.md) and
[Issue 05](issues/05-enforce-browserhost-trust-boundary.md). Stable independent
wire-major compatibility begins only when a second consumer exists. This
clarifies the existing [ADR-0031](../../decisions/ADR-0031-dunton-protocol-architecture.md)
ownership; it does not create a new public protocol or transport.

### Q7: Keyboard dispatch

The zero-gap key-release bug remains resolved by the documented 20 ms gap.
The recorded check observed 0 drops in 20 attempts; it is bounded evidence.
The September 5 absence of canonical capture is superseded by the September 8
capture `issue-02-browse-run-20260908T202502Z`. Its failed US-03 allocation
verdict and partial remaining acceptance legs do not reopen the keyboard bug.

### Q8: Inherited browser frame

Allow only the documented Helium 0.16.2 inherited frame: **3 CSS px on the left,
right, and bottom**. Require **zero additional pixels reserved for agent UI**.
This is a scoped inherited-chrome baseline, not a general allocation tolerance.
US-03 continues to prohibit persistent agent surfaces and Workbench allocation
before explicit action, even if such a surface fits within the frame allowance.

[Issue 02](issues/02-deliver-zero-footprint-browse.md) must version the measurement
contract and validator, preserve the original capture and failed verdict, and
emit a separately identified revalidation bound to the new contract and exact
existing capture. Reuse that capture only if its measurements and evidence
binding suffice; recapture if inputs changed or evidence is insufficient.
Do not reinstate the Helium-reference subject removed on September 5.

**Reason:** US-03 measures agent footprint; the inherited native frame is
allowed browser chrome. The interpretation is settled, but US-03 remains
failed under the old contract until implementation and revalidation establish
a new result. Human native review and other acceptance gates remain required.
