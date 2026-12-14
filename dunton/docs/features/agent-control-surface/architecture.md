---
title: Dunton — Agent control surface — architecture
type: architecture
app: dunton
feature: agent-control-surface
status: draft
date: 2026-09-11
surface: Runtime + CLI
---

# Architecture — Agent control surface

Specifies the inbound request port through which external tools drive Dunton,
against [Local Runtime](../../architecture/03-local-runtime.md) and
[ADR-0031](../../decisions/ADR-0031-dunton-protocol-architecture.md).

## 1. Direction

```text
Claude Code / Codex / terminal
        │  CLI or MCP (stdio)
        ▼
dunton client ──► authenticated local endpoint (paired client credential)
        │
        ▼
Runtime policy ──► Run Grant ∧ Browser Lease ──► Browser agent Run
```

| Existing decision | Direction | This charter |
| --- | --- | --- |
| ADR-0008 | Dunton uses external harnesses | Unchanged |
| RFC-0002 | Dunton observes external sessions, read-only | Unchanged; a caller's session never becomes a Run |
| This charter | External tools request Dunton Runs | New inbound port |

## 2. Command surface

| Command | Maps to | Verbs reached |
| --- | --- | --- |
| `exec "<task>"` | Starts a Browser agent Run | Those granted to the Run |
| `repl` | A Run with a scripted executor instead of a model | Typed capabilities on leased tabs |
| `session list/steer/queue/stop/resume` | Controls on an existing Run | None new |
| `mcp` | `exec` and `repl` as MCP tools | Same as above |

## 3. Transport

The CLI talks to the Runtime over a local endpoint that the Runtime owns (open
question Q3). It does not ride Native Messaging, which is the extension's
channel. Spawning follows the Runtime's discipline: fixed PATH and no shell
interpolation.

## 4. Identity and authority

Each client is paired by the local user and holds a revocable credential. The
credential names the Profiles and Projects it may use. The Runtime records the
client as the actor on every receipt. A client's request is treated like any
other untrusted caller: it can ask for a Run, but only Runtime policy grants
one.

## 5. Staging

| Stage | Scope | Gate |
| --- | --- | --- |
| 0 | Experimental, unversioned CLI for founder dogfooding | Q1 |
| 1 | `exec` and `session` | Browser agent Runs Stage 1; pairing |
| 2 | `repl` and `mcp` | `dunton.normalized-run/1` and the browser-capability port frozen (ADR-0029, ADR-0031 Decision B) |
| 3 | Skill installer for other agent tools | Its own review (Q4) |
| 4 | Remote host control | Pairing, transport, and sandbox design (Q5) |
