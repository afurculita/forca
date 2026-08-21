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

## Q8 — Architecture §2/§5 do not document credential stripping (follow-up, not blocking)

**Status**: open, owned by the architecture, not by this feature's backlog.

Issue 03 strips the userinfo component from a captured URL (founder decision
2026-08-21, `decisions.md`). Architecture §2 (canonical-URL identity) and §5
(capture validation) are both silent on credentials, so implementation is
currently ahead of the written contract. §2/§5 need an amendment recording
userinfo stripping as a capture-time normalization, and stating that it happens
before identity computation so that a page captured with and without credentials
resolves to one identity.

**Not blocking wave 2** — the behaviour is pinned by test, and issue 04's dedupe
is protected by an explicit identity-convergence assertion. This is a
documentation debt that should close before issue 04 ships, not before issue 03.


## Q1 and Q2 — RESOLVED 2026-08-21

**Q2 (duplicates merge or version?) — settled by architecture, not by a founder
choice.** `architecture.md:70-84` states refresh-in-place verbatim, names
snapshot versioning as the *rejected* alternative, and mandates that the
response report `created` / `refreshed`. The `plan-review` gate verified the
citation rather than accepting the plan's assertion.

**Q1 (per-Project resource cap) — founder decision: soft warning, never a
rejection.** See `decisions.md`, 2026-08-21. No capture is refused for Project
size; past a threshold the result carries a warning the sidepanel surfaces.

**The recorded interaction between them is closed.** These questions were
recorded as interacting because the cap's counting basis depended on the
duplicate rule. §2's refresh decision fixes that basis as **distinct identity
keys, never capture events**, and it holds regardless of the cap's value or
behaviour — the gate confirmed no task branches on a cap.

**What stays open**: the write-amplification concern the warning surfaces but
does not bound. Issue 02 made the resources file an atomic whole-file replace,
so per-capture write cost scales with total resource count. If the warning ever
fires in real use, that is the signal to revisit a hard cap or an append-plus-
compaction strategy.
