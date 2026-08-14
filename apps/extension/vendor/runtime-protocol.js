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

export const REQUEST_TYPES = Object.freeze([
  "health.check",
  "projects.list",
  "projects.create",
  "projects.get",
  "views.get_binding",
  "views.bind_project",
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
  const url = assertHttpUrl(source.url, "Source URL");
  const canonicalUrl = source.canonicalUrl ? assertHttpUrl(source.canonicalUrl, "Canonical URL") : undefined;
  const excerpt = source.excerpt ? assertBoundedString(source.excerpt, "Source excerpt", MAX_CAPTURE_EXCERPT_CHARS) : "";

  return {
    title: assertBoundedString(source.title || url, "Source title", 2_000),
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

function assertHttpUrl(value, name) {
  const normalized = assertBoundedString(value, name, 8_192);
  let parsed;
  try {
    parsed = new URL(normalized);
  } catch {
    throw new ProtocolError("invalid_request", `${name} must be a valid URL.`);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new ProtocolError("invalid_request", `${name} must use http or https.`);
  }
  return parsed.toString();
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
