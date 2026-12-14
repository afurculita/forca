import assert from "node:assert/strict";
import test from "node:test";
import {
  assertRuntimeRequest,
  computeIdentityUrl,
  createRequest,
  evaluateCaptureUrl,
  IDENTITY_URL_NORM_VERSION,
  MAX_CAPTURE_BATCH,
  MAX_CAPTURE_EXCERPT_CHARS,
  MAX_CAPTURE_TITLE_CHARS,
  MAX_CAPTURE_URL_CHARS,
  NATIVE_HOST_NAME,
  PROJECT_RESOURCE_WARNING_THRESHOLD,
  ProtocolError,
  REQUEST_TYPES,
  retainCanonicalUrl,
  safeTabLabel
} from "../src/runtime-protocol.js";

test("normalizes a bounded page-capture request", () => {
  const request = createRequest("resources.capture", {
    projectId: "c609ca5a-9e4e-4923-8390-4c6a28b5f809",
    method: "browser.capture.current_page",
    sources: [{
      title: "Dunton",
      url: "https://example.com/research",
      excerpt: "Useful evidence.",
      state: "working"
    }]
  });

  const result = assertRuntimeRequest(request);
  assert.equal(result.payload.sources[0].trust, "untrusted_web_content");
  assert.equal(result.payload.sources[0].url, "https://example.com/research");
});

test("rejects a capture that exceeds the batch ceiling", () => {
  const request = createRequest("resources.capture", {
    projectId: "c609ca5a-9e4e-4923-8390-4c6a28b5f809",
    method: "browser.capture.selected_tabs",
    sources: Array.from({ length: 11 }, (_, index) => ({
      title: `Source ${index}`,
      url: `https://example.com/${index}`
    }))
  });

  assert.throws(() => assertRuntimeRequest(request), ProtocolError);
});

test("normalizes the bounded Workshop task lifecycle", () => {
  const request = createRequest("workshop.tasks.set_status", {
    projectId: "c609ca5a-9e4e-4923-8390-4c6a28b5f809",
    moduleId: "d1d189c1-f69a-48fd-9d1b-1da26a0c3477",
    taskId: "95a3f641-3944-4bd9-ae5d-d2bb5a6d04ee",
    status: "done"
  });

  const result = assertRuntimeRequest(request);
  assert.equal(result.payload.status, "done");
});

test("rejects an unsupported Workshop module state", () => {
  const request = createRequest("workshop.modules.set_state", {
    projectId: "c609ca5a-9e4e-4923-8390-4c6a28b5f809",
    moduleId: "d1d189c1-f69a-48fd-9d1b-1da26a0c3477",
    state: "deleted"
  });

  assert.throws(() => assertRuntimeRequest(request), ProtocolError);
});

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

// Review rework: a rejection/failure notice must never echo the URL it is
// describing — the label and skip-reason sinks in apps/extension's tab
// capture loop (service-worker.js) and their render in sidepanel.js.

test("safeTabLabel prefers a non-empty title over any URL", () => {
  assert.equal(
    safeTabLabel("My Page", "https://example.com/callback?access_token=SECRET"),
    "My Page"
  );
});

test("safeTabLabel falls back to the origin only — never query, fragment, userinfo, or path", () => {
  assert.equal(
    safeTabLabel("", "https://user:pw@accounts.example.com/callback?access_token=SECRET#frag"),
    "https://accounts.example.com"
  );
  assert.equal(safeTabLabel(null, "https://example.com/a/b?x=1"), "https://example.com");
});

test("safeTabLabel falls back to a generic placeholder for an unparseable URL, and never throws", () => {
  assert.doesNotThrow(() => safeTabLabel("", "not a url at all"));
  assert.equal(safeTabLabel("", "not a url at all"), "Untitled tab");
  assert.equal(safeTabLabel("", ""), "Untitled tab");
});

async function withMockedServiceWorker(run) {
  const previousChrome = globalThis.chrome;
  const tabsById = new Map();
  const executeScriptById = new Map();
  const nativeMessages = [];
  let onMessageHandler;
  let onStartupHandler;
  let onStartupRegistrations = 0;
  globalThis.chrome = {
    runtime: {
      onInstalled: { addListener() {} },
      onStartup: { addListener: (fn) => { onStartupRegistrations += 1; onStartupHandler = fn; } },
      onMessage: { addListener: (fn) => { onMessageHandler = fn; } },
      sendNativeMessage: async (hostName, request) => {
        nativeMessages.push({ hostName, request });
        return { ok: true, data: { captured: [] } };
      }
    },
    commands: { onCommand: { addListener() {} } },
    tabs: { get: async (tabId) => tabsById.get(tabId) },
    scripting: {
      executeScript: async ({ target }) => {
        const behavior = executeScriptById.get(target.tabId);
        if (behavior.throws) throw behavior.throws;
        return [{ result: behavior.result }];
      }
    }
  };
  try {
    // Fresh module instance per test: Node's ESM cache is process-wide, and
    // this suite runs several scenarios against the live chrome.tabs /
    // chrome.scripting mocks below.
    const moduleUrl = new URL(
      `../../../apps/extension/service-worker.js?case=${Math.random()}`,
      import.meta.url
    );
    await import(moduleUrl.href);
    const dispatch = (message) => new Promise((resolve) => onMessageHandler(message, {}, resolve));
    await run({ tabsById, executeScriptById, dispatch, onStartupHandler, onStartupRegistrations, nativeMessages });
  } finally {
    globalThis.chrome = previousChrome;
  }
}

test("a skipped tab's rendered notice never contains the token, or any query string, of the URL it rejected", async () => {
  await withMockedServiceWorker(async ({ tabsById, executeScriptById, dispatch }) => {
    tabsById.set(1, { id: 1, title: "Good Page", url: "https://good.example.com/article" });
    executeScriptById.set(1, { result: { ok: true, title: "Good Page", url: "https://good.example.com/article", excerpt: "hello" } });
    // Empty title (common mid-load, e.g. an OAuth redirect tab) + a token
    // query the shared policy refuses (url_token_query).
    tabsById.set(2, { id: 2, title: "", url: "https://accounts.example.com/callback?access_token=SUPERSECRET123&state=xyz" });

    const response = await dispatch({
      type: "browser.capture_tabs",
      projectId: "c609ca5a-9e4e-4923-8390-4c6a28b5f809",
      tabIds: [1, 2]
    });

    assert.equal(response.ok, true);
    assert.equal(response.data.skipped.length, 1);
    const entry = response.data.skipped[0];
    // Discriminating assertion: the token *value* must not appear anywhere
    // in the rendered notice — not merely that the label differs from
    // tab.url. Render exactly as sidepanel.js does: `${title} — ${reason}`.
    const rendered = `${entry.title} — ${entry.reason}`;
    assert.ok(!rendered.includes("SUPERSECRET123"), `rendered notice leaked the token: ${rendered}`);
    assert.ok(!rendered.includes("?"), `rendered notice leaked a query string: ${rendered}`);
    assert.equal(entry.title, "https://accounts.example.com");
  });
});

test("a skipped tab with an unparseable URL and no title gets the generic placeholder, without throwing", async () => {
  await withMockedServiceWorker(async ({ tabsById, executeScriptById, dispatch }) => {
    tabsById.set(1, { id: 1, title: "Good Page", url: "https://good.example.com/article" });
    executeScriptById.set(1, { result: { ok: true, title: "Good Page", url: "https://good.example.com/article", excerpt: "hello" } });
    tabsById.set(2, { id: 2, title: "", url: "not a valid url at all" });

    const response = await dispatch({
      type: "browser.capture_tabs",
      projectId: "c609ca5a-9e4e-4923-8390-4c6a28b5f809",
      tabIds: [1, 2]
    });

    assert.equal(response.ok, true);
    assert.equal(response.data.skipped.length, 1);
    assert.equal(response.data.skipped[0].title, "Untitled tab");
  });
});

test("the executeScript-failure sink never echoes the tab's raw URL in its reason", async () => {
  await withMockedServiceWorker(async ({ tabsById, executeScriptById, dispatch }) => {
    tabsById.set(1, { id: 1, title: "Good Page", url: "https://good.example.com/article" });
    executeScriptById.set(1, { result: { ok: true, title: "Good Page", url: "https://good.example.com/article", excerpt: "hello" } });
    // A URL that passes the capture policy (no sensitive host/path/token
    // query) but on which Chrome's executeScript still refuses to run —
    // its real error text embeds the offending URL verbatim.
    tabsById.set(2, { id: 2, title: "OAuth Landing", url: "https://internal.example.com/dashboard" });
    executeScriptById.set(2, {
      throws: new Error(
        'Cannot access contents of url "https://internal.example.com/dashboard". Extension manifest must request permission to access this host.'
      )
    });

    const response = await dispatch({
      type: "browser.capture_tabs",
      projectId: "c609ca5a-9e4e-4923-8390-4c6a28b5f809",
      tabIds: [1, 2]
    });

    assert.equal(response.ok, true);
    assert.equal(response.data.skipped.length, 1);
    const entry = response.data.skipped[0];
    assert.ok(!entry.reason.includes("internal.example.com"), `reason leaked the URL: ${entry.reason}`);
    assert.ok(!entry.reason.includes("dashboard"), `reason leaked the path: ${entry.reason}`);
    assert.equal(entry.reason, "Dunton could not safely capture this page.");
  });
});

// @story dunton/project-continuity-loop/US-11
test("importing the service worker registers exactly one onStartup listener", async () => {
  await withMockedServiceWorker(async ({ onStartupRegistrations, onStartupHandler }) => {
    assert.equal(onStartupRegistrations, 1);
    assert.equal(typeof onStartupHandler, "function");
  });
});

// @story dunton/project-continuity-loop/US-11
test("the onStartup handler resets bindings by sending a views.reset_bindings request to the Runtime", async () => {
  await withMockedServiceWorker(async ({ onStartupHandler, nativeMessages }) => {
    await onStartupHandler();

    assert.equal(nativeMessages.length, 1);
    const [{ hostName, request }] = nativeMessages;
    // Discriminating assertion: the actual outbound request, not merely that
    // the handler ran without throwing. Deleting or mistyping §3's startup
    // reset must fail this test.
    assert.equal(hostName, NATIVE_HOST_NAME);
    assert.equal(request.type, "views.reset_bindings");
    assert.deepEqual(request.payload, {});
  });
});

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

// Q1 decision (decisions.md 2026-08-21): soft warning, never a rejection.
test("the Project-size warning threshold is single-sourced in the protocol", () => {
  assert.equal(PROJECT_RESOURCE_WARNING_THRESHOLD, 500);
});

// @story dunton/project-continuity-loop/US-11
test("views.reset_bindings is supported and normalizes to an empty payload", () => {
  assert.ok(REQUEST_TYPES.includes("views.reset_bindings"));
  const normalized = assertRuntimeRequest(createRequest("views.reset_bindings", {
    windowRef: "extraneous",
    nested: { junk: true }
  }));
  assert.equal(normalized.type, "views.reset_bindings");
  assert.deepEqual(normalized.payload, {});
});

// @story dunton/project-continuity-loop/US-11
test("views.reset_bindings rejects a non-object payload", () => {
  assert.throws(
    () => assertRuntimeRequest(createRequest("views.reset_bindings", "not-an-object")),
    /payload must be an object/
  );
});
