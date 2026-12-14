---
title: Dunton — Native Content Blocking Research Prompt
type: research-prompt
app: dunton
round: "03"
status: active
created: 2026-08-15
tags: [research, browser, privacy, content-blocking]
---

# Native content blocking research prompt

## Decision question

> Should Dunton Browser offer a first-party, Profile-local native
> content-blocking service with a defined uBlock-compatible baseline and lower
> **measured** overhead, while Dunton for Chrome remains compatible with
> independently installed blockers?

## Scope to investigate

| Surface or boundary | Working position to validate |
| --- | --- |
| **Dunton Browser** | Investigate a browser-core, Profile-local content-blocking service with compiled rules, network blocking, cosmetic filtering, lists, custom rules, and per-site exceptions. |
| **Dunton for Chrome** | Do not add a blocker to the current MVP. A later optional MV3 `declarativeNetRequest` companion is a separate feasibility track, not native-browser parity. |
| **Profile** | Owns policy, subscriptions, custom rules, exceptions, and local diagnostics. |
| **Project / DPPS** | Must not store lists, exceptions, blocked URLs, matched rules, or blocking statistics by default. |
| **Runtime / Runs** | Must not be required for blocking to work. Agents cannot change blocking policy or receive request/rule diagnostics. |
| **Third-party extensions** | Remain Profile-scoped and supported independently. Dunton must not inspect/import their configuration or traffic automatically. |

## Evidence required before an ADR

1. A named parity baseline, not an undefined claim of “uBlock equivalent.”
   Compare network rules, cosmetic filters, exceptions, redirect/resources,
   procedural filtering, and scriptlets separately.
2. Engine and Chromium-integration comparison, including `adblock-rust`,
   supported Chromium facilities, a constrained MV3 DNR path, and only then an
   Electron/JavaScript bridge as a prototype fallback.
3. Benchmarks on supported hardware and an actual Dunton browsing corpus:
   cold/warm startup, compiled-rule memory, CPU at 1/10/50 tabs, decision
   latency, update time, and breakage rate versus a comparable external
   blocker. “Less resource intensive” remains a hypothesis until measured.
4. A security/privacy threat model covering list provenance, bounded downloads,
   hashes/signatures where available, parser fuzzing, update rollback, remote
   executable resources, local diagnostic retention, and no raw request
   history/model egress.
5. Legal review of the engine, every bundled/transformed list, redirect and
   scriptlet resource, attribution, update governance, and redistribution.
6. User research on Profile scope, defaults, element picking, regional lists,
   breakage recovery, manual exceptions, and coexistence with external
   blockers.

## Constraints

- Preserve the Profile / Project / View / Run distinction.
- Do not change DPPS, the Runtime protocol, or the current extension manifest
  as part of research.
- Do not bypass the current BrowserHost and ordinary-browsing validation
  sequence in the roadmap.
- Treat all externally maintained lists and resources as untrusted supply-chain
  inputs until validated and governed.

## Starting evidence

- [Initial findings](findings.md)
- [Source index](source-index.md)
- [Dunton Project Constitution](../../DUNTON.md)
- [Browser-first platform](../../architecture/07-browser-first-platform.md)
- [Dunton Browser ordinary-browsing quality](../../sitemap/browser/04-ordinary-browsing-quality.md)
- [Extension compatibility](../../sitemap/browser/05-extension-compatibility.md)
- [Implementation sequence](../../roadmap/00-implementation-sequence.md)
