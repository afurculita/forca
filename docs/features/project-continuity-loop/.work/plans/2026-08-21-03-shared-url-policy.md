---
issue: 03-shared-url-policy
write_paths:
  - apps/dunton/packages/protocol/src/runtime-protocol.js
  - apps/dunton/packages/protocol/test/runtime-protocol.test.mjs
  - apps/dunton/apps/extension/vendor/runtime-protocol.js
  - apps/dunton/packages/project-store/src/portable-project-store.js
  - apps/dunton/packages/project-store/test/portable-project-store.test.mjs
  - apps/dunton/apps/extension/service-worker.js
  - apps/dunton/apps/extension/sidepanel.js
exclusive_resources:
  - dunton-static-checks-gate
---

# Shared URL policy, enforced authoritatively by the Runtime — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the capture-URL policy into `packages/protocol` as the single shared rule table, applied authoritatively during Runtime normalization (protocol boundary + store §6 step 1) and consumed by the extension's vendored copy as a per-tab pre-flight with visible skip reasons (PRD US-01/US-02/US-03; architecture §5, §8 delta D1).

**Architecture:** The policy becomes two pure exported functions **inside** `packages/protocol/src/runtime-protocol.js` — `evaluateCaptureUrl(rawUrl)` (rule table → `{ok, url}` or `{ok:false, reason, message}`) and `retainCanonicalUrl(rawCanonicalUrl, navigableUrl)` (§2 keep-or-drop provenance rule) — plus two new cap constants. They must live in that one file because `npm run sync:extension` (`scripts/sync-extension-assets.mjs`) copies exactly that file into `apps/extension/vendor/runtime-protocol.js`, and `scripts/check.mjs:36` asserts byte-equality; a second protocol source file would silently never reach the extension. The Runtime applies the policy at both of its layers: the protocol's `normalizeCapturedSource` (fail-fast `ProtocolError`, replacing `assertHttpUrl` for capture sources so the scheme rule is not stated twice in the file) and the store's §6 step-1 seam (wave-1's explicit comment at `portable-project-store.js:153` and `:681`), which aggregates per-source `{index, reason}` rejections into the existing `CaptureRejectedError` — all-or-nothing, before any I/O. The extension deletes its private copies (`SENSITIVE_HOSTS`, `SENSITIVE_QUERY_KEYS`, `sanitizeCaptureUrl`, and the extractor's inline URL rules) and imports the vendored module; ineligible tabs are skipped with a reason before injection and before anything is sent, and the panel surfaces per-tab reasons.

**Solution category: Clean & elegant** — it fills the seam wave 1 left on purpose, follows the existing error channels (`CaptureRejectedError`, `ProtocolError`, `toSurfaceError` — no new plumbing), and deletes duplicated policy instead of adding indirection.

**Tech Stack:** Plain ESM JavaScript (no build step), WHATWG `URL` (available in MV3 service workers and Node ≥ 22 — the protocol file keeps its "no Chrome, no Node APIs" contract), `node --test` + `node:assert/strict`.

---

## Claim summary

Exactly the seven files from the issue record's `write_paths`, no more:

- `apps/dunton/packages/protocol/src/runtime-protocol.js` — policy rule table, `evaluateCaptureUrl`, `retainCanonicalUrl`, `MAX_CAPTURE_TITLE_CHARS`, `MAX_CAPTURE_URL_CHARS`; `normalizeCapturedSource` rewired; `assertHttpUrl` deleted.
- `apps/dunton/packages/protocol/test/runtime-protocol.test.mjs` — policy table tests, cap-constant test, structural no-cookie/form-field test, canonical-drop tests.
- `apps/dunton/apps/extension/vendor/runtime-protocol.js` — **generated**: written by `npm run sync:extension` (a verbatim `copyFile` of the protocol source — see `scripts/sync-extension-assets.mjs`). Never hand-edited; claimed because the generator writes it and the byte-identical copy must land in the same change (`scripts/check.mjs:36`).
- `apps/dunton/packages/project-store/src/portable-project-store.js` — §6 step-1 policy join at the wave-1 seam; batch bound; sanitized-URL/canonical normalization before `toResourceRecord`.
- `apps/dunton/packages/project-store/test/portable-project-store.test.mjs` — bypassed-pre-flight rejection tests, batch-bound test, sanitize-persistence test.
- `apps/dunton/apps/extension/service-worker.js` — vendored-module pre-flight; private policy copies deleted; per-tab skip reasons.
- `apps/dunton/apps/extension/sidepanel.js` — per-tab skip reasons in the capture notice (today `sidepanel.js:203` shows only a count).

**Not touched:** `scripts/check.mjs` and `scripts/sync-extension-assets.mjs` (already do exactly what this issue needs), `apps/extension/manifest.json`, DPPS schemas (`npm run validate:dpps` not required — identity metadata is issue 04's concern and the resource schema is unchanged), `qa/` (issue 07), the Native Messaging host (`npm run selftest:runtime` not required per §9 — no request type is added).

**Exclusive resource `dunton-static-checks-gate`:** Tasks 1–3 hold `npm test` red between their red and green steps (TDD), and Tasks 1–2 hold `npm run check` red between editing the protocol source and running `npm run sync:extension` (byte-equality assertion at `scripts/check.mjs:36`). Same declaration wave 1's issue-01 plan made for the same gate.

---

## The URL policy, precisely (each rule cites its authority)

| # | Rule | Behaviour | Authority |
|---|------|-----------|-----------|
| P1 | Scheme allow-list | Only `https:` and `http:`; everything else (`chrome://`, `file://`, `about:`, `data:`, `ws://`, …) → reject `url_scheme` | §5 "http/https scheme allow-list"; settles the "is `file://`/`chrome://` capturable" question — no founder input needed |
| P2 | URL length | Trimmed input > 8,192 chars → reject `url_too_long` (`MAX_CAPTURE_URL_CHARS`) | §5 caps table "URL length 8,192 — protocol" |
| P3 | Parseability | Non-string or blank → `url_required`; unparseable → `url_invalid` | §5 length/validity bounds; reason vocabulary continues wave 1's store codes (`url_required` at `portable-project-store.test.mjs:59`) |
| P4 | Credentials in URL | Userinfo (`user:pass@host`) is **stripped** during sanitization and the capture proceeds with the credential-free URL — never a rejection; no `url_credentials` reason exists | **Founder decision 2026-08-21**: strip the credentials, keep the capture. §5 is silent on userinfo, so §2/§5 need a follow-up amendment — see "Decisions this plan makes explicit" below |
| P5 | Sensitive hosts | Exact lowercase hostname ∈ deny list (the six hosts relocated verbatim from `service-worker.js:7-14`) → reject `url_sensitive_host` | §5 "sensitive-host deny list"; list content = existing shipped behaviour (relocation, not redesign) |
| P6 | Prohibited paths | Path **segment** matches `login|log-in|signin|sign-in|signup|sign-up|account|billing|checkout|payment|admin` (segment-anchored, case-insensitive) → reject `url_prohibited_path` | §5 / issue AC (net-new Runtime-side); regex relocated verbatim from the extractor (`service-worker.js:232`) so hyphen variants keep today's DOM-side behaviour |
| P7 | Token-like query keys | Any query param whose lowercase **name** is in the deny list (13 keys relocated verbatim from `service-worker.js:3-6`) → **reject the source** (never strip the param) | §2 "token-like query keys rejected", §5 "token-like query-key deny list"; reject-not-strip = existing extension semantics |
| P8 | Fragment | **Stripped** from the sanitized output, never a rejection | §2 navigable URL "fragment stripped" |
| P9 | Query/tracking params | The query **component** keeps every parameter name, value, and its original order — `utm_*`/`gclid`/… are **not** stripped from the navigable URL. "Byte-for-byte" scopes to the query component (modulo the parser's inherent percent-encoding normalization, disclosed below the table) — it is not a promise that the whole URL string survives byte-identical | §2 "identity only — the navigable URL keeps its original parameter order"; tracking-param handling is identity-key work = issue 04 (§8 D2). Userinfo removal (P4) and fragment strip (P8) are the only deliberate URL rewrites this issue performs |
| P10 | Canonical URL | Kept only when it passes P1–P8 **and** is same-origin with the navigable URL; otherwise silently dropped (never a rejection) | §2 declared canonical URL: "kept only when same-origin and sanitized … provenance only" |
| P11 | Title / excerpt / batch caps | Title ≤ 2,000 (`MAX_CAPTURE_TITLE_CHARS`), excerpt ≤ 12,000 (`MAX_CAPTURE_EXCERPT_CHARS`), batch ≤ 10 (`MAX_CAPTURE_BATCH`) — enforced at the protocol boundary; the store independently enforces the batch bound at request level | §5 caps table (title/excerpt/URL/batch rows say "protocol") |
| P12 | Rejection scope | Per-source reason codes; one violating source rejects the **whole request**; rejection happens before any I/O; nothing is written | §5 "all-or-nothing … per-source reasons; nothing is written"; §6 step 1 |

Sanitized output = `new URL(trimmed)` with `hash = ""`, `username = ""`, and `password = ""`, serialized by the WHATWG serializer (lowercased scheme/host, default-port collapsing, percent-encoding normalization — the same serializer `sanitizeCaptureUrl` already uses today via `parsed.toString()`).

**The two deliberate mutations, and only these two:** fragment strip (§2) and userinfo removal (founder decision 2026-08-21). Round-tripping through `URL` **additionally** applies inherent WHATWG normalizations this plan does not choose and cannot avoid: scheme/host lowercasing, default-port collapsing (`:443` collapses on https, `:80` on http), and percent-encoding normalization. Those are pre-existing behaviour — the shipped `sanitizeCaptureUrl` round-trips through the same parser today — so they are not a regression this issue introduces, and they cannot threaten identity convergence, because the credentialed and credential-free paths go through the same parser. Accordingly, "byte-for-byte" in P9 scopes to the **query component** — no parameter is dropped, renamed, or reordered — never to the whole URL string. Every *further* rewrite (tracking-param dropping, param sorting) is §2 *identity-key* work owned by issue 04. Ordering matters for identity: stripping happens inside `evaluateCaptureUrl` (Task 1), the single sanitize step whose output becomes the stored `locator.url` — so it runs **before** any identity or hash computation ever sees the URL. Issue 04's identity key is a pure function of `locator.url` (§2), therefore a credentialed and a credential-free capture of the same page converge on byte-identical stored URLs and hence one identity value.

### Decisions this plan makes explicit (for the plan-review gate)

1. **P4 credentials-in-URL — SETTLED by founder decision (2026-08-21): strip the credentials, keep the capture.** Architecture §2/§5 never mention `user:pass@host`; the plan-review gate escalated the choice and the founder chose stripping over rejection. The consequences this plan owns rather than passing downstream: (a) **identity convergence** — stripping is a lossy rewrite of the very field §2 builds identity on, so it lives inside `evaluateCaptureUrl`'s sanitize step (Task 1), before the URL is stored as `locator.url` and therefore before issue 04's identity key — a pure function of `locator.url` (§2) — is ever computed; two captures of the same page, one credentialed and one not, yield byte-identical stored URLs, pinned by tests at both the protocol layer (Task 1) and the store layer (Task 3). (b) **Single sanctioned mutation** — userinfo removal is the one net-new URL rewrite this issue is licensed to make; fragment stripping continues per §2 and the query component keeps its parameter names, values, and order (P9; the parser's inherent WHATWG normalizations are disclosed under the policy table). (c) **Architecture follow-up, not this plan** — architecture.md §2 (navigable URL) and §5 (URL-policy bullet) must be amended to document userinfo stripping as a capture-time normalization; architecture.md is owned by the spec phase, so this plan does not edit it and instead flags the amendment as follow-up work for the feature's next spec pass. A side effect that resolves an old inconsistency: the comment at `service-worker.js:155` ("A malformed or credential-bearing canonical URL is simply not retained") becomes mechanically true — a credentialed canonical URL is stripped by the same shared policy before the same-origin check.
2. **Canonical-URL failure at the protocol boundary changes from throw to drop.** Today `normalizeCapturedSource` (`runtime-protocol.js:167`) throws on a structurally invalid `canonicalUrl`; §2 specifies keep-or-drop ("kept only when …"), and the extension already drops. Aligning the protocol to drop is the §2-conformant behaviour and is covered by a dedicated test. The main `url` keeps fail-fast rejection.
3. **Store-side caps.** The store's step-1 gains the URL policy (per the wave-1 seam) and the request-level batch bound (`sources_too_many`, beside the existing `sources_empty`). Title/excerpt length caps stay protocol-boundary-only, exactly where §5's caps table assigns them — duplicating them into the store is not required by any AC and was deliberately not done.
4. **P6 keeps the extractor's hyphen variants** (`log-in`, `sign-in`, `sign-up`), a superset of the issue's literal `login|signin|…` list, because the extractor already ships them and the issue forbids weakening sanitize behaviour.
5. **`isHttpUrl` stays** in `service-worker.js` for `listCurrentWindowTabs` (tab-picker listing filter) and `openResources` (Working-Set restore, §5 extension-side restore cap) — those are not capture policy; the AC's "no independent policy copy" targets the capture path, and restore semantics are issue 06's ground.

---

## Task 1: Shared policy module in the protocol (rule table + caps)

**Files:**
- Modify: `apps/dunton/packages/protocol/src/runtime-protocol.js` (add exports; touch nothing else yet)
- Test: `apps/dunton/packages/protocol/test/runtime-protocol.test.mjs`
- Generated: `apps/dunton/apps/extension/vendor/runtime-protocol.js` (via `npm run sync:extension`)

- [ ] **Step 1: Write the failing tests** — append to `packages/protocol/test/runtime-protocol.test.mjs`, and extend its import line to:

```js
import {
  assertRuntimeRequest,
  createRequest,
  evaluateCaptureUrl,
  MAX_CAPTURE_BATCH,
  MAX_CAPTURE_EXCERPT_CHARS,
  MAX_CAPTURE_TITLE_CHARS,
  MAX_CAPTURE_URL_CHARS,
  ProtocolError,
  retainCanonicalUrl
} from "../src/runtime-protocol.js";
```

```js
// @story dunton/project-continuity-loop/US-01
test("the shared capture-URL policy accepts and rejects by rule class", () => {
  const accepted = [
    ["https://example.com/research", "https://example.com/research"],
    ["http://example.com/notes?page=2", "http://example.com/notes?page=2"],
    ["https://example.com/reading#section-3", "https://example.com/reading"],
    ["https://example.com/blog/login-history-of-unix", "https://example.com/blog/login-history-of-unix"],
    ["https://example.com/?utm_source=news", "https://example.com/?utm_source=news"],
    ["https://user:secret@example.com/page", "https://example.com/page"],
    ["https://token@example.com/page", "https://example.com/page"]
  ];
  for (const [input, sanitized] of accepted) {
    const result = evaluateCaptureUrl(input);
    assert.equal(result.ok, true, input);
    assert.equal(result.url, sanitized, input);
  }

  const rejected = [
    ["chrome://settings", "url_scheme"],
    ["file:///Users/me/notes.txt", "url_scheme"],
    ["about:blank", "url_scheme"],
    ["not a url", "url_invalid"],
    ["   ", "url_required"],
    [42, "url_required"],
    ["https://accounts.google.com/signin/v2", "url_sensitive_host"],
    ["https://PayPal.com/activity", "url_sensitive_host"],
    ["https://example.com/login", "url_prohibited_path"],
    ["https://example.com/account/settings", "url_prohibited_path"],
    ["https://example.com/sign-in", "url_prohibited_path"],
    ["https://example.com/admin", "url_prohibited_path"],
    ["https://example.com/callback?code=abc123", "url_token_query"],
    ["https://example.com/?ACCESS_TOKEN=zzz", "url_token_query"],
    [`https://example.com/${"a".repeat(8_192)}`, "url_too_long"]
  ];
  for (const [input, reason] of rejected) {
    const result = evaluateCaptureUrl(input);
    assert.equal(result.ok, false, String(input));
    assert.equal(result.reason, reason, String(input));
    assert.equal(typeof result.message, "string", String(input));
  }
});

// @story dunton/project-continuity-loop/US-01
test("a credentialed URL captures with userinfo stripped and converges on the credential-free identity", () => {
  const credentialed = evaluateCaptureUrl("https://user:secret@example.com/page?q=1");
  const plain = evaluateCaptureUrl("https://example.com/page?q=1");
  assert.equal(credentialed.ok, true);
  assert.equal(plain.ok, true);
  assert.equal(credentialed.url, plain.url, "both captures must yield one identity value (issue 04 builds on this)");
  assert.ok(!credentialed.url.includes("@"), "the sanitized URL carries no userinfo");
});

// @story dunton/project-continuity-loop/US-01
test("capture caps are single-sourced in the protocol", () => {
  assert.equal(MAX_CAPTURE_BATCH, 10);
  assert.equal(MAX_CAPTURE_EXCERPT_CHARS, 12_000);
  assert.equal(MAX_CAPTURE_TITLE_CHARS, 2_000);
  assert.equal(MAX_CAPTURE_URL_CHARS, 8_192);
});

// @story dunton/project-continuity-loop/US-01
test("a declared canonical URL is retained only when policy-clean and same-origin", () => {
  assert.equal(
    retainCanonicalUrl("https://example.com/research/", "https://example.com/research"),
    "https://example.com/research/"
  );
  assert.equal(retainCanonicalUrl("https://other.example.net/research", "https://example.com/research"), undefined);
  assert.equal(retainCanonicalUrl("https://example.com/research?token=abc", "https://example.com/research"), undefined);
  assert.equal(retainCanonicalUrl("not a url", "https://example.com/research"), undefined);
  assert.equal(retainCanonicalUrl(undefined, "https://example.com/research"), undefined);
});
```

- [ ] **Step 2: Run the scoped test file to verify it fails**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/protocol/test/runtime-protocol.test.mjs`
Expected: FAIL — `SyntaxError: The requested module '../src/runtime-protocol.js' does not provide an export named 'MAX_CAPTURE_TITLE_CHARS'` (or `evaluateCaptureUrl`, whichever the loader reports first).

- [ ] **Step 3: Implement the policy module** — in `packages/protocol/src/runtime-protocol.js`, directly under the existing `export const MAX_CAPTURE_EXCERPT_CHARS = 12_000;` line, add:

```js
export const MAX_CAPTURE_TITLE_CHARS = 2_000;
export const MAX_CAPTURE_URL_CHARS = 8_192;

/**
 * The one shared capture-URL policy (project-continuity-loop architecture §5).
 * Relocated from the extension's sanitizeCaptureUrl and extractor rules so the
 * Runtime enforces it authoritatively and the extension's vendored copy runs
 * the byte-identical pre-flight. Pure: WHATWG URL only, no Chrome/Node APIs.
 */
export const CAPTURE_URL_POLICY = Object.freeze({
  schemes: Object.freeze(["https:", "http:"]),
  sensitiveHosts: Object.freeze([
    "accounts.google.com",
    "login.microsoftonline.com",
    "login.live.com",
    "appleid.apple.com",
    "paypal.com",
    "www.paypal.com"
  ]),
  prohibitedPathPattern:
    /(?:^|\/)(?:login|log-in|signin|sign-in|signup|sign-up|account|billing|checkout|payment|admin)(?:\/|$)/i,
  sensitiveQueryKeys: Object.freeze([
    "access_token", "auth", "authorization", "code", "credential", "id_token",
    "key", "password", "session", "sig", "signature", "state", "token"
  ])
});

const SENSITIVE_HOST_SET = new Set(CAPTURE_URL_POLICY.sensitiveHosts);
const SENSITIVE_QUERY_KEY_SET = new Set(CAPTURE_URL_POLICY.sensitiveQueryKeys);

/**
 * Evaluates one capture URL against the shared policy. Returns
 * `{ ok: true, url }` with the sanitized navigable URL (§2: fragment
 * stripped; userinfo stripped per founder decision 2026-08-21; query
 * preserved in original order), or
 * `{ ok: false, reason, message }` with a stable snake_case reason code.
 */
export function evaluateCaptureUrl(rawUrl) {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    return rejectUrl("url_required", "A capture needs a page URL.");
  }
  const trimmed = rawUrl.trim();
  if (trimmed.length > MAX_CAPTURE_URL_CHARS) {
    return rejectUrl("url_too_long", `Dunton stores URLs up to ${MAX_CAPTURE_URL_CHARS} characters.`);
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return rejectUrl("url_invalid", "This is not a valid page URL.");
  }
  if (!CAPTURE_URL_POLICY.schemes.includes(parsed.protocol)) {
    return rejectUrl("url_scheme", "Dunton captures only normal web pages.");
  }
  if (SENSITIVE_HOST_SET.has(parsed.hostname.toLowerCase())) {
    return rejectUrl("url_sensitive_host", "Dunton does not capture sign-in or payment pages.");
  }
  if (CAPTURE_URL_POLICY.prohibitedPathPattern.test(parsed.pathname)) {
    return rejectUrl("url_prohibited_path", "Dunton does not capture sign-in, payment, or admin pages.");
  }
  for (const key of parsed.searchParams.keys()) {
    if (SENSITIVE_QUERY_KEY_SET.has(key.toLowerCase())) {
      return rejectUrl("url_token_query", "Dunton does not store URLs that appear to contain a credential or sign-in token.");
    }
  }
  // The only two URL mutations this issue performs (P8/P4): fragment strip
  // (§2 navigable URL) and userinfo removal (founder decision 2026-08-21:
  // strip credentials, keep the capture). Stripping happens in this one
  // shared sanitize step — before the URL is stored and before any identity
  // or hash is computed from it (issue 04's identity key is a pure function
  // of locator.url, §2) — so a credentialed and a credential-free capture of
  // the same page converge on one identity value. No query parameter is
  // dropped, renamed, or reordered here; every further rewrite is issue 04
  // identity work.
  parsed.hash = "";
  parsed.username = "";
  parsed.password = "";
  return { ok: true, url: parsed.toString() };
}

/**
 * §2 — the declared canonical URL is origin-tainted provenance, never
 * identity: kept only when it passes the shared policy and is same-origin
 * with the navigable URL; otherwise dropped, never fatal.
 */
export function retainCanonicalUrl(rawCanonicalUrl, navigableUrl) {
  if (!rawCanonicalUrl) return undefined;
  const result = evaluateCaptureUrl(rawCanonicalUrl);
  if (!result.ok) return undefined;
  try {
    if (new URL(result.url).origin !== new URL(navigableUrl).origin) return undefined;
  } catch {
    return undefined;
  }
  return result.url;
}

function rejectUrl(reason, message) {
  return { ok: false, reason, message };
}
```

- [ ] **Step 4: Run the scoped tests to verify they pass**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/protocol/test/runtime-protocol.test.mjs`
Expected: PASS (all pre-existing tests plus the three new ones).

- [ ] **Step 5: Regenerate the vendored copy, then run the shared gates**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && npm run sync:extension && npm run check && npm test`
Expected: `Synced shared Runtime protocol into the loadable extension.`, then `Dunton MVP static checks passed.`, then all tests PASS. (`npm run check` is red between Steps 3 and 5 — byte-equality at `scripts/check.mjs:36`; that window is why `dunton-static-checks-gate` is claimed.)

## Task 2: Wire the policy into Runtime protocol normalization + structural exclusion test

**Files:**
- Modify: `apps/dunton/packages/protocol/src/runtime-protocol.js` (`normalizeCapturedSource`, delete `assertHttpUrl`)
- Test: `apps/dunton/packages/protocol/test/runtime-protocol.test.mjs`
- Generated: `apps/dunton/apps/extension/vendor/runtime-protocol.js` (via `npm run sync:extension`)

- [ ] **Step 1: Write the failing tests** — append:

```js
// @story dunton/project-continuity-loop/US-01
test("runtime normalization applies the shared URL policy to every capture source", () => {
  const request = createRequest("resources.capture", {
    projectId: "c609ca5a-9e4e-4923-8390-4c6a28b5f809",
    method: "browser.capture.selected_tabs",
    sources: [
      { title: "Fine", url: "https://example.com/research", state: "working" },
      { title: "Login", url: "https://example.com/login", state: "working" }
    ]
  });
  assert.throws(() => assertRuntimeRequest(request), (error) => {
    assert.ok(error instanceof ProtocolError);
    assert.equal(error.code, "invalid_capture");
    return true;
  });
});

// @story dunton/project-continuity-loop/US-01
test("runtime normalization returns the fragment-stripped navigable URL", () => {
  const request = createRequest("resources.capture", {
    projectId: "c609ca5a-9e4e-4923-8390-4c6a28b5f809",
    method: "browser.capture.current_page",
    sources: [{ title: "Dunton", url: "https://example.com/reading#part-2", state: "working" }]
  });
  assert.equal(assertRuntimeRequest(request).payload.sources[0].url, "https://example.com/reading");
});

// @story dunton/project-continuity-loop/US-01
test("a policy-violating or cross-origin canonical URL is dropped by normalization, never fatal", () => {
  const base = { projectId: "c609ca5a-9e4e-4923-8390-4c6a28b5f809", method: "browser.capture.current_page" };
  for (const canonicalUrl of [
    "https://other-origin.example.net/research",
    "https://example.com/research?token=abc",
    "not a url"
  ]) {
    const request = createRequest("resources.capture", {
      ...base,
      sources: [{ title: "Dunton", url: "https://example.com/research", canonicalUrl, state: "working" }]
    });
    assert.equal(assertRuntimeRequest(request).payload.sources[0].canonicalUrl, undefined, canonicalUrl);
  }
  const kept = assertRuntimeRequest(createRequest("resources.capture", {
    ...base,
    sources: [{
      title: "Dunton",
      url: "https://example.com/research",
      canonicalUrl: "https://example.com/research/",
      state: "working"
    }]
  }));
  assert.equal(kept.payload.sources[0].canonicalUrl, "https://example.com/research/");
});

// @story dunton/project-continuity-loop/US-03
test("capture sources structurally exclude cookies and form values", () => {
  const request = createRequest("resources.capture", {
    projectId: "c609ca5a-9e4e-4923-8390-4c6a28b5f809",
    method: "browser.capture.current_page",
    sources: [{
      title: "Dunton",
      url: "https://example.com/research",
      excerpt: "Useful evidence.",
      state: "working",
      cookies: "sid=1234",
      formValues: { password: "hunter2" },
      headers: { cookie: "sid=1234" }
    }]
  });
  const keys = Object.keys(assertRuntimeRequest(request).payload.sources[0]).sort();
  assert.deepEqual(keys, ["excerpt", "language", "state", "title", "trust", "url"]);
});
```

- [ ] **Step 2: Run the scoped test file to verify the new tests fail**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/protocol/test/runtime-protocol.test.mjs`
Expected: FAIL — the `/login` source is currently accepted (no throw), `#part-2` survives (fragment kept by `assertHttpUrl`), the cross-origin canonical is kept. The US-03 structural test passes already (normalization is an allow-list) — it exists to pin that property.

- [ ] **Step 3: Rewire `normalizeCapturedSource` and delete `assertHttpUrl`** — replace the whole `normalizeCapturedSource` function (currently `runtime-protocol.js:164-180`) with:

```js
function normalizeCapturedSource(source) {
  assertPlainObject(source, "Each captured source must be an object.");
  const evaluated = evaluateCaptureUrl(source.url);
  if (!evaluated.ok) {
    throw new ProtocolError("invalid_capture", evaluated.message);
  }
  const url = evaluated.url;
  const canonicalUrl = retainCanonicalUrl(source.canonicalUrl, url);
  const excerpt = source.excerpt ? assertBoundedString(source.excerpt, "Source excerpt", MAX_CAPTURE_EXCERPT_CHARS) : "";

  return {
    title: assertBoundedString(source.title || url, "Source title", MAX_CAPTURE_TITLE_CHARS),
    url,
    ...(canonicalUrl ? { canonicalUrl } : {}),
    ...(excerpt ? { excerpt } : {}),
    language: source.language ? assertBoundedString(source.language, "Source language", 64) : undefined,
    state: assertEnum(source.state ?? "working", ["working", "reference"], "Resource state"),
    trust: "untrusted_web_content"
  };
}
```

Then delete the now-unused `assertHttpUrl` function (currently `runtime-protocol.js:206-218`) — leaving it would re-state the scheme rule a second time in the same file.

- [ ] **Step 4: Run the scoped tests to verify they pass**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/protocol/test/runtime-protocol.test.mjs`
Expected: PASS, including the pre-existing "normalizes a bounded page-capture request" test (its URL is policy-clean and round-trips unchanged).

- [ ] **Step 5: Regenerate the vendored copy, then run the shared gates**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && npm run sync:extension && npm run check && npm test`
Expected: all green. (Same transient red `npm run check` window between Steps 3 and 5 as Task 1.)

## Task 3: Join the policy at the store's §6 step-1 seam

**Files:**
- Modify: `apps/dunton/packages/project-store/src/portable-project-store.js`
- Test: `apps/dunton/packages/project-store/test/portable-project-store.test.mjs`

- [ ] **Step 1: Write the failing tests** — append (they reuse the file's existing `seededStore`, `validSource`, `metadataPaths`, `snapshotAll`, `assertFileUnchanged` helpers; `readFile` is already imported):

```js
// @story dunton/project-continuity-loop/US-01
test("the store independently rejects policy-violating sources with per-source reasons and writes nothing", async () => {
  const { store, projectId } = await seededStore();
  const paths = metadataPaths(store, projectId);
  const before = await snapshotAll(paths);

  await assert.rejects(
    () => store.captureResources({
      projectId,
      method: "browser.capture.selected_tabs",
      sources: [
        validSource(),
        validSource({ url: "chrome://settings" }),
        validSource({ url: "https://accounts.google.com/signin/v2" }),
        validSource({ url: "https://example.com/billing" }),
        validSource({ url: "https://example.com/callback?id_token=abc" })
      ]
    }),
    (error) => {
      assert.equal(error.code, "capture_rejected");
      assert.deepEqual(error.rejections, [
        { index: 1, reason: "url_scheme" },
        { index: 2, reason: "url_sensitive_host" },
        { index: 3, reason: "url_prohibited_path" },
        { index: 4, reason: "url_token_query" }
      ]);
      return true;
    }
  );

  const after = await snapshotAll(paths);
  assertFileUnchanged(before.resources, after.resources, "resources.ndjson");
  assertFileUnchanged(before.manifest, after.manifest, "project.json");
  assertFileUnchanged(before.events, after.events, "events.ndjson");
});

// @story dunton/project-continuity-loop/US-01
test("the store caps a capture request at the shared batch bound", async () => {
  const { store, projectId } = await seededStore();
  await assert.rejects(
    () => store.captureResources({
      projectId,
      method: "browser.capture.selected_tabs",
      sources: Array.from({ length: 11 }, (_, i) => validSource({ url: `https://example.com/page-${i}` }))
    }),
    (error) => {
      assert.equal(error.code, "capture_rejected");
      assert.deepEqual(error.rejections, [{ index: -1, reason: "sources_too_many" }]);
      return true;
    }
  );
});

// @story dunton/project-continuity-loop/US-01
test("a credentialed URL captures successfully, stores no userinfo, and converges on the credential-free identity", async () => {
  const { store, projectId } = await seededStore();
  const result = await store.captureResources({
    projectId,
    method: "browser.capture.current_page",
    sources: [validSource({
      url: "https://user:secret@example.com/reading#part-2",
      canonicalUrl: "https://other.example.net/reading"
    })]
  });
  assert.equal(result.captured[0].url, "https://example.com/reading");
  const lines = (await readFile(metadataPaths(store, projectId).resources, "utf8")).trim().split("\n");
  const record = JSON.parse(lines.at(-1));
  // Userinfo AND fragment stripped before storage: the stored locator.url is
  // byte-identical to a credential-free capture of the same page, so issue
  // 04's identity key — a pure function of locator.url (§2) — matches too.
  assert.equal(record.locator.url, "https://example.com/reading");
  assert.ok(!record.locator.url.includes("@"), "stored URL carries no userinfo");
  assert.equal(record.locator.canonical_url, undefined, "cross-origin canonical dropped");
});
```

- [ ] **Step 2: Run the scoped test file to verify the new tests fail**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: FAIL — today's step 1 is structural-only, so all three captures succeed (`assert.rejects` fails on the first two; the third stores the credential- and fragment-bearing URL verbatim and keeps the cross-origin canonical).

- [ ] **Step 3: Implement the seam join.** Three edits in `portable-project-store.js`:

(a) Extend the imports block (after the existing `workshop-blueprint.js` import):

```js
import {
  evaluateCaptureUrl,
  MAX_CAPTURE_BATCH,
  retainCanonicalUrl
} from "../../protocol/src/runtime-protocol.js";
```

(b) In `captureResources`, replace the step-1 comment block and lines through `const rejections…` (currently `:150-155`) and the `records` mapping (currently `:163`) so the method begins:

```js
  async captureResources({ projectId, method, sources }) {
    // §6 step 1 — validate the full request (normalization + URL policy)
    // before any I/O. All-or-nothing: one bad source rejects the whole
    // request with per-source reasons. Structural checks plus the shared
    // capture-URL policy, single-sourced in
    // packages/protocol/src/runtime-protocol.js (architecture §5, issue 03).
    const rejections = captureRequestRejections(sources);
    if (rejections.length > 0) throw new CaptureRejectedError(rejections);
    const normalized = sources.map(normalizeCaptureSource);
```

and the step-3 line becomes:

```js
    const records = normalized.map((source) => toResourceRecord({ projectId, source, now }));
```

Everything between (steps 2 and 4–6, the `PostCommitDurabilityError` handling, the Q7 durability rider) stays byte-identical.

(c) Replace the validation helpers (currently `:680-705`) with:

```js
/**
 * §6 step 1 — structural checks plus the shared capture-URL policy from
 * packages/protocol (architecture §5): scheme allow-list, sensitive hosts,
 * prohibited paths, token-like query keys, URL length. Title/excerpt caps
 * are enforced at the protocol boundary per the §5 caps table.
 */
function captureRequestRejections(sources) {
  if (!Array.isArray(sources) || sources.length === 0) {
    return [{ index: -1, reason: "sources_empty" }];
  }
  if (sources.length > MAX_CAPTURE_BATCH) {
    return [{ index: -1, reason: "sources_too_many" }];
  }
  const rejections = [];
  sources.forEach((source, index) => {
    for (const reason of captureSourceRejections(source)) {
      rejections.push({ index, reason });
    }
  });
  return rejections;
}

function captureSourceRejections(source) {
  if (!isPlainObject(source)) return ["source_not_object"];
  const reasons = [];
  if (typeof source.title !== "string" || !source.title.trim()) reasons.push("title_required");
  const evaluated = evaluateCaptureUrl(source.url);
  if (!evaluated.ok) reasons.push(evaluated.reason);
  if (!CAPTURE_STATES.has(source.state)) reasons.push("state_invalid");
  if (source.excerpt !== undefined && typeof source.excerpt !== "string") reasons.push("excerpt_invalid");
  return reasons;
}

/**
 * §6 step 1 normalization output — the store persists the sanitized
 * navigable URL (§2: fragment stripped) and keeps the declared canonical URL
 * only when policy-clean and same-origin (§2: provenance, never identity).
 * evaluateCaptureUrl is pure, so re-running it here after validation is a
 * deliberate two-pass over ≤ MAX_CAPTURE_BATCH sources, not a race.
 */
function normalizeCaptureSource(source) {
  const { url } = evaluateCaptureUrl(source.url);
  return { ...source, url, canonicalUrl: retainCanonicalUrl(source.canonicalUrl, url) };
}
```

Note: the old `url_required` reason for blank/non-string URLs now comes from `evaluateCaptureUrl` (same code, same trigger) — the wave-1 expectation at `:59` (`url: "   "` → `url_required`) must keep passing unmodified.

- [ ] **Step 4: Run the scoped tests to verify everything passes**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: PASS — all wave-1 US-08 tests (per-source rejection shape, crash-injection atomicity, fsync ordering, Q7 durability rider) plus the three new tests.

- [ ] **Step 5: Run the shared gates**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && npm run check && npm test`
Expected: all green (no protocol change in this task, so no `sync:extension` needed).

## Task 4: Extension consumes the vendored policy; per-tab skip reasons in the panel

**Files:**
- Modify: `apps/dunton/apps/extension/service-worker.js`
- Modify: `apps/dunton/apps/extension/sidepanel.js`

Behaviour-only changes to an existing surface (sitemap page: `docs/sitemap/extension/04-capture-resource-and-reentry.md`). No layout, markup, or CSS change — skip reasons render as text through the existing `setNotice` element, so no Claude Design prompt is needed; the founder's Claude Design export continues to own visuals (founder policy 2026-08-10).

- [ ] **Step 1: Red evidence — the private policy copies exist**

Run: `grep -c "SENSITIVE_HOSTS\|SENSITIVE_QUERY_KEYS\|sanitizeCaptureUrl" /Users/afurculita/Developer/workspace/apps/dunton/apps/extension/service-worker.js`
Expected: `≥ 6` (the copies this task deletes). There is no unit harness for extension JS — `npm run check` (syntax + vendor byte-equality) is the automated gate; US-02's unpacked-Chrome evidence is issue 07's QA leg.

- [ ] **Step 2: Rework `service-worker.js`.** Five edits:

(a) Replace the import line and delete the `SENSITIVE_QUERY_KEYS` / `SENSITIVE_HOSTS` constants (currently `:1-14`):

```js
import {
  createRequest,
  evaluateCaptureUrl,
  MAX_CAPTURE_EXCERPT_CHARS,
  MAX_CAPTURE_TITLE_CHARS,
  NATIVE_HOST_NAME,
  retainCanonicalUrl
} from "./vendor/runtime-protocol.js";
```

(b) Replace `normalizeCapturedSource` and delete `sanitizeCaptureUrl` (currently `:147-183`):

```js
function normalizeCapturedSource(captured) {
  // Pre-flight courtesy check (§5): the vendored module is byte-identical to
  // the Runtime's authoritative policy, so a violation is refused here with
  // the same reason the Runtime would give.
  const evaluated = evaluateCaptureUrl(captured.url);
  if (!evaluated.ok) throw new Error(evaluated.message);
  const url = evaluated.url;
  const canonicalUrl = retainCanonicalUrl(captured.canonicalUrl, url);
  return {
    title: text(captured.title || url, MAX_CAPTURE_TITLE_CHARS),
    url,
    ...(canonicalUrl ? { canonicalUrl } : {}),
    excerpt: text(captured.excerpt || "", MAX_CAPTURE_EXCERPT_CHARS),
    ...(captured.language ? { language: text(captured.language, 64) } : {}),
    state: "working"
  };
}
```

(c) In `captureCurrentPage` (currently `:63-74`), add a pre-injection pre-flight after the `if (!tab?.id)` guard:

```js
  if (typeof tab.url === "string" && tab.url) {
    const evaluated = evaluateCaptureUrl(tab.url);
    if (!evaluated.ok) throw new Error(evaluated.message);
  }
```

(`tab.url` is visible only once `activeTab` is granted; when it is not, extraction plus `normalizeCapturedSource` still enforce the identical policy — courtesy check, not authority.)

(d) Replace the body of `captureSelectedTabs` from the `const tabs = await Promise.all(...)` line through the empty-`sources` guard (currently `:100-116`) with per-tab pre-flight — ineligible tabs are skipped with a reason **before** injection and before anything is sent (US-02):

```js
  const tabs = await Promise.all(uniqueTabIds.map((tabId) => chrome.tabs.get(tabId)));
  const sources = [];
  const skipped = [];
  for (const tab of tabs) {
    const label = tab.title || tab.url || `Tab ${tab.id}`;
    if (!tab.id || typeof tab.url !== "string" || !tab.url) {
      skipped.push({ title: label, reason: "Dunton cannot read this tab's address." });
      continue;
    }
    const evaluated = evaluateCaptureUrl(tab.url);
    if (!evaluated.ok) {
      skipped.push({ title: label, reason: evaluated.message });
      continue;
    }
    try {
      sources.push(await extractSource(tab.id));
    } catch (error) {
      skipped.push({ title: label, reason: error.message });
    }
  }
  if (sources.length === 0) {
    throw new Error(skipped[0]?.reason || "None of the selected pages can be captured safely.");
  }
```

(The old `capturable.length !== uniqueTabIds.length` all-or-throw disappears: a mixed selection now degrades to per-tab skips, which is US-02's required behaviour. The `Promise.all`/`requestRuntime` tail of the function is unchanged.)

(e) In the injected `extractReadablePage` (currently `:230-266`), delete the URL-policy lines — `prohibitedPath`, `sensitiveHost`, the `url.protocol` check, and the `sensitiveHost.has(...) || prohibitedPath.test(...)` refusal — keeping the DOM-derived rules exactly as they are (password control, > 8 form controls, bounded selected-text/readable-root excerpt, canonical/lang collection). The injected function is serialized into the page and cannot import the vendored module, so any URL rule left there would be an independent policy copy — the pre-flight in (c)/(d) now runs those rules against `tab.url` before injection, and `normalizeCapturedSource` re-checks the extracted `window.location.href` afterwards, covering navigation races. The DOM-derived rules stay because the Runtime cannot observe the DOM (§5, §10).

- [ ] **Step 3: Surface per-tab reasons in the panel.** In `sidepanel.js`, replace the two-line summary (currently `:202-204`):

```js
    const result = await request("browser.capture_tabs", { projectId: state.project.projectId, tabIds: selected });
    const skippedNote = result.skipped?.length
      ? ` Skipped ${result.skipped.length}: ${result.skipped.map((entry) => `${entry.title} — ${entry.reason}`).join(" · ")}`
      : "";
    setNotice(`Captured ${result.captured.length} page${result.captured.length === 1 ? "" : "s"}.${skippedNote}`, "success");
```

- [ ] **Step 4: Green evidence**

Run: `grep -c "SENSITIVE_HOSTS\|SENSITIVE_QUERY_KEYS\|sanitizeCaptureUrl\|prohibitedPath\|sensitiveHost" /Users/afurculita/Developer/workspace/apps/dunton/apps/extension/service-worker.js`
Expected: `0` — no independent capture-policy copy remains in the extension.

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && npm run check && npm test`
Expected: all green (`node --check` syntax gates on both edited files; vendor byte-equality untouched by this task).

## Task 5: Full verification sweep and handoff

- [ ] **Step 1: Run the complete gate set from a clean state**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && npm run sync:extension && npm run check && npm test`
Expected: sync reports the copy, `Dunton MVP static checks passed.`, every test file green. (`selftest:runtime` and `validate:dpps` are explicitly not required — §9: no protocol request type added, no DPPS schema change.)

- [ ] **Step 2: Confirm the diff touches only the claimed paths**

Run: `cd /Users/afurculita/Developer/workspace && git status --porcelain -- apps/dunton | grep -v "docs/features/project-continuity-loop/.work"`
Expected: exactly the seven claimed files (six hand-edited + the regenerated vendor copy), nothing else.

- [ ] **Step 3: Hand off**

Report the exact paths touched, the commands run with results, and that `dunton-static-checks-gate` is released. Do not stage or commit; `L3.commit` owns the shared Git index.

---

## Proof that nothing regresses (wave-1 behaviours that must still hold)

All are pinned by existing tests that run un-modified in `npm test`:

1. **Structural validation ordering** — step 1 rejects before any I/O; structural reasons (`title_required`, `state_invalid`, `excerpt_invalid`, `url_required`) keep their codes and per-source `{index, reason}` shape (`portable-project-store.test.mjs:40` — its expected rejections array is untouched by this plan).
2. **All-or-nothing rejection** — one bad source rejects the whole request and every store file is byte-identical afterwards (`:40` and the new US-01 test both assert via `snapshotAll`/`assertFileUnchanged`).
3. **Six-step commit order** — steps 2–6 of `captureResources` are not edited; the crash-injection tests (`:92`, `:117`, `:204`) still pass.
4. **fsync ordering (Q7)** — `writeNdjsonAtomic`/`writeJsonAtomic` are untouched; the fsync-spy tests (`:301`, `:322`) still assert temp-fd-then-directory ordering.
5. **`PostCommitDurabilityError` semantics** — committed-but-not-durable still reports success with the `durability` rider (`:246`, `:270`); the policy join happens strictly before step 4, so it cannot interact with post-commit handling.
6. **Protocol invariants** — batch ceiling, bounded strings, workshop lifecycle tests in `runtime-protocol.test.mjs` all run unchanged; the pre-existing capture-normalization test's URL round-trips identically through the new policy.
7. **Extension sanitize outputs** — fragment strip and same-origin canonical retention are behaviourally identical (same WHATWG serializer, same keep-or-drop rule, now shared); `npm run check` still asserts vendor byte-equality and syntax.

Deliberate behaviour deltas (not regressions, each named above): protocol drops instead of throws on a bad `canonicalUrl` (§2 conformance, tested); a mixed tab selection degrades to per-tab skips instead of an all-or-throw (US-02's required behaviour); a net-new rejection for prohibited paths (US-01); credentialed URLs now capture with userinfo stripped rather than stored verbatim (founder decision 2026-08-21, P4 — identity convergence pinned by tests at both the protocol and store layers).

## Non-goals

- **Dedupe / identity keys** (§2 identity normalization, `utm_`/tracking-param dropping, `created`/`refreshed` outcomes, in-batch collapse) — issue 04 (§8 D2).
- **Session/window bindings, `views.reset_bindings`** — issue 05 (§8 D4).
- **Working Set selection/restore changes** — issue 06 (§8 D6); `openResources` and its `isHttpUrl` filter are untouched.
- **Whole-loop manual QA and `qa/` evidence** (US-02's unpacked-Chrome leg, US-03's manual leg) — issue 07.
- **DPPS schema changes** — none; `validate:dpps` not required.
- **Store-side title/excerpt caps** — deliberately left at the protocol boundary per §5's caps table.
- **Editing `architecture.md`** — the §2/§5 amendment documenting userinfo stripping as a capture-time normalization (founder decision 2026-08-21) is flagged as follow-up for the spec phase, which owns that file. This plan is deliberately ahead of the written architecture on exactly that one point.
