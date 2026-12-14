---
title: Dunton — Agent control surface — decisions
type: decisions
app: dunton
feature: agent-control-surface
---

# Decisions — Agent control surface

Append-only.

## 2026-09-11 — Charter proposed for Aside parity

**Decision**: Propose this charter as the home for the CLI, REPL, MCP server,
skill installer, and remote host control. It is not queued.

**Reason**: Founder direction that Dunton covers every Aside capability. Aside
lets the person's coding agents use the browser as their signed-in hands; this
workspace already relies on that.

**Evidence basis**: [Aside analysis](../../research/2026-09-11-aside-analysis-and-dunton-implications.md)
§ 2 and rows 4–8; [verification addendum](../../research/2026-09-11-aside-verification-addendum.md)
§ Proposed ownership.

## 2026-09-11 — Inbound port, separate from ADR-0008 and RFC-0002

**Decision**: Treat external control as a new inbound request port. A call
requests a Dunton Run; it never converts the caller's session into one.

**Reason**: RFC-0002 rules that an external session can never be upgraded into
a Dunton Run. ADR-0008 covers the opposite direction. Keeping the port
separate avoids reinterpreting either.

**Evidence basis**: [RFC-0002](../../rfcs/RFC-0002-project-attention-and-external-agent-sessions.md);
[ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md).

## 2026-09-11 — Every caller is a paired client treated as an agent

**Decision**: Adopt ADR-0033's amended item 5. A client's Full access flag
is a request. It takes effect only with the person's confirmation in Dunton
or a revocable per-client Full access allowance.

**Reason**: The Runtime cannot tell whether a person or an agent typed a CLI
command. Treating every caller as an agent removes the guesswork. The
allowance keeps Aside's convenience for clients the person trusts.

**Evidence basis**: founder decision of 2026-09-11 (open question Q2);
[ADR-0033](../../decisions/ADR-0033-run-permission-modes.md) amendment.
