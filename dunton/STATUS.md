# Status

**Date:** 2026-08-13  
**Stage:** Product architecture and portable-format definition  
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
