import assert from "node:assert/strict";
import test from "node:test";
import { assertRuntimeRequest, createRequest, ProtocolError } from "../src/runtime-protocol.js";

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
