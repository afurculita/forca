---
issue: 04-project-scoped-identity-dedupe
write_paths:
  - apps/dunton/packages/protocol/src/runtime-protocol.js
  - apps/dunton/packages/protocol/test/runtime-protocol.test.mjs
  - apps/dunton/apps/extension/vendor/runtime-protocol.js
  - apps/dunton/packages/project-store/src/portable-project-store.js
  - apps/dunton/packages/project-store/test/portable-project-store.test.mjs
  - apps/dunton/apps/extension/sidepanel.js
  - apps/dunton/apps/extension/sidepanel.css
exclusive_resources:
  - dunton-static-checks-gate
---

# Project-scoped Resource identity: dedupe, refresh, and capture outcomes — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give captured Resources deterministic Project-scoped identity (normalization v1 of the navigable URL) so re-capture refreshes in place, in-batch duplicates collapse to the last occurrence, retries are idempotent, and the capture response reports each source's `created`/`refreshed` outcome (PRD US-04/US-05/US-06/US-07; architecture §2, §8 delta D2).

**Architecture:** One new pure function, `computeIdentityUrl(navigableUrl)`, lands beside the shared URL policy in `packages/protocol/src/runtime-protocol.js` (the single protocol home — `npm run sync:extension` copies exactly that file into the extension vendor copy and `scripts/check.mjs:37` asserts byte-equality, so a second source file would silently never reach the extension). The store's `captureResources` uses it at §6 step 3 to compute the complete post-state in memory: in-batch collapse (last occurrence wins), then a created/refreshed merge against the existing resources — refreshed records replace their row in place, created records append, and the single §6 step-4 atomic whole-file replace commits both. Sameness is structurally Project-scoped: the store reads one Project's `resources.ndjson`, so `project_id` scoping needs no key prefix. Events split into `resource.captured` / `resource.recaptured`; the response gains an `outcome` per captured summary and a per-source `outcomes` array. The sidepanel's capture notice stops counting raw `captured.length` and renders the outcome counts. One Q1-decision addition (founder, 2026-08-21): past a soft threshold of distinct Resources, the result carries an advisory `projectSize` warning — never a rejection — and the notice renders it in a warning style, not success-green.

**Solution category: Clean & elegant** — it fills the seam waves 1–2 left on purpose (the store's own §6 comment says "dedupe lands in issue 04"), reuses the existing response/error/event channels without new plumbing, and the refresh merge is "build the record a fresh capture would produce, then preserve the four §2-pinned fields" — no field-by-field patching logic.

**Tech Stack:** Plain ESM JavaScript (no build step), WHATWG `URL`/`URLSearchParams` (available in MV3 service workers and Node ≥ 22 — the protocol file keeps its "no Chrome, no Node APIs" contract), `node --test` + `node:assert/strict`.

---

## Claim summary

Five of the issue record's `write_paths`, plus two additions:

- `apps/dunton/packages/protocol/src/runtime-protocol.js` — `computeIdentityUrl`, `IDENTITY_URL_NORM_VERSION`, `IDENTITY_TRACKING_QUERY_KEYS`, `PROJECT_RESOURCE_WARNING_THRESHOLD` (Q1 decision — caps and thresholds are single-sourced in the protocol per §5). Nothing else in the file changes.
- `apps/dunton/packages/protocol/test/runtime-protocol.test.mjs` — normalization v1 rule-table tests, identity-only (navigable URL untouched) test, credentials identity-convergence test, threshold single-source pin.
- `apps/dunton/apps/extension/vendor/runtime-protocol.js` — **generated**: written by `npm run sync:extension` (verbatim `copyFile` of the protocol source). Never hand-edited; claimed because the byte-identical copy must land in the same change (`scripts/check.mjs:37`).
- `apps/dunton/packages/project-store/src/portable-project-store.js` — §6 step-3 rewrite (identity computation, in-batch collapse, created/refreshed merge), `refreshResourceRecord`, `toResourceRecord` identity metadata, event split, response `outcomes` and the advisory `projectSize` warning.
- `apps/dunton/packages/project-store/test/portable-project-store.test.mjs` — refresh-in-place, retry-idempotency, in-batch collapse, collapse-and-refresh intersection, Project-scoped sameness, canonical-never-merges, and size-warning threshold tests.
- `apps/dunton/apps/extension/sidepanel.js` — **added beyond the issue record** (dispatch instruction: list any UI surface that must change to show dedupe/refresh outcomes). The capture notice at `sidepanel.js:150` and `:206` renders `Captured ${result.captured.length} page(s)` — after this issue that count is misleading twice over: a refresh is announced as a plain capture, and an in-batch collapse makes "selected 3 tabs, captured 2 pages" look like silent loss. Both sites switch to rendering the outcome counts the response now carries, plus the Q1 advisory size warning when present. **Scheduling caution:** §8 delta D6 (issue 06, Working Set selection checklist) will also touch `sidepanel.js` and likely `sidepanel.css`; this plan cannot share a wave with issue 06's.
- `apps/dunton/apps/extension/sidepanel.css` — **added in rework** (Q1 decision): exactly one rule, `.notice.warning { color: var(--warning); }`. Today only `.notice.error` / `.notice.success` exist (`sidepanel.css:85-86`), and the gate's wave-2 review already noted skip reasons render in success-green — arguably wrong for advisory content; a Project-size warning in green would repeat that mistake. The `--warning` token already exists in both light and dark palettes (`sidepanel.css:11` / `:29`), so no new tokens. Wrapping re-checked for the denser string (wave 2's lesson, by reading not assuming): `.notice` carries `overflow-wrap: anywhere; min-width: 0` (`sidepanel.css:84`, wave 2's fix) and grows vertically as a block, so the added warning sentence wraps instead of overflowing.

**Not touched:** `apps/extension/service-worker.js` — it passes the Runtime response through untouched (`return { ...result, skipped }` at the tab path; the current-page path returns the result directly), and additive response fields need no pass-through change. `packages/runtime-core/src/runtime-service.js` — the delegation seam at `:53-54` forwards payload → store and store result → response, untouched exactly as the issue record states. `scripts/check.mjs` / `scripts/sync-extension-assets.mjs` (already do what this issue needs), `apps/extension/manifest.json`, DPPS schemas, `qa/` (issue 07), and `architecture.md` — a plan may not edit it (Q8 below).

**Exclusive resource `dunton-static-checks-gate`:** Tasks 1–5b hold `npm test` red between their red and green steps (TDD), and Tasks 1 and 5b hold `npm run check` red between editing the protocol source and running `npm run sync:extension` (byte-equality assertion at `scripts/check.mjs:37`). Same declaration the issue-02 and issue-03 plans made for the same gate.

---

## Q1 / Q2 — both closed

**Q2 (merge, version, or refuse?) — settled by architecture §2, cited, proceeding.** §2 "Duplicate handling" is explicit: "Re-capturing an existing identity key **refreshes the Resource in place**", listing exactly which fields are preserved and which are replaced, and mandating "The capture response reports each source's outcome: `created` or `refreshed`." Versioning is not merely unchosen — §2 records it as the *rejected alternative* ("snapshot-per-capture … would need a Resource revision concept the domain model reserves for Artifacts"), with the revisit condition named (a true snapshot `storage_mode`). Refusal was never on the table: both outcomes are successes. §8 delta D2 seeds precisely this: "Identity-key computation, in-batch dedupe, and `created`/`refreshed` outcomes in `captureResources`." The open-questions residue — "the *presentation* of a repeat capture is open" — this plan resolves minimally at the only capture-feedback surface that exists (the sidepanel notice) by rendering the outcomes §2 itself mandates the response to carry: "Captured 2 new pages, refreshed 1 already in this Project." That is presentation of the architecture's own vocabulary, not a new product rule; anything richer (per-resource badges, a captured-list view) has no surface to live on yet and is not invented here.

**Q1 (per-Project cap) — settled by founder decision 2026-08-21: soft warning, never a rejection.** Recorded in `decisions.md`; `open-questions.md` Q1 and Q2 are both closed. No capture is ever refused for Project size; past a threshold the capture result carries a warning the sidepanel surfaces — no hard cap, no new rejection reason anywhere in this plan. Two consequences are implemented here (Tasks 5b and 6): the **counting basis is fixed, not chosen** — since duplicates refresh rather than version (§2), the count is distinct identity keys (Resources) per Project, never capture events; refreshes add no Resource and never move the number. And the **threshold value is proposed by this plan, not escalated again** — `PROJECT_RESOURCE_WARNING_THRESHOLD = 500`, a named protocol constant (rationale in Task 5b; consequences and open cost in the Q1-decision section at the end). Once "soft warning" is chosen the number is deliberately low-stakes and adjustable: a bad guess costs a noisy or a silent warning, not lost work or a failed capture.

## Q8 — where this plan relies on implemented-and-tested behaviour ahead of written spec

Architecture §2 (identity rule) and §5 (capture validation) do not document userinfo stripping. Issue 03 implemented it (founder decision 2026-08-21, `decisions.md`): `evaluateCaptureUrl` strips credentials before the URL becomes `locator.url`, pinned by the protocol test "a credentialed URL captures with userinfo stripped and converges on the credential-free identity" and the store test "a credentialed URL captures successfully, stores no userinfo, and converges on the credential-free identity". **This plan's identity key is a pure function of `locator.url`, so it inherits credential-free identity from the implemented seam, not from §2's text.** Task 1 adds an explicit convergence assertion at the identity level (`computeIdentityUrl` over a credentialed and credential-free capture of the same page yields one key). Likewise, wave 2 disclosed that the WHATWG round-trip lowercases scheme/host, collapses default ports, and normalizes percent-encoding on the *navigable* URL — inherent behaviour §2 does not spell out; normalization v1 leans on the same parser deliberately. The §2/§5 amendment is recorded in `open-questions.md` Q8 as architecture-owned; this plan does not edit `architecture.md`.

## Step 0.5 — grill-with-docs detection result

Detection ran against `AGENTS.md` (workspace + `apps/dunton/AGENTS.md`), the feature `README.md`, `decisions.md`, and `open-questions.md`. Every domain term this plan uses — navigable URL, identity key, normalization v1, declared canonical URL, sameness, refresh-in-place, `created`/`refreshed`, `identity_url`, `url_norm`, `resource.recaptured` — is defined verbatim in architecture §2 and restated in the issue record and PRD US-04..07; the credentials rule is already a recorded decision (2026-08-21). The only new names are code identifiers (`computeIdentityUrl`, `IDENTITY_URL_NORM_VERSION`, the `outcomes` response field) implementing §2's mandated concepts. No glossary conflict, no new decision taken (Q1 is escalated, not decided) → full grill dispatch skipped.

---

## Normalization v1, precisely (each rule cites its authority)

| # | Rule | Implementation | Authority |
|---|------|----------------|-----------|
| 1 | Lowercase scheme and host | Inherent in WHATWG `URL` parse/serialize | §2 v1 step 1 |
| 2 | Strip default port (`:80` http, `:443` https) | Inherent in WHATWG `URL` serialization | §2 v1 step 2 |
| 3 | Fragment already absent | `evaluateCaptureUrl` strips it; `computeIdentityUrl` re-asserts defensively | §2 v1 step 3 |
| 4 | Drop `utm_`-prefixed params and the fixed set `{gclid, fbclid, msclkid, wbraid, gbraid, mc_eid, igshid, twclid}` | Filter over `url.searchParams` entries | §2 v1 step 4; issue AC 1 |
| 5 | Sort remaining query params bytewise — identity only | `URLSearchParams.sort()` on the kept pairs; the navigable URL is never rewritten | §2 v1 step 5 |
| 6 | Path untouched — no trailing-slash or case folding | No path operation anywhere | §2 v1 step 6 |
| 7 | Userinfo absent | `evaluateCaptureUrl` strips it (decision 2026-08-21); re-asserted defensively | decisions.md; Q8 |

**Disclosed v1 interpretations** (deterministic is what matters; `url_norm: 1` exists precisely so these can change with a version bump + migration, which the issue records as out of scope):

- *Tracking-key matching is case-insensitive* (`UTM_SOURCE`, `FBCLID` are dropped like their lowercase forms), consistent with the module's existing case-insensitive `sensitiveQueryKeys` matching. Pinned by a rule-table row.
- *"Bytewise" sort is implemented as `URLSearchParams.sort()`* — stable, by code units of the name, order of equal names preserved (WHATWG spec). Identical to byte order for ASCII names. Pinned by rule-table rows (`?b=2&a=1` → `?a=1&b=2`; `?a=2&a=1` unchanged).
- *The identity string's query re-serializes through `URLSearchParams.toString()`* — percent-encoding may normalize (e.g. space becomes `+`). Same disclosed class as wave 2's WHATWG round-trip; affects only the stored `identity_url` audit value, never `locator.url`.

## File structure

- `packages/protocol/src/runtime-protocol.js` — gains `IDENTITY_URL_NORM_VERSION`, `IDENTITY_TRACKING_QUERY_KEYS`, `computeIdentityUrl`, one private `isTrackingQueryKey` helper, placed directly after `retainCanonicalUrl` (identity work sits beside the URL policy it builds on). The extension's vendored copy gains the function unused — the extension does not dedupe pre-flight; the Runtime is authoritative (§5), and the panel renders outcomes the Runtime returns.
- `packages/project-store/src/portable-project-store.js` — `captureResources` §6 step 3 rewritten; new module-level `refreshResourceRecord`; `toResourceRecord` gains `identityUrl`; the events loop and return statement updated; import list gains `computeIdentityUrl`, `IDENTITY_URL_NORM_VERSION`.
- Test files extend in place, following the existing `// @story` marker convention and the existing `seededStore()`/`validSource()`/`metadataPaths()` helpers.
- `apps/extension/sidepanel.js` — one new pure helper `captureOutcomeSummary`, two call-site edits.

---

### Task 1: `computeIdentityUrl` in the shared protocol module

**Files:**
- Modify: `packages/protocol/src/runtime-protocol.js` (after `retainCanonicalUrl`, before `safeTabLabel`)
- Test: `packages/protocol/test/runtime-protocol.test.mjs`
- Generated: `apps/extension/vendor/runtime-protocol.js` (via `npm run sync:extension`)

All commands in this plan run from `/Users/afurculita/Developer/workspace/apps/dunton`.

- [ ] **Step 1: Write the failing tests** — append to `packages/protocol/test/runtime-protocol.test.mjs`, and add `computeIdentityUrl, IDENTITY_URL_NORM_VERSION` to the import block at the top of the file:

```js
// @story dunton/project-continuity-loop/US-05
test("identity normalization v1 follows the §2 rule table", () => {
  assert.equal(IDENTITY_URL_NORM_VERSION, 1);
  for (const [input, expected] of [
    // 1. lowercase scheme/host; path case untouched
    ["HTTPS://EXAMPLE.com/Path", "https://example.com/Path"],
    // 2. default port stripped; non-default kept
    ["http://example.com:80/a", "http://example.com/a"],
    ["https://example.com:443/a", "https://example.com/a"],
    ["https://example.com:8443/a", "https://example.com:8443/a"],
    // 4. utm_ prefix and the fixed tracking set dropped
    ["https://example.com/read?utm_source=x&utm_campaign=y", "https://example.com/read"],
    [
      "https://example.com/read?gclid=1&fbclid=2&msclkid=3&wbraid=4&gbraid=5&mc_eid=6&igshid=7&twclid=8",
      "https://example.com/read"
    ],
    // v1 interpretation: tracking-key names match case-insensitively
    ["https://example.com/read?UTM_SOURCE=x&FBCLID=y&q=1", "https://example.com/read?q=1"],
    // 5. remaining params sorted by name; equal names keep their order
    ["https://example.com/read?b=2&a=1", "https://example.com/read?a=1&b=2"],
    ["https://example.com/read?a=2&a=1", "https://example.com/read?a=2&a=1"],
    // 6. path untouched: trailing slash and case are significant
    ["https://example.com/read/", "https://example.com/read/"],
    ["https://example.com/READ", "https://example.com/READ"]
  ]) {
    assert.equal(computeIdentityUrl(input), expected, input);
  }
});

// @story dunton/project-continuity-loop/US-05
test("identity sorting never rewrites the navigable URL", () => {
  const evaluated = evaluateCaptureUrl("https://example.com/read?b=2&a=1&utm_source=news");
  assert.equal(evaluated.ok, true);
  assert.equal(evaluated.url, "https://example.com/read?b=2&a=1&utm_source=news",
    "the navigable URL keeps its original parameter order (§2: sort is identity-only)");
  assert.equal(computeIdentityUrl(evaluated.url), "https://example.com/read?a=1&b=2");
});

// @story dunton/project-continuity-loop/US-04
test("a credentialed and a credential-free capture converge on one identity key", () => {
  const credentialed = evaluateCaptureUrl("https://user:secret@example.com/read?q=1#top");
  assert.equal(credentialed.ok, true);
  assert.equal(
    computeIdentityUrl(credentialed.url),
    computeIdentityUrl("https://example.com/read?q=1"),
    "identity inherits userinfo stripping from the sanitize seam (decisions.md 2026-08-21; Q8)"
  );
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test packages/protocol/test/runtime-protocol.test.mjs`
Expected: FAIL — `SyntaxError: The requested module '../src/runtime-protocol.js' does not provide an export named 'IDENTITY_URL_NORM_VERSION'`

- [ ] **Step 3: Implement** — insert into `packages/protocol/src/runtime-protocol.js` directly after the `retainCanonicalUrl` function:

```js
/**
 * §2 — Resource identity, normalization v1. The identity key is a pure,
 * rebuildable function of the sanitized navigable URL (locator.url) plus
 * this version: WHATWG parse/serialize supplies lowercase scheme/host and
 * default-port stripping; fragment and userinfo are already absent from a
 * navigable URL (evaluateCaptureUrl; founder decision 2026-08-21) and are
 * re-asserted here so the function is total over any URL string; tracking
 * query parameters (utm_* prefix + the fixed set below, matched
 * case-insensitively) are dropped and the remainder sorted by name —
 * identity only, the navigable URL keeps its original order; the path is
 * untouched. Changing any of this requires bumping
 * IDENTITY_URL_NORM_VERSION and a stored-metadata migration pass (§2).
 */
export const IDENTITY_URL_NORM_VERSION = 1;

export const IDENTITY_TRACKING_QUERY_KEYS = Object.freeze([
  "gclid", "fbclid", "msclkid", "wbraid", "gbraid", "mc_eid", "igshid", "twclid"
]);

const IDENTITY_TRACKING_QUERY_KEY_SET = new Set(IDENTITY_TRACKING_QUERY_KEYS);

export function computeIdentityUrl(navigableUrl) {
  const url = new URL(navigableUrl);
  url.hash = "";
  url.username = "";
  url.password = "";
  const kept = [...url.searchParams].filter(([name]) => !isTrackingQueryKey(name));
  if (kept.length === 0) {
    url.search = "";
  } else {
    const params = new URLSearchParams(kept);
    params.sort();
    url.search = params.toString();
  }
  return url.toString();
}

function isTrackingQueryKey(name) {
  const lower = name.toLowerCase();
  return lower.startsWith("utm_") || IDENTITY_TRACKING_QUERY_KEY_SET.has(lower);
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test packages/protocol/test/runtime-protocol.test.mjs`
Expected: PASS (all tests, including every pre-existing policy test)

- [ ] **Step 5: Sync the vendored copy, then verify the byte-equality gate**

Run: `npm run sync:extension && npm run check`
Expected: PASS. (Between Step 3 and this step, `npm run check` is red at `scripts/check.mjs:37` — that window is why `dunton-static-checks-gate` is claimed.)

- [ ] **Step 6: Hand off** — report: `packages/protocol/src/runtime-protocol.js`, `packages/protocol/test/runtime-protocol.test.mjs`, `apps/extension/vendor/runtime-protocol.js` (generated) touched; commands from Steps 4–5 green. Do not stage or commit; L3.commit owns the shared Git index.

---

### Task 2: identity metadata recorded on first capture

**Files:**
- Modify: `packages/project-store/src/portable-project-store.js` (`captureResources` step 3; `toResourceRecord`; imports)
- Test: `packages/project-store/test/portable-project-store.test.mjs`

- [ ] **Step 1: Write the failing test** — append to `packages/project-store/test/portable-project-store.test.mjs`:

```js
// @story dunton/project-continuity-loop/US-04
test("a first capture records identity_url and url_norm under x-dunton.capture and keeps the navigable URL order", async () => {
  const { store, projectId } = await seededStore();
  await store.captureResources({
    projectId,
    method: "browser.capture.current_page",
    sources: [validSource({ url: "https://example.com/read?b=2&a=1&utm_source=news" })]
  });
  const lines = (await readFile(metadataPaths(store, projectId).resources, "utf8")).trim().split("\n");
  const record = JSON.parse(lines.at(-1));
  assert.equal(record.locator.url, "https://example.com/read?b=2&a=1&utm_source=news",
    "the navigable URL keeps its original parameter order — identity is a separate value (§2)");
  assert.equal(record.extensions["x-dunton.capture"].identity_url, "https://example.com/read?a=1&b=2");
  assert.equal(record.extensions["x-dunton.capture"].url_norm, 1);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: FAIL — `identity_url` is `undefined` (the extensions block has only `trust` and `language`)

- [ ] **Step 3: Implement.** Three edits to `packages/project-store/src/portable-project-store.js`:

(a) Extend the protocol import at the top of the file:

```js
import {
  computeIdentityUrl,
  evaluateCaptureUrl,
  IDENTITY_URL_NORM_VERSION,
  MAX_CAPTURE_BATCH,
  retainCanonicalUrl
} from "../../protocol/src/runtime-protocol.js";
```

(match the file's existing import — keep whatever names it already pulls; add the two new ones in the file's existing ordering style).

(b) In `captureResources`, at the top of the §6 step-3 block (after `const now = this.now();`), compute the per-source identity keys and pass them through:

```js
    const identities = normalized.map((source) => computeIdentityUrl(source.url));
    const records = normalized.map((source, index) =>
      toResourceRecord({ projectId, source, identityUrl: identities[index], now })
    );
```

(This intermediate shape is replaced by Task 3's full merge; it exists so this task stays a 2-minute, independently green step.)

(c) `toResourceRecord` gains `identityUrl` and records it:

```js
function toResourceRecord({ projectId, source, identityUrl, now }) {
```

and the extensions block becomes:

```js
    extensions: {
      "x-dunton.capture": {
        trust: source.trust,
        language: source.language || null,
        identity_url: identityUrl,
        url_norm: IDENTITY_URL_NORM_VERSION
      }
    }
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: PASS (new test and every pre-existing test — no existing assertion enumerates the extensions block's keys)

- [ ] **Step 5: Hand off** — report paths touched and the green run. `npm run validate:dpps` is not required (§9: identity metadata is an extension-namespaced addition; the resource schema is unchanged).

---

### Task 3: refresh-in-place on re-capture, `resource.recaptured`, and outcomes

**Files:**
- Modify: `packages/project-store/src/portable-project-store.js` (`captureResources` steps 3 and 6, return value; new `refreshResourceRecord`)
- Test: `packages/project-store/test/portable-project-store.test.mjs`

- [ ] **Step 1: Write the failing tests** — append. Note the injectable `clock` (constructor: `{ dataDirectory, clock }`) so preserved-vs-replaced timestamps are distinguishable, and add `createHash` to the test file's `node:crypto` import:

```js
// @story dunton/project-continuity-loop/US-04
test("re-capturing an existing identity key refreshes the Resource in place", async () => {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-dedupe-"));
  let second = 0;
  const store = new PortableProjectStore({
    dataDirectory,
    clock: () => new Date(Date.UTC(2026, 7, 21, 12, 0, second))
  });
  const project = await store.createProject({
    name: "Dedupe", objective: "Prove refresh-in-place.", mode: "project"
  });

  second = 1;
  const first = await store.captureResources({
    projectId: project.projectId,
    method: "browser.capture.current_page",
    sources: [validSource({
      title: "First title", excerpt: "First excerpt", state: "working",
      url: "https://example.com/read?b=2&a=1"
    })]
  });
  assert.equal(first.captured[0].outcome, "created");
  assert.deepEqual(first.outcomes, [
    { index: 0, outcome: "created", resourceId: first.captured[0].resourceId }
  ]);

  second = 2;
  const retry = await store.captureResources({
    projectId: project.projectId,
    method: "browser.capture.current_page",
    sources: [validSource({
      title: "Second title", excerpt: "Second excerpt", state: "reference",
      // same identity: sorted params + a tracking param; different navigable URL
      url: "https://example.com/read?a=1&b=2&utm_source=mail"
    })]
  });

  const paths = metadataPaths(store, project.projectId);
  const lines = (await readFile(paths.resources, "utf8")).split("\n").filter(Boolean);
  assert.equal(lines.length, 1, "refresh writes in place, never a duplicate");
  const record = JSON.parse(lines[0]);

  // §2 preserved:
  assert.equal(record.resource_id, first.captured[0].resourceId);
  assert.equal(record.created_at, "2026-08-21T12:00:01.000Z");
  assert.equal(record.state, "working", "incoming state applies only on first creation");
  // §2 replaced:
  assert.equal(record.title, "Second title");
  assert.equal(record.provenance.source_fragment, "Second excerpt");
  assert.equal(
    record.locator.content_hash,
    `sha256:${createHash("sha256").update("Second excerpt", "utf8").digest("hex")}`
  );
  assert.equal(record.locator.captured_at, "2026-08-21T12:00:02.000Z");
  assert.equal(record.updated_at, "2026-08-21T12:00:02.000Z");
  assert.equal(record.locator.url, "https://example.com/read?a=1&b=2&utm_source=mail",
    "the navigable URL follows the latest capture — identity is unchanged by construction");
  assert.equal(record.extensions["x-dunton.capture"].identity_url, "https://example.com/read?a=1&b=2");

  // outcome + event:
  assert.equal(retry.captured[0].outcome, "refreshed");
  assert.deepEqual(retry.outcomes, [
    { index: 0, outcome: "refreshed", resourceId: record.resource_id }
  ]);
  const events = (await readFile(paths.events, "utf8")).trim().split("\n").map((line) => JSON.parse(line));
  const recaptured = events.filter((event) => event.type === "resource.recaptured");
  assert.equal(recaptured.length, 1);
  assert.equal(recaptured[0].targets[0].entity_id, record.resource_id);
  assert.equal(events.filter((event) => event.type === "resource.captured").length, 1,
    "one captured event for the first capture, none for the refresh");
});

// @story dunton/project-continuity-loop/US-04
test("retrying a possibly-committed capture yields refreshed, never a duplicate", async () => {
  const { store, projectId } = await seededStore(); // seed already captured validSource()
  const retry = await store.captureResources({
    projectId,
    method: "browser.capture.current_page",
    sources: [validSource()]
  });
  assert.deepEqual(retry.outcomes.map((entry) => entry.outcome), ["refreshed"]);
  const lines = (await readFile(metadataPaths(store, projectId).resources, "utf8")).split("\n").filter(Boolean);
  assert.equal(lines.length, 1, "the retry converged on the committed record (US-13 leans on this)");
});
```

*Note for the implementer:* if the `resource.captured` count assertion trips over how many events `createProject`/seeding write, count only capture-typed events exactly as written above — the filter already excludes `project.created`. Adjust the expected number only if the assertion message tells you a different capture-event total exists **before** your change; never loosen the `recaptured.length === 1` assertion.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: FAIL — `lines.length` is 2 (today a re-capture appends a duplicate), and `first.captured[0].outcome` is `undefined`

- [ ] **Step 3: Implement the merge.** In `captureResources`, replace the whole §6 step-3 block (from `const now = this.now();` through `const postState = [...existing, ...records];`, including Task 2's interim `records` mapping) with:

```js
    // §6 step 3 — compute the complete post-state in memory: in-batch dedupe
    // (§2: duplicate identity keys inside one request collapse to the last
    // occurrence) and the created/refreshed merge. Sameness is same
    // project_id + equal identity keys (§2); this store call reads one
    // Project's file, so Project scoping is structural, not a key prefix.
    // Identity is computed from locator.url on the fly for existing records
    // (§2: rebuildable cache-class data) so records captured before this
    // change dedupe correctly without a migration.
    const now = this.now();
    const identities = normalized.map((source) => computeIdentityUrl(source.url));
    const lastSourceByIdentity = new Map();
    identities.forEach((identityUrl, index) => lastSourceByIdentity.set(identityUrl, index));

    const existingRowByIdentity = new Map();
    existing.forEach((resource, row) => {
      if (resource?.kind === "web_page" && typeof resource?.locator?.url === "string") {
        existingRowByIdentity.set(computeIdentityUrl(resource.locator.url), row);
      }
    });

    const postState = [...existing];
    const writeByIdentity = new Map();
    for (const [identityUrl, index] of lastSourceByIdentity) {
      const source = normalized[index];
      const row = existingRowByIdentity.get(identityUrl);
      if (row === undefined) {
        const record = toResourceRecord({ projectId, source, identityUrl, now });
        postState.push(record);
        writeByIdentity.set(identityUrl, { record, outcome: "created" });
      } else {
        const record = refreshResourceRecord({ projectId, existing: postState[row], source, identityUrl, now });
        postState[row] = record;
        writeByIdentity.set(identityUrl, { record, outcome: "refreshed" });
      }
    }
    const affected = [...writeByIdentity.values()];
```

Replace the §6 step-6 events loop body (`for (const record of records) { ... }`) with:

```js
      for (const { record, outcome } of affected) {
        await this.appendEvent(projectId, {
          type: outcome === "refreshed" ? "resource.recaptured" : "resource.captured",
          actor: { type: "user", id: "local-user" },
          targets: [{ entity_type: "resource", entity_id: record.resource_id }],
          payload: {
            method,
            url: record.locator.url,
            trust: "untrusted_web_content"
          }
        });
      }
```

Replace the return statement's `captured` line and add `outcomes`:

```js
    return {
      projectId,
      captured: affected.map(({ record, outcome }) => ({ ...resourceSummary(record), outcome })),
      outcomes: identities.map((identityUrl, index) => {
        const write = writeByIdentity.get(identityUrl);
        return { index, outcome: write.outcome, resourceId: write.record.resource_id };
      }),
      // Q7: a post-commit durability gap must never be silently discarded,
      // even though §6 forbids failing a committed capture over it — so it
      // rides on the result instead of vanishing.
      ...(durabilityFailure ? { durability: { synced: false, reason: durabilityFailure.message } } : {})
    };
```

Also update the now-stale fragment of the §6 steps-5/6 comment: change `(dedupe lands in issue 04)` to `(issue 04's dedupe makes that retry converge on refreshed)` — the surrounding sentence stays as is.

Add the merge helper as a module-level function directly after `toResourceRecord`:

```js
/**
 * §2 duplicate handling — refresh in place. Build the record a fresh capture
 * would produce, then preserve the fields §2 pins across re-capture:
 * resource_id, created_at, created_by (creation provenance), and the stored
 * state (a person's working/reference triage survives; the incoming state
 * applies only on first creation). Everything else — title, excerpt,
 * content_hash, locator (the navigable URL follows the latest capture;
 * identity is equal by construction), provenance, updated_at, identity
 * metadata — is the fresh capture's.
 */
function refreshResourceRecord({ projectId, existing, source, identityUrl, now }) {
  const fresh = toResourceRecord({ projectId, source, identityUrl, now });
  return {
    ...fresh,
    resource_id: existing.resource_id,
    created_at: existing.created_at,
    created_by: existing.created_by,
    state: existing.state
  };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: PASS — the two new tests, Task 2's test, **and every pre-existing test unchanged** (every existing follow-up capture into `seededStore()` uses a distinct URL — `/second`, `/third` — so their `created` semantics and `captured.length` assertions hold as written).

- [ ] **Step 5: Hand off** — report paths and the green run. Note explicitly that no existing test file content was modified in this task except additions.

---

### Task 4: in-batch duplicate collapse (US-06) and the collapse-and-refresh intersection

**Files:**
- Test: `packages/project-store/test/portable-project-store.test.mjs` (Task 3's implementation already collapses; this task pins it and proves the tests bite)

The second test below is the plan-review gate's blocking finding: the central boundary of the merge algorithm is a batch whose in-batch duplicate **also** matches an on-disk record — the ordinary case of re-capturing a window that has the same already-captured page open twice. It must be exactly one refresh, one event, one `resourceId`.

- [ ] **Step 1: Write the tests** — append:

```js
// @story dunton/project-continuity-loop/US-06
test("duplicate identity keys inside one request collapse to the last occurrence and still report each source's outcome", async () => {
  const { store, projectId } = await seededStore();
  const result = await store.captureResources({
    projectId,
    method: "browser.capture.selected_tabs",
    sources: [
      validSource({ title: "First tab", url: "https://example.com/topic?page=1&utm_source=a" }),
      validSource({ title: "Other page", url: "https://example.com/other" }),
      // same identity as source 0: tracking param differs, order differs
      validSource({ title: "Last tab", url: "https://example.com/topic?utm_medium=b&page=1" })
    ]
  });

  const lines = (await readFile(metadataPaths(store, projectId).resources, "utf8")).split("\n").filter(Boolean);
  assert.equal(lines.length, 3, "seed + topic + other — one Resource for the duplicate pair");
  const records = lines.map((line) => JSON.parse(line));
  assert.ok(records.some((record) => record.title === "Last tab"), "last occurrence wins (§2)");
  assert.ok(!records.some((record) => record.title === "First tab"));

  assert.equal(result.captured.length, 2, "two Resources written");
  assert.deepEqual(
    result.outcomes.map(({ index, outcome }) => ({ index, outcome })),
    [
      { index: 0, outcome: "created" },
      { index: 1, outcome: "created" },
      { index: 2, outcome: "created" }
    ],
    "every source still gets an outcome (§2) — a collapsed source reports its identity key's outcome"
  );
  assert.equal(result.outcomes[0].resourceId, result.outcomes[2].resourceId,
    "both duplicate sources point at the one written Resource");
});

// @story dunton/project-continuity-loop/US-06
test("an in-batch duplicate of an already-captured page collapses and refreshes — one refresh, one event", async () => {
  const { store, projectId } = await seededStore(); // seed: validSource() → https://example.com/architecture
  const paths = metadataPaths(store, projectId);
  const seeded = JSON.parse((await readFile(paths.resources, "utf8")).trim().split("\n")[0]);

  const result = await store.captureResources({
    projectId,
    method: "browser.capture.selected_tabs",
    sources: [
      // both normalize to the seeded identity: https://example.com/architecture
      validSource({ title: "Same page, first tab", url: "https://example.com/architecture?utm_source=tab1" }),
      validSource({ title: "Same page, last tab", url: "https://example.com/architecture?utm_source=tab2" })
    ]
  });

  const lines = (await readFile(paths.resources, "utf8")).split("\n").filter(Boolean);
  assert.equal(lines.length, 1, "collapse-and-refresh writes in place — never a second record");
  const record = JSON.parse(lines[0]);
  assert.equal(record.resource_id, seeded.resource_id, "resource_id preserved from the existing record");
  assert.equal(record.created_at, seeded.created_at, "created_at preserved");
  assert.equal(record.state, seeded.state, "state preserved");
  assert.equal(record.title, "Same page, last tab", "last occurrence supplies the refresh content");

  assert.equal(result.captured.length, 1);
  assert.deepEqual(result.outcomes, [
    { index: 0, outcome: "refreshed", resourceId: seeded.resource_id },
    { index: 1, outcome: "refreshed", resourceId: seeded.resource_id }
  ], "both duplicate sources report refreshed with the same resourceId");

  const events = (await readFile(paths.events, "utf8")).trim().split("\n").map((line) => JSON.parse(line));
  assert.equal(events.filter((event) => event.type === "resource.recaptured").length, 1,
    "exactly one recaptured event for the one written record, never one per duplicate source");
  assert.equal(events.filter((event) => event.type === "resource.captured").length, 1,
    "the only captured event is the seed's — the duplicate pair created nothing");
});
```

- [ ] **Step 2: Run them**

Run: `node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: PASS (Task 3's merge already implements both paths — these are the pins; the mutation checks below prove they bite).

- [ ] **Step 3: Prove the collapse half bites (mutation check).** Temporarily change `lastSourceByIdentity.set(identityUrl, index)` in `captureResources` to `if (!lastSourceByIdentity.has(identityUrl)) lastSourceByIdentity.set(identityUrl, index);` (first occurrence wins instead of last).

Run: `node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: FAIL — `last occurrence wins (§2)` in the first test and `last occurrence supplies the refresh content` in the second. **Revert the mutation**, re-run, expected PASS.

- [ ] **Step 4: Prove the refresh half bites (mutation check).** Temporarily change the refresh branch in `captureResources` from `postState[row] = record;` to `postState.push(record);` (the merge "creates a second record" failure mode).

Run: `node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: FAIL — `collapse-and-refresh writes in place — never a second record` (Task 3's refresh test fails on the same mutation, independently confirming it). **Revert**, re-run, expected PASS. The remaining named failure modes need no further mutations: emitting two events is caught by the `recaptured.length === 1` assertion, and split `resourceId`s by the strict `deepEqual` over `outcomes`.

Note: the gate ruled the "refresh targets a concurrently removed record" case **N/A** — the store has no delete/remove-resource capability anywhere. If Resource removal is ever added, that case becomes reachable and needs a test then.

- [ ] **Step 5: Hand off** — report the pins and both mutation-check evidences (fail message text) so plan-review can see the tests are live.

---

### Task 5: Project-scoped sameness (US-05) and canonical-never-merges (US-07)

**Files:**
- Test: `packages/project-store/test/portable-project-store.test.mjs`

- [ ] **Step 1: Write the tests** — append:

```js
// @story dunton/project-continuity-loop/US-05
test("the same identity key captured into two Projects stays two Resources", async () => {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-scoped-"));
  const store = new PortableProjectStore({ dataDirectory });
  const left = await store.createProject({ name: "Left", objective: "Left boundary.", mode: "project" });
  const right = await store.createProject({ name: "Right", objective: "Right boundary.", mode: "project" });

  const first = await store.captureResources({
    projectId: left.projectId, method: "browser.capture.current_page", sources: [validSource()]
  });
  const second = await store.captureResources({
    projectId: right.projectId, method: "browser.capture.current_page", sources: [validSource()]
  });

  assert.equal(second.outcomes[0].outcome, "created",
    "sameness holds only within one Project (§2: same project_id AND equal identity keys)");
  assert.notEqual(first.captured[0].resourceId, second.captured[0].resourceId);
  for (const projectId of [left.projectId, right.projectId]) {
    const lines = (await readFile(metadataPaths(store, projectId).resources, "utf8")).split("\n").filter(Boolean);
    assert.equal(lines.length, 1, "each Project holds its own independent Resource");
  }
});

// @story dunton/project-continuity-loop/US-07
test("identical declared canonical URLs never merge Resources, and restore opens locator.url", async () => {
  const { store, projectId } = await seededStore();
  const result = await store.captureResources({
    projectId,
    method: "browser.capture.selected_tabs",
    sources: [
      validSource({ title: "Post A", url: "https://example.com/post-a", canonicalUrl: "https://example.com/canonical" }),
      validSource({ title: "Post B", url: "https://example.com/post-b", canonicalUrl: "https://example.com/canonical" })
    ]
  });
  assert.deepEqual(result.outcomes.map((entry) => entry.outcome), ["created", "created"],
    "an attacker-controlled canonical tag cannot merge two Resources (§2: provenance, never identity)");

  const records = (await readFile(metadataPaths(store, projectId).resources, "utf8"))
    .split("\n").filter(Boolean).map((line) => JSON.parse(line));
  const canonicals = records.filter((record) => record.locator.canonical_url === "https://example.com/canonical");
  assert.equal(canonicals.length, 2, "same-origin sanitized canonical retained on both (existing behaviour, now pinned)");

  const restored = await store.restoreWorkingSet(projectId);
  const urls = restored.map((resource) => resource.url);
  assert.ok(urls.includes("https://example.com/post-a"));
  assert.ok(urls.includes("https://example.com/post-b"));
  assert.ok(!urls.includes("https://example.com/canonical"),
    "restoration opens locator.url, never locator.canonical_url (§2)");
});
```

- [ ] **Step 2: Run them**

Run: `node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: PASS (both are invariant pins over Task 3's implementation).

- [ ] **Step 3: Prove the US-07 pin bites (mutation check).** Temporarily change the identity computation in `captureResources` step 3 from `computeIdentityUrl(source.url)` to `computeIdentityUrl(source.canonicalUrl ?? source.url)` — the tempting-but-wrong implementation §2 exists to forbid.

Run: `node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: FAIL — the US-07 test reports one Resource where two are required. **Revert**, re-run, expected PASS.

(The US-05 pin needs no code mutation to prove it bites: change either `projectId` in the test to the other Project's and the `lines.length === 1` assertion fails — cross-Project leakage is structurally impossible in a per-Project file, which is exactly what the pin documents.)

- [ ] **Step 4: Hand off** — report the pins and both mutation-check evidences.

---

### Task 5b: Project-size soft warning (Q1 decision, founder 2026-08-21)

**Files:**
- Modify: `packages/protocol/src/runtime-protocol.js` (one constant, after `MAX_CAPTURE_URL_CHARS`)
- Modify: `packages/project-store/src/portable-project-store.js` (`captureResources` step-3 tail + return; import)
- Test: `packages/protocol/test/runtime-protocol.test.mjs`, `packages/project-store/test/portable-project-store.test.mjs`
- Generated: `apps/extension/vendor/runtime-protocol.js` (via `npm run sync:extension`)

**Threshold: 500 distinct Resources — proposed here, per the rework instruction, not escalated.** Rationale: (a) restore is capped at 30 and the tab chooser at 10 (§5) — at 500 distinct pages a Project is an order of magnitude past anything its own surfaces can present, so "consider splitting" is true advice, not nagging; (b) issue 02 made every capture an atomic whole-file rewrite with Q7 fsync, so per-capture write cost scales with total resource count — at roughly 1 KB/record, 500 records is ~0.5 MB per rewrite, still comfortably fast on local media, meaning the warning fires while the mechanism is healthy rather than after it degrades; (c) the founder's advisory-only decision makes the number low-stakes and adjustable — the response carries `threshold` alongside `resources`, so no surface ever hard-codes it. It lives in the protocol as `PROJECT_RESOURCE_WARNING_THRESHOLD` because §5 keeps caps and bounds single-sourced in the protocol where possible. The counting basis is not a choice: distinct identity keys, fixed by §2's refresh rule.

- [ ] **Step 1: Write the failing tests.**

Protocol — append to `packages/protocol/test/runtime-protocol.test.mjs` (add `PROJECT_RESOURCE_WARNING_THRESHOLD` to the import block):

```js
// Q1 decision (decisions.md 2026-08-21): soft warning, never a rejection.
test("the Project-size warning threshold is single-sourced in the protocol", () => {
  assert.equal(PROJECT_RESOURCE_WARNING_THRESHOLD, 500);
});
```

Store — append to `packages/project-store/test/portable-project-store.test.mjs` (add an import of `PROJECT_RESOURCE_WARNING_THRESHOLD` from `"../../protocol/src/runtime-protocol.js"`; `writeFile` and `randomUUID` are already imported):

```js
// Q1 decision (decisions.md 2026-08-21): soft warning, never a rejection.
// Counted in distinct identity keys — fixed by §2's refresh rule, not chosen.
test("the capture result warns at the Project-size threshold, not below it, and never becomes a rejection", async () => {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-size-"));
  const store = new PortableProjectStore({ dataDirectory });
  const project = await store.createProject({
    name: "Big", objective: "Cross the size threshold.", mode: "project"
  });
  const paths = metadataPaths(store, project.projectId);

  // Fixture: threshold − 2 distinct existing pages, written directly — valid
  // NDJSON rows carrying everything the merge reads (kind + locator.url).
  const rows = [];
  for (let index = 0; index < PROJECT_RESOURCE_WARNING_THRESHOLD - 2; index += 1) {
    rows.push(JSON.stringify({
      schema_version: "0.1",
      resource_id: randomUUID(),
      project_id: project.projectId,
      kind: "web_page",
      title: `Page ${index}`,
      state: "reference",
      storage_mode: "reference",
      locator: { type: "web", url: `https://example.com/page-${index}`, captured_at: "2026-08-21T00:00:00.000Z" },
      created_at: "2026-08-21T00:00:00.000Z",
      updated_at: "2026-08-21T00:00:00.000Z",
      extensions: {}
    }));
  }
  await writeFile(paths.resources, `${rows.join("\n")}\n`, "utf8");

  const below = await store.captureResources({
    projectId: project.projectId,
    method: "browser.capture.current_page",
    sources: [validSource({ url: "https://example.com/below" })]
  });
  assert.equal(below.projectSize, undefined, "one below the threshold: no warning (499 of 500)");

  const at = await store.captureResources({
    projectId: project.projectId,
    method: "browser.capture.current_page",
    sources: [validSource({ url: "https://example.com/at" })]
  });
  assert.deepEqual(
    at.projectSize,
    { resources: PROJECT_RESOURCE_WARNING_THRESHOLD, threshold: PROJECT_RESOURCE_WARNING_THRESHOLD },
    "the warning fires at the threshold"
  );
  assert.deepEqual(at.outcomes.map((entry) => entry.outcome), ["created"],
    "advisory only: the at-threshold capture succeeded — a warning never converts into a rejection");

  const refresh = await store.captureResources({
    projectId: project.projectId,
    method: "browser.capture.current_page",
    sources: [validSource({ url: "https://example.com/at" })]
  });
  assert.deepEqual(refresh.outcomes.map((entry) => entry.outcome), ["refreshed"]);
  assert.equal(refresh.projectSize.resources, PROJECT_RESOURCE_WARNING_THRESHOLD,
    "a refresh at the threshold reports the same count — distinct identity keys, never capture events");
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `node --test packages/protocol/test/runtime-protocol.test.mjs packages/project-store/test/portable-project-store.test.mjs`
Expected: FAIL — the protocol test on the missing export; the store test at `the warning fires at the threshold` (`at.projectSize` is `undefined`).

- [ ] **Step 3: Implement.**

(a) Protocol — insert after the `MAX_CAPTURE_URL_CHARS` line in `packages/protocol/src/runtime-protocol.js`:

```js
/**
 * Q1 (decisions.md 2026-08-21): a Project holding at least this many
 * distinct captured Resources gets an advisory warning on the capture
 * result — never a rejection. Counted in distinct identity keys, the basis
 * §2's refresh rule fixes: refreshes add no Resource. If this warning fires
 * in real use, that is the signal to revisit a hard cap or an
 * append-plus-compaction strategy (open-questions.md Q1).
 */
export const PROJECT_RESOURCE_WARNING_THRESHOLD = 500;
```

(b) Store — add `PROJECT_RESOURCE_WARNING_THRESHOLD` to the protocol import list, then append to the end of the §6 step-3 block in `captureResources` (after `const affected = [...writeByIdentity.values()];`):

```js
    // Q1 decision: advisory size signal, computed from the in-memory merge —
    // distinct identity keys after this write (legacy duplicate rows collapse
    // into one key in existingRowByIdentity, so they count once).
    const distinctResources =
      existingRowByIdentity.size + affected.filter(({ outcome }) => outcome === "created").length;
```

and add to the return object, directly above the `durabilityFailure` spread:

```js
      ...(distinctResources >= PROJECT_RESOURCE_WARNING_THRESHOLD
        ? { projectSize: { resources: distinctResources, threshold: PROJECT_RESOURCE_WARNING_THRESHOLD } }
        : {}),
```

- [ ] **Step 4: Run to verify they pass**

Run: `node --test packages/protocol/test/runtime-protocol.test.mjs packages/project-store/test/portable-project-store.test.mjs`
Expected: PASS, every pre-existing test included.

- [ ] **Step 5: Sync the vendored copy, then verify the gate**

Run: `npm run sync:extension && npm run check`
Expected: PASS. (`npm run check` is red between Step 3(a) and this step — the claimed `dunton-static-checks-gate` window.)

- [ ] **Step 6: Hand off** — report paths and green runs, plus the negative evidence that no rejection path was added: no new `CaptureRejectedError` reason, no new `ProtocolError` code (grep both class names in the diff).

---

### Task 6: sidepanel capture notice renders outcomes and the size warning

**Files:**
- Modify: `apps/extension/sidepanel.js` (`:145-151` current-page handler, `:202-206` selected-tabs handler, two new helpers)
- Modify: `apps/extension/sidepanel.css` (one rule after `.notice.success`, `:86`)

Behavior only — the founder's Claude Design export owns layout/visuals, and a design pass will restyle this surface; this task changes one notice string's content and adds one color rule for the new warning state, no markup changes. No automated UI test harness exists for the extension (deliberate; `npm test` covers protocol/store/runtime seams — the warning's *firing* logic is fully tested store-side in Task 5b) — verification here is the `npm run check` syntax gate plus issue 07's charter-mandated manual QA in a real unpacked extension.

- [ ] **Step 1: Add the helpers** — near the other top-level helpers in `sidepanel.js`:

```js
function captureOutcomeSummary(captured) {
  const entries = Array.isArray(captured) ? captured : [];
  const created = entries.filter((entry) => entry.outcome !== "refreshed").length;
  const refreshed = entries.length - created;
  const parts = [];
  if (created > 0) parts.push(`Captured ${created} new page${created === 1 ? "" : "s"}`);
  if (refreshed > 0) {
    parts.push(`${parts.length > 0 ? "refreshed" : "Refreshed"} ${refreshed} already in this Project`);
  }
  return parts.join(", ") || "Capture complete";
}

function projectSizeNote(result) {
  return result?.projectSize
    ? ` This Project now holds ${result.projectSize.resources} captured pages — consider splitting or archiving it.`
    : "";
}
```

(`outcome !== "refreshed"` rather than `=== "created"` so a response from an older Runtime that carries no `outcome` field still counts every entry as a plain capture instead of reporting "Capture complete" with zero counts.)

- [ ] **Step 2: Rewire the two call sites.**

At `sidepanel.js:150` (current-page), replace:

```js
    setNotice(`Captured ${result.captured.length} page into this Project.`, "success");
```

with:

```js
    setNotice(
      `${captureOutcomeSummary(result.captured)}.${projectSizeNote(result)}`,
      result.projectSize ? "warning" : "success"
    );
```

At `sidepanel.js:206` (selected tabs), replace:

```js
    setNotice(`Captured ${result.captured.length} page${result.captured.length === 1 ? "" : "s"}.${skippedNote}`, "success");
```

with:

```js
    setNotice(
      `${captureOutcomeSummary(result.captured)}.${projectSizeNote(result)}${skippedNote}`,
      result.projectSize ? "warning" : "success"
    );
```

(The `skippedNote` construction above it is untouched. `setNotice` already applies any kind as a class — `notice.className = \`notice ${kind}\`` — so no JS plumbing is needed for the new kind.)

- [ ] **Step 3: Style the warning state.** In `apps/extension/sidepanel.css`, directly after the `.notice.success` rule (`:86`), add:

```css
.notice.warning { color: var(--warning); }
```

Why this needs styling (gate instruction, answered): the wave-2 review already flagged that skip reasons render in success-green — arguably wrong for advisory content — and a Project-size warning in green would repeat that mistake, so the whole notice switches to the warning color when the advisory is present. The `--warning` token exists in both palettes (`sidepanel.css:11` light `#8a6116`, `:29` dark `#ffc945`), so this is one line and zero new tokens; this is why `sidepanel.css` entered `write_paths`. Recoloring the *skip-reason* rendering itself is issue 03's shipped behavior and stays untouched (surgical-changes rule) — flagged for the design pass instead.

- [ ] **Step 4: Verify**

Run: `npm run check`
Expected: PASS (`sidepanel.js` is in `check.mjs`'s parsed source list; this also re-confirms vendor byte-equality is still green).

Layout check, done by reading not assuming (wave 2's lesson): the densest possible notice is now outcome counts + size warning + skip reasons in one string. `.notice` carries `overflow-wrap: anywhere; min-width: 0` (`sidepanel.css:84`, wave 2's fix) and is a block element that grows vertically, so the denser content wraps instead of overflowing; if L3.verify's rendered check disagrees, that is a claim gap to surface, not silently absorb.

- [ ] **Step 5: Hand off** — report the two call-site diffs and the CSS rule; note manual visual confirmation is deferred to issue 07's QA per the charter's verification map.

---

### Task 7: full-suite proof and handoff

- [ ] **Step 1: Run everything**

Run: `npm run check && npm test`
Expected: PASS, zero skips, zero TODOs. If the protocol file was touched after Task 1 for any reason, `npm run sync:extension` must have been re-run first (byte-equality at `scripts/check.mjs:37`).

- [ ] **Step 2: Optional free evidence**

Run: `npm run validate:dpps`
Expected: PASS. Not required by §9 (resource schema unchanged; identity metadata is extension-namespaced; `resource.recaptured` is §2's own vocabulary) — run once anyway as zero-cost evidence for plan-review.

- [ ] **Step 3: Hand off to L3.commit** — exact touched paths (the seven claimed files), the test/check outputs, the mutation-check evidences from Tasks 4–5 (three in total), and the exclusive-resource windows used. Do not stage or commit.

---

## Second-order consequences (thought through, not discovered in verify)

1. **`result.captured.length` no longer equals sources sent.** In-batch duplicates collapse, so any consumer counting raw length misreports. Audit of consumers: `sidepanel.js:150/:206` (fixed by Task 6 — the reason it is claimed), `service-worker.js` (pass-through only, `{ ...result, skipped }` — additive fields safe, not claimed), `runtime-service.js:53-54` (delegation, untouched), `newtab.js` (no reference to `captured`), `runtime-core` tests (zero capture-response assertions — verified by grep).
2. **Refresh bumps `updated_at`, so a re-captured Resource floats up in Working Set restore order** (`restoreWorkingSet` sorts state rank, then `updated_at` descending). Coherent — the page you just re-captured is your freshest work — and file *position* is preserved by in-place replacement, so line-order assertions ("sequential captures preserve earlier records") hold.
3. **`getProject().reentry.workingResourceCount` stops growing on re-capture.** That is the US-04 point (the list never fills with copies), not a regression; no test pins the old double-counting.
4. **Retry-after-error now converges instead of duplicating** — the §6 comment about post-commit failures inducing "a duplicating retry" becomes stale; Task 3 updates that one parenthetical in place. This is the property US-13's recovery path leans on.
5. **Legacy data:** records captured before this change carry no `identity_url`; matching computes identity from `locator.url` on the fly (§2: rebuildable cache-class data), so old records dedupe correctly with no migration. Pre-existing duplicate rows (created by the old append path) are *not* retroactively merged; the last matching row is the deterministic refresh target. Retroactive merge is a migration, out of scope per the issue record.
6. **Event log grows a second capture-event type** (`resource.recaptured`, named by §2). No current reader dispatches on capture event types; the log is append-only audit.
7. **The vendored protocol copy gains `computeIdentityUrl` and `PROJECT_RESOURCE_WARNING_THRESHOLD` unused.** The extension deliberately does not dedupe or count pre-flight — the Runtime is the authority (§5); the panel renders outcomes and the size advisory the Runtime returned.
8. **The capture notice becomes the densest surface in the panel** — outcome counts + optional size warning + optional skip reasons in one string, on exactly the surface wave 2 had to fix. Handled by design, not luck: the wrap rule is re-verified (`sidepanel.css:84`), and the warning state gets its own `.notice.warning` color instead of riding success-green (Task 6 Step 3 — the gate's wave-2 observation applied).
9. **"Refresh targets a concurrently removed record" cannot occur today** — the store has no delete/remove-resource capability (gate-verified N/A). If Resource removal is ever added, the merge's `existingRowByIdentity` lookup acquires a new failure mode and needs a test then.

## Proof that nothing regresses

All of the following existing tests must stay green **without modification** (no existing test's fixture collides: every follow-up capture into `seededStore()` uses a distinct URL — `/second`, `/third` — so their `created` semantics are unchanged):

- **Six-step commit order & all-or-nothing step 1:** "rejects the whole capture request with per-source reasons and writes nothing", "an empty capture request is rejected before any I/O", "the store independently rejects policy-violating sources…", "the store caps a capture request at the shared batch bound", "capturing into a missing Project writes nothing". The step-3 rewrite happens strictly after the step-1 `CaptureRejectedError` throw and before the step-4 write; nothing moves across step boundaries.
- **Atomic replace & crash injection:** "a failure injected before the rename leaves every store file byte-identical", "a crash between the temp write and the rename leaves the canonical file untouched", "a torn resources file from a legacy partial append fails loud", "sequential captures preserve earlier records, parse line-by-line, and leave no temp files".
- **fsync ordering & `PostCommitDurabilityError` (Q7/§6):** "a crash after the rename leaves complete resource state…", "an event-append failure after the rename is an audit gap…", "a directory-fsync failure after the canonical rename still reports capture success", "writeNdjsonAtomic/writeJsonAtomic fsyncs the temp fd before the rename and the directory after". The merge only changes *what* step 4 writes, never *how*; `writeResourcesSnapshot`, `writeManifest`, and the swallow-after-commit structure are untouched.
- **URL policy rule table (issue 03):** all protocol policy tests and the store's bypassed-pre-flight tests — `evaluateCaptureUrl` and `retainCanonicalUrl` are not edited.
- **Credentials identity convergence:** protocol "a credentialed URL captures with userinfo stripped and converges on the credential-free identity" and the store's credentialed-capture test — untouched, and Task 1 adds the identity-level convergence assertion on top.
- **Verification not required, with §9 authority:** `npm run selftest:runtime` — no protocol request type added or changed (`REQUEST_TYPES` untouched); `npm run validate:dpps` — resource schema unchanged, and the gate's stronger schema evidence: `docs/specs/dpps-v0.1/schemas/event.schema.json:29-31` pattern-matches event types rather than enumerating them (so `resource.recaptured` needs no schema change) and `common.schema.json:153-159` sets `additionalProperties: true` for extensions (run `validate:dpps` once anyway in Task 7 as free evidence).

Final gate: `cd /Users/afurculita/Developer/workspace/apps/dunton && npm run check && npm test` — everything green, no skips.

## Non-goals

- **Session-scoped bindings reset** — issue 05 (`views.reset_bindings`, §8 D4).
- **Working Set selective restore / panel checklist** — issue 06 (§8 D6); the only UI touched here is the capture notice, and this plan must not share a wave with issue 06's `sidepanel.js` claim.
- **Whole-loop manual QA in a real unpacked extension** — issue 07; Task 6's visual confirmation lands there.
- **Hard per-Project cap or append-plus-compaction** — explicitly not chosen (founder decision 2026-08-21: soft warning, never a rejection). The warning bounds nothing; per-capture write cost still scales with total resource count (issue 02's whole-file replace). If the warning fires in real use, that is the recorded signal (`open-questions.md` Q1) to revisit a hard cap or compaction — not this issue's work.
- **Retroactive merge of pre-dedupe duplicate rows** — a migration pass, explicitly out of scope per the issue record ("Changing normalization later requires bumping `url_norm` plus one migration pass — out of scope here").
- **Extension-side pre-flight dedupe** — the Runtime is authoritative; the panel presents Runtime-reported outcomes only.
- **Richer repeat-capture presentation** (badges, capture history views) — no surface exists; the notice renders §2's outcome vocabulary and nothing more.

## Q1 decision (founder, 2026-08-21) — soft warning, never a rejection

Recorded in `decisions.md`; `open-questions.md` Q1 and Q2 are both closed. **No capture is ever refused for Project size** — no hard cap, no new rejection reason anywhere in this plan (Task 5b's hand-off carries the grep evidence). Consequences, all implemented here:

- **Counting basis — fixed, not chosen:** distinct identity keys (Resources) per Project, never capture events. This follows from §2's refresh rule: a re-capture refreshes in place and adds no Resource, so only `created` outcomes move the count; legacy duplicate rows collapse into one identity key and count once. Task 5b's test pins that a refresh at the threshold reports the same count.
- **Threshold — proposed, not escalated again:** `PROJECT_RESOURCE_WARNING_THRESHOLD = 500`, single-sourced in the protocol (§5's "single source of truth in the protocol where possible"). Rationale in Task 5b: an order of magnitude past what restore (30) and the tab chooser (10) can surface, and ~0.5 MB per whole-file rewrite at that size — the warning fires while the write path is still healthy. Advisory-only makes the number low-stakes and adjustable; the response carries `threshold` alongside `resources`, so no surface hard-codes it.
- **Presentation:** the sidepanel notice appends the warning sentence and switches to the new `.notice.warning` style (Task 6) — not success-green, per the gate's wave-2 observation; `sidepanel.css` entered `write_paths` for exactly this one rule.
- **Tested:** fires at the threshold, not one below it, and never converts into a rejection (Task 5b Step 1, failing-then-passing).
- **Open cost, recorded:** the warning bounds nothing. Issue 02 made every capture an atomic whole-file replace, so per-capture write cost scales with total resource count. If this warning ever fires in real use, that is the signal to revisit a hard cap or an append-plus-compaction strategy — consistent with `open-questions.md` Q1's closing note; nothing further is built now.

## Execution handoff

Under `/work`, the blocking `plan-review` gate reads this plan next; after it passes, L3.execute dispatches subagent-driven per task. Tasks 1–5 are strictly sequential (each builds on the prior's code); Task 5b needs Tasks 1 and 3; Task 6 depends on Task 3's response shape plus Task 5b's `projectSize` field; Task 7 is the closing gate.
