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

## Q9 — Should a failed startup binding-reset leave a diagnostic trail? (open, non-blocking)

**Raised by**: `L3.review` wave 4 (2026-08-21, coverage `codex`), as a
non-blocking note explicitly flagged "worth a founder call, not a rework".

`service-worker.js:24` swallows a failed `views.reset_bindings` at browser
startup with **zero logging** — not merely no retry. The no-retry part is
architecture §3's accepted residual risk and is not in question. The silence is:
a persistently broken Native Messaging host would make the failure
undiagnosable in production, and the visible symptom — a stale binding
preselecting the wrong Project — looks like a product bug rather than a
connectivity failure.

A single `console.error` would add a diagnostic trail without introducing a user
surface or a retry. The complication is the workspace convention "Never
`console.log` — use `lib/debug` (apps) or `@arki/logger/debug` (libraries)".
The extension is deliberately build-free and has no logger available, so
whichever way this goes it needs a stated rationale rather than a silent choice.

**Not blocking wave 4** — the behaviour matches the accepted decision; only its
observability is in question.

## Q10 — `selftest.mjs`'s `createSession` leaks timed-out waiters (latent)

A timed-out `waiting` entry is never removed from the queue, so a future caller
that retried after a timeout could have a late response resolve the **wrong**
promise. Unreachable today: the selftest never retries after a timeout, so it
still fails loudly rather than hanging or passing vacuously. Recorded because
`createSession` is a helper any later integration test would reasonably reuse.

## Q11 — `writeJsonAtomic` leaves an orphaned temp file on a pre-rename throw (pre-existing)

If `writeFile`, `sync`, or `rename` throws before the rename completes, the
`.tmp` file is not cleaned up. Pre-existing and shared unchanged by
`bindWindow`, `captureResources`, and now `resetWindowBindings` — **not
introduced by wave 4**, and out of scope for this issue. Worth a separate wave
if orphaned `.tmp` files ever accumulate.

## Q4 — RESOLVED 2026-08-21 (plan-review gate, wave 5)

**Question:** does "restore opens only the subset the person confirms" forbid
reusing an already-open tab for a Resource the person confirmed?

**Resolution: no tab reuse.** Architecture §4 (`architecture.md:139-144`) pins
"opens only the subset the person confirms, as background tabs". A reused tab is
not *opened*, so reuse is outside what that sentence licenses; reuse would
additionally need `chrome.tabs.query` under the `tabs` permission — an existing
optional permission already used by the capture chooser, but consumed in a new
place. "Only" is read as *the restore itself opened exactly the confirmed
subset*, never as a claim about the window's total contents.

Verified by the plan-review gate against the cited lines rather than accepted on
the plan's assertion. Recorded by the orchestrator — `open-questions.md` is a
canonical state file, and was removed from the wave-5 plan's `write_paths` for
that reason.

## Q12 — PRD § Testing Decisions "no unit harness" is now contradicted (bookkeeping)

Wave 5 commits `apps/extension/test/sidepanel-restore.test.mjs`, a rendered
headless suite wired into `npm test`. `PRD.md:332` still records a decision that
the extension carries no unit harness. The plan-review gate required committing
the suite: `check.mjs` is static text matching and could never re-run the eight
scenarios, so deleting the harness after a green run would have left six error
paths with no re-runnable evidence in the repository.

The PRD bullet is stale rather than wrong in spirit — it predates the gate rule
that error-path evidence must be permanent. **Not blocking wave 5.** `PRD.md` is
a feature artifact the orchestrator does not write; the correction belongs to a
dispatched doc pass (`L4.docs`) or to issue 07's record.

## Q13 — Retry after a mid-list tab-open failure duplicates tabs (deferred from wave 5)

`service-worker.js`'s `openResources` awaits `chrome.tabs.create` per URL with
no per-entry try/catch, so a mid-list throw aborts **after some tabs already
opened**, and the response carries a single pass/fail with no per-entry data.
The side panel therefore cannot distinguish "0 opened" from "N opened then
failed", and the retry path keeps the boxes checked — so retrying re-sends
entries that already opened.

**Not a regression.** The pre-wave-5 `restoreWorkingSet` re-sent the entire ≤30
set on any retry, so wave 5's picker-scoped retry is strictly no worse.
**Deferred correctly:** `service-worker.js` is not among issue 06's claims, and
a panel-only fix would either do nothing or make it worse.

**Proposed fix (not implemented, needs a claim on the shared worker):** have
`openResources` catch per entry and return
`{ opened, results: [{ resourceId, ok, reason? }] }`; the panel then drops
succeeded ids before a retry and names both the opened and failed counts.
Founder call whether this becomes its own issue.

## Q14 — Three US-12 coverage gaps the rendered suite cannot close (hand-off to issue 07)

1. **"Background tabs" is asserted only as a string.** The notice reads "Opened
   N saved page(s) in background tabs", but the suite stubs
   `chrome.runtime.sendMessage`, so it never reaches the worker's real
   `chrome.tabs.create({ url, active: false })`. **Flipping `active: false` to
   `true` would still pass every test.** The worker has zero diff this wave, so
   this is a newly *named* coverage gap, not a shipped regression — but issue 07
   must confirm restored tabs genuinely open in the background.
2. **The ≤30 cap is never exercised.** It is enforced in two places
   (`portable-project-store.js:356`, `service-worker.js:150`) and no scenario
   supplies more than 30 Resources, so neither slice runs under test.
3. **"Pure read / view-local" has no purity test.** US-08 established a
   "writes nothing" snapshot pattern; `restoreWorkingSet` has no equivalent.
   Source inspection says it holds; nothing pins it.

Per the PRD, all three US-12 clauses are `command: manual result in qa/`, so the
acceptance leg deferred them rather than closing any to PASS on the automated
suite alone — a stricter reading than US-03's, whose PRD entry explicitly splits
out an automatable half. Worth noting US-12 still starts from a **better** place
than US-02/US-03's deferrals: those had no automated harness at all.
