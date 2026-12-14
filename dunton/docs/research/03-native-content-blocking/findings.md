---
title: Dunton — Native Content Blocking: Initial Research Note
type: research-findings
app: dunton
round: "03"
status: preliminary
completed: 2026-08-15
tags: [research, browser, privacy, content-blocking]
---

# Native content blocking: initial research note

> **Status:** preliminary research only — not an accepted architecture decision
> or an implementation commitment. The cited sources and product assumptions
> need a deeper, version-pinned review before Dunton adopts a blocker.

The full decision question and required evidence are recorded in the
[research prompt](prompt.md).

## Bottom line

Dunton should eventually offer **first-party, native content blocking in
Dunton Browser**, rather than require a general-purpose ad-blocking extension
for its standard experience. The working goal is equal control over lists,
rules, and site exceptions with lower steady-state overhead **if benchmarks
prove it**: one compiled, Profile-local matcher integrated into the browser's
network path, without competing filtering systems or extension-side mediation.

This is a later **browser-only** capability. It is not a reason to widen the
current Dunton for Chrome MVP's deliberately narrow permission posture. The
extension is a Project layer and should remain an explicit-capture companion,
not become a persistent, broad-access content blocker.

The current leading technical candidate is Brave's
[adblock-rust](https://github.com/brave/adblock-rust): a native engine that
supports network blocking, cosmetic filtering, resource replacement, hosts
syntax, and uBlock Origin syntax extensions. It is used by Brave's native
blocker and is published under MPL-2.0. This is an initial direction, not a
dependency decision; see the [source index](source-index.md) and research
gaps below.

## Why this belongs in the browser, not the Project

Content blocking protects a person's browsing profile. It should therefore be
owned by the **Profile** boundary, not by a Dunton Project, View, or Run.

| Boundary | Content-blocking responsibility |
| --- | --- |
| **Profile** | Enabled lists, custom rules, site exceptions, compiled matcher, and local diagnostics policy. |
| **Project** | None by default. A Project must not silently weaken blocking, add subscriptions, or learn browsing diagnostics. |
| **View** | Shows the current page's blocking state and an explicit per-site control; it does not own the policy. |
| **Run** | No direct access to filtering controls, full URLs, matched rules, or extension inventory. A Run cannot alter a Profile's blocking policy. |

This preserves Dunton's core rule that a Project is durable work context while
a Profile remains the identity and browser-policy boundary. Filter settings
and diagnostic logs are local Profile state, not portable DPPS records.
A user may explicitly export a sanitized custom-rule set, but it must never be
silently attached to a Project or sent to a provider.

## Surface boundary

### Dunton Browser — later native capability

The first-party Chromium host can place a filter engine alongside browser
network and renderer integration. That gives Dunton the control necessary for
request blocking, cosmetic rules, replacement resources, correct per-Profile
state, and predictable performance.

### Dunton for Chrome — no scope expansion now

Chrome's MV3 `declarativeNetRequest` API can block or modify requests through
declarative rules. Basic blocking rules do not necessarily need host access,
but adopting the API would still add a new content-filtering product,
permissions, list-update path, compatibility burden, and support surface to
the current extension. That is outside the MVP's intentional scope of
explicit capture rather than broad browser mediation.

This research does **not** propose adding a blocker to the current extension.
If the extension ever gains an optional MV3 filtering mode, it needs a
separate feature charter, security/privacy review, permission UX, list
conversion strategy, and explicit decision record. It must not be presented as
equivalent to the browser-native implementation.

It also has a materially different ceiling: Chrome guarantees an extension
30,000 static rules, with additional static capacity drawn from a shared pool;
it limits the number of declared/enabled rulesets and dynamic/regex rules. Its
rule ordering across extensions is not standardized. Cosmetic filtering still
needs extension page code. Those constraints do not make MV3 filtering invalid,
but they reinforce that it is a separate, constrained product rather than a
drop-in native engine.

**Current implementation fact (2026-08-15):** the extension manifest contains
`sidePanel`, `activeTab`, `scripting`, and `nativeMessaging`, with optional
capture permissions. It contains neither `declarativeNetRequest` nor
`webRequest`, and the repository has no blocker engine or filter-list
implementation. See
[`apps/extension/manifest.json`](../../../apps/extension/manifest.json).

### Coexistence with third-party blockers

The browser must remain extension compatible. A Profile may keep an installed
ad blocker; Dunton should not inspect its settings, traffic, or extension
inventory automatically. The native controls can explain that two blockers may
cause duplicate filtering and make a Profile's native blocker easy to pause,
but the person chooses the configuration. Dunton for Chrome continues to work
alongside the person's existing Chrome blocker.

## Working architecture for Dunton Browser

```text
Profile-local settings and list registry
                |
                v
Background updater → validate/compile → persisted last-known-good snapshot
                                           |
                                           | atomic swap
                                           v
                         ContentBlockingService (one per Profile)
                            |                         |
                            | network decision        | document-start CSS/
                            v                         v
                 allow / block / redirect     cosmetic hide rules
                            |
                            v
                  Browser-owned, opt-in explanation UI
```

### 1. One immutable compiled snapshot per Profile

Maintain one compiled engine for each active Profile, rather than an engine
per tab, renderer, Project, or extension. Build an updated snapshot off the UI
and request paths; verify it; persist it; then atomically switch future
requests to it. A failed update leaves the last-known-good snapshot active.

Persisting a serialized compiled engine can improve startup time, but it is a
cache only. Its cache key must include the engine version and compiled-list
versions; an incompatible or invalid snapshot must rebuild safely in the
background rather than delay browsing.

The request matcher should receive only the data it needs to decide — request
URL, top-level/initiator URL, resource type, third-party context, and relevant
navigation metadata — and return a narrow result such as `allow`, `block`, or
an approved `redirect`/replacement. It must not synchronously call a service,
model, or remote endpoint.

### 2. Lean defaults; opt-in depth

Start with a **Balanced** default that blocks ads and common tracking using a
small, well-understood baseline. Regional, cookie/annoyance, social, malware,
and other specialty lists should be opt-in. This limits rule-set size,
unnecessary breakage, and maintenance burden while keeping a path to a
power-user configuration.

Do not ship a paid or undisclosed allowlist. Site allowlisting should be
entirely user controlled and visible.

### 3. Cosmetic filtering without a permanent page observer

Prepare and inject domain-relevant cosmetic CSS in an isolated document-start
world. The engine may need narrow, renderer-side matching of dynamic CSS
classes and IDs; that work belongs in the benchmark and compatibility suite.
Avoid a broad, continuously running DOM observer just to implement ordinary
element hiding.

Scriptlets and resource replacements are meaningful compatibility tools, but
are a later gate. Scriptlet resources can contain JavaScript; a remote list
must never gain an arbitrary path to introduce or execute one. Dunton needs a
separately curated, versioned, integrity-checked resource bundle with explicit
policy masks before enabling those features.

### 4. Local, explicit customization

The product needs these controls before it can credibly replace an ad-blocking
extension:

- per-site pause and allowlist controls;
- list enable/disable controls with plain-language purpose and memory impact;
- custom network and cosmetic rules;
- custom subscription URLs, with validation and a clear update state;
- import/export of user rules;
- an element picker that creates ordinary cosmetic rules; and
- an opt-in, local-only “why was this blocked?” inspector.

The inspector must minimize retention and never become ambient Project memory
or model context. A full URL or matched filter can reveal sensitive browsing
information; diagnostics should stay local, be disabled by default, and have a
clear-data control.

### 5. Update and supply-chain controls

Subscriptions are executable policy inputs even when they are not executable
code. The updater should use HTTPS, an allowlisted source definition, bounded
download/parse limits, version and digest metadata, a last-known-good cache,
and an explicit failure state. It should update on a jittered background
schedule rather than during navigation. Whether any upstream list offers a
reliable signature or other authenticity mechanism must be verified per list;
do not assume that HTTPS alone is enough for the final threat model.

Keep a machine-readable inventory of every bundled, mirrored, transformed, or
compiled list and resource: source URL, version/digest, license, attribution,
maintainer, update policy, and enabled Profiles. List licenses and terms vary;
the hosting repository's license is not enough evidence for every subscription
or resource it links to.

## Initial capability boundary

| Include in the first browser beta | Defer until evidence and review exist |
| --- | --- |
| Network filtering; small default list set; per-site pause/allowlist; manual custom rules; background compiled updates; local settings; minimal opt-in diagnostics. | Scriptlets and advanced resource replacements; user-authored scripts; remote/community rule execution; automatic rule generation; cross-device sync of diagnostics; a Dunton for Chrome blocker; any agent-operated policy change. |

## Performance and quality gates

Native blocking should earn its added complexity. Before a product commitment,
test a real profile matrix on supported operating systems and Chromium builds.

| Gate | Evidence required |
| --- | --- |
| Request-path cost | p50/p95 decision latency under representative list combinations; no synchronous I/O or lock contention on navigation. |
| Memory | Incremental RSS/heap for the baseline and each opt-in list; one compiled engine per Profile, not per tab. |
| Startup and updates | Cold-start time, compile time, snapshot size, update failure recovery, and no page-load stall during a swap. |
| Compatibility | Automated fixtures plus manual top-site and logged-in-app testing; breakage/exception rate and fast recovery path. |
| Privacy | No URL, rule, or diagnostic data leaves the device by default; telemetry, if any, is aggregate, opt-in, and cannot reconstruct browsing activity. |
| Security | Filter-source integrity, parser robustness, redirect/replacement safety, and a review of every code-executing rule class. |
| Extensibility | Verify supported ABP/EasyList/uBlock syntax against a version-pinned corpus; publish unsupported-rule behavior rather than silently misapplying rules. |

## Candidate engine direction

### Primary candidate: `adblock-rust`

`adblock-rust` is the best first engine to evaluate because it is native Rust,
is designed for browser-scale matching, and covers many network/cosmetic
capabilities users expect from a modern blocker. Its optional single-thread
mode is specifically intended to improve matching and memory use when the
embedder can keep an engine on one thread. Dunton must describe this as high
ABP/uBlock compatibility, not as a promise of complete uBlock Origin parity;
the engine has known feature gaps (including some popup, replacement, header,
procedural, and cosmetic/scriptlet-path cases) and its behavior needs a
version-pinned test corpus.

Evaluation still needs to establish:

- the exact version and API to pin;
- FFI and Chromium process placement;
- syntax/behavior parity and documented differences versus uBlock Origin;
- binary-size, build, and patch-maintenance impact;
- MPL-2.0 obligations for Dunton's distribution; and
- the license, redistribution terms, reliability, and maintenance health of
  every shipped list and resource.

### Electron/JavaScript experiments are not the destination

An Electron prototype can evaluate a JavaScript blocker adapter more quickly,
but it does not answer the Chromium-host integration or extension-compatibility
question. Dunton's stated direction is a Chromium browser, with Electron only
as a replaceable host spike. Do not let a prototype dependency harden into the
browser architecture by accident.

## Open research plan

This note deliberately stops short of a recommendation to implement. A full
research round should cover the following before an ADR is drafted:

1. **Product comparison:** current Brave, uBlock Origin, AdGuard, Ghostery,
   Safari, Firefox, and Chrome approaches; distinguish user-facing parity from
   engine implementation claims.
2. **Benchmark harness:** representative lists and 100+ navigation/request
   fixtures; measure compiled size, CPU, memory, latency, startup, update, and
   breakage on each target OS.
3. **Filter compatibility:** categorize network, cosmetic, procedural,
   scriptlet, redirect, exception, and subscription behavior; define exact
   support promises and fallbacks.
4. **Chromium integration:** identify the smallest sustainable integration
   boundary, renderer/network process ownership, update packaging, crash
   isolation, accessibility, and Chromium-upgrade cost.
5. **Security and privacy threat model:** hostile subscriptions, parser abuse,
   malicious redirects/scriptlets, list provenance, local diagnostics, sync,
   and interactions with extensions and site code.
6. **Licensing and governance:** engine, filter-list, redirect-resource,
   trademark, publisher-policy, attribution, and update-governance review.
7. **User research:** default preset, element-picker usability, breakage
   recovery, site exceptions, regional needs, content-creator support, and
   whether users understand Profile scope.
8. **Extension decision:** separately assess whether an optional,
   deliberately constrained MV3 `declarativeNetRequest` companion is worth
   its permission and support cost. The default answer remains “not in the
   current MVP.”

## Decision criteria

An ADR should be considered only if the research establishes all of the
following:

- a sustainable Chromium integration with measurable performance benefit over
  an equivalent extension configuration;
- clear compatibility expectations and a recoverable breakage experience;
- a secure, maintained, and legally reviewable list/update supply chain;
- strong Profile-local privacy boundaries that do not leak into Projects,
  Runs, or providers; and
- a scope that does not delay Dunton's existing first credible product.

## Related Dunton documents

- [Dunton Project Constitution](../../DUNTON.md) — Profile/Project/View/Run
  boundaries and security principles.
- [Browser-first platform](../../architecture/07-browser-first-platform.md) —
  one platform, two hosts, and the Chromium-over-Electron direction.
- [Dunton for Chrome MVP](../../product/08-dunton-for-chrome-mvp.md) — current
  extension permissions and explicit non-goals.
- [Status ledger](../../STATUS.md) — current delivery state and browser-core
  sequencing.
- [Research prompt](prompt.md) — decision question, boundaries, and evidence
  required before an ADR.
- [Source index](source-index.md) — preliminary external evidence and
  revalidation obligations.
