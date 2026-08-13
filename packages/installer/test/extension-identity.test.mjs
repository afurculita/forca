import assert from "node:assert/strict";
import test from "node:test";
import { extensionIdFromManifestKey, nativeMessagingOrigins, normalizeExtensionIds } from "../src/extension-identity.js";

const DUNTON_PUBLIC_KEY = "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA4yIlqWWiQ3K2NgQkM4177ydL301ct7ctGGodTZeVEYBOWT5f48E/wf8IG5NQ9YakZm9Gp5ioet6Q+ztzukhSL3ursf2JGqhxX+vw/UNbPfH7bcaJkpqAEx2SVvXAROQwN3kkT/RDCUoFTVMVHZ1RCZzVTwQNfKWJDa476ttVaF9JZKSLY4vlMNyG3qrCZgdrpHIVURnjQZpq6qWYBkFCJXvEYn76SkUS5iTOoycB2E0gk301btaP2UgJZVGfGdLQVQVl1Vo4Dm9aWq5bqQB9ikgoFOsLojC8MpyuIplG5njrd61zfab1gD0Lx+KLCwrOR7Cj9zVZBwUvbYjtJtJrcwIDAQAB";

test("derives Dunton's stable unpacked extension ID", () => {
  assert.equal(extensionIdFromManifestKey(DUNTON_PUBLIC_KEY), "ofibbafcmgflgggjaaejeboaigmljjkh");
});

test("deduplicates explicitly allowed extension IDs", () => {
  const ids = normalizeExtensionIds(["ofibbafcmgflgggjaaejeboaigmljjkh, geclelioiijgfadlgjjndhbfnimbbhej", "ofibbafcmgflgggjaaejeboaigmljjkh"]);
  assert.deepEqual(ids, ["ofibbafcmgflgggjaaejeboaigmljjkh", "geclelioiijgfadlgjjndhbfnimbbhej"]);
  assert.deepEqual(nativeMessagingOrigins(ids), [
    "chrome-extension://ofibbafcmgflgggjaaejeboaigmljjkh/",
    "chrome-extension://geclelioiijgfadlgjjndhbfnimbbhej/"
  ]);
});
