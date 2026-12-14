---
title: Dunton — Native Content Blocking Source Index
type: research-source-index
app: dunton
round: "03"
status: preliminary
completed: 2026-08-15
tags: [research, browser, privacy, content-blocking]
---

# Native content blocking: source index

> This is a small, preliminary source set for the initial research note. It is
> not the intensive comparative or implementation research required before an
> ADR. Revalidate versions, limits, licensing, and list terms immediately
> before any prototype or product decision.

## Source quality

| ID | Source | Quality | What it establishes | Limit |
| --- | --- | --- | --- | --- |
| B1 | [Brave `adblock-rust`](https://github.com/brave/adblock-rust) | A — primary source | Engine capabilities, native/WASM bindings, optional features, single-thread optimization, and MPL-2.0 license. | Project documentation does not establish Dunton integration cost or complete uBlock parity. |
| B2 | [`adblock-rust` Engine API](https://docs.rs/adblock/latest/adblock/struct.Engine.html) | A — primary source | Engine replacement model, cosmetic/filter preparation APIs, and serialization behavior. | API documentation is version-specific; integration and renderer behavior need a pinned-version prototype. |
| B3 | [Brave Core](https://github.com/brave/brave-core) | A — primary source | Brave links `adblock-rust` through an FFI layer in Chromium-based browser code. | Brave's integration is not a reusable Dunton design or a measure of its maintenance cost. |
| B4 | [`adblock-rust` issue tracker](https://github.com/brave/adblock-rust/issues) | A — primary source | Active compatibility and performance gaps that prevent a full-uBlock-parity claim. | Open issues are not a complete, version-pinned compatibility matrix. |
| B5 | [`adblock-rust` Resource API](https://docs.rs/adblock/latest/adblock/resources/struct.Resource.html) | A — primary source | Redirect and scriptlet resources, including their JavaScript-bearing kind and permission masks. | Dunton still needs its own resource-curation, integrity, and execution policy. |
| C1 | [Chrome content filtering](https://developer.chrome.com/docs/extensions/develop/concepts/content-filtering) | A — primary source | MV3's declarative filtering model, static/dynamic rules, and high-level quotas. | Does not decide whether expanding Dunton for Chrome's permission surface is product-appropriate. |
| C2 | [`chrome.declarativeNetRequest` API](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest) | A — primary source | Rule types, permission model, ordering, lifecycle, and detailed current quotas. | Rules, limits, and browser support can change; must be tested against the supported Chrome version. |
| C3 | [`chrome.webRequest` API](https://developer.chrome.com/docs/extensions/reference/api/webRequest) | A — primary source | MV3 request-observation/modification boundaries and policy-installed blocking exception. | It does not by itself establish all browser-vendor behavior or product suitability. |
| E1 | [EasyList repository](https://github.com/easylist/easylist) | A — primary source | Active, community-maintained list family and source material for later list-governance research. | This initial pass does not establish redistribution, update, or licensing terms for every list/resource. |
| E2 | [EasyList license page](https://easylist.to/pages/licence.html) | A — primary source | EasyList/EasyPrivacy licensing and attribution guidance, including the warning that externally hosted subscriptions can carry different terms. | Not legal advice and not a license inventory for every possible list/resource. |
| E3 | [uBlock Origin `uAssets` license](https://github.com/uBlockOrigin/uAssets/blob/master/LICENSE) and [AdGuard Filters license](https://github.com/AdguardTeam/AdguardFilters/blob/master/LICENSE) | A — primary sources | Separate licenses apply to commonly considered filter sources. | Dunton must review the exact source, version, transformations, and redistribution path it proposes to ship. |
| D1 | [Dunton Project Constitution](../../DUNTON.md) | A — local canonical source | Profile/Project/View/Run separation, local-first rules, and security posture. | Product direction, not an implementation contract. |
| D2 | [Browser-first platform](../../architecture/07-browser-first-platform.md) | A — local proposed architecture | Chromium-first host boundary and Electron's limited prototyping role. | Browser core is still spec only. |
| D3 | [Dunton for Chrome MVP](../../product/08-dunton-for-chrome-mvp.md) | A — local current scope | Current extension permission and non-goal boundary. | A future approved feature could alter this; none has been approved. |
| H1 | [HN thread on Chrome dropping MV2](https://news.ycombinator.com/item?id=48471970) and [strategic note](../2026-08-29-hn-mv2-removal-and-dunton.md) | B — community evidence | Demand-side sentiment: blocking treated as essential infrastructure; native non-extension blocking is the praised pattern; blocking is a first-launch evaluation criterion for new browsers. | Sentiment, not requirements; one dated thread, not a market study. |
| H2 | [Helium upstream repository](https://github.com/imputnet/helium) | A — primary source | Helium maintains a first-party uBlock Origin fork among its services, suggesting an inherited day-one blocking answer for Dunton. | Bundling mechanism, manifest/API path, and MV2-remnant plan unverified against current stable (0.16.2 as of 2026-08-29). |

## Revalidation checklist

Before any technical spike, confirm:

1. the exact engine version, supported filter syntax, security advisories, and
   license obligations;
2. current Chromium/MV3 rule limits and behavior on every supported browser;
3. list and redirect-resource terms, maintainer health, transport guarantees,
   update cadence, and revocation/rollback strategy;
4. whether the product must support browser extensions alongside the native
   blocker and how duplicate filtering is explained without requesting
   extension-inventory access; and
5. the current Dunton delivery sequence, so this later browser capability does
   not bypass the Project, Runtime, and safety foundations.

## Licensing note

This research is product and technical input, not legal advice. Before Dunton
bundles, mirrors, transforms, compiles, or redistributes an engine, list, or
redirect/scriptlet resource, maintain an exact source-and-license inventory and
obtain legal review. In particular, do not infer that a list inherits the
license of its host project or that a subscription's transport URL grants
redistribution rights.
