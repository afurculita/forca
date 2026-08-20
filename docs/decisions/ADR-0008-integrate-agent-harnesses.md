# ADR-0008: Integrate agent harnesses rather than rebuild them

- **Status:** Accepted
- **Date:** 2026-08-12

## Context

Codex, Claude Code, OpenCode, and other harnesses already implement agent loops, file tools, shell execution, permissions, skills, hooks, subagents, compaction, and Git workflows.

## Decision

Dunton owns Project context, orchestration, permissions, provenance, and review. Specialized agent runtimes execute Runs through structured adapters, ACP, MCP, or controlled fallbacks.

**Amendment (2026-08-17): Defer and gate VS Code and Agent Host Protocol
integration.** This decision permits integration of mature execution harnesses;
it is not blanket authorization for every emerging editor or agent protocol.
VS Code's Agents experience and the Agent Host Protocol (AHP) are a distinct,
replaceable, **parked** exploration. Their current draft status means Dunton
does not yet launch `code agent host`, connect to an AHP endpoint, issue AHP
client tools, render live AHP terminals or changesets, ship a VS Code
companion/extension, or persist Agent Host identifiers as Project state.

An editor Profile, Window, settings set, extension set, session, terminal, or
credential is never a Dunton Project or security boundary. An AHP session and
external changeset remain external live state/evidence; they cannot become a
canonical Dunton Run, Change Set, merge, receipt, or ambient source of Project
or browser authority.

For this VS Code/AHP exploration, the only permitted next step is a
**non-product research spike** of at most five working days (40 person-hours).
It produces a written threat model and compatibility assessment only. It
creates no product code, persistent adapter state, user-facing surface,
feature-queue item, or connection to a real user host. At its end, it records
either evidence for the gate below, a concrete reason to remain parked, or
abandonment. An unanswered material question or unbounded high-severity path is
a no-go; extension, real-host connection, or adapter implementation needs a
new review and cannot continue by default.

No VS Code/AHP integration proposal may proceed unless all of the following
are true:

1. The Phase 0 threat model is reviewed and establishes a credible, bounded
   Runtime ownership and recovery model.
2. Upstream has published a production-status AHP specification release tagged
   `spec/vX.Y.Z`, with machine-readable schema assets and a published
   compatibility/deprecation policy. For six consecutive calendar months after
   that tag, upstream release notes show no backwards-incompatible wire change
   to any protocol version, channel, command, notification, state shape, or
   capability the proposed Dunton adapter would use. Any such change restarts
   the six-month period. The reopening review attaches the release/tag, policy,
   release-history audit, and a tested host/client compatibility matrix for the
   exact negotiated version and capabilities.
3. The Code Environment, Run Grant, review, and receipt boundaries in
   [ADR-0023](ADR-0023-code-environments-and-bounded-coding-runs.md) remain the
   accepted contract.
4. The native Project-file and review host contracts in
   [ADR-0010](ADR-0010-browser-core-and-shared-ui.md),
   [ADR-0022](ADR-0022-open-project-vaults-and-external-edit-reconciliation.md),
   and ADR-0023 are sufficient on their own. AHP may not be used to smuggle in
   missing Files, Changes, or Agent Desk UI.
5. A new reviewed decision selects Runtime-launched versus observed/attached
   first-host behavior and describes its enforcement limits in person-facing
   language.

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

## Related

- [RFC-0001c: VS Code and Agent Host Exploration](../rfcs/RFC-0001c-vscode-and-agent-host-exploration.md)
  (research provenance; its parked disposition is governed here)
- [ADR-0023: Model Code Environments and bounded Coding Runs](ADR-0023-code-environments-and-bounded-coding-runs.md)
