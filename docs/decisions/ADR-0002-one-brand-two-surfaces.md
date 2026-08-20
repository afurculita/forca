# ADR-0002: One platform and brand, two surfaces

- **Status:** Accepted; public name provisional
- **Date:** 2026-08-12

## Context

The extension lowers adoption friction while the browser unlocks full control. Separate products would duplicate identity, data, billing, messaging, and engineering.

## Decision

Build one Dunton platform exposed as:

- Dunton for Chrome;
- Dunton Browser.

Use one account, Project model, Runtime, sync layer, agent gateway, and subscription. Keep host-specific capability adapters.

## Consequences

### Positive

- Extension users become browser prospects.
- Shared trust, documentation, and network effects.
- Product semantics are validated before full browser investment.
- Users can mix surfaces without migration.

### Negative

- Capability differences require clear communication.
- Poor extension reviews can affect the browser brand.
- Shared UI must not become lowest-common-denominator UI.

## Revisit when

The extension and browser serve fundamentally different audiences or promises. “Dunton” itself must be revisited after legal and naming research.
