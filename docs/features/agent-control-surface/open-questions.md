---
title: Dunton — Agent control surface — open questions
type: open-questions
app: dunton
feature: agent-control-surface
---

# Open questions — Agent control surface

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | May an experimental, unversioned CLI ship for founder dogfooding before `dunton.normalized-run/1` freezes? | Founder decision | ADR-0029 holds wire-carried adapters until the freeze. An experimental surface must be impossible to mistake for a stable contract. |
| Q2 | When a coding agent runs the CLI, can it pass the Full access flag? | **Resolved 2026-09-11** | ADR-0033 amended item 5: every CLI/MCP caller is a paired client treated as an agent. Its flag is a request that takes effect only with the person's confirmation in Dunton or a revocable per-client Full access allowance. |
| Q3 | Which local endpoint does the Runtime own for CLI clients? | Architecture | Unix domain socket on macOS and Linux; named pipe on Windows. Must not reuse Native Messaging. |
| Q4 | Does the skill installer need its own ADR? | Before Stage 3 | It writes into other tools' configuration directories, which ADR-0011 does not cover. |
| Q5 | Is remote host control part of this charter, `desktop-companion`, or a new charter? | Before Stage 4 | Needs cross-machine pairing, a transport, and the sandbox required by architecture/05 Isolation. |
| Q6 | Where does incoming custom MCP (Dunton as MCP client) live? | Unassigned | The addendum records it as a separate gap. It is not this charter. |

## Notes

**Q2 was a real gap in ADR-0033.** Aside allows
`aside --permission full-access` from any caller. Dunton's ADR was written
before this charter existed and did not consider agent-run CLIs. The
amendment keeps Aside's convenience only for clients the person has
explicitly trusted.
