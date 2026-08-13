# ADR-0008: Integrate agent harnesses rather than rebuild them

**Status:** Accepted  
**Date:** 2026-08-12

## Context

Codex, Claude Code, OpenCode, and other harnesses already implement agent loops, file tools, shell execution, permissions, skills, hooks, subagents, compaction, and Git workflows.

## Decision

Dunton owns Project context, orchestration, permissions, provenance, and review. Specialized agent runtimes execute Runs through structured adapters, ACP, MCP, or controlled fallbacks.

## Consequences

### Positive

- Faster access to rapidly improving execution capability.
- Provider and model choice.
- Dunton can focus on the browser and Project layer.
- Users can reuse preferred tools.

### Negative

- Adapter maintenance and authentication complexity.
- Runtime semantics differ.
- Some protocols are beta or incomplete.
- Consistent permission UX requires normalization.

## Revisit when

A core Dunton execution need cannot be supplied safely by existing harnesses or standards and is central enough to justify first-party implementation.
