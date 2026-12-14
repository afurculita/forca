---
title: Dunton Internal App Platform Source Index
type: research-source-index
app: dunton
round: "04"
status: complete-for-rfc
completed: 2026-08-28
tags: [research, browser, webui, chromium, developer-experience, plugins]
---

# Dunton internal app platform: source index

## Source quality

This round uses project authority and primary implementation sources. The
Chromium source claims were checked against the pinned checkout used by the
active Dunton foundation build at Chromium revision
`a96602f30358e9b5d256a0464e7e4d4bec223004`.

| ID | Source | Establishes | Limitation |
| --- | --- | --- | --- |
| D1 | [ADR-0010](../../decisions/ADR-0010-browser-core-and-shared-ui.md) | Accepted shared-UI, Browser Core, Runtime, native parity, and no-ambient-chat boundaries. | Does not select the Chromium embedding primitive. |
| D2 | [Shared platform](../../architecture/02-extension-browser-shared-platform.md) | `ProjectSurfaceHost`, host adapters, native surfaces, and component-extension/equivalent built-in-app option. | Leaves the option open. |
| D3 | [Local Runtime](../../architecture/03-local-runtime.md) | Ordinary-page exclusion and typed internal IPC requirement. | Transport and WebUI controller details are outside its scope. |
| D4 | [Browser-first platform](../../architecture/07-browser-first-platform.md) | BrowserHost authority, Profile/Project/View/Run split, RoutePlan-first navigation, and shared Browser presentations. | BrowserHost is specified but not implemented. |
| D5 | [`ProjectSurfaceHost`](../../../packages/ui/src/project-surface-contracts.ts) | Existing host-neutral state, commands, receipts, and subscription shape. | Current command set does not yet cover Chat/Threads/Run review. |
| D6 | [`BrowserHost`](../../../packages/browser-contracts/src/index.ts) | Existing sanitized browser read models and semantic commands. | Current generic event payload needs refinement before any plugin exposure. |
| D7 | [Helium Browser Foundation](../../features/helium-browser-foundation/README.md) and [architecture](../../features/helium-browser-foundation/architecture.md) | Product logic outside Chromium internals, narrow BrowserHost seam, Browse/Assist/Workbench parity, and release gates. | Charter-level intent; native host is not implemented. |
| D8 | [Current browser product overlay](../../../apps/browser/product/README.md) and [`apply-product.mjs`](../../../apps/browser/product/apply-product.mjs) | Current owned-source copying, ordered Dunton patch tail, reproducible identity, and clean-release lane. | Optimized for bounded onboarding evidence, not many internal apps. |
| C1 | [Chromium WebUI explainer](https://chromium.googlesource.com/chromium/src/+/a96602f30358e9b5d256a0464e7e4d4bec223004/docs/webui/webui_explainer.md) | `WebUIConfig`, controllers, data sources, CSP, Mojo direction, privilege risks, and untrusted embedding. | General guidance; Dunton still owns its policy and product protocol. |
| C2 | [`WebUIConfig`](https://chromium.googlesource.com/chromium/src/+/a96602f30358e9b5d256a0464e7e4d4bec223004/content/public/browser/webui_config.h) and [`WebUIDataSource`](https://chromium.googlesource.com/chromium/src/+/a96602f30358e9b5d256a0464e7e4d4bec223004/content/public/browser/web_ui_data_source.h) | Supported host registration, enablement, resource, localized-data, and CSP primitives. | They do not create Dunton authorization. |
| C3 | [`MojoWebUIController`](https://chromium.googlesource.com/chromium/src/+/a96602f30358e9b5d256a0464e7e4d4bec223004/ui/webui/mojo_web_ui_controller.h) | Typed Mojo-enabled WebUI controller with legacy messaging disabled by default. | Dunton must design and validate its PageHandler contract. |
| C4 | [`UntrustedWebUIController`](https://chromium.googlesource.com/chromium/src/+/a96602f30358e9b5d256a0464e7e4d4bec223004/ui/webui/untrusted_web_ui_controller.h) and [chrome-untrusted FAQ](https://chromium.googlesource.com/chromium/src/+/main/docs/webui/chrome_untrusted.md) | Isolation model for content assumed compromised and lack of privileged WebUI bindings. | Not a package-signing, registry, or capability system. |
| C5 | [WebUI testing guide](https://chromium.googlesource.com/chromium/src/+/a96602f30358e9b5d256a0464e7e4d4bec223004/docs/webui/testing_webui.md) | Mocha/WebUI browser-test conventions for trusted and untrusted pages. | Dunton still needs host-conformance and product-policy tests. |
| C6 | [WebUI build configuration](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/webui/webui_build_configuration.md) | `build_webui`, TypeScript, bundle, GRD, and GRIT target flow. | HEAD documentation must be rechecked against every pinned Chromium baseline. |
| C7 | [Component extensions](https://chromium.googlesource.com/chromium/src/+/main/extensions/docs/component_extensions.md) | Component extensions are fundamental privileged browser features with a C++-feature admission bar. | Does not rule out a bounded first-party experiment; it rules out treating this as a cheap plugin sandbox. |
| C8 | [Mojo security guidance](https://chromium.googlesource.com/chromium/src/+/main/docs/security/mojo.md) | Browser-side validation and safe handling of compromised renderer messages. | Interface-specific validation remains Dunton work. |
| C9 | [Chrome extension update lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/extensions-update-lifecycle) | Package update staging, idle activation, reload, and lifecycle constraints useful for later plugins. | Extension lifecycle is evidence for a future package system, not the chosen first-party shell. |
| C10 | [Chrome cross-origin requests](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests) and [permissions API](https://developer.chrome.com/docs/extensions/reference/api/permissions) | Why generic host/network permission and arbitrary-URL proxies are dangerous, and why optional grants should follow user action. | Chrome extension permissions are not Dunton Run Grants or Browser Leases. |
| B1 | [Brave patching and `chromium_src`](https://github.com/brave/brave-core/blob/master/docs/patching_and_chromium_src.md) | Product source first, override second, direct patch last. | Brave's tree and tooling cannot be copied blindly into Helium. |
| B2 | [Brave WebUI overriding](https://github.com/brave/brave-core/blob/master/docs/webui_overriding.md) | Substantial product WebUI should live in its own target rather than a large upstream-file override. | Dunton needs its own minimal attach design. |
| B3 | [Brave Chromium upgrade](https://github.com/brave/brave-core/blob/master/docs/chromium_version_upgrade.md) | Pinned upstream upgrades, patch reapplication, conflict resolution, regeneration, and verification. | Dunton retains its separate Helium/platform-package pairing and evidence requirements. |
| U1 | [ungoogled-chromium design](https://github.com/ungoogled-software/ungoogled-chromium/blob/master/docs/design.md) and [build docs](https://github.com/ungoogled-software/ungoogled-chromium/blob/master/docs/building.md) | Ordered patch maintenance and the source→patch→GN→Ninja→package pipeline. | A patch stack does not itself provide a fast product UI loop. |
| H1 | [Helium](https://github.com/imputnet/helium) | Helium is a heavily modified ungoogled-chromium base with an extensive patch/product layer. | Moving upstream and release-specific; use the pinned Dunton baseline for implementation. |

## Revalidation triggers

Recheck this evidence when any of these changes:

1. the pinned Helium or Chromium baseline;
2. Chromium's WebUI build, config-registration, side-panel, Trusted Types, or
   untrusted-origin behavior;
3. the Dunton `ProjectSurfaceHost`, BrowserHost, Runtime IPC, or protocol
   versioning decisions;
4. the extension's accepted build-free constraint;
5. the product overlay or release-evidence pipeline; or
6. signed plugins become scheduled work with a real publisher, distribution,
   update, or revocation owner.

## Evidence limits

- This research chooses an architecture, not exact GN labels, Mojo methods,
  route spellings, or UI layout.
- It does not claim that `chrome-untrusted://` is sufficient for plugin
  distribution or process policy.
- It does not approve a plugin store, arbitrary third-party code, remote
  hosted code, or native plugin execution.
- It does not replace a threat model or a pinned-baseline implementation spike.
