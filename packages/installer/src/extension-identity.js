import { createHash, createPublicKey } from "node:crypto";

const EXTENSION_ID_PATTERN = /^[a-p]{32}$/;

/**
 * Chrome derives an extension ID from the first 128 bits of the SHA-256 hash
 * of the extension's public key. A pinned manifest key therefore keeps an
 * unpacked development build recognizable by the Native Messaging host across
 * Chromium browsers.
 */
export function extensionIdFromManifestKey(value) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("The extension manifest needs a non-empty public key.");
  }

  const publicKey = Buffer.from(value.replace(/\s+/g, ""), "base64");
  if (!publicKey.length) throw new Error("The extension manifest public key is not valid base64.");

  try {
    createPublicKey({ key: publicKey, format: "der", type: "spki" });
  } catch {
    throw new Error("The extension manifest key must be a DER-encoded public key.");
  }

  return [...createHash("sha256").update(publicKey).digest().subarray(0, 16)]
    .map((byte) => String.fromCharCode(97 + (byte >> 4)) + String.fromCharCode(97 + (byte & 0x0f)))
    .join("");
}

export function normalizeExtensionIds(values) {
  const rawValues = Array.isArray(values) ? values : [values];
  const ids = [...new Set(rawValues.flatMap((value) => String(value).split(",")).map((value) => value.trim()).filter(Boolean))];
  if (!ids.length) throw new Error("Provide at least one extension ID.");
  for (const id of ids) {
    if (!EXTENSION_ID_PATTERN.test(id)) {
      throw new Error("Every extension ID must be the 32-character ID shown by chrome://extensions.");
    }
  }
  return ids;
}

export function nativeMessagingOrigins(extensionIds) {
  return normalizeExtensionIds(extensionIds).map((id) => `chrome-extension://${id}/`);
}
