---
feature: project-continuity-loop
app: dunton
generated: 2026-08-24T12:00:00Z
pass_type: L3.verify, issue 08 repair wave (Q15/Q16/Q17) — user-story-acceptance leg of L3.verify
head: c088235cae5101669c1d90d7d6914c86052d0254 (issue 08's fixes are live on disk, uncommitted — STATE.md phase L3.review, next L3.verify)
total_stories: 14
evidenced: 8
qa_manual_deferred: 6
unevidenced: 0
not_in_scope: 0
fail: 0
stale_evidence: 0
overall: HOLD
---

# project-continuity-loop — Acceptance matrix

## Issue 08 — durability invariant repairs (Q15/Q16/Q17), verified this run, 2026-08-24

Issue 08 is a **repair wave**, not a new user story. It fixes three defects the
`pre-ship` productionize leg found in wave 6's diff-aware pass (recorded above
in the 2026-08-24 full-surface roll-up's own worklog trail): **Q15** (High) —
`bindWindow`/`resetWindowBindings` surfaced a false failure after a committed
write, violating architecture §6's invariant in 2 of the 3 canonical writes it
names together; **Q16** (Medium) — the store's `durability` rider was built and
silently discarded by the extension; **Q17** (Medium) — a surviving instance of
the wave-2 raw-URL-as-title leak shape. No new `US-NN` is introduced. Live this
session: `npm test` → **91/91, 0 fail, 0 skipped** (up from wave 5's 83/83 — 8
new tests); `npm run check` → passes, including a new Q17 static invariant.
`git status` confirms the diff is scoped to exactly what the worklog claims
(`portable-project-store.{js,test.mjs}`, `service-worker.js`, `sidepanel.js`,
`check.mjs`, `package.json`, new `apps/extension/test/sidepanel-durability.test.mjs`)
— still uncommitted, matching STATE.md's `phase: L3.review`.

### Q15 → US-11 (window-binding writes): STRENGTHENED, not merely unchanged

New store-level tests read real disk state back, mirroring exactly the pattern
US-08's own tests already used for `captureResources`:

- `portable-project-store.test.mjs:1063` "a directory-fsync failure after the
  bind commit still reports bind success (Q15 vs §6)" — asserts
  `result.durability.synced === false` **and** `store.getWindowBinding("9")`
  still returns the binding (the write committed despite the reported
  durability gap).
- `:1087` — same shape for `resetWindowBindings()`: reports `reset: true` +
  the durability rider, and `getWindowBinding("1")` reads back `null` (the
  reset committed).
- `:1117` "a pre-rename failure during bind still rejects (§6: error means
  nothing committed)" — the two-sided check: a **pre**-rename sync failure
  still throws and `getWindowBinding("9")` reads back `null`. This is the
  proof that Q15's fix didn't trade a false failure for a false success.

All three are tagged `// @story dunton/project-continuity-loop/US-11`. Wave
6's own reviewer confirmed reverting the fix fails 3 tests, not 2: the two new
ones plus wave 4's pre-existing `views.reset_bindings clears bindings across
the Runtime boundary` — so the repair is now pinned at both the unit and the
real-Runtime-protocol level.

**Verdict: US-11's criterion 2 moves from "same helper, therefore assumed
safe" (wave 4's phrasing) to "independently tested, two-sided."** The story's
overall verdict stays PASS (it was already PASS by inspection + the
`selftest:runtime` runtime-boundary evidence); this wave removes the one
untested assumption underneath it and confirms it was correct now that it is
actually checked.

### The important one — was US-08's evidence over-scoped?

**No — not in US-08's own text.** PRD.md:166-181 states US-08's acceptance
criteria entirely in terms of "a rejected or failed capture," "the resources
file," and "a capture request." It never claims coverage of `bindWindow` or
`resetWindowBindings`. Its wave-1 evidence (5/5 criteria, all citing
`captureResources`-specific tests) is accurate for exactly what it claims, and
that claim is unchanged and unweakened by Q15 — `captureResources`'s code path
is untouched this wave and still passes. **US-08 verdict: PASS, held, not
corrected — because there was nothing to correct in the story itself.**

**The over-claim was real, but it lived one story over, in US-11's wave-4
evidence — and it should be named plainly.** Wave 1's own review (worklog,
2026-08-21T07:30:00Z–08:00:00Z) already knew `PostCommitDurabilityError`'s
`syncDirectoryAfterRename` wrapper was shared by all 8 callers of
`writeJsonAtomic`/`writeNdjsonAtomic`, `bindWindow` included — the Q7 rework
explicitly inventories `bindWindow(115)` in that caller list. But wave 1's
round-2 "PASS, no remaining findings" verdict checked only the
`captureResources` call site's catch-and-convert wiring; it never asked
whether sibling callers sharing the same low-level helper needed the same
wiring. Wave 4 then compounded it: this file's own (pre-issue-08) US-11
criterion 2 justified a PASS with "`resetWindowBindings()` calls
`writeJsonAtomic` (**same** temp-then-rename+fsync helper as `bindWindow`,
§6)" — treating "shares the low-level atomic-write helper" as if it implied
"shares the full §6 post-commit-success contract." Those are different
things: the helper only guarantees atomicity/fsync mechanics; the
error-to-success conversion on `PostCommitDurabilityError` is a manual
try/catch wired per call site, and until this wave it existed at exactly one
of three sites. That inference was the over-claim, and Q15 is precisely what
it missed — a real bug living in the untested gap. **Correction to the
record: US-11's wave-4 criterion 2 PASS should be read historically as
"inferred from a shared low-level helper, not independently tested" — it is
now genuinely tested (see above) and the inference is retroactively vindicated
by a real fix, not by luck.**

### Q16 — durability notice surfacing: new evidence, maps to no PRD story

`grep -n "durability" PRD.md` — zero matches. No `US-NN` declares the
durability-rider notice as an acceptance criterion, so Q16's fix does not flip
any story's verdict. It is real new coverage worth recording: the rendered
suite `apps/extension/test/sidepanel-durability.test.mjs` (Playwright,
headless Chromium, same harness as `sidepanel-restore.test.mjs`) runs 4
scenarios — S1 (capture with a rider → `warning` notice, not plain success),
S2 (capture without a rider → unchanged plain success), S3 (bind with a rider
→ `warning`, **surviving the post-bind `refresh()` call** — this is the
concrete proof that `bindSelectedProject`'s pre-existing bare-`refresh()` bug,
found incidentally by wave 6's plan and noted in the worklog as "today's bind
success notice is already being silently discarded," is fixed), S4 (bind
without a rider → unchanged plain success). All 4 assert real DOM `#notice`
text and class, not a proxy. This proves the notice-surfacing mechanism works
end-to-end in a rendered browser; it is orthogonal to the PRD's story set, not
a substitute for any of it.

### Q17 → US-02: strengthens the same UI surface, does not promote it out of qa-manual

`listCurrentWindowTabs()` (`service-worker.js:90-97`) is the tab list that
backs the capture picker — the same surface US-02's acceptance criteria
describe ("selecting a mix of eligible and ineligible tabs ... shows per-tab
`skipped` reasons"). Its `title` field now reads
`safeTabLabel(tab.title, tab.url)` instead of the raw `tab.title`, closing one
surviving instance of the wave-2 raw-URL-leak shape, pinned by a new
`scripts/check.mjs` string-literal assertion, checked live this session as
part of the 91/91 + `npm run check` pass. This is a genuine defense-in-depth
improvement to the exact picker US-02 is about — **but it does not touch the
`skipped`-reason field itself**, which is what US-02's acceptance criteria
literally test, and it adds no automated substitute for the real-browser
observation the PRD's `qa-manual` verification mode requires. **US-02 stays
`qa-manual-deferred`, 0/2 criteria evidenced this run — unchanged from the
full-surface pass.** Worth flagging for issue 07's script: the fix is
line-literal (wave 6's own review recorded two further un-pinned instances of
the same leak shape as Q18, `service-worker.js:177` and `sidepanel.js:296`),
so the invariant guards this one call site, not the leak class.

### Does issue 08 change the `overall:` verdict?

**No.** All 6 `qa-manual` stories (US-02, US-03 partial, US-09, US-10, US-12,
US-13) still have zero entries in `qa/manual-log.md`, and `qa/` still does not
exist as a directory (`test -d qa/` → absent, re-checked live this session).
Issue 08 touches none of the code paths those 6 stories' undelivered
manual-QA legs would exercise — it is a store/protocol/notice-layer repair,
disjoint from the real-browser restart/re-entry/skip-reason observations only
issue 07 (`ready-for-human`, still not agent-selectable) can produce. The
blocking reason for `HOLD` is exactly what it was before this wave: 6 of 14
stories have no evidence the PRD's own declared verification mode accepts,
and that gap is closed by a human running issue 07's script, not by any
further store-layer repair. Issue 08 **does** retire one specific risk the
prior `HOLD` rationale implicitly carried (a false-failure UX defect in
`bindWindow`/`resetWindowBindings`, plus a silently-dropped durability
signal), and it corrects one historical over-claim in the record (US-11
criterion 2, above) — but neither changes the verdict class.

```
VERDICT: HOLD
overall: HOLD
US-08 evidence: held — PRD text and evidence were already capture-scoped; not over-scoped in themselves; no correction needed to US-08 itself
US-11 / US-02 impact: US-11 strengthened (Q15's fix + new two-sided disk-read-back tests close a previously inference-only gap); US-02 unchanged (Q17 hardens the same picker surface but doesn't touch the skipped-reason criterion or supply the required qa-manual evidence)
New evidence added: bindWindow/resetWindowBindings durability now proven two-sided at the store layer (portable-project-store.test.mjs:1063,1087,1117, tagged US-11); durability-notice UX proven end-to-end in headless Chromium across 4 scenarios (sidepanel-durability.test.mjs, maps to no PRD story); Q17's raw-URL-leak fix pinned by a new static check.mjs invariant (line-literal, US-02 surface, does not close the class — see Q18)
overall verdict changed by issue 08: no — the 6 qa-manual gaps (US-02, US-03 partial, US-09, US-10, US-12, US-13) are unaffected; qa/ still does not exist; blocking reason is unchanged (issue 07, ready-for-human, not yet run)
Findings:
  1. Corrected record: US-11's wave-4 criterion 2 PASS rested on an untested inference ("same helper as bindWindow, §6") rather than a direct test; that inference happened to be wrong in one respect (the post-commit-success conversion, not the atomicity), which is exactly what Q15 was. It is now independently tested and the record above states this plainly rather than silently re-asserting PASS.
  2. Q16 (durability-notice surfacing) and Q17 (title-leak hardening) both add real evidence but map to no PRD story — recorded here for completeness; they do not move any bucket count.
  3. Q17's check.mjs invariant is line-literal (one call site) while Q18 (LOW, not fixed this wave, scope discipline) names two further un-pinned instances of the same leak shape (service-worker.js:177, sidepanel.js:296) — issue 07's manual QA script should eyeball tab titles generally, not assume the class is closed.
  4. As of this run issue 08's fixes are live on disk but uncommitted (STATE.md: phase L3.review, next L3.verify) — this acceptance pass is itself part of L3.verify; the evidence above was gathered live against the working tree, not against a git ref.
```

## Full-surface roll-up — pre-ship gate (all 14 stories), 2026-08-24

This is the **full-surface** acceptance pass for the `pre-ship` gate before
`L4.authorize` — every PRD story, not the diff-aware pass that ran at
`L3.verify` for US-12 alone. Waves 1–5's per-story evidence (below, under
"Wave 1" … "Wave 5") is **preserved unchanged** from the prior five runs;
this section adds the roll-up, a freshness re-check against current HEAD,
and verdicts for the 3 stories (US-09, US-10, US-13) that earlier waves
listed without a verdict.

### Freshness re-check against HEAD

HEAD is `c088235cae` (`feat(dunton): preselect the Working Set as a
checklist at restore`), matching `STATE.md`'s last `pending_source_commits`
entry — no commits landed after wave 5's evidence was recorded. Confirmed
live this session:

- `git status --short apps/dunton/apps/extension apps/dunton/packages/project-store apps/dunton/packages/protocol apps/dunton/packages/runtime-core` — clean, no uncommitted changes.
- `git log --oneline f4c312d74d..HEAD -- apps/dunton/packages/project-store apps/dunton/packages/protocol apps/dunton/apps/extension` — only the three commits waves 3–5 already accounted for (`593d805786`, `02662e5071`, `c088235cae`); nothing since.
- `cd apps/dunton && npm test` — live run this session: `# tests 83 / # pass 83 / # fail 0` — identical count to wave 5's recorded run.
- `cd apps/dunton && npm run check` — `Dunton MVP static checks passed.` (exit 0).

**Verdict: no story's evidence is invalidated.** Specifically for the two
flagged concerns:

- **US-07 (store-layer restore evidence, wave 3):** its assertions run
  directly against `store.restoreWorkingSet(projectId)` at the store layer
  (`portable-project-store.test.mjs:661`), bypassing `sidepanel.js`
  entirely. Wave 5's `06-working-set-selective-restore` change only touched
  `apps/extension/sidepanel.{html,js}` (confirmed by wave 5's own `git
  status --short` capture) — it added a picker UI in front of
  `restoreWorkingSet()`, it did not change the store method wave 3 tested.
  Re-ran the cited test live this session as part of the full `npm test`
  pass — still green. **Holds.**
- **US-01/US-02/US-03 (capture-path evidence, wave 2):** waves 3–5 added
  identity-dedupe, session-binding, and restore-picker code but did not
  modify `evaluateCaptureUrl` / `CAPTURE_URL_POLICY` (`runtime-protocol.js`)
  or the store's per-source rejection path
  (`portable-project-store.js:150` `captureResources`) that US-01's tests
  exercise. `apps/extension/vendor/runtime-protocol.js` is still
  byte-identical to the source module (`npm run check`, live, this
  session). **Holds.**

### Story-by-story roll-up

| Story | Verification (PRD) | Bucket | Evidence status | Wave |
| --- | --- | --- | --- | --- |
| US-01 | unit | evidenced | 3/3 criteria, live-run this session | 2 |
| US-02 | qa-manual | qa-manual-deferred | 0/2 criteria — no `qa/manual-log.md` entry exists | 2 |
| US-03 | qa-manual (+unit for 1 clause) | qa-manual-deferred | 1/2 criteria evidenced (structural, unit); 1/2 deferred (extractor DOM behavior) | 2 |
| US-04 | unit | evidenced | 6/6 criteria, live-run this session | 3 |
| US-05 | unit | evidenced | 3/3 criteria, live-run this session | 3 |
| US-06 | unit | evidenced | 2/2 criteria, live-run this session | 3 |
| US-07 | unit | evidenced | 3/3 criteria, live-run this session; freshness re-confirmed against HEAD | 3 |
| US-08 | unit | evidenced | 5/5 criteria, live-run this session | 1 |
| US-09 | qa-manual | qa-manual-deferred | 0 criteria evidenced by PRD-declared command; structural claim inspection-confirmed (see below), no `qa/` entry | — (issue 07) |
| US-10 | qa-manual | qa-manual-deferred | 0 criteria evidenced by PRD-declared command; bounded-Resume mechanism inspection-confirmed (see below), no `qa/` entry | — (issue 07) |
| US-11 | runtime-boundary | evidenced | 5/6 criteria (1 split as 3b) via `selftest:runtime` + unit; 1 irreducible gap (real Chrome `onStartup` on physical restart) explicitly named, not a `qa-manual` deferral | 4 |
| US-12 | qa-manual | qa-manual-deferred | 0/3 clauses evidenced by PRD-declared command; strongly de-risked by a live 83/83-passing rendered-Chromium suite that proves 2 of 3 clauses at the message level, but the PRD names only `qa/` as the command — no split authorized | 5 |
| US-13 | qa-manual | qa-manual-deferred | 0 criteria evidenced by PRD-declared command; `runtime_unavailable` + `health.check` wiring inspection-confirmed (see below), no `qa/` entry | — (issue 07) |
| US-14 | unit | evidenced | 3/3 criteria, live-run this session | 1 |

**Stories: 8 evidenced / 6 qa-manual-deferred / 0 unevidenced / 14 total.**
Every one of the 6 deferred stories has a PRD-declared `verification:
qa-manual` (or, for US-03, one qa-manual clause of two) — none is a code
gap the automated gate could close; all 6 are exactly what issue 07
(`ready-for-human`, `status: ready-for-human`, never agent-selectable) is
scoped to produce. `not-in-scope-for-this-increment`: **0** — every one of
the 14 stories maps to code already delivered in commits 01–06; the gap is
purely in recorded manual QA evidence, not undelivered functionality.

### US-09, US-10, US-13 — first verdicts this run (previously "not run — later wave")

Waves 1–5 listed these three stories in a table with no verdict ("out of
scope for wave 5"). This full-surface pass gives each a real verdict for
the first time. Per `qa-manual` dispatch: `grep -E "^\- \[x\] US-(09|10|13)
" qa/manual-log.md` — **no `qa/` directory exists at all**
(`test -d docs/features/project-continuity-loop/qa` → absent), so all
three are `missing-evidence` by the PRD's own declared command. Inspection
support (not a substitute for the PRD-declared manual QA, cited for
completeness):

- **US-09** ("closing a tab never removes or changes a Resource — the
  guarantee is structural, no tabs/windows listeners exist"): `grep -n
  "chrome\.tabs\.on\|chrome\.windows\.on" apps/extension/service-worker.js`
  — zero matches. Confirms the structural claim by inspection. Not a
  regression test; nothing pins this negative claim against a future
  listener being added.
- **US-10** ("bounded Resume state, ≤30 working/reference, working-first
  then newest-first"): `restoreWorkingSet()` at
  `packages/project-store/src/portable-project-store.js:351-357` filters to
  `kind === "web_page"` and `state` in `{working, reference}`, then
  `.slice(0, 30)` — matches the acceptance clause. The full-restart /
  Runtime-restart / re-entry sequence itself is unverifiable without a real
  browser+host relaunch, same class of gap as US-11's `onStartup` caveat.
- **US-13** ("unpaired Runtime: `health.check`, fail-fast
  `runtime_unavailable`, no retry buffer"): `runtime_unavailable` code path
  exists at `apps/extension/service-worker.js:213`; `health.check` dispatch
  exists at `packages/runtime-core/src/runtime-service.js:34` and is called
  from `apps/extension/sidepanel.js:55`. Wiring confirmed present; the
  actual stop-the-host / fail-fast / retry-idempotency behavior needs a
  real stopped Runtime process, which is issue 07's job.

None of these three promote out of `missing-evidence` — inspection is
supporting context for issue 07's script, not a substitute for it.

### Strictness check — test-vs-behavioral-claim distinction (per this feature's own precedent)

Re-audited for the same anti-pattern wave 5 already caught on US-12's
"background tabs" clause (a notice-string assertion standing in for an
unasserted `chrome.tabs.create` call). `grep -n "assertNotice(" apps/extension/test/sidepanel-restore.test.mjs`
shows 9 more `assertNotice` call sites beyond the background-tabs one
(empty-selection, all-blocked, partial-blocked, Chrome-open-failure,
Project-unavailable, Project-changed-mid-fetch). All 9 are legitimate — in
each of those cases the notice text **is** the behavior under test (what
the panel tells the person), not a proxy for an unrelated mechanism. The
background-tabs case remains the only instance found where a notice string
substitutes for a real, unasserted API call (`chrome.tabs.create({url,
active: false})`, `service-worker.js:153`). No new instance of this
pattern found elsewhere in the suite.

### VERDICT

```
VERDICT: HOLD
overall: HOLD
Stories: 8 evidenced / 6 qa-manual / 0 unevidenced / 14
Stale evidence: none — HEAD (c088235cae) matches wave 5's evidence exactly; npm test 83/83 and npm run check re-confirmed live this session; US-07 restore evidence and US-01/02/03 capture evidence both hold (see freshness re-check above)
Blocking for Stage 1: issue 07 (ready-for-human, status: ready-for-human, ineligible for agent pickup) — the sole open path to evidence for US-02 (0/2), US-03 (1/2), US-09, US-10, US-12 (0/3), US-13
Findings:
  1. `qa/` does not exist for this feature — no `qa/manual-log.md`, no dated QA-run folder. 6 of 14 stories (43%) have zero PRD-declared evidence; all 6 map 1:1 to issue 07's script legs.
  2. US-12's "opens as background tabs" clause is evidenced only by a notice-text assertion, not the real `chrome.tabs.create({active:false})` call — flagged in wave 5, re-confirmed this run as the one over-claim risk in an otherwise strong automated suite. A future regression that flips tabs to `active: true` while leaving the notice string untouched would pass every committed test.
  3. US-12's "≤30" truncation cap (`.slice(0, 30)` in both `restoreWorkingSet()` and `openResources()`) is source-confirmed but exercised by no test with a >30-resource Working Set.
  4. This feature's track record (STATE.md: "every wave found a real blocking defect that its plan and the static gate had both passed") is the reason findings 2–3 are treated as real gate-relevant risk rather than noise — issue 07's script should specifically eyeball background-tab activation state and a >30-resource restore, not just the notice text.
```

**Rationale for HOLD over PASS:** every one of the 6 deferred stories is
genuinely `qa-manual` per the PRD's own verification mode — this is not an
automated-gate gap the codebase could close, and `STATE.md` already records
`blocked-by: issue 07 (ready-for-human)`. Rubber-stamping `PASS` here would
authorize `L4.ship` on zero real-world evidence for per-tab skip reasons,
password/form-page refusal, tab-close resilience, full restart/re-entry,
selective-restore's background-tab claim, and unpaired-Runtime recovery —
exactly the class of claim this feature's five-wave history shows the
static gate cannot catch alone. **Rationale for HOLD over BLOCK:** none of
the 6 gaps is an unknown or neglected defect — each has a scoped, tracked,
`ready-for-human` issue (07) whose entire job is to produce this evidence,
and the gap is recorded, not silent. That is precisely the "known,
recoverable, needs explicit sign-off to proceed anyway" shape HOLD exists
for, not the "stop, no override path" shape of BLOCK. **HOLD requires an
explicit founder override (`AskUserQuestion`: "authorize L4.ship despite 6
qa-manual stories with no `qa/` evidence, pending issue 07?") before
`L4.ship` proceeds.**

## Scope (waves 1–5, preserved below unchanged)

Wave 1 (US-14, US-08), wave 2 (US-01, US-02, US-03), wave 3 (US-04,
US-05, US-06, US-07), wave 4 (US-11), and wave 5 (US-12) were verified in
earlier runs and are preserved below unchanged — this pass did not
re-derive their per-criterion evidence, only re-confirmed freshness (see
above) and re-ran the full live test/check suite. The remaining 3 stories
(US-09, US-10, US-13) now have first verdicts in the roll-up above.

## Wave 1 — verified this run

### US-14 — No new permissions; unused `tabGroups` is removed

PRD text (verbatim): "As a person auditing what Dunton can touch, I want this
feature to request no new Chrome permission and to drop the
declared-but-unused `tabGroups` optional permission, so that the permission
posture only shrinks."

- verification (PRD): `unit` — command `npm run check` (extension invariants) + `npm test`
- Mode exercised: yes, live run this session (`runMode: strict`)

| # | Acceptance criterion (verbatim clause) | Evidence | Result |
| - | --- | --- | --- |
| 1 | "`tabGroups` is absent from the extension manifest's `optional_permissions`" | `apps/dunton/apps/extension/manifest.json:14-16` — `"optional_permissions": ["tabs"]`, no `tabGroups`. Enforced by `apps/dunton/scripts/check.mjs:20`: `assert.ok(!(manifest.optional_permissions ?? []).includes("tabGroups"), ...)`. Ran live: `cd apps/dunton && npm run check` → `Dunton MVP static checks passed.` exit 0. | PASS |
| 2 | "the manifest requests no permission beyond the Chrome MVP posture table" | `apps/dunton/scripts/check.mjs:18-19` — asserts no `debugger` permission and no persistent `host_permissions`, part of the same `npm run check` invocation above. Live run, same exit 0. | PASS |
| 3 | "re-adding `tabGroups` later is an explicit permission-posture change with its own review" | Structural guard, not a runtime behavior: `check.mjs:20`'s assertion message states the rationale explicitly ("re-adding it is an explicit permission-posture change with its own review (project-continuity-loop US-14)") — the negative assertion is what forces that review to happen, since CI/`npm run check` fails the moment `tabGroups` reappears. Verified the assertion exists and is exercised (criterion 1's run). | PASS (guard verified present + exercised) |

Full-suite corroboration: `npm test` (full run, see US-08 below) also passed
with no `tabGroups`-related failures.

**US-14 verdict: 3/3 criteria evidenced, live-run this session. PASS.**

### US-08 — A rejected or failed capture writes nothing

PRD text (verbatim): "As a person whose capture fails, I want the Project
left exactly as it was, so that an error message always means no partial
Project write happened."

- verification (PRD): `unit` — command `npm test` (store crash-injection atomicity tests)
- Mode exercised: yes, live run this session (`runMode: strict`)

Live run: `cd apps/dunton && npm test` → `node --test ... packages/project-store/test/portable-project-store.test.mjs ...` → `# tests 33 / # pass 33 / # fail 0` (full command output captured this session; all 12 `US-08`-marked tests below are inside that 33).

| # | Acceptance criterion (verbatim clause) | Evidence (test file:line, test name) | Result |
| - | --- | --- | --- |
| 1 | "the store follows the §6 commit order — validate fully before any I/O; compute the complete post-state in memory; replace the resources file via write-temp-then-rename (replacing append); then manifest, then events" | `captureResources` at `packages/project-store/src/portable-project-store.js:150`. Tests: `test/portable-project-store.test.mjs:40` "rejects the whole capture request with per-source reasons and writes nothing"; `:72` "an empty capture request is rejected before any I/O" (validates before I/O); `:183` "sequential captures preserve earlier records, parse line-by-line, and leave no temp files" (confirms the write-temp-then-rename shape). All ok in live run. | PASS |
| 2 | "Injected failure at any step before the rename leaves the resources file byte-identical" | `test/portable-project-store.test.mjs:92` "a failure injected before the rename leaves every store file byte-identical" — live run: `ok 9`. Also `:117` "a crash between the temp write and the rename leaves the canonical file untouched" — `ok 10`. | PASS |
| 3 | "a crash after the rename leaves complete valid resource state (stale manifest/missing events are an audit gap, never corruption)" | `test/portable-project-store.test.mjs:204` "a crash after the rename leaves complete resource state; a manifest failure never fails a committed capture" — `ok 14`. `:246` "an event-append failure after the rename is an audit gap, not a capture failure" — `ok 15`. `PostCommitDurabilityError` class defined at `portable-project-store.js:40`. | PASS |
| 4 | "any error returned to the extension implies the rename did not complete" | Composite of criterion 2 (pre-rename failures return errors: tests `ok 9`, `ok 10`) and criterion 3 / test `:270` "a directory-fsync failure after the canonical rename still reports capture success (Q7 vs §6)" — `ok 16` (post-rename durability failure reports success with `durability: { synced: false, reason }`, never an error). Together these pin: error ⇒ rename didn't happen; rename happened ⇒ never an error. | PASS |
| 5 | "If any source in a request fails Runtime validation, the whole request is rejected with per-source reasons" | `CaptureRejectedError` class at `portable-project-store.js:23`. Test `:40` "rejects the whole capture request with per-source reasons and writes nothing" — `ok 7`; `:143` "capturing into a missing Project writes nothing" — `ok 11`; `:162` "a torn resources file from a legacy partial append fails loud and is never replaced" — `ok 12`. | PASS |

Supporting evidence (Q7 fsync, cited in the delivered-code description, not a
separate PRD criterion but underpins criteria 2-4): `test/portable-project-store.test.mjs:301`
"writeNdjsonAtomic fsyncs the temp fd before the rename and the directory
after (Q7)" — `ok 17`; `:322` "writeJsonAtomic fsyncs the temp fd before the
rename and the directory after (Q7)" — `ok 18`. Helper functions at
`portable-project-store.js:520` (`writeJsonAtomic`) and `:536`
(`writeNdjsonAtomic`).

**US-08 verdict: 5/5 criteria evidenced, live-run this session. PASS.**

## Wave 2 — verified this run

### US-01 — Runtime independently rejects sensitive capture targets

PRD text (verbatim): "As a person capturing pages, I want the Runtime itself
to reject internal, authentication, payment, administrative, and
token-query capture targets, so that a compromised or buggy extension can
never make the Runtime store a sensitive URL."

- verification (PRD): `unit` — command `npm test` + `npm run check`;
  `npm run sync:extension` after the protocol change
- Mode exercised: yes, live run this session (`runMode: strict`)

| # | Acceptance criterion (verbatim clause) | Evidence | Result |
| - | --- | --- | --- |
| 1 | "a `resources.capture` request whose source URL hits the shared policy (non-http/https scheme, sensitive host, prohibited path pattern `login\|signin\|signup\|account\|billing\|checkout\|payment\|admin`, token-like query key, or length bound) is rejected by Runtime normalization with a per-source reason" | `packages/protocol/src/runtime-protocol.js:21-38` (`CAPTURE_URL_POLICY` rule table), `:49` (`evaluateCaptureUrl`). Test `packages/protocol/test/runtime-protocol.test.mjs:68` "the shared capture-URL policy accepts and rejects by rule class" — live run `ok 27`: covers `url_scheme` (`chrome://settings`, `file://...`, `about:blank`), `url_sensitive_host` (`accounts.google.com`, `PayPal.com`), `url_prohibited_path` (`/login`, `/account/settings`, `/sign-in`, `/admin`), `url_token_query` (`?code=`, `?ACCESS_TOKEN=`), `url_too_long` (8192+ chars). | PASS |
| 2 | "with the extension's pre-flight bypassed ... rejected ... and nothing is written" | `packages/project-store/test/portable-project-store.test.mjs:392` "the store independently rejects policy-violating sources with per-source reasons and writes nothing" — live run `ok 20`: calls `store.captureResources` directly (no extension pre-flight in the call path), asserts per-source `{index, reason}` = `[{1,url_scheme},{2,url_sensitive_host},{3,url_prohibited_path},{4,url_token_query}]` for a mixed batch, and asserts `resources.ndjson` / `project.json` / `events.ndjson` are byte-unchanged before vs. after. | PASS |
| 3 | "The policy lives once in the shared protocol module and is applied to every source." | Single `CAPTURE_URL_POLICY` const + single `evaluateCaptureUrl` function in `runtime-protocol.js`, consumed by `normalizeCapturedSource` (protocol layer, test `runtime-protocol.test.mjs:157` "runtime normalization applies the shared URL policy to every capture source" — `ok 31`) and by the store's per-source aggregation (test 2 above, `ok 20`). Single-sourcing into the extension: `scripts/check.mjs:37` asserts byte-equality between `packages/protocol/src/runtime-protocol.js` and `apps/extension/vendor/runtime-protocol.js` — ran live this session: `npm run check` → `Dunton MVP static checks passed.` (exit 0); independently confirmed with `diff` on the two files (no output, identical). | PASS |

Founder decision 2026-08-21 (credentials stripped, not rejected) — supporting
evidence, not a separate PRD clause: `runtime-protocol.test.mjs:110` "a
credentialed URL captures with userinfo stripped and converges on the
credential-free identity" — `ok 28`; store-level
`portable-project-store.test.mjs:428` "a credentialed URL captures
successfully, stores no userinfo, and converges on the credential-free
identity" — `ok 22`.

**US-01 verdict: 3/3 criteria evidenced, live-run this session. PASS.**

### US-02 — Extension pre-flight gives immediate per-tab skip reasons

PRD text (verbatim): "As a person capturing selected tabs, I want ineligible
tabs marked `skipped` with a reason before anything is sent, so that I get
instant feedback instead of a round-trip rejection."

- verification (PRD): `qa-manual` — command `npm run sync:extension` +
  `npm run check`; result recorded in `qa/`
- Mode exercised: partially. The "same vendored module" premise is checkable
  and was checked live; the actual in-browser per-tab skip behavior requires
  the real extension runtime and was **not** exercised here.

| # | Acceptance criterion (verbatim clause) | Evidence | Result |
| - | --- | --- | --- |
| 1 | "selecting a mix of eligible and ineligible tabs ... shows per-tab `skipped` reasons from the same vendored URL-policy module the Runtime enforces" | Vendoring premise: `apps/extension/vendor/runtime-protocol.js` is byte-identical to `packages/protocol/src/runtime-protocol.js` — asserted live by `npm run check` (`scripts/check.mjs:37`, exit 0 this session) and confirmed with `diff` (no output). The rendering itself — `apps/extension/service-worker.js:101-124` builds `skipped: [{title, reason}]` via `evaluateCaptureUrl` (used at lines 64, 108, 110); `apps/extension/sidepanel.js:203-206` renders it. No unit test exists for this path — confirmed via `find apps/extension -iname "*test*"` (no matches); it only runs against `chrome.tabs`/`chrome.scripting` in a real unpacked extension. **Cannot be satisfied here — deferred to issue 07.** | DEFERRED (qa-manual) |
| 2 | "only eligible sources are sent" | Same code path (`service-worker.js:101-131` excludes `skipped` tabs from the sources sent to `captureResources`). Requires the same real-runtime observation. **Deferred to issue 07.** | DEFERRED (qa-manual) |

No `qa/manual-log.md` exists yet for this feature (checked: no `qa/`
directory under the feature folder). Expected — issue 07 (restart-reentry-qa)
is a later wave and has not run.

**US-02 verdict: 0/2 criteria evidenced this run (both genuinely `qa-manual`
per the PRD), 2 deferred to issue 07. Does not block `overall:`.**

### US-03 — Form-heavy and password pages are refused at the extractor; cookies and form values are structurally excluded

PRD text (verbatim): "As a person capturing a page, I want password-bearing
or form-heavy pages refused where the DOM is visible, and cookies/form
values to have no protocol field at all, so that sensitive in-page state can
never become Project state."

- verification (PRD): `qa-manual` — command: manual result in `qa/`;
  `npm test` covers the structural no-field assertion
- Mode exercised: partially. The structural (protocol-shape) half is
  unit-tested and evidenced; the extractor DOM-behavior half is `qa-manual`
  and was **not** exercised here.

| # | Acceptance criterion (verbatim clause) | Evidence | Result |
| - | --- | --- | --- |
| 1 | "capturing a page with a password control or more than eight form controls is refused by the extractor (injected only on explicit user action under `activeTab`)" | `apps/extension/service-worker.js:218-227` `extractReadablePage()` reads real `document`/`window`/`HTMLInputElement` globals from the injected page context: `passwordControl \|\| inputs.length > 8` → `{ok:false, reason:"Dunton does not capture form-heavy pages."}`. No unit test exists (no jsdom/Playwright harness under `apps/extension`, confirmed via the same `find` above) — this function only runs inside a real page DOM via `chrome.scripting.executeScript`. **Cannot be satisfied here — deferred to issue 07.** | DEFERRED (qa-manual) |
| 2 | "the capture protocol carries no field that could hold cookies or form values, so their exclusion is structural, not a filter" | `packages/protocol/test/runtime-protocol.test.mjs:193` "capture sources structurally exclude cookies and form values" — live run this session, `ok 34`: builds a source with `cookies`, `formValues`, and `headers.cookie` populated and asserts the normalized output's keys are exactly `["excerpt","language","state","title","trust","url"]` — no cookie/form-value field exists in the shape at all. | PASS |

**US-03 verdict: 1/2 criteria evidenced this run (the structural half, per
the PRD's own declared `npm test` command), 1 deferred to issue 07
(qa-manual, extractor DOM behavior).**

## Wave 3 — verified this run

### US-04 — Re-capturing a page refreshes the existing Resource in place

PRD text (verbatim): "As a person who re-captures a page already in the
Project, I want the existing Resource refreshed rather than duplicated, so
that my working/reference triage survives and the list never fills with
copies."

- verification (PRD): `unit` — command `npm test` (project-store
  dedupe/refresh tests)
- Mode exercised: yes, live run this session (`runMode: strict`)

| # | Acceptance criterion (verbatim clause) | Evidence (test file:line, test name) | Result |
| - | --- | --- | --- |
| 1 | "capturing an existing identity key preserves `resource_id`, `created_at`, and stored `state`" | `packages/project-store/test/portable-project-store.test.mjs:482` "re-capturing an existing identity key refreshes the Resource in place" (`// @story dunton/project-continuity-loop/US-04`) — live run this session, part of the 65-test pass: asserts `record.resource_id === first.captured[0].resourceId` (:522), `record.created_at === "2026-08-21T12:00:01.000Z"` (:525, unchanged across the retry), `record.state === "working"` with the comment "incoming state applies only on first creation" (:527), even though the retry source declared `state: "reference"`. | PASS |
| 2 | "replaces `title`, excerpt, `content_hash`, `locator.captured_at`, and `updated_at`" | Same test, :530-539: `record.title === "Second title"`, `record.provenance.source_fragment === "Second excerpt"`, `record.locator.content_hash` recomputed from the new excerpt, `record.locator.captured_at === "2026-08-21T12:00:02.000Z"`, `record.updated_at === "2026-08-21T12:00:02.000Z"` — all four replaced fields asserted against the retry's timestamp/content, not the first capture's. | PASS |
| 3 | "appends a `resource.recaptured` event" | Same test, :546-548: filters `events` for `type === "resource.recaptured"`, asserts exactly one, targeting the record's `resource_id`; :548 also asserts exactly one `resource.captured` event total (the first capture only) — refresh never re-emits `captured`. | PASS |
| 4 | "reports the source outcome as `refreshed` (first capture reports `created`)" | Same test: :502-504 first capture → `first.captured[0].outcome === "created"` and `first.outcomes === [{index:0, outcome:"created", resourceId}]`; :541-543 retry → `retry.captured[0].outcome === "refreshed"` and matching `outcomes`. | PASS |
| 5 | "records `identity_url` and `url_norm: 1` under `extensions[\"x-dunton.capture\"]`" | `portable-project-store.test.mjs:465` "a first capture records identity_url and url_norm under x-dunton.capture and keeps the navigable URL order" (`// @story .../US-04`) — asserts `record.extensions["x-dunton.capture"].identity_url === "https://example.com/read?a=1&b=2"` and `.url_norm === 1`, while `record.locator.url` keeps the original, unsorted query order (identity is a separate value from the navigable URL). | PASS |
| 6 | "Retrying a possibly-committed capture yields `refreshed`, never a duplicate" | `portable-project-store.test.mjs:554` "retrying a possibly-committed capture yields refreshed, never a duplicate" (`// @story .../US-04`) — captures into an already-seeded store, asserts `outcomes.map(o => o.outcome) === ["refreshed"]` and exactly one line survives in `resources.ndjson`. | PASS |

Supporting evidence beyond the base clause (founder decision 2026-08-21,
"Pre-existing duplicate Resources heal on write" — not a separate PRD
criterion but the same refresh-in-place guarantee extended to a harder
pre-existing-corruption case): `portable-project-store.test.mjs:751`
"pre-existing duplicate rows for one identity collapse to the oldest row on
re-capture, and unrelated rows are undisturbed" and `:777` "collapsing
pre-existing duplicates emits exactly one resource.merged event naming every
dropped id and the survivor" — both pass live this session (oldest
`resource_id`/`created_at` survive, unrelated rows byte-preserved, one
`resource.merged` event names both dropped ids).

**US-04 verdict: 6/6 criteria evidenced, live-run this session. PASS.**

### US-05 — Resource identity is Project-scoped

PRD text (verbatim): "As a person working in several Projects, I want the
same page captured into two Projects to remain two independent Resources,
so that each Project stays a self-contained work boundary."

- verification (PRD): `unit` — command `npm test`
- Mode exercised: yes, live run this session (`runMode: strict`)

| # | Acceptance criterion (verbatim clause) | Evidence (test file:line, test name) | Result |
| - | --- | --- | --- |
| 1 | "two captures with equal identity keys but different `project_id` create two Resources" | `portable-project-store.test.mjs:638` "the same identity key captured into two Projects stays two Resources" (`// @story .../US-05`) — captures the identical `validSource()` into two separately created Projects; asserts `second.outcomes[0].outcome === "created"` (not `refreshed`) and `first.captured[0].resourceId !== second.captured[0].resourceId`. | PASS |
| 2 | "sameness holds only for same `project_id` **and** equal identity keys" | Same test, loop over `[left.projectId, right.projectId]`: each Project's `resources.ndjson` has exactly 1 line — confirming the two captures never merged into either Project's file. | PASS |
| 3 | "normalization v1: lowercase scheme/host, default port stripped, tracking params dropped, remaining query sorted for identity only, path untouched" | `packages/protocol/test/runtime-protocol.test.mjs:341` "identity normalization v1 follows the §2 rule table" (`// @story .../US-05`) — table-driven, asserts `IDENTITY_URL_NORM_VERSION === 1` then each rule: scheme/host lowercased with path case untouched, port 80/443 stripped (8443 kept), `utm_*` + fixed tracking-key set (`gclid`, `fbclid`, `msclkid`, `wbraid`, `gbraid`, `mc_eid`, `igshid`, `twclid`) dropped case-insensitively, remaining params sorted by name (ties keep order), trailing slash/path case preserved. `runtime-protocol.test.mjs:378` "identity sorting never rewrites the navigable URL" (`// @story .../US-05`) additionally confirms the sort is identity-only — `evaluateCaptureUrl(...).url` keeps the original param order while `computeIdentityUrl` sorts. | PASS |

**US-05 verdict: 3/3 criteria evidenced, live-run this session. PASS.**

### US-06 — Duplicate tabs in one capture collapse to a single Resource

PRD text (verbatim): "As a person capturing selected tabs, I want duplicate
URLs inside one batch collapsed before writing, so that one action never
creates same-page copies."

- verification (PRD): `unit` — command `npm test`
- Mode exercised: yes, live run this session (`runMode: strict`)

| # | Acceptance criterion (verbatim clause) | Evidence (test file:line, test name) | Result |
| - | --- | --- | --- |
| 1 | "a capture batch containing two sources with equal identity keys writes one Resource (last occurrence wins)" | `portable-project-store.test.mjs:568` "duplicate identity keys inside one request collapse to the last occurrence and still report each source's outcome" (`// @story .../US-06`) — batch of 3 sources, sources 0 and 2 share an identity (tracking param + order differ); asserts the resources file has 3 lines total (seed + 2 distinct), the surviving record's `title === "Last tab"` (source 2's content), and no record carries `title === "First tab"` (source 0's content). | PASS |
| 2 | "the response still reports each source's outcome" | Same test: `result.outcomes` is `[{index:0,outcome:"created"},{index:1,outcome:"created"},{index:2,outcome:"created"}]` — the collapsed source (index 0) still gets its own outcome entry, and `result.outcomes[0].resourceId === result.outcomes[2].resourceId` (both point at the one written Resource). | PASS |

Supporting evidence (collapse against an *already-committed* Resource, not
just an in-batch pair — same criterion, harder case):
`portable-project-store.test.mjs:601` "an in-batch duplicate of an
already-captured page collapses and refreshes — one refresh, one event"
(`// @story .../US-06`) — two duplicate sources against a pre-seeded
Resource write in place, both `outcomes` report `refreshed` with the seed's
`resourceId`, and exactly one `resource.recaptured` event fires (never one
per duplicate source).

**US-06 verdict: 2/2 criteria evidenced, live-run this session. PASS.**

### US-07 — A page's declared canonical tag never merges Resources or changes restore

PRD text (verbatim): "As a person capturing untrusted web pages, I want a
page's `<link rel=\"canonical\">` treated as provenance only, so that an
attacker-controlled tag can never merge two of my Resources or redirect what
restore opens."

- verification (PRD): `unit` — command `npm test`
- Mode exercised: yes, live run this session (`runMode: strict`)

| # | Acceptance criterion (verbatim clause) | Evidence (test file:line, test name) | Result |
| - | --- | --- | --- |
| 1 | "two pages with different navigable URLs but identical declared canonical URLs remain distinct Resources" | `portable-project-store.test.mjs:661` "identical declared canonical URLs never merge Resources, and restore opens locator.url" (`// @story .../US-07`) — two sources at different `url`s (`/post-a`, `/post-b`) both declaring `canonicalUrl: "https://example.com/canonical"`; asserts `result.outcomes.map(o => o.outcome) === ["created", "created"]` — never a merge into one Resource. | PASS |
| 2 | "restoration opens `locator.url`, never `locator.canonical_url`" | Same test: `store.restoreWorkingSet(projectId)` output's `url`s include `post-a` and `post-b` but never `https://example.com/canonical`. | PASS |
| 3 | "the canonical URL is kept only when same-origin and sanitized" | Same test (positive case): both records' `locator.canonical_url === "https://example.com/canonical"` since it is same-origin (asserted `canonicals.length === 2`). Negative case (already evidenced live this session under wave 2 US-01, same shared mechanism `retainCanonicalUrl`): `runtime-protocol.test.mjs:132` "a declared canonical URL is retained only when policy-clean and same-origin" and `:171` "a policy-violating or cross-origin canonical URL is dropped by normalization, never fatal" — cross-origin, query-bearing, and unparsable canonical URLs all resolve to `undefined`. Store-level cross-origin drop also pinned at `portable-project-store.test.mjs:461` (`record.locator.canonical_url === undefined, "cross-origin canonical dropped"`). | PASS |

**US-07 verdict: 3/3 criteria evidenced, live-run this session. PASS.**

## Wave 4 — verified this run

### US-11 — Window bindings reset each browser session

PRD text (verbatim): "As a person reopening Chrome, I want window bindings
cleared at browser startup, so that a reused Chrome window id can never
silently preselect the wrong Project. Bindings remain advisory device-local
pointers stored beside — never inside — Project folders; a stale binding
(missed `onStartup`) is a visible UX defect only, because the panel always
shows the bound Project's name and every capture writes only to the
explicitly named, Runtime-validated Project."

- verification (PRD): `runtime-boundary` — command `npm run selftest:runtime`
  (new Native Messaging request); `npm run sync:extension` + commit the
  vendored copy; `npm test`
- Mode exercised: yes — this is the one PRD story in the feature declared
  `runtime-boundary` rather than `unit`. Architecture §9 names
  `selftest:runtime` as the required check for `views.reset_bindings`, so
  the real spawned Native Messaging host process is exercised live this
  session, not just an in-memory `RuntimeService.handle()` call. See the
  distinction drawn per-criterion below.

| # | Acceptance criterion (verbatim clause) | Evidence | Result |
| - | --- | --- | --- |
| 1 | "on `chrome.runtime.onStartup` the extension sends `views.reset_bindings`" | `apps/extension/service-worker.js:15-25` registers `chrome.runtime.onStartup.addListener(() => { requestRuntime("views.reset_bindings").catch(() => undefined); })`. Unit-evidenced: `packages/protocol/test/runtime-protocol.test.mjs:361` "importing the service worker registers exactly one onStartup listener" and `:369` "the onStartup handler resets bindings by sending a views.reset_bindings request to the Runtime" — asserts `request.type === "views.reset_bindings"`, `hostName === NATIVE_HOST_NAME`, `payload === {}`. **Caveat: these tests invoke the captured `onStartupHandler()` directly** — they prove the wiring sends the right request but do **not** prove Chrome itself fires `onStartup` on a real browser restart. That trigger is unverifiable without a real browser relaunch; no such harness exists here. | PASS (wiring only — unit-evidenced) |
| 2 | "the Runtime atomically clears `windowBindings` in device state (temp-then-rename)" | Unit: `packages/project-store/test/portable-project-store.test.mjs:158-169` `resetWindowBindings()` calls `writeJsonAtomic` (same temp-then-rename+fsync helper as `bindWindow`, §6). Tests `:995` "resetWindowBindings clears every window binding atomically" (asserts `device-state.json === {version:1, windowBindings:{}}` and no `.tmp` leftovers), `:1019` "...succeeds when device-state.json is missing or corrupt" (heals without reading first), `:1041` "...replaces legacy-shaped device state wholesale". **Runtime-boundary: `npm run selftest:runtime`** (live this session, real spawned `dunton-runtime-host.mjs` process, real length-prefixed Native Messaging framing) — sequence: `projects.create` → `views.bind_project {windowRef:"42"}` → confirm bound via `views.get_binding` → `views.reset_bindings` (`reset.ok === true`, `reset.data.reset === true`) → `views.get_binding {windowRef:"42"}` returns `binding: null`. This is the architecture-§9-named check and is genuine end-to-end evidence across the real host boundary, not merely unit-level. | PASS (unit + runtime-boundary) |
| 3 | "a fresh browser session starts unbound" | Same `selftest:runtime` run: post-reset `views.get_binding` returns `null` — the store genuinely starts unbound after a reset. Live output this session: `Native Messaging host self-test passed.` (exit 0). | PASS (runtime-boundary) |
| 3b | "...and the person re-enters by explicit Project selection" | Structural, not newly tested: `bindWindow` (the only path that sets a binding) is only ever invoked from the panel's explicit Project-select action (`apps/extension/sidepanel.js`) — there is no automatic-rebind code anywhere in `service-worker.js` or `portable-project-store.js` that would repopulate a binding after reset. Confirmed by inspection; no dedicated regression test exists for the negative claim ("nothing auto-rebinds"). | PASS (inspection, not test-backed) |
| 4 | "Bindings remain advisory device-local pointers stored beside — never inside — Project folders" | `packages/project-store/src/portable-project-store.js:63-65`: `this.projectsDirectory = path.join(dataDirectory, "projects")` and `this.deviceStatePath = path.join(dataDirectory, "device-state.json")` — siblings under the device root, `device-state.json` is never written under a Project's own directory. Structural, confirmed by reading the constructor; no dedicated test asserts path shape beyond the existing reset tests writing/reading `device-state.json` at the root. | PASS (inspection) |
| 5 | "a stale binding (missed `onStartup`) is a visible UX defect only, because the panel always shows the bound Project's name and every capture writes only to the explicitly named, Runtime-validated Project" | `apps/extension/sidepanel.js:467` `renderProjectSelect(boundProjectId)` always renders the bound Project as the selected option — a stale binding shows the wrong (but real) Project name, never a silent misdirect. "Every capture writes only to the explicitly named, Runtime-validated Project" is the same guarantee already evidenced under wave 2 US-01 (Runtime independently validates every `resources.capture` source by `projectId`, `runtime-protocol.test.mjs:68`, `portable-project-store.test.mjs:392`) and wave 1 US-08 (capture is all-or-nothing, atomic). Not new evidence this wave — cited as the supporting mechanism for this safety clause. | PASS (carried-forward mechanism + inspection) |

Vendoring premise (part of the PRD's declared command list): `diff
apps/extension/vendor/runtime-protocol.js
packages/protocol/src/runtime-protocol.js` — live this session, no output
(byte-identical). `npm run check` → `Dunton MVP static checks passed.` (exit
0), which enforces this same byte-equality per `scripts/check.mjs:37`.

**US-11 verdict: 5/6 criteria (with 3b split out) evidenced this run — 2
runtime-boundary (criteria 2 partial + 3), 3 unit/structural (1, 3b's
inspection, 4, 5's inspection half). The one irreducible gap: nothing here
proves Chrome's real `onStartup` event actually fires on a physical browser
restart — every test invokes the captured handler or the Runtime request
directly. That gap is architecturally unverifiable outside a real browser
relaunch and is not treated as a failure — the PRD's own declared
verification commands (`selftest:runtime`, `npm test`) do not include a
real-browser-restart harness. PASS.**

## Wave 5 — verified this run

### US-12 — Restore opens only the Working Set subset the person selected

PRD text (verbatim): "As a returning person, I want restore to present the
Working Set as a preselected checklist and open only what I confirm, so
that re-entry never floods me with tabs I did not ask for."

- verification (PRD): `qa-manual` — command: manual result in `qa/`
- Mode exercised: **not the PRD-declared command.** `qa/manual-log.md` does
  not exist in this feature (checked this session — no file). No checkbox
  entry has ever been recorded for US-12, so the PRD's own declared
  verification ("manual result in `qa/`") has not been satisfied. Separately,
  this wave committed a new rendered-Chromium suite —
  `apps/extension/test/sidepanel-restore.test.mjs` (9 scenarios, S1–S9,
  `@story dunton/project-continuity-loop/US-12`) — that drives the real
  `sidepanel.html` + `sidepanel.js` in headless Chromium against a stubbed
  `chrome.*`, wired into the `npm test` script. Run live this session:
  `npm test` → `# tests 83 / # pass 83 / # fail 0 / # skipped 0` (up from 73
  after wave 4; the 10 new tests are the outer US-12 test plus its 9
  subtests). `npm run check` also run live this session: `Dunton MVP static
  checks passed.` This automated evidence is real and strong for the
  mechanism it covers, but **it is not the PRD's declared verification
  command** — unlike US-03 (wave 2), whose PRD `command:` line explicitly
  states `npm test covers the structural no-field assertion` for one half
  of its acceptance criterion, US-12's PRD entry names only `manual result
  in qa/` with no such split. Absent a PRD edit authorizing that split (out
  of scope for this skill — it does not modify the PRD), every clause below
  is treated as still-qa-manual and deferred, with the automated evidence
  cited as strong supporting de-risking, not as a substitute pass.

| # | Acceptance criterion (verbatim clause) | Evidence | Result |
| - | --- | --- | --- |
| 1 | "the panel shows the returned Working Set (≤30) as a preselected checklist" | Rendered evidence: scenario **S1** (`sidepanel-restore.test.mjs:99`) opens the picker on 3 resources, asserts `.tab-choice` count === 3 and `input:checked` count === 3 (fully preselected). **Gap: the "≤30" cap itself is not exercised by any test.** No scenario supplies more than 3 resources; the cap is enforced twice in source — `packages/project-store/src/portable-project-store.js:356` `restoreWorkingSet()` `.slice(0, 30)` and, redundantly, `apps/extension/service-worker.js:150` `openResources()` `.slice(0, 30)` — but neither slice is asserted by a test with a >30-length input. Source-confirmed only. | DEFERRED (qa-manual) — mechanism partially de-risked; ≤30 truncation unevidenced by any test |
| 2 | "deselecting entries and confirming opens exactly the confirmed subset, as background tabs, on explicit action" | **"Exactly the confirmed subset" — strongly evidenced, not over-claimed.** S1 unchecks row 2 of 3, confirms, and asserts on the *actual message sent to the worker*: `call.resources.map(entry => entry.url)` deep-equals `["https://a.test/1","https://c.test/3"]` — a message-level assertion, not merely a notice-text check. S4 (`:163`) additionally proves withheld (URL-policy-blocked) rows never reach the worker; S5 (`:187`) proves confirming with nothing checked sends no `browser.open_resources` message at all. "On explicit action" — S1–S5 all show no `browser.open_resources` call fires before the confirm button is clicked. **"As background tabs" — this is the one sub-clause that IS over-claimed by the suite as written.** The suite stubs `chrome.runtime.sendMessage` entirely, so it never reaches `service-worker.js`'s real handler; the only signal for "background tabs" is the hardcoded notice string `"Opened N saved page(s) in background tabs."` (`sidepanel.js:340`), which the suite pattern-matches via `assertNotice`. The actual mechanism — `service-worker.js:153` `chrome.tabs.create({ url, active: false })` — is never exercised by this suite or any other committed test; it is source-confirmed only. A future edit that flipped `active: false` to `active: true` while leaving the notice string untouched would pass every test in this file. | DEFERRED (qa-manual) — "confirmed subset" sub-clause strongly evidenced; "background tabs" sub-clause is an over-claim risk (notice-text only, real `chrome.tabs.create` call untested) |
| 3 | "Selection is View-local: `projects.restore_working_set` stays a pure read and restore writes nothing" | **Not exercised by any test.** No scenario asserts that toggling a checkbox sends zero messages, and no snapshot-based purity test exists for `restoreWorkingSet()` (contrast wave 1's US-08 pattern, `portable-project-store.test.mjs` `snapshotAll`/"writes nothing" tests, which this story's PRD text explicitly echoes but no equivalent test was written for it). Source-confirmed instead: `packages/project-store/src/portable-project-store.js:347-357` `restoreWorkingSet()` calls only `readManifest` + `readNdjson`, no write helper; `apps/extension/sidepanel.js:233-286` `showRestorePicker()`/`renderRestoreChoices()` send exactly one `runtime.request` (`projects.restore_working_set`) per picker-open and no message at all on checkbox toggle (plain DOM `checkbox.checked` state). Both claims read true on inspection but neither is pinned by a regression test. | DEFERRED (qa-manual) — architecturally true by inspection, no test asserts it |

**US-12 verdict: 0/3 clauses evidenced by the PRD's declared command this
run (all three remain `qa-manual` per the PRD, no `qa/manual-log.md` entry
exists) — deferred to issue 07 in full. This is a materially different
starting point than US-02/US-03's deferrals, though: those two had *no*
automated harness available at all (`find apps/extension -iname "*test*"`
returned nothing in waves 2–3). US-12 now has a committed, live-run,
83/83-passing rendered-Chromium suite that mechanically proves 2 of the 3
clauses' core mechanism (preselection + exact-subset-open + explicit-action
gating) at the message level, and partially de-risks the third by source
inspection. Two concrete residual gaps for issue 07 to specifically check
by hand: (a) the ≤30 truncation behavior with a Working Set actually over
30 resources, and (b) that confirming really opens Chrome tabs inactive
(`active: false`), since no committed test reaches the real
`chrome.tabs.create` call. Does not block `overall:`, consistent with this
feature's established qa-manual-deferral convention (wave 2/3).**

## Later waves — not run

These 3 stories are out of scope for wave 5. Listed for completeness
only; they do not count toward `overall:` and are not marked failed.

| Story | Issue | Status |
| --- | --- | --- |
| US-09 | issue 07 (restart-reentry-qa) | Not run — later wave |
| US-10 | issue 07 (restart-reentry-qa) | Not run — later wave |
| US-13 | issue 07 (restart-reentry-qa) | Not run — later wave |

## Commands run this session (raw evidence)

Wave 1 (earlier run):

```
$ cd apps/dunton && npm run check
> node scripts/check.mjs && node scripts/check-features.mjs
Dunton MVP static checks passed.
Feature contract check passed — 29 charters, 33 decisions.
(exit 0)

$ cd apps/dunton && npm test
> node --test scripts/test/feature-contract.test.mjs scripts/test/validate-dpps.test.mjs \
    packages/protocol/test/runtime-protocol.test.mjs packages/project-store/test/portable-project-store.test.mjs \
    packages/runtime-core/test/runtime-service.test.mjs packages/workshop-core/test/workshop-blueprint.test.mjs \
    packages/installer/test/extension-identity.test.mjs packages/installer/test/native-host-installer.test.mjs
# tests 33
# pass 33
# fail 0
(exit 0)
```

Wave 2 (this run):

```
$ cd apps/dunton && npm run check
Dunton MVP static checks passed.
Feature contract check passed — 29 charters, 33 decisions.
(exit 0)

$ diff apps/extension/vendor/runtime-protocol.js packages/protocol/src/runtime-protocol.js
(no output — files identical)

$ cd apps/dunton && npm test
# tests 50
# suites 0
# pass 50
# fail 0
# cancelled 0
# skipped 0
# todo 0
(exit 0)
```

The test count grew from 33 (wave 1) to 50 (wave 2) — the 17 new tests are
the US-01/US-03 additions in `runtime-protocol.test.mjs` and
`portable-project-store.test.mjs` cited above (`ok 20`–`22`, `ok 27`–`36`).
`find apps/extension -iname "*test*"` returned no matches, confirming the
extension layer (service-worker.js, sidepanel.js) has no unit-test harness —
consistent with the PRD declaring US-02/US-03's DOM/runtime halves
`qa-manual`.

Wave 3 (this run):

```
$ cd apps/dunton && npm test
# tests 65
# suites 0
# pass 65
# fail 0
# cancelled 0
# skipped 0
# todo 0
(exit 0)

$ cd apps/dunton && npm run check
Dunton MVP static checks passed.
Feature contract check passed — 29 charters, 33 decisions.
(exit 0)
```

The test count grew from 50 (wave 2) to 65 (wave 3) — the 15 new tests are
the US-04/US-05/US-06/US-07 additions plus the pre-existing-duplicate-heal
supporting tests, all cited above by `file:line` and test name.

Wave 4 (this run):

```
$ cd apps/dunton && npm test
# tests 73
# suites 0
# pass 73
# fail 0
# cancelled 0
# skipped 0
# todo 0
(exit 0)

$ cd apps/dunton && npm run selftest:runtime
> node apps/runtime/scripts/selftest.mjs
Native Messaging host self-test passed.
(exit 0)

$ diff apps/extension/vendor/runtime-protocol.js packages/protocol/src/runtime-protocol.js
(no output — files identical)

$ cd apps/dunton && npm run check
Dunton MVP static checks passed.
Feature contract check passed — 29 charters, 33 decisions.
(exit 0)
```

The test count grew from 65 (wave 3) to 73 (wave 4) — the 8 new tests are
the US-11 additions: 4 in `portable-project-store.test.mjs` (`resetWindowBindings`
atomic/heal/legacy-replace tests), 2 in `runtime-protocol.test.mjs`
(onStartup-listener wiring + reset_bindings payload normalization/rejection),
1 in `runtime-service.test.mjs` (dispatch boundary), all cited above by
`file:line` and test name. `selftest:runtime` is a separate script, not part
of the `npm test` count, and was run live this session as its own command
per the PRD's declared verification for US-11.

Wave 5 (this run):

```
$ git status --short apps/dunton/apps/extension/
 M apps/dunton/apps/extension/sidepanel.html
 M apps/dunton/apps/extension/sidepanel.js
?? apps/dunton/apps/extension/test/

$ cd apps/dunton && npm test
# tests 83
# suites 0
# pass 83
# fail 0
# cancelled 0
# skipped 0
# todo 0
(exit 0)

$ cd apps/dunton && npm run check
Dunton MVP static checks passed.
Feature contract check passed — 29 charters, 33 decisions.
(exit 0)
```

The test count grew from 73 (wave 4) to 83 (wave 5) — the 10 new tests are
`apps/extension/test/sidepanel-restore.test.mjs`'s outer `test()` plus its 9
`t.test()` subtests (S1–S9), confirmed present in `package.json`'s `test`
script (already wired, not run ad hoc). No `qa/manual-log.md` file exists in
this feature — checked this session (`ls qa/manual-log.md` — no such file) —
so the PRD's declared `qa-manual` command for US-12 has no recorded entry.

## Verdict (wave 5's own conclusion — superseded by the full-surface roll-up at the top of this file)

> Preserved unchanged as the historical record of wave 5's run. **The
> current gate verdict is `overall: HOLD` in the frontmatter and the
> "Full-surface roll-up" section above** — that section supersedes this
> one. Wave 5 scoped its `overall:` to the 11 stories in scope through
> wave 5 and explicitly excluded `qa-manual`-deferred criteria from the
> computation; the full-surface pass above applies the same deferred-count
> but, now that it accounts for issue 07's un-run status and `STATE.md`'s
> `blocked-by: issue 07`, computes `HOLD` rather than `PASS` at the gate.

**overall: PASS** — wave 1 (US-14, US-08), wave 2 (US-01, US-02, US-03),
wave 3 (US-04, US-05, US-06, US-07), wave 4 (US-11), and wave 5 (US-12)
combined. Every non-`qa-manual` acceptance criterion across all five waves
has live evidence from this session's `npm run check`, `npm test` (83/83
passing this run), and — for US-11 specifically, per its `runtime-boundary`
verification mode — `npm run selftest:runtime` (real spawned Native
Messaging host process, bind → reset → `get_binding` returns null). US-02
remains entirely `qa-manual` (2 criteria deferred to issue 07); US-03 still
has 1 of 2 criteria deferred to issue 07 (extractor DOM behavior); **US-12
(new this run) is entirely `qa-manual` per the PRD and all 3 of its
acceptance clauses are deferred to issue 07** — no `qa/manual-log.md` entry
exists for it, so the PRD's own declared command was not satisfied, even
though a new committed rendered-Chromium suite (83/83 passing live this
session) mechanically de-risks most of the underlying mechanism and is
cited in detail in the wave 5 section, including one over-claim risk found
("background tabs" is asserted only via notice text, not the real
`chrome.tabs.create({active:false})` call) and two residual gaps (the ≤30
truncation cap and the real tab-open call are both untested). US-11's one
irreducible gap — that Chrome's real `onStartup` event fires on an actual
browser restart, as opposed to the captured handler being invoked directly
in tests — is not a `qa-manual` deferral (the PRD does not declare it as
such) but is called out explicitly in the wave 4 section as unverifiable
without a real browser relaunch; it does not block `overall:` because every
PRD-declared verification command for US-11 was run live and passed. No
criterion in the non-`qa-manual` set is missing evidence. Deferred
`qa-manual` criteria do not count against `overall:` per the PRD's declared
verification modes. **No earlier wave's evidence is invalidated by wave 5's
picker introduction:** US-07's restore-related evidence (row 2, wave 3 —
"restoration opens `locator.url`, never `locator.canonical_url`") is
asserted directly against `store.restoreWorkingSet(projectId)` at the
store layer, bypassing the UI entirely, and remains true regardless of the
picker sitting on top of it; no earlier wave cited sidepanel.js restore-
button behavior that the new picker contradicts.
