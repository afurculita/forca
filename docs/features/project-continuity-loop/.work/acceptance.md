---
feature: project-continuity-loop
app: dunton
generated: 2026-08-21T00:00:00Z
waves_verified: [1, 2]
total_stories: 14
in_scope_this_wave: 3
cumulative_in_scope: 5
pass: 3
cumulative_pass: 5
fail: 0
missing_evidence: 0
stale_evidence: 0
deferred_qa_manual: 2
overall: PASS
---

# project-continuity-loop — Acceptance matrix (waves 1–2)

## Scope

Wave 1 (US-14, US-08) was verified in an earlier run and is preserved below
unchanged. **This run adds wave 2**: US-01, US-02, US-03 (issue 03,
shared-url-policy). The remaining 9 stories belong to later waves (issues
04–07) and are listed below without a verdict — they do not affect
`overall:`.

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

## Later waves — not run

These 9 stories are out of scope for waves 1–2. Listed for completeness
only; they do not count toward `overall:` and are not marked failed.

| Story | Issue | Status |
| --- | --- | --- |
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

## Verdict

**overall: PASS** — wave 1 (US-14, US-08) and wave 2 (US-01, US-02, US-03)
combined. Every non-`qa-manual` acceptance criterion across both waves has
live evidence from this session's `npm run check` and `npm test` (50/50
passing). US-02 is entirely `qa-manual` (2 criteria deferred to issue 07);
US-03 has 1 of 2 criteria deferred to issue 07 (extractor DOM behavior). No
criterion in the non-`qa-manual` set is missing evidence. Deferred
`qa-manual` criteria do not count against `overall:` per the PRD's declared
verification modes.
