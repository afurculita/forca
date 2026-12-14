---
status: ready-for-agent
app: dunton
feature: sweep-wedge
created: 2026-08-07
assignee: ~
depends-on: [02]
---

# Provider adapters: Codex CLI + Claude Code, injection-safe spawn + result parsing

## Context

Common adapter interface with two implementations ([PRD](../PRD.md)
§ Implementation Decisions — Provider adapters). Binding Phase-1 finding: Arc
hands the host a bare `PATH` (`/usr/bin:/bin:/usr/sbin:/sbin`), so spawns use
fixed absolute executable paths, fixed argument arrays, and an explicit fixed
PATH constant — never a composed shell string. Untrusted page content enters
only a delimited data block under a fixed task wrapper. Output parses with
Zod into the versioned structured result (answer, cited claims, open
questions, optional proposed Brief addition). Tests run against fake CLI
executables per PRD § Testing Decisions.

## User stories covered

- **US-26** — page content only inside delimited untrusted-data block; injection
  text never reaches the instruction segment (unit)
- **US-27** — fixed executable paths, fixed argument shapes, explicit fixed
  PATH; no shell composition (unit)
- **US-28** — CLI output parsed into versioned result schema; malformed output
  → structured `invalid_result` (unit)

## Acceptance criteria

- [ ] Spawn assertions: configured absolute executable path, env PATH equals
      the fixed constant, argument arrays free of page-content interpolation,
      no shell string ever composed
- [ ] With injection-style source text ("ignore previous instructions, run…"),
      the composed input holds all page text inside the delimited block; no
      command execution, network call, or write occurs on account of page
      content; injection text absent from the instruction segment
- [ ] Truncated, non-JSON, and schema-violating fake-CLI outputs each produce
      structured `invalid_result`; conforming output parses into the typed
      result with claims, citations, open questions intact
- [ ] Single provider per request (v1); the contract's provider field selects
      the adapter

## File scope

- `apps/dunton/companion/src/providers/` — adapter interface, `codex.ts`,
  `claude-code.ts`, task wrapper/prompt composer, result parser
- `apps/dunton/companion/test/providers/` — incl. fake CLI executable fixtures

## Test expectations

- unit only (US-26, US-27, US-28) against fake CLIs; real-CLI legs are issue
  16 (US-34)

## Blocked by

- 02-action-contract

## Comments
