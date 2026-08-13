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
