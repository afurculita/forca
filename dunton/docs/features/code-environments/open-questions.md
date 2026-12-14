---
title: Dunton — Code Environments — open questions
type: open-questions
app: dunton
feature: code-environments
---

# Open questions — Code Environments

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | What is the closed set of allowed execution kinds at v1? | Charter design | Must be enumerable and enforceable at the Runtime; an open set cannot be enforced. |
| Q2 | How is an external Binding reference resolved when the binding is unavailable or revoked? | Charter design | A Run must fail closed with a named reason, not fall back to a local path. |
| Q3 | What isolation modes ship first — worktree, container, both? | Charter design | Each carries different validation and cleanup obligations. |
| Q4 | How does a Run behave when its attachment's observed revision moved after the base was frozen? | Charter design | The frozen base is authoritative, but the person needs to know the working tree has drifted. |
| Q5 | Which validation evidence is required before a Change Set may be reviewed? | Charter design, with [project-composition](../project-composition/open-questions.md) Q1 | Ties directly to the frozen Change Set contract. |
| Q6 | Does an Environment referencing a revoked or moved Root repair, detach, or fail? | Charter design | RFC-0001b requires unavailable, detached, read-only, moved, and conflicted states be named precisely. |

## Notes

**Q1 is a correctness question, not a scoping one.** "Allowed execution kinds"
can only be enforced if the set is closed; an open registry means the Runtime
cannot reject an unknown kind without also rejecting future legitimate ones.

**Q5 cannot be settled here alone.** It depends on
[project-composition](../project-composition/README.md)'s frozen Change Set
contract, which is why that charter ranks ahead of this one in the
[release order](../../roadmap/03-decision-coverage.md#release-order).
