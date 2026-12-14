# ADR-0007: Use a shared native Runtime and capability broker

- **Status:** Accepted
- **Date:** 2026-08-12

## Context

The extension needs durable local files, Git, background tasks, credentials, local models, and agent runtimes. Browser renderers and extension pages should not receive ambient native authority.

## Decision

Create a native Dunton Runtime shared by the extension and browser. All privileged operations pass through root-scoped, capability-scoped, attributable requests.

## Consequences

### Positive

- One local Project and agent substrate across both surfaces.
- Stronger security boundary.
- Long-running Runs survive UI restarts.
- Local models and provider credentials remain outside extension storage.

### Negative

- Native installation adds friction to the extension.
- Cross-platform service, updater, and IPC engineering is required.
- Runtime compromise has high impact and demands rigorous security.

## Revisit when

Browser platform APIs can safely supply the required durable capabilities without a native process, which is unlikely for the full product scope.
