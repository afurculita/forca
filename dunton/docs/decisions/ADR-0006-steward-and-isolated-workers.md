# ADR-0006: Resident Steward plus isolated Worker Runs

- **Status:** Accepted
- **Date:** 2026-08-12

## Context

An always-present monolithic agent would be noisy, expensive, difficult to secure, and likely to pollute the user’s live browser state. Coding harnesses demonstrate the value of parent agents, isolated workspaces, and review.

## Decision

Give each Project a quiet Steward responsible for continuity and organization. Significant work occurs in bounded Worker Runs with selected context, capabilities, budgets, and reviewable outputs.

## Consequences

### Positive

- Persistent responsibility without constant inference.
- Better security and context economy.
- Parallel work and resumability.
- Clear attribution and review.

### Negative

- Requires Run lifecycle, branch/diff semantics, and attention UX.
- Authentication and browser isolation are difficult.
- Some web side effects cannot be rolled back.

## Revisit when

A simpler model proves equally safe and usable across complex, parallel, long-running work.
