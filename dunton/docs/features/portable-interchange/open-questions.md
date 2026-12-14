---
title: Dunton — Portable interchange — open questions
type: open-questions
app: dunton
feature: portable-interchange
---

# Open questions — Portable interchange

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | Which Destinations ship first, and what qualifies one? | Charter design | A Destination is generic and replaceable by definition; the first set still needs criteria. |
| Q2 | Does any realistic peer meet the sync-peer bar (IDs, revisions, tombstones, conflicts, deletions)? | Charter design | If none does, sync peer should not ship as a user-facing concept at all. |
| Q3 | How are Views exported — optional, and in what form? | DPPS work | Views are device-local; exporting them risks implying portability they do not have. |
| Q4 | What does the fidelity account look like in the interface for a large export? | Charter design | A per-item list is honest but unreadable at scale; a summary risks hiding omissions. |
| Q5 | Should human-readable output be a separate operation from package export? | Charter design | ADR-0020 groups them under Export; they have different fidelity expectations. |
| Q6 | How does an export represent a linked item whose target later disappears? | DPPS work | `linked` fidelity is only honest if the link's durability is stated. |

## Notes

**Q2 deserves a genuine answer rather than an aspirational one.** The sync-peer
bar is deliberately high. If nothing clears it, naming the concept in the
product invites people to expect it.

**Q4 is where the fidelity discipline usually dies.** The pressure will be to
summarise, and a summary that hides which items were omitted defeats the rule.
A workable shape is a summary that is always expandable and always states the
omitted count.
