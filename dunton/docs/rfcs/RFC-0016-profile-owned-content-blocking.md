---
title: Profile-Owned Content Blocking and the Inherited Helium Baseline
type: rfc
surface: browser
status: proposed
date: 2026-08-29
review: open
series: RFC-0016
---

# RFC-0016: Profile-Owned Content Blocking and the Inherited Helium Baseline

## Status

**Proposed. Open for review.** This RFC changes no product truth on its own.

It derives from the
[round 03 native content-blocking research](../research/03-native-content-blocking/findings.md)
(preliminary) and the
[MV2-removal community-evidence note](../research/2026-08-29-hn-mv2-removal-and-dunton.md).
Round 03's own status line states that its conclusions are not an accepted
architecture decision; this RFC exists to carry the verification that could
make them one, not to skip it.

It does not amend [DUNTON.md](../DUNTON.md), any accepted ADR, the DPPS, the
delivery queue, or the current Dunton for Chrome permission posture.

**Founder direction, 2026-11-07:** "we want to use a native ad blocking, like
the one for brave." This settles Decision 3's direction and its engine:

- Content blocking is native, in the browser process, like Brave Shields.
  Brave's [adblock-rust](https://github.com/brave/adblock-rust) (MPL-2.0) is
  the engine. It covers network blocking, cosmetic filtering, scriptlets and
  redirect resources in uBlock Origin syntax.
- Decision 3's benchmark gate no longer chooses between native and the
  extension. Benchmarks still run, to tune the matcher and to prove it fits
  the golden rule in [ADR-0038](../decisions/ADR-0038-fast-light-gpu-ui-and-native-computer-use.md).
- The same lists reach WebKit surfaces through adblock-rust's iOS
  content-blocking conversion: the Mac DRM pane and the future iOS app.
- Still open: whether Helium's inherited uBlock Origin fork (Decision 2)
  bridges the gap until the native engine lands, or the first public build
  waits for native blocking. An extension costs a process, which the golden
  rule counts against it.

The rest of this RFC stays proposed.

## Executive proposal

Chrome is removing the last Manifest V2 support paths, ending full-capability
extension blocking for uBlock Origin. The community reaction establishes two
demand-side facts Dunton should plan around: people treat content blocking as
essential infrastructure, and the praised survivor pattern is **native
blocking that does not depend on the platform owner's extension APIs**.

This RFC proposes five decisions:

1. **Content blocking policy is owned by the Profile boundary** — never by a
   Project, View, Run, or provider.
2. **Dunton Browser ships with a working blocking answer from its first
   public build**, inherited from the Helium upstream, and verified rather
   than assumed.
3. **The durable end state is a native, compiled, Profile-local matcher in
   the browser's network path**, adopted only if benchmarks prove it.
4. **Dunton adds no MV2-preservation patches of its own.** Dunton tracks
   Helium's posture; it does not fight Chromium's extension-platform
   direction in its final patch layer.
5. **Dunton for Chrome never becomes a content blocker.** The extension's
   narrow explicit-capture posture is unchanged.

Nothing here schedules delivery. [ADR-0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md)'s
delivery timing remains authoritative: Project, consent, Thread, and
reviewed-Run loops come first.

## Governing constraints

- [ADR-0004](../decisions/ADR-0004-profile-project-view-run.md): Profile,
  Project, View, and Run are the canonical objects. Blocking policy protects
  a person's browsing profile, so it is Profile state.
- [ADR-0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md):
  Helium is the upstream; inherited patches stay auditable; Dunton product
  logic stays out of Chromium internals whenever practical.
- [ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md):
  the attention gate is a separate, post-RoutePlan mechanism. Content
  blocking filters network requests and page resources; the attention gate
  holds navigations. Neither owns, configures, or explains the other.
- [Product/08](../product/08-dunton-for-chrome-mvp.md): the extension's
  permission surface is deliberately narrow and stays that way.
- Round 03's licensing note: engines, lists, and redirect/scriptlet resources
  carry separate licence obligations; nothing ships without an exact
  source-and-licence inventory and legal review.

## Decision 1 — Blocking policy is Profile state

Enabled lists, custom rules, site exceptions, the compiled matcher, and any
local diagnostics policy belong to the **Profile**.

### Rules

- A Project must not weaken blocking, add list subscriptions, or learn
  browsing diagnostics. Project membership never changes what is blocked.
- A View shows the current page's blocking state and an explicit per-site
  control. It displays policy; it does not own it.
- A Run cannot read or alter blocking policy, full URLs of blocked requests,
  matched rules, or extension inventory. As assistant-driven browsing grows,
  "can an agent weaken my blocker?" becomes an explicit trust question; the
  answer is structural, not configurable.
- Filter settings and blocking diagnostics are local Profile state, **not**
  portable DPPS records. A person may explicitly export a sanitised
  custom-rule set; nothing exports silently.

## Decision 2 — A working blocking answer from the first public build

The MV2 thread shows how new browsers are evaluated: import, sync, site
compatibility, devtools, performance — and "does uBlock work?" as an
instant pass/fail. Round 03 scoped native blocking as a later capability;
this decision narrows that: **later applies to the owned native matcher, not
to having an answer.**

The first-launch answer is inherited. Helium maintains a first-party uBlock
Origin fork among its services. If verification confirms the mechanism,
Helium carries the short-term maintenance tax of keeping full-capability
blocking alive, while Dunton's owned capability (Decision 3) remains the
durable end state. The two are complementary: inherited answer now, owned
capability later.

### Rules

- The inherited mechanism must be verified against the current Helium stable
  (0.16.2 at proposal time), not assumed: what ships out of the box, by what
  manifest or native mechanism, and what Helium's plan is as Chromium removes
  MV2 remnants. This is Phase 0 gate G1 and is owned by the
  [Helium upstream baseline charter](../features/helium-upstream-baseline/README.md).
- Consistent with ADR-0027's service boundaries, Dunton users must not depend
  on Helium's filter or extension-proxy production services; the private
  alpha disables or replaces inherited service calls.
- If Helium's inherited answer fails verification, the fallback question
  (accelerate Decision 3, bundle a reviewed extension build, or accept a
  documented gap for the private alpha) returns to review — it is not decided
  here.

## Decision 3 — The durable end state is a native Profile-local matcher

One compiled, Profile-local matcher integrated into the browser's network
path: network blocking, cosmetic filtering, and resource replacement with
uBlock-syntax list support, no competing filtering systems, and no
extension-side mediation.

The leading technical candidate remains Brave's
[adblock-rust](https://github.com/brave/adblock-rust) (MPL-2.0), per round
03 sources B1–B5. This is a direction, not a dependency decision.

### Rules

- Adoption is benchmark-gated: equal or better control over lists, rules,
  and site exceptions with lower steady-state overhead than the inherited
  extension path, measured on pinned versions. If benchmarks do not prove
  it, this decision falls and the inherited answer stands.
- The matcher integrates in Dunton's layering per ADR-0027: prefer the final
  `dunton/` patch layer and typed host contracts over deep Chromium patches.
- Duplicate filtering during any transition must be explained to the person
  without requesting extension-inventory access.

## Decision 4 — No MV2 restoration in the Dunton patch layer

Patching MV2 support back into a Chromium fork is a permanent rebase tax
against an upstream actively removing it, and the ecosystem evidence shows
the sustainable pattern is owning the capability natively, not preserving
the deprecated API surface.

### Rules

- Dunton's own patch layer adds no MV2-preservation changes. Whatever MV2
  remnants exist in the base are Helium's inherited posture, tracked and
  audited, never extended.
- If Helium abandons its uBlock Origin fork or drops MV2 remnants before
  Decision 3 lands, that is an explicit revisit trigger for Decision 2's
  fallback question — not a licence to patch MV2 into Dunton.

## Decision 5 — The extension never becomes a blocker

Dunton for Chrome remains an explicit-capture companion. It does not become
a persistent, broad-access content blocker, request `declarativeNetRequest`
or host-wide observation permissions for blocking purposes, or mediate the
browser's native matcher. This restates and depends on
[Product/08](../product/08-dunton-for-chrome-mvp.md)'s non-goal boundary.

## Non-goals

- **Not an engine dependency decision.** adblock-rust is a candidate;
  selection requires the pinned-version prototype round 03 describes.
- **Not a list-governance decision.** Which lists ship enabled, update
  transport, revocation, and redistribution terms are later work under the
  licensing gate.
- **Not an attention-controls change.** ADR-0030's gate, vocabulary, and
  scope are untouched.
- **Not a delivery-queue change.** ADR-0027's sequencing stands; this RFC
  adds gates, not schedule.
- **Not legal clearance.** Every shipped engine, list, and resource still
  requires the exact source-and-licence inventory and review.

## Delivery sequence

### Phase 0 — verification before anything is built

- **G1 — Inherited baseline verification.** Against current Helium stable:
  what blocking ships out of the box, its mechanism, its service
  dependencies, and Helium's MV2-remnant plan. Owner: helium-upstream-baseline
  charter. Gates Decisions 2 and 4.
- **G2 — Benchmark protocol.** Define the pinned-version measurements that
  would prove or refute Decision 3's overhead and control claims, before any
  integration spike.
- **G3 — Licence inventory.** Engine, list, and resource licence terms for
  the intended first-launch configuration (round 03 sources E1–E3), with
  legal review before any bundling.
- **G4 — Sequencing check.** Confirm none of this displaces the Project,
  Runtime, and safety foundations in the current queue.

### Phase 1 — inherited baseline, cleaned

Ship the verified inherited answer in the private alpha with Helium service
calls disabled or replaced per ADR-0027.

### Phase 2 — owned native matcher

Pinned-version prototype, benchmarks against G2, then integration per
Decision 3's layering rules. Only after Phase 0 gates and the foundational
delivery sequence.

## Falsifiers

- Benchmarks show the native matcher does not beat the inherited extension
  path on control or overhead → Decision 3 falls; the inherited answer
  stands as the durable state.
- Verification shows Helium ships no usable out-of-box blocking → Decision
  2's "inherited" premise falls; the fallback question returns to review.
- adblock-rust's uBlock-parity gaps (round 03 source B4) prove material for
  the lists Dunton ships → the engine candidate changes, not the decision
  shape.
- Chromium changes make network-path integration unmaintainable across two
  consecutive security rebases → escalate to ADR-0027's revisit conditions.

## Required contract work if accepted

- A new ADR recording Decisions 1–5 (successor to this RFC).
- A feature charter under [`../features/`](../features/README.md) owning
  delivery, with Phase 0 gates carried in.
- An amendment to the
  [Helium upstream baseline charter](../features/helium-upstream-baseline/README.md)
  adding G1 to its verification runs.
- Round 03's disposition updated from preliminary to graduated.
- The owning browser product contract gains the View-level blocking-state
  and per-site control surface (owner to be named at disposition; no product
  doc owns browser page chrome today).

## Review questions

1. Is "first public build" the right bar for Decision 2, or does the private
   alpha tolerate a documented gap?
2. Should the View's per-site control offer anything beyond on/off-for-site
   at first launch (e.g., element picking), or is that Decision 3 scope?
3. Does the sanitised custom-rule export in Decision 1 need a DPPS extension
   object, or is a plain local file export enough?
4. If G1 finds Helium's uBlock fork is bundled but MV2-dependent, do we ship
   it anyway for the alpha knowing Chromium's timeline, or accelerate G2?
5. Is the "no extension-inventory access" constraint on duplicate-filtering
   explanation achievable, or does it need a weaker phrasing?
6. Should blocked-request counts appear anywhere (per-site badge), or is
   that attention-adjacent surface area Dunton deliberately skips?

## Related

- [Round 03 findings](../research/03-native-content-blocking/findings.md)
  and [source index](../research/03-native-content-blocking/source-index.md)
- [MV2-removal community-evidence note](../research/2026-08-29-hn-mv2-removal-and-dunton.md)
- [ADR-0027](../decisions/ADR-0027-use-helium-as-dunton-browser-upstream.md)
- [ADR-0030](../decisions/ADR-0030-attention-controls-and-quiet-browsing.md)
- [ADR-0004](../decisions/ADR-0004-profile-project-view-run.md)
- [Product/08 — Dunton for Chrome MVP](../product/08-dunton-for-chrome-mvp.md)
- [Helium upstream baseline charter](../features/helium-upstream-baseline/README.md)
