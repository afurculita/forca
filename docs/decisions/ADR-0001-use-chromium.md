# ADR-0001: Use Chromium as the browser base

- **Status:** Accepted
- **Date:** 2026-08-12

## Context

Dunton aims to provide an Arc/Zen-quality workspace experience without forcing Chromium-first developers to relearn their environment or lose Chrome extension compatibility.

## Decision

Use Chromium as the long-term browser base. Validate product semantics first through Dunton for Chrome and a native Runtime. Keep product logic outside Chromium internals and minimize direct upstream patches.

## Consequences

### Positive

- Chrome-class compatibility and DevTools.
- Strong extension migration story.
- Familiar developer workflow.
- Better fit for the intended technical audience.

### Negative

- Significant security-update and rebase obligation.
- Google services and Chrome Sync are not automatically available.
- Risk of patch debt and browser-maintenance distraction.
- Less ideological differentiation than a Gecko-based browser.

## Revisit when

A non-Chromium engine offers comparable compatibility and extensions, or the product’s strongest value becomes engine independence rather than workflow continuity.
