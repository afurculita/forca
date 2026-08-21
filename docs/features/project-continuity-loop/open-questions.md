---
title: Dunton — Project continuity loop — open questions
type: open-questions
app: dunton
feature: project-continuity-loop
---

# Open questions — Project continuity loop

The two rules the charter deferred — canonical URL / deduplication and
window-binding behaviour — are **resolved** in
[architecture.md](architecture.md) §2–§3 and are not open questions.

| # | Question | Resolves in | Notes |
| --- | --- | --- | --- |
| Q1 | What is the capture cap per Project, and what happens at it? | Implementation | A silent cap would violate "fail loud"; a hard stop needs a recovery path. |
| Q2 | How are duplicate captures of the same canonical URL presented — merged, versioned, or refused? | Implementation | §2 fixes identity; the *presentation* of a repeat capture is open. |
| Q3 | What does Resume show when the Runtime is paired but the Project folder moved? | Implementation | Must name the state precisely rather than appear empty. |
| Q4 | Should a Working Set restore reuse existing tabs when they are already open? | Implementation | Reuse is friendlier; it also makes "restore only what was selected" harder to verify. |
| Q5 | How long is an unpaired-Runtime recovery banner shown before it becomes noise? | Implementation | — |
| Q6 | Does Resume show anything a person deferred, or only current Project state? | [RFC-0014](../../rfcs/RFC-0014-attention-admission-and-deferral-intents.md) review | RFC-0014 Q3 asks the same question from the other side. Both answers must match, or `review later` re-creates the inbox it left. |
| Q7 | Should the store's shared atomic-write helpers (`writeJsonAtomic`, `writeNdjsonAtomic`) add `fsync` for power-loss durability? | **RESOLVED 2026-08-20 — yes, both helpers** | Founder decision recorded in [decisions.md](decisions.md). Temp+rename alone is process-crash atomic but not power-loss durable; an empty canonical `resources.ndjson` is a larger blast radius than the torn-tail append it replaced. Widens issue 02's claim to `writeJsonAtomic` and its callers; requires a fresh `plan-review` pass. |

## Notes

**Q1 and Q2 interact.** If duplicates merge, the cap counts distinct canonical
URLs; if they version, it counts captures. The cap cannot be specified before
the duplicate rule is.

**Q6 is not this feature's to answer alone.** The continuity loop owns Resume;
RFC-0014 owns the deferral vocabulary that would feed it. Neither should settle
the overlap unilaterally, and nothing in this feature's MVP scope depends on
the answer — capture, binding, and restoration ship without it.

**Q4 has a verification cost.** The charter's criterion is that restore opens
*only* the Working Set the person selected. Tab reuse makes that harder to
assert, because the resulting window contains tabs the restore did not open.
