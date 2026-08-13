# Status

**Date:** 2026-08-13  
**Stage:** Browser/extension MVP scaffold; manual host validation next
**DPPS:** v0.1.0-draft

## Accepted direction

- Chromium browser base.
- One platform with two surfaces: Dunton Browser and Dunton for Chrome.
- Arc-like instant workspace switching, generalized into durable Projects.
- Local files and web resources are first-class peers.
- Dunton owns canonical Project state.
- Portable folder/package format.
- Native Runtime for files, Git, local models, background work, and agent runtimes.
- Resident Project Steward plus isolated Worker Runs.
- Provider integrations through MCP, ACP, native SDKs/protocols, or explicit projections.
- Shared Project UI separated from browser-core authority through typed
  BrowserHost and Runtime contracts.
- Dunton for Chrome MVP scaffold: MV3 side panel/New Tab, explicit capture,
  Working Set restore, local portable Project store, and Native Messaging
  Runtime. It is automated-test validated but not yet manually loaded in a
  browser as part of this repository change.

## Open decisions

- Dunton trademark clearance and filing strategy.
- Exact Chromium integration path for the earliest browser shell.
- Local Runtime language and process topology; Rust is preferred but not finalized.
- Sync architecture and collaboration conflict semantics.
- First commercial authentication model for Codex and Claude integrations.
- Whether the first extension maps a Project primarily to a tab group, a window, or a hybrid.
- Scope of browser history captured into Projects by default.
- Default privacy and cloud-egress posture for local indexes.
- Whether DPPS should use JSON Schema alone or add a normative TypeScript/Rust model package.
- Exact browser-host prototyping path before a Chromium distribution: Electron
  is acceptable only as a replaceable host spike, not as the extension-compatible
  default-browser foundation.
