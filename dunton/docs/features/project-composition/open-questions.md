---
title: Dunton — Project composition — open questions
type: open-questions
app: dunton
feature: project-composition
---

# Open questions — Project composition

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | What exactly does the frozen Change Set contract contain, such that all four producers fit without per-caller extensions? | Change Set freeze, before anything else | The whole charter is gated on this. |
| Q2 | Does the Change Set carry change *kinds* as a closed enum or an open registry? | Change Set freeze | A closed enum is safer but forces a version bump per new producer; an open registry risks divergence. |
| Q3 | Three-way merge semantics for existing-record edits — needed, or is additive-forever acceptable? | Post-v1 | ADR-0015 defers this deliberately. It should stay deferred until additive-only proves insufficient in use. |
| Q4 | How is Outpost lineage represented portably without implying a live parent link? | DPPS revision | A naive parent pointer reads as a live relationship to any other DPPS reader. |
| Q5 | Conflict semantics when a Share's base revision is far behind the target | DPPS revision | Related to Q3; a stale Share may be unmergeable rather than conflicted. |
| Q6 | Does Project Link need a revocation story, given Shares have none? | Link design | A Link is a follow relationship, so ceasing to follow is coherent in a way that un-sharing is not. |
| Q7 | Where does an Outpost's `Scratch` mode interact with automatic archival? | Charter design | `Scratch` Projects "may be promoted or archived automatically" per the glossary; an Outpost with unreturned work must not be archived silently. |

## Notes

**Q1 blocks everything.** It is not a design preference — six accepted ADRs are
waiting on the answer, and each one that ships first without it will encode its
own assumption.

**Q7 has a data-loss shape.** If `Scratch` auto-archival applies unchanged to
Outposts, a person's experiment could be archived before they bring discoveries
home. The safe default is that an Outpost with unreturned selectable changes is
never auto-archived.
