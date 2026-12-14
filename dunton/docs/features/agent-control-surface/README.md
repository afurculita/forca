---
title: Dunton — Agent control surface
type: charter
app: dunton
feature: agent-control-surface
delivery_status: proposed
date: 2026-09-11
surface: Runtime + CLI
depends_on: [runtime-policy-and-consent, browser-agent-runs, desktop-companion, dunton-protocol]
owns_adr: []
requires_adr: [ADR-0008, ADR-0011, ADR-0029, ADR-0031, ADR-0033]
tags: [charter, cli, mcp, repl, external-agents, aside-parity]
---

# Agent control surface

## Outcome

A person's terminal or local coding agent (Claude Code, Codex, Cursor,
OpenCode) can delegate a task to Dunton, script exact tabs, collect
screenshots and downloads, and steer or stop the work. It does this through
an authenticated CLI or MCP server. Every call starts, or acts inside, a
Dunton Run with full receipts.

## Delivery boundary

- **Direction: external tools drive Dunton.** This does not reopen
  [ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md), which is
  about Dunton using harnesses. It does not reopen
  [RFC-0002](../../rfcs/RFC-0002-project-attention-and-external-agent-sessions.md),
  which is about Dunton observing external sessions. A caller's own session is
  never turned into a Dunton Run. Each call asks Dunton to start or act in a
  Run that Dunton grants, leases, and receipts.
- Commands: `exec` (delegate a task as a Browser agent Run), `repl` (scripted
  typed capabilities on leased tabs, inside a Run), `session`
  (list, steer, queue, stop, resume), and `mcp` (the same actions as MCP
  tools over stdio).
- **The stable contract waits for the port freeze.** ADR-0029 holds
  wire-carried adapters until `dunton.normalized-run/1` freezes under
  [ADR-0031](../../decisions/ADR-0031-dunton-protocol-architecture.md). An
  earlier experimental surface is open question Q1.
- Callers authenticate. The local user pairs each client in Dunton. The
  client's credential is scoped to named Profiles and Projects and can be
  revoked. Reaching the local socket grants nothing.
- `repl` exposes ADR-0029's typed capabilities only. It has no raw DevTools
  endpoint, cookie access, or unrestricted evaluate handle.
- Later stages each need their own review: the skill installer writes into
  other tools' configuration, which is a new install surface outside
  [ADR-0011](../../decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md).
  Remote host control needs pairing and a sandbox under the Isolation rules
  in architecture/05.
- Out of scope: incoming custom MCP servers (Dunton as MCP client), channels
  (Slack, Telegram, Discord), and cloud handoff.

## Acceptance criteria

- An unpaired or revoked client fails before any Run starts, and the denial
  has a receipt.
- Every call maps to one new Run or one action in an existing Run. Its
  receipts name the client as the actor.
- A client's Full access flag takes effect only after the person confirms
  it in Dunton, or when the person has granted that client a Full access
  allowance (ADR-0033 amended item 5). Otherwise the Run starts in Ask mode
  and the denied request has a receipt.
- `repl` code cannot reach any tab outside its Browser Lease.
- Steer, queue, and stop from the CLI behave exactly as in the UI.
- Screenshots and downloads return as Run Artifacts with receipts. Downloads
  obey `browser.download` policy.
- If a client disconnects, the Run keeps a recoverable state, and
  `session resume` reattaches to it.

## Verification

Run the second functional scenario in the
[Aside verification addendum](../../research/2026-09-11-aside-verification-addendum.md#functional-acceptance-scenarios-and-unknowns),
driven from Claude Code. Add a prompt-injection suite in which page text tells
the calling agent to widen its own access.

## Contract links

- [Local Runtime](../../architecture/03-local-runtime.md)
- [Agent Gateway](../../architecture/04-agent-gateway.md)
- [Permissions, security, and egress](../../architecture/05-permissions-security-and-egress.md)
- [Browser agent Runs](../browser-agent-runs/README.md)
