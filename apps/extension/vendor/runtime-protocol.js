/**
 * Versioned messages between a Dunton surface and the local Runtime.
 *
 * This module intentionally imports neither Chrome nor Node APIs so it can be
 * shared by MV3 code, the native host, and a future browser host.
 */

export const PROTOCOL_VERSION = 1;
export const NATIVE_HOST_NAME = "com.dunton.runtime";
export const MAX_CAPTURE_BATCH = 10;
export const MAX_CAPTURE_EXCERPT_CHARS = 12_000;
export const MAX_CAPTURE_TITLE_CHARS = 2_000;
export const MAX_CAPTURE_URL_CHARS = 8_192;

/**
 * Q1 (decisions.md 2026-08-21): a Project holding at least this many
 * distinct captured Resources gets an advisory warning on the capture
 * result — never a rejection. Counted in distinct identity keys, the basis
 * §2's refresh rule fixes: refreshes add no Resource. If this warning fires
 * in real use, that is the signal to revisit a hard cap or an
 * append-plus-compaction strategy (open-questions.md Q1).
 */
export const PROJECT_RESOURCE_WARNING_THRESHOLD = 500;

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

/**
 * A display-safe label for a tab, shared by every surface that must show a
 * tab back to the user before (or instead of) capturing it — most notably a
 * skipped/rejected tab, where the raw URL may be exactly what a capture rule
 * just refused (§ url_token_query et al.). Never the raw URL: falls back to
 * the origin only (scheme + host — never query, fragment, userinfo, path),
 * then to a generic placeholder if even that cannot be derived. This is a
 * display concern, not a capture rule: it never changes what
 * evaluateCaptureUrl accepts or rejects.
 */
export function safeTabLabel(title, rawUrl) {
  const trimmedTitle = typeof title === "string" ? title.trim() : "";
  if (trimmedTitle) return trimmedTitle;
  if (typeof rawUrl === "string" && rawUrl) {
    try {
      const origin = new URL(rawUrl).origin;
      if (origin && origin !== "null") return origin;
    } catch {
      // Falls through to the generic placeholder below.
    }
  }
  return "Untitled tab";
}

function rejectUrl(reason, message) {
  return { ok: false, reason, message };
}

export const REQUEST_TYPES = Object.freeze([
  "health.check",
  "projects.list",
  "projects.create",
  "projects.get",
  "views.get_binding",
  "views.bind_project",
  "views.reset_bindings",
  "resources.capture",
  "projects.restore_working_set",
  "workshop.drafts.create",
  "workshop.list",
  "workshop.modules.install",
  "workshop.modules.set_state",
  "workshop.tasks.list",
  "workshop.tasks.create",
  "workshop.tasks.set_status"
]);

const REQUEST_TYPE_SET = new Set(REQUEST_TYPES);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class ProtocolError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "ProtocolError";
    this.code = code;
  }
}

export function createRequest(type, payload = {}) {
  return {
    version: PROTOCOL_VERSION,
    requestId: newRequestId(),
    type,
    payload
  };
}

export function createSuccessResponse(requestId, data) {
  return {
    version: PROTOCOL_VERSION,
    requestId,
    ok: true,
    data
  };
}

export function createErrorResponse(requestId, error) {
  return {
    version: PROTOCOL_VERSION,
    requestId: typeof requestId === "string" ? requestId : null,
    ok: false,
    error: {
      code: error?.code || "runtime_error",
      message: error?.message || "The Dunton Runtime could not complete that request."
    }
  };
}

export function assertRuntimeRequest(message) {
  assertPlainObject(message, "The Runtime request must be an object.");
  if (message.version !== PROTOCOL_VERSION) {
    throw new ProtocolError("unsupported_version", `Expected protocol version ${PROTOCOL_VERSION}.`);
  }
  assertBoundedString(message.requestId, "requestId", 128);
  if (!REQUEST_TYPE_SET.has(message.type)) {
    throw new ProtocolError("unknown_request", "This Runtime request is not supported.");
  }
  const payload = message.payload ?? {};
  assertPlainObject(payload, "The Runtime request payload must be an object.");

  return {
    version: PROTOCOL_VERSION,
    requestId: message.requestId,
    type: message.type,
    payload: normalizePayload(message.type, payload)
  };
}

function normalizePayload(type, payload) {
  switch (type) {
    case "health.check":
    case "projects.list":
    case "views.reset_bindings":
      return {};
    case "projects.create":
      return {
        name: assertBoundedString(payload.name, "Project name", 120),
        objective: assertBoundedString(payload.objective, "Project objective", 2_000),
        mode: assertEnum(payload.mode ?? "project", ["area", "project", "scratch"], "Project mode")
      };
    case "projects.get":
    case "projects.restore_working_set":
    case "workshop.list":
    case "workshop.tasks.list":
      return { projectId: assertUuid(payload.projectId, "projectId") };
    case "views.get_binding":
      return { windowRef: assertBoundedString(payload.windowRef, "windowRef", 128) };
    case "views.bind_project":
      return {
        windowRef: assertBoundedString(payload.windowRef, "windowRef", 128),
        projectId: assertUuid(payload.projectId, "projectId")
      };
    case "resources.capture": {
      const sources = payload.sources;
      if (!Array.isArray(sources) || sources.length === 0 || sources.length > MAX_CAPTURE_BATCH) {
        throw new ProtocolError("invalid_capture", `Capture exactly 1–${MAX_CAPTURE_BATCH} sources at a time.`);
      }
      return {
        projectId: assertUuid(payload.projectId, "projectId"),
        method: assertEnum(payload.method, ["browser.capture.current_page", "browser.capture.selected_tabs"], "Capture method"),
        sources: sources.map(normalizeCapturedSource)
      };
    }
    case "workshop.drafts.create":
      return {
        projectId: assertUuid(payload.projectId, "projectId"),
        request: assertBoundedString(payload.request, "Workshop request", 2_000)
      };
    case "workshop.modules.install":
      return {
        projectId: assertUuid(payload.projectId, "projectId"),
        draftId: assertUuid(payload.draftId, "draftId")
      };
    case "workshop.modules.set_state":
      return {
        projectId: assertUuid(payload.projectId, "projectId"),
        moduleId: assertUuid(payload.moduleId, "moduleId"),
        state: assertEnum(payload.state, ["enabled", "disabled"], "Workshop module state")
      };
    case "workshop.tasks.create":
      return {
        projectId: assertUuid(payload.projectId, "projectId"),
        moduleId: assertUuid(payload.moduleId, "moduleId"),
        title: assertBoundedString(payload.title, "Task title", 2_000)
      };
    case "workshop.tasks.set_status":
      return {
        projectId: assertUuid(payload.projectId, "projectId"),
        moduleId: assertUuid(payload.moduleId, "moduleId"),
        taskId: assertUuid(payload.taskId, "taskId"),
        status: assertEnum(
          payload.status,
          ["inbox", "todo", "in_progress", "blocked", "review", "done", "cancelled"],
          "Task status"
        )
      };
    default:
      throw new ProtocolError("unknown_request", "This Runtime request is not supported.");
  }
}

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

function assertPlainObject(value, message) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ProtocolError("invalid_request", message);
  }
}

function assertBoundedString(value, name, maximum) {
  if (typeof value !== "string") {
    throw new ProtocolError("invalid_request", `${name} must be text.`);
  }
  const normalized = value.trim();
  if (!normalized || normalized.length > maximum) {
    throw new ProtocolError("invalid_request", `${name} must be between 1 and ${maximum} characters.`);
  }
  return normalized;
}

function assertUuid(value, name) {
  const normalized = assertBoundedString(value, name, 64);
  if (!UUID_PATTERN.test(normalized)) {
    throw new ProtocolError("invalid_request", `${name} must be a UUID.`);
  }
  return normalized;
}

function assertEnum(value, values, name) {
  if (!values.includes(value)) {
    throw new ProtocolError("invalid_request", `${name} is not supported.`);
  }
  return value;
}

function newRequestId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `request-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
