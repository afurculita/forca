---
feature: project-continuity-loop
app: dunton
generated: 2026-08-21T00:00:00Z
wave: 1
total_stories: 14
in_scope_this_wave: 2
pass: 2
fail: 0
missing_evidence: 0
stale_evidence: 0
deferred_qa_manual: 0
overall: PASS
---

# project-continuity-loop — Acceptance matrix (wave 1)

## Scope

This run covers **wave 1 only**: US-14 (issue 01) and US-08 (issue 02). The
remaining 12 stories belong to later waves and are listed below without a
verdict — they do not affect `overall:`.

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

## Later waves — not run

These 12 stories are out of scope for wave 1. Listed for completeness only;
they do not count toward `overall:` and are not marked failed.

| Story | Issue | Status |
| --- | --- | --- |
| US-01 | issue 03 (shared-url-policy) | Not run — later wave |
| US-02 | issue 03 (shared-url-policy); QA evidence in issue 07 | Not run — later wave |
| US-03 | issue 03 (shared-url-policy); QA evidence in issue 07 | Not run — later wave |
| US-04 | issue 04 (project-scoped-identity-dedupe) | Not run — later wave |
| US-05 | issue 04 (project-scoped-identity-dedupe) | Not run — later wave |
| US-06 | issue 04 (project-scoped-identity-dedupe) | Not run — later wave |
| US-07 | issue 04 (project-scoped-identity-dedupe) | Not run — later wave |
| US-09 | issue 07 (restart-reentry-qa) | Not run — later wave |
| US-10 | issue 07 (restart-reentry-qa) | Not run — later wave |
| US-11 | issue 05 (session-scoped-bindings-reset) | Not run — later wave |
| US-12 | issue 06 (working-set-selective-restore) | Not run — later wave |
| US-13 | issue 07 (restart-reentry-qa) | Not run — later wave |

## Commands run this session (raw evidence)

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

## Verdict

**overall: PASS** — both wave-1 stories (US-14, US-08) have every acceptance
criterion evidenced by a live test/command run this session, no criterion
declared `qa-manual` in this wave. No gaps.
